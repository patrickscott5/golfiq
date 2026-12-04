"use client";
import AuthGate from "@/components/AuthGate";
import { useAuth } from "@/context/AuthContext";
import { useState, useEffect, useRef } from "react";
import React from "react";
import { updateUserAttributes } from "aws-amplify/auth";

const ANTHROPIC_API_KEY = process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY;

// ============================================================
//  QUIZ DATA (unchanged)
// ============================================================

const QUIZ_1 = {
  title: "Player Profile",
  subtitle: "Tell us about your current game",
  icon: "🏌️",
  sections: [
    {
      label: "Basic Info",
      questions: [
        { id: "q1_handicap", text: "What is your current handicap or approximate scoring average?", type: "single", options: ["Scratch+ (shoots par or better)","0–5 (shoots in the low-to-mid 70s)","6–10 (shoots in the high 70s to low 80s)","11–15 (shoots in the mid-to-high 80s)","16–20 (shoots in the high 80s to low 90s)","21–30 (shoots in the mid 90s to low 100s)","30+ (shoots 100 or higher)","I'm brand new and don't know my handicap"] },
        { id: "q1_experience", text: "How long have you been playing golf?", type: "single", options: ["Less than 1 year","1–3 years","4–7 years","8+ years"] },
        { id: "q1_play_frequency", text: "How often do you currently play?", type: "single", options: ["Rarely (a few times a year)","Once per month","A couple times a month (1–3 rounds per month)","I try to play every week (3–5 rounds per month)","Several times a week (3+ times)"] },
        { id: "q1_practice_frequency", text: "How often do you currently practice?", type: "single", options: ["Rarely (a few times a year)","Monthly (1–3 sessions per month)","Weekly (1–2 times per week)","Several times a week (3+ times)"] },
      ],
    },
    {
      label: "Ball Striking",
      questions: [
        { id: "q1_driving", text: "How would you describe your driving accuracy?", type: "single", options: ["I rarely hit the fairway","I hit fairways sometimes but struggle with big misses","I'm fairly consistent off the tee","I'm very accurate with the driver"] },
        { id: "q1_irons", text: "How would you describe your iron and approach play?", type: "single", options: ["I struggle to make solid contact consistently","I make decent contact but distance control is off","I hit greens sometimes but miss more than I'd like","I hit greens in regulation fairly regularly"] },
        { id: "q1_ballflight", text: "What is your most common ball flight issue?", type: "single", options: ["Slice (curves hard left to right)","Hook (curves hard right to left)","Thin shots (flies too low, little control)","Fat shots (club hits ground first)","No consistent pattern — varies a lot","I don't have a consistent miss"] },
      ],
    },
    {
      label: "Short Game",
      questions: [
        { id: "q1_chipping", text: "How would you rate your chipping and pitching?", type: "single", options: ["Weak — I often chunk, skull, or mis-hit chips","Below average — I get it on the green but rarely close","Average — I get up and down occasionally","Good — I consistently chip it close or hole some"] },
        { id: "q1_putting", text: "How would you rate your putting?", type: "single", options: ["I 3-putt frequently and struggle to read greens","I'm inconsistent — sometimes great, sometimes rough","I'm a solid putter, rarely have big putting blowups","Putting is a strength — I make a lot of key putts"] },
      ],
    },
    {
      label: "Course & Mental",
      questions: [
        { id: "q1_personality", text: "Which personality best describes you on the golf course?", type: "single", options: ["Calm & Steady — Rarely gets too emotional. Stays patient and level-headed","Competitive & Intense — Loves competing and pushing limits. Can get frustrated after mistakes","Analytical Thinker — Constantly thinking about mechanics, strategy, and swing thoughts","Emotional & Reactive — Momentum affects confidence heavily. Bad holes can linger mentally","Confident & Aggressive — Prefers attacking shots and taking risks rather than playing it safe","Relaxed & Social — Enjoys the experience and atmosphere more than grinding over every shot"] },
        { id: "q1_mental", text: "How does your mental game affect your scoring?", type: "single", options: ["Significantly — I get rattled or lose focus easily","Moderately — I struggle on bad days or under pressure","Mildly — it affects me occasionally but I recover","Minimally — I stay calm and focused consistently"] },
      ],
    },
    {
      label: "Self-Assessment",
      questions: [
        { id: "q1_weaknesses", text: "What are your biggest weaknesses right now? (Select two)", type: "multi", max: 2, options: ["Tee shots","Irons / Ball striking","Recovery shots","Scrambling / Short game","Putting","Mental game","Course management","I don't know yet"] },
        { id: "q1_strengths", text: "What are your biggest strengths right now? (Select two)", type: "multi", max: 2, options: ["Tee shots","Irons / Ball striking","Recovery shots","Scrambling / Short game","Putting","Mental game","Course management","I don't know yet"] },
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
        { id: "qs_bagcomplete", text: "How would you describe your current club setup?", type: "single", options: ["Full bag — driver through lob wedge, all covered","Mostly complete — missing one or two clubs","I have some gaps, especially in wedges or irons","I'm working with a partial or starter set","I'm not sure what I'm missing"] },
        { id: "qs_wedges", text: "Which wedges do you currently carry? (Select all that apply)", type: "multi", max: 5, options: ["Pitching wedge (PW, ~44–48°)","Gap / approach wedge (AW/GW, ~50–52°)","Sand wedge (SW, ~54–56°)","Lob wedge (LW, ~58–60°+)","I don't know my wedge lofts"] },
        { id: "qs_tech", text: "What technology or tools do you use on the course or at practice? (Select all that apply)", type: "multi", max: 6, options: ["Rangefinder (laser)","GPS watch or device","Phone GPS app","Launch monitor / simulator (TrackMan, Flightscope, etc.)","Shot tracking app (Arccos, Shot Scope, etc.)","None of the above"] },
      ],
    },
    {
      label: "Physical Context",
      questions: [
        { id: "qs_age", text: "What is your age range?", type: "single", options: ["Under 20","20–29","30–39","40–49","50–59","60–69","70+"] },
        { id: "qs_limitations", text: "Do you have any physical limitations that affect your golf or practice? (Select all that apply)", type: "multi", max: 7, options: ["Back pain or injury","Knee or hip issues","Shoulder or arm issues","Limited flexibility or mobility","Low stamina or fatigue over 18 holes","Recent surgery or rehabilitation","No limitations — I'm physically unrestricted"] },
        { id: "qs_swingvolume", text: "How does your body feel after a full practice session with lots of swings?", type: "single", options: ["Fine — I can handle high volume without issues","A little sore but recovers quickly","I need to be careful — too many swings causes pain or fatigue","I have to limit full swings significantly due to physical issues"] },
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
        { id: "q2_primarygoal", text: "What is your primary golf goal right now?", type: "single", options: ["Break a specific score (100, 90, 80, 70s)","Lower my handicap by a certain amount","Get more consistent — fewer blowup holes","Have more fun and enjoy the game more","Compete better in club events or local tournaments","Beat my friends","Just stay active and keep improving generally"] },
        { id: "q2_timeframe", text: "What is your timeframe for achieving this goal?", type: "single", options: ["1–2 months","3–6 months","6–12 months","1–2 years","No specific timeline — just keep improving"] },
      ],
    },
    {
      label: "Practice Availability",
      questions: [
        { id: "q2_days", text: "How many days per week can you realistically dedicate to golf practice?", type: "single", options: ["1 day per week","2 days per week","3 days per week","4–5 days per week","6–7 days per week (very committed)"] },
        { id: "q2_time", text: "On a typical practice day, how much time do you have?", type: "single", options: ["15–30 minutes","30–60 minutes","1–2 hours","2+ hours"] },
        { id: "q2_access", text: "What types of practice do you have access to? (Select all that apply)", type: "multi", max: 7, options: ["Driving range / outdoor","Indoor simulator","Putting green","Chipping area","Home putting mat or indoor setup","Playing actual rounds","Access to a teaching pro / lessons"] },
      ],
    },
    {
      label: "Learning Style",
      questions: [
        { id: "q2_learning", text: "How do you prefer to learn and improve? (Select up to 2)", type: "multi", max: 2, options: ["Drills and structured practice routines","Video tips and visual learning","Written instruction and explanations","Playing more rounds and learning by doing","Lessons with a real instructor","Tracking stats and data to find patterns"] },
        { id: "q2_coachingstyle", text: "What coaching style works best for you?", type: "single", options: ["Direct and no-nonsense — tell me exactly what to fix","Encouraging and motivational — keep me positive","Analytical — I want to understand the 'why'","Flexible — adjust based on how I'm progressing"] },
      ],
    },
    {
      label: "Mental Game & Attitude",
      questions: [
        { id: "q2_mentalimportance", text: "How important is the mental/psychological side of golf to you right now?", type: "single", options: ["Very important — I know it's holding me back","Somewhat important — I'd like to include it","Not a priority right now — I want to focus on mechanics","Not sure — I'd like the app to help me decide"] },
        { id: "q2_attitude", text: "How would you describe your attitude toward practice?", type: "single", options: ["I love practicing — I find it enjoyable on its own","I'll practice if I know it's going to help","I'm more motivated by playing than practicing","I struggle to stay consistent with practice"] },
      ],
    },
  ],
};

const ALL_QUESTIONS_Q1 = QUIZ_1.sections.flatMap((s) => s.questions);
const ALL_QUESTIONS_QS = QUIZ_SETUP.sections.flatMap((s) => s.questions);
const ALL_QUESTIONS_Q2 = QUIZ_2.sections.flatMap((s) => s.questions);

// ============================================================
//  AI PLAN GENERATION (unchanged)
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
      model: "claude-sonnet-4-5",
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

// ============================================================
//  SHARED UI COMPONENTS (unchanged)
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
        <span style={{ fontSize: "0.75rem", letterSpacing: "0.12em", color: "var(--gold)", textTransform: "uppercase", fontFamily: "var(--font-body)" }}>Question {current} of {total}</span>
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
      <p style={{ fontSize: "0.75rem", color: "var(--gold)", marginBottom: "0.75rem", fontFamily: "var(--font-body)", letterSpacing: "0.05em" }}>Select up to {max} · {value.length}/{max} chosen</p>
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

// ============================================================
//  QUIZ SCREENS (unchanged)
// ============================================================

function IntroScreen({ quiz, onStart, quizNum, quizTotal = 3 }) {
  return (
    <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards" }}>
      <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>{quiz.icon}</div>
      <div style={{ fontSize: "0.7rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", marginBottom: "0.75rem", fontFamily: "var(--font-body)" }}>Section {quizNum} of {quizTotal}</div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.6rem, 4vw, 2.2rem)", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem", letterSpacing: "-0.02em" }}>{quiz.title}</h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "1rem", lineHeight: "1.6", maxWidth: "360px", margin: "0 auto 2.5rem" }}>{quiz.subtitle}</p>
      <button onClick={onStart} style={{ padding: "0.875rem 2.5rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.06em" }}>Begin →</button>
    </div>
  );
}

