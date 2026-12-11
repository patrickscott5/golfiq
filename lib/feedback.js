// lib/feedback.js
// Quick coach feedback the moment a round or practice is saved: a headline, 2–3 short points that
// compare it with the golfer's recent rounds, tests and goals, and one next step. It's also saved to
// the coach chat, so the golfer can follow up there.

import { askClaude } from "@/lib/claude";
import { goalsForCoach } from "@/lib/goals";
import { handicapIndex } from "@/lib/handicap";
import { PRACTICE_TESTS, testSummary } from "@/lib/practiceTests";
import { holesOf } from "@/lib/roundStats";

const show = (v) => (Array.isArray(v) ? v.join(", ") : v ?? "");

export function describeRound(r) {
  const s = r?.summary || {};
  const vp = s.vsPar == null ? "" : ` (${s.vsPar === 0 ? "E" : s.vsPar > 0 ? `+${s.vsPar}` : s.vsPar})`;
  return [
    `${r?.course?.name || "A course"}${r?.layout ? `, ${r.layout}` : ""}, ${holesOf(r)} holes: ${s.total ?? "?"}${vp}`,
    s.putts ? `${s.putts} putts` : null,
    s.gir ? `GIR ${s.gir}` : null,
    s.fir ? `fairways ${s.fir}` : null,
    s.penalties != null ? `${s.penalties} penalty strokes` : null,
    s.birdies || s.pars || s.bogeys != null
      ? `birdies ${s.birdies || 0}, pars ${s.pars || 0}, bogeys ${s.bogeys || 0}, doubles ${s.doubles || 0}, triples+ ${(s.triples || 0) + (s.worse || 0)}` : null,
    s.entry === "recap" ? "quick recap (no hole-by-hole detail)" : null,
  ].filter(Boolean).join("; ");
}

export function describePractice(p) {
  return [
    `${p?.location || "Practice"}${p?.duration ? `, ${p.duration}` : ""}`,
    p?.sessionType && p.sessionType !== "plan" ? `${p.sessionType} session` : null,
    p?.issue ? `golfer said something felt off: "${p.issue}"` : null,
    p?.focus?.length ? `focus: ${show(p.focus)}` : null,
    p?.drills?.length ? `drills: ${show(p.drills.slice(0, 6))}` : null,
    p?.test ? `test: ${p.test.name} ${p.test.score}${p.test.max ? `/${p.test.max}` : ""}` : null,
    p?.feel ? `felt ${p.feel}` : null,
    p?.wins ? `what clicked: "${p.wins}"` : null,
    p?.struggles ? `still off: "${p.struggles}"` : null,
  ].filter(Boolean).join("; ");
}

function buildPrompt({ kind, item, plan, rounds, practice, goals, testResults, officialIndex }) {
  // The lists are loaded after saving, so the newest entry is the one just logged.
  const earlierRounds = (kind === "round" ? rounds.slice(0, -1) : rounds).slice(-5);
  const earlierPractice = (kind === "practice" ? practice.slice(0, -1) : practice).slice(-5);
  const hcp = handicapIndex(rounds, officialIndex).index;
  const tests = PRACTICE_TESTS.map((t) => ({ t, s: testSummary(testResults, t.id) })).filter((x) => x.s.count)
    .map(({ t, s }) => `- ${t.name}: last ${s.last}${t.max ? `/${t.max}` : ""}, best ${s.best}${s.trend ? `, trending ${s.trend}` : ""}`).join("\n") || "None yet.";

  return `You are this golfer's coach. They just logged a ${kind}. Give them quick, specific feedback they'll read on their phone right away.

JUST LOGGED (${kind.toUpperCase()}):
${kind === "round" ? describeRound(item) : describePractice(item)}

THEIR PLAN
Priorities: ${(plan?.priorities || []).map((p) => p.area).join("; ") || "Not set"}
This month's on-course focus: ${plan?.round_goals?.one_thing || "Not set"}

RECENT ROUNDS (oldest first):
${earlierRounds.map((r) => `- ${r.date}: ${describeRound(r)}`).join("\n") || "None yet."}

RECENT PRACTICE (oldest first):
${earlierPractice.map((p) => `- ${p.date}: ${describePractice(p)}`).join("\n") || "None yet."}

HANDICAP: ${officialIndex != null ? `official ${officialIndex}` : ""}${hcp != null ? `${officialIndex != null ? "; " : ""}GolfIQ estimate ${hcp.toFixed(1)}` : ""}${officialIndex == null && hcp == null ? "Not known yet" : ""}

PRACTICE TESTS:
${tests}

GOALS:
${goalsForCoach(goals, { rounds, officialIndex, testResults })}

RULES
- Be specific: use their numbers and compare with their recent rounds, tests or goals where it means something. If it's their first, say what it sets as a baseline.
- Honest and encouraging. Don't overreact to one round or session; point at trends when there are enough.
- If a goal moved or was hit, mention it.
- The next step is ONE concrete thing: a focus for their next session, a drill, or a test to take. Tie it to their plan.
- Each point makes ONE clear claim. Only compare when the comparison is meaningful; never force one ("one better… only in the sense of…").
- Never guess at causes the data doesn't show (e.g. which hole a double came from on a quick recap). Say what the numbers show, nothing more.
- Short: a headline of 8 words or fewer, 2–3 points of one sentence each, a one-sentence next step. No markdown.

Return ONLY this JSON:
{"headline": "...", "points": ["...", "..."], "next": "..."}`;
}

