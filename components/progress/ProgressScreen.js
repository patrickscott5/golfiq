"use client";
import { useState, useEffect } from "react";
import { listRounds, migrateLocalRounds } from "@/lib/db";

export function ProgressScreen({ onTabChange }) {
  const [rounds, setRounds] = useState([]);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await migrateLocalRounds();
        const list = await listRounds();
        if (!cancelled) { setRounds(list); setLoadState("ready"); }
      } catch (e) {
        if (!cancelled) setLoadState("error");
      }
    })();
    return () => { cancelled = true; };
  }, []);

  if (loadState !== "ready") {
    return (
      <div style={{ animation: "fadeSlideIn 0.35s ease forwards", textAlign: "center", padding: "3rem 1rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem" }}>
        {loadState === "loading" ? "Loading your rounds…" : "Couldn't load your rounds. Check your connection and refresh."}
      </div>
    );
  }

  if (rounds.length === 0) {
    return (
      <div style={{ animation: "fadeSlideIn 0.35s ease forwards", textAlign: "center", padding: "3rem 1rem" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1.25rem" }}>📊</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Progress Tracking</h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.7", maxWidth: "340px", margin: "0 auto 2rem" }}>
          Log a round to start tracking your scores, stats, and improvement over time.
        </p>
        {onTabChange && (
          <button onClick={() => onTabChange("round")}
            style={{ padding: "0.875rem 2rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700", cursor: "pointer", letterSpacing: "0.04em" }}>
            Log Your First Round ⛳
          </button>
        )}
      </div>
    );
  }

  const played = rounds.filter(r => r.summary && r.summary.total);
  const scores = played.map(r => r.summary.total);
  const vsParArr = played.map(r => r.summary.vsPar).filter(v => v !== undefined && v !== null);
  const avgScore = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
  const bestScore = scores.length ? Math.min(...scores) : null;
  const avgVsPar = vsParArr.length ? (vsParArr.reduce((a, b) => a + b, 0) / vsParArr.length).toFixed(1) : null;

  let totalGIRNum = 0, totalGIRDen = 0;
  rounds.forEach(r => {
    const gir = r.summary?.gir;
    if (gir && typeof gir === "string" && gir.includes("/")) {
      const [n, d] = gir.split("/").map(Number);
      totalGIRNum += n || 0; totalGIRDen += d || 0;
    }
  });
  const girRate = totalGIRDen > 0 ? Math.round(totalGIRNum / totalGIRDen * 100) : null;

  let totalFIRNum = 0, totalFIRDen = 0;
  rounds.forEach(r => {
    const fir = r.summary?.fir;
    if (fir && typeof fir === "string" && fir.includes("/")) {
      const [n, d] = fir.split("/").map(Number);
      totalFIRNum += n || 0; totalFIRDen += d || 0;
    }
  });
  const firRate = totalFIRDen > 0 ? Math.round(totalFIRNum / totalFIRDen * 100) : null;

  const statCard = (icon, label, val) => (
    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "1rem 1.1rem", flex: 1, minWidth: "calc(50% - 0.4rem)" }}>
      <div style={{ fontSize: "1.1rem", marginBottom: "0.3rem" }}>{icon}</div>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums", marginBottom: "0.1rem" }}>{val ?? "—"}</div>
      <div style={{ fontSize: "0.68rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)" }}>{label}</div>
    </div>
  );

  const recentRounds = [...rounds].reverse().slice(0, 8);
  const vsParColor = (vp) => vp > 0 ? "#e07b5a" : vp < 0 ? "#4caf7d" : "var(--gold)";

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
        Your <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Progress</em>
      </h2>
      <p style={{ color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", fontSize: "0.8rem", marginBottom: "1.5rem" }}>
        {rounds.length} round{rounds.length !== 1 ? "s" : ""} logged
      </p>

      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem", marginBottom: "1.5rem" }}>
        {statCard("⛳", "Avg Score", avgScore)}
        {statCard("🏆", "Best Round", bestScore)}
        {statCard("📊", "Avg vs Par", avgVsPar !== null ? (parseFloat(avgVsPar) >= 0 ? "+" : "") + avgVsPar : null)}
        {statCard("🎯", "GIR Rate", girRate !== null ? girRate + "%" : null)}
        {statCard("🏌️", "FIR Rate", firRate !== null ? firRate + "%" : null)}
        {statCard("📋", "Rounds", rounds.length)}
      </div>

      <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Recent Rounds</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {recentRounds.map((r, i) => {
          const vp = r.summary?.vsPar;
          const vpStr = vp === 0 ? "E" : vp > 0 ? "+" + vp : String(vp);
          return (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontWeight: "500", marginBottom: "0.15rem" }}>{r.course?.name || "Unknown Course"}</div>
                <div style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)" }}>{r.date}{r.tees?.name ? ` · ${r.tees.name} Tees` : ""}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums" }}>{r.summary?.total ?? "—"}</div>
                {vp !== null && vp !== undefined && <div style={{ fontSize: "0.75rem", color: vsParColor(vp), fontVariantNumeric: "tabular-nums", fontWeight: "600" }}>{vpStr}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {onTabChange && (
        <button onClick={() => onTabChange("round")}
          style={{ width: "100%", marginTop: "1.25rem", padding: "0.875rem", background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", fontWeight: "600", cursor: "pointer", letterSpacing: "0.04em" }}>
          + Log Another Round
        </button>
      )}
    </div>
  );
}
