// lib/reviewPicker.js
// Picks what's worth reviewing. Every practiced focus becomes a candidate, grouped under the plan
// priority it belongs to (so "Driver hook" and "Hook fix" are one thing), then scored:
//   weeks since last worked on (capped) × how the last session felt, plus a boost if a related
//   round stat has slipped lately. Highest score is the suggestion; the golfer can pick another.

import { AREA_WORDS, PRACTICE_TESTS, testSummary } from "@/lib/practiceTests";

const STOP = new Set(["the", "and", "with", "your", "from", "for", "off", "game", "work", "control", "practice", "session", "today", "drill", "drills", "fix", "focus"]);
// Golf word forms that should count as the same thing; anything else is trimmed to 5 letters.
const ROOTS = [
  [/^driv/, "drive"], [/^putt/, "putt"], [/^chip/, "chip"], [/^pitch/, "pitch"], [/^iron/, "iron"],
  [/^wedge/, "wedge"], [/^approach/, "approach"], [/^bunker|^sand/, "bunker"], [/^fairway/, "fairway"],
];
const stem = (w) => (ROOTS.find(([re]) => re.test(w)) || [null, w.slice(0, 5)])[1];
const words = (text) =>
  String(text || "").toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 3 && !STOP.has(w)).map(stem);

// Which plan priority a session belongs to: its saved tag, else the priority sharing the most words with its focus.
export function priorityFor(session, priorities = []) {
  const areas = priorities.map((p) => p.area).filter(Boolean);
  if (session?.priority && areas.includes(session.priority)) return session.priority;
  const focusWords = new Set((session?.focus || []).flatMap(words));
  let best = null, bestHits = 0;
  for (const area of areas) {
    const hits = words(area).filter((w) => focusWords.has(w)).length;
    if (hits > bestHits) { best = area; bestHits = hits; }
  }
  return best;
}

const FEEL_WEIGHT = { rough: 1.6, okay: 1.3, good: 1.0, great: 0.8 };
const FEEL_WORD = { rough: "felt rough", okay: "felt okay", good: "felt good", great: "felt great" };

function daysBetween(a, b) {
  return Math.max(0, Math.round((new Date(`${b}T12:00:00`) - new Date(`${a}T12:00:00`)) / 86400000));
}

function ago(days) {
  if (days <= 0) return "today";
  if (days === 1) return "yesterday";
  if (days < 14) return `${days} days ago`;
  return `${Math.round(days / 7)} weeks ago`;
}

// Per-round rates, so 9- and 18-hole rounds compare fairly.
function rates(r) {
  const s = r?.summary || {};
  const holes = s.holesPlayed || (Array.isArray(r?.holes) ? r.holes.filter((h) => h.score != null).length : 0);
  const frac = (v) => { const m = /^(\d+)\/(\d+)$/.exec(String(v || "")); return m && +m[2] > 0 ? +m[1] / +m[2] : null; };
  return { putts: holes && s.putts ? s.putts / holes : null, gir: frac(s.gir), fir: frac(s.fir) };
}

const avg = (xs) => { const v = xs.filter((x) => x != null); return v.length >= 2 ? v.reduce((a, b) => a + b, 0) / v.length : null; };

// Round stats that have slipped: the last 3 rounds against the 5 before them.
export function slippingStats(rounds = []) {
  if (rounds.length < 4) return {};
  const recent = rounds.slice(-3).map(rates);
  const before = rounds.slice(-8, -3).map(rates);
  const out = {};
  const pr = avg(recent.map((r) => r.putts)), pb = avg(before.map((r) => r.putts));
  if (pr != null && pb != null && pr - pb >= 0.12) out.putts = `putts up about ${Math.round((pr - pb) * 18)} a round lately`;
  const gr = avg(recent.map((r) => r.gir)), gb = avg(before.map((r) => r.gir));
  if (gr != null && gb != null && gb - gr >= 0.1) out.gir = "hitting fewer greens lately";
  const fr = avg(recent.map((r) => r.fir)), fb = avg(before.map((r) => r.fir));
  if (fr != null && fb != null && fb - fr >= 0.1) out.fir = "hitting fewer fairways lately";
  return out;
}

const STAT_WORDS = {
  putts: ["putt", "green", "lag", "speed"],
  gir: ["approach", "iron", "contact", "strike", "wedge"],
  fir: ["driver", "driving", "drive", "tee", "fairway", "hook", "slice"],
};
function slipFor(label, slipping) {
  const w = String(label).toLowerCase();
  for (const [stat, keys] of Object.entries(STAT_WORDS)) {
    if (slipping[stat] && keys.some((k) => w.includes(k))) return slipping[stat];
  }
  return null;
}

// → [{ key, label, priority, lastDate, daysAgo, times, feel, struggles: [..], slipped, score, reason }], best first.
// Practice tests that are slipping: trending down, or the last score 2+ below the one before.
// → [{ test, words, reason }]
export function slippingTests(testResults = []) {
  return PRACTICE_TESTS.map((t) => ({ t, s: testSummary(testResults, t.id) }))
    .filter(({ s }) => s.trend === "down" || (s.count >= 2 && s.last <= s.previous - 2))
    .map(({ t }) => ({ test: t, words: [...(AREA_WORDS[t.area] || []), t.area], reason: `${t.name} score dropping` }));
}

export function reviewCandidates({ plan, practiceSessions = [], rounds = [], testResults = [], today = new Date() }) {
  const priorities = plan?.priorities || [];
  const todayStr = new Date(today.getTime() - today.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  const groups = new Map();

  for (const s of practiceSessions) {
    if (s.sessionType === "warmup") continue; // a warm-up isn't work on anything
    const focus = (s.focus || []).find(Boolean);
    if (!focus) continue;
    const priority = priorityFor(s, priorities);
    const key = priority ? `p:${priority}` : `f:${focus.toLowerCase().trim()}`;
    const g = groups.get(key) || { key, label: priority || focus, priority, times: 0, struggles: [] };
    g.times += 1;
    if (!g.lastDate || (s.date || "") >= g.lastDate) { g.lastDate = s.date; g.feel = s.feel; g.lastFocus = focus; }
    if (s.struggles) g.struggles.push(s.struggles);
    groups.set(key, g);
  }

  const slipping = slippingStats(rounds);
  const testsSlipping = slippingTests(testResults);
  return [...groups.values()]
    .map((g) => {
      const daysAgo = g.lastDate ? daysBetween(g.lastDate, todayStr) : 0;
      const weeks = Math.min(daysAgo / 7, 6); // past ~6 weeks, older doesn't keep piling up
      const text = `${g.label} ${g.lastFocus}`.toLowerCase();
      const slipped = slipFor(text, slipping);
      const testSlip = testsSlipping.find((x) => x.words.some((w) => text.includes(w)));
      const score = weeks * (FEEL_WEIGHT[g.feel] || 1.1) + (slipped ? 2 : 0) + (testSlip ? 2 : 0);
      const reason = [ago(daysAgo), FEEL_WORD[g.feel], slipped, testSlip?.reason].filter(Boolean).join(" · ");
      return { ...g, struggles: g.struggles.slice(-3), daysAgo, slipped: slipped || testSlip?.reason || null, score: Math.round(score * 100) / 100, reason };
    })
    .sort((a, b) => b.score - a.score || b.daysAgo - a.daysAgo);
}
