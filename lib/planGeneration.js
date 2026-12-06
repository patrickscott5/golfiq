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

Generate the plan as a JSON object with EXACTLY these keys. Return ONLY the JSON — no markdown fences, no preamble:

{
  "snapshot": {
    "headline": "A single punchy sentence summarizing this golfer's game right now (max 15 words)",
    "summary": "3–4 sentences giving an honest, coach-like overview of their current game, key patterns, and biggest opportunity",
    "strengths": ["strength 1", "strength 2"],
    "focus_areas": ["area 1", "area 2", "area 3"]
  },
  "priorities": [
    { "rank": 1, "area": "Short name of the area (e.g. Short Game — Chipping)", "why": "2 sentences explaining why this is the top priority based on their profile", "impact": "Expected scoring impact if improved", "timeline": "Realistic timeline to see improvement" },
    { "rank": 2, "area": "...", "why": "...", "impact": "...", "timeline": "..." },
    { "rank": 3, "area": "...", "why": "...", "impact": "...", "timeline": "..." }
  ],
  "schedule": {
    "overview": "1–2 sentences describing the weekly practice philosophy given their time and access",
    "sessions": [
      {
        "day": "Day name or range (e.g. Monday/Tuesday)",
        "type": "Range / Simulator / Putting green / Short game / Home / On-course",
        "unit": "balls for range or simulator sessions; minutes for everything else",
        "duration": "X–Y min",
        "focus": "Short name for this session's primary focus",
        "why": "1–2 sentences explaining exactly what problem this session is solving and why it matters for this golfer right now",
        "goal": "What the golfer should be able to do or feel by the end of this session",
        "blocks": [
          { "kind": "warmup", "name": "Short name", "share": 10, "drills": [ { "name": "Drill name", "club": "Club(s)", "share": 100, "how": "1–2 sentences", "success": "Observable sign it's working" } ] },
          { "kind": "main", "name": "Short name of the main focus", "share": 50, "drills": [
            { "name": "Drill name", "club": "Easier club to groove the change, e.g. 7-iron", "share": 60, "problem": "The specific issue this drill fixes (1 sentence)", "how": "Step-by-step in 2–3 sentences. Be specific: club, target, setup.", "success": "A concrete, observable sign the drill is working" },
            { "name": "Drill name", "club": "The club where the problem shows up, e.g. Driver", "share": 40, "problem": "...", "how": "...", "success": "..." }
          ] },
          { "kind": "secondary", "name": "Short name", "share": 25, "drills": [ { "name": "Drill name", "club": "Club(s)", "share": 100, "problem": "...", "how": "...", "success": "..." } ] },
          { "kind": "finish", "name": "Short name", "share": 15, "drills": [ { "name": "Drill name", "club": "Mixed / as the hole demands", "share": 100, "how": "...", "success": "..." } ] }
        ]
      }
    ],
    "minimal_week": "What to do if they only have time for one session this week — name the session and its top drill"
  },
  "round_goals": {
    "process_goals": ["goal 1", "goal 2", "goal 3"],
    "scoring_goal": "A specific but realistic scoring target for this month",
    "one_thing": "The single most important on-course focus for this month"
  },
  "mental_game": {
    "theme": "The core mental theme for this month (e.g. Commitment & Routine)",
    "why": "Why this theme was chosen based on their profile (1–2 sentences)",
    "techniques": [
      { "name": "Technique name", "description": "How to apply it in 2–3 sentences" },
      { "name": "Technique name", "description": "How to apply it in 2–3 sentences" }
    ],
    "pre_shot_routine": "A recommended pre-shot routine in 2–3 sentences"
  },
  "tracking": {
    "metrics": [
      { "metric": "Metric name", "how": "How to track it", "frequency": "When to track" }
    ],
    "habit": "A simple weekly habit-tracking suggestion"
  },
  "checkin": {
    "date": "Recommended check-in timeframe (e.g. 4 weeks from today)",
    "bring": ["What to bring 1", "What to bring 2", "What to bring 3"],
    "preview": "1–2 sentences on what will change in their next plan based on progress"
  }
}

How to build each practice session (this is how a good coach plans a realistic session):
- Every session has exactly four blocks in this order: warmup, main, secondary, finish. Their "share" values are percentages of the session and must add up to 100. Use roughly warmup 10, main 45–55, secondary 20–30, finish 10–20.
- The app sizes each session to the golfer's ball count (range) or minutes (everything else) using these shares. NEVER write ball counts, rep counts or minutes in drill text; the shares are the only sizing.
- The main block holds at most 2 drills, both aimed at the session's single focus. When fixing a full-swing fault, progress from an easier club to the club where the fault shows up (for example a 7-iron drill, then a driver drill). No session may spend more than about half its balls on one fault or one club.
- The secondary block works the golfer's second priority, or keeps a strength sharp, with 1 drill.
- The finish block makes practice transfer to the course: simulate holes with a full pre-shot routine and a different club or target every shot, or a short scored challenge. 1 drill.
- The warmup is 1 easy drill with wedges or short irons (or short putts on the green).
- Only plan sessions at facilities the golfer listed under practice access. Range and simulator sessions use "unit": "balls"; putting green, short game, home and on-course sessions use "unit": "minutes".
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
