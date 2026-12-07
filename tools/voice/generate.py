"""Make Lewis's audio files with Chatterbox (see README.md in this folder).

Reads tools/voice/lines.json (made by export-lines.mjs) and writes one small Ogg/Opus file per
line to public/voice/<id>.ogg, plus public/voice/manifest.json (id -> seconds) for the game.
Lines that already have a file are skipped, so only new or changed lines are made.

  python generate.py --model PATH_TO_CHATTERBOX_MODEL [--limit N] [--clean] [--redo ID ...] [--redo-strays]
  python generate.py --scan     (list files with a stray sound, no model needed)
"""
import argparse, json, re, sys, time, zlib
from pathlib import Path

import numpy as np
import torch
import soundfile as sf
import librosa
import pyloudnorm

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent.parent

# The "lively" Lewis voice. Changing these means every file should be made again (--redo-all).
VOICE = {"ref": "lewis-ref.wav", "exaggeration": 0.9, "cfg_weight": 0.35, "temperature": 0.8}
LOUDNESS = -18.0  # LUFS, similar to the game's sound effects
TRIES = 4


def expected_seconds(text):
    # Rough speaking pace for the lively voice; used to catch broken takes.
    return max(0.8, len(text) / 14.5)


def pieces(wav, sr):
    """Sound parts of a clip as [start, end] samples; tiny gaps inside words are joined."""
    parts = []
    for a, b in librosa.effects.split(wav, top_db=35, frame_length=1024, hop_length=256):
        if parts and (a - parts[-1][1]) / sr < 0.08:
            parts[-1][1] = b
        else:
            parts.append([a, b])
    return parts


def drop_blips(wav, sr):
    """Cut a lone click or breath (under 0.1 s, no word is that short) before or after the speech."""
    parts = pieces(wav, sr)
    if len(parts) > 1 and (parts[0][1] - parts[0][0]) / sr < 0.1 and (parts[1][0] - parts[0][1]) / sr > 0.15:
        parts.pop(0)
    if len(parts) > 1 and (parts[-1][1] - parts[-1][0]) / sr < 0.1 and (parts[-1][0] - parts[-2][1]) / sr > 0.15:
        parts.pop()
    return wav[max(0, parts[0][0] - int(sr * 0.03)): parts[-1][1] + int(sr * 0.03)] if parts else wav


def stray(wav, sr, text):
    """Chatterbox sometimes adds a short extra sound ("kuh") before or after the line.
    Returns "start" / "end" when a short, separate burst sits there, else None.
    A short first or last word on its own ("Ha! ...", "... Go!") is allowed at that end."""
    parts = pieces(wav, sr)
    if len(parts) < 2:
        return None
    words = text.strip().split()
    short = lambda w, sep: len(re.sub(r"[^\w']", "", w)) <= 6 and re.search(sep, w)
    checks = [("start", parts[0], parts[1][0] - parts[0][1], short(words[0], r"[!,.?…]$")),
              ("end", parts[-1], parts[-1][0] - parts[-2][1], len(words) > 1 and short(words[-1], r".") and re.search(r"[!.?…]$", words[-2]))]
    for where, (a, b), gap, allowed in checks:
        if (b - a) / sr < 0.35 and gap / sr > 0.18 and not allowed:
            return where
    return None


