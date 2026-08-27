"use client";

import { useState } from "react";

// ─── PASTE YOUR ANTHROPIC API KEY HERE ───────────────────────────────────────
const ANTHROPIC_API_KEY = process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY;
// ─────────────────────────────────────────────────────────────────────────────

// ============================================================
//  QUIZ DATA
// ============================================================

const QUIZ_1 = {
  title: "Player Profile",
  subtitle: "Tell us about your current game",
  icon: "🏌️",
  sections: [
    {
      label: "Basic Info",
      questions: [
        {
          id: "q1_handicap",
          text: "What is your current handicap or approximate scoring average?",
          type: "single",
          options: ["Scratch+ (shoots par or better)","0–5 (shoots in the low-to-mid 70s)","6–10 (shoots in the high 70s to low 80s)","11–15 (shoots in the mid-to-high 80s)","16–20 (shoots in the high 80s to low 90s)","21–30 (shoots in the mid 90s to low 100s)","30+ (shoots 100 or higher)","I'm brand new and don't know my handicap"],
        },
        {
          id: "q1_experience",
          text: "How long have you been playing golf?",
          type: "single",
          options: ["Less than 1 year","1–3 years","4–7 years","8+ years"],
        },
        {
          id: "q1_play_frequency",
          text: "How often do you currently play?",
          type: "single",
          options: [
            "Rarely (a few times a year)",
            "Once per month",
            "A couple times a month (1–3 rounds per month)",
            "I try to play every week (3–5 rounds per month)",
            "Several times a week (3+ times)",
          ],
        },
        {
          id: "q1_practice_frequency",
          text: "How often do you currently practice?",
          type: "single",
          options: [
            "Rarely (a few times a year)",
            "Monthly (1–3 sessions per month)",
            "Weekly (1–2 times per week)",
            "Several times a week (3+ times)",
          ],
        },
      ],
    },
    {
      label: "Ball Striking",
      questions: [
        {
          id: "q1_driving",
          text: "How would you describe your driving accuracy?",
          type: "single",
          options: [
            "I rarely hit the fairway",
            "I hit fairways sometimes but struggle with big misses",
            "I'm fairly consistent off the tee",
            "I'm very accurate with the driver",
          ],
        },
        {
          id: "q1_irons",
          text: "How would you describe your iron and approach play?",
          type: "single",
          options: [
            "I struggle to make solid contact consistently",
            "I make decent contact but distance control is off",
            "I hit greens sometimes but miss more than I'd like",
            "I hit greens in regulation fairly regularly",
          ],
        },
        {
          id: "q1_ballflight",
          text: "What is your most common ball flight issue?",
          type: "single",
          options: [
            "Slice (curves hard left to right)",
            "Hook (curves hard right to left)",
            "Thin shots (flies too low, little control)",
            "Fat shots (club hits ground first)",
            "No consistent pattern — varies a lot",
            "I don't have a consistent miss",
          ],
        },
      ],
    },
    {
      label: "Short Game",
      questions: [
        {
          id: "q1_chipping",
          text: "How would you rate your chipping and pitching?",
          type: "single",
          options: [
            "Weak — I often chunk, skull, or mis-hit chips",
            "Below average — I get it on the green but rarely close",
            "Average — I get up and down occasionally",
            "Good — I consistently chip it close or hole some",
          ],
        },
        {
          id: "q1_putting",
          text: "How would you rate your putting?",
          type: "single",
          options: [
            "I 3-putt frequently and struggle to read greens",
            "I'm inconsistent — sometimes great, sometimes rough",
            "I'm a solid putter, rarely have big putting blowups",
            "Putting is a strength — I make a lot of key putts",
          ],
        },
      ],
    },
    {
      label: "Course & Mental",
      questions: [
        {
          id: "q1_personality",
          text: "Which personality best describes you on the golf course?",
          type: "single",
          options: [
            "Calm & Steady — Rarely gets too emotional. Stays patient and level-headed",
            "Competitive & Intense — Loves competing and pushing limits. Can get frustrated after mistakes",
            "Analytical Thinker — Constantly thinking about mechanics, strategy, and swing thoughts",
            "Emotional & Reactive — Momentum affects confidence heavily. Bad holes can linger mentally",
            "Confident & Aggressive — Prefers attacking shots and taking risks rather than playing it safe",
            "Relaxed & Social — Enjoys the experience and atmosphere more than grinding over every shot",
          ],
        },
        {
          id: "q1_mental",
          text: "How does your mental game affect your scoring?",
          type: "single",
          options: [
            "Significantly — I get rattled or lose focus easily",
            "Moderately — I struggle on bad days or under pressure",
            "Mildly — it affects me occasionally but I recover",
            "Minimally — I stay calm and focused consistently",
          ],
        },
      ],
    },
    {
      label: "Self-Assessment",
      questions: [
        {
          id: "q1_weaknesses",
          text: "What are your biggest weaknesses right now? (Select two)",
          type: "multi",
          max: 2,
          options: ["Tee shots","Irons / Ball striking","Recovery shots","Scrambling / Short game","Putting","Mental game","Course management","I don't know yet"],
        },
        {
          id: "q1_strengths",
          text: "What are your biggest strengths right now? (Select two)",
          type: "multi",
          max: 2,
          options: ["Tee shots","Irons / Ball striking","Recovery shots","Scrambling / Short game","Putting","Mental game","Course management","I don't know yet"],
        },
      ],
    },
  ],
};