// Throws if the reply isn't usable.
export function parseFeedback(text) {
  const clean = String(text || "").replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{"), end = clean.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error(clean ? "the coach's reply was cut off" : "the coach's reply came back empty");
  let f;
  try { f = JSON.parse(clean.slice(start, end + 1)); } catch { throw new Error("the coach's reply was cut off or malformed"); }
  const points = (Array.isArray(f.points) ? f.points : []).map((p) => String(p).trim()).filter(Boolean).slice(0, 3);
  if (!f.headline || !points.length) throw new Error("Feedback was incomplete");
  return { headline: String(f.headline).trim(), points, next: String(f.next || "").trim() };
}

// The same feedback as a coach chat message.
export function feedbackAsMessage(kind, item, fb) {
  const what = kind === "round"
    ? `your round at ${item?.course?.name || "the course"} (${item?.summary?.total ?? "?"})`
    : `your practice${item?.focus?.[0] ? ` (${item.focus[0]})` : ""}`;
  return `After ${what}: ${fb.headline}\n\n${fb.points.map((p) => `• ${p}`).join("\n")}${fb.next ? `\n\nNext: ${fb.next}` : ""}`;
}

export async function getFeedback(ctx) {
  const text = await askClaude({ messages: [{ role: "user", content: buildPrompt(ctx) }], maxTokens: 2500 }); // the reply is short, but the model needs headroom before it writes it; too low and it comes back empty
  return parseFeedback(text);
}

// ── When the coach weighs in, and the short notes otherwise ─────────────────

// A round is worth full coach feedback when there's detail to read (stats or hole-by-hole scores)
// or earlier rounds to compare it with. A lone score with nothing around it gets a short note.
export function roundHasEnough(round, earlierRounds = []) {
  const s = round?.summary || {};
  const hasStats = Boolean(s.putts || s.gir || s.fir || s.penalties != null);
  const hasHoles = (round?.holes || []).some((h) => h?.score != null);
  return hasStats || hasHoles || earlierRounds.some((r) => r?.summary?.total);
}

export function roundNote(round) {
  return `Round logged: ${round?.summary?.total ?? "your score"} is your baseline. Add putts, fairways or greens next time and your coach can tell you where the strokes went.`;
}

// A short, encouraging note after practice, built from what was logged (no AI call).
export function practiceNote(item) {
  const drill = item?.drills?.find((d) => d && d !== "none");
  const focus = item?.focus?.[0];
  const what = drill || focus || "today's session";
  const test = item?.test ? ` ${item.test.score}${item.test.max ? `/${item.test.max}` : ""} on the ${item.test.name} goes on your chart.` : "";
  const opener = {
    great: `Great work on ${what}.`,
    good: `Good work on ${what}.`,
    okay: `Solid effort on ${what}. Okay days still count.`,
    rough: `Rough ones happen, and you still put the work in on ${what}.`,
  }[item?.feel] || `Nice work on ${what}.`;
  return `${opener}${test} Check in with your coach before your next practice and it'll build on today.`;
}
