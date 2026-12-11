"use client";
import { useState, useEffect } from "react";
import { getProfile, listRounds, listTestResults, migrateLocalRounds, saveOfficialIndex } from "@/lib/db";
import { Recent } from "@/components/tests/TestsScreen";
import { PRACTICE_TESTS, testSummary } from "@/lib/practiceTests";
import { avgVsParPer18, lengthOf, scoreStats } from "@/lib/roundStats";
import { handicapIndex } from "@/lib/handicap";

export function ProgressScreen({ onTabChange }) {
  const [rounds, setRounds] = useState([]);
  const [loadState, setLoadState] = useState("loading"); // loading | ready | error
  const [lengthPick, setLengthPick] = useState(null); // null = 18 if they have any, else 9
  const [official, setOfficial] = useState(null); // { index, date } entered by the golfer
  const [testResults, setTestResults] = useState([]);
  const [editingIndex, setEditingIndex] = useState(false);
  const [indexDraft, setIndexDraft] = useState("");
  const [indexError, setIndexError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await migrateLocalRounds();
        const list = await listRounds();
        listTestResults().then((t) => { if (!cancelled) setTestResults(t); }).catch(() => {});
        getProfile().then((p) => { if (!cancelled && p?.officialIndex != null) setOfficial({ index: p.officialIndex, date: p.officialIndexDate }); }).catch(() => {});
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

  // Score stats are per round length; GIR / FIR rates below use every round.
  const stats18 = scoreStats(rounds, 18);
  const stats9 = scoreStats(rounds, 9);
  const length = lengthPick ?? (stats18.count || !stats9.count ? 18 : 9);
  const { avgScore, bestScore } = length === 18 ? stats18 : stats9;
  const avgVsPar = avgVsParPer18(rounds);
  const hcp = handicapIndex(rounds, official?.index ?? null);

  async function saveIndex() {
    const raw = indexDraft.trim().replace(/^\+/, "");
    // Plus handicaps (better than scratch) are stored as negatives, e.g. +1.2 → -1.2.
    const value = indexDraft.trim().startsWith("+") ? -Number(raw) : Number(raw);
    if (raw !== "" && (!Number.isFinite(value) || value < -10 || value > 54)) { setIndexError("Enter an index between +10 and 54.0"); return; }
    setIndexError(null);
    try {
      const saved = await saveOfficialIndex(raw === "" ? null : Math.round(value * 10) / 10);
      setOfficial(saved?.officialIndex != null ? { index: saved.officialIndex, date: saved.officialIndexDate } : null);
      setEditingIndex(false);
    } catch {
      setIndexError("Couldn't save. Check your connection and try again.");
    }
  }
  const showIndex = (v) => (v < 0 ? `+${Math.abs(v).toFixed(1)}` : v.toFixed(1));
  // Each round's differential (a 9-hole round shows its pair's combined one), for the list below.
  const diffByRound = new Map(hcp.differentials.flatMap((d) => d.rounds.map((r) => [r, d])));
  const showToggle = stats18.count > 0 && stats9.count > 0;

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

  const sectionLabel = (text) => (
    <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>{text}</div>
  );
  const smallCard = (label, val, sub) => (
    <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "0.85rem 0.75rem", minWidth: 0 }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums", marginBottom: "0.15rem" }}>{val ?? "—"}</div>
      <div style={{ fontSize: "0.66rem", letterSpacing: "0.1em", textTransform: "uppercase", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)" }}>{label}</div>
      <div style={{ fontSize: "0.7rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginTop: "0.1rem" }}>{sub}</div>
    </div>
  );

  const recentRounds = [...rounds].reverse().slice(0, 5);
  const vsParColor = (vp) => vp > 0 ? "#e07b5a" : vp < 0 ? "#4caf7d" : "var(--gold)";

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
        Your <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Progress</em>
      </h2>
      <p style={{ color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", fontSize: "0.8rem", marginBottom: "1.5rem" }}>
        {rounds.length} round{rounds.length !== 1 ? "s" : ""} logged
      </p>

      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.12), rgba(196,160,80,0.04))", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "14px", padding: "1rem 1.2rem", marginBottom: "1.5rem", display: "flex", flexDirection: "column", gap: "0.8rem" }}>
        <span style={{ fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 }}>Handicap index</span>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0.75rem" }}>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "2rem", color: official ? "var(--cream)" : "rgba(240,232,216,0.3)", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{official ? showIndex(official.index) : "—"}</span>
            <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>Official{official?.date ? ` · as of ${official.date}` : ""}</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.15rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "2rem", color: hcp.index != null ? "var(--cream)" : "rgba(240,232,216,0.3)", fontVariantNumeric: "tabular-nums", lineHeight: 1 }}>{hcp.index != null ? showIndex(hcp.index) : "—"}</span>
            <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", lineHeight: 1.4 }}>
              {hcp.index != null
                ? `GolfIQ estimate · best ${hcp.used.length} of ${Math.min(hcp.count, 20)}`
                : `GolfIQ estimate · ${hcp.needed} more round${hcp.needed === 1 ? "" : "s"}${rounds.some((r) => lengthOf(r) === 9) ? " (two 9s = one)" : ""}`}
            </span>
          </div>
        </div>
        {editingIndex ? (
          <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <input type="text" inputMode="decimal" aria-label="Official handicap index" placeholder="e.g. 12.4 (or +1.2)" value={indexDraft} onChange={(e) => setIndexDraft(e.target.value)} autoFocus
                style={{ flex: 1, minWidth: 0, minHeight: "44px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "8px", padding: "0 0.75rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "16px" }} />
              <button type="button" onClick={saveIndex} style={{ minHeight: "44px", padding: "0 1rem", borderRadius: "8px", border: "none", background: "var(--gold)", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, cursor: "pointer" }}>Save</button>
              <button type="button" onClick={() => { setEditingIndex(false); setIndexError(null); }} style={{ minHeight: "44px", padding: "0 0.8rem", borderRadius: "8px", border: "1px solid rgba(255,255,255,0.12)", background: "transparent", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>Cancel</button>
            </div>
            <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)" }}>From your GHIN app or club. Leave it empty and save to remove it.</span>
            {indexError && <span role="alert" style={{ fontSize: "0.8rem", color: "#eb8f7a", fontFamily: "var(--font-body)" }}>{indexError}</span>}
          </div>
        ) : (
          <button type="button" onClick={() => { setIndexDraft(official ? showIndex(official.index) : ""); setEditingIndex(true); }}
            style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "32px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.82rem", cursor: "pointer" }}>
            {official ? "Update official index" : "+ Add your official index (GHIN)"}
          </button>
        )}
      </div>

      {sectionLabel("Scoring")}
      <div style={{ background: "rgba(255,255,255,0.02)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "14px", padding: "0.75rem", marginBottom: "1.5rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        {showToggle ? (
          <div role="group" aria-label="Round length" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "4px", padding: "4px", background: "rgba(255,255,255,0.04)", borderRadius: "11px" }}>
            {[18, 9].map((n) => (
              <button key={n} type="button" aria-pressed={length === n} onClick={() => setLengthPick(n)}
                style={{ minHeight: "44px", borderRadius: "8px", border: "none", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.88rem", fontWeight: length === n ? 700 : 500,
                  background: length === n ? "rgba(196,160,80,0.18)" : "transparent", color: length === n ? "var(--gold)" : "rgba(240,232,216,0.65)" }}>
                {n} holes · {(n === 18 ? stats18 : stats9).count}
              </button>
            ))}
          </div>
        ) : (
          <div style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)", padding: "0 0.25rem" }}>{length}-hole rounds</div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}>
          {statCard("⛳", "Avg Score", avgScore)}
          {statCard("🏆", "Best Round", bestScore)}
        </div>
      </div>

      {sectionLabel("All rounds")}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.6rem", marginBottom: "1.5rem" }}>
        {smallCard("Avg vs Par", avgVsPar !== null ? (avgVsPar >= 0 ? "+" : "") + avgVsPar.toFixed(1) : null, "per 18 holes")}
        {smallCard("GIR", girRate !== null ? girRate + "%" : null, "greens hit")}
        {smallCard("FIR", firRate !== null ? firRate + "%" : null, "fairways hit")}
      </div>

      {sectionLabel("Practice tests")}
      {(() => {
        const taken = PRACTICE_TESTS.map((t) => ({ t, sum: testSummary(testResults, t.id) })).filter((x) => x.sum.count > 0);
        if (!taken.length) {
          return (
            <button type="button" onClick={() => onTabChange && onTabChange("tests")}
              style={{ width: "100%", marginBottom: "1.5rem", minHeight: "52px", padding: "0.75rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px dashed rgba(240,232,216,0.2)", borderRadius: "12px", color: "rgba(240,232,216,0.7)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", textAlign: "left" }}>
              Take a practice test to see your practice measured →
            </button>
          );
        }
        const arrow = { up: ["↑", "#6fcf97"], down: ["↓", "#e07b5a"], flat: ["→", "rgba(240,232,216,0.6)"] };
        return (
          <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", padding: "0.2rem 1rem", marginBottom: "1.5rem" }}>
            {taken.map(({ t, sum }, i) => (
              <button key={t.id} type="button" onClick={() => onTabChange && onTabChange("tests")}
                style={{ width: "100%", background: "none", border: "none", borderTop: i ? "1px solid rgba(255,255,255,0.06)" : "none", padding: "0.7rem 0", display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)" }}>
                <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                  <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--cream)" }}>{t.name}</span>
                  <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.55)" }}>{sum.count} result{sum.count === 1 ? "" : "s"} · best {sum.best}{t.max ? `/${t.max}` : ""}</span>
                </span>
                <Recent scores={sum.recent} max={t.max} />
                <span style={{ display: "flex", alignItems: "baseline", gap: "0.3rem", minWidth: "3.6rem", justifyContent: "flex-end" }}>
                  {sum.trend && <span style={{ fontSize: "0.85rem", color: arrow[sum.trend][1] }} aria-label={`trending ${sum.trend}`}>{arrow[sum.trend][0]}</span>}
                  <span style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums" }}>{sum.last}</span>
                  {t.max && <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.45)" }}>/{t.max}</span>}
                </span>
              </button>
            ))}
          </div>
        );
      })()}

      <div style={{ fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>Recent Rounds</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {recentRounds.map((r, i) => {
          const vp = r.summary?.vsPar;
          const vpStr = vp === 0 ? "E" : vp > 0 ? "+" + vp : String(vp);
          return (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "10px", padding: "0.875rem 1rem", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontWeight: "500", marginBottom: "0.15rem" }}>{r.course?.name || "Unknown Course"}</div>
                <div style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)" }}>{r.date}{r.tees?.name ? ` · ${r.tees.name} Tees` : ""}{lengthOf(r) ? ` · ${lengthOf(r)} holes` : ""}</div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums" }}>{r.summary?.total ?? "—"}</div>
                {vp !== null && vp !== undefined && <div style={{ fontSize: "0.75rem", color: vsParColor(vp), fontVariantNumeric: "tabular-nums", fontWeight: "600" }}>{vpStr}</div>}
                {diffByRound.get(r) && <div style={{ fontSize: "0.68rem", color: "rgba(240,232,216,0.45)", fontVariantNumeric: "tabular-nums" }}>Diff {diffByRound.get(r).value.toFixed(1)}{diffByRound.get(r).rounds.length > 1 ? " (9+9)" : ""}</div>}
              </div>
            </div>
          );
        })}
      </div>

      {onTabChange && (
        <button type="button" onClick={() => onTabChange("stats")}
          style={{ width: "100%", marginTop: "0.75rem", minHeight: "48px", background: "none", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer" }}>
          View all rounds & stats{rounds.length > 5 ? ` (${rounds.length})` : ""} →
        </button>
      )}

      {onTabChange && (
        <button onClick={() => onTabChange("round")}
          style={{ width: "100%", marginTop: "1.25rem", padding: "0.875rem", background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "10px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", fontWeight: "600", cursor: "pointer", letterSpacing: "0.04em" }}>
          + Log Another Round
        </button>
      )}
    </div>
  );
}
