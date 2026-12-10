// lib/sessionBuilder.js
// Builds today's practice session on the spot: the golfer says where they are (range, green, ...)
// and how many balls they have, and the coach builds a session from their plan's priorities and
// recent practice. Sized by lib/sessionMath (balls for range blocks, minutes for the rest).

import { askClaude } from "@/lib/claude";

export const FACILITIES = [
  { id: "range", label: "Driving range", unit: "balls", log: "Driving range" },
  { id: "sim", label: "Simulator", unit: "balls", log: "Indoor simulator" },
  { id: "green", label: "Putting green", unit: "minutes", log: "Putting green" },
  { id: "chipping", label: "Chipping area", unit: "minutes", log: "Chipping area" },
  { id: "bunker", label: "Bunker", unit: "minutes", log: "Chipping area" },
  { id: "home", label: "Home mat", unit: "minutes", log: "Home / backyard" },
];

export const MINUTE_OPTIONS = [15, 30, 45, 60];

// What kind of session today. "plan" moves the long-term plan forward; the others are detours
// that don't advance it (see lib/planProgress), so the progression stays intact.
export const SESSION_TYPES = [
  { id: "plan", label: "Next in my plan", hint: "Keep building on this month's focus" },
  { id: "review", label: "Review", hint: "Go back over something you've worked on" },
  { id: "warmup", label: "Pre-round warm-up", hint: "Whole bag, rhythm and feel. No swing fixes" },
  { id: "issue", label: "Something feels off", hint: "Tell your coach what you're seeing" },
];

export const ISSUE_WINDOW_DAYS = 30;

// "Something feels off" sessions in the last ISSUE_WINDOW_DAYS days (today's included if saved).
export function recentIssues(practiceSessions = [], today = new Date()) {
  const cutoff = new Date(today);
  cutoff.setDate(cutoff.getDate() - ISSUE_WINDOW_DAYS);
  const from = cutoff.toISOString().slice(0, 10);
  return practiceSessions.filter((s) => s.sessionType === "issue" && (s.date || "") >= from);
}

// Minutes for green / short-game work. Alongside the range it's an add-on (15 min);
// on its own it follows the quiz's "time per session" answer.
export function defaultMinutes(answers, withRange) {
  if (withRange) return 15;
  const t = String(answers?.q2_time || "");
  if (t.startsWith("15")) return 15;
  if (t.startsWith("30")) return 30;
  if (t.startsWith("1") || t.startsWith("2")) return 60;
  return 30;
}

const show = (v) => (Array.isArray(v) ? v.join(", ") : v || "Not answered");

function typeSection({ sessionType, issue, suggestedFocus, plan, reviewTarget }) {
  if (sessionType === "review") {
    const t = reviewTarget;
    const target = t
      ? `Review: ${t.label}${t.lastFocus && t.lastFocus !== t.label ? ` (last session's focus: "${t.lastFocus}")` : ""}
Worked on ${t.times || 1}x, last ${t.reason || "recently"}.${t.struggles?.length ? `\nWhat they said was still off after those sessions:\n${t.struggles.map((x) => `- "${x}"`).join("\n")}` : ""}`
      : `Review: ${plan?.priorities?.[0]?.area || "their top priority"} (nothing logged yet, so start with their top priority).`;
    return {
      header: `SESSION TYPE: REVIEW (going back over earlier work)\n${target}`,
      rules: `- This is a REVIEW session, not new material. The main focus is the one named under "Review". Mention in "why" when they last worked on it and what you're checking.
- If they said something was still off after earlier sessions, aim the check and the drill at that.
- The main block first CHECKS whether it held up (a short test with a pass mark), then reinforces it with the drill that worked before or a slightly harder version.
- The secondary block lightly touches their current plan focus (${suggestedFocus || "their top priority"}) so this month's progress doesn't stall.`,
    };
  }
  if (sessionType === "warmup") {
    return {
      header: "SESSION TYPE: PRE-ROUND WARM-UP (they're playing soon)",
      rules: `- This is a PRE-ROUND WARM-UP, not a practice session. No swing changes, no technical fixes, no new drills. The goal is rhythm, feel and confidence for today's round.
- If they're hitting balls: the "main" block works through the whole bag short to long (wedge, short iron, mid iron, hybrid/wood, driver), a few smooth swings each at a target, with at most one swing thought, taken from their on-course focus ("${plan?.round_goals?.one_thing || "smooth tempo"}"). Set "focus" to something like "Warm up the whole bag".
- The finish block plays the opening holes in their head: the club they'll hit off the first tee, then the approach, with a full pre-shot routine. End on a good shot.
- If they picked a putting green: start with long lag putts for speed, end with short putts they hole (end on makes). If it's only the green, the main block is speed control.
- Keep text extra short. They have little time and shouldn't be thinking hard.`,
    };
  }
  if (sessionType === "issue") {
    return {
      header: `SESSION TYPE: SOMETHING FEELS OFF\nIn the golfer's words: "${issue || "Not described"}"`,
      rules: `- The golfer says something feels off today. Make the main focus addressing what they described, even if it isn't in their plan.
- The first main drill is a quick check that narrows down the likely cause (setup, alignment, ball position, grip, tempo) before any fix. Then at most one fix drill, easier club to harder club.
- If it's likely a symptom of one of their plan priorities, say so in "plan_note". If it's a new problem, say that plainly too, and what to watch for.
- If it's different from the plan's suggested focus (${suggestedFocus || "none"}), use the secondary block for the plan focus so their progress keeps moving.
- Don't overreact. One off day isn't a new swing. Keep fixes simple.`,
    };
  }
  return {
    header: "SESSION TYPE: NEXT IN THEIR PLAN",
    rules: `- Pick ONE main focus for today: the plan priority that can be worked on at these facilities, preferring the plan's suggested focus, and avoiding repeating the exact focus of their last session unless it's clearly their biggest need.`,
  };
}

