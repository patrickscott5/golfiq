"use client";
import { useState } from "react";
import { ALL_QUESTIONS } from "@/lib/quizData";

export function AvailabilityModal({ answers, onClose, onRegenerate }) {
  const daysOptions = ["1 day per week","2 days per week","3 days per week","4–5 days per week","6–7 days per week (very committed)"];
  const timeOptions = ["15–30 minutes","30–60 minutes","1–2 hours","2+ hours"];
  const accessOptions = ALL_QUESTIONS.find((q) => q.id === "q2_access")?.options || [];

  const [days, setDays] = useState(answers.q2_days || "");
  const [time, setTime] = useState(answers.q2_time || "");
  const [access, setAccess] = useState(Array.isArray(answers.q2_access) ? answers.q2_access : []);
  const toggleAccess = (o) => setAccess((a) => (a.includes(o) ? a.filter((x) => x !== o) : [...a, o]));
  const sameAccess = (a, b = []) => a.length === b.length && a.every((x) => b.includes(x));
  const [loading, setLoading] = useState(false);

  const chipStyle = (active) => ({
    padding: "0.5rem 1rem", borderRadius: "20px",
    border: active ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)",
    background: active ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)",
    color: active ? "var(--gold)" : "var(--cream-dim)",
    fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.18s ease",
  });

  const changed = days !== answers.q2_days || time !== answers.q2_time || !sameAccess(access, answers.q2_access || []);

  async function handleRegenerate() {
    if (!days || !time || !access.length || !changed) return;
    setLoading(true);
    await onRegenerate({ ...answers, q2_days: days, q2_time: time, q2_access: access });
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
        borderRadius: "16px", padding: "2rem", width: "100%", maxWidth: "460px", maxHeight: "90vh", overflowY: "auto",
        boxShadow: "0 24px 80px rgba(0,0,0,0.5)",
        animation: "fadeSlideIn 0.25s ease forwards",
      }} onClick={e => e.stopPropagation()}>
        <h3 style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
          Update <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Availability</em>
        </h3>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.82rem", lineHeight: "1.5", marginBottom: "1.75rem" }}>
          Change your practice days, session length or where you can practice, and we&apos;ll rebuild your plan.
        </p>

        <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Days per week</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
          {daysOptions.map(o => (
            <button key={o} style={chipStyle(days === o)} onClick={() => setDays(o)}>{o}</button>
          ))}
        </div>

        <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Time per session</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
          {timeOptions.map(o => (
            <button key={o} style={chipStyle(time === o)} onClick={() => setTime(o)}>{o}</button>
          ))}
        </div>

        <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Where you can practice</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "2rem" }}>
          {accessOptions.map(o => (
            <button key={o} type="button" aria-pressed={access.includes(o)} style={chipStyle(access.includes(o))} onClick={() => toggleAccess(o)}>{o}</button>
          ))}
        </div>

        <div style={{ display: "flex", gap: "0.75rem" }}>
          <button onClick={onClose} style={{ flex: 1, padding: "0.875rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>
            Cancel
          </button>
          <button onClick={handleRegenerate} disabled={!days || !time || !access.length || !changed || loading}
            style={{
              flex: 2, padding: "0.875rem",
              background: days && time && access.length > 0 && changed && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
              border: "none", borderRadius: "8px",
              color: days && time && access.length > 0 && changed && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
              fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700",
              cursor: days && time && access.length > 0 && changed && !loading ? "pointer" : "not-allowed",
              letterSpacing: "0.04em",
            }}>
            {loading ? "Regenerating…" : "Regenerate Plan ✦"}
          </button>
        </div>
      </div>
    </div>
  );
}
