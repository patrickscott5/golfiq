"use client";
import { useState } from "react";
import { computeGIR } from "@/lib/scoring";
import { saveRound, localDate } from "@/lib/db";

export function RoundSummary({ courseData, holes, holeState, onSave, onBackToScorecard }) {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const tee = courseData._tee || {};
  const courseName = courseData._displayName || courseData.name || courseData.club_name || "Unknown Course";

  const played = holeState.filter(s => s.score !== null);
  const totalScore = played.reduce((a, s) => a + s.score, 0);
  const totalPar = holeState.reduce((a, s, i) => s.score !== null ? a + holes[i].par : a, 0);
  const vsPar = totalScore - totalPar;
  const totalPutts = played.filter(s => s.putts !== null).reduce((a, s) => a + s.putts, 0);
  const girCount = holes.filter((_, i) => computeGIR(holeState[i], holes[i]) === true).length;
  const girDenom = holeState.filter((s, i) => s.score !== null && s.putts !== null).length;
  const firCount = holeState.filter((s, i) => holes[i].par !== 3 && s.fairway === "fairway").length;
  const firDenom = holeState.filter((s, i) => holes[i].par !== 3 && s.score !== null).length;

  const breakdown = { eagles: 0, birdies: 0, pars: 0, bogeys: 0, doubles: 0, triples: 0, worse: 0 };
  holeState.forEach((s, i) => {
    if (s.score === null) return;
    const d = s.score - holes[i].par;
    if (d <= -2) breakdown.eagles++;
    else if (d === -1) breakdown.birdies++;
    else if (d === 0)  breakdown.pars++;
    else if (d === 1)  breakdown.bogeys++;
    else if (d === 2)  breakdown.doubles++;
    else if (d === 3)  breakdown.triples++;
    else breakdown.worse++;
  });

  const vsParStr = vsPar === 0 ? "Even" : (vsPar > 0 ? "+" : "") + vsPar;
  const vsParColor = vsPar > 0 ? "#e07b5a" : vsPar < 0 ? "#4caf7d" : "var(--gold)";

  async function handleSave() {
    if (saving) return;
    setSaveError(null);
    setSaving(true);
    const roundData = {
      date: localDate(),
      course: { name: courseName, rating: tee.rating, slope: tee.slope },
      tees: { name: tee.name, color: tee.color },
      layout: courseData._layout || null,
      holes: holeState.map((s, i) => ({
        number: holes[i].number ?? i + 1, par: holes[i].par, yards: holes[i].yards, hcp: holes[i].hcp,
        score: s.score, putts: s.putts, fairway: s.fairway, drops: s.drops || 0,
        gir: computeGIR(s, holes[i]),
        fir: holes[i].par !== 3 ? s.fairway === "fairway" : null,
      })),
      summary: {
        total: totalScore, vsPar, putts: totalPutts,
        gir: girDenom > 0 ? `${girCount}/${girDenom}` : null,
        fir: firDenom > 0 ? `${firCount}/${firDenom}` : null,
        // Drops count as penalty strokes, the same stat the quick recap records.
        penalties: played.reduce((a, s) => a + (s.drops || 0), 0),
        holesPlayed: played.length, ...breakdown,
      },
    };
    try {
      await saveRound(roundData);
    } catch (e) {
      setSaveError("Couldn't save your round. Check your connection and try again.");
      setSaving(false);
      return;
    }
    setSaving(false);
    setSaved(true);
    onSave(roundData);
  }

  if (saved) {
    return (
      <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards", padding: "2.5rem 0" }}>
        <div style={{ fontSize: "3.5rem", marginBottom: "1rem" }}>⛳</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Round Saved!</h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.6" }}>
          Every round teaches you something. Keep showing up and the scores will follow.
        </p>
      </div>
    );
  }

  const statRow = (label, val, sub) => (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.65rem 0", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
      <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>{label}</span>
      <div style={{ textAlign: "right" }}>
        <span style={{ fontSize: "1rem", color: "var(--cream)", fontFamily: "var(--font-display)", fontVariantNumeric: "tabular-nums" }}>{val}</span>
        {sub && <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.4)", marginLeft: "0.4rem" }}>{sub}</span>}
      </div>
    </div>
  );

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <div style={{ marginBottom: "1.5rem" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.3rem" }}>
          Round <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Summary</em>
        </h2>
        <div style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>
          {courseName} · {tee.name} Tees{courseData._layout ? ` · ${courseData._layout}` : ""}
        </div>
      </div>

      <div style={{ background: "rgba(23,42,28,0.9)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "1.5rem 1.25rem", marginBottom: "1.25rem", textAlign: "center" }}>
        <div style={{ fontSize: "0.62rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", marginBottom: "0.3rem", fontFamily: "var(--font-body)" }}>Total Score</div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: "4rem", fontWeight: "600", color: "var(--cream)", lineHeight: 1, fontVariantNumeric: "tabular-nums" }}>{played.length ? totalScore : "—"}</div>
        <div style={{ fontSize: "1.3rem", color: vsParColor, fontFamily: "var(--font-display)", marginTop: "0.3rem", fontVariantNumeric: "tabular-nums" }}>{played.length ? vsParStr : ""}</div>
        <div style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginTop: "0.25rem" }}>{played.length} of {holes.length} holes</div>
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "0 1rem 0.25rem", marginBottom: "1.25rem" }}>
        {statRow("Total Putts", played.filter(s => s.putts !== null).length ? totalPutts : "—")}
        {statRow("Greens in Regulation", girDenom ? `${girCount}/${girDenom}` : "—", girDenom ? `${Math.round(girCount/girDenom*100)}%` : "")}
        {statRow("Fairways in Regulation", firDenom ? `${firCount}/${firDenom}` : "—", firDenom ? `${Math.round(firCount/firDenom*100)}%` : "")}
      </div>

      <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1rem 1.1rem", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.875rem" }}>Score Breakdown</div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem" }}>
          {[
            { label: "Eagle+", count: breakdown.eagles, color: "#f5c842" },
            { label: "Birdie", count: breakdown.birdies, color: "#4caf7d" },
            { label: "Par", count: breakdown.pars, color: "var(--cream)" },
            { label: "Bogey", count: breakdown.bogeys, color: "#e07b5a" },
            { label: "Double", count: breakdown.doubles, color: "#c0392b" },
            { label: "Triple+", count: breakdown.triples + breakdown.worse, color: "#c0392b" },
          ].filter(item => item.count > 0).map(item => (
            <div key={item.label} style={{ flex: "1 1 0", minWidth: "64px", display: "flex", flexDirection: "column", alignItems: "center", gap: "0.3rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "0.6rem 0.5rem" }}>
              <span style={{ fontSize: "0.68rem", letterSpacing: "0.06em", textTransform: "uppercase", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)", whiteSpace: "nowrap" }}>{item.label}</span>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", lineHeight: 1, color: item.color, fontVariantNumeric: "tabular-nums" }}>{item.count}</span>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {saveError && (
          <div role="alert" style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "8px", padding: "0.75rem 1rem", fontSize: "0.82rem", color: "#eb8f7a", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>
            {saveError}
          </div>
        )}
        <button onClick={handleSave} disabled={saving}
          style={{ width: "100%", padding: "0.95rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "10px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: saving ? "wait" : "pointer", opacity: saving ? 0.7 : 1, letterSpacing: "0.04em" }}>
          {saving ? "Saving…" : "Save Round ⛳"}
        </button>
        <button onClick={onBackToScorecard}
          style={{ width: "100%", padding: "0.75rem", background: "transparent", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>
          ← Back to Scorecard
        </button>
      </div>
    </div>
  );
}
