"use client";
// components/stats/StatsScreen.js
// The deep end of Progress: scoring by par, scrambling, putts and drops, then every round with its
// full scorecard. Hole-by-hole stats come from hole-by-hole rounds only.

import { useEffect, useState } from "react";
import { listRounds } from "@/lib/db";
import { differentials } from "@/lib/handicap";
import { isHoleByHole, lengthOf, parStats, perRoundStats, scrambling } from "@/lib/roundStats";

const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)" };
const label = { fontSize: "0.62rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", marginBottom: "0.6rem" };
const card = { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px" };
const sign = (v) => (v == null ? "" : v === 0 ? "E" : v > 0 ? `+${v}` : `${v}`);
const vpColor = (v) => (v > 0 ? "#e07b5a" : v < 0 ? "#6fcf97" : "var(--gold)");
const FW = { fairway: "✓", left: "←", right: "→", long: "↑", short: "↓" };

function Tile({ big, small, sub }) {
  return (
    <div style={{ ...card, padding: "0.8rem 0.75rem", minWidth: 0 }}>
      <div style={{ fontFamily: "var(--font-display)", fontSize: "1.45rem", color: big == null ? "rgba(240,232,216,0.3)" : "var(--cream)", fontVariantNumeric: "tabular-nums" }}>{big ?? "—"}</div>
      <div style={{ fontSize: "0.66rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>{small}</div>
      {sub && <div style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", marginTop: "0.1rem" }}>{sub}</div>}
    </div>
  );
}

// Score trend: the last 10 rounds of each length, oldest to newest. One y-axis (strokes); in "All"
// both lengths share it as two colored lines. Colors checked for colorblind separation on the dark surface.
const SERIES = { 18: { color: "#B8923F", name: "18 holes" }, 9: { color: "#4A92D6", name: "9 holes" } };

function ScoreTrend({ rounds, lengths }) {
  const [hover, setHover] = useState(null); // { key, i }
  const series = lengths.map((len) => ({
    len, ...SERIES[len],
    pts: rounds.filter((r) => lengthOf(r) === len && r.summary?.total).slice(-10),
  })).filter((s) => s.pts.length >= 2);

  if (!series.length) {
    return <div style={{ ...card, padding: "1rem", fontSize: "0.82rem", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", marginBottom: "0.6rem" }}>Log 2 or more {lengths.length === 1 ? `${lengths[0]}-hole ` : ""}rounds to see your score trend.</div>;
  }

  const W = 600, H = 220, L = 36, R = 12, T = 14, B = 26; // no end labels, so the lines run nearly to the edge
  const all = series.flatMap((s) => s.pts.map((r) => r.summary.total));
  const lo = Math.floor((Math.min(...all) - 2) / 5) * 5, hi = Math.ceil((Math.max(...all) + 2) / 5) * 5;
  const step = (hi - lo) / 5 <= 2 ? 2 : (hi - lo) <= 30 ? 5 : 10;
  const ticks = []; for (let v = Math.ceil(lo / step) * step; v <= hi; v += step) ticks.push(v);
  const maxN = Math.max(...series.map((s) => s.pts.length));
  const x = (i, n) => L + ((W - L - R) * (i + (maxN - n))) / Math.max(1, maxN - 1); // newest points line up on the right
  const y = (v) => T + ((H - T - B) * (hi - v)) / (hi - lo);
  const hp = hover && series.find((s) => s.len === hover.len)?.pts[hover.i];

  return (
    <div style={{ ...card, padding: "0.75rem 0.75rem 0.5rem", marginBottom: "0.6rem", position: "relative" }}>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem 0.75rem", justifyContent: "space-between", alignItems: "center", marginBottom: "0.25rem", fontFamily: "var(--font-body)" }}>
        <span style={{ fontSize: "0.8rem", color: "var(--cream)", fontWeight: 600 }}>Score trend <span style={{ color: "rgba(240,232,216,0.5)", fontWeight: 400 }}>· last {maxN} · lower is better</span></span>
        {series.length > 1 && (
          <span style={{ display: "flex", gap: "0.75rem", fontSize: "0.72rem", color: "rgba(240,232,216,0.75)" }}>
            {series.map((s) => <span key={s.len} style={{ display: "flex", alignItems: "center", gap: "0.3rem" }}><span style={{ width: "14px", height: "2px", background: s.color, borderRadius: "1px" }} />{s.name}</span>)}
          </span>
        )}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} width="100%" role="img" style={{ display: "block", overflow: "visible" }}
        aria-label={series.map((s) => `${s.name}: ${s.pts.map((r) => r.summary.total).join(", ")}`).join("; ")}
        onMouseLeave={() => setHover(null)}>
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgba(240,232,216,0.08)" strokeWidth="1" />
            <text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="rgba(240,232,216,0.45)" fontFamily="var(--font-body)">{v}</text>
          </g>
        ))}
        <text x={L} y={H - 6} fontSize="11" fill="rgba(240,232,216,0.45)" fontFamily="var(--font-body)">Older</text>
        <text x={W - R} y={H - 6} textAnchor="end" fontSize="11" fill="rgba(240,232,216,0.45)" fontFamily="var(--font-body)">Latest</text>
        {hp && <line x1={x(hover.i, series.find((s) => s.len === hover.len).pts.length)} x2={x(hover.i, series.find((s) => s.len === hover.len).pts.length)} y1={T} y2={H - B} stroke="rgba(240,232,216,0.25)" strokeWidth="1" strokeDasharray="3 3" />}
        {series.map((s) => (
          <g key={s.len}>
            <polyline fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round"
              points={s.pts.map((r, i) => `${x(i, s.pts.length)},${y(r.summary.total)}`).join(" ")} />
            {s.pts.map((r, i) => (
              <circle key={i} cx={x(i, s.pts.length)} cy={y(r.summary.total)} r={hover?.len === s.len && hover.i === i ? 5.5 : 4} fill={s.color} stroke="#1c2f22" strokeWidth="2" />
            ))}
            {/* Bigger invisible targets for tap and hover */}
            {s.pts.map((r, i) => (
              <circle key={`hit${i}`} cx={x(i, s.pts.length)} cy={y(r.summary.total)} r="16" fill="transparent" style={{ cursor: "pointer" }}
                onMouseEnter={() => setHover({ len: s.len, i })} onClick={() => setHover({ len: s.len, i })} />
            ))}
          </g>
        ))}
      </svg>
      {hp && (
        <div role="status" style={{ display: "flex", justifyContent: "space-between", gap: "0.75rem", padding: "0.45rem 0.25rem 0.1rem", borderTop: "1px solid rgba(255,255,255,0.06)", fontSize: "0.78rem", fontFamily: "var(--font-body)", color: "rgba(240,232,216,0.75)" }}>
          <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{hp.date} · {hp.course?.name || "Round"}</span>
          <span style={{ color: "var(--cream)", fontWeight: 700, whiteSpace: "nowrap" }}>{hp.summary.total} <span style={{ color: vpColor(hp.summary.vsPar), fontWeight: 600 }}>{sign(hp.summary.vsPar)}</span></span>
        </div>
      )}
    </div>
  );
}

function Scorecard({ round }) {
  const holes = (round.holes || []).filter((h) => h?.score != null);
  const s = round.summary || {};
  if (!holes.length) {
    return (
      <div style={{ padding: "0.25rem 0 0.75rem", fontSize: "0.82rem", color: "rgba(240,232,216,0.7)", fontFamily: "var(--font-body)", lineHeight: 1.6 }}>
        Quick recap: {[s.putts ? `${s.putts} putts` : null, s.fir ? `fairways ${s.fir}` : null, s.gir ? `greens ${s.gir}` : null, s.penalties != null ? `${s.penalties} penalties` : null].filter(Boolean).join(" · ") || "score only"}.
      </div>
    );
  }
  const cell = { padding: "0.35rem 0.2rem", textAlign: "center", fontVariantNumeric: "tabular-nums" };
  return (
    <div style={{ overflowX: "auto", paddingBottom: "0.75rem" }}>
      <table style={{ width: "100%", borderCollapse: "collapse", fontFamily: "var(--font-body)", fontSize: "0.82rem", color: "var(--cream)" }}>
        <thead>
          <tr style={{ color: "rgba(240,232,216,0.5)", fontSize: "0.7rem", textTransform: "uppercase", letterSpacing: "0.06em" }}>
            {["Hole", "Par", "Score", "Putts", "FW", "Drops"].map((t) => <th key={t} style={{ ...cell, fontWeight: 600 }}>{t}</th>)}
          </tr>
        </thead>
        <tbody>
          {holes.map((h) => {
            const d = h.score - h.par;
            return (
              <tr key={h.number} style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
                <td style={{ ...cell, color: "rgba(240,232,216,0.6)" }}>{h.number}</td>
                <td style={cell}>{h.par}</td>
                <td style={{ ...cell, fontWeight: 700, color: d < 0 ? "#6fcf97" : d === 0 ? "var(--cream)" : d === 1 ? "#e07b5a" : "#c0392b" }}>{h.score}</td>
                <td style={cell}>{h.putts ?? "—"}</td>
                <td style={cell}>{h.par === 3 ? "" : FW[h.fairway] || "—"}</td>
                <td style={{ ...cell, color: h.drops ? "#e07b5a" : "rgba(240,232,216,0.35)" }}>{h.drops || "·"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export function StatsScreen({ onBack }) {
  const [rounds, setRounds] = useState(null);
  const [open, setOpen] = useState(null); // round id
  const [filter, setFilter] = useState("all"); // all | 18 | 9

  useEffect(() => {
    let cancelled = false;
    listRounds().then((r) => { if (!cancelled) setRounds(r); }).catch(() => { if (!cancelled) setRounds([]); });
    return () => { cancelled = true; };
  }, []);

  if (rounds === null) return <div role="status" style={{ padding: "3rem 0", textAlign: "center", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>Loading your stats…</div>;

  const hbh = rounds.filter(isHoleByHole);
  const par = parStats(hbh);
  const scr = scrambling(hbh);
  const per = perRoundStats(hbh);
  const diffs = new Map(differentials(rounds).flatMap((d) => d.rounds.map((r) => [r, d])));
  const shown = [...rounds].reverse().filter((r) => filter === "all" || lengthOf(r) === Number(filter));

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        {onBack && <button type="button" onClick={onBack} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "36px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.82rem", cursor: "pointer" }}>← Progress</button>}
        <h2 style={h2}>Your <em style={{ color: "var(--gold)" }}>stats</em></h2>
        <span style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.55)", fontFamily: "var(--font-body)" }}>
          {hbh.length ? `Hole-by-hole stats from ${hbh.length} round${hbh.length === 1 ? "" : "s"}` : "Score a round hole by hole to unlock these stats"}
          {rounds.length > hbh.length ? ` · ${rounds.length - hbh.length} quick recap${rounds.length - hbh.length === 1 ? "" : "s"} not included` : ""}
        </span>
      </div>

      <div>
        <div style={label}>Scoring by par</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.5rem" }}>
          {[3, 4, 5].map((p) => (
            <Tile key={p} big={par[p].avg?.toFixed(2)} small={`Par ${p}s`} sub={par[p].avg == null ? `${par[p].holes} holes` : <span style={{ color: vpColor(par[p].vsPar) }}>{sign(par[p].vsPar)} · {par[p].holes} holes</span>} />
          ))}
        </div>
      </div>

      <div>
        <div style={label}>Short game & mistakes</div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
          <Tile big={scr.pct != null ? `${scr.pct}%` : null} small="Scrambling" sub={scr.chances ? `${scr.made} of ${scr.chances} missed greens saved` : "par or better after missing a green"} />
          <Tile big={per.putts} small="Putts / 18 holes" />
          <Tile big={per.threePutts} small="3-putts / 18 holes" />
          <Tile big={per.drops} small="Drops / 18 holes" sub="penalty strokes" />
        </div>
      </div>

      <div>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
          <div style={label}>All rounds · {rounds.length}</div>
          <div role="group" aria-label="Filter rounds" style={{ display: "flex", gap: "0.3rem" }}>
            {[["all", "All"], ["18", "18"], ["9", "9"]].map(([id, t]) => (
              <button key={id} type="button" aria-pressed={filter === id} onClick={() => setFilter(id)}
                style={{ minHeight: "32px", padding: "0 0.65rem", borderRadius: "8px", border: filter === id ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)", background: filter === id ? "rgba(196,160,80,0.15)" : "transparent", color: filter === id ? "var(--gold)" : "rgba(240,232,216,0.65)", fontFamily: "var(--font-body)", fontSize: "0.75rem", cursor: "pointer" }}>
                {t}
              </button>
            ))}
          </div>
        </div>
        <ScoreTrend rounds={rounds} lengths={filter === "all" ? [18, 9] : [Number(filter)]} />
        <div style={{ display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          {shown.map((r) => {
            const vp = r.summary?.vsPar;
            const d = diffs.get(r);
            const isOpen = open === r.id;
            return (
              <div key={r.id} style={{ ...card, padding: "0 0.9rem" }}>
                <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : r.id)}
                  style={{ width: "100%", minHeight: "60px", background: "none", border: "none", padding: "0.6rem 0", display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)" }}>
                  <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.15rem" }}>
                    <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--cream)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{r.course?.name || "Round"}</span>
                    <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.5)" }}>
                      {[r.date, r.layout || (r.tees?.name ? `${r.tees.name} tees` : null), lengthOf(r) ? `${lengthOf(r)} holes` : null, d ? `Diff ${d.value.toFixed(1)}${d.rounds.length > 1 ? " (9+9)" : ""}` : null].filter(Boolean).join(" · ")}
                    </span>
                  </span>
                  <span style={{ fontFamily: "var(--font-display)", fontSize: "1.3rem", color: "var(--cream)" }}>{r.summary?.total ?? "—"}</span>
                  {vp != null && <span style={{ fontSize: "0.75rem", fontWeight: 600, minWidth: "2rem", textAlign: "right", color: vpColor(vp) }}>{sign(vp)}</span>}
                </button>
                {isOpen && <Scorecard round={r} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
