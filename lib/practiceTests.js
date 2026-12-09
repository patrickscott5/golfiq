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
    id: "short-putts", name: "Short-putt ladder", skill: "Putts inside 6 ft", area: "putting", facility: "Putting green", needs: [...GREEN, ...HOME], max: 15, minutes: "5–10",
    steps: ["5 balls from 3 ft", "5 balls from 4.5 ft", "5 balls from 6 ft", "Full routine on every putt"],
    score: "Putts made",
  },
  {
    id: "lag", name: "Lag ladder", skill: "Distance putting", area: "putting", facility: "Putting green", needs: GREEN, max: 9, minutes: "5–10",
    steps: ["3 balls from 20 ft", "3 balls from 30 ft", "3 balls from 40 ft", "Each putt counts if it finishes within 3 ft (a putter length)"],
    score: "Finished within 3 ft",
  },
  {
    id: "up-and-down", name: "Up-and-down 9", skill: "Chipping and pitching", area: "short game", facility: "Chipping area", needs: CHIP, max: 9, minutes: "10",
    steps: ["9 balls from different lies around the green: fringe, rough, uphill, downhill", "Play each one and hole it out", "Two shots or fewer counts as an up-and-down"],
    score: "Up-and-downs",
  },
  {
    id: "bunker", name: "Bunker 10", skill: "Greenside bunkers", area: "short game", facility: "Practice bunker", needs: CHIP, max: 10, minutes: "5–10",
    steps: ["10 shots from the practice bunker to a hole", "Change your lie and target every 2–3 balls", "Counts if it finishes within 10 ft"],
    score: "Finished within 10 ft",
  },
  {
    id: "wedge-window", name: "Wedge window", skill: "Wedge distance control", area: "wedges", facility: "Driving range", needs: RANGE, max: 9, minutes: "10",
    steps: ["Pick 3 range flags between 40 and 100 yards", "3 balls at each, changing flag every ball", "Counts if it lands within about 10 yards of the flag"],
    score: "Landed within 10 yd",
  },
  {
    id: "iron-greens", name: "Iron greens", skill: "Approach play", area: "irons", facility: "Driving range", needs: RANGE, max: 10, minutes: "10",
    steps: ["Pick a range green and one mid-iron (6–8 iron)", "10 shots, full pre-shot routine each time", "Counts if it would hold the green"],
    score: "Greens hit",
  },
  {
    id: "fairway-finder", name: "Fairway finder", skill: "Driver", area: "driver", facility: "Driving range", needs: RANGE, max: 10, minutes: "10",
    steps: ["Pick two range markers about 30 yards apart as your fairway", "10 drives, full routine, step off between each", "Counts if it finishes between the markers"],
    score: "Fairways hit",
  },
  {
    id: "home-streak", name: "Home 3-footer streak", skill: "Putting on a home mat", area: "putting", facility: "Home mat", needs: [...HOME, ...GREEN], max: null, minutes: "5",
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
