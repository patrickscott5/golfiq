// lib/goals.js
// Goal types and how each is tracked. Score, stat and handicap goals update themselves from logged
// rounds; event goals count down to a date; skill goals are marked by the golfer.

import { holesOf, lengthOf } from "@/lib/roundStats";
import { handicapIndex } from "@/lib/handicap";
import { testById } from "@/lib/practiceTests";

export const GOAL_KINDS = [
  { id: "score", label: "Score", icon: "⛳", hint: "Break a number, e.g. break 80" },
  { id: "stat", label: "Stat", icon: "📊", hint: "Putts, greens, fairways or penalties" },
  { id: "handicap", label: "Handicap", icon: "📉", hint: "Get your index down to a number" },
  { id: "test", label: "Test", icon: "⭐", hint: "Hit a score on one of your practice tests" },
  { id: "event", label: "Event", icon: "📅", hint: "Be ready for a date, e.g. a member-guest" },
  { id: "skill", label: "Skill", icon: "🎯", hint: "Something you'll mark yourself" },
];

// Stats a goal can track. "lower" = smaller is better. Values are per 18 holes or a percentage.
export const STATS = {
  putts: { label: "Putts per round", short: "putts", better: "lower", unit: "", per18: true },
  penalties: { label: "Penalty strokes per round", short: "penalties", better: "lower", unit: "", per18: true },
  gir: { label: "Greens in regulation", short: "GIR", better: "higher", unit: "%" },
  fir: { label: "Fairways hit", short: "FIR", better: "higher", unit: "%" },
};

export const SKILL_LEVELS = ["Not started", "Getting there", "Solid", "Nailed it"];

const RECENT = 5; // stat and score averages use the last 5 qualifying rounds
const MIN_FOR_STAT = 3; // a stat goal needs at least 3 rounds before it can be "met"

const frac = (v) => { const m = /^(\d+)\/(\d+)$/.exec(String(v || "")); return m && +m[2] > 0 ? +m[1] / +m[2] : null; };

// One round's value for a stat (per 18 holes, or a percentage), or null if it wasn't tracked.
export function statValue(round, stat) {
  const s = round?.summary || {};
  const holes = holesOf(round);
  if (stat === "putts") return s.putts && holes ? (s.putts / holes) * 18 : null;
  if (stat === "penalties") return s.penalties != null && holes ? (s.penalties / holes) * 18 : null;
  if (stat === "gir") { const f = frac(s.gir); return f == null ? null : f * 100; }
  if (stat === "fir") { const f = frac(s.fir); return f == null ? null : f * 100; }
  return null;
}

const avg = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
const r1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
const since = (rounds, date) => rounds.filter((r) => !date || (r.date || "") >= date);

// Progress from start to target, 0–1 (null when there's no starting point yet).
function fraction(start, current, target, better) {
  if (start == null || current == null || start === target) return null;
  const done = better === "lower" ? (start - current) / (start - target) : (current - start) / (target - start);
  return Math.max(0, Math.min(1, done));
}

function daysUntil(date, today) {
  if (!date) return null;
  return Math.round((new Date(`${date}T12:00:00`) - new Date(`${today}T12:00:00`)) / 86400000);
}

// Starting values to store when a goal is created, so progress has a baseline.
export function baselineFor(kind, details, { rounds = [], officialIndex = null, testResults = [] } = {}) {
  if (kind === "score") {
    const scores = rounds.filter((r) => lengthOf(r) === (details.holes || 18) && r.summary?.total).map((r) => r.summary.total).slice(-RECENT);
    return { start: r1(avg(scores)) };
  }
  if (kind === "stat") {
    const vals = rounds.map((r) => statValue(r, details.stat)).filter((v) => v != null).slice(-RECENT);
    return { start: r1(avg(vals)) };
  }
  if (kind === "handicap") {
    const est = handicapIndex(rounds, officialIndex).index;
    return { start: officialIndex ?? est ?? null };
  }
  if (kind === "test") {
    const mine = testResults.filter((r) => r.testId === details.testId);
    return { start: mine.length ? mine.at(-1).score : null };
  }
  return {};
}

