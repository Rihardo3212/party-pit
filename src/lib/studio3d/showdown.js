// Showdown in the 3D studio: the category wheel (all trivia categories), the shared quiz
// console for the questions, big cards for "last place picks" and the bets, and the final:
// the two finalists light up and win stars on poles beside their podiums.
import { THREE, FONT, BODY, C, gloss, rbox, canvasTex, fitText, decal, disposeTree, clamp01, easeOutBack, easeOutCubic } from './kit.js';
import { buildWheel, spinAngle } from './wheel.js';
import { buildQuiz, confetti } from './quiz.js';
import { T, BETS, POINTS, WHEEL, catById } from '../../engine/showdown.js';

const FINAL = new Set(['sdback', 'sdfq', 'sdfreveal', 'sdfwin']);
const finalists = (sd) => (sd?.final ? [sd.final.a, sd.final.b] : []);
const playersOf = (s, uid) => Object.keys(s.players || {}).filter((pid) => s.players[pid]?.unit === uid);
const colorOf = (s, pid) => (s.teamMode ? s.units[s.players[pid]?.unit]?.color : s.players[pid]?.color) || '#888';
const signed = (n) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/* ---------------------------------------------------------------- cards (categories, bets) */

const CW = 2.75, CH = 1.45, CGAP = 0.2;

function buildCards() {
  const g = new THREE.Group();
  let cards = [], sig = '';
  const anim = { inAt: -99, outAt: null };

  /** list: [{ icon, title, sub, color }] */
  function set(list, t) {
    const k = JSON.stringify(list);
    if (k === sig) return;
    sig = k;
    for (const c of cards) { g.remove(c.g); disposeTree(c.g); }
    const n = list.length;
    cards = list.map((it, i) => {
      const cg = new THREE.Group();
      cg.position.x = (i - (n - 1) / 2) * (CW + CGAP);
      g.add(cg);
      const base = rbox(CW, CH, 0.3, 0.22, gloss(new THREE.Color(it.color).multiplyScalar(0.5)));
      base.position.z = -0.08;
      const cap = rbox(CW - 0.1, CH - 0.1, 0.26, 0.2, gloss(it.color, { roughness: 0.45, envMapIntensity: 0.25 }));
      cap.position.z = 0.06;
      const tex = canvasTex(800, 420, (c, w, h) => {
        c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = `150px ${FONT}`;
        c.fillText(it.icon, w / 2, 112);
        c.fillStyle = '#fff';
        c.shadowColor = 'rgba(20,8,60,0.5)'; c.shadowOffsetY = 6;
        fitText(c, it.title, w - 70, 96);
        c.fillText(it.title, w / 2, it.sub ? 262 : 290);
        if (it.sub) {
          c.shadowOffsetY = 3;
          c.fillStyle = 'rgba(255,255,255,0.92)';
          fitText(c, it.sub, w - 90, 54, BODY, '800');
          c.fillText(it.sub, w / 2, 352);
        }
      });
      const d = decal(CW - 0.2, (CW - 0.2) * 420 / 800, tex);
      d.position.z = 0.2;
      cg.add(base, cap, d);
      return { g: cg, i };
    });
    if (anim.outAt === null) anim.inAt = t;
  }

  function tick(t, still) {
    const outK = anim.outAt === null ? 0 : clamp01((t - anim.outAt) / 0.3);
    g.visible = t >= anim.inAt && outK < 1;
    if (!g.visible) return;
    for (const c of cards) {
      const k = clamp01((t - anim.inAt - 0.25 - c.i * 0.12) / 0.5);
      const e = still ? (k > 0 ? 1 : 0) : easeOutBack(k);
      c.g.rotation.y = (1 - e) * Math.PI / 2;
      c.g.visible = k > 0;
      c.g.scale.setScalar(Math.max(0.001, 1 - easeOutCubic(outK)));
      c.g.position.y = still ? 0 : Math.sin(t * 2 + c.i * 1.3) * 0.04;
    }
  }

  return {
    group: g, set, tick,
    show(t) { if (anim.outAt !== null) { anim.outAt = null; anim.inAt = t; } },
    hide(t) { if (anim.outAt === null) anim.outAt = t; },
    dispose() { disposeTree(g); }
  };
}

/* ---------------------------------------------------------------- the screen */

const QUIZ_Y = 2.95;
// The cards stand where the answer keys go
const CARDS_Y = QUIZ_Y + 0.07;

