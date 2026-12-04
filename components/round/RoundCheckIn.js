"use client";
import { useState } from "react";
import { CourseSearch } from "@/components/round/CourseSearch";
import { HoleCountSelector } from "@/components/round/HoleCountSelector";
import { HoleScorecardScreen } from "@/components/round/HoleScorecardScreen";
import { RoundSummary } from "@/components/round/RoundSummary";
import { TeeSelector } from "@/components/round/TeeSelector";

export function RoundCheckIn({ plan, onBack, onComplete }) {
  const [roundStep, setRoundStep] = useState("search");
  const [selectedCourse, setSelectedCourse] = useState(null);
  const [finishedData, setFinishedData] = useState(null);
  const [siblings, setSiblings] = useState([]);

  function handleCourseSelected(course, sibs) { setSelectedCourse(course); setSiblings(sibs || []); setRoundStep("tee"); }
  function handleTeeSelected(courseWithTee) { setSelectedCourse(courseWithTee); setRoundStep("holes"); }
  function handleHolesChosen(courseWithHoles) { setSelectedCourse(courseWithHoles); setRoundStep("scorecard"); }
  function handleFinishRound(data) { setFinishedData(data); setRoundStep("summary"); }
  function handleSaved() { setTimeout(() => onComplete ? onComplete() : onBack(), 1800); }

  if (roundStep === "search") return <CourseSearch onCourseSelected={handleCourseSelected} />;
  if (roundStep === "tee") return <TeeSelector course={selectedCourse} onTeeSelected={handleTeeSelected} onBack={() => setRoundStep("search")} />;
  if (roundStep === "holes") return <HoleCountSelector courseData={selectedCourse} siblings={siblings} onConfirm={handleHolesChosen} onBack={() => setRoundStep("tee")} />;
  if (roundStep === "scorecard") return <HoleScorecardScreen courseData={selectedCourse} onFinishRound={handleFinishRound} onBack={() => setRoundStep("holes")} />;
  if (roundStep === "summary") return <RoundSummary courseData={finishedData.courseData} holes={finishedData.holes} holeState={finishedData.holeState} onSave={handleSaved} onBackToScorecard={() => setRoundStep("scorecard")} />;
  return null;
}
