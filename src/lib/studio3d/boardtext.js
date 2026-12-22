// What Brain Board says on the strip along the bottom of the big screen: whose pick, buzz now,
// who is answering, who got it. No 3D in here, so the page can read it out too.
import { T } from '../../engine/board.js';

/** { text, color, tone?, until?, total? }: until/total make the strip a countdown bar. */
export function stripFor(s) {
  const cur = s.current, fin = s.final, ph = s.phase;
  const unit = (id) => (id ? s.units[id] : null);
  const RED = '#ff4757', GREEN = '#16a34a', DIM = '#4a35c4';
  if (ph === 'board' && unit(s.turn)) {
    const u = unit(s.turn);
    return { text: `${s.board?.comeback ? '🆘 Comeback! ' : ''}${u.name} ${s.teamMode ? 'pick' : 'picks'} the next question`, color: u.color };
  }
  if (ph === 'question' && cur) {
    return cur.open ? { text: 'BUZZ NOW!', color: RED, tone: 'go', until: cur.closeAt, total: T.buzz } : { text: 'Read it… buzzers open soon', color: DIM };
  }
  if (ph === 'answer' && cur) {
    const u = unit(cur.buzzUnit), p = s.players[cur.buzzer];
    return { text: `${p?.name || u?.name || ''}${s.teamMode && u ? ` (${u.name})` : ''} is answering…`, color: u?.color || RED, until: cur.answerUntil, total: T.answer };
  }
  if (ph === 'reveal' && cur) {
    const w = unit(cur.winner) || (cur.result === 'correct' ? unit(cur.buzzUnit) : null);
    return cur.result === 'correct' && w ? { text: `${w.name} got it! +${cur.value}`, color: GREEN } : { text: `The answer: ${cur.answer}`, color: DIM };
  }
  if (ph === 'finalBet' && fin) return { text: 'Bet on your phones!', color: RED, until: fin.betUntil, total: T.bet };
  if (ph === 'finalQ' && fin) return { text: 'Answer on your phone!', color: RED, tone: 'go', until: fin.until, total: T.final };
  if (ph === 'finalReveal' && fin) return fin.revealIdx >= 0 ? { text: `The answer: ${fin.answer}`, color: GREEN } : { text: '🥁 Drumroll please…', color: DIM, tone: 'go' };
  return { text: '', color: DIM };
}
