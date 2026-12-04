"use client";
import { useState } from "react";

export function PlanSection({ title, icon, children, defaultOpen = false }) {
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

export function Tag({ children, color = "gold" }) {
  const colors = { gold: { bg: "rgba(196,160,80,0.12)", border: "rgba(196,160,80,0.3)", text: "var(--gold)" }, green: { bg: "rgba(80,196,120,0.1)", border: "rgba(80,196,120,0.25)", text: "#6fcf97" }, red: { bg: "rgba(196,100,80,0.1)", border: "rgba(196,100,80,0.25)", text: "#eb8f7a" } };
  const c = colors[color] || colors.gold;
  return <span style={{ display: "inline-block", fontSize: "0.72rem", fontFamily: "var(--font-body)", background: c.bg, border: `1px solid ${c.border}`, color: c.text, borderRadius: "4px", padding: "0.2rem 0.6rem", letterSpacing: "0.04em" }}>{children}</span>;
}

export function PlanText({ children }) {
  return <p style={{ fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--cream)", lineHeight: "1.7", marginBottom: "0.75rem" }}>{children}</p>;
}

export function RoadmapSection({ roadmap }) {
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
