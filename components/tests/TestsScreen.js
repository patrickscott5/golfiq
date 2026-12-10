"use client";
// components/tests/TestsScreen.js
// Benchmark practice tests: pick one your facilities allow, follow the setup, enter your score.
// Results build a personal best and a trend, so practice gets measured, not just felt.

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { listTestResults, saveTestResult } from "@/lib/db";
import { PRACTICE_TESTS, availableTests, resultMessage, testSummary } from "@/lib/practiceTests";

const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)", lineHeight: 1.2 };
const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 };
const card = { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px" };
const body = { fontFamily: "var(--font-body)", fontSize: "0.92rem", color: "var(--cream)", lineHeight: 1.5 };
const dim = { fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "rgba(240,232,216,0.65)", lineHeight: 1.45 };
const primaryBtn = {
  width: "100%", minHeight: "52px", borderRadius: "12px", border: "none", cursor: "pointer", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))",
  color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
};
const stepBtn = {
  width: "56px", height: "56px", borderRadius: "14px", border: "1px solid rgba(240,232,216,0.2)", background: "rgba(255,255,255,0.04)",
  color: "var(--cream)", fontSize: "1.6rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center",
};
const TREND = { up: "↑ trending up", down: "↓ trending down", flat: "→ holding steady" };

// Tiny bar strip of recent scores (no chart library needed).
export function Recent({ scores, max }) {
  if (scores.length < 2) return null;
  const top = max || Math.max(...scores, 1);
  return (
    <div aria-hidden="true" style={{ display: "flex", alignItems: "flex-end", gap: "3px", height: "22px" }}>
      {scores.map((s, i) => (
        <div key={i} style={{ width: "6px", height: `${Math.max(12, (s / top) * 100)}%`, borderRadius: "2px", background: i === scores.length - 1 ? "var(--gold)" : "rgba(196,160,80,0.35)" }} />
      ))}
    </div>
  );
}

function TestCard({ test, summary, onStart, locked }) {
  return (
    <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", alignItems: "center", gap: "0.8rem", opacity: locked ? 0.55 : 1 }}>
      <div style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.2rem" }}>
        <span style={{ ...body, fontWeight: 700 }}>{test.name}</span>
        <span style={dim}>{test.skill} · {test.minutes} min{locked ? ` · needs ${test.facility.toLowerCase()}` : ""}</span>
        {summary.count > 0 && (
          <span style={{ ...dim, color: "rgba(240,232,216,0.8)" }}>
            Last {summary.last}{test.max ? `/${test.max}` : ""} · Best {summary.best}{summary.trend ? ` · ${TREND[summary.trend]}` : ""}
          </span>
        )}
      </div>
      <Recent scores={summary.recent} max={test.max} />
      {!locked && (
        <button type="button" onClick={onStart} aria-label={`Take ${test.name}`}
          style={{ minHeight: "44px", padding: "0 0.9rem", borderRadius: "10px", border: "1px solid var(--gold)", background: "rgba(196,160,80,0.12)", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "0.85rem", cursor: "pointer", flexShrink: 0 }}>
          {summary.count ? "Retake" : "Take"}
        </button>
      )}
    </div>
  );
}

