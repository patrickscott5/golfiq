

export const QUIZ_1 = {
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

export const QUIZ_SETUP = {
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

export const QUIZ_2 = {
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

export const ALL_QUESTIONS_Q1 = QUIZ_1.sections.flatMap((s) => s.questions);

export const ALL_QUESTIONS_QS = QUIZ_SETUP.sections.flatMap((s) => s.questions);

export const ALL_QUESTIONS_Q2 = QUIZ_2.sections.flatMap((s) => s.questions);

// ── Current quiz: one 10-question pass. The older three-part quiz above stays as the source of
// every question's wording and options; existing golfers' answers to it still feed their plans.
const BY_ID = Object.fromEntries([...ALL_QUESTIONS_Q1, ...ALL_QUESTIONS_QS, ...ALL_QUESTIONS_Q2].map((q) => [q.id, q]));
const pick = (ids) => ids.map((id) => BY_ID[id]);

export const QUIZ = {
  title: "Your Golf Plan",
  subtitle: "10 quick questions about your game, your goals and your practice. About 2 minutes.",
  icon: "⛳",
  sections: [
    { label: "Your game", questions: pick(["q1_handicap", "q1_weaknesses", "q1_strengths", "q1_ballflight", "q1_mental"]) },
    { label: "Your goals", questions: pick(["q2_primarygoal", "q2_timeframe"]) },
    { label: "Your practice", questions: pick(["q2_days", "q2_time", "q2_access"]) },
  ],
};
export const ALL_QUESTIONS = QUIZ.sections.flatMap((s) => s.questions);

// Optional details that live in Profile instead of the quiz.
export const PROFILE_GROUPS = [
  { label: "Your body", hint: "So sessions don't ask more of your body than it can give.", questions: pick(["qs_limitations", "qs_age", "qs_swingvolume"]) },
  { label: "Your bag", hint: "So drills use clubs you actually carry.", questions: pick(["qs_bagcomplete", "qs_wedges", "qs_tech"]) },
  { label: "How you learn", hint: "So your coach explains things the way that works for you.", questions: pick(["q2_learning", "q2_coachingstyle"]) },
];