function buildPrompt({ plan, answers, facilities, ballLabel, minutes, suggestedFocus, recent, sessionType, issue, reviewTarget }) {
  const { header: typeHeader, rules: typeRules } = typeSection({ sessionType, issue, suggestedFocus, plan, reviewTarget });
  const areas = (plan?.priorities || []).map((p) => p.area).filter(Boolean);
  const places = facilities.map((f) => f.label).join(", ");
  const hasBalls = facilities.some((f) => f.unit === "balls");
  const hasMinutes = facilities.some((f) => f.unit === "minutes");
  const priorities = (plan?.priorities || []).map((p) => `${p.rank}. ${p.area}: ${p.why}`).join("\n") || "Not available";
  const recentText = recent.length
    ? recent.map((s) => `- ${s.date}: ${s.location || "?"}; ${s.sessionType && s.sessionType !== "plan" ? `${s.sessionType} session; ` : ""}focus ${show(s.focus)}; felt ${s.feel || "?"}${s.issue ? `; said "${s.issue}"` : ""}`).join("\n")
    : "None logged yet.";

  return `You are this golfer's coach. Build TODAY'S practice session for exactly where they are right now.

GOLFER
- Handicap / scoring: ${show(answers?.q1_handicap)}
- Ball flight issue: ${show(answers?.q1_ballflight)}
- Biggest weaknesses: ${show(answers?.q1_weaknesses)}
- Primary goal: ${show(answers?.q2_primarygoal)}
- Strengths: ${show(answers?.q1_strengths)}
- Physical limitations: ${show(answers?.qs_limitations)}
- Age range: ${show(answers?.qs_age)}; after lots of swings: ${show(answers?.qs_swingvolume)}
- Clubs: ${show(answers?.qs_bagcomplete)}; wedges: ${show(answers?.qs_wedges)}
- Coaching style that works for them: ${show(answers?.q2_coachingstyle)}

THEIR PLAN'S PRIORITIES
${priorities}
This month's on-course focus: ${plan?.round_goals?.one_thing || "Not set"}
The plan suggests this focus next: ${suggestedFocus || "No suggestion"}

RECENT PRACTICE (newest last)
${recentText}
(Sessions marked review / warm-up / feels-off were detours from the plan.)

${typeHeader}

TODAY
- Practicing at: ${places}
${hasBalls ? `- Balls today: ${ballLabel}\n` : ""}${hasMinutes ? `- Minutes for ${facilities.filter((f) => f.unit === "minutes").map((f) => f.label.toLowerCase()).join(" / ")}: about ${minutes}\n` : ""}
RULES
${typeRules}
- Use ONLY the facilities listed under "Practicing at". Never include range work if they're only on the green, or putting if they didn't pick a green or home mat.
- Every block has a "unit": "balls" for driving range / simulator work, "minutes" for everything else.
- Range work (unit "balls") is four blocks in this order: warmup, main, secondary, finish. Their shares are percentages of today's balls and add up to 100 (about 10 / 50 / 25 / 15).
- Green and short-game work (unit "minutes") has its own blocks whose shares add up to 100 of those minutes. If this is the whole session, use warmup, main, secondary, finish. If it's an add-on to range work, use 1–2 blocks (kind "secondary" and/or "finish").
${sessionType === "warmup"
    ? `- Exactly one block in the whole session has kind "main". For the warm-up it holds one drill per club group (up to 5), short to long. No fault fixing.`
    : `- Exactly one block in the whole session has kind "main". It holds at most 2 drills. For a full-swing fault, progress from easier clubs to the club where the fault shows up (e.g. 9-iron to 6-iron, then driver). Never spend more than about half of today's balls on one fault or one club.`}
- The finish block makes practice transfer to the course: simulate holes with a full pre-shot routine and a different club or target each shot, or a short scored challenge.
- Within a block, drill "share" values are percentages of that block and add up to 100.
- "priority" tags which plan priority today's main focus belongs to: copy one of these exactly, or "" if none fits${sessionType === "warmup" ? " (a warm-up is usually \"\")" : ""}: ${areas.map((a) => JSON.stringify(a)).join(", ") || "(no priorities)"}.
- NEVER write ball counts, reps or minutes in any text; the app sizes everything from the shares.
- Respect physical limitations: pick drill types and clubs that avoid aggravating them. Only use clubs they carry if their bag is known. "Not answered" means unknown: don't guess.
- Clubs: give a RANGE of clubs whenever the drill works across them (e.g. "9-iron to 6-iron", "PW to 9-iron", "Driver or 3-wood"), switching club every few balls so the feel carries through the bag. Name a single club only when the drill is about that club (driver tee shots, one wedge distance, putter). Across the whole session they should hit a good spread of the bag, never just one or two clubs.
- Be specific: real drills, named clubs, concrete targets. Short sentences — they'll read this standing at the range.

Return ONLY this JSON, with no markdown fences or other text:
{
  "focus": "Short name of today's main focus",
  "priority": "Exact plan priority name, or empty",
  "why": "1–2 sentences on why this is today's focus",
  "goal": "What they should be able to do or feel by the end",${sessionType === "issue" ? `
  "plan_note": "1 sentence: how this relates to their plan, or that it's new",` : ""}
  "blocks": [
    { "kind": "warmup" | "main" | "secondary" | "finish", "unit": "balls" | "minutes", "name": "Short block name", "share": 50,
      "drills": [ { "name": "Drill name", "club": "Club or club range, e.g. 9-iron to 6-iron", "share": 100, "problem": "What it fixes (main block only)", "how": "1–2 short sentences", "success": "Observable sign it's working" } ] }
  ]
}`;
}

// Throws if the reply isn't a usable session for today's facilities.
export function parseSession(text, facilities, priorities = []) {
  const clean = String(text || "").replace(/```json|```/g, "").trim();
  const start = clean.indexOf("{");
  const end = clean.lastIndexOf("}");
  let session;
  try {
    session = JSON.parse(clean.slice(start, end + 1));
  } catch {
    throw new Error("the coach's reply was cut off or malformed");
  }
  const allowed = new Set(facilities.map((f) => f.unit));
  const blocks = (Array.isArray(session?.blocks) ? session.blocks : [])
    .filter((b) => b && allowed.has(b.unit) && Array.isArray(b.drills) && b.drills.length > 0);
  if (!blocks.length) throw new Error("The coach's session had no usable blocks.");
  return {
    focus: session.focus || "Today's session",
    why: session.why || "",
    goal: session.goal || "",
    planNote: session.plan_note || "",
    priority: priorities.some((p) => p.area === session.priority) ? session.priority : "",
    type: facilities.map((f) => f.label).join(" + "),
    blocks,
  };
}

export async function buildTodaySession({ plan, answers, facilityIds, ballRange, minutes, suggestedFocus, recent = [], sessionType = "plan", issue = "", reviewTarget = null }) {
  const facilities = FACILITIES.filter((f) => facilityIds.includes(f.id));
  if (!facilities.length) throw new Error("Pick at least one place to practice.");
  if (sessionType === "issue" && !issue.trim()) throw new Error("Tell your coach what feels off.");
  const text = await askClaude({
    messages: [{ role: "user", content: buildPrompt({ plan, answers, facilities, ballLabel: ballRange?.label, minutes, suggestedFocus, recent: recent.slice(-5), sessionType, issue: issue.trim().slice(0, 500), reviewTarget }) }],
    maxTokens: 6000, // a full four-block session in JSON; too low and the reply is cut off mid-JSON
  });
  return parseSession(text, facilities, plan?.priorities || []);
}
