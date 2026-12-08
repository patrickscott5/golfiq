"use client";
// components/profile/GolferDetails.js
// Optional details that used to be in the quiz: body, bag, how you learn. Each question can be
// answered or changed any time; answers are saved onto the golfer's plan answers, so the coach and
// future plans use them.

import { useState } from "react";
import { MultiSelect, SingleSelect } from "@/components/quiz/QuizControls";
import { PROFILE_GROUPS } from "@/lib/quizData";

const shown = (v) => (Array.isArray(v) ? v.join(", ") : v);
const answered = (v) => (Array.isArray(v) ? v.length > 0 : Boolean(v));

export function GolferDetails({ answers = {}, onSave, sectionStyle, labelStyle }) {
  const [editingId, setEditingId] = useState(null);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const total = PROFILE_GROUPS.reduce((n, g) => n + g.questions.length, 0);
  const done = PROFILE_GROUPS.reduce((n, g) => n + g.questions.filter((q) => answered(answers[q.id])).length, 0);

  function startEdit(q) {
    setEditingId(q.id);
    setDraft(answers[q.id] ?? (q.type === "multi" ? [] : null));
    setError(null);
  }

  async function save(q) {
    setSaving(true);
    setError(null);
    try {
      await onSave({ [q.id]: draft });
      setEditingId(null);
    } catch {
      setError("Couldn't save. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const smallBtn = (primary) => ({
    minHeight: "40px", padding: "0 0.9rem", borderRadius: "8px", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer",
    border: primary ? "none" : "1px solid rgba(255,255,255,0.12)", background: primary ? "var(--gold)" : "rgba(255,255,255,0.05)",
    color: primary ? "var(--green-deep)" : "var(--cream-dim)", fontWeight: primary ? 700 : 500,
  });

  return (
    <div style={sectionStyle}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "1rem" }}>
        <span style={labelStyle}>About your game</span>
        <span style={{ fontSize: "0.75rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{done} of {total} filled in</span>
      </div>
      <p style={{ margin: "0 0 1rem", fontSize: "0.82rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", lineHeight: 1.55 }}>
        Optional. The more your coach knows, the better your sessions fit. New sessions use these right away.
      </p>

      {PROFILE_GROUPS.map((g) => (
        <div key={g.label} style={{ marginBottom: "1.1rem" }}>
          <div style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--cream)", fontFamily: "var(--font-body)" }}>{g.label}</div>
          <div style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "0.5rem" }}>{g.hint}</div>
          {g.questions.map((q) => (
            <div key={q.id} style={{ borderTop: "1px solid rgba(255,255,255,0.06)", padding: "0.7rem 0" }}>
              {editingId === q.id ? (
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  <div style={{ fontSize: "0.85rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: 1.45 }}>{q.text}</div>
                  {q.type === "single"
                    ? <SingleSelect options={q.options} value={draft} onChange={setDraft} />
                    : <MultiSelect options={q.options} value={draft || []} onChange={setDraft} max={q.max} />}
                  {error && <div role="alert" style={{ fontSize: "0.8rem", color: "#eb8f7a", fontFamily: "var(--font-body)" }}>{error}</div>}
                  <div style={{ display: "flex", gap: "0.5rem" }}>
                    <button type="button" onClick={() => save(q)} disabled={saving || !answered(draft)} style={{ ...smallBtn(true), opacity: saving || !answered(draft) ? 0.5 : 1 }}>{saving ? "Saving…" : "Save"}</button>
                    <button type="button" onClick={() => setEditingId(null)} style={smallBtn(false)}>Cancel</button>
                  </div>
                </div>
              ) : (
                <button type="button" onClick={() => startEdit(q)}
                  style={{ width: "100%", background: "none", border: "none", padding: 0, textAlign: "left", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.75rem", minHeight: "44px" }}>
                  <span style={{ display: "flex", flexDirection: "column", gap: "0.15rem", minWidth: 0 }}>
                    <span style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", lineHeight: 1.4 }}>{q.text.replace(/\s*\(Select[^)]*\)/, "")}</span>
                    <span style={{ fontSize: "0.9rem", color: answered(answers[q.id]) ? "var(--cream)" : "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontStyle: answered(answers[q.id]) ? "normal" : "italic" }}>
                      {answered(answers[q.id]) ? shown(answers[q.id]) : "Not set"}
                    </span>
                  </span>
                  <span style={{ fontSize: "0.75rem", color: "var(--gold)", fontFamily: "var(--font-body)", flexShrink: 0 }}>{answered(answers[q.id]) ? "Edit" : "Add"}</span>
                </button>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