function QuizScreen({ quiz, questions, answers, onAnswer, onNext, onBack, qIndex, canGoBack }) {
  const q = questions[qIndex];
  const section = getSectionForQuestion(quiz, qIndex);
  const answer = answers[q.id];
  const canAdvance = q.type === "single" ? !!answer : Array.isArray(answer) && answer.length > 0;

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <div style={{ display: "inline-block", fontSize: "0.7rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", background: "rgba(196,160,80,0.1)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "4px", padding: "0.25rem 0.75rem", marginBottom: "1.5rem", fontFamily: "var(--font-body)" }}>{section}</div>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.2rem, 3vw, 1.6rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.35", marginBottom: "1.75rem", letterSpacing: "-0.01em" }}>{q.text}</h2>
      {q.type === "single" && <SingleSelect options={q.options} value={answer} onChange={(v) => onAnswer(q.id, v)} />}
      {q.type === "multi" && <MultiSelect options={q.options} value={answer || []} onChange={(v) => onAnswer(q.id, v)} max={q.max} />}
      <div style={{ display: "flex", gap: "0.75rem", marginTop: "2rem" }}>
        {canGoBack && (
          <button onClick={onBack} style={{ padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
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
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.4rem, 3vw, 1.8rem)", fontWeight: "400", color: "var(--cream)", marginBottom: "0.5rem" }}>Review Your Answers</h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", marginBottom: "2rem" }}>Confirm everything looks right before we generate your plan.</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem", maxHeight: "380px", overflowY: "auto", paddingRight: "0.5rem" }}>
        {allQ.map((q) => {
          const ans = answers[q.id];
          const display = Array.isArray(ans) ? ans.join(", ") : ans || <em style={{ color: "var(--cream-dim)" }}>Skipped</em>;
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
        <button onClick={onSubmit} style={{ flex: 1, padding: "0.875rem 2rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.05em" }}>Build My Golf Plan →</button>
      </div>
    </div>
  );
}

function LoadingScreen() {
  const steps = ["Analyzing your player profile…","Identifying your top priorities…","Building your practice schedule…","Selecting your drills…","Crafting your mental game plan…","Finalizing your golf plan…"];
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
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem", letterSpacing: "-0.02em" }}>Building your plan…</h2>
      <p style={{ color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", minHeight: "1.5rem", transition: "opacity 0.3s ease", letterSpacing: "0.02em" }}>{steps[step]}</p>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", marginTop: "1.5rem" }}>Your personalized coaching plan is being written — this takes about 15–20 seconds.</p>
    </div>
  );
}

// ============================================================
//  PLAN RESULTS COMPONENTS (unchanged)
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
  return <span style={{ display: "inline-block", fontSize: "0.72rem", fontFamily: "var(--font-body)", background: c.bg, border: `1px solid ${c.border}`, color: c.text, borderRadius: "4px", padding: "0.2rem 0.6rem", letterSpacing: "0.04em" }}>{children}</span>;
}

function PlanText({ children }) {
  return <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--cream)", lineHeight: "1.7", marginBottom: "0.75rem" }}>{children}</p>;
}

function RoadmapSection({ roadmap }) {
  const [openMonth, setOpenMonth] = useState(0);
  return (
    <PlanSection title="Your Full Improvement Roadmap" icon="🗺️">
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.08), rgba(196,160,80,0.03))", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "10px", padding: "1rem 1.25rem", marginBottom: "1.25rem" }}>
        <div style={{ display: "flex", gap: "1rem", marginBottom: "0.75rem", flexWrap: "wrap" }}>
          <Tag>📅 {roadmap.timeframe}</Tag>
          <Tag>📆 {roadmap.total_months} months</Tag>
        </div>
        <PlanText>{roadmap.philosophy}</PlanText>
        <div style={{ background: "rgba(255,255,255,0.03)", borderLeft: "2px solid var(--gold)", paddingLeft: "0.875rem", marginTop: "0.5rem" }}>
          <p style={{ fontFamily: "var(--font-body)", fontSize: "0.85rem", color: "var(--cream-dim)", lineHeight: "1.6", fontStyle: "italic" }}>{roadmap.disclaimer}</p>
        </div>
      </div>
      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginBottom: "1rem" }}>
        {roadmap.months.map((m, i) => (
          <button key={i} onClick={() => setOpenMonth(i)}
            style={{ padding: "0.4rem 0.875rem", borderRadius: "6px", border: openMonth === i ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)", background: openMonth === i ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", color: openMonth === i ? "var(--gold)" : "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", fontWeight: openMonth === i ? "600" : "400", cursor: "pointer", transition: "all 0.18s ease" }}>
            Month {m.month}
          </button>
        ))}
      </div>
      {roadmap.months[openMonth] && (() => {
        const m = roadmap.months[openMonth];
        return (
          <div style={{ animation: "fadeSlideIn 0.25s ease forwards" }}>
            <div style={{ marginBottom: "1rem" }}>
              <div style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", color: "var(--cream)", marginBottom: "0.3rem", fontStyle: "italic" }}>{m.theme}</div>
              <p style={{ fontFamily: "var(--font-body)", fontSize: "0.875rem", color: "var(--cream-dim)", lineHeight: "1.6", marginBottom: "0.6rem" }}>{m.goal}</p>
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {m.focus_areas.map((a, i) => <Tag key={i}>{a}</Tag>)}
              </div>
            </div>
          </div>
        );
      })()}
    </PlanSection>
  );
}

