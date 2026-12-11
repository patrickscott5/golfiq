// lib/practiceTests.js
// The 8 benchmark practice tests: short, self-scored, no launch monitor. Each golfer sees the ones
// their practice access allows. Distances are a starting point to tune once we've tried them.

// Quiz "practice access" answers each test needs (any one of them unlocks it).
const RANGE = ["Driving range / outdoor", "Indoor simulator"];
const GREEN = ["Putting green"];
const CHIP = ["Chipping area"];
const HOME = ["Home putting mat or indoor setup"];

export const PRACTICE_TESTS = [
  {
    id: "short-putts", balls: 15, name: "Short-putt ladder", skill: "Putts inside 6 ft", area: "putting", facility: "Putting green", needs: [...GREEN, ...HOME], max: 15, minutes: "5–10",
    steps: ["5 balls from 3 ft", "5 balls from 4.5 ft", "5 balls from 6 ft", "Full routine on every putt"],
    score: "Putts made",
  },
  {
    id: "lag", balls: 9, name: "Lag ladder", skill: "Distance putting", area: "putting", facility: "Putting green", needs: GREEN, max: 9, minutes: "5–10",
    steps: ["3 balls from 20 ft", "3 balls from 30 ft", "3 balls from 40 ft", "Each putt counts if it finishes within 3 ft (a putter length)"],
    score: "Finished within 3 ft",
  },
  {
    id: "up-and-down", balls: 9, name: "Up-and-down 9", skill: "Chipping and pitching", area: "short game", facility: "Chipping area", needs: CHIP, max: 9, minutes: "10",
    steps: ["9 balls from different lies around the green: fringe, rough, uphill, downhill", "Play each one and hole it out", "Two shots or fewer counts as an up-and-down"],
    score: "Up-and-downs",
  },
  {
    id: "bunker", balls: 10, name: "Bunker 10", skill: "Greenside bunkers", area: "short game", facility: "Practice bunker", needs: CHIP, max: 10, minutes: "5–10",
    steps: ["10 shots from the practice bunker to a hole", "Change your lie and target every 2–3 balls", "Counts if it finishes within 10 ft"],
    score: "Finished within 10 ft",
  },
  {
    id: "wedge-window", balls: 9, name: "Wedge window", skill: "Wedge distance control", area: "wedges", facility: "Driving range", needs: RANGE, max: 9, minutes: "10",
    steps: ["Pick 3 range flags between 40 and 100 yards", "3 balls at each, changing flag every ball", "Counts if it lands within about 10 yards of the flag"],
    score: "Landed within 10 yd",
  },
  {
    id: "iron-greens", balls: 10, name: "Iron greens", skill: "Approach play", area: "irons", facility: "Driving range", needs: RANGE, max: 10, minutes: "10",
    steps: ["Pick a range green and one mid-iron (6–8 iron)", "10 shots, full pre-shot routine each time", "Counts if it would hold the green"],
    score: "Greens hit",
  },
  {
    id: "fairway-finder", balls: 10, name: "Fairway finder", skill: "Driver", area: "driver", facility: "Driving range", needs: RANGE, max: 10, minutes: "10",
    steps: ["Pick two range markers about 30 yards apart as your fairway", "10 drives, full routine, step off between each", "Counts if it finishes between the markers"],
    score: "Fairways hit",
  },
  {
    id: "home-streak", balls: null, name: "Home 3-footer streak", skill: "Putting on a home mat", area: "putting", facility: "Home mat", needs: [...HOME, ...GREEN], max: null, minutes: "5",
    steps: ["Straight 3 ft putt", "Keep going until the first miss", "Best of two attempts counts"],
    score: "Longest streak",
  },
];

export const testById = (id) => PRACTICE_TESTS.find((t) => t.id === id) || null;

// Tests this golfer can take, given their practice access (all of them if access is unknown).
export function availableTests(answers) {
  const access = Array.isArray(answers?.q2_access) ? answers.q2_access : [];
  if (!access.length) return PRACTICE_TESTS;
  return PRACTICE_TESTS.filter((t) => t.needs.some((n) => access.includes(n)));
}

// → { count, last, best, previous, trend: "up" | "down" | "flat" | null, recent: [scores] } for one test.
export function testSummary(results = [], testId) {
  const mine = results.filter((r) => r.testId === testId);
  if (!mine.length) return { count: 0, last: null, best: null, previous: null, trend: null, recent: [] };
  const scores = mine.map((r) => r.score);
  const last = scores.at(-1);
  // Trend: the last 3 against the 3 before them (needs at least 4 results).
  let trend = null;
  if (scores.length >= 4) {
    const a = scores.slice(-3), b = scores.slice(-6, -3);
    const diff = a.reduce((x, y) => x + y, 0) / a.length - b.reduce((x, y) => x + y, 0) / b.length;
    trend = diff >= 1 ? "up" : diff <= -1 ? "down" : "flat";
  }
  return { count: mine.length, last, best: Math.max(...scores), previous: scores.length > 1 ? scores.at(-2) : null, trend, recent: scores.slice(-8) };
}

