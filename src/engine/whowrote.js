// Who Wrote That?: everyone answers a prompt, then everyone guesses who wrote each answer
// before any authors are revealed (preventing process-of-elimination on the last cards).
// Every player plays for themselves; in teams the points go to their team.
import { PROMPTS } from '../content/whowrote.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle } from './util.js';

export const T = { write: 60000, guess: 20000, show: 5500, intro: 2500 };
export const POINTS = { right: 500, fooled: 250 };
export const MAX_ANSWERS = 6; // per prompt, so big groups don't wait forever

const seen = new Set();
function choosePrompts(n) {
  const all = PROMPTS.map((_, i) => i);
  const list = [...shuffle(all.filter((i) => !seen.has(i))), ...shuffle(all.filter((i) => seen.has(i)))].slice(0, n);
  list.forEach((i) => seen.add(i));
  if (seen.size > PROMPTS.length - 10) seen.clear();
  return list;
}

const writersLeft = (g) => g.playersHere().filter((pid) => !g.state.who.answers[pid]);

function startRound(g) {
  const s = g.state;
  const w = s.who;
  w.round += 1;
  w.prompt = PROMPTS[w.list[w.round - 1]];
  w.answers = {};
  w.queue = [];
  w.suspects = [];
  w.idx = -1;
  w.total = 0;
  w.author = null;
  w.text = null;
  w.guesses = {};
  w.gained = {};
  w.crowd = {};
  w.crowdPicked = {};
  w.crowdCount = 0;
  g.mem.whoAnswers = {};
  g.mem.whoQueue = [];
  g.mem.whoGuesses = {};
  g.mem.whoCrowd = {};
  g.clearPrivate();
  w.until = g.now() + (w.round === 1 ? T.intro : 0) + g.pace(T.write);
  s.phase = 'wwrite';
  g.save();
}

function write(g, from, text) {
  const s = g.state;
  const w = s.who;
  if (s.phase !== 'wwrite' || !g.unitOf(from) || w.answers[from]) return;
  const clean = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 60);
  if (!clean) return;
  g.mem.whoAnswers = g.mem.whoAnswers || {};
  g.mem.whoAnswers[from] = clean;
  w.answers[from] = true;
  g.setPrivate(from, { who: { ownText: clean, ownIdx: -1 } });
  if (!writersLeft(g).length) startGuessing(g);
  else g.save();
}

function startGuessing(g) {
  const w = g.state.who;
  const answers = g.mem.whoAnswers || {};
  const queue = shuffle(Object.keys(answers).length ? Object.keys(answers) : Object.keys(w.answers)).slice(0, MAX_ANSWERS);
  g.mem.whoQueue = queue;
  w.queue = []; // hidden so author order cannot be read from public state
  w.suspects = shuffle([...queue]);
  w.total = queue.length;
  w.idx = -1;
  g.mem.whoGuesses = {};
  g.mem.whoCrowd = {};
  queue.forEach((pid, idx) => {
    const ownText = answers[pid] || (typeof w.answers[pid] === 'string' ? w.answers[pid] : '');
    g.setPrivate(pid, { who: { ownText, ownIdx: idx } });
  });
  if (queue.length < 2) { endRound(g); return; } // nothing to guess with fewer than 2 answers
  nextGuess(g);
}

function nextGuess(g) {
  const s = g.state;
  const w = s.who;
  const queue = g.mem.whoQueue?.length ? g.mem.whoQueue : w.queue;
  const answers = g.mem.whoAnswers || {};
  if (w.idx >= 0) g.mem.whoGuesses[w.idx] = { ...w.guesses };
  w.idx += 1;
  if (w.idx >= queue.length) { startShow(g); return; }
  const author = queue[w.idx];
  w.author = null; // hidden until all cards have been guessed
  w.text = answers[author] || (typeof w.answers[author] === 'string' ? w.answers[author] : '');
  w.guesses = {};
  w.gained = {};
  w.crowd = {};
  w.crowdPicked = {};
  w.crowdCount = 0;
  w.until = g.now() + g.pace(T.guess);
  s.phase = 'wguess';
  g.save();
}

