"use client";
import { useEffect, useState } from "react";
import { clearDraft, draftSummary, loadDraft, saveDraft } from "@/lib/roundDraft";
import { CourseSearch } from "@/components/round/CourseSearch";
import { HoleCountSelector } from "@/components/round/HoleCountSelector";
import { HoleScorecardScreen } from "@/components/round/HoleScorecardScreen";
import { QuickRecap } from "@/components/round/QuickRecap";
import { RoundSummary } from "@/components/round/RoundSummary";
import { TeeSelector } from "@/components/round/TeeSelector";
import { PostLogFeedback } from "@/components/coach/PostLogFeedback";

const MODE_KEY = "golfiq_round_mode";
const MODES = [
  { id: "recap", title: "Quick recap", body: "Your score, plus putts, fairways and greens if you tracked them. About 20 seconds." },
  { id: "holes", title: "Hole by hole", body: "Score, putts and fairway for every hole. Best stats, and works during the round." },
];

function lastMode() {
  try { return localStorage.getItem(MODE_KEY); } catch { return null; }
}

function ModeChooser({ onChoose, onBack }) {
  const remembered = lastMode();
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)" }}>
        How do you want to <em style={{ color: "var(--gold)" }}>log it?</em>
      </h2>
      {MODES.map((m) => (
        <button key={m.id} type="button" onClick={() => onChoose(m.id)}
          style={{ textAlign: "left", minHeight: "88px", padding: "1rem 1.1rem", borderRadius: "14px", cursor: "pointer", fontFamily: "var(--font-body)",
            border: m.id === remembered ? "1px solid var(--gold)" : "1px solid rgba(240,232,216,0.2)",
            background: m.id === remembered ? "rgba(196,160,80,0.1)" : "rgba(255,255,255,0.03)", display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <span style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--cream)" }}>
            {m.title}{m.id === remembered && <span style={{ marginLeft: "0.5rem", fontSize: "0.7rem", letterSpacing: "0.08em", textTransform: "uppercase", color: "var(--gold)" }}>Last time</span>}
          </span>
          <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.5 }}>{m.body}</span>
        </button>
      ))}
      <button type="button" onClick={onBack} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>← Back</button>
    </div>
  );
}