function PlanResults({ plan, onRetake, onUpdateAvailability }) {
  const { snapshot, priorities, schedule, round_goals, mental_game, tracking, checkin, roadmap } = plan;
  return (
    <div style={{ animation: "fadeSlideIn 0.5s ease forwards" }}>
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.1), rgba(196,160,80,0.04))", border: "1px solid rgba(196,160,80,0.2)", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem" }}>Your Player Snapshot</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.1rem, 3vw, 1.4rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.3", marginBottom: "1rem", fontStyle: "italic" }}>"{snapshot.headline}"</h2>
        <PlanText>{snapshot.summary}</PlanText>
        <div style={{ display: "flex", gap: "1.5rem", marginTop: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Strengths</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>{snapshot.strengths.map((s, i) => <Tag key={i} color="green">{s}</Tag>)}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Focus Areas</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>{snapshot.focus_areas.map((s, i) => <Tag key={i} color="red">{s}</Tag>)}</div>
          </div>
        </div>
      </div>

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

      <PlanSection title="Weekly Practice Plan" icon="📅">
        <PlanText>{schedule.overview}</PlanText>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1rem" }}>
          {(schedule.sessions || []).map((s, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", overflow: "hidden" }}>
              {/* Session header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", borderBottom: "1px solid rgba(255,255,255,0.06)", gap: "0.5rem", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: "600", letterSpacing: "0.04em" }}>{s.day}</div>
                  <div style={{ fontSize: "1rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontWeight: "600", marginTop: "0.1rem" }}>{s.focus}</div>
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
                  <Tag>{s.duration}</Tag>
                  <Tag>{s.type}</Tag>
                </div>
              </div>
              {/* Why this session */}
              <div style={{ padding: "0.875rem 1rem", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Why This Session</div>
                <PlanText>{s.why}</PlanText>
                {s.goal && <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic" }}>🎯 Session goal: {s.goal}</div>}
              </div>
              {/* Drills */}
              <div style={{ padding: "0.875rem 1rem" }}>
                <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.75rem" }}>Drills</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                  {(s.drills || []).map((drill, j) => (
                    <div key={j} style={{ background: "rgba(0,0,0,0.15)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
                      <div style={{ fontSize: "0.9rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.3rem" }}>{drill.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "rgba(196,160,80,0.8)", fontFamily: "var(--font-body)", marginBottom: "0.5rem", lineHeight: "1.5" }}>Fixes: {drill.problem}</div>
                      <PlanText>{drill.how}</PlanText>
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                        <Tag>🔁 {drill.reps}</Tag>
                      </div>
                      <div style={{ marginTop: "0.5rem", fontSize: "0.78rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic" }}>✓ {drill.success}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Busy week fallback</div>
          <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{schedule.minimal_week}</div>
        </div>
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
        <div style={{ marginBottom: "1rem" }}><Tag>🗓 {checkin.date}</Tag></div>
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

      <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={onUpdateAvailability} style={{ padding: "0.75rem 1.5rem", background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "8px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer", letterSpacing: "0.04em" }}>
          🗓 Update Availability
        </button>
        <button onClick={onRetake} style={{ padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer", letterSpacing: "0.05em" }}>↩ Start Over</button>
      </div>
    </div>
  );
}

// ============================================================
//  PHASE 5: PRACTICE CHECK-IN SCREEN
// ============================================================

function PracticeCheckIn({ plan, onBack, onComplete }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({ location: "", duration: "", focus: [], drills: [], feel: "", wins: "", struggles: "", notes: "" });
  const [submitted, setSubmitted] = useState(false);

  const locationOptions = ["Driving range", "Indoor simulator", "Putting green", "Chipping area", "Home / backyard", "Other"];
  const durationOptions = ["15–30 min", "30–60 min", "1–2 hours", "2+ hours"];
  const focusOptions = ["Driver / Tee shots", "Irons / Ball striking", "Wedges / Short game", "Chipping", "Putting", "Mental game / Routine"];
  const feelOptions = [
    { label: "🔥 Great", value: "great" },
    { label: "👍 Good", value: "good" },
    { label: "😐 Okay", value: "okay" },
    { label: "😕 Rough", value: "rough" },
  ];

  const drillsFromPlan = (plan?.schedule?.sessions || []).flatMap((s) => (s.drills || []).map((d) => d.name));

  const toggleArr = (key, val) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].includes(val) ? prev[key].filter((v) => v !== val) : [...prev[key], val],
    }));
  };

  const chipStyle = (active) => ({
    padding: "0.5rem 1rem", borderRadius: "20px", border: active ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)",
    background: active ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", color: active ? "var(--gold)" : "var(--cream-dim)",
    fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.18s ease",
  });

  const label = (text) => (
    <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>{text}</div>
  );

  if (submitted) {
    return (
      <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards", padding: "2rem 0" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>✅</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Session logged!</h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.6", marginBottom: "2rem" }}>
          Nice work getting out there. Keep stacking sessions — consistency is everything.
        </p>
        <button onClick={onBack} style={{ padding: "0.875rem 2.5rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer" }}>
          Back to My Plan
        </button>
      </div>
    );
  }

  const steps = [
    // Step 0: Where & How Long
    <div key="s0" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.5rem" }}>Log Practice Session</h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", marginBottom: "2rem" }}>Quick check-in — takes about 60 seconds.</p>

      {label("Where did you practice?")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {locationOptions.map((o) => (
          <button key={o} style={chipStyle(data.location === o)} onClick={() => setData((p) => ({ ...p, location: o }))}>{o}</button>
        ))}
      </div>

      {label("How long was your session?")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "2rem" }}>
        {durationOptions.map((o) => (
          <button key={o} style={chipStyle(data.duration === o)} onClick={() => setData((p) => ({ ...p, duration: o }))}>{o}</button>
        ))}
      </div>

      <button onClick={() => setStep(1)} disabled={!data.location || !data.duration}
        style={{ width: "100%", padding: "0.875rem", background: data.location && data.duration ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.location && data.duration ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", cursor: data.location && data.duration ? "pointer" : "not-allowed" }}>
        Next →
      </button>
    </div>,

    // Step 1: What did you work on?
    <div key="s1" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      {label("What did you work on? (Select all that apply)")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {focusOptions.map((o) => (
          <button key={o} style={chipStyle(data.focus.includes(o))} onClick={() => toggleArr("focus", o)}>{o}</button>
        ))}
      </div>

      {drillsFromPlan.length > 0 && (
        <>
          {label("Which drills from your plan did you do?")}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
            {drillsFromPlan.map((d) => (
              <button key={d} style={chipStyle(data.drills.includes(d))} onClick={() => toggleArr("drills", d)}>{d}</button>
            ))}
            <button style={chipStyle(data.drills.includes("none"))} onClick={() => setData((p) => ({ ...p, drills: ["none"] }))}>None of my plan drills</button>
          </div>
        </>
      )}

      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button onClick={() => setStep(0)} style={{ padding: "0.875rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
        <button onClick={() => setStep(2)} disabled={data.focus.length === 0}
          style={{ flex: 1, padding: "0.875rem", background: data.focus.length > 0 ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.focus.length > 0 ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", cursor: data.focus.length > 0 ? "pointer" : "not-allowed" }}>
          Next →
        </button>
      </div>
    </div>,

    // Step 2: How did it feel + notes
    <div key="s2" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      {label("How did the session feel overall?")}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        {feelOptions.map((o) => (
          <button key={o.value} style={{ ...chipStyle(data.feel === o.value), fontSize: "0.9rem" }} onClick={() => setData((p) => ({ ...p, feel: o.value }))}>{o.label}</button>
        ))}
      </div>

      {label("Any wins? Something that clicked?")}
      <textarea value={data.wins} onChange={(e) => setData((p) => ({ ...p, wins: e.target.value }))}
        placeholder="e.g. My chip contact was really solid today…"
        style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem", padding: "0.875rem", resize: "vertical", minHeight: "80px", marginBottom: "1rem", outline: "none", lineHeight: "1.5" }} />

      {label("Anything you struggled with?")}
      <textarea value={data.struggles} onChange={(e) => setData((p) => ({ ...p, struggles: e.target.value }))}
        placeholder="e.g. Still flipping at impact on longer chips…"
        style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem", padding: "0.875rem", resize: "vertical", minHeight: "80px", marginBottom: "1.5rem", outline: "none", lineHeight: "1.5" }} />

      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button onClick={() => setStep(1)} style={{ padding: "0.875rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
        <button onClick={() => setSubmitted(true)} disabled={!data.feel}
          style={{ flex: 1, padding: "0.875rem", background: data.feel ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.feel ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700", cursor: data.feel ? "pointer" : "not-allowed", letterSpacing: "0.04em" }}>
          Log Session ✓
        </button>
      </div>
    </div>,
  ];

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      {/* Mini progress dots */}
      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "2rem" }}>
        {steps.map((_, i) => (
          <div key={i} style={{ height: "3px", flex: 1, borderRadius: "2px", background: i <= step ? "var(--gold)" : "rgba(255,255,255,0.1)", transition: "background 0.3s ease" }} />
        ))}
      </div>
      {steps[step]}
    </div>
  );
}

// ============================================================
//  PHASE 7: FULL ROUND FLOW
//  CourseSearch → TeeSelector → HoleScorecardScreen → RoundSummary
// ============================================================

// ---- helpers ----
function scoreLabel(score, par) {
  if (score === null) return { text: "", cls: "" };
  const d = score - par;
  if (d <= -2) return { text: "Eagle", cls: "eagle" };
  if (d === -1) return { text: "Birdie", cls: "birdie" };
  if (d === 0)  return { text: "Par", cls: "" };
  if (d === 1)  return { text: "Bogey", cls: "bogey" };
  if (d === 2)  return { text: "Double", cls: "double" };
  if (d === 3)  return { text: "Triple", cls: "double" };
  if (d === 4)  return { text: "Quad", cls: "double" };
  return { text: "+" + d, cls: "double" };
}

function computeGIR(holeData, holeMeta) {
  if (holeData.score === null || holeData.putts === null) return null;
  return (holeData.score - holeData.putts) <= (holeMeta.par - 2);
}

// ---- CSS injected once ----
const SCORECARD_CSS = `
  @keyframes fadeUp   { from { opacity:0; transform:translateY(16px) } to { opacity:1; transform:none } }
  @keyframes slideIn  { from { opacity:0; transform:translateX(32px) } to { opacity:1; transform:none } }

  .sc-shell { width:100%; }

  .sc-course-header {
    padding: 1rem 0 1rem;
    border-bottom: 1px solid rgba(255,255,255,0.09);
    margin-bottom: 1.1rem;
  }
  .sc-course-name {
    font-family: var(--font-display);
    font-size: 1.2rem;
    font-weight: 400;
    color: var(--cream);
    margin-bottom: 0.2rem;
  }
  .sc-course-meta {
    display: flex;
    gap: 0.75rem;
    font-size: 0.72rem;
    color: var(--cream-dim);
    align-items: center;
    flex-wrap: wrap;
  }
  .sc-tee-badge {
    display: inline-flex;
    align-items: center;
    gap: 0.3rem;
    font-size: 0.68rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--gold);
    border: 1px solid rgba(196,160,80,0.35);
    border-radius: 4px;
    padding: 0.18rem 0.55rem;
  }
  .sc-tee-dot {
    width: 7px; height: 7px;
    border-radius: 50%;
    display: inline-block;
  }

  .sc-summary-strip {
    background: rgba(23,42,28,0.9);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 12px;
    padding: 0.85rem 1.1rem;
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 0.9rem;
  }
  .sc-stat { text-align: center; }
  .sc-stat-label {
    font-size: 0.57rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.15rem;
  }
  .sc-stat-val {
    font-family: var(--font-display);
    font-size: 1.25rem;
    color: var(--cream);
    font-variant-numeric: tabular-nums;
  }
  .sc-stat-val.plus  { color: #e07b5a; }
  .sc-stat-val.even  { color: var(--gold); }
  .sc-stat-val.under { color: #4caf7d; }

  .sc-pips {
    display: flex;
    gap: 3px;
    margin-bottom: 1rem;
    overflow-x: auto;
    padding-bottom: 2px;
    scrollbar-width: none;
  }
  .sc-pips::-webkit-scrollbar { display: none; }
  .sc-pip {
    flex: 0 0 auto;
    width: 27px; height: 27px;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 0.63rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    border: 1.5px solid transparent;
    cursor: pointer;
    transition: all 0.15s ease;
    background: rgba(255,255,255,0.03);
    border-color: rgba(255,255,255,0.09);
    color: rgba(240,232,216,0.35);
  }
  .sc-pip.active   { border-color: var(--gold); color: var(--gold); background: rgba(196,160,80,0.13); }
  .sc-pip.done-par { background: rgba(240,232,216,0.06); border-color: rgba(240,232,216,0.18); color: rgba(240,232,216,0.5); }
  .sc-pip.done-birdie { background: rgba(76,175,125,0.14); border-color: #4caf7d; color: #4caf7d; }
  .sc-pip.done-eagle  { background: rgba(245,200,66,0.14); border-color: #f5c842; color: #f5c842; }
  .sc-pip.done-bogey  { background: rgba(224,123,90,0.11); border-color: #e07b5a; color: #e07b5a; }
  .sc-pip.done-double { background: rgba(192,57,43,0.11); border-color: #c0392b; color: #c0392b; }

  .sc-hole-card {
    background: rgba(255,255,255,0.03);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 16px;
    overflow: hidden;
    animation: fadeUp 0.28s ease forwards;
    margin-bottom: 1rem;
  }
  .sc-hole-header {
    background: rgba(23,42,28,0.9);
    border-bottom: 1px solid rgba(255,255,255,0.09);
    padding: 0.9rem 1.2rem;
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .sc-hole-num { display: flex; flex-direction: column; }
  .sc-hole-num-label {
    font-size: 0.58rem;
    letter-spacing: 0.15em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.08rem;
  }
  .sc-hole-num-val {
    font-family: var(--font-display);
    font-size: 1.9rem;
    font-weight: 600;
    color: var(--gold);
    line-height: 1;
  }
  .sc-hole-stats { display: flex; gap: 1.4rem; }
  .sc-hole-stat { text-align: center; }
  .sc-hole-stat-label {
    font-size: 0.58rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    margin-bottom: 0.18rem;
  }
  .sc-hole-stat-val {
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: 400;
    color: var(--cream);
    font-variant-numeric: tabular-nums;
  }
  .sc-hole-stat-val.par { color: var(--gold); }

  .sc-hole-body {
    padding: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 1.4rem;
  }

  .sc-section-label {
    font-size: 0.95rem;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--gold);
    margin-bottom: 0.85rem;
    text-align: center;
    display: block;
    width: 100%;
    border: 1px solid rgba(196,160,80,0.35);
    border-radius: 8px;
    padding: 0.32rem 0.7rem;
    background: rgba(196,160,80,0.13);
  }

  .sc-score-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 1.2rem;
  }
  .sc-score-btn {
    width: 44px; height: 44px;
    border-radius: 50%;
    border: 1.5px solid rgba(255,255,255,0.12);
    background: transparent;
    color: rgba(240,232,216,0.5);
    font-size: 1.3rem;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sc-score-btn:hover { border-color: var(--gold); color: var(--gold); }
  .sc-score-display {
    min-width: 70px;
    text-align: center;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.22rem;
  }
  .sc-score-num {
    font-family: var(--font-display);
    font-size: 2.9rem;
    font-weight: 600;
    color: var(--cream);
    line-height: 1;
    font-variant-numeric: tabular-nums;
    transition: color 0.2s ease;
  }
  .sc-score-num.birdie { color: #4caf7d; }
  .sc-score-num.eagle  { color: #f5c842; }
  .sc-score-num.bogey  { color: #e07b5a; }
  .sc-score-num.double { color: #c0392b; }
  .sc-score-lbl {
    font-size: 0.7rem;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    min-height: 1em;
    transition: color 0.2s ease;
  }
  .sc-score-lbl.birdie { color: #4caf7d; }
  .sc-score-lbl.eagle  { color: #f5c842; }
  .sc-score-lbl.bogey  { color: #e07b5a; }
  .sc-score-lbl.double { color: #c0392b; }

  .sc-fw-compass {
    display: grid;
    grid-template-columns: 54px 96px 54px;
    grid-template-rows: 54px 46px 54px;
    gap: 5px;
    width: fit-content;
    margin: 0 auto;
    align-items: center;
    justify-items: center;
  }
  .sc-fw-arrow {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    cursor: pointer;
    padding: 0;
    background: none;
    border: none;
    transition: all 0.15s ease;
  }
  .sc-fw-arrow svg { display: block; transition: all 0.15s ease; }
  .sc-fw-arrow .fw-lbl {
    font-size: 0.58rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
    transition: color 0.15s ease;
    line-height: 1;
  }
  .sc-fw-arrow .fw-shape { fill: rgba(255,255,255,0.055); stroke: rgba(255,255,255,0.09); stroke-width: 1.5; transition: all 0.15s ease; }
  .sc-fw-arrow.active .fw-shape { fill: rgba(196,160,80,0.18); stroke: var(--gold); }
  .sc-fw-arrow.active .fw-lbl   { color: var(--gold); }
  .sc-fw-long  { grid-column: 2; grid-row: 1; }
  .sc-fw-left  { grid-column: 1; grid-row: 2; }
  .sc-fw-right { grid-column: 3; grid-row: 2; }
  .sc-fw-short { grid-column: 2; grid-row: 3; }

  .sc-fw-fairway-btn {
    grid-column: 2; grid-row: 2;
    width: 100%; height: 100%;
    border-radius: 10px;
    border: 1.5px solid rgba(255,255,255,0.09);
    background: rgba(255,255,255,0.02);
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.35rem;
    cursor: pointer;
    transition: all 0.15s ease;
    font-size: 0.7rem;
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    color: rgba(240,232,216,0.4);
  }
  .sc-fw-fairway-btn.fairway-hit {
    background: rgba(76,175,125,0.14);
    border-color: #4caf7d;
    color: #4caf7d;
  }

  .sc-putts-row {
    display: flex;
    gap: 0.5rem;
    justify-content: center;
    flex-wrap: wrap;
  }
  .sc-putt-btn {
    width: 48px; height: 48px;
    border-radius: 10px;
    border: 1.5px solid rgba(255,255,255,0.09);
    background: transparent;
    color: rgba(240,232,216,0.5);
    font-size: 1rem;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
    display: flex; align-items: center; justify-content: center;
    cursor: pointer;
    transition: all 0.15s ease;
  }
  .sc-putt-btn.active {
    background: rgba(196,160,80,0.13);
    border-color: var(--gold);
    color: var(--gold);
  }

  .sc-gir-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(255,255,255,0.04);
    border: 1px solid rgba(255,255,255,0.09);
    border-radius: 10px;
    padding: 0.7rem 0.95rem;
  }
  .sc-gir-label { font-size: 0.72rem; color: rgba(240,232,216,0.5); }
  .sc-gir-badge {
    font-size: 0.7rem;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    font-weight: 600;
    padding: 0.18rem 0.6rem;
    border-radius: 4px;
  }
  .sc-gir-yes { background: rgba(76,175,125,0.14); color: #4caf7d; border: 1px solid rgba(76,175,125,0.4); }
  .sc-gir-no  { background: rgba(255,255,255,0.04); color: rgba(240,232,216,0.4); border: 1px solid rgba(255,255,255,0.09); }

  .sc-hole-nav {
    display: flex;
    gap: 0.7rem;
    padding-top: 0.1rem;
  }
  .sc-nav-back {
    flex: 0 0 auto;
    padding: 0.85rem 1.1rem;
    border-radius: 10px;
    font-family: var(--font-body);
    font-size: 0.85rem;
    font-weight: 600;
    cursor: pointer;
    background: transparent;
    border: 1px solid rgba(255,255,255,0.09);
    color: rgba(240,232,216,0.5);
    transition: all 0.18s ease;
  }
  .sc-nav-next {
    flex: 1;
    padding: 0.85rem;
    border-radius: 10px;
    font-family: var(--font-body);
    font-size: 0.875rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    cursor: pointer;
    border: none;
    transition: all 0.18s ease;
    background: linear-gradient(135deg, var(--gold-dim), var(--gold));
    color: var(--green-deep);
  }

  .sc-fairway-dimmed { opacity: 0.35; pointer-events: none; }
`;

// ---- 1. Course Search ----
function CourseSearch({ onCourseSelected }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [attribution, setAttribution] = useState(null);

  async function doSearch() {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const url = `https://api.opengolfapi.org/v1/courses/search?q=${encodeURIComponent(query.trim())}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Search failed");
      const json = await res.json();
      const list = Array.isArray(json) ? json : (json.courses || json.data || []);
      setResults(list);
      setAttribution(json._attribution || null);
    } catch (e) {
      setError("Couldn't reach the course database. Try again or enter course details manually.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter") doSearch();
  }

  const inputStyle = {
    flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem",
    padding: "0.75rem 1rem", outline: "none",
  };

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
        Log a <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Round</em>
      </h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.85rem", marginBottom: "1.75rem" }}>
        Search for the course you played.
      </p>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem" }}>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Course name or city…"
          style={inputStyle}
        />
        <button onClick={doSearch} disabled={loading || !query.trim()}
          style={{
            padding: "0.75rem 1.1rem", borderRadius: "8px", border: "none", cursor: "pointer",
            background: query.trim() && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
            color: query.trim() && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
            fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", whiteSpace: "nowrap",
          }}>
          {loading ? "…" : "Search"}
        </button>
      </div>

      {error && (
        <div style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: "#eb8f7a", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {results.map((course, i) => (
            <button key={i} onClick={() => onCourseSelected(course)}
              style={{
                textAlign: "left", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px",
                color: "var(--cream)", fontFamily: "var(--font-body)", cursor: "pointer",
                transition: "all 0.18s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
            >
              <div style={{ fontSize: "0.9rem", fontWeight: "600", marginBottom: "0.2rem" }}>{course.name || course.club_name || "Unnamed Course"}</div>
              <div style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.5)" }}>
                {[
                  [course.city && course.city.trim(), course.state].filter(Boolean).join(", "),
                  course.type,
                  course.par ? `Par ${course.par}` : null,
                ].filter(Boolean).join(" · ")}
              </div>
            </button>
          ))}
        </div>
      )}

      {results.length > 0 && (
        <div style={{ marginTop: "0.75rem", fontSize: "0.65rem", lineHeight: "1.5", color: "rgba(240,232,216,0.35)", fontFamily: "var(--font-body)" }}>
          {attribution || "Contains data from OpenGolfAPI (opengolfapi.org), ODbL 1.0"}
        </div>
      )}

      {searched && !loading && results.length === 0 && !error && (
        <div style={{ textAlign: "center", padding: "1.5rem 0", color: "rgba(240,232,216,0.4)", fontSize: "0.85rem", fontFamily: "var(--font-body)" }}>
          No courses found. Try a different name or city.
        </div>
      )}

      <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <p style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>
          Can't find your course? Enter manually:
        </p>
        <ManualCourseEntry onSubmit={onCourseSelected} />
      </div>
    </div>
  );
}

function ManualCourseEntry({ onSubmit }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState("");
  const [slope, setSlope] = useState("");
  const [open, setOpen] = useState(false);

  const inputStyle = {
    width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem",
    padding: "0.7rem 0.875rem", outline: "none", marginBottom: "0.75rem",
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        style={{
          padding: "0.6rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "8px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.8rem",
          cursor: "pointer",
        }}>
        + Enter manually
      </button>
    );
  }

  return (
    <div style={{ animation: "fadeSlideIn 0.25s ease forwards" }}>
      <input type="text" placeholder="Course name *" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <input type="number" placeholder="Rating (e.g. 72.1)" value={rating} onChange={e => setRating(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
        <input type="number" placeholder="Slope (e.g. 131)" value={slope} onChange={e => setSlope(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
      </div>
      <button onClick={() => {
        if (!name.trim()) return;
        onSubmit({ name: name.trim(), rating: parseFloat(rating) || null, slope: parseInt(slope) || null, _manual: true });
      }}
        disabled={!name.trim()}
        style={{
          width: "100%", padding: "0.75rem",
          background: name.trim() ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
          border: "none", borderRadius: "8px",
          color: name.trim() ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
          fontFamily: "var(--font-body)", fontSize: "0.875rem", fontWeight: "600",
          cursor: name.trim() ? "pointer" : "not-allowed",
        }}>
        Continue →
      </button>
    </div>
  );
}

// ---- 2. Tee Selector ----
const TEE_COLOR_MAP = {
  black: "#1a1a1a", blue: "#3b82f6", white: "#e8e8e8", red: "#ef4444",
  gold: "#c4a050", silver: "#9ca3af", green: "#22c55e", yellow: "#eab308",
};

function getTeeColor(tee) {
  const name = (tee.tee_name || tee.name || "").toLowerCase();
  for (const [key, val] of Object.entries(TEE_COLOR_MAP)) {
    if (name.includes(key)) return val;
  }
  return "#9ca3af";
}

function TeeSelector({ course, onTeeSelected, onBack }) {
  const [tees, setTees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [manualMode, setManualMode] = useState(course._manual || false);
  const [courseHoles, setCourseHoles] = useState([]);

  useEffect(() => {
    if (course._manual) { setLoading(false); return; }
    async function fetchDetail(courseId) {
      // Documented detail endpoint first; the search response's "_upgrade" hint points at /api/v1, so try that second.
      const urls = [
        `https://api.opengolfapi.org/v1/courses/${encodeURIComponent(courseId)}`,
        `https://opengolfapi.org/api/v1/courses/${encodeURIComponent(courseId)}`,
      ];
      for (const url of urls) {
        try {
          const res = await fetch(url);
          if (res.ok) return await res.json();
        } catch {}
      }
      throw new Error("Course detail unavailable");
    }
    async function loadTees() {
      try {
        const courseId = course.id || course.course_id;
        if (!courseId) { setManualMode(true); return; }
        const json = await fetchDetail(courseId);
        const detail = json.course || json.data || json;
        const teeList = detail.tees || detail.tee_sets || detail.teeBoxes || [];
        const holeList = detail.holes || detail.scorecard || [];
        setCourseHoles(Array.isArray(holeList) ? holeList : []);
        if (!Array.isArray(teeList) || teeList.length === 0) setManualMode(true);
        else setTees(teeList);
      } catch { setManualMode(true); }
      finally { setLoading(false); }
    }
    loadTees();
  }, [course]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "3rem 0", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.875rem" }}>
        Loading tees…
      </div>
    );
  }

  const commonTees = [
    { name: "Black", color: "#1a1a1a" }, { name: "Blue", color: "#3b82f6" },
    { name: "White", color: "#e8e8e8" }, { name: "Gold", color: "#c4a050" },
    { name: "Red", color: "#ef4444" },   { name: "Green", color: "#22c55e" },
  ];

  if (manualMode || tees.length === 0) {
    return (
      <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
        <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "transparent", border: "none", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
          ← Back
        </button>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>Which tees?</h2>
        <div style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "1.5rem" }}>{course.name || course.club_name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {commonTees.map(t => (
            <button key={t.name} onClick={() => onTeeSelected({ ...course, _tee: { name: t.name, color: t.color, rating: course.rating, slope: course.slope }, _holes: courseHoles })}
              style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", cursor: "pointer", transition: "all 0.18s ease" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}>
              <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: t.color, display: "inline-block", flexShrink: 0, border: t.color === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
              <span style={{ color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "500" }}>{t.name} Tees</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "transparent", border: "none", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
        ← Back
      </button>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>Choose Tees</h2>
      <div style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "1.5rem" }}>{course.name || course.club_name}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {tees.map((tee, i) => {
          const dotColor = getTeeColor(tee);
          const teeName = tee.tee_name || tee.name || tee.color || `Tee ${i + 1}`;
          const rating = tee.course_rating || tee.rating || tee.courseRating;
          const slope = tee.slope_rating || tee.slope || tee.slopeRating;
          const yards = tee.total_yards || tee.yards || tee.yardage || tee.total_yardage;
          const teeHoles = Array.isArray(tee.holes) && tee.holes.length ? tee.holes : courseHoles;
          return (
            <button key={i} onClick={() => onTeeSelected({ ...course, _tee: { name: teeName, color: dotColor, rating, slope, yards }, _holes: teeHoles })}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", cursor: "pointer", transition: "all 0.18s ease" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: dotColor, display: "inline-block", flexShrink: 0, border: dotColor === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
                <span style={{ color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "500" }}>{teeName}</span>
              </div>
              <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.72rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>
                {rating && <span>⭐ {rating}</span>}
                {slope && <span>Slope {slope}</span>}
                {yards && <span>{yards.toLocaleString()} yds</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---- 3. Hole Scorecard Screen ----
// Fallback par layout when the course has no hole data. Yards and handicap are left blank (shown as "—")
// rather than invented.
const DEFAULT_PARS = [4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4];
const DEFAULT_HOLES = DEFAULT_PARS.map(par => ({ par, yards: 0, hcp: 0 }));

function buildHolesFromAPI(apiHoles, coursePar) {
  if (Array.isArray(apiHoles) && apiHoles.length > 0 && typeof apiHoles[0] === "object") {
    return [...apiHoles]
      .sort((a, b) => (a.number ?? a.hole ?? 0) - (b.number ?? b.hole ?? 0))
      .map(h => ({
        par: h.par || 4,
        yards: h.yards || h.yardage || h.distance || 0,
        hcp: h.handicap || h.hcp || h.stroke_index || h.handicap_index || 0,
      }));
  }
  // No hole data: size the card from the course's total par.
  if (coursePar === 27) return Array.from({ length: 9 }, () => ({ par: 3, yards: 0, hcp: 0 }));   // 9-hole par-3 course
  if (coursePar === 54) return Array.from({ length: 18 }, () => ({ par: 3, yards: 0, hcp: 0 }));  // 18-hole par-3 course
  if (coursePar && coursePar <= 40) return DEFAULT_HOLES.slice(0, 9);                               // 9-hole course
  return DEFAULT_HOLES;
}

function pipClass(state, holes, i, cur) {
  if (i === cur) return "sc-pip active";
  if (state[i].score === null) return "sc-pip";
  const d = state[i].score - holes[i].par;
  if (d <= -2) return "sc-pip done-eagle";
  if (d === -1) return "sc-pip done-birdie";
  if (d === 0)  return "sc-pip done-par";
  if (d === 1)  return "sc-pip done-bogey";
  return "sc-pip done-double";
}

function HoleScorecardScreen({ courseData, onFinishRound, onBack }) {
  const holes = buildHolesFromAPI(courseData._holes, courseData.par);
  const tee = courseData._tee || {};
  const courseName = courseData.name || courseData.club_name || "Unknown Course";
  const teeColor = tee.color || "#9ca3af";
  const teeName = tee.name || "Unknown";

  const initState = () => holes.map(() => ({ score: null, putts: null, fairway: null }));
  const [holeState, setHoleState] = useState(initState);
  const [cur, setCur] = useState(0);
  const [cardKey, setCardKey] = useState(0);

  const h = holes[cur];
  const s = holeState[cur];

  function updateCur(patch) {
    setHoleState(prev => { const next = [...prev]; next[cur] = { ...next[cur], ...patch }; return next; });
  }

  function goTo(idx) { setCur(idx); setCardKey(k => k + 1); }
  function goNext() { if (cur < holes.length - 1) goTo(cur + 1); else onFinishRound({ courseData, holes, holeState }); }
  function goBack() { if (cur > 0) goTo(cur - 1); }

  // computed summary
  const played = holeState.filter(s => s.score !== null);
  const totalScore = played.reduce((a, s) => a + s.score, 0);
  const totalPar = holeState.reduce((a, s, i) => s.score !== null ? a + holes[i].par : a, 0);
  const totalPutts = played.filter(s => s.putts !== null).reduce((a, s) => a + s.putts, 0);
  const girCount = holes.filter((_, i) => computeGIR(holeState[i], holes[i]) === true).length;
  const girPlayed = holeState.filter((s, i) => s.score !== null && s.putts !== null).length;
  const firCount = holeState.filter((s, i) => holes[i].par !== 3 && s.fairway === "fairway").length;
  const firPlayed = holeState.filter((s, i) => holes[i].par !== 3 && s.score !== null).length;
  const diff = totalScore - totalPar;
  const vpText = played.length ? (diff === 0 ? "E" : (diff > 0 ? "+" : "") + diff) : "—";
  const vpCls = "sc-stat-val" + (played.length ? (diff > 0 ? " plus" : diff < 0 ? " under" : " even") : "");

  const { text: scoreLabelText, cls: scoreLabelCls } = scoreLabel(s.score, h.par);
  const gir = computeGIR(s, h);

  return (
    <>
      <style>{SCORECARD_CSS}</style>
      <div className="sc-shell">
        <div className="sc-course-header">
          <div className="sc-course-name">{courseName}</div>
          <div className="sc-course-meta">
            <span className="sc-tee-badge">
              <span className="sc-tee-dot" style={{ background: teeColor, border: teeColor === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
              {teeName} Tees
            </span>
            {tee.rating && <span>Rating {tee.rating}</span>}
            {tee.slope && <><span style={{ color: "rgba(255,255,255,0.09)" }}>·</span><span>Slope {tee.slope}</span></>}
          </div>
        </div>

        <div className="sc-summary-strip">
          <div className="sc-stat"><div className="sc-stat-label">Score</div><div className="sc-stat-val">{played.length ? totalScore : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">vs Par</div><div className={vpCls}>{vpText}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">Putts</div><div className="sc-stat-val">{played.filter(s => s.putts !== null).length ? totalPutts : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">GIR</div><div className="sc-stat-val">{girPlayed ? `${girCount}/${girPlayed}` : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">FIR</div><div className="sc-stat-val">{firPlayed ? `${firCount}/${firPlayed}` : "—"}</div></div>
        </div>

        <div className="sc-pips">
          {holes.map((_, i) => (
            <div key={i} className={pipClass(holeState, holes, i, cur)} onClick={() => goTo(i)}>{i + 1}</div>
          ))}
        </div>

        <div className="sc-hole-card" key={cardKey}>
          <div className="sc-hole-header">
            <div className="sc-hole-num">
              <div className="sc-hole-num-label">Hole</div>
              <div className="sc-hole-num-val">{cur + 1}</div>
            </div>
            <div className="sc-hole-stats">
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Yards</div><div className="sc-hole-stat-val">{h.yards || "—"}</div></div>
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Par</div><div className="sc-hole-stat-val par">{h.par}</div></div>
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Hcp</div><div className="sc-hole-stat-val">{h.hcp || "—"}</div></div>
            </div>
          </div>

          <div className="sc-hole-body">
            <div>
              <span className="sc-section-label">Your Score</span>
              <div className="sc-score-row">
                <button className="sc-score-btn" onClick={() => updateCur({ score: s.score === null ? h.par : Math.max(1, s.score - 1) })}>−</button>
                <div className="sc-score-display">
                  <div className={`sc-score-num${scoreLabelCls ? " " + scoreLabelCls : ""}`}>{s.score === null ? "—" : s.score}</div>
                  <div className={`sc-score-lbl${scoreLabelCls ? " " + scoreLabelCls : ""}`}>{scoreLabelText}</div>
                </div>
                <button className="sc-score-btn" onClick={() => updateCur({ score: s.score === null ? h.par : Math.min(20, s.score + 1) })}>+</button>
              </div>
            </div>

            <div className={h.par === 3 ? "sc-fairway-dimmed" : ""}>
              <span className="sc-section-label">Tee Shot</span>
              <div className="sc-fw-compass">
                <button className={`sc-fw-arrow sc-fw-long${s.fairway === "long" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "long" ? null : "long" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="20,6 36,30 4,30" /></svg>
                  <span className="fw-lbl">Long</span>
                </button>
                <button className={`sc-fw-arrow sc-fw-left${s.fairway === "left" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "left" ? null : "left" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="6,20 30,4 30,36" /></svg>
                  <span className="fw-lbl">Left</span>
                </button>
                <button className={`sc-fw-fairway-btn${s.fairway === "fairway" ? " fairway-hit" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "fairway" ? null : "fairway" })}>
                  ✓ Fairway
                </button>
                <button className={`sc-fw-arrow sc-fw-right${s.fairway === "right" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "right" ? null : "right" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="34,20 10,4 10,36" /></svg>
                  <span className="fw-lbl">Right</span>
                </button>
                <button className={`sc-fw-arrow sc-fw-short${s.fairway === "short" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "short" ? null : "short" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="20,34 4,10 36,10" /></svg>
                  <span className="fw-lbl">Short</span>
                </button>
              </div>
            </div>

            <div>
              <span className="sc-section-label">Putts</span>
              <div className="sc-putts-row">
                {[1, 2, 3, 4, 0].map(p => (
                  <button key={p} className={`sc-putt-btn${s.putts === p ? " active" : ""}`} onClick={() => updateCur({ putts: s.putts === p ? null : p })}>{p}</button>
                ))}
              </div>
            </div>

            <div className="sc-gir-row">
              <span className="sc-gir-label">Green in Regulation (GIR)</span>
              <span className={`sc-gir-badge ${gir === null ? "sc-gir-no" : gir ? "sc-gir-yes" : "sc-gir-no"}`}>
                {gir === null ? "—" : gir ? "✓ Yes" : "✗ No"}
              </span>
            </div>

            <div className="sc-hole-nav">
              {cur > 0 && <button className="sc-nav-back" onClick={goBack}>← Back</button>}
              <button className="sc-nav-next" onClick={goNext}
                style={{ background: s.score !== null ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.08)", color: s.score !== null ? "var(--green-deep)" : "rgba(255,255,255,0.3)" }}>
                {cur === holes.length - 1 ? "Finish Round ✓" : "Next Hole →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// ---- 4. Round Summary ----
function RoundSummary({ courseData, holes, holeState, onSave, onBackToScorecard }) {
  const [saved, setSaved] = useState(false);
  const tee = courseData._tee || {};
  const courseName = courseData.name || courseData.club_name || "Unknown Course";

  const played = holeState.filter(s => s.score !== null);
  const totalScore = played.reduce((a, s) => a + s.score, 0);
  const totalPar = holeState.reduce((a, s, i) => s.score !== null ? a + holes[i].par : a, 0);
  const vsPar = totalScore - totalPar;
  const totalPutts = played.filter(s => s.putts !== null).reduce((a, s) => a + s.putts, 0);
  const girCount = holes.filter((_, i) => computeGIR(holeState[i], holes[i]) === true).length;
  const girDenom = holeState.filter((s, i) => s.score !== null && s.putts !== null).length;
  const firCount = holeState.filter((s, i) => holes[i].par !== 3 && s.fairway === "fairway").length;
  const firDenom = holeState.filter((s, i) => holes[i].par !== 3 && s.score !== null).length;

  const breakdown = { eagles: 0, birdies: 0, pars: 0, bogeys: 0, doubles: 0, triples: 0, worse: 0 };
  holeState.forEach((s, i) => {
    if (s.score === null) return;
    const d = s.score - holes[i].par;
    if (d <= -2) breakdown.eagles++;
    else if (d === -1) breakdown.birdies++;
    else if (d === 0)  breakdown.pars++;
    else if (d === 1)  breakdown.bogeys++;
    else if (d === 2)  breakdown.doubles++;
    else if (d === 3)  breakdown.triples++;
    else breakdown.worse++;
  });

  const vsParStr = vsPar === 0 ? "Even" : (vsPar > 0 ? "+" : "") + vsPar;
  const vsParColor = vsPar > 0 ? "#e07b5a" : vsPar < 0 ? "#4caf7d" : "var(--gold)";

  function handleSave() {
    const today = new Date().toISOString().split("T")[0];
    const roundData = {
      id: Date.now(),
      date: today,
      course: { name: courseName, rating: tee.rating, slope: tee.slope },
      tees: { name: tee.name, color: tee.color },
      holes: holeState.map((s, i) => ({
        number: i + 1, par: holes[i].par, yards: holes[i].yards, hcp: holes[i].hcp,
        score: s.score, putts: s.putts, fairway: s.fairway,
        gir: computeGIR(s, holes[i]),
        fir: holes[i].par !== 3 ? s.fairway === "fairway" : null,
      })),
      summary: {
        total: totalScore, vsPar, putts: totalPutts,
        gir: girDenom > 0 ? `${girCount}/${girDenom}` : null,
        fir: firDenom > 0 ? `${firCount}/${firDenom}` : null,
        holesPlayed: played.length, ...breakdown,
      },
    };
    try {
      const existing = JSON.parse(localStorage.getItem("golfiq_rounds") || "[]");
      existing.push(roundData);
      localStorage.setItem("golfiq_rounds", JSON.stringify(existing));
    } catch {}
    setSaved(true);
    onSave();
  }

  if (saved) {
    return (
      <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards", padding: "2.5rem 0" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>⛳</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Round Saved!</h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.6" }}>
          Every round teaches you something. Keep showing up and the scores will follow.
        </p>
      </div>
    );
  }

  const statRow = (label, val, sub) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.65rem 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
      <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        <span style={{ fontSize: "1rem", color: "var(--cream)", fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" }}>{val}</span>
        {sub && <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.4)", marginLeft: "0.4rem" }}>{sub}</span>}
      </div>
    </div>
  );

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.3rem" }}>
          Round <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Summary</em>
        </h2>
        <div style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>
          {courseName} · {tee.name} Tees
        </div>
      </div>

      <div style={{ background: "rgba(23,42,28,0.9)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "1.5rem 1.25rem", marginBottom: "1.25rem", textAlign: "center" }}>
        <div style={{ fontSize: "0.62rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", marginBottom: "0.3rem", fontFamily: "var(--font-body)" }}>Total Score</div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: "4rem", fontWeight: "600", color: "var(--cream)", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{played.length ? totalScore : "—"}</div>
        <div style={{ fontSize: "1.3rem", color: vsParColor, fontFamily: "var(--font-display)", marginTop: "0.3rem", fontVariantNumeric: "tabular-nums" }}>{played.length ? vsParStr : ""}</div>
        <div style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginTop: "0.25rem" }}>{played.length} of {holes.length} holes</div>
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "0 1rem 0.25rem", marginBottom: "1.25rem" }}>
        {statRow("Total Putts", played.filter(s => s.putts !== null).length ? totalPutts : "—")}
        {statRow("Greens in Regulation", girDenom ? `${girCount}/${girDenom}` : "—", girDenom ? `${Math.round(girCount/girDenom*100)}%` : "")}
        {statRow("Fairways in Regulation", firDenom ? `${firCount}/${firDenom}` : "—", firDenom ? `${Math.round(firCount/firDenom*100)}%` : "")}
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1rem 1.1rem", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.875rem" }}>Score Breakdown</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {[
            { label: "Eagle+", count: breakdown.eagles, color: "#f5c842" },
            { label: "Birdie", count: breakdown.birdies, color: "#4caf7d" },
            { label: "Par", count: breakdown.pars, color: "var(--cream)" },
            { label: "Bogey", count: breakdown.bogeys, color: "#e07b5a" },
            { label: "Double", count: breakdown.doubles, color: "#c0392b" },
            { label: "Triple+", count: breakdown.triples + breakdown.worse, color: "#c0392b" },
          ].filter(item => item.count > 0).map(item => (
            <div key={item.label} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "0.4rem 0.75rem" }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: item.color, fontVariantNumeric: "tabular-nums" }}>{item.count}</span>
              <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>{item.label}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <button onClick={handleSave}
          style={{ width: "100%", padding: "0.95rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "10px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.04em" }}>
          Save Round ⛳
        </button>
        <button onClick={onBackToScorecard}
          style={{ width: "100%", padding: "0.75rem", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>
          ← Back to Scorecard
        </button>
      </div>
    </div>
  );
}

// ---- Main RoundCheckIn orchestrator ----
function RoundCheckIn({ plan, onBack, onComplete }) {
  const [roundStep, setRoundStep] = useState("search");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [finishedData, setFinishedData] = useState(null);

  function handleCourseSelected(course) { setSelectedCourse(course); setRoundStep("tee"); }
  function handleTeeSelected(courseWithTee) { setSelectedCourse(courseWithTee); setRoundStep("scorecard"); }
  function handleFinishRound(data) { setFinishedData(data); setRoundStep("summary"); }
  function handleSaved() { setTimeout(() => onComplete ? onComplete() : onBack(), 1800); }

  if (roundStep === "search") return <CourseSearch onCourseSelected={handleCourseSelected} />;
  if (roundStep === "tee") return <TeeSelector course={selectedCourse} onTeeSelected={handleTeeSelected} onBack={() => setRoundStep("search")} />;
  if (roundStep === "scorecard") return <HoleScorecardScreen courseData={selectedCourse} onFinishRound={handleFinishRound} onBack={() => setRoundStep("tee")} />;
  if (roundStep === "summary") return <RoundSummary courseData={finishedData.courseData} holes={finishedData.holes} holeState={finishedData.holeState} onSave={handleSaved} onBackToScorecard={() => setRoundStep("scorecard")} />;
  return null;
}

// ============================================================
//  PHASE 7: PROGRESS SCREEN (reads from golfiq_rounds)
// ============================================================

function ProgressScreen({ onTabChange }) {
  const [rounds, setRounds] = useState([]);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("golfiq_rounds");
      if (raw) setRounds(JSON.parse(raw));
    } catch {}
  }, []);

  if (rounds.length === 0) {
    return (
      <div style={{ animation: "fadeSlideIn 0.35s ease forwards", textAlign: "center", padding: "3rem 1rem" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1.25rem" }}>📊</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Progress Tracking</h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.7", maxWidth: "340px", margin: "0 auto 2rem" }}>
          Log a round to start tracking your scores, stats, and improvement over time.
        </p>
        {onTabChange && (
          <button onClick={() => onTabChange("round")}
            style={{ padding: "0.875rem 2rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.04em" }}>
            Log Your First Round ⛳
          </button>
        )}
      </div>
    );
  }

  const played = rounds.filter(r => r.summary && r.summary.total);
  const scores = played.map(r => r.summary.total);
  const vsParArr = played.map(r => r.summary.vsPar).filter(v => v !== undefined && v !== null);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const bestScore = scores.length ? Math.min(...scores) : null;
  const avgVsPar = vsParArr.length ? (vsParArr.reduce((a, b) => a + b, 0) / vsParArr.length).toFixed(1) : null;

  let totalGIRNum = 0, totalGIRDen = 0;
  rounds.forEach(r => {
    const gir = r.summary?.gir;
    if (gir && typeof gir === "string" && gir.includes("/")) {
      const [n, d] = gir.split("/").map(Number);
      totalGIRNum += n || 0; totalGIRDen += d || 0;
    }
  });
  const girRate = totalGIRDen > 0 ? Math.round(totalGIRNum / totalGIRDen * 100) : null;

  let totalFIRNum = 0, totalFIRDen = 0;
  rounds.forEach(r => {
    const fir = r.summary?.fir;
    if (fir && typeof fir === "string" && fir.includes("/")) {
      const [n, d] = fir.split("/").map(Number);
      totalFIRNum += n || 0; totalFIRDen += d || 0;
    }
  });
  const firRate = totalFIRDen > 0 ? Math.round(totalFIRNum / totalFIRDen * 100) : null;

  const statCard = (icon, label, val) => (
    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1rem 1.1rem", flex: 1, minWidth: "calc(50% - 0.4rem)" }}>
      <div style={{ fontSize: "1.1rem", marginBottom: "0.3rem" }}>{icon}</div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums", marginBottom: "0.1rem" }}>{val ?? "—"}</div>
      <div style={{ fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)" }}>{label}</div>
    </div>
  );

  const recentRounds = [...rounds].reverse().slice(0, 8);
  const vsParColor = (vp) => vp > 0 ? "#e07b5a" : vp < 0 ? "#4caf7d" : "var(--gold)";

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
        Your <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Progress</em>
      </h2>
      <p style={{ color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", fontSize: "0.8rem", marginBottom: "1.5rem" }}>
        {rounds.length} round{rounds.length !== 1 ? "s" : ""} logged
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1.5rem" }}>
        {statCard("⛳", "Avg Score", avgScore)}
        {statCard("🏆", "Best Round", bestScore)}
        {statCard("📊", "Avg vs Par", avgVsPar !== null ? (parseFloat(avgVsPar) >= 0 ? "+" : "") + avgVsPar : null)}
        {statCard("🎯", "GIR Rate", girRate !== null ? girRate + "%" : null)}
        {statCard("🏌️", "FIR Rate", firRate !== null ? firRate + "%" : null)}
        {statCard("📋", "Rounds", rounds.length)}
      </div>

      <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Recent Rounds</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {recentRounds.map((r, i) => {
          const vp = r.summary?.vsPar;
          const vpStr = vp === 0 ? "E" : vp > 0 ? "+" + vp : String(vp);
          return (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontWeight: "500", marginBottom: "0.15rem" }}>{r.course?.name || "Unknown Course"}</div>
                <div style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)" }}>{r.date}{r.tees?.name ? ` · ${r.tees.name} Tees` : ""}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums" }}>{r.summary?.total ?? "—"}</div>
                {vp !== null && vp !== undefined && <div style={{ fontSize: "0.75rem", color: vsParColor(vp), fontVariantNumeric: "tabular-nums", fontWeight: "600" }}>{vpStr}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {onTabChange && (
        <button onClick={() => onTabChange("round")}
          style={{ width: "100%", marginTop: "1.25rem", padding: "0.875rem", background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", fontWeight: "600", cursor: "pointer", letterSpacing: "0.04em" }}>
          + Log Another Round
        </button>
      )}
    </div>
  );
}

// ============================================================
//  PHASE 5: PROFILE SCREEN
// ============================================================

function ProfileScreen({ user, onSignOut }) {
  const [editing, setEditing] = useState(false);
  const [nameValue, setNameValue] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  async function handleSaveName() {
    if (!nameValue.trim()) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateUserAttributes({ userAttributes: { given_name: nameValue.trim() } });
      setSaveMsg("Saved!");
      setEditing(false);
    } catch (e) {
      setSaveMsg("Error saving. Please try again.");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(null), 3000);
    }
  }

  const sectionStyle = {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px",
    padding: "1.25rem 1.25rem",
    marginBottom: "1rem",
  };
  const labelStyle = { fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem", display: "block" };
  const valueStyle = { fontSize: "0.95rem", color: "var(--cream)", fontFamily: "var(--font-body)" };
  const rowStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" };

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      {/* Avatar / name header */}
      <div style={{ textAlign: "center", paddingBottom: "1.75rem", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: "1.5rem" }}>
        <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.875rem", fontSize: "1.6rem", color: "var(--green-deep)", fontFamily: "var(--font-display)", fontWeight: "700" }}>
          {(user?.name || user?.email || "?")[0].toUpperCase()}
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: "1.35rem", color: "var(--cream)", marginBottom: "0.25rem" }}>{user?.name || "—"}</div>
        <div style={{ fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{user?.email}</div>
      </div>

      {/* Account info section */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Account Info</span>
        <div style={{ ...rowStyle, marginBottom: "0.875rem" }}>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>Name</div>
            {editing ? (
              <input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "6px", padding: "0.4rem 0.65rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", outline: "none", width: "180px" }}
                autoFocus
              />
            ) : (
              <div style={valueStyle}>{user?.name || "—"}</div>
            )}
          </div>
          {editing ? (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button onClick={handleSaveName} disabled={saving} style={{ fontSize: "0.75rem", padding: "0.4rem 0.875rem", background: "var(--gold)", border: "none", borderRadius: "6px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer" }}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button onClick={() => { setEditing(false); setNameValue(user?.name || ""); }} style={{ fontSize: "0.75rem", padding: "0.4rem 0.875rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "6px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} style={{ fontSize: "0.75rem", padding: "0.35rem 0.875rem", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>
              Edit
            </button>
          )}
        </div>
        {saveMsg && <div style={{ fontSize: "0.78rem", color: saveMsg === "Saved!" ? "#7ecba1" : "#eb8f7a", fontFamily: "var(--font-body)", marginTop: "0.5rem" }}>{saveMsg}</div>}

        <div>
          <div style={{ fontSize: "0.7rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>Email</div>
          <div style={valueStyle}>{user?.email || "—"}</div>
        </div>
      </div>

      {/* Subscription section */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Subscription</span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
          <div style={{ fontSize: "0.8rem", background: "rgba(196,160,80,0.12)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "4px", padding: "0.2rem 0.65rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Free Plan</div>
        </div>
        <p style={{ fontSize: "0.82rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>
          Upgrade options — including unlimited rounds, advanced analytics, and custom coaching — are coming soon.
        </p>
      </div>

      {/* Sign out */}
      <button onClick={onSignOut} style={{ width: "100%", padding: "0.875rem", background: "transparent", border: "1px solid rgba(240,232,216,0.12)", borderRadius: "10px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", letterSpacing: "0.05em", marginTop: "0.5rem", transition: "border-color 0.18s, color 0.18s" }}
        onMouseEnter={(e) => { e.target.style.borderColor = "rgba(240,232,216,0.25)"; e.target.style.color = "rgba(240,232,216,0.7)"; }}
        onMouseLeave={(e) => { e.target.style.borderColor = "rgba(240,232,216,0.12)"; e.target.style.color = "rgba(240,232,216,0.45)"; }}>
        Sign Out
      </button>
    </div>
  );
}

// ============================================================
//  AVAILABILITY MODAL
// ============================================================

function AvailabilityModal({ answers, onClose, onRegenerate }) {
  const daysOptions = ["1 day per week","2 days per week","3 days per week","4–5 days per week","6–7 days per week (very committed)"];
  const timeOptions = ["15–30 minutes","30–60 minutes","1–2 hours","2+ hours"];

  const [days, setDays] = useState(answers.q2_days || "");
  const [time, setTime] = useState(answers.q2_time || "");
  const [loading, setLoading] = useState(false);

  const chipStyle = (active) => ({
    padding: "0.5rem 1rem", borderRadius: "20px",
    border: active ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)",
    background: active ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)",
    color: active ? "var(--gold)" : "var(--cream-dim)",
    fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.18s ease",
  });

  const changed = days !== answers.q2_days || time !== answers.q2_time;

  async function handleRegenerate() {
    if (!days || !time || !changed) return;
    setLoading(true);
    await onRegenerate({ ...answers, q2_days: days, q2_time: time });
    setLoading(false);
  }

  return (
    <div style={{
      position: "fixed", inset: 0, zIndex: 200,
      background: "rgba(0,0,0,0.65)", backdropFilter: "blur(4px)",
      display: "flex", alignItems: "center", justifyContent: "center", padding: "1.5rem",
    }} onClick={onClose}>
      <div style={{
        background: "#1a2e20", border: "1px solid rgba(255,255,255,0.1)",
        borderRadius: "16px", padding: "2rem", width: "100%", maxWidth: "460px",
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
        animation: "fadeSlideIn 0.25s ease forwards",
      }} onClick={e => e.stopPropagation()}>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
          Update <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Availability</em>
        </h3>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.82rem", lineHeight: "1.5", marginBottom: "1.75rem" }}>
          Change your practice days or session length and we'll regenerate your plan.
        </p>

        <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Days per week</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
          {daysOptions.map(o => (
            <button key={o} style={chipStyle(days === o)} onClick={() => setDays(o)}>{o}</button>
          ))}
        </div>

        <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Time per session</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "2rem" }}>
          {timeOptions.map(o => (
            <button key={o} style={chipStyle(time === o)} onClick={() => setTime(o)}>{o}</button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button onClick={onClose} style={{ flex: 1, padding: "0.875rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>
            Cancel
          </button>
          <button onClick={handleRegenerate} disabled={!days || !time || !changed || loading}
            style={{
              flex: 2, padding: "0.875rem",
              background: days && time && changed && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
              border: "none", borderRadius: "8px",
              color: days && time && changed && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
              fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700",
              cursor: days && time && changed && !loading ? "pointer" : "not-allowed",
              letterSpacing: "0.04em",
            }}>
            {loading ? "Regenerating…" : "Regenerate Plan ✦"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
//  PHASE 6: AI COACH CHAT SCREEN
// ============================================================

function ChatScreen({ plan }) {
  const STORAGE_KEY = "golfiq_chat_history";
  const [messages, setMessages] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);

  // Persist to localStorage
  useEffect(() => {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(messages)); } catch {}
  }, [messages]);

  function buildSystemPrompt() {
    // Gather recent practice sessions & rounds for context
    let sessions = [];
    let rounds = [];
    try {
      const raw = localStorage.getItem("golfiq_practice_sessions");
      if (raw) sessions = JSON.parse(raw).slice(-10);
    } catch {}
    try {
      const raw = localStorage.getItem("golfiq_rounds");
      if (raw) rounds = JSON.parse(raw).slice(-10);
    } catch {}

    const planSummary = plan ? `
PLAYER SNAPSHOT: ${plan.snapshot?.headline || ""}
${plan.snapshot?.summary || ""}

TOP 3 PRIORITIES:
${(plan.priorities || []).map((p, i) => `${i+1}. ${p.area}: ${p.why}`).join("\n")}

PRACTICE SCHEDULE OVERVIEW: ${plan.schedule?.overview || ""}

MENTAL GAME THEME: ${plan.mental_game?.theme || ""} — ${plan.mental_game?.why || ""}

ROUND GOALS: ${(plan.round_goals?.process_goals || []).join(", ")}
One Thing This Month: ${plan.round_goals?.one_thing || ""}

ROADMAP: ${plan.roadmap?.philosophy || ""}
` : "No plan generated yet — user has not completed the assessment.";

    const sessionContext = sessions.length > 0
      ? `\nRECENT PRACTICE SESSIONS (last ${sessions.length}):\n` + sessions.map(s =>
          `- ${s.date}: ${s.location}, ${s.duration}, focused on ${(s.focus || []).join(", ")}. Feel: ${s.feel}. Wins: ${s.wins || "none noted"}. Struggles: ${s.struggles || "none noted"}.`
        ).join("\n")
      : "\nNo practice sessions logged yet.";

    const roundContext = rounds.length > 0
      ? `\nRECENT ROUNDS (last ${rounds.length}):\n` + rounds.map(r =>
          `- ${r.date}: ${r.course?.name || "unnamed course"} (${r.tees?.name || ""} tees), shot ${r.summary?.total ?? "?"}${r.summary?.vsPar !== undefined ? ` (${r.summary.vsPar >= 0 ? "+" : ""}${r.summary.vsPar})` : ""}${r.summary?.putts ? `, ${r.summary.putts} putts` : ""}${r.summary?.gir ? `, GIR: ${r.summary.gir}` : ""}${r.summary?.fir ? `, FIR: ${r.summary.fir}` : ""}.`
        ).join("\n")
      : "\nNo rounds logged yet.";

    return `You are an elite personal golf coach inside the GolfIQ app. You have the personality of a PGA Tour-level instructor: direct, encouraging, technically precise, and deeply practical. You believe in evidence-based improvement — real drills, real feedback, real results.

Your coaching philosophy:
- Short game improvements yield the fastest scoring gains. Prioritize around-the-green consistency.
- Swing mechanics changes take time. Never advise a wholesale rebuild right before competition.
- Mental game is 50% of scoring for mid-to-high handicappers. Help them manage expectations and emotions.
- Routine and repetition beat talent. Consistency > perfection.
- Always ask yourself: "What's the ONE thing that will help this player score lower this week?"

You have full access to this player's profile, plan, and logged sessions. Use this context to give hyper-personalized advice — reference their specific drills, struggles, and goals. Keep responses conversational, specific, and actionable. If they ask a question you can answer with their data, do it. If they're being too hard on themselves, challenge that. If they're slacking, hold them accountable with warmth.

Formatting: Keep responses to 2-4 short paragraphs. Use plain text — no markdown headers or bullet points unless listing drills/steps. Be warm but not sycophantic.

---
THIS PLAYER'S PLAN:
${planSummary}
${sessionContext}
${roundContext}
---

Remember: you are their coach, not a generic chatbot. Everything you say should feel like it was written specifically for this player's game.`;
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");

    const userMsg = { role: "user", content: text, ts: Date.now() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setLoading(true);

    try {
      const apiMessages = updated.map(m => ({ role: m.role, content: m.content }));
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": process.env.NEXT_PUBLIC_ANTHROPIC_API_KEY,
          "anthropic-version": "2023-06-01",
          "anthropic-dangerous-direct-browser-access": "true",
        },
        body: JSON.stringify({
          model: "claude-sonnet-4-5",
          max_tokens: 1024,
          system: buildSystemPrompt(),
          messages: apiMessages,
        }),
      });

      if (!response.ok) {
        const err = await response.json();
        throw new Error(err?.error?.message || "API error");
      }

      const data = await response.json();
      const reply = data.content.map(b => b.text || "").join("").trim();
      setMessages(prev => [...prev, { role: "assistant", content: reply, ts: Date.now() }]);
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: `Sorry, something went wrong: ${e.message}`, ts: Date.now(), error: true }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  const bubbleBase = {
    maxWidth: "82%", padding: "0.75rem 1rem", borderRadius: "12px",
    fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.6",
    wordBreak: "break-word", whiteSpace: "pre-wrap",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 14rem)", minHeight: "400px" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.25rem" }}>
          AI <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Coach</em>
        </h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem" }}>
          Ask anything about your game — drills, strategy, mental game, your plan.
        </p>
      </div>

      {/* Message area */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.875rem", paddingRight: "0.25rem", marginBottom: "1rem" }}>
        {messages.length === 0 && (
          <div style={{ textAlign: "center", padding: "2rem 0", animation: "fadeSlideIn 0.4s ease forwards" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>🏌️</div>
            <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", lineHeight: "1.6", maxWidth: "320px", margin: "0 auto 1.5rem" }}>
              Your coach is ready. Ask about your drills, your last round, your mental game — anything.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxWidth: "340px", margin: "0 auto" }}>
              {["What should I work on this week?", "Why am I still slicing my driver?", "How do I stop 3-putting?"].map(prompt => (
                <button key={prompt} onClick={() => { setInput(prompt); }}
                  style={{ padding: "0.6rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", textAlign: "left", transition: "all 0.18s ease" }}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
            {msg.role === "assistant" && (
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "rgba(196,160,80,0.15)", border: "1px solid rgba(196,160,80,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", marginRight: "0.5rem", flexShrink: 0, marginTop: "0.1rem" }}>
                🏌️
              </div>
            )}
            <div style={{
              ...bubbleBase,
              background: msg.role === "user" ? "rgba(196,160,80,0.12)" : "rgba(255,255,255,0.04)",
              border: msg.role === "user" ? "1px solid rgba(196,160,80,0.25)" : "1px solid rgba(255,255,255,0.08)",
              color: msg.error ? "#eb8f7a" : "var(--cream)",
              borderBottomRightRadius: msg.role === "user" ? "4px" : "12px",
              borderBottomLeftRadius: msg.role === "assistant" ? "4px" : "12px",
            }}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "rgba(196,160,80,0.15)", border: "1px solid rgba(196,160,80,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", flexShrink: 0 }}>🏌️</div>
            <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", borderBottomLeftRadius: "4px", padding: "0.75rem 1rem", display: "flex", gap: "4px", alignItems: "center" }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--gold)", opacity: 0.6, animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask your coach anything…"
          rows={1}
          style={{
            flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem",
            padding: "0.75rem 1rem", outline: "none", resize: "none", lineHeight: "1.5",
            maxHeight: "120px", overflowY: "auto",
          }}
        />
        <button onClick={sendMessage} disabled={!input.trim() || loading}
          style={{
            width: "42px", height: "42px", borderRadius: "10px", border: "none",
            background: input.trim() && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
            color: input.trim() && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
            cursor: input.trim() && !loading ? "pointer" : "not-allowed",
            fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0, transition: "all 0.18s ease",
          }}>
          ↑
        </button>
      </div>

      <style>{`
        @keyframes pulse { 0%, 100% { transform: scale(0.8); opacity: 0.4; } 50% { transform: scale(1.2); opacity: 1; } }
      `}</style>
    </div>
  );
}

// ============================================================
//  PHASE 5: BOTTOM NAV BAR
// ============================================================

function BottomNav({ activeTab, onTabChange }) {
  const tabs = [
    { id: "plan", icon: "📋", label: "My Plan" },
    { id: "practice", icon: "🏋️", label: "Practice" },
    { id: "round", icon: "⛳", label: "Round" },
    { id: "chat", icon: "💬", label: "Coach" },
    { id: "progress", icon: "📊", label: "Progress" },
    { id: "profile", icon: "👤", label: "Profile" },
  ];

  return (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: "rgba(10,20,13,0.97)", backdropFilter: "blur(12px)",
      borderTop: "1px solid rgba(255,255,255,0.08)",
      display: "flex", alignItems: "stretch",
      zIndex: 100, paddingBottom: "env(safe-area-inset-bottom, 0)",
    }}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button key={tab.id} onClick={() => onTabChange(tab.id)}
            style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              padding: "0.75rem 0.25rem 0.875rem", background: "transparent", border: "none", cursor: "pointer",
              gap: "0.3rem", transition: "all 0.18s ease",
            }}>
            <span style={{ fontSize: "1.2rem", lineHeight: 1 }}>{tab.icon}</span>
            <span style={{
              fontFamily: "var(--font-body)", fontSize: "0.65rem", letterSpacing: "0.06em",
              textTransform: "uppercase", fontWeight: active ? "600" : "400",
              color: active ? "var(--gold)" : "rgba(240,232,216,0.35)",
              transition: "color 0.18s ease",
            }}>
              {tab.label}
            </span>
            {active && (
              <div style={{ position: "absolute", bottom: 0, width: "24px", height: "2px", background: "var(--gold)", borderRadius: "1px" }} />
            )}
          </button>
        );
      })}
    </div>
  );
}

// ============================================================
//  MAIN APP
// ============================================================

export default function GolfQuiz() {
  const { user, signOut } = useAuth();
  const [stage, setStage] = useState(() => {
    try { return localStorage.getItem("golfiq_stage") || "landing"; } catch { return "landing"; }
  });
  const [answers, setAnswers] = useState(() => {
    try { const s = localStorage.getItem("golfiq_answers"); return s ? JSON.parse(s) : {}; } catch { return {}; }
  });
  const [qIndex, setQIndex] = useState(0);
  const [plan, setPlan] = useState(() => {
    try { const s = localStorage.getItem("golfiq_plan"); return s ? JSON.parse(s) : null; } catch { return null; }
  });
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("plan");
  const [showAvailability, setShowAvailability] = useState(false);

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
      setActiveTab("plan");
      try {
        localStorage.setItem("golfiq_plan", JSON.stringify(result));
        localStorage.setItem("golfiq_answers", JSON.stringify(answers));
        localStorage.setItem("golfiq_stage", "plan");
      } catch {}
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
    setActiveTab("plan");
    try {
      localStorage.removeItem("golfiq_plan");
      localStorage.removeItem("golfiq_answers");
      localStorage.removeItem("golfiq_stage");
    } catch {}
  };

  const handleRegenerate = async (updatedAnswers) => {
    setAnswers(updatedAnswers);
    setShowAvailability(false);
    setStage("loading");
    setError(null);
    try {
      const result = await generatePlan(updatedAnswers);
      setPlan(result);
      setStage("plan");
      setActiveTab("plan");
      try {
        localStorage.setItem("golfiq_plan", JSON.stringify(result));
        localStorage.setItem("golfiq_answers", JSON.stringify(updatedAnswers));
        localStorage.setItem("golfiq_stage", "plan");
      } catch {}
    } catch (e) {
      setError(e.message || "Something went wrong regenerating your plan.");
      setStage("plan");
    }
  };

  const showNav = stage === "plan";
  const showProgress = ["quiz1", "setup", "quiz2", "review"].includes(stage);
  const widePlan = stage === "plan" && activeTab === "plan";

  // Tab label for header
  const tabLabel = {
    plan: "Your Improvement Plan",
    practice: "Log Practice",
    round: "Log a Round",
    chat: "AI Coach",
    progress: "Progress",
    profile: "Profile",
  };

  return (
    <AuthGate>
      <>
        <style>{`
          @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,500;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
          :root {
            --green-deep: #0f1f13; --green-mid: #172a1c; --green-light: #1e3825;
            --gold: #c4a050; --gold-dim: #a8873e;
            --cream: #f0e8d8; --cream-dim: rgba(240,232,216,0.55);
            --font-display: 'Playfair Display', Georgia, serif;
            --font-body: 'DM Sans', sans-serif;
            --gold-soft: rgba(196,160,80,0.13); --gold-ring: rgba(196,160,80,0.35);
            --cream-muted: rgba(240,232,216,0.28); --bg-card: rgba(255,255,255,0.04);
            --bg-card-b: rgba(255,255,255,0.07); --border: rgba(255,255,255,0.09);
            --birdie: #4caf7d; --eagle: #f5c842; --bogey: #e07b5a; --double: #c0392b;
          }
          * { box-sizing: border-box; margin: 0; padding: 0; }
          body { background: var(--green-deep); min-height: 100vh; font-family: var(--font-body); }
          @keyframes fadeSlideIn { from { opacity: 0; transform: translateY(14px); } to { opacity: 1; transform: translateY(0); } }
          @keyframes spin { to { transform: rotate(360deg); } }
          ::-webkit-scrollbar { width: 4px; }
          ::-webkit-scrollbar-track { background: transparent; }
          ::-webkit-scrollbar-thumb { background: rgba(196,160,80,0.3); border-radius: 2px; }
          textarea:focus, input:focus { border-color: rgba(196,160,80,0.4) !important; box-shadow: 0 0 0 2px rgba(196,160,80,0.1); }
        `}</style>

        <div style={{
          minHeight: "100vh",
          background: "radial-gradient(ellipse at 20% 0%, #1a3320 0%, var(--green-deep) 60%)",
          display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "flex-start",
          padding: `0 1rem ${showNav ? "5.5rem" : "3rem"}`,
        }}>

          {/* Header */}
          <div style={{ width: "100%", maxWidth: widePlan ? "760px" : "640px", display: "flex", alignItems: "center", justifyContent: "space-between", padding: "1.5rem 0 1rem", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: "2.5rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--cream)", letterSpacing: "-0.01em" }}>
              Golf<span style={{ color: "var(--gold)" }}>IQ</span>
            </span>
            <div style={{ display: "flex", alignItems: "center", gap: "1rem" }}>
              <span style={{ fontSize: "0.7rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>
                {showNav ? tabLabel[activeTab] : stage === "plan" ? "Your Improvement Plan" : "Improvement Planner"}
              </span>
              {user && showNav && (
                <button onClick={() => setActiveTab("profile")} style={{ fontSize: "0.7rem", color: "rgba(240,232,216,0.35)", fontFamily: "var(--font-body)", background: "transparent", border: "none", cursor: "pointer", letterSpacing: "0.05em" }}>
                  {user.name || user.email}
                </button>
              )}
            </div>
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

            {/* PLAN STAGE — tabs switch content */}
            {stage === "plan" && plan && (
              <>
                {activeTab === "plan" && <PlanResults plan={plan} onRetake={handleRetake} onUpdateAvailability={() => setShowAvailability(true)} />}
                {activeTab === "practice" && <PracticeCheckIn plan={plan} onBack={() => setActiveTab("plan")} onComplete={() => setActiveTab("plan")} />}
                {activeTab === "round" && <RoundCheckIn plan={plan} onBack={() => setActiveTab("plan")} onComplete={() => setActiveTab("progress")} />}
                {activeTab === "chat" && <ChatScreen plan={plan} />}
                {activeTab === "progress" && <ProgressScreen onTabChange={setActiveTab} />}
                {activeTab === "profile" && <ProfileScreen user={user} onSignOut={signOut} />}
              </>
            )}
          </div>

          <div style={{ marginTop: "2rem", fontSize: "0.7rem", color: "rgba(240,232,216,0.25)", fontFamily: "var(--font-body)", letterSpacing: "0.08em", textTransform: "uppercase" }}>
            {stage === "plan" ? "Phase 6 MVP · GolfIQ" : "Phase 3 MVP · GolfIQ"}
          </div>
        </div>

        {/* Bottom nav — only shows after plan is generated */}
        {showNav && <BottomNav activeTab={activeTab} onTabChange={setActiveTab} />}

        {/* Availability modal */}
        {showAvailability && (
          <AvailabilityModal
            answers={answers}
            onClose={() => setShowAvailability(false)}
            onRegenerate={handleRegenerate}
          />
        )}
      </>
    </AuthGate>
  );
}