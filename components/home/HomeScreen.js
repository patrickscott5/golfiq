"use client";
// components/home/HomeScreen.js
// The screen GolfIQ opens on: what to do today, quick actions, your top goal, recent activity. Built to scan, not read.

import { lengthOf } from "@/lib/roundStats";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getPlanReview, getProfile, listGoals, listPracticeSessions, listRounds, listTestResults, savePlanReview } from "@/lib/db";
import { reviewDue, reviewReasons } from "@/lib/planReview";
import { GOAL_KINDS, goalProgress } from "@/lib/goals";
import { headlineDrills, nextPlanSession, sessionDrills } from "@/lib/planProgress";
import { clearDraft, draftSummary, loadDraft } from "@/lib/roundDraft";

const card = {
  background: "rgba(255,255,255,0.04)",
  border: "1px solid rgba(255,255,255,0.09)",
  borderRadius: "16px",
  padding: "1.1rem",
};
const eyebrow = {
  fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase",
  color: "rgba(240,232,216,0.6)", fontWeight: 600, fontFamily: "var(--font-body)",
};

function greeting(d = new Date()) {
  const h = d.getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function prettyDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
}

// The first realistic 18-hole score in the plan's scoring goal, e.g. "Break 90 this month" → 90.
function goalNumber(text) {
  const m = String(text || "").match(/\b(5[4-9]|[6-9]\d|1[0-2]\d)\b/);
  return m ? Number(m[1]) : null;
}

