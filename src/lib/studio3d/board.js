// Brain Board in the 3D studio: it plays on the booth stage (booths.js), with everything on the
// one big screen (boardscreen.js). Here: who is lit, the booth captions, and the big moments.
export { BoothStage as Stage } from './booths.js';
export { boardScreen as screen } from './boardscreen.js';

/* ---------------------------------------------------------------- booths & big moments */

/** Who is lit, each booth's caption, who wears the crown. */
export function podiums(s) {
  const fin = s.final, cur = s.current, ph = s.phase;
  const lit = ph === 'board' ? s.turn
    : ph === 'answer' ? cur?.buzzUnit
    : ph === 'reveal' && cur?.result === 'correct' ? (cur.winner && s.units[cur.winner] ? cur.winner : cur.buzzUnit)
    : ph === 'finalReveal' && fin && fin.revealIdx >= 0 ? fin.order?.[fin.revealIdx]
    : null;
  const top = Math.max(...s.unitOrder.map((u) => s.units[u]?.score || 0));
  const leaders = s.unitOrder.filter((u) => top > 0 && (s.units[u]?.score || 0) === top);
  const out = {};
  for (const uid of s.unitOrder) {
    let status = '', color = '#ffffff';
    if (ph === 'board' && uid === s.turn) { status = 'picking…'; color = '#ffd23f'; }
    else if ((ph === 'question' || ph === 'answer') && cur?.wrongs?.some((w) => w.uid === uid)) { status = 'locked out'; color = '#ff8a9a'; }
    else if (ph === 'answer' && uid === cur?.buzzUnit) { status = 'answering…'; color = '#ffd23f'; }
    else if (ph === 'reveal' && uid === lit) { status = '✅ got it!'; color = '#5ef08f'; }
    else if (ph === 'finalBet' && fin) { const b = fin.bets?.[uid] !== undefined; status = b ? '🔒 bet locked' : '🤔 thinking…'; color = b ? '#5ef08f' : '#ffffff'; }
    else if (ph === 'finalQ' && fin) { const a = !!fin.answers?.[uid]; status = a ? '🔒 locked in' : '✍️ answering…'; color = a ? '#5ef08f' : '#ffffff'; }
    else if (ph === 'finalReveal' && fin) {
      const i = (fin.order || []).indexOf(uid);
      if (i >= 0 && i <= fin.revealIdx) {
        const a = fin.answers?.[uid];
        const ok = !!fin.judged?.[uid];
        status = `${ok ? '✅' : '❌'} ${a ? fin.options[a.i] : 'no answer'}`;
        color = ok ? '#5ef08f' : '#ff8a9a';
      } else status = '???';
    }
    out[uid] = { lit: uid === lit, out: status === 'locked out', status, statusColor: color, crown: leaders.length === 1 && leaders[0] === uid };
  }
  return out;
}

/** A big moment (studio flashes, crowd jumps up): a key that changes each time, and how long. */
export function party(s) {
  const cur = s.current, fin = s.final;
  if (s.phase === 'reveal' && cur?.result === 'correct') return { key: `${cur.c}-${cur.r}`, delay: 0.35, len: 3.6 };
  if (s.phase === 'finalReveal' && fin && fin.revealIdx >= 0) {
    const uid = fin.order?.[fin.revealIdx];
    if (uid && fin.judged?.[uid]) return { key: `final-${uid}`, delay: 0, len: 2.6 };
  }
  return null;
}

/** Someone is on the spot: the studio goes dark and only their booth stays lit. */
export const spotlight = (s) => s.phase === 'answer' || (s.phase === 'finalReveal' && s.final?.revealIdx >= 0);
