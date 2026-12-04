import { ANTHROPIC_API_KEY, ANTHROPIC_MODEL } from "@/lib/anthropic";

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
        "duration": "X–Y min",
        "type": "Drill-based / Range / On-course / Putting green / Short game",
        "focus": "Short name for this session's primary focus",
        "why": "1–2 sentences explaining exactly what problem this session is solving and why it matters for this golfer right now",
        "goal": "What the golfer should be able to do or feel by the end of this session",
        "drills": [
          {
            "name": "Drill name",
            "problem": "The specific issue this drill directly fixes (1 sentence)",
            "how": "Step-by-step in 2–3 sentences. Be specific — club, target, stance if relevant.",
            "reps": "Recommended reps or time",
            "success": "A concrete, observable sign the drill is working"
          }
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

Each session should contain 2–3 drills directly tied to that session's focus. Drills must be purposeful — every drill exists to fix a specific, named problem in this golfer's game. Do not invent generic drills. Be specific and practical throughout.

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
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: ANTHROPIC_MODEL,
      max_tokens: 16384,
      messages: [{ role: "user", content: buildPrompt(answers) }],
    }),
  });

  if (!response.ok) {
    const err = await response.json();
    throw new Error(err?.error?.message || "API request failed");
  }

  const data = await response.json();
  const text = data.content.map((b) => b.text || "").join("");
  const clean = text.replace(/```json|```/g, "").trim();
  return JSON.parse(clean);
}