const QUIZ_SETUP = {
  title: "Your Setup",
  subtitle: "Help us understand your environment and physical context",
  icon: "🏡",
  sections: [
    {
      label: "Equipment",
      questions: [
        {
          id: "qs_bagcomplete",
          text: "How would you describe your current club setup?",
          type: "single",
          options: [
            "Full bag — driver through lob wedge, all covered",
            "Mostly complete — missing one or two clubs",
            "I have some gaps, especially in wedges or irons",
            "I'm working with a partial or starter set",
            "I'm not sure what I'm missing",
          ],
        },
        {
          id: "qs_wedges",
          text: "Which wedges do you currently carry? (Select all that apply)",
          type: "multi",
          max: 5,
          options: [
            "Pitching wedge (PW, ~44–48°)",
            "Gap / approach wedge (AW/GW, ~50–52°)",
            "Sand wedge (SW, ~54–56°)",
            "Lob wedge (LW, ~58–60°+)",
            "I don't know my wedge lofts",
          ],
        },
        {
          id: "qs_tech",
          text: "What technology or tools do you use on the course or at practice? (Select all that apply)",
          type: "multi",
          max: 6,
          options: [
            "Rangefinder (laser)",
            "GPS watch or device",
            "Phone GPS app",
            "Launch monitor / simulator (TrackMan, Flightscope, etc.)",
            "Shot tracking app (Arccos, Shot Scope, etc.)",
            "None of the above",
          ],
        },
      ],
    },
    {
      label: "Physical Context",
      questions: [
        {
          id: "qs_age",
          text: "What is your age range?",
          type: "single",
          options: ["Under 20","20–29","30–39","40–49","50–59","60–69","70+"],
        },
        {
          id: "qs_limitations",
          text: "Do you have any physical limitations that affect your golf or practice? (Select all that apply)",
          type: "multi",
          max: 7,
          options: [
            "Back pain or injury",
            "Knee or hip issues",
            "Shoulder or arm issues",
            "Limited flexibility or mobility",
            "Low stamina or fatigue over 18 holes",
            "Recent surgery or rehabilitation",
            "No limitations — I'm physically unrestricted",
          ],
        },
        {
          id: "qs_swingvolume",
          text: "How does your body feel after a full practice session with lots of swings?",
          type: "single",
          options: [
            "Fine — I can handle high volume without issues",
            "A little sore but recovers quickly",
            "I need to be careful — too many swings causes pain or fatigue",
            "I have to limit full swings significantly due to physical issues",
          ],
        },
      ],
    },
  ],
};

const QUIZ_2 = {
  title: "Goals & Commitment",
  subtitle: "Tell us what you want to achieve",
  icon: "🎯",
  sections: [
    {
      label: "Your Goals",
      questions: [
        {
          id: "q2_primarygoal",
          text: "What is your primary golf goal right now?",
          type: "single",
          options: [
            "Break a specific score (100, 90, 80, 70s)",
            "Lower my handicap by a certain amount",
            "Get more consistent — fewer blowup holes",
            "Have more fun and enjoy the game more",
            "Compete better in club events or local tournaments",
            "Beat my friends",
            "Just stay active and keep improving generally",
          ],
        },
        {
          id: "q2_timeframe",
          text: "What is your timeframe for achieving this goal?",
          type: "single",
          options: ["1–2 months","3–6 months","6–12 months","1–2 years","No specific timeline — just keep improving"],
        },
      ],
    },
    {
      label: "Practice Availability",
      questions: [
        {
          id: "q2_days",
          text: "How many days per week can you realistically dedicate to golf practice?",
          type: "single",
          options: ["1 day per week","2 days per week","3 days per week","4–5 days per week","6–7 days per week (very committed)"],
        },
        {
          id: "q2_time",
          text: "On a typical practice day, how much time do you have?",
          type: "single",
          options: ["15–30 minutes","30–60 minutes","1–2 hours","2+ hours"],
        },
        {
          id: "q2_access",
          text: "What types of practice do you have access to? (Select all that apply)",
          type: "multi",
          max: 7,
          options: [
            "Driving range / outdoor","Indoor simulator","Putting green","Chipping area",
            "Home putting mat or indoor setup","Playing actual rounds","Access to a teaching pro / lessons",
          ],
        },
      ],
    },
    {
      label: "Learning Style",
      questions: [
        {
          id: "q2_learning",
          text: "How do you prefer to learn and improve? (Select up to 2)",
          type: "multi",
          max: 2,
          options: [
            "Drills and structured practice routines","Video tips and visual learning",
            "Written instruction and explanations","Playing more rounds and learning by doing",
            "Lessons with a real instructor","Tracking stats and data to find patterns",
          ],
        },
        {
          id: "q2_coachingstyle",
          text: "What coaching style works best for you?",
          type: "single",
          options: [
            "Direct and no-nonsense — tell me exactly what to fix",
            "Encouraging and motivational — keep me positive",
            "Analytical — I want to understand the 'why'",
            "Flexible — adjust based on how I'm progressing",
          ],
        },
      ],
    },
    {
      label: "Mental Game & Attitude",
      questions: [
        {
          id: "q2_mentalimportance",
          text: "How important is the mental/psychological side of golf to you right now?",
          type: "single",
          options: [
            "Very important — I know it's holding me back",
            "Somewhat important — I'd like to include it",
            "Not a priority right now — I want to focus on mechanics",
            "Not sure — I'd like the app to help me decide",
          ],
        },
        {
          id: "q2_attitude",
          text: "How would you describe your attitude toward practice?",
          type: "single",
          options: [
            "I love practicing — I find it enjoyable on its own",
            "I'll practice if I know it's going to help",
            "I'm more motivated by playing than practicing",
            "I struggle to stay consistent with practice",
          ],
        },
      ],
    },
  ],
};

const ALL_QUESTIONS_Q1 = QUIZ_1.sections.flatMap((s) => s.questions);
const ALL_QUESTIONS_QS = QUIZ_SETUP.sections.flatMap((s) => s.questions);
const ALL_QUESTIONS_Q2 = QUIZ_2.sections.flatMap((s) => s.questions);

// ============================================================
//  AI PLAN GENERATION
// ============================================================