// What to say after saving a score.
export function resultMessage(test, score, before) {
  if (!before.count) return `First result logged: ${score}${test.max ? ` of ${test.max}` : ""}. This is your baseline.`;
  if (score > before.best) return `New personal best! ${score}${test.max ? ` of ${test.max}` : ""} (was ${before.best}).`;
  if (score > before.last) return `Up from ${before.last} last time.`;
  if (score === before.last) return `Same as last time (${before.last}). Your best is ${before.best}.`;
  return `Down from ${before.last} last time. Your best is ${before.best}. One test is just one day.`;
}

// ── A test to finish a guided session with ─────────────────────────────────

// Start session facility ids → the quiz access answers the tests are keyed on.
const FACILITY_ACCESS = {
  range: "Driving range / outdoor", sim: "Indoor simulator", green: "Putting green",
  chipping: "Chipping area", bunker: "Chipping area", home: "Home putting mat or indoor setup",
};

// Words that point to one test in particular (count double), on top of its area's words.
const TEST_WORDS = {
  "short-putts": ["short putt", "inside 6", "3 ft", "3-foot", "holing", "make"],
  lag: ["lag", "speed", "long putt", "distance putt", "3-putt"],
  "up-and-down": ["chip", "pitch", "up-and-down", "scrambl"],
  bunker: ["bunker", "sand"],
  "wedge-window": ["wedge", "distance control", "partial"],
  "iron-greens": ["iron", "approach", "green"],
  "fairway-finder": ["driver", "tee shot", "fairway", "start line"],
  "home-streak": ["streak", "mat"],
};

// Words in a session that point to each test area.
export const AREA_WORDS = {
  putting: ["putt", "lag", "green", "speed", "stroke"],
  "short game": ["chip", "pitch", "short game", "bunker", "sand", "scrambl", "up-and-down", "around the green"],
  wedges: ["wedge", "distance control", "partial", "yard"],
  irons: ["iron", "approach", "contact", "strike", "ball striking"],
  driver: ["driver", "tee shot", "hook", "slice", "fairway", "start line", "driving"],
};

// Which of today's facilities the finish block happens at, so the test never sends the golfer
// somewhere else: ball blocks are the range or simulator; minute blocks are the green, chipping
// area, bunker or home mat, told apart by what the block is about.
function finishFacilities(block, facilityIds, sessionUnit) {
  const unit = block?.unit === "balls" || block?.unit === "minutes" ? block.unit : sessionUnit;
  if (unit === "balls") return facilityIds.filter((id) => id === "range" || id === "sim");
  const minuteIds = facilityIds.filter((id) => !["range", "sim"].includes(id));
  const text = [block?.name, ...(block?.drills || []).map((d) => `${d?.name} ${d?.club || ""} ${d?.how || ""}`)].join(" ").toLowerCase();
  const wants = [];
  if (/putt|green|lag|stroke/.test(text)) wants.push("green", "home");
  if (/chip|pitch|up-and-down|scrambl|wedge/.test(text)) wants.push("chipping");
  if (/bunker|sand/.test(text)) wants.push("bunker");
  const narrowed = minuteIds.filter((id) => wants.includes(id));
  return narrowed.length ? narrowed : minuteIds;
}

// The test that best fits the end of today's session: taken where the finish block happens, matching
// what that block (then the session) is about, and not taken in the last 7 days. Null if none fits
// or there's no finish block.
export function pickSessionTest({ facilityIds = [], session = null, results = [], today = new Date() } = {}) {
  const blocks = session?.blocks || [];
  const finish = [...blocks].reverse().find((b) => b?.kind === "finish");
  if (!finish) return null;
  const sessionUnitGuess = session?.unit === "balls" || /range|simulator/i.test(session?.type || "") ? "balls" : "minutes";
  const here = finishFacilities(finish, facilityIds, sessionUnitGuess);
  const access = here.map((id) => FACILITY_ACCESS[id]).filter(Boolean);
  const fits = PRACTICE_TESTS.filter((t) => t.needs.some((n) => access.includes(n)))
    .filter((t) => !(t.id === "home-streak" && !here.includes("home")))
    .filter((t) => !(t.id === "bunker" && !here.includes("bunker")))
    .filter((t) => !(t.id === "up-and-down" && !here.includes("chipping")));
  if (!fits.length) return null;

  const blockText = [finish.name, ...(finish.drills || []).map((d) => `${d?.name} ${d?.club || ""}`)].filter(Boolean).join(" ").toLowerCase();
  const sessionText = [session?.focus, ...blocks.flatMap((b) => [b?.name, ...(b?.drills || []).map((d) => `${d?.name} ${d?.club || ""}`)])]
    .filter(Boolean).join(" ").toLowerCase();
  const hitsIn = (text, t) => (AREA_WORDS[t.area] || []).filter((w) => text.includes(w)).length + 2 * (TEST_WORDS[t.id] || []).filter((w) => text.includes(w)).length;
  const weekAgo = new Date(today); weekAgo.setDate(weekAgo.getDate() - 7);
  const recentCut = weekAgo.toISOString().slice(0, 10);
  const lastTaken = (id) => results.filter((r) => r.testId === id).map((r) => r.takenOn).sort().at(-1) || "";

  const scored = fits
    .filter((t) => lastTaken(t.id) < recentCut)
    .map((t) => ({ t, hits: 3 * hitsIn(blockText, t) + hitsIn(sessionText, t), last: lastTaken(t.id) }))
    .sort((a, b) => b.hits - a.hits || a.last.localeCompare(b.last));
  return scored[0]?.t || null;
}
