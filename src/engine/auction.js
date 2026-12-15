// Bid & Name (Auction Trivia): live escalating auction on a broad category, then the highest
// bidder has to name that many unique valid items before time runs out!
// Valid answer lists stay in g.mem until reveal (when a few missed examples are shown).
import { AUCTION_CATS } from '../content/auction.js';
import { lengthOf } from '../lib/modes.js';
import { shuffle, pick, squash, matchGuess } from './util.js';

export const T = { intro: 2500, bid: 12000, hammer: 5500, play: 30000, reveal: 6500 };
export const POINTS = { baseWin: 300, perItem: 150, bluffBonus: 200, maxBid: 18, maxLoss: 500 };

function normalizeEntry(entry, idx) {
  const list = Array.isArray(entry) ? entry : [entry];
  return { id: idx, name: list[0], alts: list };
}

const unitsHere = (g) => {
  const here = g.state.unitOrder.filter((u) => g.unitHere(u));
  return here.length ? here : g.state.unitOrder;
};

function startRound(g) {
  const s = g.state;
  const a = s.auc;
  a.round += 1;
  const cat = g.mem.aucCats?.[a.round - 1] || pick(AUCTION_CATS);
  const pool = cat.items.map(normalizeEntry);
  g.mem.aucPool = pool;
  g.mem.aucFoundIds = new Set();
  a.cat = cat.id;
  a.title = cat.title;
  a.icon = cat.icon;
  a.maxBid = Math.min(POINTS.maxBid, pool.length);
  a.minBid = s.unitOrder.length <= 1 ? 3 : 3;
  a.bid = 0;
  a.bidder = null;
  a.by = null;
  a.passed = {};
  a.found = [];
  a.lastMiss = null;
  a.won = null;
  a.delta = 0;
  a.missed = [];
  a.mid = 0;
  a.until = g.now() + (a.round === 1 ? T.intro : 0) + g.pace(T.bid);
  s.phase = 'aubid';
  g.save();
}

function placeBid(g, from, rawN) {
  const s = g.state;
  const a = s.auc;
  const uid = g.unitOf(from);
  if (s.phase !== 'aubid' || !uid || a.passed[uid]) return;
  if (a.bidder === uid) return; // already leading
  const n = Math.floor(Number(rawN));
  const floor = a.bid ? a.bid + 1 : a.minBid;
  if (!Number.isFinite(n) || n < floor || n > a.maxBid) return;
  a.bid = n;
  a.bidder = uid;
  a.by = from;
  a.until = g.now() + g.pace(T.hammer);
  // Close immediately if max bid reached or everyone else passed (or solo player bid).
  const rivalsLeft = unitsHere(g).filter((u) => u !== uid && !a.passed[u]);
  if (a.bid >= a.maxBid || !rivalsLeft.length) startPlay(g);
  else g.save();
}

function passBid(g, from) {
  const s = g.state;
  const a = s.auc;
  const uid = g.unitOf(from);
  if (s.phase !== 'aubid' || !uid || a.passed[uid] || a.bidder === uid) return;
  a.passed[uid] = true;
  const active = unitsHere(g).filter((u) => !a.passed[u]);
  if (a.bidder && active.every((u) => u === a.bidder)) { startPlay(g); return; }
  if (!a.bidder && active.length <= 1) {
    // Everyone else passed before any bid: assign default minimum bid to the remaining unit.
    a.bidder = active[0] || unitsHere(g)[0];
    a.bid = a.minBid;
    startPlay(g);
    return;
  }
  g.save();
}

function startPlay(g) {
  const s = g.state;
  const a = s.auc;
  if (!a.bidder) {
    a.bidder = pick(unitsHere(g)) || s.unitOrder[0];
    a.bid = a.minBid;
  }
  a.found = [];
  a.lastMiss = null;
  g.mem.aucFoundIds = new Set();
  const extraMs = Math.max(0, a.bid - 5) * 2000;
  a.startAt = g.now();
  a.until = g.now() + g.pace(Math.min(50000, T.play + extraMs));
  s.phase = 'auplay';
  g.save();
}

