"use client";
// components/plan/SessionBlocks.js
// A practice session laid out as blocks (warm-up, main focus, second focus, finish), sized to how many
// balls the golfer has today (range sessions) or the session's length in minutes (putting / short game).
// Used on Home (compact: drill details on tap) and the Plan screen (detailed: everything shown).

import { useId, useState, useSyncExternalStore } from "react";
import { BALL_RANGES, defaultBallRange, sizeSession } from "@/lib/sessionMath";

const KIND_LABEL = { warmup: "Warm-up", main: "Main focus", secondary: "Second focus", finish: "Finish" };
const BUCKET_KEY = "golfiq_ball_range"; // remembered on this device only, for convenience

function DrillDetails({ drill }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem", marginTop: "0.35rem" }}>
      {drill.problem && <span style={{ fontSize: "0.78rem", color: "rgba(196,160,80,0.9)", lineHeight: 1.5 }}>Fixes: {drill.problem}</span>}
      {drill.how && <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.78)", lineHeight: 1.55 }}>{drill.how}</span>}
      {drill.success && <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.62)", fontStyle: "italic", lineHeight: 1.5 }}>Working when: {drill.success}</span>}
    </div>
  );
}

// rangeId / minutes: optional, for when the parent (the guided session) already chose them.
// The bucket this golfer last picked on this device (null on the server or if storage is blocked).
function readSavedRange() {
  try {
    const saved = localStorage.getItem(BUCKET_KEY);
    return saved && BALL_RANGES.some((r) => r.id === saved) ? saved : null;
  } catch {
    return null;
  }
}
function subscribeStorage(onChange) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

export function SessionBlocks({ session, answers, detailed = false, rangeId: chosenRange, minutes, showPicker = true }) {
  // Bucket shown: what they tapped here, else the session's suggestion (e.g. a small bucket on a
  // split range + short game day), else what they last picked on this device, else from the quiz.
  const suggested = BALL_RANGES.some((r) => r.id === session?.suggested_bucket) ? session.suggested_bucket : null;
  const [picked, setPicked] = useState(null);
  const savedRange = useSyncExternalStore(subscribeStorage, readSavedRange, () => null);
  const [open, setOpen] = useState({}); // which drills are expanded (compact view)
  const labelId = useId();

  function pickRange(id) {
    setPicked(id);
    try { localStorage.setItem(BUCKET_KEY, id); } catch {}
  }

  const rangeId = picked || suggested || savedRange || defaultBallRange(answers);
  const activeRange = chosenRange || rangeId;
  const { totals, blocks } = sizeSession(session, activeRange, minutes);
  const unitWord = (u) => (u === "balls" ? "balls" : "min");
  const hasBalls = blocks.some((b) => b.unit === "balls");
  const hasMinutes = blocks.some((b) => b.unit === "minutes");

  // Plans made before blocks existed: show their drills the old way.
  if (blocks.length === 0) {
    const drills = Array.isArray(session?.drills) ? session.drills : [];
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
        {drills.map((d, i) => (
          <div key={i} style={{ background: "rgba(0,0,0,0.15)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "10px", padding: "0.8rem 0.9rem" }}>
            <div style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--cream)" }}>
              {d.name}{d.reps ? <span style={{ fontWeight: 400, color: "rgba(240,232,216,0.6)" }}> · {d.reps}</span> : null}
            </div>
            <DrillDetails drill={d} />
          </div>
        ))}
        {detailed && drills.length > 0 && (
          <p style={{ margin: 0, fontSize: "0.78rem", color: "rgba(240,232,216,0.6)", lineHeight: 1.5 }}>
            This session was planned before bucket-sized sessions. Regenerate your plan (Update availability) to get a warm-up, main focus, second focus and finish sized to your bucket.
          </p>
        )}
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.85rem" }}>
      {hasBalls && showPicker && !chosenRange && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          <span id={labelId} style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.7)" }}>How many balls today?</span>
          <div role="group" aria-labelledby={labelId} style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.4rem" }}>
            {BALL_RANGES.map((r) => {
              const active = r.id === activeRange;
              return (
                <button key={r.id} type="button" aria-pressed={active} onClick={() => pickRange(r.id)}
                  style={{ minHeight: "44px", borderRadius: "10px", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: active ? 700 : 500, cursor: "pointer",
                    border: active ? "1px solid var(--gold)" : "1px solid rgba(240,232,216,0.2)",
                    background: active ? "rgba(196,160,80,0.16)" : "transparent",
                    color: active ? "var(--gold)" : "rgba(240,232,216,0.75)" }}>
                  {r.label}
                </button>
              );
            })}
          </div>
        </div>
      )}
      {hasMinutes && (
        <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.7)" }}>
          About {totals.minutes} minutes{hasBalls ? " on the green / short game" : ""}
        </span>
      )}

      <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {blocks.map((block, i) => {
          const main = block.kind === "main";
          return (
            <li key={i} style={{ borderRadius: "12px", padding: "0.8rem 0.9rem",
              background: main ? "rgba(196,160,80,0.08)" : "rgba(0,0,0,0.15)",
              border: main ? "1px solid rgba(196,160,80,0.3)" : "1px solid rgba(255,255,255,0.06)" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.75rem" }}>
                <span style={{ display: "flex", flexDirection: "column", gap: "0.1rem", minWidth: 0 }}>
                  <span style={{ fontSize: "0.66rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600, color: main ? "var(--gold)" : "rgba(240,232,216,0.55)" }}>
                    {KIND_LABEL[block.kind] || "Block"}
                  </span>
                  {block.name && <span style={{ fontSize: "0.92rem", fontWeight: 600, color: "var(--cream)" }}>{block.name}</span>}
                </span>
                <span style={{ fontSize: "0.8rem", color: main ? "var(--gold)" : "rgba(240,232,216,0.7)", fontWeight: 600, whiteSpace: "nowrap" }}>
                  ~{block.amount} {unitWord(block.unit)}
                </span>
              </div>

              {block.drills.length > 0 && (
                <ul style={{ listStyle: "none", margin: "0.55rem 0 0", padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
                  {block.drills.map((d, j) => {
                    const key = `${i}-${j}`;
                    const expanded = detailed || open[key];
                    const hasDetails = d.how || d.success || d.problem;
                    return (
                      <li key={j}>
                        <button type="button" disabled={detailed || !hasDetails} aria-expanded={detailed ? undefined : Boolean(expanded)}
                          onClick={() => setOpen((o) => ({ ...o, [key]: !o[key] }))}
                          style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.75rem", background: "none", border: "none", padding: detailed ? 0 : "0.35rem 0", minHeight: detailed ? 0 : "44px", textAlign: "left", color: "var(--cream)", fontFamily: "var(--font-body)", cursor: detailed || !hasDetails ? "default" : "pointer" }}>
                          <span style={{ fontSize: "0.86rem" }}>
                            {d.name}
                            {d.club && <span style={{ color: "rgba(240,232,216,0.6)" }}> · {d.club}</span>}
                            {!detailed && hasDetails && <span style={{ color: "var(--gold)", fontSize: "0.75rem" }}> {expanded ? "▴" : "▾"}</span>}
                          </span>
                          {block.drills.length > 1 && <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)", whiteSpace: "nowrap" }}>~{d.amount} {unitWord(block.unit)}</span>}
                        </button>
                        {expanded && <DrillDetails drill={d} />}
                      </li>
                    );
                  })}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
