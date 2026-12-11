"use client";
// components/plan/PlanReview.js
// The monthly plan review: the month's reasons → the golfer decides → (if they update) the coach
// revises the plan → "What changed" with Undo. Nothing changes without the golfer's OK.

import { useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getProfile, listGoals, listPracticeSessions, listRounds, listTestResults, restorePlan, savePlan, savePlanReview } from "@/lib/db";
import { revisePlan } from "@/lib/planRevision";

const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)", lineHeight: 1.25 };
const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 };
const body = { fontFamily: "var(--font-body)", fontSize: "0.92rem", color: "var(--cream)", lineHeight: 1.5 };
const primary = { width: "100%", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" };
const secondary = { width: "100%", minHeight: "48px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent", color: "rgba(240,232,216,0.85)", fontFamily: "var(--font-body)", fontSize: "0.92rem", cursor: "pointer" };

// "What changed" for a revised plan (also reachable later from My Plan).
export function WhatChanged({ revision, onContinue, onUndo, undoing }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem", animation: "fadeSlideIn 0.35s ease forwards" }}>
      <span style={eyebrow}>What changed</span>
      <h2 style={h2}>{revision.headline}</h2>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
        {revision.changes.map((c, i) => (
          <li key={i} style={{ display: "flex", gap: "0.6rem" }}>
            <span style={{ color: "var(--gold)", lineHeight: 1.5 }}>•</span>
            <span style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
              <span style={{ ...body, fontWeight: 700 }}>{c.what}</span>
              {c.why && <span style={{ ...body, fontSize: "0.85rem", color: "rgba(240,232,216,0.7)" }}>{c.why}</span>}
            </span>
          </li>
        ))}
      </ul>
      <button type="button" onClick={onContinue} style={primary}>See my plan <Icon name="arrow" size={18} strokeWidth={2.2} /></button>
      {onUndo && <button type="button" onClick={onUndo} disabled={undoing} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>{undoing ? "Restoring…" : "Undo this update"}</button>}
    </div>
  );
}

export function PlanReview({ plan, planId, answers, reasons, finishedMonth, onApplied, onUndone, onClose }) {
  const [stage, setStage] = useState("reasons"); // reasons | building | changed | error
  const [error, setError] = useState(null);
  const [revised, setRevised] = useState(null); // { plan, id }
  const [undoing, setUndoing] = useState(false);

  async function update() {
    setStage("building");
    setError(null);
    try {
      const [rounds, practice, goals, testResults, profile] = await Promise.all([
        listRounds().catch(() => []), listPracticeSessions().catch(() => []), listGoals().catch(() => []),
        listTestResults().catch(() => []), getProfile().catch(() => null),
      ]);
      const next = await revisePlan({ plan, planId, answers, reasons, finishedMonth, rounds, practice, goals, testResults, officialIndex: profile?.officialIndex ?? null });
      const id = await savePlan(next, answers);
      await savePlanReview({ planId: id, month: 0, decided: "updated", at: new Date().toISOString().slice(0, 10) }).catch(() => {});
      setRevised({ plan: next, id });
      onApplied?.(next, id);
      setStage("changed");
    } catch (e) {
      setError(e?.message || "something went wrong");
      setStage("error");
    }
  }

  async function keep() {
    await savePlanReview({ planId, month: finishedMonth, decided: "kept", at: new Date().toISOString().slice(0, 10) }).catch(() => {});
    onClose?.();
  }

  async function undo() {
    if (!plan || !planId) return;
    setUndoing(true);
    try {
      const restored = await restorePlan(planId);
      // Count this month as decided for the old plan, so it doesn't ask again right away.
      await savePlanReview({ planId, month: finishedMonth, decided: "kept", at: new Date().toISOString().slice(0, 10) }).catch(() => {});
      onUndone?.(restored);
    } catch (e) {
      setError(e?.message || "couldn't undo");
      setUndoing(false);
    }
  }

  if (stage === "building") {
    return (
      <div role="status" style={{ textAlign: "center", padding: "3rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.1rem" }}>
        <div style={{ position: "relative", width: "64px", height: "64px" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(196,160,80,0.15)" }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "var(--gold)", animation: "spin 1.2s linear infinite" }} />
        </div>
        <h2 style={{ ...h2, fontSize: "1.3rem" }}>Updating your plan…</h2>
        <p style={{ ...body, margin: 0, color: "rgba(240,232,216,0.65)", maxWidth: "300px", fontSize: "0.85rem" }}>Your coach is keeping what&apos;s working and adjusting the rest. This can take a minute or two, so keep this screen open.</p>
      </div>
    );
  }

  if (stage === "changed" && revised) {
    return <WhatChanged revision={revised.plan.revision} onContinue={onClose} onUndo={undo} undoing={undoing} />;
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <span style={eyebrow}>Month {finishedMonth} review</span>
      <h2 style={h2}>{reasons.length} thing{reasons.length === 1 ? "" : "s"} worth adjusting</h2>
      <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
        {reasons.map((r, i) => (
          <li key={i} style={{ display: "flex", gap: "0.6rem", ...body }}><span style={{ color: "var(--gold)" }}>•</span><span>{r.text}</span></li>
        ))}
      </ul>
      <p style={{ ...body, margin: 0, fontSize: "0.85rem", color: "rgba(240,232,216,0.65)" }}>
        Your coach keeps what&apos;s working and only changes what these point at. You&apos;ll see exactly what changed, and you can undo it.
      </p>
      {stage === "error" && <span role="alert" style={{ ...body, fontSize: "0.85rem", color: "#eb8f7a" }}>Couldn&apos;t update your plan just now ({error}). Your current plan is unchanged.</span>}
      <button type="button" onClick={update} style={primary}>Update my plan <Icon name="arrow" size={18} strokeWidth={2.2} /></button>
      <button type="button" onClick={keep} style={secondary}>Keep my plan as is</button>
    </div>
  );
}