function submitItem(g, from, text) {
  const s = g.state;
  const a = s.auc;
  if (s.phase !== 'auplay' || g.unitOf(from) !== a.bidder) return;
  const clean = String(text || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  if (!clean) return;
  const sq = squash(clean);
  if (sq.length < 2) return;

  const pool = g.mem.aucPool || [];
  const foundIds = (g.mem.aucFoundIds = g.mem.aucFoundIds || new Set());
  // Exact match first, then matchGuess close-tolerant match for longer words (avoiding false positives).
  let hit = pool.find((item) => item.alts.some((alt) => squash(alt) === sq));
  if (!hit) hit = pool.find((item) => matchGuess(clean, item.alts) === 'exact');
  if (!hit && sq.length >= 6) hit = pool.find((item) => matchGuess(clean, item.alts) === 'close');

  if (!hit) {
    a.mid = (a.mid || 0) + 1;
    a.lastMiss = { id: a.mid, text: clean, kind: 'nope', by: from };
    g.save();
    return;
  }
  if (foundIds.has(hit.id)) {
    a.mid = (a.mid || 0) + 1;
    a.lastMiss = { id: a.mid, text: hit.name, kind: 'dup', by: from };
    g.save();
    return;
  }

  foundIds.add(hit.id);
  a.found = [...a.found, { text: hit.name, by: from }];
  a.lastMiss = null;
  if (a.found.length >= a.bid) { reveal(g, true); return; }
  g.save();
}

function reveal(g, won) {
  const s = g.state;
  const a = s.auc;
  a.won = won;
  const uid = a.bidder;
  const unit = uid ? s.units[uid] : null;
  if (won && unit) {
    const pts = POINTS.baseWin + a.bid * POINTS.perItem;
    unit.score += pts;
    a.delta = pts;
    g.stat(uid, 'right');
    if (a.bid >= 8) g.stat(uid, 'allin');
  } else if (unit) {
    const loss = Math.min(POINTS.maxLoss, a.bid * 50, Math.max(0, unit.score));
    unit.score = Math.max(0, unit.score - loss);
    a.delta = -loss;
    g.stat(uid, 'wrong');
    // Other active units get a small bonus for calling the bluff.
    for (const u of unitsHere(g)) {
      if (u !== uid && s.units[u]) s.units[u].score += POINTS.bluffBonus;
    }
  }
  const foundIds = g.mem.aucFoundIds || new Set();
  const remaining = (g.mem.aucPool || []).filter((item) => !foundIds.has(item.id));
  a.missed = shuffle(remaining).slice(0, 6).map((item) => item.name);
  a.until = g.now() + T.reveal;
  s.phase = 'aureveal';
  g.save();
}

function next(g) {
  const a = g.state.auc;
  if (a.round >= a.rounds) g.finish();
  else startRound(g);
}

export default {
  normalize(s) {
    s.auc = s.auc ?? null;
    if (s.auc) {
      const a = s.auc;
      a.passed = a.passed || {};
      for (const k of ['found', 'missed']) a[k] = a[k] || [];
      for (const k of ['bidder', 'by', 'lastMiss', 'won']) a[k] = a[k] ?? null;
    }
  },
  reset(s) { s.auc = null; },
  start(g) {
    const s = g.state;
    const rounds = lengthOf(s.settings).rounds;
    g.mem.aucCats = shuffle([...AUCTION_CATS]).slice(0, rounds);
    s.auc = { rounds, round: 0, passed: {}, found: [], missed: [] };
    startRound(g);
  },
  input(g, from, input) {
    if (input.type === 'aubid') placeBid(g, from, input.n);
    else if (input.type === 'aupass') passBid(g, from);
    else if (input.type === 'auitem') submitItem(g, from, input.text);
  },
  tick(g, now) {
    const s = g.state;
    const a = s.auc;
    if (!a) return;
    if (s.phase === 'aubid' && now >= a.until) startPlay(g);
    else if (s.phase === 'auplay' && now >= a.until) reveal(g, false);
    else if (s.phase === 'aureveal' && g.resultDone(a.until)) next(g);
  }
};
