"use client";
import { useState } from "react";
import { SCORECARD_CSS } from "@/components/round/scorecardStyles";
import { buildHolesFromAPI } from "@/lib/courseData";
import { computeGIR, pipClass, scoreLabel } from "@/lib/scoring";

export function HoleScorecardScreen({ courseData, onFinishRound, onBack }) {
  const holes = courseData._finalHoles || buildHolesFromAPI(courseData._holes, courseData.par);
  const tee = courseData._tee || {};
  const courseName = courseData._displayName || courseData.name || courseData.club_name || "Unknown Course";
  const teeColor = tee.color || "#9ca3af";
  const teeName = tee.name || "Unknown";

  const initState = () => holes.map(() => ({ score: null, putts: null, fairway: null }));
  const [holeState, setHoleState] = useState(initState);
  const [cur, setCur] = useState(0);
  const [cardKey, setCardKey] = useState(0);

  const h = holes[cur];
  const s = holeState[cur];

  function updateCur(patch) {
    setHoleState(prev => { const next = [...prev]; next[cur] = { ...next[cur], ...patch }; return next; });
  }

  function goTo(idx) { setCur(idx); setCardKey(k => k + 1); }
  function goNext() { if (cur < holes.length - 1) goTo(cur + 1); else onFinishRound({ courseData, holes, holeState }); }
  function goBack() { if (cur > 0) goTo(cur - 1); }

  // computed summary
  const played = holeState.filter(s => s.score !== null);
  const totalScore = played.reduce((a, s) => a + s.score, 0);
  const totalPar = holeState.reduce((a, s, i) => s.score !== null ? a + holes[i].par : a, 0);
  const totalPutts = played.filter(s => s.putts !== null).reduce((a, s) => a + s.putts, 0);
  const girCount = holes.filter((_, i) => computeGIR(holeState[i], holes[i]) === true).length;
  const girPlayed = holeState.filter((s, i) => s.score !== null && s.putts !== null).length;
  const firCount = holeState.filter((s, i) => holes[i].par !== 3 && s.fairway === "fairway").length;
  const firPlayed = holeState.filter((s, i) => holes[i].par !== 3 && s.score !== null).length;
  const diff = totalScore - totalPar;
  const vpText = played.length ? (diff === 0 ? "E" : (diff > 0 ? "+" : "") + diff) : "—";
  const vpCls = "sc-stat-val" + (played.length ? (diff > 0 ? " plus" : diff < 0 ? " under" : " even") : "");

  const { text: scoreLabelText, cls: scoreLabelCls } = scoreLabel(s.score, h.par);
  const gir = computeGIR(s, h);

  return (
    <>
      <style>{SCORECARD_CSS}</style>
      <div className="sc-shell">
        <div className="sc-course-header">
          <div className="sc-course-name">{courseName}</div>
          <div className="sc-course-meta">
            <span className="sc-tee-badge">
              <span className="sc-tee-dot" style={{ background: teeColor, border: teeColor === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
              {teeName} Tees
            </span>
            {courseData._layout && <span>{courseData._layout}</span>}
            {tee.rating && <span>Rating {tee.rating}</span>}
            {tee.slope && <><span style={{ color: "rgba(255,255,255,0.09)" }}>·</span><span>Slope {tee.slope}</span></>}
          </div>
        </div>

        <div className="sc-summary-strip">
          <div className="sc-stat"><div className="sc-stat-label">Score</div><div className="sc-stat-val">{played.length ? totalScore : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">vs Par</div><div className={vpCls}>{vpText}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">Putts</div><div className="sc-stat-val">{played.filter(s => s.putts !== null).length ? totalPutts : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">GIR</div><div className="sc-stat-val">{girPlayed ? `${girCount}/${girPlayed}` : "—"}</div></div>
          <div className="sc-stat"><div className="sc-stat-label">FIR</div><div className="sc-stat-val">{firPlayed ? `${firCount}/${firPlayed}` : "—"}</div></div>
        </div>

        <div className="sc-pips">
          {holes.map((_, i) => (
            <div key={i} className={pipClass(holeState, holes, i, cur)} onClick={() => goTo(i)}>{holes[i].number ?? i + 1}</div>
          ))}
        </div>

        <div className="sc-hole-card" key={cardKey}>
          <div className="sc-hole-header">
            <div className="sc-hole-num">
              <div className="sc-hole-num-label">Hole</div>
              <div className="sc-hole-num-val">{h.number ?? cur + 1}</div>
            </div>
            <div className="sc-hole-stats">
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Yards</div><div className="sc-hole-stat-val">{h.yards || "—"}</div></div>
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Par</div><div className="sc-hole-stat-val par">{h.par}</div></div>
              <div className="sc-hole-stat"><div className="sc-hole-stat-label">Hcp</div><div className="sc-hole-stat-val">{h.hcp || "—"}</div></div>
            </div>
          </div>

          <div className="sc-hole-body">
            <div>
              <span className="sc-section-label">Your Score</span>
              <div className="sc-score-row">
                <button className="sc-score-btn" onClick={() => updateCur({ score: s.score === null ? h.par : Math.max(1, s.score - 1) })}>−</button>
                <div className="sc-score-display">
                  <div className={`sc-score-num${scoreLabelCls ? " " + scoreLabelCls : ""}`}>{s.score === null ? "—" : s.score}</div>
                  <div className={`sc-score-lbl${scoreLabelCls ? " " + scoreLabelCls : ""}`}>{scoreLabelText}</div>
                </div>
                <button className="sc-score-btn" onClick={() => updateCur({ score: s.score === null ? h.par : Math.min(20, s.score + 1) })}>+</button>
              </div>
            </div>

            <div className={h.par === 3 ? "sc-fairway-dimmed" : ""}>
              <span className="sc-section-label">Tee Shot</span>
              <div className="sc-fw-compass">
                <button className={`sc-fw-arrow sc-fw-long${s.fairway === "long" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "long" ? null : "long" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="20,6 36,30 4,30" /></svg>
                  <span className="fw-lbl">Long</span>
                </button>
                <button className={`sc-fw-arrow sc-fw-left${s.fairway === "left" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "left" ? null : "left" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="6,20 30,4 30,36" /></svg>
                  <span className="fw-lbl">Left</span>
                </button>
                <button className={`sc-fw-fairway-btn${s.fairway === "fairway" ? " fairway-hit" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "fairway" ? null : "fairway" })}>
                  ✓ Fairway
                </button>
                <button className={`sc-fw-arrow sc-fw-right${s.fairway === "right" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "right" ? null : "right" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="34,20 10,4 10,36" /></svg>
                  <span className="fw-lbl">Right</span>
                </button>
                <button className={`sc-fw-arrow sc-fw-short${s.fairway === "short" ? " active" : ""}`} onClick={() => updateCur({ fairway: s.fairway === "short" ? null : "short" })}>
                  <svg width="40" height="40" viewBox="0 0 40 40"><polygon className="fw-shape" points="20,34 4,10 36,10" /></svg>
                  <span className="fw-lbl">Short</span>
                </button>
              </div>
            </div>

            <div>
              <span className="sc-section-label">Putts</span>
              <div className="sc-putts-row">
                {[1, 2, 3, 4, 0].map(p => (
                  <button key={p} className={`sc-putt-btn${s.putts === p ? " active" : ""}`} onClick={() => updateCur({ putts: s.putts === p ? null : p })}>{p}</button>
                ))}
              </div>
            </div>

            <div className="sc-gir-row">
              <span className="sc-gir-label">Green in Regulation (GIR)</span>
              <span className={`sc-gir-badge ${gir === null ? "sc-gir-no" : gir ? "sc-gir-yes" : "sc-gir-no"}`}>
                {gir === null ? "—" : gir ? "✓ Yes" : "✗ No"}
              </span>
            </div>

            <div className="sc-hole-nav">
              {cur > 0 && <button className="sc-nav-back" onClick={goBack}>← Back</button>}
              <button className="sc-nav-next" onClick={goNext}
                style={{ background: s.score !== null ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.08)", color: s.score !== null ? "var(--green-deep)" : "rgba(255,255,255,0.3)" }}>
                {cur === holes.length - 1 ? "Finish Round ✓" : "Next Hole →"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
