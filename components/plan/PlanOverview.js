"use client";
// components/plan/PlanOverview.js
// The coach's written read of the golfer, shown once right after a plan is built (and reachable from
// My Plan). This is the one place long-form writing belongs; My Plan itself stays scannable.

import { Tag } from "@/components/plan/PlanParts";

const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.18em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.6rem" };
const para = { fontFamily: "var(--font-body)", fontSize: "0.95rem", color: "var(--cream)", lineHeight: 1.7, margin: 0 };

export function PlanOverview({ plan, onContinue, continueLabel = "See my plan →" }) {
  const { snapshot = {}, priorities = [], mental_game = {}, roadmap } = plan || {};
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.75rem", animation: "fadeSlideIn 0.4s ease forwards" }}>
      <div>
        <div style={eyebrow}>Your coach&apos;s read</div>
        <h2 style={{ margin: "0 0 1rem", fontFamily: "var(--font-display)", fontWeight: 400, fontStyle: "italic", fontSize: "clamp(1.3rem, 4vw, 1.7rem)", color: "var(--cream)", lineHeight: 1.3 }}>
          &ldquo;{snapshot.headline}&rdquo;
        </h2>
        {snapshot.summary && <p style={para}>{snapshot.summary}</p>}
        {(snapshot.strengths?.length > 0 || snapshot.focus_areas?.length > 0) && (
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem", marginTop: "1rem" }}>
            {(snapshot.strengths || []).map((s, i) => <Tag key={`s${i}`} color="green">{s}</Tag>)}
            {(snapshot.focus_areas || []).map((s, i) => <Tag key={`f${i}`} color="red">{s}</Tag>)}
          </div>
        )}
      </div>

      {priorities.length > 0 && (
        <div>
          <div style={eyebrow}>What we&apos;ll work on</div>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            {priorities.map((p) => (
              <div key={p.rank} style={{ display: "flex", gap: "0.75rem" }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", color: "var(--gold)", lineHeight: 1.3 }}>{p.rank}</span>
                <div>
                  <div style={{ fontFamily: "var(--font-body)", fontWeight: 700, color: "var(--cream)", marginBottom: "0.25rem" }}>{p.area}</div>
                  <p style={{ ...para, fontSize: "0.9rem", color: "rgba(240,232,216,0.8)" }}>{p.why}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {roadmap?.philosophy && (
        <div>
          <div style={eyebrow}>How we&apos;ll get there{roadmap.total_months ? ` · ${roadmap.total_months} months` : ""}</div>
          <p style={para}>{roadmap.philosophy}</p>
        </div>
      )}

      {mental_game.theme && (
        <div>
          <div style={eyebrow}>Mental game · {mental_game.theme}</div>
          {mental_game.why && <p style={para}>{mental_game.why}</p>}
        </div>
      )}

      {roadmap?.disclaimer && (
        <p style={{ ...para, fontSize: "0.85rem", fontStyle: "italic", color: "var(--cream-dim)", borderLeft: "2px solid var(--gold)", paddingLeft: "0.875rem" }}>{roadmap.disclaimer}</p>
      )}

      <button type="button" onClick={onContinue}
        style={{ width: "100%", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>
        {continueLabel}
      </button>
    </div>
  );
}