export function HomeScreen({ user, plan, planId, planCreatedAt, onTabChange, onStartReview }) {
  const [rounds, setRounds] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [goals, setGoals] = useState([]);
  const [officialIndex, setOfficialIndex] = useState(null);
  const [testResults, setTestResults] = useState([]);
  const [roundDraft, setRoundDraft] = useState(null);
  const [review, setReview] = useState(null); // { reasons, finishedMonth } when a monthly review is waiting

  useEffect(() => {
    let cancelled = false;
    Promise.all([listRounds().catch(() => []), listPracticeSessions().catch(() => []), listGoals().catch(() => []), getProfile().catch(() => null), listTestResults().catch(() => [])]).then(([r, s, g, p, t]) => {
      if (cancelled) return;
      setRounds(r);
      setSessions(s);
      setGoals(g);
      setOfficialIndex(p?.officialIndex ?? null);
      setTestResults(t);
      setLoaded(true);
    });
    loadDraft().then((d) => { if (!cancelled && d?.holeState) setRoundDraft(d); }).catch(() => {});

    // Monthly review: once a 4-week block ends, look back over it. Suggest an update only if the
    // month earned one; otherwise quietly mark the month as reviewed and keep the plan.
    if (planId && planCreatedAt) {
      Promise.all([getPlanReview().catch(() => null), listRounds().catch(() => []), listPracticeSessions().catch(() => []),
        listGoals().catch(() => []), listTestResults().catch(() => []), getProfile().catch(() => null)])
        .then(([rev, r, s, g, t, p]) => {
          if (cancelled) return;
          const due = reviewDue({ planId, planCreatedAt, review: rev });
          if (!due.due) return;
          const finishedMonth = (plan?.revision?.roadmapMonth || 1) + due.reviewMonth - 1;
          const reasons = reviewReasons({ plan, rounds: r, practice: s, goals: g, testResults: t, officialIndex: p?.officialIndex ?? null, windowStart: due.windowStart, windowEnd: due.windowEnd, reviewMonth: finishedMonth });
          if (reasons.length) setReview({ reasons, finishedMonth, reviewMonth: due.reviewMonth });
          else savePlanReview({ planId, month: due.reviewMonth, decided: "nothing-to-change", at: new Date().toISOString().slice(0, 10) }).catch(() => {});
        });
    }
    return () => { cancelled = true; };
  }, [plan, planId, planCreatedAt]);

  // ── Next session: sessions slide forward instead of piling up.
  // It's the next one in the plan after however many practices were logged since Monday.
  const { session: next, index: nextIndex, total: sessionCount, weekComplete } = nextPlanSession(plan, sessions);

  // ── Goal: compare like with like, so only full 18-hole rounds count toward the scoring average.
  const eighteen = rounds.filter((r) => lengthOf(r) === 18 && r.summary?.total);
  const lastFive = eighteen.slice(-5);
  const avg = lastFive.length ? lastFive.reduce((a, r) => a + r.summary.total, 0) / lastFive.length : null;
  const scoringGoal = plan?.round_goals?.scoring_goal;
  const target = goalNumber(scoringGoal);
  const toGo = avg !== null && target !== null ? avg - target : null;

  // The golfer's active goals, oldest (usually most important) first, each with its progress.
  const activeGoals = goals.filter((g) => g.status === "active").map((g) => ({ goal: g, progress: goalProgress(g, { rounds, officialIndex, testResults }) }));
  const topGoal = activeGoals[0]?.goal || null;

  const lastRound = rounds.at(-1);
  const lastPractice = sessions.at(-1);
  const firstName = user?.name || "";

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.1rem", animation: "fadeSlideIn 0.35s ease forwards" }}>
      {/* Greeting */}
      <header style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
        <span style={{ fontSize: "0.72rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)" }}>
          {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}
        </span>
        <h1 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 400, fontSize: "1.75rem", lineHeight: 1.15, color: "var(--cream)" }}>
          {greeting()}{firstName ? <>, <em style={{ color: "var(--gold)" }}>{firstName}</em></> : ""}
        </h1>
      </header>

      {/* Monthly review, only when the month earned a change */}
      {review && (
        <section aria-label="Monthly plan review" style={{ background: "rgba(196,160,80,0.1)", border: "1px solid rgba(196,160,80,0.45)", borderRadius: "16px", padding: "1rem 1.1rem", display: "flex", flexDirection: "column", gap: "0.55rem" }}>
          <span style={{ ...eyebrow, color: "var(--gold)" }}>Month {review.finishedMonth} review</span>
          <span style={{ fontSize: "1rem", fontWeight: 700, color: "var(--cream)" }}>{review.reasons.length} thing{review.reasons.length === 1 ? "" : "s"} worth adjusting in your plan</span>
          <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.7)", lineHeight: 1.5 }}>{review.reasons[0].text}{review.reasons.length > 1 ? ` · +${review.reasons.length - 1} more` : ""}</span>
          <div style={{ display: "flex", gap: "0.6rem" }}>
            <button type="button" onClick={() => onStartReview?.({ reasons: review.reasons, finishedMonth: review.finishedMonth })} style={{ flex: 2, minHeight: "48px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, cursor: "pointer" }}>Review</button>
            <button type="button" onClick={() => { const until = new Date(Date.now() + 3 * 86400000).toISOString().slice(0, 10); savePlanReview({ planId, month: 0, snoozeUntil: until }).catch(() => {}); setReview(null); }}
              style={{ flex: 1, minHeight: "48px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent", color: "rgba(240,232,216,0.75)", fontFamily: "var(--font-body)", cursor: "pointer" }}>Not now</button>
          </div>
        </section>
      )}

      {/* A round being played: never lose it */}
      {roundDraft && (() => {
        const d = draftSummary(roundDraft);
        const vp = d.vsPar === 0 ? "E" : d.vsPar > 0 ? `+${d.vsPar}` : `${d.vsPar}`;
        return (
          <section aria-label="Round in progress" style={{ background: "rgba(196,160,80,0.1)", border: "1px solid var(--gold)", borderRadius: "16px", padding: "1rem 1.1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
            <span style={{ ...eyebrow, color: "var(--gold)" }}>Round in progress</span>
            <span style={{ fontSize: "1rem", fontWeight: 700, color: "var(--cream)" }}>{d.course}</span>
            <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.7)" }}>
              {d.played} of {d.of} holes{d.played ? ` · ${d.total} (${vp})` : ""}{d.stale ? " · from more than a day ago: finish it with the holes you played, or discard it" : ""}
            </span>
            <div style={{ display: "flex", gap: "0.6rem" }}>
              <button type="button" onClick={() => onTabChange("resume-round")} style={{ flex: 2, minHeight: "48px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, cursor: "pointer" }}>Resume round</button>
              <button type="button" onClick={() => { clearDraft(); setRoundDraft(null); }} style={{ flex: 1, minHeight: "48px", borderRadius: "12px", border: "1px solid rgba(240,232,216,0.2)", background: "transparent", color: "rgba(240,232,216,0.75)", fontFamily: "var(--font-body)", cursor: "pointer" }}>Discard</button>
            </div>
          </section>
        );
      })()}

      {/* Today's session */}
      {next ? (
        <section aria-label="Your next session" style={{ background: "linear-gradient(160deg, #1e3825 0%, #172a1c 100%)", border: "1px solid rgba(196,160,80,0.35)", borderRadius: "20px", padding: "1.25rem", display: "flex", flexDirection: "column", gap: "1rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: "0.5rem" }}>
            <span style={{ ...eyebrow, color: "var(--gold)" }}>
              {weekComplete ? "Week complete · bonus session" : `Next up · Session ${nextIndex + 1} of ${sessionCount} this week`}
            </span>
            {next.duration && <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)", whiteSpace: "nowrap" }}>{next.duration}</span>}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <h2 style={{ margin: 0, fontFamily: "var(--font-display)", fontWeight: 600, fontSize: "1.45rem", color: "var(--cream)" }}>{next.focus}</h2>
            <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.65)", lineHeight: 1.5 }}>
              {[next.type, next.day ? `Planned for ${next.day}` : null].filter(Boolean).join(" · ")}
            </span>
          </div>

          {sessionDrills(next).length > 0 && (
            <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.75)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
              <span style={{ color: "var(--gold)", fontWeight: 700 }}>🏌️ {sessionDrills(next).length} drills</span> · {headlineDrills(next).map((d) => d.name).join(" → ")}
            </span>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            <button type="button" onClick={() => onTabChange("session")}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>
              Start session <Icon name="arrow" size={18} strokeWidth={2.2} />
            </button>
            <button type="button" onClick={() => onTabChange("practice")}
              style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.65)", fontFamily: "var(--font-body)", fontSize: "0.82rem", cursor: "pointer" }}>
              Already practiced? Log it
            </button>
          </div>
        </section>
      ) : (
        <section style={card}>
          <span style={eyebrow}>Your plan</span>
          <p style={{ margin: "0.5rem 0 0", fontSize: "0.9rem", color: "rgba(240,232,216,0.75)", lineHeight: 1.55 }}>Your plan doesn&apos;t have practice sessions yet. Open the Plan tab to see it.</p>
        </section>
      )}

      {/* Quick actions: things already done get logged; live practice is Start session above */}
      <nav aria-label="Quick actions" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.5rem" }}>
        {[
          { id: "round", icon: "flag", label: "Log a round" },
          { id: "practice", icon: "practice", label: "Log practice" },
          { id: "tests", icon: "star", label: "Take a test" },
          { id: "chat", icon: "coach", label: "Ask coach" },
        ].map((a) => (
          <button key={a.id} type="button" onClick={() => onTabChange(a.id)}
            style={{ display: "flex", alignItems: "center", gap: "0.6rem", padding: "0 0.85rem", minHeight: "52px", borderRadius: "14px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.88rem", fontWeight: 600, cursor: "pointer", textAlign: "left" }}>
            <span style={{ color: "var(--gold)", display: "flex" }}><Icon name={a.icon} size={20} strokeWidth={1.8} /></span>
            {a.label}
          </button>
        ))}
      </nav>

      {/* Goals: every active goal, a row each */}
      {activeGoals.length > 0 && (
        <section aria-label="Your goals" style={{ ...card, display: "flex", flexDirection: "column", gap: "0.2rem", paddingBottom: "0.6rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={eyebrow}>Your goals</span>
            <button type="button" onClick={() => onTabChange("goals")} style={{ background: "none", border: "none", padding: 0, minHeight: "32px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.78rem", color: "var(--gold)" }}>
              Manage →
            </button>
          </div>
          {activeGoals.map(({ goal, progress }, i) => (
            <button key={goal.id} type="button" onClick={() => onTabChange("goals")}
              style={{ background: "none", border: "none", borderTop: i ? "1px solid rgba(255,255,255,0.07)" : "none", padding: "0.65rem 0", display: "flex", flexDirection: "column", gap: "0.4rem", cursor: "pointer", textAlign: "left", fontFamily: "var(--font-body)" }}>
              <span style={{ display: "flex", gap: "0.55rem", alignItems: "baseline", width: "100%" }}>
                <span aria-hidden="true">{progress.met ? "✅" : GOAL_KINDS.find((k) => k.id === goal.kind)?.icon}</span>
                <span style={{ flex: 1, minWidth: 0, fontSize: "0.95rem", fontWeight: 600, color: "var(--cream)" }}>{goal.title}</span>
                {goal.targetDate && progress.daysLeft != null && progress.daysLeft >= 0 && goal.kind !== "event" && !progress.met && (
                  <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.55)", whiteSpace: "nowrap" }}>{progress.daysLeft}d left</span>
                )}
              </span>
              {(progress.fraction != null || progress.met) && (
                <span aria-hidden="true" style={{ display: "block", width: "100%", height: "5px", borderRadius: "3px", background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
                  <span style={{ display: "block", width: `${Math.round((progress.met ? 1 : progress.fraction) * 100)}%`, height: "100%", background: progress.met ? "#6fcf97" : "linear-gradient(90deg, var(--gold-dim), var(--gold))" }} />
                </span>
              )}
              <span style={{ fontSize: "0.78rem", color: progress.met ? "#6fcf97" : "rgba(240,232,216,0.62)" }}>{progress.line}</span>
            </button>
          ))}
        </section>
      )}

      {/* Goal: the plan's scoring goal until the golfer sets their own */}
      {!topGoal && scoringGoal && (
        <section aria-label="Your goal" style={{ ...card, display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={eyebrow}>Your goal</span>
            {avg !== null && <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)" }}>Last {lastFive.length} 18-hole round{lastFive.length === 1 ? "" : "s"}</span>}
          </div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", gap: "1rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem", color: "var(--cream)", lineHeight: 1.35 }}>{scoringGoal}</span>
            {avg !== null && (
              <span style={{ display: "flex", alignItems: "baseline", gap: "0.35rem", flexShrink: 0 }}>
                <span style={{ fontFamily: "var(--font-display)", fontSize: "1.8rem", fontWeight: 600, color: "var(--cream)" }}>{avg.toFixed(1)}</span>
                <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)" }}>avg</span>
              </span>
            )}
          </div>
          <span style={{ fontSize: "0.8rem", color: toGo !== null && toGo <= 0 ? "#6fcf97" : "rgba(240,232,216,0.65)", fontWeight: toGo !== null ? 600 : 400 }}>
            {loaded && avg === null
              ? "Log an 18-hole round to start tracking your scoring average."
              : toGo === null ? "" : toGo <= 0 ? "You're on target. Keep it going." : `${toGo.toFixed(1)} strokes to go`}
          </span>
          {loaded && (
            <button type="button" onClick={() => onTabChange("goals")} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "32px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "var(--gold)" }}>
              Set your own goals →
            </button>
          )}
        </section>
      )}

      {/* Recent activity: one line each */}
      <section aria-label="Recent activity" style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        <h3 style={{ ...eyebrow, margin: 0 }}>Recent</h3>
        {loaded && !lastRound && !lastPractice ? (
          <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.6)" }}>Nothing logged yet. Your rounds and practice will show here.</span>
        ) : (
          <div style={{ ...card, padding: "0.2rem 1rem" }}>
            {lastRound && (
              <button type="button" onClick={() => onTabChange("progress")}
                style={{ width: "100%", minHeight: "52px", background: "none", border: "none", padding: "0.5rem 0", display: "flex", alignItems: "center", gap: "0.75rem", cursor: "pointer", color: "var(--cream)", fontFamily: "var(--font-body)", textAlign: "left", borderBottom: lastPractice ? "1px solid rgba(255,255,255,0.07)" : "none" }}>
                <span style={{ color: "var(--gold)" }}><Icon name="flag" size={18} strokeWidth={1.8} /></span>
                <span style={{ flex: 1, minWidth: 0, fontSize: "0.88rem", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {lastRound.course?.name || "Round"} <span style={{ color: "rgba(240,232,216,0.55)" }}>· {prettyDate(lastRound.date)}</span>
                </span>
                <span style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem" }}>{lastRound.summary?.total ?? "—"}</span>
                {typeof lastRound.summary?.vsPar === "number" && (
                  <span style={{ fontSize: "0.75rem", fontWeight: 600, minWidth: "2rem", textAlign: "right", color: lastRound.summary.vsPar > 0 ? "#e07b5a" : lastRound.summary.vsPar < 0 ? "#6fcf97" : "var(--gold)" }}>
                    {lastRound.summary.vsPar === 0 ? "E" : lastRound.summary.vsPar > 0 ? `+${lastRound.summary.vsPar}` : lastRound.summary.vsPar}
                  </span>
                )}
              </button>
            )}
            {lastPractice && (
              <div style={{ minHeight: "52px", padding: "0.5rem 0", display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ color: "var(--gold)" }}><Icon name="practice" size={18} strokeWidth={1.8} /></span>
                <span style={{ flex: 1, minWidth: 0, fontSize: "0.88rem", color: "var(--cream)", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                  {(Array.isArray(lastPractice.focus) && lastPractice.focus[0]) || lastPractice.location || "Practice"} <span style={{ color: "rgba(240,232,216,0.55)" }}>· {prettyDate(lastPractice.date)}</span>
                </span>
                {lastPractice.test && <span style={{ fontSize: "0.75rem", color: "var(--gold)", whiteSpace: "nowrap" }}>Test {lastPractice.test.score}{lastPractice.test.max ? `/${lastPractice.test.max}` : ""}</span>}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
