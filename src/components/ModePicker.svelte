<script>
  // Game mode, length and pace pickers and the Start button (VIP phone).
  // Kept clean on purpose (user asked): no panel around it, a 3-wide tile grid, one line about
  // the chosen game, and length + pace as two small rows without extra detail lines.
  import { MODES, GROUP_LIST, modesIn, PACE } from '../lib/modes.js';
  import { MAX_SOLO } from '../lib/room.js';
  import { sfx } from '../lib/sound.js';

  let { s, send, title = 'Pick a game' } = $props();
  const n = $derived(s.order.length);
  const mode = $derived(MODES[s.settings.game]);
  const lengths = $derived(Object.entries(mode.lengths).filter(([k, l]) => !l.hidden || s.settings.length === k));
  // Which group tab is open. Starts on the group of the chosen game.
  let picked = $state(null);
  const tab = $derived(picked || mode.group);
  // "~15 min" from a length's detail, shown small under its button
  const mins = (l) => (l.detail || '').match(/~\s*\d+\s*min/)?.[0].replace(/\s+/g, ' ') || '';
  const blocked = $derived(n < mode.min || (mode.needsPack && !Object.keys(s.pack || {}).length));
</script>

<div class="picker">
  <h3>{title}</h3>
  {#if GROUP_LIST.length > 1}
    <div class="tabs">
      {#each GROUP_LIST as g}
        <button class="tab" class:on={tab === g.id} onclick={() => { sfx.pop(); picked = g.id; }}>
          <span>{g.icon}</span>{g.label}
        </button>
      {/each}
    </div>
  {/if}
  <div class="modes">
    {#each modesIn(tab) as id}
      {@const m = MODES[id]}
      <button class="mode" class:on={s.settings.game === id} style="--mc:{m.color}" onclick={() => { sfx.pop(); send('settings', { game: id }); }}>
        <span class="mi">{m.icon}</span>
        <span class="mn">{m.name}</span>
      </button>
    {/each}
  </div>
  <!-- One line about the chosen game, instead of a tagline on every tile -->
  {#key s.settings.game}<p class="about pop-in" style="--mc:{mode.color}"><b>{mode.name}</b> {mode.tagline}</p>{/key}

  <div class="opts">
    <div class="row">
      <span class="lab">Length</span>
      <div class="seg">
        {#each lengths as [key, l]}
          <button class="len" class:on={s.settings.length === key} onclick={() => { sfx.pop(); send('settings', { length: key }); }}>
            {l.label}{#if mins(l)}<small>{mins(l)}</small>{/if}
          </button>
        {/each}
      </div>
    </div>
    <div class="row">
      <span class="lab">Pace</span>
      <div class="seg" aria-label="Pace">
        {#each Object.entries(PACE) as [key, p]}
          <button class="len" class:on={(s.settings.pace || 'normal') === key} onclick={() => { sfx.pop(); send('settings', { pace: key }); }}>{p.icon} {p.label}</button>
        {/each}
      </div>
    </div>
  </div>

  {#if n < mode.min}
    <p class="warn">{mode.name} needs at least {mode.min} players.</p>
  {:else if mode.needsPack && !Object.keys(s.pack || {}).length}
    <p class="warn">Write at least one question first ✍️</p>
  {/if}
  <button class="btn green big block" disabled={blocked} onclick={() => send('start')}>
    ▶ Start {mode.name}{n > MAX_SOLO ? ' (teams)' : ''}
  </button>
</div>

<style>
  .picker { display: flex; flex-direction: column; gap: 0.8rem; text-align: center; }
  .picker h3 { font-size: 1.2rem; }
  .tabs { display: flex; gap: 0.3rem; background: var(--well); padding: 0.3rem; border-radius: 18px; }
  .tab {
    flex: 1; display: flex; flex-direction: column; align-items: center; gap: 0.05rem;
    padding: 0.35rem 0.2rem; border-radius: 14px; font-weight: 900; font-size: 0.78rem; color: var(--muted);
  }
  .tab span { font-size: 1.1rem; }
  .tab.on { background: var(--surface-hi); color: #fff; box-shadow: 0 4px 0 var(--edge); }

  .modes { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.55rem; }
  .mode {
    display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 0.3rem;
    padding: 0.55rem 0.3rem 0.5rem; border-radius: 18px; min-height: 5.2rem;
    background: var(--surface); box-shadow: 0 5px 0 var(--edge);
    transition: transform 0.12s cubic-bezier(0.3, 1.6, 0.5, 1), background 0.2s, box-shadow 0.2s;
  }
  .mode:active { transform: translateY(4px); box-shadow: 0 1px 0 var(--edge); }
  .mode.on {
    background: var(--mc); color: #fff;
    box-shadow: 0 5px 0 color-mix(in srgb, var(--mc) 60%, #1a0640), 0 0 0 3px #fff;
  }
  /* icon tile: the mode colour lives here, not on a strip */
  .mi {
    width: 2.4rem; height: 2.4rem; border-radius: 13px; display: grid; place-items: center;
    font-size: 1.4rem; background: color-mix(in srgb, var(--mc) 38%, transparent);
  }
  .mode.on .mi { background: rgba(255, 255, 255, 0.25); }
  .mn { font-family: var(--font-display); font-size: 0.88rem; line-height: 1.05; }

  .about { margin: 0; font-size: 0.9rem; color: var(--muted); min-height: 2.4em; }
  .about b { color: var(--mc); font-family: var(--font-display); font-weight: 400; }

  .opts { display: flex; flex-direction: column; gap: 0.45rem; }
  .row { display: flex; align-items: center; gap: 0.5rem; }
  .lab { flex: none; width: 3.6rem; text-align: left; font-size: 0.8rem; font-weight: 900; color: var(--muted); }
  .seg { flex: 1; display: flex; gap: 0.25rem; background: var(--well); padding: 0.25rem; border-radius: 14px; }
  .len {
    flex: 1; padding: 0.4rem 0.2rem; border-radius: 11px; font-family: var(--font-display); font-size: 0.95rem;
    color: var(--muted); display: flex; flex-direction: column; align-items: center; line-height: 1.1;
  }
  .len small { font-family: var(--font-body); font-weight: 800; font-size: 0.66rem; opacity: 0.8; }
  .len.on { background: var(--surface-hi); color: #fff; box-shadow: 0 3px 0 var(--edge); }
  .warn { color: var(--sun); margin: 0; font-weight: 900; }

  @media (max-height: 700px) {
    .picker { gap: 0.55rem; }
    .mode { min-height: 4.4rem; padding: 0.4rem 0.25rem; }
    .mi { width: 2rem; height: 2rem; font-size: 1.15rem; }
    .about { min-height: 0; }
  }
</style>
