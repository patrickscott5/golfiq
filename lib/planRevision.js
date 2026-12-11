// lib/planRevision.js
// Revises the plan at a monthly review: keeps what's working and changes only what the month's
// evidence points at. Uses the same plan-writing rules as a new plan (blocks, split days, club
// ranges, short writing), plus the current plan and the reasons, and returns what changed and why.

import { askClaude } from "@/lib/claude";
import { describePractice, describeRound } from "@/lib/feedback";
import { goalsForCoach } from "@/lib/goals";
import { buildPrompt } from "@/lib/planGeneration";
import { PRACTICE_TESTS, testSummary } from "@/lib/practiceTests";

export function buildRevisionPrompt({ plan, answers, reasons, finishedMonth, rounds = [], practice = [], goals = [], testResults = [], officialIndex = null }) {
  const nextMonth = finishedMonth + 1;
  const { revision, ...currentPlan } = plan || {}; // the last revision's notes aren't part of the plan itself
  const tests = PRACTICE_TESTS.map((t) => ({ t, s: testSummary(testResults, t.id) })).filter((x) => x.s.count)
    .map(({ t, s }) => `- ${t.name}: ${s.recent.join(" → ")}${t.max ? ` (out of ${t.max})` : ""}`).join("\n") || "None.";

  return `${buildPrompt(answers)}

────────────────────────────────────────
THIS IS A MONTHLY REVISION, NOT A NEW PLAN.
The golfer just finished Month ${finishedMonth} of their roadmap and agreed to update their plan for Month ${nextMonth}.

WHY THE PLAN IS BEING UPDATED (the only reasons to change things):
${reasons.map((r) => `- ${r.text}`).join("\n")}

THEIR LAST MONTH
Rounds:
${rounds.slice(-8).map((r) => `- ${r.date}: ${describeRound(r)}`).join("\n") || "None."}
Practice:
${practice.slice(-10).map((p) => `- ${p.date}: ${describePractice(p)}`).join("\n") || "None."}
Practice tests (oldest → newest):
${tests}
Goals:
${goalsForCoach(goals, { rounds, officialIndex, testResults })}

THE CURRENT PLAN (JSON):
${JSON.stringify(currentPlan)}

REVISION RULES
- Consistency matters: keep everything the reasons don't touch. Keep their on-course "one thing", pre-shot routine and cues unless a reason says they aren't working. Same JSON keys and structure as the current plan, following every session-building rule above.
- Change only what the reasons point at: re-rank priorities, move practice time toward a slipping area and away from one that's clearly improving, lighten the week if they're missing sessions, raise the bar on a goal they hit.
- Move the plan to Month ${nextMonth} of the roadmap: this month's round goals and mental theme fit Month ${nextMonth}. Keep the roadmap's later months unless the evidence says otherwise.
- A focus area never means a one-club session. A driving focus still follows every session rule above: easier clubs first (a club range such as 9-iron to 6-iron), no more than about half the balls on one club or fault, a spread of the bag, and a finish that simulates the course.
- "changes" lists 2 to 5 changes, each with a short "what" and a one-sentence "why" that cites their numbers. If something important deliberately stays the same, you may include it as a change whose "what" says it stays.

SEND ONLY WHAT CHANGES. "update" holds only the top-level plan sections you changed, each written out in full, from: "snapshot", "priorities", "schedule", "round_goals", "mental_game", "tracking", "checkin", "roadmap". Leave every unchanged section out; the app keeps it exactly as it is. If you change any session, send the whole "schedule" (overview, every session, minimal_week). Month ${nextMonth}'s "round_goals" and "mental_game" usually change.

Return ONLY this JSON (no markdown):
{"headline": "Month ${nextMonth}: a few words on the shift", "changes": [{"what": "...", "why": "..."}], "update": { ...only the changed sections... }}`;
}

const SECTIONS = ["snapshot", "priorities", "schedule", "round_goals", "mental_game", "tracking", "checkin", "roadmap"];

// currentPlan: the plan being revised; the reply's "update" sections replace its sections.
export function parseRevision(text, currentPlan = {}) {
  const clean = String(text || "").replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{"), end = clean.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("the coach's reply was cut off");
  let r;
  try { r = JSON.parse(clean.slice(start, end + 1)); } catch { throw new Error("the coach's reply was cut off or malformed"); }
  // Merge only known sections, each replaced whole; everything not sent stays exactly as it was.
  const update = r.update && typeof r.update === "object" ? r.update : r.plan || {};
  const { revision: _old, ...base } = currentPlan || {};
  const merged = { ...base };
  for (const key of SECTIONS) if (update[key] && typeof update[key] === "object") merged[key] = update[key];
  if (update.schedule && !Array.isArray(update.schedule.sessions)) throw new Error("the revised schedule was incomplete");
  if (!Array.isArray(merged.priorities) || !merged.priorities.length || !merged.schedule?.sessions) throw new Error("the revised plan was incomplete");
  const changes = (Array.isArray(r.changes) ? r.changes : []).filter((c) => c?.what).slice(0, 5);
  return { headline: String(r.headline || "Your plan for next month"), changes, plan: merged, changedSections: SECTIONS.filter((k) => update[k]) };
}

export async function revisePlan(ctx) {
  const text = await askClaude({ messages: [{ role: "user", content: buildRevisionPrompt(ctx) }], maxTokens: 16384 });
  const { headline, changes, plan } = parseRevision(text, ctx.plan);
  // The revision notes travel with the new plan, so "What changed" can be shown again later.
  return {
    ...plan,
    revision: { headline, changes, reasons: ctx.reasons.map((r) => r.text), roadmapMonth: ctx.finishedMonth + 1, previousPlanId: ctx.planId, at: new Date().toISOString().slice(0, 10) },
  };
}