function buildPrompt(answers) {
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
    {
      "rank": 1,
      "area": "Short name of the area (e.g. Short Game — Chipping)",
      "why": "2 sentences explaining why this is the top priority based on their profile",
      "impact": "Expected scoring impact if improved",
      "timeline": "Realistic timeline to see improvement"
    },
    { "rank": 2, "area": "...", "why": "...", "impact": "...", "timeline": "..." },
    { "rank": 3, "area": "...", "why": "...", "impact": "...", "timeline": "..." }
  ],
  "schedule": {
    "overview": "1–2 sentences describing the weekly practice philosophy given their time and access",
    "days": [
      { "day": "Day name or range", "focus": "Session focus", "duration": "X min", "type": "Drill-based / Range / On-course / Putting green / Mental" }
    ],
    "minimal_week": "What to do if they only have time for one session this week"
  },
  "drills": [
    {
      "name": "Drill name",
      "area": "Area it targets",
      "trains": "What it develops",
      "setup": "What you need",
      "how": "Step-by-step instructions in 2–4 sentences",
      "reps": "Recommended reps or time",
      "success": "How to know it's working"
    }
  ],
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

Make the drills array contain 4–5 drills matched to their top priorities and available equipment. Be specific and practical throughout. Do not use filler or generic advice — every sentence should feel written for this exact golfer.

Also add a "roadmap" key to the JSON with the following structure. This is a full improvement plan for the golfer's entire stated timeframe (e.g. 3–6 months). Use the MIDPOINT of their timeframe range to determine the number of months (e.g. "3–6 months" = 4 months, "6–12 months" = 9 months, "1–2 months" = 2 months, "1–2 years" = 18 months). Structure it as monthly themes broken into weekly blueprints (Option B style — flexible, not rigid day-by-day).

Important note to include: this plan is a guide, not a contract. Players should feel free to repeat weeks, swap sessions, or slow down if needed.

"roadmap": {
  "timeframe": "The player's stated timeframe (e.g. '3–6 months')",
  "total_months": 4,
  "philosophy": "2–3 sentences on the overall arc of the plan — how it progresses from foundation to application to refinement",
  "disclaimer": "A warm, encouraging 1–2 sentence note that this plan is a guide not a contract — life happens, adapt freely",
  "months": [
    {
      "month": 1,
      "theme": "Short name for this month's theme (e.g. 'Short Game Foundation')",
      "goal": "What the player should be able to do or feel by end of this month",
      "focus_areas": ["area 1", "area 2"],
      "practice_sessions_per_week": 2,
      "rounds_per_month": 2,
      "weeks": [
        {
          "week": 1,
          "focus": "Single focus for this week (e.g. 'Chipping contact — ball first every time')",
          "session_structure": "The repeatable blueprint for every practice session this week. Describe warm-up, main block, and finish in 3–4 sentences. Include drill names and approximate time splits.",
          "progression_note": "What's new or different vs. the previous week (for Week 1, explain what this week establishes as the baseline)",
          "on_course_focus": "One specific thing to focus on during any round this week",
          "track": ["metric 1 to track", "metric 2 to track"]
        }
      ]
    }
  ]
}

