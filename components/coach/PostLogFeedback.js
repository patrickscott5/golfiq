"use client";
// components/coach/PostLogFeedback.js
// Shown right after a log is saved. Rounds with enough detail get the coach's quick read plus one
// next step (also saved to the coach chat). A bare round, or any practice, gets a short note instead:
// a practice log rarely holds enough for real feedback, and padding it would read as generic.

import { useEffect, useRef, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { addCoachMessage, getProfile, listGoals, listPracticeSessions, listRounds, listTestResults } from "@/lib/db";
import { feedbackAsMessage, getFeedback, practiceNote, roundHasEnough, roundNote } from "@/lib/feedback";

const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 };

export function PostLogFeedback({ kind, item, plan, onAskCoach }) {
  // Practice never calls the coach: its note is built from what was logged.
  const [state, setState] = useState(kind === "practice" ? "note" : "loading"); // loading | ready | note | failed
  const [fb, setFb] = useState(null);
  const [note, setNote] = useState(kind === "practice" ? practiceNote(item) : null);
  const [error, setError] = useState(null);
  const started = useRef(false); // React runs effects twice in development; ask the coach once

  useEffect(() => {
    if (started.current || kind !== "round") return;
    started.current = true;
    (async () => {
      try {
        const [rounds, practice, goals, testResults, profile] = await Promise.all([
          listRounds().catch(() => []), listPracticeSessions().catch(() => []), listGoals().catch(() => []),
          listTestResults().catch(() => []), getProfile().catch(() => null),
        ]);
        if (!roundHasEnough(item, rounds.slice(0, -1))) { setNote(roundNote(item)); setState("note"); return; }
        const result = await getFeedback({ kind, item, plan, rounds, practice, goals, testResults, officialIndex: profile?.officialIndex ?? null });
        setFb(result);
        setState("ready");
        addCoachMessage("assistant", feedbackAsMessage(kind, item, result)).catch(() => {});
      } catch (e) {
        console.warn("Feedback unavailable:", e);
        setError(e?.message || "unknown error");
        setState("failed");
      }
    })();
  }, [kind, item, plan]);

  if (state === "failed") {
    return (
      <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>
        Your coach couldn&apos;t look at this one just now ({error}). It&apos;s saved, and the coach will see it next time you chat.
      </span>
    );
  }

  return (
    <div role="status" aria-live="polite" style={{ width: "100%", textAlign: "left", background: "rgba(196,160,80,0.07)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "14px", padding: "1rem 1.1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      <span style={{ ...eyebrow, display: "flex", alignItems: "center", gap: "0.4rem" }}><Icon name="coach" size={14} strokeWidth={2} /> Your coach</span>
      {state === "note" ? (
        <>
          <span style={{ fontSize: "0.9rem", color: "var(--cream)", lineHeight: 1.55, fontFamily: "var(--font-body)" }}>{note}</span>
          {onAskCoach && kind === "practice" && (
            <button type="button" onClick={onAskCoach} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "36px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
              Talk to your coach →
            </button>
          )}
        </>
      ) : state === "loading" ? (
        <span style={{ fontSize: "0.88rem", color: "rgba(240,232,216,0.7)", fontFamily: "var(--font-body)" }}>
          Looking at your {kind === "round" ? "round" : "session"}…
        </span>
      ) : (
        <>
          <span style={{ fontFamily: "var(--font-display)", fontSize: "1.2rem", color: "var(--cream)", lineHeight: 1.3 }}>{fb.headline}</span>
          <ul style={{ margin: 0, padding: 0, listStyle: "none", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
            {fb.points.map((p, i) => (
              <li key={i} style={{ display: "flex", gap: "0.55rem", fontSize: "0.88rem", color: "var(--cream)", lineHeight: 1.5, fontFamily: "var(--font-body)" }}>
                <span style={{ color: "var(--gold)" }}>•</span><span>{p}</span>
              </li>
            ))}
          </ul>
          {fb.next && (
            <div style={{ borderTop: "1px solid rgba(196,160,80,0.2)", paddingTop: "0.55rem", fontSize: "0.88rem", color: "var(--cream)", lineHeight: 1.5, fontFamily: "var(--font-body)" }}>
              <span style={{ color: "var(--gold)", fontWeight: 700 }}>Next: </span>{fb.next}
            </div>
          )}
          {onAskCoach && (
            <button type="button" onClick={onAskCoach} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "36px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
              Ask a follow-up →
            </button>
          )}
        </>
      )}
    </div>
  );
}
