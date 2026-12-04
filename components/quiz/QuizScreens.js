"use client";
import { useState } from "react";
import { MultiSelect, SingleSelect, getSectionForQuestion } from "@/components/quiz/QuizControls";
import { ALL_QUESTIONS_Q1, ALL_QUESTIONS_Q2, ALL_QUESTIONS_QS } from "@/lib/quizData";

export function IntroScreen({ quiz, onStart, quizNum, quizTotal = 3 }) {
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

export function QuizScreen({ quiz, questions, answers, onAnswer, onNext, onBack, qIndex, canGoBack }) {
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

export function ReviewScreen({ answers, onSubmit, onBack }) {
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

export function LoadingScreen() {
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
