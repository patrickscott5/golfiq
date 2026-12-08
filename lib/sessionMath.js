// lib/sessionMath.js
// Turns a plan session's blocks (shares of the session) into rough ball counts or minutes.
// Range sessions are sized by how many balls the golfer has today; putting and short-game
// sessions are sized in minutes from the session's length.

// Buckets vary a lot between ranges, so golfers pick a range, and counts use its middle.
export const BALL_RANGES = [
  { id: "25-50", label: "25–50", mid: 38 },
  { id: "50-80", label: "50–80", mid: 65 },
  { id: "80-120", label: "80–120", mid: 100 },
  { id: "120+", label: "120+", mid: 140 },
];

// Starting choice from the quiz's "time per session" answer.
export function defaultBallRange(answers) {
  const t = String(answers?.q2_time || "");
  if (t.startsWith("15")) return "25-50";
  if (t.startsWith("30")) return "50-80";
  if (t.startsWith("1")) return "80-120";
  if (t.startsWith("2")) return "120+";
  return "50-80";
}

// Range sessions count balls; everything else counts minutes.
export function sessionUnit(session) {
  if (session?.unit === "balls" || session?.unit === "minutes") return session.unit;
  return /range|driving|simulator/i.test(session?.type || "") ? "balls" : "minutes";
}

// "30–45 min" → 38 (the middle); a single number is used as is; unknown → 45.
export function sessionMinutes(session) {
  const nums = String(session?.duration || "").match(/\d+/g);
  if (!nums) return 45;
  const vals = nums.slice(0, 2).map(Number);
  return Math.round(vals.reduce((a, b) => a + b, 0) / vals.length);
}

// Rough guide, not a count to obsess over: nearest 5, never below 5.
export const roughly = (n) => Math.max(5, Math.round(n / 5) * 5);

// Shares from Claude may not add up to exactly 100, so scale them to fit.
function normalized(items, key) {
  const raw = items.map((x) => (Number(x?.[key]) > 0 ? Number(x[key]) : 0));
  const sum = raw.reduce((a, b) => a + b, 0);
  return sum > 0 ? raw.map((r) => r / sum) : items.map(() => 1 / Math.max(items.length, 1));
}

// Returns the session's blocks with an approximate amount on each block and drill.
// A block can carry its own "unit" (a guided session mixing the range and the putting green does);
// otherwise it uses the session's unit. Shares are scaled within each unit, so range blocks split
// today's balls and green blocks split today's minutes.
//   minutesOverride: minutes chosen today (otherwise taken from the session's duration).
//   → { unit: "balls" | "minutes" | "mixed", totals: { balls, minutes }, blocks: [{ ...block, unit, amount, drills: [{ ...drill, amount }] }] }
export function sizeSession(session, rangeId, minutesOverride) {
  const fallbackUnit = sessionUnit(session);
  const totals = {
    balls: (BALL_RANGES.find((r) => r.id === rangeId) || BALL_RANGES[1]).mid,
    // A split session (some balls, then short game) says how long its short-game part is.
    minutes: Number(minutesOverride) > 0 ? Number(minutesOverride)
      : Number(session?.short_game_minutes) > 0 ? Number(session.short_game_minutes)
      : sessionMinutes(session),
  };
  const blocks = (Array.isArray(session?.blocks) ? session.blocks : []).map((b) => ({
    ...b,
    unit: b?.unit === "balls" || b?.unit === "minutes" ? b.unit : fallbackUnit,
  }));

  const shareOf = new Map();
  for (const unit of ["balls", "minutes"]) {
    const group = blocks.filter((b) => b.unit === unit);
    normalized(group, "share").forEach((share, i) => shareOf.set(group[i], share));
  }

  const sized = blocks.map((block) => {
    const amount = totals[block.unit] * (shareOf.get(block) || 0);
    const drills = Array.isArray(block.drills) ? block.drills : [];
    const drillShares = normalized(drills, "share");
    return {
      ...block,
      amount: roughly(amount),
      drills: drills.map((d, j) => ({ ...d, amount: roughly(amount * drillShares[j]) })),
    };
  });

  const units = new Set(sized.map((b) => b.unit));
  const unit = units.size > 1 ? "mixed" : units.has("minutes") ? "minutes" : units.has("balls") ? "balls" : fallbackUnit;
  return { unit, totals, total: unit === "minutes" ? totals.minutes : totals.balls, blocks: sized };
}
