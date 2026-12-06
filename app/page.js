"use client";
import { useState, useEffect } from "react";
import AuthGate from "@/components/AuthGate";
import { useAuth } from "@/context/AuthContext";
import { ChatScreen } from "@/components/coach/ChatScreen";
import { BottomNav } from "@/components/nav/BottomNav";
import { HomeScreen } from "@/components/home/HomeScreen";
import { PlanResults } from "@/components/plan/PlanResults";
import { PracticeCheckIn } from "@/components/practice/PracticeCheckIn";
import { PracticeSession } from "@/components/practice/PracticeSession";
import { AvailabilityModal } from "@/components/profile/AvailabilityModal";
import { ProfileScreen } from "@/components/profile/ProfileScreen";
import { ProgressScreen } from "@/components/progress/ProgressScreen";
import { ProgressBar } from "@/components/quiz/QuizControls";
import { IntroScreen, LoadingScreen, QuizScreen, ReviewScreen } from "@/components/quiz/QuizScreens";
import { RoundCheckIn } from "@/components/round/RoundCheckIn";
import { generatePlan } from "@/lib/planGeneration";
import { ALL_QUESTIONS_Q1, ALL_QUESTIONS_Q2, ALL_QUESTIONS_QS, QUIZ_1, QUIZ_2, QUIZ_SETUP } from "@/lib/quizData";
import { getActivePlan, migrateLocalPlan, retireActivePlans, savePlan } from "@/lib/db";

export default function GolfQuiz() {
  const { user, signOut } = useAuth();
  // "booting" until the golfer's saved plan has been looked up in their account.
  const [stage, setStage] = useState("booting");
  const [answers, setAnswers] = useState({});
  const [qIndex, setQIndex] = useState(0);
  const [plan, setPlan] = useState(null);
  const [bootError, setBootError] = useState(false);
  const [planSaveError, setPlanSaveError] = useState(null);

  // Once signed in: move any plan saved in this browser into the account, then load the active plan.
  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    (async () => {
      try {
        await migrateLocalPlan();
        const active = await getActivePlan();
        if (cancelled) return;
        if (active?.plan) {
          setPlan(active.plan);
          setAnswers(active.answers || {});
          setStage("plan");
        } else {
          setStage("landing");
        }
      } catch (e) {
        if (!cancelled) setBootError(true);
      }
    })();
    return () => { cancelled = true; };
  }, [user]);

  async function persistPlan(newPlan, newAnswers) {
    setPlanSaveError(null);
    try {
      await savePlan(newPlan, newAnswers);
    } catch (e) {
      setPlanSaveError("Your plan was created but couldn't be saved to your account. It will be lost if you sign out — check your connection and regenerate it.");
    }
  }
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState("home");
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
      await persistPlan(result, answers);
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
    // The old plan is archived, not deleted, so the coach can still see how things have changed.
    retireActivePlans().catch(() => {});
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
      await persistPlan(result, updatedAnswers);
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
    home: "Today",
    session: "Practice Session",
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

            {stage === "booting" && (
              <div style={{ textAlign: "center", padding: "3rem 0", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem" }}>
                {bootError ? (
                  <>
                    <p style={{ marginBottom: "1.25rem" }}>Couldn&apos;t load your plan. Check your connection.</p>
                    <button onClick={() => window.location.reload()} style={{ padding: "0.75rem 2rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700", cursor: "pointer" }}>
                      Try again
                    </button>
                  </>
                ) : "Loading your plan…"}
              </div>
            )}

            {/* LANDING */}
            {stage === "landing" && (
              <div style={{ textAlign: "center", animation: "fadeSlideIn 0.5s ease forwards" }}>
                <div style={{ display: "inline-block", fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "4px", padding: "0.3rem 0.9rem", marginBottom: "1.75rem", fontFamily: "var(--font-body)" }}>AI-Powered Golf Coaching</div>
                <h1 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(2rem, 5vw, 2.8rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.2", marginBottom: "1rem", letterSpacing: "-0.02em" }}>
                  Your personal<br /><em style={{ color: "var(--gold)", fontStyle: "italic" }}>caddie awaits.</em>
                </h1>
                <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.95rem", lineHeight: "1.7", maxWidth: "400px", margin: "0 auto 2.5rem" }}>
                  Answer three short quizzes and we&apos;ll build a personalized golf improvement plan — priorities, drills, schedule, and mental game focus — tailored entirely to your game and your life.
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
                    ⚠️ {error}
                  </div>
                )}
                <ReviewScreen answers={answers} onSubmit={handleGenerate} onBack={handleBack} />
              </>
            )}

            {stage === "loading" && <LoadingScreen />}

            {/* PLAN STAGE — tabs switch content */}
            {stage === "plan" && plan && (
              <>
                {planSaveError && (
                  <div role="alert" style={{ background: "rgba(196,80,80,0.1)", border: "1px solid rgba(196,80,80,0.3)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "1rem", fontSize: "0.85rem", color: "#eb8f7a", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>
                    {planSaveError}
                  </div>
                )}
                {activeTab === "home" && <HomeScreen user={user} plan={plan} onTabChange={setActiveTab} />}
                {activeTab === "plan" && <PlanResults plan={plan} answers={answers} onRetake={handleRetake} onUpdateAvailability={() => setShowAvailability(true)} />}
                {activeTab === "session" && <PracticeSession plan={plan} answers={answers} onDone={() => setActiveTab("home")} onLogManually={() => setActiveTab("practice")} onAskCoach={() => setActiveTab("chat")} />}
                {activeTab === "practice" && <PracticeCheckIn plan={plan} onBack={() => setActiveTab("home")} onComplete={() => setActiveTab("home")} />}
                {activeTab === "round" && <RoundCheckIn plan={plan} onBack={() => setActiveTab("home")} onComplete={() => setActiveTab("progress")} />}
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
