# Prompt: move the rest of the game modes into the 3D studio

Paste everything below the line into Gemini (Antigravity), with this repository open.

---

You're continuing work on **Party Pit**, a party game built with Svelte 5, Vite and Firebase. The big screen (TV) is the host screen and phones are the controllers. Three of the 27 game modes already play on a **3D game-show stage** built with Three.js: Brain Board (`board`), Wedge Rush (`wedge`) and Showdown (`showdown`). Your job is to move the **other modes into the same 3D studio, one at a time**, so the whole big screen feels like one TV game show.

## Before you write any code

1. Read these files fully. They are the pattern to follow:
   - `src/lib/studio3d/studio.js`: the engine (stage, camera shots, podiums, Lewis, confetti) and the contract a game module must meet.
   - `src/lib/studio3d/wedge.js`: the smallest complete game module. Start here.
   - `src/lib/studio3d/showdown.js` and `src/lib/studio3d/board.js`: bigger examples (cards, a board of tiles, a final round).
   - `src/lib/studio3d/quiz.js`: the shared **quiz console**. It's a marquee sign for the question, answer keys A–D, chips, a timer ring and a plaque. Most trivia modes can reuse it.
   - `src/lib/studio3d/wheel.js`: a reusable prize wheel. `src/lib/studio3d/podium.js`: contestant podiums, with pies, stars, a crown and a status line.
   - `src/lib/studio3d/kit.js`: renderer, materials (`lacquer`, `satin`, `metal`, `chrome`, `matte`, `felt`, `glow`), `rbox`, `canvasTex`, `fitText`, `wrapText`, `decal`, `bulbChain`, `disposeTree` and easing helpers.
   - `src/lib/studio3d.svelte.js` (`STUDIO_PHASES`: which game phases show in 3D) and `src/components/Studio3D.svelte` (the `GAMES` map that loads each module).
   - `src/pages/Host.svelte`: look for `studioOn`, `BoardOverlay`, `WedgeOverlay` and `ShowdownOverlay`. Also read `src/views/host/WedgeOverlay.svelte` and `ShowdownOverlay.svelte`: the 2D text banners drawn on top of the 3D picture.