Generate all months and all 4 weeks per month for the full timeframe. Each week must have all fields populated. Make the progression feel natural — early months build fundamentals, middle months apply under pressure, later months refine and peak.`;

}

async function generatePlan(answers) {
  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-api-key": ANTHROPIC_API_KEY,
      "anthropic-version": "2023-06-01",
      "anthropic-dangerous-direct-browser-access": "true",
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-20250514",
      max_tokens: 16000,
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

// ============================================================
//  SHARED UI COMPONENTS
// ============================================================

function getSectionForQuestion(quiz, qIndex) {
  let count = 0;
  for (const section of quiz.sections) {
    count += section.questions.length;
    if (qIndex < count) return section.label;
  }
  return "";
}

function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div style={{ width: "100%", marginBottom: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
        <span style={{ fontSize: "0.75rem", letterSpacing: "0.12em", color: "var(--gold)", textTransform: "uppercase", fontFamily: "var(--font-body)" }}>
          Question {current} of {total}
        </span>
        <span style={{ fontSize: "0.75rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{pct}% complete</span>
      </div>
      <div style={{ height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, var(--gold-dim), var(--gold))", borderRadius: "2px", transition: "width 0.5s cubic-bezier(0.4,0,0.2,1)" }} />
      </div>
    </div>
  );
}

function SingleSelect({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
      {options.map((opt) => {
        const selected = value === opt;
        return (
          <button key={opt} onClick={() => onChange(opt)} style={{ textAlign: "left", padding: "0.875rem 1.25rem", background: selected ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", border: selected ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: selected ? "var(--gold)" : "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.4", cursor: "pointer", transition: "all 0.18s ease", display: "flex", alignItems: "center", gap: "0.75rem" }}
            onMouseEnter={(e) => { if (!selected) { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)"; } }}
            onMouseLeave={(e) => { if (!selected) { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; } }}>
            <span style={{ width: "18px", height: "18px", minWidth: "18px", borderRadius: "50%", border: selected ? "2px solid var(--gold)" : "2px solid rgba(255,255,255,0.2)", background: selected ? "var(--gold)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s ease" }}>
              {selected && <span style={{ width: "7px", height: "7px", background: "var(--green-deep)", borderRadius: "50%" }} />}
            </span>
            {opt}
          </button>
        );
      })}
    </div>
  );
}

function MultiSelect({ options, value = [], onChange, max }) {
  const toggle = (opt) => {
    if (value.includes(opt)) onChange(value.filter((v) => v !== opt));
    else if (value.length < max) onChange([...value, opt]);
  };
  return (
    <div>
      <p style={{ fontSize: "0.75rem", color: "var(--gold)", marginBottom: "0.75rem", fontFamily: "var(--font-body)", letterSpacing: "0.05em" }}>
        Select up to {max} · {value.length}/{max} chosen
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
        {options.map((opt) => {
          const selected = value.includes(opt);
          const disabled = !selected && value.length >= max;
          return (
            <button key={opt} onClick={() => toggle(opt)} disabled={disabled} style={{ textAlign: "left", padding: "0.875rem 1.25rem", background: selected ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", border: selected ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: selected ? "var(--gold)" : disabled ? "rgba(255,255,255,0.25)" : "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.18s ease", display: "flex", alignItems: "center", gap: "0.75rem", opacity: disabled ? 0.5 : 1 }}>
              <span style={{ width: "18px", height: "18px", minWidth: "18px", borderRadius: "4px", border: selected ? "2px solid var(--gold)" : "2px solid rgba(255,255,255,0.2)", background: selected ? "var(--gold)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s ease", fontSize: "11px", color: "var(--green-deep)", fontWeight: "bold" }}>
                {selected && "✓"}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ScaleSelect({ value, onChange, min, max }) {
  const nums = Array.from({ length: max - min + 1 }, (_, i) => i + min);
  return (
    <div>
      <div style={{ display: "flex", gap: "0.5rem", justifyContent: "space-between" }}>
        {nums.map((n) => {
          const selected = value === n;
          return (
            <button key={n} onClick={() => onChange(n)} style={{ flex: 1, aspectRatio: "1", minWidth: 0, background: selected ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.04)", border: selected ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: selected ? "var(--green-deep)" : "var(--cream)", fontFamily: "var(--font-body)", fontSize: "clamp(0.8rem, 2vw, 1rem)", fontWeight: selected ? "700" : "400", cursor: "pointer", transition: "all 0.18s ease", padding: "0.6rem 0" }}>
              {n}
            </button>
          );
        })}
      </div>
      <div style={{ display: "flex", justifyContent: "space-between", marginTop: "0.6rem" }}>
        <span style={{ fontSize: "0.68rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>Low confidence</span>
        <span style={{ fontSize: "0.68rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>Moderate</span>
        <span style={{ fontSize: "0.68rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>High confidence</span>
      </div>
    </div>
  );
}

// ============================================================
//  QUIZ SCREENS
// ============================================================

function IntroScreen({ quiz, onStart, quizNum, quizTotal = 3 }) {
  return (
    <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards" }}>
      <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>{quiz.icon}</div>
      <div style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: "0.75rem", fontFamily: "var(--font-body)" }}>
        Section {quizNum} of {quizTotal}
      </div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.6rem, 4vw, 2.2rem)", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem", letterSpacing: "-0.02em" }}>
        {quiz.title}
      </h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "1rem", lineHeight: "1.6", maxWidth: "360px", margin: "0 auto 2.5rem" }}>
        {quiz.subtitle}
      </p>
      <button onClick={onStart} style={{ padding: "0.875rem 2.5rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.06em" }}>
        Begin →
      </button>
    </div>
  );
}

function QuizScreen({ quiz, questions, answers, onAnswer, onNext, onBack, qIndex, canGoBack }) {
  const q = questions[qIndex];
  const section = getSectionForQuestion(quiz, qIndex);
  const answer = answers[q.id];
  const canAdvance = q.type === "text" ? true : q.type === "scale" ? (answer !== undefined && answer !== null) : q.type === "single" ? !!answer : Array.isArray(answer) && answer.length > 0;

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <div style={{ display: "inline-block", fontSize: "0.7rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", background: "rgba(196,160,80,0.1)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "4px", padding: "0.25rem 0.75rem", marginBottom: "1.5rem", fontFamily: "var(--font-body)" }}>
        {section}
      </div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.2rem, 3vw, 1.6rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.35", marginBottom: "1.75rem", letterSpacing: "-0.01em" }}>
        {q.text}
      </h2>
      {q.type === "single" && <SingleSelect options={q.options} value={answer} onChange={(v) => onAnswer(q.id, v)} />}
      {q.type === "multi" && <MultiSelect options={q.options} value={answer || []} onChange={(v) => onAnswer(q.id, v)} max={q.max} />}
      {q.type === "scale" && <ScaleSelect value={answer} onChange={(v) => onAnswer(q.id, v)} min={q.min} max={q.max} />}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "2rem" }}>
        {canGoBack && (
          <button onClick={onBack} style={{ padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>
            ← Back
          </button>
        )}
        <button onClick={onNext} disabled={!canAdvance} style={{ flex: 1, padding: "0.875rem 2rem", background: canAdvance ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: canAdvance ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", cursor: canAdvance ? "pointer" : "not-allowed", letterSpacing: "0.05em", transition: "all 0.2s ease" }}>
          {qIndex === questions.length - 1 ? "Complete Section →" : "Next →"}
        </button>
      </div>
    </div>
  );
}

function ReviewScreen({ answers, onSubmit, onBack }) {
  const allQ = [...ALL_QUESTIONS_Q1, ...ALL_QUESTIONS_QS, ...ALL_QUESTIONS_Q2];
  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.4rem, 3vw, 1.8rem)", fontWeight: "400", color: "var(--cream)", marginBottom: "0.5rem" }}>
        Review Your Answers
      </h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", marginBottom: "2rem" }}>
        Confirm everything looks right before we generate your plan.
      </p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: "380px", overflowY: "auto", paddingRight: "0.5rem" }}>
        {allQ.map((q) => {
          const ans = answers[q.id];
          const display = Array.isArray(ans) ? ans.join(", ") : typeof ans === "number" ? `${ans}/10` : ans || <em style={{ color: "var(--cream-dim)" }}>Skipped</em>;
          return (
            <div key={q.id} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
              <div style={{ fontSize: "0.75rem", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.25rem" }}>{q.text}</div>
              <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.4" }}>{display}</div>
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "1.5rem" }}>
        <button onClick={onBack} style={{ padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
        <button onClick={onSubmit} style={{ flex: 1, padding: "0.875rem 2rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.05em" }}>
          Build My Golf Plan →
        </button>
      </div>
    </div>
  );
}

// ============================================================
//  LOADING SCREEN
// ============================================================

function LoadingScreen() {
  const steps = ["Analyzing your player profile…", "Identifying your top priorities…", "Building your practice schedule…", "Selecting your drills…", "Crafting your mental game plan…", "Finalizing your golf plan…"];
  const [step, setStep] = useState(0);

  useState(() => {
    const interval = setInterval(() => setStep((s) => (s + 1 < steps.length ? s + 1 : s)), 2800);
    return () => clearInterval(interval);
  });

  return (
    <div style={{ textAlign: "center", padding: "2rem 0", animation: "fadeSlideIn 0.4s ease forwards" }}>
      <div style={{ position: "relative", width: "80px", height: "80px", margin: "0 auto 2rem" }}>
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(196,160,80,0.15)" }} />
        <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "var(--gold)", animation: "spin 1.2s linear infinite" }} />
        <div style={{ position: "absolute", inset: "12px", borderRadius: "50%", border: "1px solid rgba(196,160,80,0.2)", borderTopColor: "rgba(196,160,80,0.5)", animation: "spin 2s linear infinite reverse" }} />
        <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", fontSize: "1.8rem" }}>⛳</div>
      </div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem", letterSpacing: "-0.02em" }}>
        Building your plan…
      </h2>
      <p style={{ color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", minHeight: "1.5rem", transition: "opacity 0.3s ease", letterSpacing: "0.02em" }}>
        {steps[step]}
      </p>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", marginTop: "1.5rem" }}>
        Your personalized coaching plan is being written — this takes about 15–20 seconds.
      </p>
    </div>
  );
}

// ============================================================
//  PLAN RESULTS VIEW
// ============================================================

function PlanSection({ title, icon, children, defaultOpen = false }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", overflow: "hidden", marginBottom: "0.75rem" }}>
      <button onClick={() => setOpen(!open)} style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1rem 1.25rem", background: open ? "rgba(196,160,80,0.08)" : "rgba(255,255,255,0.02)", border: "none", cursor: "pointer", textAlign: "left", transition: "background 0.2s ease" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
          <span style={{ fontSize: "1.1rem" }}>{icon}</span>
          <span style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", color: open ? "var(--gold)" : "var(--cream)", letterSpacing: "0.02em" }}>{title}</span>
        </div>
        <span style={{ color: "var(--gold)", fontSize: "1rem", transform: open ? "rotate(180deg)" : "none", transition: "transform 0.25s ease" }}>▾</span>
      </button>
      {open && (
        <div style={{ padding: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.06)", animation: "fadeSlideIn 0.25s ease forwards" }}>
          {children}
        </div>
      )}
    </div>
  );
}

function Tag({ children, color = "gold" }) {
  const colors = { gold: { bg: "rgba(196,160,80,0.12)", border: "rgba(196,160,80,0.3)", text: "var(--gold)" }, green: { bg: "rgba(80,196,120,0.1)", border: "rgba(80,196,120,0.25)", text: "#6fcf97" }, red: { bg: "rgba(196,100,80,0.1)", border: "rgba(196,100,80,0.25)", text: "#eb8f7a" } };
  const c = colors[color] || colors.gold;
  return (
    <span style={{ display: "inline-block", fontSize: "0.72rem", fontFamily: "var(--font-body)", background: c.bg, border: `1px solid ${c.border}`, color: c.text, borderRadius: "4px", padding: "0.2rem 0.6rem", letterSpacing: "0.04em" }}>
      {children}
    </span>
  );
}

function PlanText({ children }) {
  return <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--cream)", lineHeight: "1.7", marginBottom: "0.75rem" }}>{children}</p>;
}

function RoadmapSection({ roadmap }) {
  const [openMonth, setOpenMonth] = useState(0);
  const [openWeek, setOpenWeek] = useState(null);

  return (
    <PlanSection title="Your Full Improvement Roadmap" icon="🗺️">
      {/* Header */}
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.08), rgba(196,160,80,0.03))", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "10px", padding: "1rem 1.25rem", marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "1rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          <Tag>📅 {roadmap.timeframe}</Tag>
          <Tag>📆 {roadmap.total_months} months</Tag>
        </div>
        <PlanText>{roadmap.philosophy}</PlanText>
        <div style={{ background: "rgba(255,255,255,0.03)", borderLeft: "2px solid var(--gold)", paddingLeft: "0.875rem", marginTop: "0.5rem" }}>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.85rem", color: "var(--cream-dim)", lineHeight: "1.6", fontStyle: "italic" }}>
            {roadmap.disclaimer}
          </p>
        </div>
      </div>

      {/* Month tabs */}
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        {roadmap.months.map((m, i) => (
          <button key={i} onClick={() => { setOpenMonth(i); setOpenWeek(null); }}
            style={{ padding: "0.4rem 0.875rem", borderRadius: "6px", border: openMonth === i ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)", background: openMonth === i ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", color: openMonth === i ? "var(--gold)" : "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", fontWeight: openMonth === i ? "600" : "400", cursor: "pointer", transition: "all 0.18s ease" }}>
            Month {m.month}
          </button>
        ))}
      </div>

      {/* Active month */}
      {roadmap.months[openMonth] && (() => {
        const m = roadmap.months[openMonth];
        return (
          <div style={{ animation: "fadeSlideIn 0.25s ease forwards" }}>
            {/* Month header */}
            <div style={{ marginBottom: "1rem" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", color: "var(--cream)", marginBottom: "0.3rem", fontStyle: "italic" }}>
                {m.theme}
              </div>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--cream-dim)", lineHeight: "1.6", marginBottom: "0.6rem" }}>
                {m.goal}
              </p>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {m.focus_areas.map((a, i) => <Tag key={i}>{a}</Tag>)}
                <Tag>🏋️ {m.practice_sessions_per_week}x / week</Tag>
                <Tag>⛳ {m.rounds_per_month} rounds / month</Tag>
              </div>
            </div>

            {/* Weeks */}
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              {m.weeks.map((w, wi) => {
                const weekKey = `${openMonth}-${wi}`;
                const isOpen = openWeek === weekKey;
                return (
                  <div key={wi} style={{ border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", overflow: "hidden" }}>
                    <button onClick={() => setOpenWeek(isOpen ? null : weekKey)}
                      style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", background: isOpen ? "rgba(196,160,80,0.07)" : "rgba(255,255,255,0.02)", border: "none", cursor: "pointer", textAlign: "left" }}>
                      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                        <span style={{ fontFamily: "var(--font-body)", fontSize: "0.72rem", fontWeight: "700", color: "var(--gold)", letterSpacing: "0.1em", textTransform: "uppercase" }}>Week {w.week}</span>
                        <span style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: isOpen ? "var(--cream)" : "var(--cream-dim)" }}>{w.focus}</span>
                      </div>
                      <span style={{ color: "var(--gold)", fontSize: "0.9rem", transform: isOpen ? "rotate(180deg)" : "none", transition: "transform 0.2s ease", flexShrink: 0 }}>▾</span>
                    </button>

                    {isOpen && (
                      <div style={{ padding: "1rem 1.25rem", borderTop: "1px solid rgba(255,255,255,0.06)", display: "flex", flexDirection: "column", gap: "0.875rem", animation: "fadeSlideIn 0.2s ease forwards" }}>

                        {/* Session blueprint */}
                        <div>
                          <div style={{ fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.4rem" }}>Session Blueprint</div>
                          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
                            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--cream)", lineHeight: "1.7" }}>{w.session_structure}</p>
                          </div>
                        </div>

                        {/* Progression */}
                        <div style={{ display: "flex", gap: "0.6rem", alignItems: "flex-start" }}>
                          <span style={{ color: "var(--gold)", fontSize: "0.9rem", marginTop: "1px", flexShrink: 0 }}>↗</span>
                          <div>
                            <div style={{ fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>Progression</div>
                            <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--cream-dim)", lineHeight: "1.6" }}>{w.progression_note}</p>
                          </div>
                        </div>

                        {/* On-course focus */}
                        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.75rem 1rem" }}>
                          <div style={{ fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.3rem" }}>On-Course Focus</div>
                          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--cream)", lineHeight: "1.5" }}>{w.on_course_focus}</p>
                        </div>

                        {/* Track */}
                        <div>
                          <div style={{ fontSize: "0.68rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.4rem" }}>Track This Week</div>
                          <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                            {w.track.map((t, ti) => <Tag key={ti}>📊 {t}</Tag>)}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })()}
    </PlanSection>
  );
}

function PlanResults({ plan, onRetake }) {
  const { snapshot, priorities, schedule, drills, round_goals, mental_game, tracking, checkin, roadmap } = plan;

  return (
    <div style={{ animation: "fadeSlideIn 0.5s ease forwards" }}>
      {/* Snapshot hero */}
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.1), rgba(196,160,80,0.04))", border: "1px solid rgba(196,160,80,0.2)", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem" }}>Your Player Snapshot</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.1rem, 3vw, 1.4rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.3", marginBottom: "1rem", fontStyle: "italic" }}>
          "{snapshot.headline}"
        </h2>
        <PlanText>{snapshot.summary}</PlanText>
        <div style={{ display: "flex", gap: "1.5rem", marginTop: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Strengths</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {snapshot.strengths.map((s, i) => <Tag key={i} color="green">{s}</Tag>)}
            </div>
          </div>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Focus Areas</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {snapshot.focus_areas.map((s, i) => <Tag key={i} color="red">{s}</Tag>)}
            </div>
          </div>
        </div>
      </div>

      {/* Expandable sections */}
      <PlanSection title="Top Improvement Priorities" icon="🎯" defaultOpen={true}>
        {priorities.map((p) => (
          <div key={p.rank} style={{ marginBottom: "1.25rem", paddingBottom: "1.25rem", borderBottom: p.rank < priorities.length ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold)", fontWeight: "500" }}>#{p.rank}</span>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "600", color: "var(--cream)" }}>{p.area}</span>
            </div>
            <PlanText>{p.why}</PlanText>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <Tag>📈 {p.impact}</Tag>
              <Tag>⏱ {p.timeline}</Tag>
            </div>
          </div>
        ))}
      </PlanSection>

      <PlanSection title="Weekly Practice Schedule" icon="📅">
        <PlanText>{schedule.overview}</PlanText>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
          {schedule.days.map((d, i) => (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: "0.75rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.75rem 1rem" }}>
              <div style={{ minWidth: "90px", fontSize: "0.8rem", fontWeight: "600", color: "var(--gold)", fontFamily: "var(--font-body)" }}>{d.day}</div>
              <div style={{ flex: 1, fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{d.focus}</div>
              <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
                <Tag>{d.duration}</Tag>
              </div>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Busy week fallback</div>
          <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{schedule.minimal_week}</div>
        </div>
      </PlanSection>

      <PlanSection title="Your Drills" icon="🏋️">
        {drills.map((d, i) => (
          <div key={i} style={{ marginBottom: "1.5rem", paddingBottom: "1.5rem", borderBottom: i < drills.length - 1 ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
            <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", marginBottom: "0.5rem", gap: "0.5rem" }}>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "600", color: "var(--cream)" }}>{d.name}</span>
              <Tag>{d.area}</Tag>
            </div>
            <div style={{ fontSize: "0.75rem", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem" }}>Trains: {d.trains}</div>
            <PlanText>{d.how}</PlanText>
            <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
              <Tag>📦 {d.setup}</Tag>
              <Tag>🔁 {d.reps}</Tag>
            </div>
            <div style={{ marginTop: "0.6rem", fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic" }}>✓ Success: {d.success}</div>
          </div>
        ))}
      </PlanSection>

      <PlanSection title="Round Goals" icon="⛳">
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Process Goals</div>
          {round_goals.process_goals.map((g, i) => (
            <div key={i} style={{ display: "flex", gap: "0.6rem", marginBottom: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ color: "var(--gold)", marginTop: "2px" }}>✦</span>
              <span style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>{g}</span>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "0.75rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Scoring Goal</div>
          <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{round_goals.scoring_goal}</div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Your One Thing This Month</div>
          <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{round_goals.one_thing}</div>
        </div>
      </PlanSection>

      <PlanSection title="Mental Game" icon="🧠">
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold)", marginBottom: "0.4rem", fontStyle: "italic" }}>{mental_game.theme}</div>
          <PlanText>{mental_game.why}</PlanText>
        </div>
        {mental_game.techniques.map((t, i) => (
          <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "0.6rem" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.35rem" }}>{t.name}</div>
            <div style={{ fontSize: "0.875rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{t.description}</div>
          </div>
        ))}
        <div style={{ marginTop: "0.75rem", background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Pre-Shot Routine</div>
          <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{mental_game.pre_shot_routine}</div>
        </div>
      </PlanSection>

      <PlanSection title="Tracking Metrics" icon="📊">
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
          {tracking.metrics.map((m, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.75rem 1rem", display: "flex", gap: "1rem", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>{m.metric}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{m.how}</div>
              </div>
              <Tag>{m.frequency}</Tag>
            </div>
          ))}
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic", lineHeight: "1.6" }}>💡 {tracking.habit}</div>
      </PlanSection>

      {roadmap && <RoadmapSection roadmap={roadmap} />}

      <PlanSection title="Your Next Check-In" icon="📅">
        <div style={{ marginBottom: "1rem" }}>
          <Tag>🗓 {checkin.date}</Tag>
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Bring to your check-in</div>
          {checkin.bring.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: "0.6rem", marginBottom: "0.4rem", alignItems: "flex-start" }}>
              <span style={{ color: "var(--gold)" }}>✦</span>
              <span style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>{b}</span>
            </div>
          ))}
        </div>
        <PlanText>{checkin.preview}</PlanText>
      </PlanSection>

      <div style={{ marginTop: "1.5rem", textAlign: "center" }}>
        <button onClick={onRetake} style={{ padding: "0.75rem 2rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer", letterSpacing: "0.05em" }}>
          ↩ Start Over
        </button>
      </div>
    </div>
  );
}

// ============================================================
//  MAIN APP
// ============================================================

export default function GolfQuiz() {
  const [stage, setStage] = useState("landing");
  const [answers, setAnswers] = useState({});
  const [qIndex, setQIndex] = useState(0);
  const [plan, setPlan] = useState(null);
  const [error, setError] = useState(null);

  const handleAnswer = (id, val) => setAnswers((prev) => ({ ...prev, [id]: val }));

  const currentQuestions =
    stage === "quiz1" ? ALL_QUESTIONS_Q1 :
    stage === "setup" ? ALL_QUESTIONS_QS :
    stage === "quiz2" ? ALL_QUESTIONS_Q2 : [];

  const totalQuestions = ALL_QUESTIONS_Q1.length + ALL_QUESTIONS_QS.length + ALL_QUESTIONS_Q2.length;
  const q1Done = ALL_QUESTIONS_Q1.length;
  const qsDone = q1Done + ALL_QUESTIONS_QS.length;

  const globalProgress =
    stage === "quiz1" ? qIndex + 1 :
    stage === "setup" ? q1Done + qIndex + 1 :
    stage === "quiz2" ? qsDone + qIndex + 1 :
    stage === "review" ? totalQuestions : 0;

  const handleNext = () => {
    if (qIndex < currentQuestions.length - 1) {
      setQIndex(qIndex + 1);
    } else if (stage === "quiz1") {
      setStage("introSetup"); setQIndex(0);
    } else if (stage === "setup") {
      setStage("intro2"); setQIndex(0);
    } else if (stage === "quiz2") {
      setStage("review");
    }
  };

  const handleBack = () => {
    if (qIndex > 0) {
      setQIndex(qIndex - 1);
    } else if (stage === "setup") {
      setStage("quiz1"); setQIndex(ALL_QUESTIONS_Q1.length - 1);
    } else if (stage === "quiz2") {
      setStage("setup"); setQIndex(ALL_QUESTIONS_QS.length - 1);
    } else if (stage === "review") {
      setStage("quiz2"); setQIndex(ALL_QUESTIONS_Q2.length - 1);
    }
  };

  const handleGenerate = async () => {
    setStage("loading");
    setError(null);
    try {
      const result = await generatePlan(answers);
      setPlan(result);
      setStage("plan");
    } catch (e) {
      setError(e.message || "Something went wrong generating your plan.");
      setStage("review");
    }
  };

  const handleRetake = () => {
    setStage("landing");
    setAnswers({});
    setQIndex(0);
    setPlan(null);
    setError(null);
  };

  const showProgress = ["quiz1", "setup", "quiz2", "review"].includes(stage);
  const widePlan = stage === "plan";

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        :root {
          --green-deep: #0f1f13; --green-mid: #172a1c; --green-light: #1e3825;
          --gold: #c4a050; --gold-dim: #a8873e;
          --cream: #f0e8d8; --cream-dim: rgba(240,232,216,0.55);
          --font-display: 'Playfair Display', Georgia, serif;
          --font-body: 'DM Sans', sans-serif;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: var(--green-deep); min-height: 100vh; font-family: var(--font-body); }
        @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
        @keyframes spin { to { transform: rotate(360deg); } }
        ::-webkit-scrollbar { width: 4px; }
        ::-webkit-scrollbar-track { background: transparent; }
        ::-webkit-scrollbar-thumb { background: rgba(196,160,80,0.3); border-radius: 2px; }
      `}</style>

      <div style={{ minHeight: "100vh", background: "radial-gradient(ellipse at 20% 0%, #1a3320 0%, var(--green-deep) 60%)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start", padding: "0 1rem 3rem" }}>

        {/* Header */}
        <div style={{ width: "100%", maxWidth: widePlan ? "760px" : "640px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.5rem 0 1rem", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: "2.5rem" }}>
          <span style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--cream)", letterSpacing: "-0.01em" }}>
            Golf<span style={{ color: "var(--gold)" }}>IQ</span>
          </span>
          <span style={{ fontSize: "0.7rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>
            {stage === "plan" ? "Your Improvement Plan" : "Improvement Planner"}
          </span>
        </div>

        {/* Card */}
        <div style={{ width: "100%", maxWidth: widePlan ? "760px" : "580px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "16px", padding: "clamp(1.5rem, 5vw, 2.5rem)", backdropFilter: "blur(8px)", boxShadow: "0 24px 80px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.06)", transition: "max-width 0.4s ease" }}>

          {showProgress && <ProgressBar current={globalProgress} total={totalQuestions} />}

          {/* LANDING */}
          {stage === "landing" && (
            <div style={{ textAlign: "center", animation: "fadeSlideIn 0.5s ease forwards" }}>
              <div style={{ display: "inline-block", fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "4px", padding: "0.3rem 0.9rem", marginBottom: "1.75rem", fontFamily: "var(--font-body)" }}>AI-Powered Golf Coaching</div>
              <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2rem, 5vw, 2.8rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.2", marginBottom: "1rem", letterSpacing: "-0.02em" }}>
                Your personal<br /><em style={{ color: "var(--gold)", fontStyle: "italic" }}>caddie awaits.</em>
              </h1>
              <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.95rem", lineHeight: "1.7", maxWidth: "400px", margin: "0 auto 2.5rem" }}>
                Answer three short quizzes and we'll build a personalized golf improvement plan — priorities, drills, schedule, and mental game focus — tailored entirely to your game and your life.
              </p>
              <div style={{ display: "flex", gap: "1.5rem", justifyContent: "center", marginBottom: "2.5rem" }}>
                {[["~10 min", "To complete"], ["3 sections", "Profile + Setup + Goals"], ["8 sections", "In your plan"]].map(([val, label]) => (
                  <div key={label} style={{ textAlign: "center" }}>
                    <div style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--gold)", marginBottom: "0.2rem" }}>{val}</div>
                    <div style={{ fontSize: "0.7rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", letterSpacing: "0.05em", textTransform: "uppercase" }}>{label}</div>
                  </div>
                ))}
              </div>
              <button onClick={() => setStage("intro1")} style={{ padding: "1rem 3rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "1rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.06em", boxShadow: "0 8px 32px rgba(196,160,80,0.25)" }}>
                Start My Assessment →
              </button>
            </div>
          )}

          {stage === "intro1" && <IntroScreen quiz={QUIZ_1} quizNum={1} quizTotal={3} onStart={() => { setStage("quiz1"); setQIndex(0); }} />}
          {stage === "quiz1" && <QuizScreen quiz={QUIZ_1} questions={ALL_QUESTIONS_Q1} answers={answers} onAnswer={handleAnswer} onNext={handleNext} onBack={handleBack} qIndex={qIndex} canGoBack={qIndex > 0} />}
          {stage === "introSetup" && <IntroScreen quiz={QUIZ_SETUP} quizNum={2} quizTotal={3} onStart={() => { setStage("setup"); setQIndex(0); }} />}
          {stage === "setup" && <QuizScreen quiz={QUIZ_SETUP} questions={ALL_QUESTIONS_QS} answers={answers} onAnswer={handleAnswer} onNext={handleNext} onBack={handleBack} qIndex={qIndex} canGoBack={true} />}
          {stage === "intro2" && <IntroScreen quiz={QUIZ_2} quizNum={3} quizTotal={3} onStart={() => { setStage("quiz2"); setQIndex(0); }} />}
          {stage === "quiz2" && <QuizScreen quiz={QUIZ_2} questions={ALL_QUESTIONS_Q2} answers={answers} onAnswer={handleAnswer} onNext={handleNext} onBack={handleBack} qIndex={qIndex} canGoBack={true} />}

          {stage === "review" && (
            <>
              {error && (
                <div style={{ background: "rgba(196,80,80,0.1)", border: "1px solid rgba(196,80,80,0.3)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "1rem", fontSize: "0.875rem", color: "#eb8f7a", fontFamily: "var(--font-body)" }}>
                  ⚠️ {error} — Check your API key and try again.
                </div>
              )}
              <ReviewScreen answers={answers} onSubmit={handleGenerate} onBack={handleBack} />
            </>
          )}

          {stage === "loading" && <LoadingScreen />}
          {stage === "plan" && plan && <PlanResults plan={plan} onRetake={handleRetake} />}
        </div>

        <div style={{ marginTop: "2rem", fontSize: "0.7rem", color: "rgba(240,232,216,0.25)", fontFamily: "var(--font-body)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
          {stage === "plan" ? "Phase 3 · AI Plan Generated" : "Phase 3 MVP · GolfIQ"}
        </div>
      </div>
    </>
  );
}