export function buildScreen(scene) {
  const root = new THREE.Group();
  scene.add(root);
  const wheel = buildWheel(WHEEL, { hub: '⚔️' });
  wheel.group.position.set(0, 4.15, -0.7);
  root.add(wheel.group);
  const quiz = buildQuiz();
  quiz.group.position.set(0, QUIZ_Y, -0.8);
  root.add(quiz.group);
  const cards = buildCards();
  cards.group.position.set(0, CARDS_Y, -0.6);
  cards.hide(0);
  root.add(cards.group);
  const party = confetti(scene);
  const view = { name: null, wheelIn: -99, wheelOut: null };
  const st = { sig: '', opts: '', burst: null, s: null };

  function show(name, t) {
    if (view.name === name) return;
    const from = view.name;
    view.name = name;
    if (name === 'wheel') {
      quiz.hide(t);
      cards.hide(t);
      view.wheelIn = from === 'quiz' ? t + 0.3 : t;
      view.wheelOut = null;
    } else {
      if (from === 'wheel') view.wheelOut = t;
      quiz.show(t + (from === 'wheel' ? 0.3 : 0));
    }
  }

  // Where to aim the confetti: the right answer's key, or the middle of the sign
  function fire(at, t) {
    const p = new THREE.Vector3();
    (at || quiz.group).getWorldPosition(p);
    if (!at) p.y += 2.2;
    party.fire(p, t);
  }

  function update(s, { t, now }) {
    const sd = s.sd;
    st.s = s;
    if (!sd) return;
    const ph = s.phase;
    if (ph === 'sdspin') { show('wheel', t); return; }
    show('quiz', t);
    const cat = sd.cat ? catById(sd.cat) : null;
    const f = sd.final;
    const U = (id) => s.units[id];
    const inFinal = FINAL.has(ph);
    const roundChip = inFinal ? `🏆 The Final${f?.round ? ` · question ${f.round}` : ''}` : `Question ${sd.round} of ${sd.rounds}`;
    const asking = ph === 'sdq' || ph === 'sdfq';
    const revealing = ph === 'sdreveal' || ph === 'sdfreveal';

    // A new step of the game: flip the console in again
    const sig = `${asking || revealing ? 'q' : ph}|${sd.round}|${f?.round || 0}|${sd.question?.q || ''}`;
    if (sig !== st.sig) { st.sig = sig; quiz.replay(t); }

    if ((asking || revealing) && sd.question) {
      cards.hide(t);
      const q = sd.question;
      const qk = q.q + q.options.join('|');
      if (qk !== st.opts) { st.opts = qk; quiz.setOptions(q.options); }
      quiz.setQuestion(q.q);
      quiz.setPlaque(null);
      quiz.setChips(cat ? [[`${cat.icon} ${cat.name}`, cat.color], [roundChip, C.sun]] : [[roundChip, C.sun]]);
      quiz.setMarquee(inFinal ? '#ffc400' : cat?.color || '#e11d48', asking);
      quiz.setRing(asking ? sd.until - Math.max(now, sd.startAt || 0) : null, ph === 'sdfq' ? T.fq : T.q);
      const who = Object.keys(sd.answers || {});
      for (const k of quiz.keys) {
        const tags = revealing ? who.filter((pid) => sd.answers[pid] === k.i).map((pid) => ({ text: s.players[pid]?.name || '?', color: colorOf(s, pid) })) : [];
        quiz.drawKey(k, tags);
        quiz.setKeyState(k, revealing && sd.answer != null ? (k.i === sd.answer ? 'correct' : 'faded') : 'plain', t);
      }
      const won = ph === 'sdreveal' ? Object.values(sd.results || {}).some((r) => r.right) : !!f?.point;
      if (revealing && won && st.burst !== sig) { st.burst = sig; fire(quiz.keys[sd.answer]?.g, t + 0.35); }
      return;
    }

    // Everything else: a title on the sign, and cards or a plaque below it
    if (st.opts !== '') { st.opts = ''; quiz.setOptions([]); }
    if (ph === 'sdchoose') {
      const ch = U(sd.chooser);
      quiz.setQuestion(`${ch?.name || '?'} ${s.teamMode ? 'choose' : 'chooses'} the category…`, { title: '🫵 Last place picks!' });
      quiz.setChips([[roundChip, C.sun]]);
      quiz.setMarquee(ch?.color || '#e11d48', true);
      quiz.setRing(sd.until - now, T.choose);
      quiz.setPlaque(null);
      cards.set(sd.options.map(catById).filter(Boolean).map((k) => ({ icon: k.icon, title: k.name, color: k.color })), t);
      cards.show(t);
    } else if (ph === 'sdbet' && cat) {
      quiz.setQuestion('Place your bets on your phone!', { title: `${cat.icon} ${cat.name}`, titleColor: `#${new THREE.Color(cat.color).multiplyScalar(0.8).getHexString()}` });
      quiz.setChips([[roundChip, C.sun]]);
      quiz.setMarquee(cat.color, true);
      quiz.setRing(sd.until - now, T.bet);
      quiz.setPlaque(null);
      const tint = { 1: '#2f9e5b', 2: '#f97316', 3: '#e11d48' };
      cards.set(Object.entries(BETS).map(([k, b]) => ({ icon: b.icon, title: `${b.label} ×${k}`, sub: b.lose ? `wrong = −${b.lose}` : 'no risk', color: tint[k] })), t);
      cards.show(t);
    } else if (ph === 'sdback' && f) {
      cards.hide(t);
      const others = Object.keys(s.players || {}).some((pid) => !finalists(sd).includes(s.players[pid]?.unit) && s.players[pid]?.unit);
      quiz.setQuestion(`${U(f.a)?.name} vs ${U(f.b)?.name}`, { title: '⚔️ The Final Showdown ⚔️' });
      quiz.setChips([[`First to ${POINTS.stars} stars wins`, C.sun]]);
      quiz.setMarquee('#ffc400', true);
      quiz.setRing(sd.until - now, others ? T.back : T.meet);
      quiz.setPlaque(others ? `📣 Everyone else: back a finalist! Right = +${POINTS.back}` : '⭐ Fastest right answer gets the star!', 'plain', t);
    } else if (ph === 'sdfwin' && f?.winner) {
      cards.hide(t);
      const w = U(f.winner);
      quiz.setQuestion(`${w?.name} ${s.teamMode ? 'win' : 'wins'} the Showdown!`, { title: '🏆 Champion! 🏆', titleColor: '#d99a00' });
      quiz.setChips([]);
      quiz.setMarquee('#ffc400', true);
      quiz.setRing(null);
      const paid = Object.keys(f.paid || {}).length;
      quiz.setPlaque(`+${POINTS.win} for the win${paid ? ` · ${paid} backer${paid > 1 ? 's' : ''} +${POINTS.back}` : ''}`, 'correct', t);
      if (st.burst !== sig) { st.burst = sig; fire(null, t + 0.3); fire(null, t + 1.3); }
    }
  }

  function tick(t, still = false, now = 0) {
    const sd = st.s?.sd;
    // The wheel pops in, spins with the game clock, and drops away for the bets
    const inK = clamp01((t - view.wheelIn) / 0.5);
    const outK = view.wheelOut === null ? 0 : clamp01((t - view.wheelOut) / 0.3);
    const vis = view.name === 'wheel' ? t >= view.wheelIn : view.wheelOut !== null && outK < 1;
    wheel.group.visible = vis;
    if (vis) {
      wheel.group.scale.setScalar(Math.max(0.001, (still ? 1 : easeOutBack(inK)) * (1 - outK)));
      let angle = 0, landed = -1;
      // Round 1 starts with the intro: the wheel waits for it, then spins in time with the banner
      if (sd?.spin) ({ angle, landed } = spinAngle({ n: WHEEL.length, to: sd.spin.to, turns: sd.spin.turns, start: sd.until - T.spin, duration: T.spin - 400, now, still }));
      wheel.set(angle, landed, t, still);
    }
    quiz.tick(t, still);
    cards.tick(t, still);
    if (!still) party.tick(t);
  }

  return {
    update, tick,
    dispose() { wheel.dispose(); quiz.dispose(); cards.dispose(); }
  };
}