2. Look at the pictures in `docs/3d-preview/` to see the look you need to match.
3. For each mode, read its rules in `src/engine/<mode>.js` (phases, timers, what's stored in the room state) and its current 2D screen in `src/views/host/<Name>Stage.svelte`. Everything the 2D screen shows must still be readable in 3D.

## How a mode goes 3D (repeat for each one)

1. **Create `src/lib/studio3d/<mode>.js`** with the same exports as `wedge.js`:
   - `buildScreen(scene)` builds what stands in the middle of the stage. It returns `{ update(s, { t, now }), tick(t, still, now), dispose() }`.
   - `podiums(s)` returns `{ [unitId]: { lit, status, statusColor, crown } }`: the status line under each player (e.g. `🔒 locked in`, `✅ +500`).
   - `party(s)` returns `{ key, delay, len }` when confetti should fire, otherwise `null`.
   - Optional: `shot(s)` returns `'close'` while everyone is answering and `'wide'` otherwise. Also optional: `pies(s)` and `stars(s)`, if the mode tracks those on the podium.
2. **Register it.** Add the mode's 3D phases to `STUDIO_PHASES` in `src/lib/studio3d.svelte.js` and its loader to `GAMES` in `src/components/Studio3D.svelte`. Leave phases that don't fit 3D (e.g. long text entry screens) in 2D. The studio switches back automatically.
3. **Add an overlay**, `src/views/host/<Name>Overlay.svelte`, like `WedgeOverlay.svelte`. It holds the short 2D banners over the 3D picture: instructions, "answer on your phone", the countdown. Wire it into `Host.svelte` with `{:else if game === '<mode>' && studioOn}` placed **before** the existing 2D branch for that mode.
4. **Reuse before you build.** Use the quiz console for questions and answers, the wheel for spins, the podiums for per-player state, and `canvasTex` + `fitText`/`wrapText` with `FONT` for any text on a 3D surface. Only build a new prop when the mode really needs one. Ideas:
   - a number slider or dial for Closest Call and Higher or Lower
   - a timeline rail with cards for Timeline
   - a big globe or map screen for Pin Drop
   - an easel or video wall showing the phone drawings for Doodle Dash, Memory Sketch, Scribble Chain and Emoji Charades
   - a card table for Blackjack
   - an auction podium with a gavel for Bid & Name
   - a ladder of clue plaques for Clue Ladder
   - a top-5 reveal board for Top 5
   - two big buckets for Two Buckets
   - a pixelated picture screen for Pixel Peek
   - a speaker or record player for Hum Hunt
   - answer cards that flip for Fake Out, Who Wrote That?, Caption Clash, Inside Jokes, Hot Take, Odd One Out and Who Knows Who
5. **Keep the camera moving like the other modes**: close on the console or prop while people answer, wide for reveals. The engine handles the glide. You only return the shot name.

## Order

Do one mode per step, and stop after each one so it can be checked:

1. **Trivia** modes that can mostly reuse the quiz console: `closest`, `hilo`, `top5`, `ladder`, `buckets`, `auction`, `peek`, `timeline`, `pindrop`, `hum`, `fakeout`.
2. **Social** modes: `oddone`, `whowrote`, `hottake`, `jokes`, `know`, `caption`.
3. **Drawing** modes: `doodle`, `sketch`, `scribble`, `emoji`. Drawings come in as data from the phones. Draw them onto a canvas texture.
4. **Action** modes: `reflex`, `blackjack`.
5. **Party Mix** (`mix`) last. It plays rounds of other modes, so check how it hands off to them and make sure each round uses that mode's 3D module.

## Rules

- **Don't break 2D.** 3D is experimental and off by default (⚙️ menu → "3D studio"). It also turns itself off on slow screens (`studio3d.failed`). Every mode must still work fully in 2D. Don't delete or change the existing `<Name>Stage.svelte` screens except to fix a real bug.
- **Phones stay as they are.** Only the TV screen changes.
- **Don't change Lewis, the set, the crowd, the lights or the podium look** unless a mode truly needs something new from them. If it does, add an option and keep the default behaviour the same.
- **Match the look.** Bright, glossy game-show colours, chunky rounded shapes, bulb marquees and the same materials from `kit.js`. Don't give everything the same plain glossy plastic. Keep it an original design: don't copy the set, logo or props of any real TV show.
- **Readable from the sofa.** Test at 1280×720. Question text and answers must be big, never cut off, and never hidden behind a banner, Lewis's speech bubble or the podiums.
- **In time with the game.** Anything tied to the game (timers, reveals, spins) must use the game clock `now` that's passed in, never `Date.now()`, so the TV and the phones agree. Animations are time-based, not frame-based. Respect `still` (no motion when it's true) and the gentle camera mode.
- **Fast.** No new real-time lights per object, no allocations inside `tick`, instanced meshes for repeated things, and `disposeTree` everything in `dispose()`. Avoid see-through glass materials (`transmission`) except where they really matter: Lewis already uses the budget for one.
- **Code style.** Match the existing files: small functions, plain-English comments that say *why*, no new dependencies.

## Checking your work (after every mode)

1. `npm run build`: no errors.
2. `npm run bots`: plays every mode with bot players. It must end with **"0 with problems"**. Run `npm run bots -- <mode>` for just one mode.
3. `npm run screens -- <mode> --tv`: screenshots of every phase of that mode on the TV, saved to `screens/` (open `screens/index.html`). Screenshots always use 3D. Look at **every** picture: text readable, nothing overlapping, the camera framing the right thing, and podium statuses correct.
4. Run `npm run dev`, open the TV in local test mode with `?local`, turn on the 3D studio in ⚙️, and play a round with a phone or a second browser tab. In dev, `window.__studio` exposes the studio. Set `window.__studio.camOverride = { pos, look }` (two `THREE.Vector3`s) for a close-up, and set it to `null` to go back.
5. Commit each mode on its own with a clear message. Don't push to `main`: that deploys the live site. Push to a work branch and say which mode is ready to look at.

When a mode is done, report back: which phases are now 3D, which stayed 2D and why, and the screenshots to look at.
