"use client";
import { useState } from "react";
import { CourseSearch } from "@/components/round/CourseSearch";
import { HoleCountSelector } from "@/components/round/HoleCountSelector";
import { HoleScorecardScreen } from "@/components/round/HoleScorecardScreen";
import { QuickRecap } from "@/components/round/QuickRecap";
import { RoundSummary } from "@/components/round/RoundSummary";
import { TeeSelector } from "@/components/round/TeeSelector";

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

export function RoundCheckIn({ plan, onBack, onComplete }) {
  const [roundStep, setRoundStep] = useState("search");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [finishedData, setFinishedData] = useState(null);
  const [siblings, setSiblings] = useState([]);

  function handleCourseSelected(course, sibs) { setSelectedCourse(course); setSiblings(sibs || []); setRoundStep("tee"); }
  function handleTeeSelected(courseWithTee) { setSelectedCourse(courseWithTee); setRoundStep("holes"); }
  function handleHolesChosen(courseWithHoles) { setSelectedCourse(courseWithHoles); setRoundStep("mode"); }
  function handleMode(mode) {
    try { localStorage.setItem(MODE_KEY, mode); } catch { /* storage unavailable: just don't remember */ }
    setRoundStep(mode === "recap" ? "recap" : "scorecard");
  }
  function handleFinishRound(data) { setFinishedData(data); setRoundStep("summary"); }
  function handleSaved() { setTimeout(() => onComplete ? onComplete() : onBack(), 1800); }

  if (roundStep === "search") return <CourseSearch onCourseSelected={handleCourseSelected} />;
  if (roundStep === "tee") return <TeeSelector course={selectedCourse} onTeeSelected={handleTeeSelected} onBack={() => setRoundStep("search")} />;
  if (roundStep === "holes") return <HoleCountSelector courseData={selectedCourse} siblings={siblings} onConfirm={handleHolesChosen} onBack={() => setRoundStep("tee")} />;
  if (roundStep === "mode") return <ModeChooser onChoose={handleMode} onBack={() => setRoundStep("holes")} />;
  if (roundStep === "recap") return <QuickRecap courseData={selectedCourse} onSave={handleSaved} onBack={() => setRoundStep("mode")} />;
  if (roundStep === "scorecard") return <HoleScorecardScreen courseData={selectedCourse} onFinishRound={handleFinishRound} onBack={() => setRoundStep("mode")} />;
  if (roundStep === "summary") return <RoundSummary courseData={finishedData.courseData} holes={finishedData.holes} holeState={finishedData.holeState} onSave={handleSaved} onBackToScorecard={() => setRoundStep("scorecard")} />;
  return null;
}
