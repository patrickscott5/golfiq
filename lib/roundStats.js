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