// → { current, target, fraction (0–1 or null), met, line (one short sentence), daysLeft }
export function goalProgress(goal, { rounds = [], officialIndex = null, testResults = [], today = new Date().toISOString().slice(0, 10) } = {}) {
  const d = goal.details || {};
  const created = (goal.createdAt || "").slice(0, 10);
  const daysLeft = daysUntil(goal.targetDate, today);
  const base = { daysLeft, current: null, target: null, fraction: null, met: goal.status === "done" };

  if (goal.kind === "score") {
    const holes = d.holes || 18;
    const mine = rounds.filter((r) => lengthOf(r) === holes && r.summary?.total);
    const recent = since(mine, created);
    const best = recent.length ? Math.min(...recent.map((r) => r.summary.total)) : null;
    const current = r1(avg(mine.slice(-RECENT).map((r) => r.summary.total)));
    const met = base.met || (best != null && best < d.score);
    return {
      ...base, current, target: d.score, met,
      fraction: met ? 1 : fraction(d.start, current, d.score - 1, "lower"),
      line: met ? `Done: you shot ${best}` : current != null
        ? `Average ${current} over your last ${Math.min(mine.length, RECENT)}${best != null ? ` · best since you set it: ${best}` : ""}`
        : `Log a ${holes}-hole round to start tracking`,
    };
  }

  if (goal.kind === "stat") {
    const info = STATS[d.stat] || STATS.putts;
    const vals = rounds.map((r) => statValue(r, d.stat)).filter((v) => v != null).slice(-RECENT);
    const current = r1(avg(vals));
    const reached = current != null && (info.better === "lower" ? current <= d.target : current >= d.target);
    const met = base.met || (vals.length >= MIN_FOR_STAT && reached);
    const show = (v) => `${Math.round(v * 10) / 10}${info.unit}`;
    return {
      ...base, current, target: d.target, met,
      fraction: met ? 1 : fraction(d.start, current, d.target, info.better),
      line: current == null ? `Track ${info.short} in a round to start`
        : `${show(current)} over your last ${vals.length}${vals.length < MIN_FOR_STAT ? ` (needs ${MIN_FOR_STAT} rounds)` : ""}`,
    };
  }

  if (goal.kind === "handicap") {
    const est = handicapIndex(rounds, officialIndex).index;
    const current = est ?? officialIndex ?? null;
    const met = base.met || (current != null && current <= d.target);
    return {
      ...base, current, target: d.target, met,
      fraction: met ? 1 : fraction(d.start, current, d.target, "lower"),
      line: current == null ? "Add your official index or log 3 rounds to start"
        : `${est != null ? "GolfIQ estimate" : "Official index"} ${current.toFixed(1)}`,
    };
  }

  if (goal.kind === "test") {
    const test = testById(d.testId);
    const mine = testResults.filter((r) => r.testId === d.testId);
    const sinceSet = mine.filter((r) => !created || (r.takenOn || "") >= created);
    const best = sinceSet.length ? Math.max(...sinceSet.map((r) => r.score)) : null;
    const current = mine.length ? mine.at(-1).score : null;
    const met = base.met || (best != null && best >= d.target);
    const of = test?.max ? `/${test.max}` : "";
    return {
      ...base, current, target: d.target, met,
      fraction: met ? 1 : fraction(d.start, current, d.target, "higher"),
      line: met ? `Done: you scored ${best}${of}` : current == null ? `Take the ${test?.name || "test"} to start` : `Last ${current}${of}${best != null ? ` · best since you set it: ${best}` : ""}`,
    };
  }

  if (goal.kind === "event") {
    return {
      ...base,
      line: base.met ? "Done" : daysLeft == null ? "No date set" : daysLeft > 0 ? `${daysLeft} day${daysLeft === 1 ? "" : "s"} to go` : daysLeft === 0 ? "It's today" : "Date has passed",
    };
  }

  // skill
  const level = Math.max(0, Math.min(SKILL_LEVELS.length - 1, Number(d.level) || 0));
  const met = base.met || level === SKILL_LEVELS.length - 1;
  return { ...base, met, current: level, fraction: level / (SKILL_LEVELS.length - 1), line: SKILL_LEVELS[level] };
}

