"use client";
// components/round/QuickRecap.js
// Log a round in a few taps: total score, plus putts / fairways / greens / penalties if they tracked
// them. Saves the same summary shape as the hole-by-hole scorecard, so stats and the coach treat
// both the same (there's just no per-hole detail or score breakdown).

import { useState } from "react";
import { saveRound, localDate } from "@/lib/db";
import { buildHolesFromAPI } from "@/lib/courseData";

const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)", lineHeight: 1.2 };
const labelStyle = { fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600, color: "var(--gold)" };
const stepBtn = {
  width: "52px", height: "52px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "rgba(255,255,255,0.04)",
  color: "var(--cream)", fontSize: "1.5rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0,
};

// Builds the saved round. Exported for tests.
export function recapRound({ courseData, holes, score, putts, fairways, greens, penalties }) {
  const par = holes.reduce((a, h) => a + (h.par || 0), 0);
  const fairwayHoles = holes.filter((h) => h.par !== 3).length;
  const tee = courseData._tee || {};
  return {
    date: localDate(),
    course: { name: courseData._displayName || courseData.name || courseData.club_name || "Unknown Course", rating: tee.rating, slope: tee.slope },
    tees: { name: tee.name, color: tee.color },
    layout: courseData._layout || null,
    holes: holes.map((h, i) => ({ number: h.number ?? i + 1, par: h.par, yards: h.yards, hcp: h.hcp, score: null, putts: null, fairway: null, gir: null, fir: null })),
    summary: {
      total: score, vsPar: score - par, putts: putts ?? null,
      gir: greens != null ? `${greens}/${holes.length}` : null,
      fir: fairways != null && fairwayHoles ? `${fairways}/${fairwayHoles}` : null,
      penalties: penalties ?? null,
      holesPlayed: holes.length,
      entry: "recap",
    },
  };
}

function Stepper({ label, hint, value, onChange, min, max, start, optional }) {
  const set = (v) => onChange(Math.max(min, Math.min(max, v)));
  const tracked = value != null;
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={labelStyle}>{label}{optional && <span style={{ color: "rgba(240,232,216,0.5)", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}> (optional)</span>}</span>
        {optional && tracked && (
          <button type="button" onClick={() => onChange(null)} style={{ background: "none", border: "none", minHeight: "36px", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer" }}>Didn&apos;t track</button>
        )}
      </div>
      <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <button type="button" aria-label={`Fewer ${label.toLowerCase()}`} onClick={() => set(tracked ? value - 1 : start)} style={stepBtn}>−</button>
        <div style={{ flex: 1, textAlign: "center" }}>
          {tracked ? (
            <input type="number" inputMode="numeric" aria-label={label} value={value} min={min} max={max}
              onChange={(e) => e.target.value === "" ? null : set(parseInt(e.target.value, 10) || min)}
              style={{ width: "100%", background: "transparent", border: "none", textAlign: "center", color: "var(--cream)", fontFamily: "var(--font-display)", fontSize: "2.2rem", fontVariantNumeric: "tabular-nums", outline: "none" }} />
          ) : (
            <button type="button" onClick={() => set(start)} style={{ background: "none", border: "none", minHeight: "52px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.9rem", cursor: "pointer" }}>Tap to add</button>
          )}
          {hint && tracked && <div style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.55)" }}>{hint}</div>}
        </div>
        <button type="button" aria-label={`More ${label.toLowerCase()}`} onClick={() => set(tracked ? value + 1 : start)} style={stepBtn}>+</button>
      </div>
    </div>
  );
}

export function QuickRecap({ courseData, onSave, onBack }) {
  const holes = courseData._finalHoles || buildHolesFromAPI(courseData._holes, courseData.par);
  const n = holes.length;
  const par = holes.reduce((a, h) => a + (h.par || 0), 0);
  const fairwayHoles = holes.filter((h) => h.par !== 3).length;
  const tee = courseData._tee || {};
  const courseName = courseData._displayName || courseData.name || courseData.club_name || "Unknown Course";

  const [score, setScore] = useState(par + Math.round(n * 0.9)); // a typical bogey-ish start; one or two taps from most scores
  const [putts, setPutts] = useState(null);
  const [fairways, setFairways] = useState(null);
  const [greens, setGreens] = useState(null);
  const [penalties, setPenalties] = useState(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [saveError, setSaveError] = useState(null);

  const vsPar = score - par;
  const vsParText = vsPar === 0 ? "Even" : `${vsPar > 0 ? "+" : ""}${vsPar}`;

  async function save() {
    if (saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const round = recapRound({ courseData, holes, score, putts, fairways, greens, penalties });
      await saveRound(round);
      setSaved(true);
      onSave(round);
    } catch {
      setSaveError("Couldn't save your round. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (saved) {
    return (
      <div style={{ textAlign: "center", padding: "2.5rem 0", animation: "fadeSlideIn 0.4s ease forwards" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>⛳</div>
        <h2 style={{ ...h2, marginBottom: "0.75rem" }}>Round Saved!</h2>
        <p style={{ margin: 0, color: "var(--cream-dim)", fontSize: "0.9rem", lineHeight: 1.6 }}>{score} ({vsParText}) at {courseName}.</p>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        <h2 style={h2}>Quick <em style={{ color: "var(--gold)" }}>recap</em></h2>
        <span style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.6)" }}>
          {courseName} · {tee.name} Tees{courseData._layout ? ` · ${courseData._layout}` : ""} · {n} holes · Par {par}
        </span>
      </div>

      <div style={{ background: "rgba(23,42,28,0.9)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "1.25rem 1rem" }}>
        <Stepper label="Score" value={score} onChange={(v) => setScore(v ?? par)} min={n} max={n * 10} start={par} hint={vsParText} />
      </div>

      <Stepper label="Putts" optional value={putts} onChange={setPutts} min={0} max={n * 6} start={n * 2} />
      {fairwayHoles > 0 && <Stepper label="Fairways hit" optional value={fairways} onChange={setFairways} min={0} max={fairwayHoles} start={Math.round(fairwayHoles / 2)} hint={`of ${fairwayHoles}`} />}
      <Stepper label="Greens in regulation" optional value={greens} onChange={setGreens} min={0} max={n} start={Math.round(n / 3)} hint={`of ${n}`} />
      <Stepper label="Penalties" optional value={penalties} onChange={setPenalties} min={0} max={n * 3} start={0} hint="strokes" />

      {saveError && <div role="alert" style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.85rem", color: "#eb8f7a" }}>{saveError}</div>}

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <button type="button" onClick={save} disabled={saving}
          style={{ width: "100%", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: saving ? "wait" : "pointer", opacity: saving ? 0.7 : 1 }}>
          {saving ? "Saving…" : "Save Round ⛳"}
        </button>
        <button type="button" onClick={onBack} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>← Back</button>
      </div>
    </div>
  );
}