def clean_audio(wav, sr, meter):
    wav, _ = librosa.effects.trim(wav, top_db=38)
    wav = drop_blips(wav, sr)
    wav = np.concatenate([np.zeros(int(sr * 0.06), dtype=wav.dtype), wav, np.zeros(int(sr * 0.12), dtype=wav.dtype)])
    loud = meter.integrated_loudness(wav)
    if np.isfinite(loud):
        wav = pyloudnorm.normalize.loudness(wav, loud, LOUDNESS)
    return np.clip(wav, -0.98, 0.98).astype(np.float32)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--model", help="folder with the Chatterbox model files")
    ap.add_argument("--lines", default=str(HERE / "lines.json"))
    ap.add_argument("--out", default=str(ROOT / "public" / "voice"))
    ap.add_argument("--limit", type=int, default=0, help="only make this many new lines")
    ap.add_argument("--clean", action="store_true", help="delete files for lines that no longer exist")
    ap.add_argument("--redo", nargs="*", default=[], help="make these ids again")
    ap.add_argument("--redo-all", action="store_true")
    ap.add_argument("--redo-strays", action="store_true", help="make files with a stray sound again")
    ap.add_argument("--scan", action="store_true", help="only list files with a stray sound")
    ap.add_argument("--seed", type=int, default=0, help="try other takes: a different number gives different takes")
    args = ap.parse_args()
    if not args.model and not args.scan:
        ap.error("--model is needed")

    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    lines = json.loads(Path(args.lines).read_text(encoding="utf-8"))
    wanted = {l["id"] for l in lines}

    strays = set()
    if args.scan or args.redo_strays:
        for l in lines:
            f = out / f"{l['id']}.ogg"
            if f.exists():
                wav, sr = sf.read(str(f), dtype="float32")
                where = stray(wav if wav.ndim == 1 else wav.mean(axis=1), sr, l["text"])
                if where:
                    strays.add(l["id"])
                    print(f"stray at {where}: {l['id']}  {l['text'][:60]}")
        print(len(strays), "files with a stray sound")
        if args.scan:
            return

    from chatterbox.tts import ChatterboxTTS
    manifest_path = out / "manifest.json"
    manifest = json.loads(manifest_path.read_text()) if manifest_path.exists() else {}
    durations = manifest.get("lines", {})

    if manifest.get("voice") and manifest["voice"] != VOICE and not args.redo_all:
        sys.exit("Voice settings changed since the files were made. Run with --redo-all.")

    if args.clean:
        for f in out.glob("*.ogg"):
            if f.stem not in wanted:
                f.unlink()
                durations.pop(f.stem, None)
                print("removed", f.name)

    redo = set(args.redo) | strays | (wanted if args.redo_all else set())
    todo = [l for l in lines if l["id"] in redo or not (out / f"{l['id']}.ogg").exists()]
    if args.limit:
        todo = todo[: args.limit]
    print(f"{len(lines)} lines, {len(todo)} to make", flush=True)

    def save_manifest():
        keep = {k: v for k, v in durations.items() if k in wanted and (out / f"{k}.ogg").exists()}
        manifest_path.write_text(json.dumps({"voice": VOICE, "lines": dict(sorted(keep.items()))}, indent=0) + "\n")

    if not todo:
        save_manifest()
        return

    device = "cuda" if torch.cuda.is_available() else "cpu"
    model = ChatterboxTTS.from_local(args.model, device)
    ref = str(HERE / VOICE["ref"])
    model.prepare_conditionals(ref, exaggeration=VOICE["exaggeration"])
    meter = pyloudnorm.Meter(model.sr)
    print("model ready on", device, flush=True)

    start = time.time()
    for n, l in enumerate(todo, 1):
        text, lid = l["text"], l["id"]
        want = expected_seconds(text)
        best = None
        for attempt in range(TRIES):
            torch.manual_seed(zlib.crc32(lid.encode()) + attempt * 7919 + args.seed * 104729)
            wav = model.generate(text, exaggeration=VOICE["exaggeration"], cfg_weight=VOICE["cfg_weight"],
                                 temperature=VOICE["temperature"])
            audio = clean_audio(wav.squeeze(0).cpu().numpy(), model.sr, meter)
            secs = len(audio) / model.sr
            ratio = secs / want
            extra = stray(audio, model.sr, text)
            score = abs(np.log(ratio)) + (1 if extra else 0)
            if best is None or score < best[0]:
                best = (score, audio, secs)
            if 0.5 <= ratio <= 2.0 and not extra:
                break
            why = f"stray sound at the {extra}" if extra else f"{secs:.1f}s vs ~{want:.1f}s expected"
            print(f"  retry {lid}: {why}", flush=True)
        _, audio, secs = best
        sf.write(str(out / f"{lid}.ogg"), audio, model.sr, format="OGG", subtype="OPUS")
        durations[lid] = round(secs, 2)
        left = (time.time() - start) / n * (len(todo) - n)
        print(f"[{n}/{len(todo)}] {secs:4.1f}s  ~{left / 60:.0f} min left  {text[:60]}", flush=True)
        if n % 10 == 0:
            save_manifest()
    save_manifest()
    print("done", flush=True)


if __name__ == "__main__":
    main()
