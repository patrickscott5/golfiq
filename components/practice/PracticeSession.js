"use client";
// components/practice/PracticeSession.js
// A guided practice session: what kind of session → where are you practicing → how many balls (range only) → the coach builds
// today's session → do it one block per screen → log it with one tap.

import { useEffect, useMemo, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { listPracticeSessions, listRounds, listTestResults, savePracticeSession, saveTestResult } from "@/lib/db";
import { RunTest } from "@/components/tests/TestsScreen";
import { PostLogFeedback } from "@/components/coach/PostLogFeedback";
import { pickSessionTest, testSummary } from "@/lib/practiceTests";
import { reviewCandidates } from "@/lib/reviewPicker";
import { nextPlanSession } from "@/lib/planProgress";
import { BALL_RANGES, defaultBallRange, sizeSession } from "@/lib/sessionMath";
import { FACILITIES, ISSUE_WINDOW_DAYS, MINUTE_OPTIONS, SESSION_TYPES, buildTodaySession, defaultMinutes, recentIssues } from "@/lib/sessionBuilder";

const KIND_LABEL = { warmup: "Warm-up", main: "Main focus", secondary: "Second focus", finish: "Finish" };
const FEELS = [
  { value: "great", label: "Great" },
  { value: "good", label: "Good" },
  { value: "okay", label: "Okay" },
  { value: "rough", label: "Rough" },
];
const DURATIONS = ["15–30 min", "30–60 min", "1–2 hours", "2+ hours"];

const h2 = { margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.5rem", color: "var(--cream)", lineHeight: 1.2 };
const label = { fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", fontWeight: 600, color: "var(--gold)" };
const primaryBtn = (enabled = true) => ({
  width: "100%", minHeight: "52px", borderRadius: "12px", border: "none", cursor: enabled ? "pointer" : "not-allowed",
  background: enabled ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.06)",
  color: enabled ? "var(--green-deep)" : "rgba(240,232,216,0.35)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem",
  display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem",
});
const secondaryBtn = {
  minHeight: "52px", padding: "0 1.1rem", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent",
  color: "rgba(240,232,216,0.8)", fontFamily: "var(--font-body)", fontSize: "0.95rem", cursor: "pointer",
};
const chip = (active) => ({
  minHeight: "48px", padding: "0 0.9rem", borderRadius: "12px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.92rem",
  fontWeight: active ? 700 : 500, border: active ? "1px solid var(--gold)" : "1px solid rgba(240,232,216,0.2)",
  background: active ? "rgba(196,160,80,0.16)" : "transparent", color: active ? "var(--gold)" : "rgba(240,232,216,0.8)",
});

// A rough guess at how long a session took, for the log (about 45 seconds a ball, plus green time).
function estimateDuration(sized, minutes) {
  const ballBlocks = sized.blocks.filter((b) => b.unit === "balls");
  const balls = ballBlocks.reduce((n, b) => n + b.amount, 0);
  const total = (ballBlocks.length ? (balls * 45) / 60 : 0) + (sized.blocks.some((b) => b.unit === "minutes") ? minutes : 0);
  return total <= 30 ? DURATIONS[0] : total <= 60 ? DURATIONS[1] : total <= 120 ? DURATIONS[2] : DURATIONS[3];
}

// Old-style plan sessions (no blocks) still work as a one-block session.
function asBlockSession(planSession) {
  if (Array.isArray(planSession?.blocks) && planSession.blocks.length) return planSession;
  return { ...planSession, blocks: [{ kind: "main", name: planSession?.focus, share: 100, drills: planSession?.drills || [] }] };
}

export function PracticeSession({ plan, answers, onDone, onLogManually, onAskCoach }) {
  const [stage, setStage] = useState("setup"); // setup | building | block | test | log | saved
  const [sessionType, setSessionType] = useState("plan");
  const [issue, setIssue] = useState("");
  const [rounds, setRounds] = useState([]);
  const [testResults, setTestResults] = useState([]);
  const [sessionTest, setSessionTest] = useState(null); // { id, name, score, max } once taken
  const [chosenTest, setChosenTest] = useState(null); // picked when the session is built
  const [testDismissed, setTestDismissed] = useState(false);
  const [reviewKey, setReviewKey] = useState(null); // null = the suggested one
  const [showAllReview, setShowAllReview] = useState(false);
  const [facilityIds, setFacilityIds] = useState([]);
  const [rangeId, setRangeId] = useState(() => defaultBallRange(answers));
  const [minutes, setMinutes] = useState(null); // null = use the default for today's mix
  const [history, setHistory] = useState([]);
  const [session, setSession] = useState(null);
  const [notice, setNotice] = useState(null);
  const [blockIndex, setBlockIndex] = useState(0);
  const [feel, setFeel] = useState(null);
  const [duration, setDuration] = useState(null);
  const [wins, setWins] = useState("");
  const [struggles, setStruggles] = useState("");
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedItem, setSavedItem] = useState(null); // what was saved, for the coach's feedback

  useEffect(() => {
    listPracticeSessions().then(setHistory).catch(() => {});
    listRounds().then(setRounds).catch(() => {});
    listTestResults().then(setTestResults).catch(() => {});
  }, []);

  const picked = FACILITIES.filter((f) => facilityIds.includes(f.id));
  const hasBalls = picked.some((f) => f.unit === "balls");
  const hasMinutes = picked.some((f) => f.unit === "minutes");
  // On a plan day, a split session (range then short game) suggests how long the short game part is.
  const planNext = nextPlanSession(plan, history).session;
  const planShortGame = sessionType === "plan" && hasBalls && Number(planNext?.short_game_minutes) > 0
    ? MINUTE_OPTIONS.reduce((a, b) => (Math.abs(b - planNext.short_game_minutes) < Math.abs(a - planNext.short_game_minutes) ? b : a))
    : null;
  const todayMinutes = minutes ?? planShortGame ?? defaultMinutes(answers, hasBalls);
  const ballRange = BALL_RANGES.find((r) => r.id === rangeId);
  const sized = session ? sizeSession(session, rangeId, todayMinutes) : null;
  const block = sized?.blocks[blockIndex];

  const typeInfo = SESSION_TYPES.find((t) => t.id === sessionType);
  const candidates = useMemo(() => reviewCandidates({ plan, practiceSessions: history, rounds, testResults }), [plan, history, rounds, testResults]);
  const reviewTarget = candidates.find((c) => c.key === reviewKey) || candidates[0] || null;
  const needsIssue = sessionType === "issue" && !issue.trim();
  const canBuild = picked.length > 0 && !needsIssue;

  function pickType(id) {
    setSessionType(id);
    // A pre-round warm-up is short: a small bucket and a quick roll on the green.
    if (id === "warmup") { setRangeId("25-50"); setMinutes(15); }
    else if (sessionType === "warmup") { setRangeId(defaultBallRange(answers)); setMinutes(null); }
  }

  function toggleFacility(id) {
    setFacilityIds((ids) => (ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]));
  }

  async function build() {
    setStage("building");
    setNotice(null);
    const suggested = nextPlanSession(plan, history).session;
    const args = { plan, answers, facilityIds, ballRange, minutes: todayMinutes, suggestedFocus: suggested?.focus, recent: history, sessionType, issue, reviewTarget: sessionType === "review" ? reviewTarget : null };
    try {
      // One automatic retry: a dropped connection or a reply cut short usually works the second time.
      let built;
      try {
        built = await buildTodaySession(args);
      } catch (first) {
        console.warn("Session build failed, retrying:", first);
        built = await buildTodaySession(args);
      }
      setSession(built);
      setChosenTest(pickSessionTest({ facilityIds, session: built, results: testResults }));
    } catch (e) {
      console.error("Session build failed twice:", e);
      // Never leave a golfer at the range with nothing: fall back to the plan's next session.
      if (!suggested) {
        setNotice(`Couldn't build a session right now (${e.message}). Check your connection and try again.`);
        setStage("setup");
        return;
      }
      setSession(asBlockSession(suggested));
      setChosenTest(pickSessionTest({ facilityIds, session: asBlockSession(suggested), results: testResults }));
      setSessionType("plan"); // what they'll actually do is the plan session, so log it as one
      setNotice(`Couldn't build a custom session just now (${e.message}), so here's the next session from your plan.`);
    }
    setBlockIndex(0);
    setStage("block");
  }

  // One short test, matched to today's facilities and focus, is picked when the session is built
  // (so saving a score can't swap it) and offered on the finish block, while there are balls left.
  const offerTest = chosenTest;
  const finishIndex = sized ? sized.blocks.map((b) => b.kind).lastIndexOf("finish") : -1; // -1: no finish block, no offer

  function startLog() {
    setDuration((d) => d || estimateDuration(sized, todayMinutes));
    setStage("log");
  }

  async function save() {
    if (!feel || saving) return;
    setSaving(true);
    setSaveError(null);
    try {
      const details = {
        location: picked.map((f) => f.log).filter((v, i, a) => a.indexOf(v) === i).join(" + ") || "Practice",
        duration,
        focus: [session.focus],
        drills: sized.blocks.flatMap((b) => b.drills.map((d) => d.name)),
        feel,
        wins,
        struggles,
        notes: "",
        source: "guided",
        test: sessionTest,
        sessionType,
        issue: sessionType === "issue" ? issue.trim() : "",
        priority: session.priority || (sessionType === "review" ? reviewTarget?.priority || "" : ""),
        facilities: picked.map((f) => f.label),
        ballRange: hasBalls ? ballRange?.label : null,
        blocks: sized.blocks.map((b) => ({ kind: b.kind, name: b.name, unit: b.unit, amount: b.amount })),
      };
      await savePracticeSession(details);
      setSavedItem(details);
      setHistory((h) => [...h, { sessionType, issue, focus: [session.focus], date: new Date().toISOString().slice(0, 10) }]);
      setStage("saved");
    } catch {
      setSaveError("Couldn't save your session. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  // ── 1. Setup ──
  if (stage === "setup") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1.5rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <h2 style={h2}>Start a <em style={{ color: "var(--gold)" }}>session</em></h2>
          <p style={{ margin: 0, fontSize: "0.88rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.5 }}>Tell your coach what today is for and where you are. It&apos;ll build the session around your plan.</p>
        </div>

        {notice && <div role="alert" style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.85rem", color: "#eb8f7a", lineHeight: 1.5 }}>{notice}</div>}

        <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <legend style={{ ...label, marginBottom: "0.6rem" }}>What kind of session?</legend>
          {SESSION_TYPES.map((t) => {
            const active = t.id === sessionType;
            return (
              <button key={t.id} type="button" aria-pressed={active} onClick={() => pickType(t.id)}
                style={{ ...chip(active), minHeight: "60px", padding: "0.6rem 0.9rem", textAlign: "left", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: "0.15rem" }}>
                <span>{t.label}</span>
                <span style={{ fontSize: "0.78rem", fontWeight: 400, color: "rgba(240,232,216,0.6)" }}>{t.hint}</span>
              </button>
            );
          })}
        </fieldset>

        {sessionType === "issue" && (
          <label style={{ display: "flex", flexDirection: "column", gap: "0.5rem", animation: "fadeSlideIn 0.25s ease forwards" }}>
            <span style={label}>What are you seeing?</span>
            <textarea value={issue} onChange={(e) => setIssue(e.target.value)} rows={3} maxLength={500}
              placeholder="e.g. Shanking my wedges since last weekend"
              style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "16px", padding: "0.75rem", resize: "vertical", outline: "none" }} />
            <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.55)" }}>Ball flight, contact, a feeling: whatever you&apos;d tell a coach.</span>
          </label>
        )}

        {sessionType === "review" && (
          <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem", animation: "fadeSlideIn 0.25s ease forwards" }}>
            <legend style={{ ...label, marginBottom: "0.6rem" }}>What to review</legend>
            {candidates.length === 0 ? (
              <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.5 }}>
                Nothing logged yet, so your coach will start with your top priority{plan?.priorities?.[0]?.area ? `: ${plan.priorities[0].area}` : ""}.
              </span>
            ) : (
              <>
                {(showAllReview ? candidates : candidates.slice(0, 4)).map((c, i) => {
                  const active = c.key === reviewTarget?.key;
                  return (
                    <button key={c.key} type="button" aria-pressed={active} onClick={() => setReviewKey(c.key)}
                      style={{ ...chip(active), minHeight: "56px", padding: "0.55rem 0.9rem", textAlign: "left", display: "flex", flexDirection: "column", alignItems: "flex-start", justifyContent: "center", gap: "0.15rem" }}>
                      <span style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                        {c.label}
                        {i === 0 && <span style={{ fontSize: "0.68rem", letterSpacing: "0.08em", textTransform: "uppercase", fontWeight: 700, color: "var(--green-deep)", background: "var(--gold)", borderRadius: "6px", padding: "0.1rem 0.4rem" }}>Suggested</span>}
                      </span>
                      <span style={{ fontSize: "0.78rem", fontWeight: 400, color: c.slipped ? "rgba(235,143,122,0.9)" : "rgba(240,232,216,0.6)" }}>{c.reason}</span>
                    </button>
                  );
                })}
                {candidates.length > 4 && (
                  <button type="button" onClick={() => setShowAllReview((v) => !v)} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.65)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>
                    {showAllReview ? "Show fewer" : `Show all ${candidates.length}`}
                  </button>
                )}
              </>
            )}
          </fieldset>
        )}

        <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <legend style={{ ...label, marginBottom: "0.6rem" }}>What are you practicing today?</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
            {FACILITIES.map((f) => (
              <button key={f.id} type="button" aria-pressed={facilityIds.includes(f.id)} onClick={() => toggleFacility(f.id)} style={chip(facilityIds.includes(f.id))}>
                {f.label}
              </button>
            ))}
          </div>
          <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.55)" }}>Pick all that apply.</span>
        </fieldset>

        {hasBalls && (
          <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem", animation: "fadeSlideIn 0.25s ease forwards" }}>
            <legend style={{ ...label, marginBottom: "0.6rem" }}>How many balls today?</legend>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.4rem" }}>
              {BALL_RANGES.map((r) => (
                <button key={r.id} type="button" aria-pressed={r.id === rangeId} onClick={() => setRangeId(r.id)} style={{ ...chip(r.id === rangeId), padding: 0 }}>{r.label}</button>
              ))}
            </div>
          </fieldset>
        )}

        {hasMinutes && (
          <fieldset style={{ border: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.6rem", animation: "fadeSlideIn 0.25s ease forwards" }}>
            <legend style={{ ...label, marginBottom: "0.6rem" }}>{hasBalls ? "Time on the green / short game" : "About how long?"}</legend>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.4rem" }}>
              {MINUTE_OPTIONS.map((m) => (
                <button key={m} type="button" aria-pressed={m === todayMinutes} onClick={() => setMinutes(m)} style={{ ...chip(m === todayMinutes), padding: 0 }}>{m} min</button>
              ))}
            </div>
          </fieldset>
        )}

        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <button type="button" disabled={!canBuild} onClick={build} style={primaryBtn(canBuild)}>
            {sessionType === "warmup" ? "Build my warm-up" : "Build my session"} <Icon name="arrow" size={18} strokeWidth={2.2} />
          </button>
          <button type="button" onClick={onLogManually} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.65)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>
            Already practiced? Log it instead
          </button>
        </div>
      </div>
    );
  }

  // ── 2. Building ──
  if (stage === "building") {
    return (
      <div role="status" style={{ textAlign: "center", padding: "3rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1.25rem" }}>
        <div style={{ position: "relative", width: "64px", height: "64px" }}>
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid rgba(196,160,80,0.15)" }} />
          <div style={{ position: "absolute", inset: 0, borderRadius: "50%", border: "2px solid transparent", borderTopColor: "var(--gold)", animation: "spin 1.2s linear infinite" }} />
        </div>
        <h2 style={{ ...h2, fontSize: "1.3rem" }}>Building your session…</h2>
        <p style={{ margin: 0, fontSize: "0.85rem", color: "rgba(240,232,216,0.65)", maxWidth: "300px", lineHeight: 1.5 }}>
          Your coach is fitting {sessionType === "plan" ? "today's practice" : typeInfo.label.toLowerCase()} to {picked.map((f) => f.label.toLowerCase()).join(" and ")}{hasBalls ? ` and ${ballRange?.label} balls` : ""}.
        </p>
      </div>
    );
  }

  // ── 3. One block per screen ──
  if (stage === "block" && block) {
    const count = sized.blocks.length;
    const last = blockIndex === count - 1;
    const unitWord = block.unit === "balls" ? "balls" : "min";
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", animation: "fadeSlideIn 0.25s ease forwards" }}>
        {notice && <div role="status" style={{ background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "10px", padding: "0.7rem 0.9rem", fontSize: "0.82rem", color: "rgba(240,232,216,0.8)", lineHeight: 1.5 }}>{notice}</div>}

        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", fontSize: "0.78rem", color: "rgba(240,232,216,0.65)" }}>
            <span>{sessionType !== "plan" ? `${typeInfo.label} · ` : ""}{session.focus}</span>
            <span>Block {blockIndex + 1} of {count}</span>
          </div>
          <div aria-hidden="true" style={{ display: "grid", gridTemplateColumns: `repeat(${count}, minmax(0, 1fr))`, gap: "4px" }}>
            {sized.blocks.map((_, i) => <div key={i} style={{ height: "4px", borderRadius: "2px", background: i <= blockIndex ? "var(--gold)" : "rgba(255,255,255,0.12)" }} />)}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
          <span style={label}>{KIND_LABEL[block.kind] || "Block"} · about {block.amount} {unitWord}</span>
          <h2 style={h2}>{block.name}</h2>
          {blockIndex === 0 && session.why && <p style={{ margin: "0.25rem 0 0", fontSize: "0.9rem", color: "rgba(240,232,216,0.75)", lineHeight: 1.55 }}>{session.why}</p>}
          {blockIndex === 0 && session.planNote && <p style={{ margin: "0.25rem 0 0", fontSize: "0.85rem", color: "rgba(196,160,80,0.9)", lineHeight: 1.5 }}>Your plan: {session.planNote}</p>}
        </div>

        {blockIndex === finishIndex && offerTest && !sessionTest && !testDismissed && (
          <div style={{ background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "14px", padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
            <span style={label}>Or finish with a test · {offerTest.minutes} min</span>
            <span style={{ fontSize: "1rem", fontWeight: 700, color: "var(--cream)" }}>{offerTest.name}</span>
            <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.75)", lineHeight: 1.5 }}>
              {offerTest.balls ? `Uses ${offerTest.balls} ${offerTest.area === "putting" ? "putts" : "balls"}` : "No set number of putts"}
              {block.unit === "balls" ? ` · this block is about ${block.amount}` : ""}. A quick score on {offerTest.skill.toLowerCase()} shows whether today&apos;s work is sticking.
            </span>
            <div style={{ display: "flex", gap: "1rem", alignItems: "center", flexWrap: "wrap" }}>
              <button type="button" onClick={() => setStage("test")} style={{ minHeight: "44px", padding: "0 1rem", borderRadius: "10px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, cursor: "pointer" }}>
                Take the test instead
              </button>
              <button type="button" onClick={() => setTestDismissed(true)} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>Not today</button>
            </div>
          </div>
        )}

        <ol style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
          {block.drills.map((d, i) => (
            <li key={i} style={{ background: block.kind === "main" ? "rgba(196,160,80,0.08)" : "rgba(255,255,255,0.04)", border: block.kind === "main" ? "1px solid rgba(196,160,80,0.3)" : "1px solid rgba(255,255,255,0.09)", borderRadius: "14px", padding: "1rem", display: "flex", flexDirection: "column", gap: "0.5rem" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.75rem" }}>
                <span style={{ fontSize: "1.05rem", fontWeight: 700, color: "var(--cream)" }}>{d.name}</span>
                <span style={{ fontSize: "0.95rem", fontWeight: 700, color: "var(--gold)", whiteSpace: "nowrap" }}>~{d.amount} {unitWord}</span>
              </div>
              {d.club && <span style={{ fontSize: "0.88rem", color: "rgba(240,232,216,0.75)" }}>Club: {d.club}</span>}
              {d.problem && <span style={{ fontSize: "0.85rem", color: "rgba(196,160,80,0.9)", lineHeight: 1.5 }}>Fixes: {d.problem}</span>}
              {d.how && <span style={{ fontSize: "0.95rem", color: "var(--cream)", lineHeight: 1.55 }}>{d.how}</span>}
              {d.success && <span style={{ fontSize: "0.85rem", color: "rgba(240,232,216,0.65)", fontStyle: "italic", lineHeight: 1.5 }}>Working when: {d.success}</span>}
            </li>
          ))}
        </ol>

        <div style={{ display: "flex", gap: "0.6rem" }}>
          {blockIndex > 0 && <button type="button" onClick={() => setBlockIndex((i) => i - 1)} style={secondaryBtn}>Back</button>}
          <button type="button" onClick={() => (last ? startLog() : setBlockIndex((i) => i + 1))} style={{ ...primaryBtn(true), flex: 1 }}>
            {last ? "Finish session" : `Next: ${KIND_LABEL[sized.blocks[blockIndex + 1].kind] || "next block"}`} <Icon name="arrow" size={18} strokeWidth={2.2} />
          </button>
        </div>
        {!last && (
          <button type="button" onClick={startLog} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer" }}>
            Ending early? Log what you did
          </button>
        )}
      </div>
    );
  }

  // ── 3c. The test ──
  if (stage === "test" && offerTest) {
    return (
      <RunTest test={offerTest} before={testSummary(testResults, offerTest.id)} doneLabel="Log my session" backLabel="← Back to the session"
        onBack={() => (sessionTest ? startLog() : setStage("block"))}
        onSave={async (score) => {
          const saved = await saveTestResult({ testId: offerTest.id, score, max: offerTest.max });
          setTestResults((r) => [...r, saved]);
          setSessionTest({ id: offerTest.id, name: offerTest.name, score, max: offerTest.max });
        }} />
    );
  }

  // ── 4. Log it ──
  if (stage === "log") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: "1.4rem", animation: "fadeSlideIn 0.3s ease forwards" }}>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem" }}>
          <h2 style={h2}>Nice work. <em style={{ color: "var(--gold)" }}>How did it go?</em></h2>
          <p style={{ margin: 0, fontSize: "0.85rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.5 }}>
            {session.focus} · {picked.map((f) => f.label).join(" + ")}{hasBalls ? ` · ${ballRange?.label} balls` : ""}{sessionTest ? ` · ${sessionTest.name} ${sessionTest.score}${sessionTest.max ? `/${sessionTest.max}` : ""}` : ""}
          </p>
        </div>

        <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
          <legend style={{ ...label, marginBottom: "0.6rem" }}>How did it feel?</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(4, minmax(0, 1fr))", gap: "0.4rem" }}>
            {FEELS.map((f) => <button key={f.value} type="button" aria-pressed={feel === f.value} onClick={() => setFeel(f.value)} style={{ ...chip(feel === f.value), padding: 0 }}>{f.label}</button>)}
          </div>
        </fieldset>

        <fieldset style={{ border: "none", margin: 0, padding: 0 }}>
          <legend style={{ ...label, marginBottom: "0.6rem" }}>How long?</legend>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.4rem" }}>
            {DURATIONS.map((d) => <button key={d} type="button" aria-pressed={duration === d} onClick={() => setDuration(d)} style={chip(duration === d)}>{d}</button>)}
          </div>
        </fieldset>

        <label style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <span style={label}>Anything click? <span style={{ color: "rgba(240,232,216,0.5)", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>(optional)</span></span>
          <textarea value={wins} onChange={(e) => setWins(e.target.value)} rows={2} placeholder="e.g. The gate drill straightened out my 7-iron"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "16px", padding: "0.75rem", resize: "vertical", outline: "none" }} />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          <span style={label}>Anything still off? <span style={{ color: "rgba(240,232,216,0.5)", textTransform: "none", letterSpacing: 0, fontWeight: 400 }}>(optional)</span></span>
          <textarea value={struggles} onChange={(e) => setStruggles(e.target.value)} rows={2} placeholder="e.g. Still hooking it with driver"
            style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "16px", padding: "0.75rem", resize: "vertical", outline: "none" }} />
        </label>

        {saveError && <div role="alert" style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "10px", padding: "0.75rem 1rem", fontSize: "0.85rem", color: "#eb8f7a" }}>{saveError}</div>}

        <div style={{ display: "flex", gap: "0.6rem" }}>
          <button type="button" onClick={() => setStage("block")} style={secondaryBtn}>Back</button>
          <button type="button" disabled={!feel || saving} onClick={save} style={{ ...primaryBtn(Boolean(feel) && !saving), flex: 1 }}>
            {saving ? "Saving…" : "Save session"}
          </button>
        </div>
      </div>
    );
  }

  // ── 5. Saved ──
  const issuesLately = sessionType === "issue" ? recentIssues(history).length : 0;
  const savedText = sessionType === "plan"
    ? "Your coach will see this next time you talk, and Home moves on to your next session."
    : "Your coach will see this next time you talk. Your plan stays where it was, so your next plan session is still waiting on Home.";
  return (
    <div style={{ textAlign: "center", padding: "2.5rem 0", display: "flex", flexDirection: "column", alignItems: "center", gap: "1rem", animation: "fadeSlideIn 0.35s ease forwards" }}>
      <span style={{ color: "var(--gold)" }}><Icon name="practice" size={44} strokeWidth={1.6} /></span>
      <h2 style={h2}>Session logged</h2>
      <p style={{ margin: 0, fontSize: "0.9rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.6, maxWidth: "320px" }}>{savedText}</p>
      {savedItem && <PostLogFeedback kind="practice" item={savedItem} plan={plan} onAskCoach={onAskCoach} />}
      {issuesLately >= 2 && onAskCoach && (
        <div style={{ background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "14px", padding: "1rem", maxWidth: "340px", display: "flex", flexDirection: "column", gap: "0.6rem", textAlign: "left" }}>
          <span style={{ fontSize: "0.9rem", color: "var(--cream)", lineHeight: 1.5 }}>
            That&apos;s {issuesLately} times something&apos;s felt off in the last {ISSUE_WINDOW_DAYS} days. It might be time to adjust your plan rather than patch it.
          </span>
          <button type="button" onClick={onAskCoach} style={{ ...secondaryBtn, borderColor: "var(--gold)", color: "var(--gold)" }}>Talk it through with your coach</button>
        </div>
      )}
      <button type="button" onClick={onDone} style={{ ...primaryBtn(true), maxWidth: "260px" }}>Back to Home</button>
    </div>
  );
}
