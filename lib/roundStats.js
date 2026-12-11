// lib/roundStats.js
// Score stats only make sense between rounds of the same length, so 9- and 18-hole rounds are kept
// apart. Partial rounds (e.g. 14 holes) count toward GIR / FIR rates but not score averages.

// How many holes a round covered. Older rounds may lack holesPlayed, so count scored holes.
export function holesOf(r) {
  const n = r?.summary?.holesPlayed;
  if (n) return n;
  const holes = Array.isArray(r?.holes) ? r.holes : [];
  return holes.filter((h) => h?.score != null).length || holes.length;
}

export const lengthOf = (r) => {
  const n = holesOf(r);
  return n >= 18 ? 18 : n === 9 ? 9 : null;
};

// → { count, avgScore, bestScore, avgVsPar } for rounds of that length (nulls when there are none).
export function scoreStats(rounds = [], length = 18) {
  const rs = rounds.filter((r) => r?.summary?.total && lengthOf(r) === length);
  const scores = rs.map((r) => r.summary.total);
  const vp = rs.map((r) => r.summary.vsPar).filter((v) => v != null);
  return {
    count: rs.length,
    avgScore: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    bestScore: scores.length ? Math.min(...scores) : null,
    avgVsPar: vp.length ? Math.round((vp.reduce((a, b) => a + b, 0) / vp.length) * 10) / 10 : null,
  };
}

// Average strokes over par per 18 holes, across every round of any length (a 9-hole +5 counts as +10).
export function avgVsParPer18(rounds = []) {
  const vals = rounds
    .filter((r) => r?.summary?.vsPar != null && holesOf(r) > 0)
    .map((r) => (r.summary.vsPar * 18) / holesOf(r));
  return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
}

// ── Hole-by-hole stats (quick recaps have no per-hole scores, so they're left out) ──

const scoredHoles = (r) => (Array.isArray(r?.holes) ? r.holes.filter((h) => h?.score != null && h?.par) : []);
export const isHoleByHole = (r) => scoredHoles(r).length > 0;
const r2 = (n) => Math.round(n * 100) / 100;

// → { 3: { avg, vsPar, holes }, 4: {…}, 5: {…} } — average score on each par across every scored hole.
export function parStats(rounds = []) {
  const out = {};
  for (const par of [3, 4, 5]) {
    const hs = rounds.flatMap(scoredHoles).filter((h) => h.par === par);
    const avg = hs.length ? hs.reduce((a, h) => a + h.score, 0) / hs.length : null;
    out[par] = { avg: avg == null ? null : r2(avg), vsPar: avg == null ? null : r2(avg - par), holes: hs.length };
  }
  return out;
}

// Scrambling: on holes where the green was missed in regulation, how often par or better was made.
// → { made, chances, pct } (pct null when there are no missed greens with putts tracked)
export function scrambling(rounds = []) {
  const missed = rounds.flatMap(scoredHoles).filter((h) => h.gir === false);
  const made = missed.filter((h) => h.score <= h.par).length;
  return { made, chances: missed.length, pct: missed.length ? Math.round((made / missed.length) * 100) : null };
}

// Per-18 averages from hole-by-hole rounds: putts, drops (penalties) and 3-putts.
export function perRoundStats(rounds = []) {
  const hbh = rounds.filter(isHoleByHole);
  const per18 = (fn, needs) => {
    const vals = hbh.map((r) => {
      const hs = scoredHoles(r).filter(needs);
      return hs.length ? (hs.reduce((a, h) => a + fn(h), 0) / hs.length) * 18 : null;
    }).filter((v) => v != null);
    return vals.length ? Math.round((vals.reduce((a, b) => a + b, 0) / vals.length) * 10) / 10 : null;
  };
  return {
    rounds: hbh.length,
    putts: per18((h) => h.putts, (h) => h.putts != null),
    threePutts: per18((h) => (h.putts >= 3 ? 1 : 0), (h) => h.putts != null),
    drops: per18((h) => h.drops || 0, () => true),
  };
}
