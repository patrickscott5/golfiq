import { askClaude } from "@/lib/claude";

export function buildPrompt(answers) {
  const fmt = (id) => {
    const val = answers[id];
    if (!val && val !== 0) return "Not answered";
    if (Array.isArray(val)) return val.join(", ");
    if (typeof val === "number") return `${val}/10`;
    return val;
  };

  return `You are an expert PGA-level golf coach. Based on the golfer's quiz responses below, generate a comprehensive, highly personalized golf improvement plan. Be specific, honest, encouraging, and practical. Write like a thoughtful coach who has read every answer carefully — not like a generic template.

GOLFER PROFILE:
- Handicap / scoring: ${fmt("q1_handicap")}
- Years playing: ${fmt("q1_experience")}
- Play frequency: ${fmt("q1_play_frequency")}
- Practice frequency: ${fmt("q1_practice_frequency")}
- Driving accuracy: ${fmt("q1_driving")}
- Iron / approach play: ${fmt("q1_irons")}
- Ball flight issue: ${fmt("q1_ballflight")}
- Chipping & pitching: ${fmt("q1_chipping")}
- Putting: ${fmt("q1_putting")}
- On-course personality: ${fmt("q1_personality")}
- Mental game impact on scoring: ${fmt("q1_mental")}
- Biggest weaknesses: ${fmt("q1_weaknesses")}
- Biggest strengths: ${fmt("q1_strengths")}

SETUP & ENVIRONMENT:
- Club setup: ${fmt("qs_bagcomplete")}
- Wedges carried: ${fmt("qs_wedges")}
- Technology used: ${fmt("qs_tech")}
- Age range: ${fmt("qs_age")}
- Physical limitations: ${fmt("qs_limitations")}
- Swing volume tolerance: ${fmt("qs_swingvolume")}

GOALS & COMMITMENT:
- Primary goal: ${fmt("q2_primarygoal")}
- Timeframe: ${fmt("q2_timeframe")}
- Practice days per week: ${fmt("q2_days")}
- Time per session: ${fmt("q2_time")}
- Practice access: ${fmt("q2_access")}
- Learning preference: ${fmt("q2_learning")}
- Coaching style: ${fmt("q2_coachingstyle")}
- Mental game importance: ${fmt("q2_mentalimportance")}
- Attitude toward practice: ${fmt("q2_attitude")}

NOTE: The quiz is short (10 questions), and many items above are optional extras the golfer may fill in later. "Not answered" means unknown, not "no" or "none": never guess at it or build the plan around it. Base the plan on what they did answer. Where an unknown matters (e.g. physical limitations, clubs carried), choose safe, common defaults.

WRITING STYLE: The golfer reads this on a phone. Only "snapshot.summary", "roadmap.philosophy" and "mental_game.why" are paragraphs (they appear on a one-time overview screen). Everything else is short: phrases and single sentences, never paragraphs. Cut filler words.

Generate the plan as a JSON object with EXACTLY these keys. Return ONLY the JSON — no markdown fences, no preamble:

{
  "snapshot": {
    "headline": "A single punchy sentence summarizing this golfer's game right now (max 15 words)",
    "summary": "3–4 sentences giving an honest, coach-like overview of their current game, key patterns, and biggest opportunity",
    "strengths": ["strength 1", "strength 2"],
    "focus_areas": ["area 1", "area 2", "area 3"]
  },
  "priorities": [
    { "rank": 1, "area": "Short name of the area (e.g. Short Game — Chipping)", "why": "ONE short sentence (max 20 words) on why this is a top priority for them", "impact": "Scoring impact in a few words (e.g. 2–3 strokes a round)", "timeline": "A few words (e.g. 4–6 weeks). Realistic timeline to see improvement" },
    { "rank": 2, "area": "...", "why": "...", "impact": "...", "timeline": "..." },
    { "rank": 3, "area": "...", "why": "...", "impact": "...", "timeline": "..." }
  ],
  "schedule": {
    "overview": "1 sentence describing the weekly practice philosophy given their time and access",
    "sessions": [
      {
        "day": "Day name or range (e.g. Monday/Tuesday)",
        "type": "Range / Simulator / Range + short game / Putting green / Short game / Home / On-course",
        "unit": "balls for range or simulator sessions; minutes for green, short game, home and on-course; mixed for a split range + short game session",
        "duration": "X–Y min (the whole session)",
        "suggested_bucket": "Only for sessions that hit balls: 25-50, 50-80, 80-120 or 120+",
        "short_game_minutes": "Only for split sessions: minutes on the short game / green after the range part, e.g. 45",
        "focus": "Short name for this session's primary focus",
        "why": "1 short sentence: the problem this session solves",
        "goal": "Short phrase: what they should be able to do by the end",
        "blocks": [
          { "kind": "warmup", "name": "Short name", "share": 10, "drills": [ { "name": "Drill name", "club": "Club or club range", "share": 100, "how": "1–2 sentences", "success": "Observable sign it's working" } ] },
          { "kind": "main", "name": "Short name of the main focus", "share": 50, "drills": [
            { "name": "Drill name", "club": "Easier clubs to groove the change, as a range, e.g. 9-iron to 6-iron", "share": 60, "problem": "The specific issue this drill fixes (1 sentence)", "how": "Step-by-step in 2–3 sentences. Be specific: club, target, setup.", "success": "A concrete, observable sign the drill is working" },
            { "name": "Drill name", "club": "The club where the problem shows up, e.g. Driver", "share": 40, "problem": "...", "how": "...", "success": "..." }
          ] },
          { "kind": "secondary", "name": "Short name", "share": 25, "drills": [ { "name": "Drill name", "club": "Club(s)", "share": 100, "problem": "...", "how": "...", "success": "..." } ] },
          { "kind": "finish", "name": "Short name", "share": 15, "drills": [ { "name": "Drill name", "club": "Mixed / as the hole demands", "share": 100, "how": "...", "success": "..." } ] }
        ]
      }
    ],
    "minimal_week": "1 short sentence: the one session (and its top drill) to do in a busy week"
  },
  "round_goals": {
    "process_goals": ["Short phrase, max 10 words", "...", "..."],
    "scoring_goal": "A specific but realistic scoring target for this month",
    "one_thing": "The single most important on-course focus for this month"
  },
  "mental_game": {
    "theme": "The core mental theme for this month (e.g. Commitment & Routine)",
    "why": "Why this theme was chosen based on their profile (1–2 sentences)",
    "techniques": [
      { "name": "Technique name", "description": "How to apply it in 1–2 short sentences" },
      { "name": "Technique name", "description": "How to apply it in 1–2 short sentences" }
    ],
    "pre_shot_routine": ["3–5 short steps, each a few words (e.g. Pick a small target)"]
  },
  "tracking": {
    "metrics": [
      { "metric": "Metric name", "how": "How to track it", "frequency": "When to track" }
    ],
    "habit": "A simple weekly habit-tracking suggestion"
  },
  "checkin": {
    "date": "Recommended check-in timeframe (e.g. 4 weeks from today)",
    "bring": ["Short phrase", "Short phrase", "Short phrase"],
    "preview": "1–2 sentences on what will change in their next plan based on progress"
  }
}

How to build each practice session (this is how a good coach plans a realistic session):
- Every session has exactly four blocks: warmup, main, secondary, finish (in that order, except a split session puts its range blocks first). Their "share" values are percentages of the session and must add up to 100. Use roughly warmup 10, main 45–55, secondary 20–30, finish 10–20.
- The app sizes each session to the golfer's ball count (range) or minutes (everything else) using these shares. NEVER write ball counts, rep counts or minutes in drill text; the shares are the only sizing.
- The main block holds at most 2 drills, both aimed at the session's single focus. When fixing a full-swing fault, progress from easier clubs to the club where the fault shows up (for example a 9-iron-to-6-iron drill, then a driver drill).
- Clubs: give a RANGE of clubs whenever the drill works across them (e.g. "9-iron to 6-iron", "PW to 9-iron", "Driver or 3-wood"), switching club every few balls so the feel carries through the bag. Name a single club only when the drill is about that club (driver tee shots, one wedge distance, putter). Across the whole session they should hit a good spread of the bag, never just one or two clubs. No session may spend more than about half its balls on one fault or one club.
- The secondary block works the golfer's second priority, or keeps a strength sharp, with 1 drill.
- The finish block makes practice transfer to the course: simulate holes with a full pre-shot routine and a different club or target every shot, or a short scored challenge. 1 drill.
- The warmup is 1 easy drill with wedges or short irons (or short putts on the green).
- Only plan sessions at facilities the golfer listed under practice access. Range and simulator sessions use "unit": "balls"; putting green, short game, home and on-course sessions use "unit": "minutes".

How to lay out the week (golfers who only practice a few times a week still want to hit balls every time):
- If they practice 3 days a week or fewer AND have a driving range or simulator: EVERY session hits balls. Short game gets its time inside "split" sessions: a smaller bucket on the range first, then the short game / green.
  - 1 day a week: one split session.
  - 2 days: one full range session and one split session.
  - 3 days: two full range sessions and one split session, or one full range and two split sessions if short game or putting is one of their top two priorities.
- If they practice 4 or more days a week: include at least one dedicated short game / putting day with no range, and make the rest range sessions (a split session is fine too).
- If they have no range or simulator, ignore this and plan what their facilities allow.
- A split session: "type": "Range + short game", "unit": "mixed", a "suggested_bucket" (usually 25-50 or 50-80), and "short_game_minutes" (most of the session's time, e.g. 30 minutes of balls then 45 on the short game). Every block in it carries its own "unit": the range blocks come first with "unit": "balls", then the short game blocks with "unit": "minutes". It still has exactly one each of warmup, main, secondary and finish: put the main block on whichever side holds the session's focus (e.g. warmup + secondary on the range, then main + finish chipping). Shares add up to 100 within the ball blocks and, separately, within the minute blocks.
- Full range sessions get a "suggested_bucket" that fits their time per session.
- Within a block, drill "share" values are percentages of that block and add up to 100.
- Every drill exists to fix or build a specific, named part of this golfer's game. Do not invent generic drills. Be specific and practical throughout.

Also add a "roadmap" key to the JSON with the following structure. Use the MIDPOINT of their timeframe range to determine the number of months.

"roadmap": {
  "timeframe": "The player's stated timeframe",
  "total_months": 4,
  "philosophy": "2–3 sentences on the overall arc of the plan",
  "disclaimer": "A warm, encouraging 1–2 sentence note that this plan is a guide not a contract",
  "months": [
    {
      "month": 1,
      "theme": "Short name for this month's theme",
      "goal": "One sentence on what the player should achieve this month",
      "focus_areas": ["area 1", "area 2"]
    }
  ]
}

Generate all 4 months. Each month: theme, goal (1 sentence), and 2 focus_areas only. No weeks breakdown. The JSON must be complete and valid.`;
}

export async function generatePlan(answers) {
  const text = await askClaude({
    messages: [{ role: "user", content: buildPrompt(answers) }],
    maxTokens: 16384,
  });
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}