function guess(g, from, pid) {
  const s = g.state;
  const w = s.who;
  const queue = g.mem.whoQueue?.length ? g.mem.whoQueue : w.queue;
  const author = queue[w.idx];
  if (s.phase !== 'wguess' || !g.unitOf(from) || from === author || w.guesses[from]) return;
  if (!w.suspects.includes(pid) || pid === from) return;
  w.guesses[from] = pid;
  // Everyone except the writer guesses.
  const left = g.playersHere().filter((p) => p !== author && !w.guesses[p]);
  if (!left.length) nextGuess(g);
  else g.save();
}

function crowdGuess(g, from, pid) {
  const s = g.state;
  const w = s.who;
  if (s.phase !== 'wguess' || !s.audience[from] || w.crowdPicked[from]) return;
  if (!w.suspects.includes(pid)) return;
  g.mem.whoCrowd = g.mem.whoCrowd || {};
  g.mem.whoCrowd[w.idx] = g.mem.whoCrowd[w.idx] || {};
  g.mem.whoCrowd[w.idx][from] = pid;
  w.crowdPicked[from] = true;
  w.crowdCount = Object.keys(w.crowdPicked).length;
  g.save();
}

function startShow(g) {
  const w = g.state.who;
  w.idx = -1;
  nextShow(g);
}

function nextShow(g) {
  const s = g.state;
  const w = s.who;
  const queue = g.mem.whoQueue?.length ? g.mem.whoQueue : w.queue;
  const answers = g.mem.whoAnswers || {};
  w.idx += 1;
  if (w.idx >= queue.length) { endRound(g); return; }
  const author = queue[w.idx];
  const guesses = (g.mem.whoGuesses && g.mem.whoGuesses[w.idx]) || {};
  const crowd = (g.mem.whoCrowd && g.mem.whoCrowd[w.idx]) || {};
  w.author = author;
  w.text = answers[author] || (typeof w.answers[author] === 'string' ? w.answers[author] : '');
  w.guesses = guesses;
  w.crowd = { ...crowd };
  w.crowdPicked = {};
  w.crowdCount = Object.keys(crowd).length;
  w.gained = {};
  for (const [pid, pick] of Object.entries(guesses)) {
    if (pick === author) { g.award(pid, POINTS.right, w.gained); g.stat(pid, 'eye'); }
    else { g.award(author, POINTS.fooled, w.gained); g.stat(author, 'fooled'); g.stat(pid, 'gotFooled'); }
  }
  w.until = g.now() + T.show;
  s.phase = 'wshow';
  g.save();
}

function endRound(g) {
  const w = g.state.who;
  if (w.round >= w.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.who = s.who ?? null;
    if (s.who) {
      const w = s.who;
      for (const k of ['answers', 'guesses', 'gained', 'crowd', 'crowdPicked']) w[k] = w[k] || {};
      w.queue = w.queue || [];
      w.suspects = w.suspects || w.queue;
      w.list = w.list || [];
      w.total = w.total || w.queue.length;
      w.crowdCount = w.crowdCount || 0;
      w.author = w.author ?? null;
      w.text = w.text ?? null;
    }
  },
  reset(s) { s.who = null; },
  start(g) {
    const s = g.state;
    const list = choosePrompts(lengthOf(s.settings).rounds);
    s.who = { rounds: list.length, round: 0, list };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'wwrite') write(g, from, input.text);
    if (input.type === 'wguess') guess(g, from, String(input.pid || ''));
    if (input.type === 'wcrowd') crowdGuess(g, from, String(input.pid || ''));
  },
  tick(g, now) {
    const s = g.state;
    const w = s.who;
    if (!w) return;
    if (s.phase === 'wwrite' && now >= w.until) startGuessing(g);
    else if (s.phase === 'wguess' && now >= w.until) nextGuess(g);
    else if (s.phase === 'wshow' && g.resultDone(w.until)) nextShow(g);
  }
};

