// lib/handicap.js
// An estimated World Handicap System index from logged rounds. It's an estimate, not an official
// handicap: no playing-conditions adjustment, 9-hole rounds are paired into 18-hole differentials,
// and quick-recap rounds (no hole scores) can't be capped hole by hole.
//
//   Differential = (113 / slope) × (adjusted gross score − course rating)
//   Adjusted gross caps each hole at net double bogey (par + 2 + strokes received);
//   before there's an index, at par + 5.
//   Index = average of the lowest N of the most recent 20 differentials (N by count, WHS table).

import { holesOf } from "@/lib/roundStats";

const r1 = (n) => Math.round(n * 10) / 10;

// How many lowest differentials count, and any adjustment, for 3–20 differentials (WHS table).
function countAndAdjust(n) {
  if (n < 3) return null;
  if (n === 3) return [1, -2];
  if (n === 4) return [1, -1];
  if (n === 5) return [1, 0];
  if (n === 6) return [2, -1];
  if (n <= 8) return [2, 0];
  if (n <= 11) return [3, 0];
  if (n <= 14) return [4, 0];
  if (n <= 16) return [5, 0];
  if (n <= 18) return [6, 0];
  if (n === 19) return [7, 0];
  return [8, 0];
}

// Course rating for what was played. Tee ratings are for 18 holes; a 9-hole round uses half,
// unless the rating already looks like a 9-hole rating (a 9-hole course).
function ratingFor(round, holes) {
  const rating = Number(round?.course?.rating);
  if (!rating) return null;
  if (holes === 9 && rating > 50) return rating / 2;
  return rating;
}

// Strokes received on a hole from a course handicap, using the hole's stroke index (1 = hardest).
function strokesOnHole(courseHandicap, hcpIndex, holeCount) {
  if (!courseHandicap || !hcpIndex) return 0;
  const ch = Math.max(0, Math.round(courseHandicap));
  const base = Math.floor(ch / holeCount);
  // On a 9-hole round, hole stroke indexes still run 1–18; rank them within the nine.
  return base + (hcpIndex <= ch % holeCount ? 1 : 0);
}

// Adjusted gross score: hole-by-hole cap when hole scores exist, otherwise the total as entered.
export function adjustedGross(round, index = null) {
  const holes = (round?.holes || []).filter((h) => h?.score != null);
  if (!holes.length) return round?.summary?.total ?? null;
  const n = holes.length;
  const slope = Number(round?.course?.slope) || 113;
  const par = holes.reduce((a, h) => a + (h.par || 0), 0);
  const rating = ratingFor(round, n) ?? par;
  const courseHandicap = index != null ? (index * slope) / 113 * (n === 9 ? 0.5 : 1) + (rating - par) : null;
  // Rank hole stroke indexes within this round so a back nine's 2, 4, 6… become 1, 2, 3…
  const order = [...holes].filter((h) => h.hcp).sort((a, b) => a.hcp - b.hcp);
  return holes.reduce((sum, h) => {
    const cap = courseHandicap != null
      ? h.par + 2 + strokesOnHole(courseHandicap, order.indexOf(h) + 1 || null, n)
      : h.par + 5;
    return sum + Math.min(h.score, cap);
  }, 0);
}

// One round's differential (null if it can't be worked out: no rating, odd hole count, no score).
export function differential(round, index = null) {
  const holes = holesOf(round);
  if (holes !== 18 && holes !== 9) return null;
  const rating = ratingFor(round, holes);
  const slope = Number(round?.course?.slope);
  const score = adjustedGross(round, index);
  if (!rating || !slope || !score) return null;
  return (113 / slope) * (score - rating);
}

// → [{ date, value, rounds: [round, ...] }] oldest first; 9-hole rounds are paired in date order.
export function differentials(rounds = [], index = null) {
  const out = [];
  let pendingNine = null;
  for (const r of rounds) {
    const d = differential(r, index);
    if (d == null) continue;
    if (holesOf(r) === 18) out.push({ date: r.date, value: r1(d), rounds: [r] });
    else if (pendingNine) { out.push({ date: r.date, value: r1(pendingNine.d + d), rounds: [pendingNine.r, r] }); pendingNine = null; }
    else pendingNine = { r, d };
  }
  return out;
}

// → { index, used, count, needed, differentials } — index is null until there are 3 differentials.
// startIndex: an official index the golfer entered; used for net double bogey caps from round one.
export function handicapIndex(rounds = [], startIndex = null) {
  const calc = (diffs) => {
    const recent = diffs.slice(-20);
    const rule = countAndAdjust(recent.length);
    if (!rule) return null;
    const [n, adj] = rule;
    const lowest = [...recent].sort((a, b) => a.value - b.value).slice(0, n);
    const avg = lowest.reduce((a, d) => a + d.value, 0) / n;
    return { index: Math.min(54, r1(avg + adj)), used: lowest };
  };
  // Caps need an index: the official one if entered, else a first pass capped at par + 5.
  const start = Number.isFinite(Number(startIndex)) && startIndex !== null && startIndex !== "" ? Number(startIndex) : null;
  const capIndex = start ?? calc(differentials(rounds))?.index ?? null;
  const diffs = differentials(rounds, capIndex);
  const second = calc(diffs);
  return {
    index: second?.index ?? null,
    used: second?.used || [],
    count: diffs.length,
    needed: Math.max(0, 3 - diffs.length),
    differentials: diffs,
  };
}