// A short default title from the type and target.
export function defaultTitle(kind, d = {}) {
  if (kind === "score") return `Break ${d.score}${(d.holes || 18) === 9 ? " for 9 holes" : ""}`;
  if (kind === "stat") {
    const info = STATS[d.stat] || STATS.putts;
    return info.better === "lower" ? `${info.short === "putts" ? "Putts" : "Penalties"}: ${d.target} or fewer a round` : `${info.short}: ${d.target}% or better`;
  }
  if (kind === "handicap") return `Get to a ${d.target} handicap`;
  if (kind === "test") { const t = testById(d.testId); return t ? `${t.name}: ${d.target}${t.max ? `/${t.max}` : "+"} or better` : ""; }
  return "";
}

// A first goal suggested from the plan's scoring goal (e.g. "Break 80 once…" → score 80).
export function suggestedScoreGoal(plan) {
  const m = /\b(5[4-9]|[6-9]\d|1[0-2]\d)\b/.exec(plan?.round_goals?.scoring_goal || "");
  return m ? { kind: "score", details: { score: Number(m[1]), holes: 18 }, title: `Break ${m[1]}` } : null;
}

// ── Goals proposed by the coach ────────────────────────────────────────────
// The coach may end a reply with <goal>{json}</goal>. The app hides the tag, shows a goal card,
// and saves only when the golfer taps "Save as goal". Anything malformed is dropped.

const GOAL_TAG = /<goal>([\s\S]*?)<\/goal>/i;

// Checks a proposed goal; returns a clean { kind, title, details, targetDate } or null.
export function cleanGoal(g) {
  if (!g || typeof g !== "object") return null;
  const kind = String(g.kind || "");
  const d = g.details && typeof g.details === "object" ? g.details : {};
  const num = (v) => (v === "" || v == null ? NaN : Number(v));
  let details = null;
  if (kind === "score") {
    const holes = Number(d.holes) === 9 ? 9 : 18;
    const score = num(d.score);
    if (Number.isFinite(score) && score >= (holes === 9 ? 27 : 54) && score <= (holes === 9 ? 70 : 140)) details = { score: Math.round(score), holes };
  } else if (kind === "stat") {
    const target = num(d.target);
    if (STATS[d.stat] && Number.isFinite(target) && target > 0 && (STATS[d.stat].unit !== "%" || target <= 100)) details = { stat: d.stat, target };
  } else if (kind === "handicap") {
    const target = num(d.target);
    if (Number.isFinite(target) && target >= -10 && target <= 54) details = { target };
  } else if (kind === "test") {
    const t = testById(d.testId);
    const target = num(d.target);
    if (t && Number.isFinite(target) && target > 0 && (!t.max || target <= t.max)) details = { testId: t.id, target: Math.round(target) };
  } else if (kind === "event" || kind === "skill") {
    details = kind === "skill" ? { level: 0 } : {};
  }
  if (!details) return null;
  const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(String(g.targetDate || "")) ? g.targetDate : null;
  if (kind === "event" && !targetDate) return null;
  const title = String(g.title || "").trim().slice(0, 120) || defaultTitle(kind, details);
  if (!title) return null;
  return { kind, title, details, targetDate };
}

// → { text (reply without the tag), goal (clean, or null) }
export function parseGoalProposal(content) {
  const text = String(content || "");
  const m = GOAL_TAG.exec(text);
  if (!m) return { text, goal: null };
  let goal = null;
  try { goal = cleanGoal(JSON.parse(m[1])); } catch { goal = null; }
  return { text: text.replace(GOAL_TAG, "").trim(), goal };
}

// One line per goal for the coach's context.
export function goalsForCoach(goals = [], ctx = {}) {
  const live = goals.filter((g) => g.status !== "archived");
  if (!live.length) return "None set yet.";
  return live.map((g) => {
    const p = goalProgress(g, ctx);
    return `- ${g.title} (${g.kind}${g.targetDate ? `, by ${g.targetDate}` : ""}): ${p.met ? "MET" : p.line}`;
  }).join("\n");
}