export function RoundCheckIn({ plan, onBack, onComplete, onAskCoach, resume = false }) {
  const [roundStep, setRoundStep] = useState("checking"); // checking for a round in progress first
  const [draft, setDraft] = useState(null);
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [finishedData, setFinishedData] = useState(null);
  const [siblings, setSiblings] = useState([]);
  const [savedRound, setSavedRound] = useState(null);

  // A round in progress: resume it straight away (from Home's Resume) or ask first.
  useEffect(() => {
    let cancelled = false;
    loadDraft().then((d) => {
      if (cancelled) return;
      if (d?.courseData && d?.holeState) {
        setDraft(d);
        if (resume) { setSelectedCourse(d.courseData); setRoundStep("scorecard"); }
        else setRoundStep("inProgress");
      } else setRoundStep("search");
    }).catch(() => { if (!cancelled) setRoundStep("search"); });
    return () => { cancelled = true; };
  }, [resume]);

  function resumeDraft() { setSelectedCourse(draft.courseData); setRoundStep("scorecard"); }
  async function discardDraft() { await clearDraft(); setDraft(null); setRoundStep("search"); }

  function handleCourseSelected(course, sibs) { setSelectedCourse(course); setSiblings(sibs || []); setRoundStep("tee"); }
  function handleTeeSelected(courseWithTee) { setSelectedCourse(courseWithTee); setRoundStep("holes"); }
  function handleHolesChosen(courseWithHoles) { setSelectedCourse(courseWithHoles); setRoundStep("mode"); }
  function handleMode(mode) {
    // A new hole-by-hole round replaces any old one in progress.
    if (mode !== "recap") { clearDraft(); setDraft(null); }
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* storage unavailable: just don't remember */ }
    setRoundStep(mode === "recap" ? "recap" : "scorecard");
  }
  function handleFinishRound(data) { setFinishedData(data); setRoundStep("summary"); }
  function handleSaved(round) { clearDraft(); setDraft(null); setSavedRound(round); setRoundStep("done"); }

  if (roundStep === "done" && savedRound) {
    const s = savedRound.summary || {};
    const vp = s.vsPar == null ? "" : s.vsPar === 0 ? "Even" : s.vsPar > 0 ? `+${s.vsPar}` : `${s.vsPar}`;
    return (
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", padding: "1.5rem 0", textAlign: "center", animation: "fadeSlideIn 0.35s ease forwards" }}>
        <div style={{ fontSize: "2.6rem" }} aria-hidden="true">⛳</div>
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: 400, color: "var(--cream)" }}>Round saved</h2>
        <span style={{ fontSize: "0.9rem", color: "rgba(240,232,216,0.7)", fontFamily: "var(--font-body)" }}>{s.total} {vp && `(${vp})`} at {savedRound.course?.name}</span>
        <PostLogFeedback kind="round" item={savedRound} plan={plan} onAskCoach={onAskCoach} />
        <div style={{ display: "flex", gap: "0.6rem", width: "100%" }}>
          <button type="button" onClick={onBack} style={{ flex: 1, minHeight: "52px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent", color: "rgba(240,232,216,0.85)", fontFamily: "var(--font-body)", fontSize: "0.95rem", cursor: "pointer" }}>Home</button>
          <button type="button" onClick={() => (onComplete ? onComplete() : onBack())} style={{ flex: 1, minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "0.95rem", cursor: "pointer" }}>See Progress</button>
        </div>
      </div>
    );
  }
  if (roundStep === "checking") return <div role="status" style={{ padding: "3rem 0", textAlign: "center", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.9rem" }}>Loading…</div>;
  if (roundStep === "inProgress" && draft) {
    const d = draftSummary(draft);
    const vp = d.vsPar === 0 ? "E" : d.vsPar > 0 ? `+${d.vsPar}` : `${d.vsPar}`;
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
        <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)" }}>You have a round <em style={{ color: "var(--gold)" }}>in progress</em></h2>
        <div style={{ background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "14px", padding: "1rem", fontFamily: "var(--font-body)", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
          <span style={{ fontWeight: 700, color: "var(--cream)" }}>{d.course}</span>
          <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.7)" }}>{d.played} of {d.of} holes{d.played ? ` · ${d.total} (${vp})` : ""}{d.stale ? " · from more than a day ago" : ""}</span>
        </div>
        <button type="button" onClick={resumeDraft} style={{ minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>Resume round</button>
        <button type="button" onClick={discardDraft} style={{ minHeight: "48px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent", color: "rgba(240,232,216,0.8)", fontFamily: "var(--font-body)", fontSize: "0.9rem", cursor: "pointer" }}>Discard it and start a new round</button>
      </div>
    );
  }
  if (roundStep === "search") return <CourseSearch onCourseSelected={handleCourseSelected} />;
  if (roundStep === "tee") return <TeeSelector course={selectedCourse} onTeeSelected={handleTeeSelected} onBack={() => setRoundStep("search")} />;
  if (roundStep === "holes") return <HoleCountSelector courseData={selectedCourse} siblings={siblings} onConfirm={handleHolesChosen} onBack={() => setRoundStep("tee")} />;
  if (roundStep === "mode") return <ModeChooser onChoose={handleMode} onBack={() => setRoundStep("holes")} />;
  if (roundStep === "recap") return <QuickRecap courseData={selectedCourse} onSave={handleSaved} onBack={() => setRoundStep("mode")} />;
  if (roundStep === "scorecard") return <HoleScorecardScreen courseData={selectedCourse} onFinishRound={handleFinishRound}
    onBack={() => (draft ? onBack() : setRoundStep("mode"))}
    initialHoleState={draft?.holeState} initialCur={draft?.cur || 0}
    onProgress={({ holes, holeState, cur }) => setDraft(saveDraft({ courseData: selectedCourse, holes, holeState, cur, startedAt: draft?.startedAt }))} />;
  if (roundStep === "summary") return <RoundSummary courseData={finishedData.courseData} holes={finishedData.holes} holeState={finishedData.holeState} onSave={handleSaved} onBackToScorecard={() => setRoundStep("scorecard")} />;
  return null;
}
