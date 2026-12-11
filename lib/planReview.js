// lib/planReview.js
// The monthly plan review. Plans run in 4-week blocks. At the end of each block the app looks back
// over it, and only if something earned a change does it suggest an update (the golfer always
// decides). Nothing here changes the plan; it only collects the reasons.

import { goalProgress } from "@/lib/goals";
import { PRACTICE_TESTS } from "@/lib/practiceTests";
import { countsTowardPlan } from "@/lib/planProgress";
import { holesOf } from "@/lib/roundStats";

export const BLOCK_DAYS = 28;
const DAY = 86400000;
const iso = (d) => new Date(d).toISOString().slice(0, 10);

// → { month (current block, 1-based), completed (blocks finished), windowStart, windowEnd } for a plan.
export function blockInfo(planCreatedAt, today = new Date()) {
  const start = new Date(planCreatedAt || today);
  const days = Math.max(0, Math.floor((today - start) / DAY));
  const completed = Math.floor(days / BLOCK_DAYS);
  return {
    month: completed + 1,
    completed,
    windowStart: iso(start.getTime() + Math.max(0, completed - 1) * BLOCK_DAYS * DAY),
    windowEnd: iso(start.getTime() + completed * BLOCK_DAYS * DAY),
    daysIntoMonth: days - completed * BLOCK_DAYS,
  };
}

// Is a review waiting? Due once a block has finished and that block hasn't been decided (or snoozed).
export function reviewDue({ planId, planCreatedAt, review, today = new Date() }) {
  const b = blockInfo(planCreatedAt, today);
  if (b.completed < 1) return { due: false, ...b };
  const decided = review && review.planId === planId && review.month >= b.completed && review.decided;
  const snoozed = review && review.planId === planId && review.snoozeUntil && iso(today) < review.snoozeUntil;
  return { due: !decided && !snoozed, reviewMonth: b.completed, ...b };
}

// Per-18 or percentage value of a stat in one round (null if not tracked). Higher-is-better marked.
const STAT_DEFS = {
  putts: { label: "putts", better: "lower", get: (s, n) => (s.putts && n ? (s.putts / n) * 18 : null) },
  penalties: { label: "penalty strokes", better: "lower", get: (s, n) => (s.penalties != null && n ? (s.penalties / n) * 18 : null) },
  fir: { label: "fairways hit", better: "higher", get: (s) => frac(s.fir) },
  gir: { label: "greens in regulation", better: "higher", get: (s) => frac(s.gir) },
};
function frac(v) { const m = /^(\d+)\/(\d+)$/.exec(String(v || "")); return m && +m[2] > 0 ? (+m[1] / +m[2]) * 100 : null; }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// The reasons, if any, that this month earned a plan change. Each: { type, text } (one short line).
export function reviewReasons({ plan, rounds = [], practice = [], goals = [], testResults = [], officialIndex = null, windowStart, windowEnd, reviewMonth }) {
  const inWindow = (d) => (d || "") >= windowStart && (d || "") < windowEnd;
  const reasons = [];

  // 1. Goals hit this month.
  for (const g of goals) {
    if (g.status === "archived") continue;
    const p = goalProgress(g, { rounds, officialIndex, testResults, today: windowEnd });
    const doneThisMonth = g.status === "done" ? inWindow((g.updatedAt || "").slice(0, 10)) : p.met;
    if (doneThisMonth) reasons.push({ type: "goal", text: `You hit "${g.title}"` });
  }

  // 2 & 3. Practice tests slipping or breaking through this month.
  for (const t of PRACTICE_TESTS) {
    const all = testResults.filter((r) => r.testId === t.id);
    const month = all.filter((r) => inWindow(r.takenOn)).map((r) => r.score);
    if (month.length < 2) continue;
    const best = Math.max(...all.map((r) => r.score));
    const firstEver = all[0].score;
    const last3 = month.slice(-3);
    const sliding = last3.length === 3 && last3[0] > last3[1] && last3[1] > last3[2];
    if (sliding || month.at(-1) <= best - 3) reasons.push({ type: "test-down", text: `${t.name} is slipping (${month.join(" → ")})` });
    else if (month.at(-1) >= firstEver + 3) reasons.push({ type: "test-up", text: `${t.name} is way up (${firstEver} → ${month.at(-1)})` });
  }

  // 4. The same leak in each of the last 3 rounds, against the golfer's own earlier average.
  const sorted = [...rounds].sort((a, b) => (a.date || "").localeCompare(b.date || ""));
  const recent = sorted.filter((r) => inWindow(r.date)).slice(-3);
  if (recent.length === 3) {
    const earlier = sorted.filter((r) => (r.date || "") < (recent[0].date || ""));
    for (const [, def] of Object.entries(STAT_DEFS)) {
      const before = earlier.map((r) => def.get(r.summary || {}, holesOf(r))).filter((v) => v != null);
      const now = recent.map((r) => def.get(r.summary || {}, holesOf(r)));
      if (before.length < 3 || now.some((v) => v == null)) continue;
      const avg = mean(before);
      const worse = now.every((v) => (def.better === "lower" ? v > avg : v < avg));
      if (worse) reasons.push({ type: "leak", text: `${def.label[0].toUpperCase()}${def.label.slice(1)} were worse than your average in your last 3 rounds` });
    }
  }

  // 5. "Something feels off" reported twice or more.
  const offs = practice.filter((p) => p.sessionType === "issue" && inWindow(p.date));
  if (offs.length >= 2) reasons.push({ type: "issue", text: `Something felt off ${offs.length} times this month` });

  // 6. A real pattern of missed sessions over the whole month (not one busy week).
  const perWeek = plan?.schedule?.sessions?.length || 0;
  if (perWeek) {
    const planned = perWeek * 4;
    const done = practice.filter((p) => inWindow(p.date) && countsTowardPlan(p)).length;
    if (done / planned < 0.4) reasons.push({ type: "adherence", text: `${done} of ${planned} planned sessions this month: a lighter plan might fit better` });
  }

  // 7. The roadmap's next month has a different focus.
  const next = plan?.roadmap?.months?.find((m) => m.month === reviewMonth + 1);
  const current = plan?.roadmap?.months?.find((m) => m.month === reviewMonth);
  if (next && next.theme && next.theme !== current?.theme) reasons.push({ type: "roadmap", text: `Your roadmap moves to Month ${next.month}: ${next.theme}` });

  return reasons;
}