/* ---------------------------------------------------------------- podiums & big moments */

export function podiums(s) {
  const sd = s.sd, ph = s.phase, f = sd?.final;
  const fin = finalists(sd);
  const out = {};
  const top = Math.max(...s.unitOrder.map((u) => s.units[u].score || 0));
  const leaders = s.unitOrder.filter((u) => (s.units[u].score || 0) === top && top > 0);
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff', lit = false;
    const members = playersOf(s, uid);
    const answered = members.filter((pid) => sd?.answers?.[pid] !== undefined).length;
    const lock = () => {
      if (members.length > 1) return answered ? [`🔒 ${answered}/${members.length} in`, answered === members.length ? '#5ef08f' : '#ffffff'] : ['thinking…', '#ffffff'];
      return answered ? ['🔒 locked in', '#5ef08f'] : ['thinking…', '#ffffff'];
    };
    // Everyone else in the final: who they back
    const backing = () => {
      const picks = [...new Set(members.map((pid) => f?.backs?.[pid]).filter(Boolean))];
      if (picks.length === 1) return [`📣 backs ${s.units[picks[0]]?.name || '?'}`, '#ffd23f'];
      if (picks.length > 1) return ['📣 split vote', '#ffd23f'];
      return [ph === 'sdback' ? 'picking a side…' : '', 'rgba(255,255,255,0.7)'];
    };
    if (!sd) { /* nothing yet */ } else if (ph === 'sdchoose') {
      if (uid === sd.chooser) { status = '🫵 picking…'; color = '#ffd23f'; lit = true; }
    } else if (ph === 'sdbet') {
      [status, color] = sd.bets?.[uid] ? ['🔒 bet placed', '#5ef08f'] : ['🤔 betting…', '#ffffff'];
    } else if (ph === 'sdq') {
      const b = sd.bets?.[uid] || 1;
      const [l, c] = lock();
      status = `${BETS[b].icon}×${b} · ${l}`; color = c;
    } else if (ph === 'sdreveal') {
      const r = sd.results?.[uid];
      if (r?.right) { status = `✅ ${signed(r.pts + (r.bonus || 0))}${r.bonus ? ' 🔥' : ''}`; color = '#5ef08f'; lit = true; }
      else if (r) { status = !answered ? 'no answer' : r.pts < 0 ? `❌ ${signed(r.pts)}` : '❌ wrong'; color = '#ff8a9a'; }
    } else if (fin.includes(uid)) {
      if (ph === 'sdback') { status = '⚔️ finalist'; color = '#ffd23f'; lit = true; }
      else if (ph === 'sdfq') [status, color] = lock();
      else if (ph === 'sdfreveal') {
        const right = members.some((pid) => sd.answers?.[pid] === sd.answer);
        if (f.point === uid) { status = '⭐ star!'; color = '#ffd23f'; lit = true; }
        else if (right) { status = '✅ too slow'; color = '#ffffff'; }
        else { status = answered ? '❌ wrong' : 'no answer'; color = '#ff8a9a'; }
      } else if (ph === 'sdfwin') {
        if (f.winner === uid) { status = `🏆 +${POINTS.win}`; color = '#ffd23f'; lit = true; }
        else { status = 'so close!'; color = '#ffffff'; }
      }
    } else if (FINAL.has(ph)) {
      if (ph === 'sdfwin') {
        const won = members.filter((pid) => f?.paid?.[pid]).length;
        [status, color] = won ? [`✅ backed the winner +${POINTS.back}`, '#5ef08f'] : backing();
      } else [status, color] = backing();
    }
    const crown = ph === 'sdfwin' ? f?.winner === uid : !FINAL.has(ph) && leaders.length === 1 && leaders[0] === uid;
    out[uid] = { lit, status, statusColor: color, crown };
  }
  return out;
}

/** The final: stars won, on the finalists' podiums. */
export function stars(s) {
  const out = {};
  const fin = FINAL.has(s.phase) ? finalists(s.sd) : [];
  for (const uid of s.unitOrder) out[uid] = fin.includes(uid) ? { n: s.sd.final.stars?.[uid] || 0, max: POINTS.stars } : null;
  return out;
}

export function party(s) {
  const sd = s.sd, f = sd?.final;
  if (s.phase === 'sdreveal' && Object.values(sd?.results || {}).some((r) => r.right)) return { key: `r-${sd.round}`, delay: 0.35, len: 3 };
  if (s.phase === 'sdfreveal' && f?.point) return { key: `f-${f.round}`, delay: 0.35, len: 2.4 };
  if (s.phase === 'sdfwin' && f?.winner) return { key: 'win', delay: 0.2, len: 6 };
  return null;
}

/** The camera: close on the question sign while everyone answers (back out wide for the answer). */
const CLOSE = new Set(['sdq', 'sdfq']);
export const shot = (s) => (CLOSE.has(s.phase) ? 'close' : 'wide');