export function RunTest({ test, before, onSave, onBack, doneLabel = "Back to tests", backLabel = "← All tests" }) {
  const [score, setScore] = useState(test.max ? Math.round(test.max / 2) : 5);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [message, setMessage] = useState(null);
  const top = test.max ?? 99;
  const set = (v) => setScore(Math.max(0, Math.min(top, v)));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      await onSave(score);
      setMessage(resultMessage(test, score, before));
    } catch {
      setError("Couldn't save your score. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  if (message) {
    const best = /personal best|baseline/.test(message);
    return (
      <div style={{ textAlign: "center", padding: "2.5rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", animation: "fadeSlideIn 0.35s ease forwards" }}>
        <span style={{ fontSize: "2.6rem" }} aria-hidden="true">{best ? "🏆" : "📈"}</span>
        <h2 style={h2}>{score}{test.max ? <span style={{ color: "rgba(240,232,216,0.5)" }}> / {test.max}</span> : null}</h2>
        <p style={{ ...body, margin: 0, maxWidth: "320px" }}>{message}</p>
        <button type="button" onClick={onBack} style={{ ...primaryBtn, maxWidth: "260px" }}>{doneLabel}</button>
      </div>
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        <span style={eyebrow}>{test.skill} · {test.minutes} min</span>
        <h2 style={h2}>{test.name}</h2>
        {before.count > 0 && <span style={dim}>Last time {before.last}{test.max ? `/${test.max}` : ""} · Best {before.best}</span>}
      </div>

      <div style={{ ...card, padding: "1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <span style={eyebrow}>Setup</span>
        <ol style={{ margin: 0, paddingLeft: "1.2rem", display: "flex", flexDirection: "column", gap: "0.45rem" }}>
          {test.steps.map((s, i) => <li key={i} style={body}>{s}</li>)}
        </ol>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", alignItems: "center" }}>
        <span style={eyebrow}>{test.score}</span>
        <div style={{ display: "flex", alignItems: "center", gap: "1.25rem" }}>
          <button type="button" aria-label="One fewer" onClick={() => set(score - 1)} style={stepBtn}>−</button>
          <span style={{ fontFamily: "var(--font-display)", fontSize: "3rem", color: "var(--cream)", fontVariantNumeric: "tabular-nums", minWidth: "4.5rem", textAlign: "center" }} aria-live="polite">
            {score}{test.max ? <span style={{ fontSize: "1.2rem", color: "rgba(240,232,216,0.5)" }}>/{test.max}</span> : null}
          </span>
          <button type="button" aria-label="One more" onClick={() => set(score + 1)} style={stepBtn}>+</button>
        </div>
      </div>

      {error && <span role="alert" style={{ ...dim, color: "#eb8f7a" }}>{error}</span>}
      <button type="button" onClick={save} disabled={saving} style={{ ...primaryBtn, opacity: saving ? 0.7 : 1 }}>
        {saving ? "Saving…" : "Save score"} <Icon name="arrow" size={18} strokeWidth={2.2} />
      </button>
      <button type="button" onClick={onBack} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>{backLabel}</button>
    </div>
  );
}

export function TestsScreen({ answers }) {
  const [results, setResults] = useState(null);
  const [loadError, setLoadError] = useState(false);
  const [running, setRunning] = useState(null); // test id

  useEffect(() => {
    let cancelled = false;
    listTestResults().then((r) => { if (!cancelled) setResults(r); }).catch(() => { if (!cancelled) { setLoadError(true); setResults([]); } });
    return () => { cancelled = true; };
  }, []);

  const mine = availableTests(answers);
  const others = PRACTICE_TESTS.filter((t) => !mine.includes(t));

  if (running) {
    const test = PRACTICE_TESTS.find((t) => t.id === running);
    return (
      <RunTest test={test} before={testSummary(results || [], test.id)} onBack={() => setRunning(null)}
        onSave={async (score) => { const saved = await saveTestResult({ testId: test.id, score, max: test.max }); setResults((r) => [...(r || []), saved]); }} />
    );
  }

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
        <h2 style={h2}>Practice <em style={{ color: "var(--gold)" }}>tests</em></h2>
        <span style={dim}>5–10 minutes each. Take one every week or two to see if practice is working.</span>
      </div>
      {loadError && <span role="alert" style={{ ...dim, color: "#eb8f7a" }}>Couldn&apos;t load your results. Check your connection.</span>}
      {results === null ? <span style={dim}>Loading…</span> : (
        <>
          {mine.map((t) => <TestCard key={t.id} test={t} summary={testSummary(results, t.id)} onStart={() => setRunning(t.id)} />)}
          {others.length > 0 && (
            <>
              <span style={{ ...eyebrow, marginTop: "0.5rem", color: "rgba(240,232,216,0.5)" }}>Needs a facility you didn&apos;t pick</span>
              {others.map((t) => <TestCard key={t.id} test={t} summary={testSummary(results, t.id)} locked />)}
              <span style={dim}>Got access now? Change it under My Plan → Update availability.</span>
            </>
          )}
        </>
      )}
    </div>
  );
}
