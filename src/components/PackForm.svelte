<script>
  // Inside Jokes: write questions (and their right answer) in the lobby. Everyone can add; you can remove your own.
  // Players can also save, load, export, or import their own question packs across game nights.
  import { MAX_PACK, MAX_Q, MAX_A, packList } from '../engine/jokes.js';
  import { sfx } from '../lib/sound.js';

  const STORAGE_KEY = 'bb-joke-packs';
  function readSaved() {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); } catch { return []; }
  }
  function writeSaved(list) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch {}
  }

  let { s, id, send, isVip = false, priv = null } = $props();
  let q = $state('');
  let a = $state('');
  let savedPacks = $state(readSaved());
  let toolsOpen = $state(false);
  let importText = $state('');
  let note = $state('');
  const list = $derived(packList(s));
  const total = $derived(Object.keys(s.pack || {}).length);
  const mine = $derived(priv?.pack || list.filter((x) => x.by === id));
  const full = $derived(total >= MAX_PACK);

  function add(e) {
    e.preventDefault();
    if (!q.trim() || !a.trim() || full) return;
    sfx.pop();
    navigator.vibrate?.(30);
    send('packAdd', { q: q.trim(), a: a.trim() });
    q = '';
    a = '';
  }
  function del(x) {
    sfx.pick();
    send('packDel', { id: x.id });
  }
  function savePack() {
    if (!mine.length) return;
    const label = window.prompt('Name for your saved pack:', `Pack ${savedPacks.length + 1}`);
    if (!label || !label.trim()) return;
    const next = [...savedPacks.filter((p) => p.name !== label.trim()), { name: label.trim(), items: mine.map((x) => ({ q: x.q, a: x.a })) }];
    savedPacks = next;
    writeSaved(next);
    note = `Saved "${label.trim()}" (${mine.length})`;
    sfx.pop();
  }
  function loadPack(pack) {
    if (!pack?.items?.length) return;
    send('packImport', { items: pack.items });
    note = `Loaded "${pack.name}"`;
    sfx.pop();
  }
  function removeSaved(name) {
    savedPacks = savedPacks.filter((p) => p.name !== name);
    writeSaved(savedPacks);
  }
  async function exportPack() {
    if (!mine.length) return;
    const json = JSON.stringify(mine.map((x) => ({ q: x.q, a: x.a })));
    try {
      await navigator.clipboard.writeText(json);
      note = 'Copied JSON to clipboard!';
    } catch {
      importText = json;
      note = 'Copy the JSON below.';
    }
    sfx.pop();
  }
  function doImport() {
    try {
      const parsed = JSON.parse(importText);
      const arr = Array.isArray(parsed) ? parsed : Array.isArray(parsed?.items) ? parsed.items : null;
      if (!arr || !arr.length) { note = 'Paste a JSON array of {q, a}.'; return; }
      const clean = arr.filter((x) => x && String(x.q || '').trim() && String(x.a || '').trim())
        .map((x) => ({ q: String(x.q).trim().slice(0, MAX_Q), a: String(x.a).trim().slice(0, MAX_A) }));
      if (!clean.length) { note = 'No valid questions found.'; return; }
      send('packImport', { items: clean });
      importText = '';
      note = `Imported ${clean.length} question${clean.length === 1 ? '' : 's'}!`;
      sfx.pop();
    } catch {
      note = 'Invalid JSON.';
    }
  }
</script>

<form class="card stack pack" onsubmit={add}>
  <div class="phead">
    <h3>🤫 Write a question</h3>
    <span class="count pill">{total} / {MAX_PACK}</span>
  </div>
  <input class="field" bind:value={q} maxlength={MAX_Q} placeholder="Who always forgets their keys?" />
  <input class="field" bind:value={a} maxlength={MAX_A} placeholder="The right answer" />
  <button class="btn teal block" disabled={!q.trim() || !a.trim() || full}>➕ Add it</button>
  {#if mine.length}
    <ul class="mine">
      {#each mine as x (x.id)}
        <li class="pop-in"><span class="qq">{x.q}</span><b>{x.a}</b><button type="button" class="x" aria-label="Remove" onclick={() => del(x)}>✕</button></li>
      {/each}
    </ul>
  {/if}
  <div class="ptools">
    <button type="button" class="btn ghost small" onclick={() => (toolsOpen = !toolsOpen)}>{toolsOpen ? '▾' : '▸'} Packs ({savedPacks.length})</button>
    {#if mine.length}
      <button type="button" class="btn ghost small" onclick={savePack}>💾 Save</button>
      <button type="button" class="btn ghost small" onclick={exportPack}>📋 Copy</button>
    {/if}
  </div>
  {#if toolsOpen}
    <div class="pdrawer">
      {#if savedPacks.length}
        <div class="saved">
          {#each savedPacks as p (p.name)}
            <div class="srow">
              <button type="button" class="btn ghost small" onclick={() => loadPack(p)}>📂 {p.name} ({p.items.length})</button>
              <button type="button" class="x" aria-label="Delete saved pack" onclick={() => removeSaved(p.name)}>✕</button>
            </div>
          {/each}
        </div>
      {/if}
      <div class="imp">
        <input class="field" bind:value={importText} placeholder={'Paste JSON: [{"q":"…","a":"…"}]'} />
        <button type="button" class="btn teal small" disabled={!importText.trim() || full} onclick={doImport}>Import</button>
      </div>
    </div>
  {/if}
  {#if note}<p class="muted small">{note}</p>{/if}
  {#if isVip && total > mine.length}
    <p class="muted small">+{total - mine.length} from your friends (secret!)</p>
  {:else if !mine.length}
    <p class="muted small">Write as many as you like. Others' questions stay secret.</p>
  {/if}
</form>

<style>
  .pack { text-align: left; gap: 0.5rem; }
  .phead { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; }
  .count { font-weight: 900; }
  .btn.teal { --c: #14b8a6; }
  .mine { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 0.35rem; max-height: 30vh; overflow: auto; }
  .mine li { display: flex; align-items: center; gap: 0.5rem; background: var(--surface-hi); border-radius: 14px; padding: 0.35rem 0.4rem 0.35rem 0.7rem; }
  .qq { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 0.9rem; }
  .mine b { color: #14b8a6; font-size: 0.9rem; white-space: nowrap; }
  .x { width: 28px; height: 28px; border-radius: 50%; background: rgba(255, 59, 79, 0.18); color: #ff3b4f; font-weight: 900; flex: none; }
  .ptools { display: flex; flex-wrap: wrap; gap: 0.4rem; }
  .pdrawer { display: flex; flex-direction: column; gap: 0.45rem; background: var(--well); border-radius: 14px; padding: 0.55rem; }
  .saved { display: flex; flex-direction: column; gap: 0.3rem; }
  .srow { display: flex; align-items: center; justify-content: space-between; gap: 0.4rem; }
  .imp { display: flex; gap: 0.4rem; }
  .imp .field { flex: 1; min-width: 0; padding: 0.35rem 0.6rem; font-size: 0.85rem; }
  .small { font-size: 0.85rem; margin: 0; }
</style>
