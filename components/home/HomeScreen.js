"use client";
// components/home/HomeScreen.js
// The screen GolfIQ opens on: what to do today, quick actions, goal progress, this month's focus, recent activity.

import { lengthOf } from "@/lib/roundStats";
import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { getProfile, listGoals, listPracticeSessions, listRounds } from "@/lib/db";
import { GOAL_KINDS, goalProgress } from "@/lib/goals";
import { headlineDrills, nextPlanSession, sessionDrills } from "@/lib/planProgress";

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

export function HomeScreen({ user, plan, onTabChange }) {
  const [rounds, setRounds] = useState([]);
  const [sessions, setSessions] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [goals, setGoals] = useState([]);
  const [officialIndex, setOfficialIndex] = useState(null);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listRounds().catch(() => []), listPracticeSessions().catch(() => []), listGoals().catch(() => []), getProfile().catch(() => null)]).then(([r, s, g, p]) => {
      if (cancelled) return;
      setRounds(r);
      setSessions(s);
      setGoals(g);
      setOfficialIndex(p?.officialIndex ?? null);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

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

  // Top goal: the oldest active one (the golfer's first priority), with how many more there are.
  const activeGoals = goals.filter((g) => g.status === "active");
  const topGoal = activeGoals[0] || null;
  const topProgress = topGoal ? goalProgress(topGoal, { rounds, officialIndex }) : null;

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
            {next.goal && <p style={{ margin: "0.25rem 0 0", fontSize: "0.88rem", color: "rgba(240,232,216,0.8)", lineHeight: 1.55 }}>{next.goal}</p>}
          </div>

          {sessionDrills(next).length > 0 && (
            <div style={{ display: "flex", gap: "0.6rem", alignItems: "baseline", background: "rgba(0,0,0,0.15)", border: "1px solid rgba(196,160,80,0.2)", borderRadius: "10px", padding: "0.6rem 0.8rem" }}>
              <span aria-hidden="true">🏌️</span>
              <span style={{ display: "flex", flexDirection: "column", gap: "0.1rem" }}>
                <span style={{ fontSize: "0.85rem", fontWeight: 700, color: "var(--gold)" }}>{sessionDrills(next).length} drills picked for you</span>
                <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.75)" }}>{headlineDrills(next).map((d) => d.name).join(" → ")}</span>
              </span>
            </div>
          )}

          <div style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
            <button type="button" onClick={() => onTabChange("session")}
              style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>
              Start session <Icon name="arrow" size={18} strokeWidth={2.2} />
            </button>
            <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.55)", textAlign: "center" }}>Your coach fits it to where you&apos;re practicing and how many balls you have.</span>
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

      {/* Quick actions */}
      <nav aria-label="Quick actions" style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: "0.6rem" }}>
        {[
          { id: "round", icon: "flag", label: "Log round" },
          { id: "practice", icon: "practice", label: "Log practice" },
          { id: "tests", icon: "star", label: "Take a test" },
          { id: "chat", icon: "coach", label: "Ask coach" },
        ].map((a) => (
          <button key={a.id} type="button" onClick={() => onTabChange(a.id)}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", padding: "1rem 0.5rem", minHeight: "84px", borderRadius: "16px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
            <span style={{ color: "var(--gold)" }}><Icon name={a.icon} size={26} strokeWidth={1.8} /></span>
            {a.label}
          </button>
        ))}
      </nav>

      {/* Goal: the golfer's own top goal once they have one */}
      {topGoal && (
        <section aria-label="Your goal" style={{ ...card, display: "flex", flexDirection: "column", gap: "0.6rem", ...(topProgress.met ? { border: "1px solid rgba(111,207,151,0.35)" } : {}) }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", gap: "0.5rem" }}>
            <span style={eyebrow}>Your goal</span>
            <button type="button" onClick={() => onTabChange("goals")} style={{ background: "none", border: "none", padding: 0, minHeight: "32px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.78rem", color: "var(--gold)" }}>
              {activeGoals.length > 1 ? `+${activeGoals.length - 1} more →` : "All goals →"}
            </button>
          </div>
          <span style={{ display: "flex", gap: "0.55rem", alignItems: "baseline" }}>
            <span aria-hidden="true">{topProgress.met ? "✅" : GOAL_KINDS.find((k) => k.id === topGoal.kind)?.icon}</span>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "1.15rem", color: "var(--cream)", lineHeight: 1.35 }}>{topGoal.title}</span>
          </span>
          {(topProgress.fraction != null || topProgress.met) && (
            <div aria-hidden="true" style={{ height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
              <div style={{ width: `${Math.round((topProgress.met ? 1 : topProgress.fraction) * 100)}%`, height: "100%", background: topProgress.met ? "#6fcf97" : "linear-gradient(90deg, var(--gold-dim), var(--gold))" }} />
            </div>
          )}
          <span style={{ fontSize: "0.8rem", color: topProgress.met ? "#6fcf97" : "rgba(240,232,216,0.65)" }}>
            {topProgress.line}{topGoal.targetDate && topProgress.daysLeft != null && topProgress.daysLeft >= 0 && topGoal.kind !== "event" && !topProgress.met ? ` · ${topProgress.daysLeft} days left` : ""}
          </span>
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

      {/* This month's focus */}
      {plan?.round_goals?.one_thing && (
        <section aria-label="This month's focus" style={{ background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "16px", padding: "1.1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <span style={{ ...eyebrow, color: "var(--gold)", display: "flex", alignItems: "center", gap: "0.45rem" }}>
            <Icon name="star" size={14} strokeWidth={2} /> This month&apos;s focus
          </span>
          <p style={{ margin: 0, fontSize: "0.95rem", color: "var(--cream)", lineHeight: 1.55 }}>{plan.round_goals.one_thing}</p>
          <button type="button" onClick={() => onTabChange("chat")}
            style={{ alignSelf: "flex-start", background: "none", border: "none", padding: "0.25rem 0", minHeight: "44px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
            Talk it through with your coach →
          </button>
        </section>
      )}

      {/* Recent activity */}
      <section aria-label="Recent activity" style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
        <h3 style={{ ...eyebrow, margin: 0 }}>Recent</h3>
        {loaded && !lastRound && !lastPractice && (
          <div style={{ padding: "1.25rem 1rem", borderRadius: "14px", border: "1px dashed rgba(240,232,216,0.2)", textAlign: "center", display: "flex", flexDirection: "column", gap: "0.3rem" }}>
            <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--cream)" }}>Nothing logged yet</span>
            <span style={{ fontSize: "0.78rem", color: "rgba(240,232,216,0.6)" }}>Your rounds and practice sessions will show here.</span>
          </div>
        )}
        {lastRound && (
          <button type="button" onClick={() => onTabChange("progress")}
            style={{ ...card, padding: "0.9rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem", textAlign: "left", cursor: "pointer", color: "var(--cream)", fontFamily: "var(--font-body)" }}>
            <span style={{ display: "flex", flexDirection: "column", gap: "0.2rem", minWidth: 0 }}>
              <span style={{ fontSize: "0.92rem", fontWeight: 600, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>{lastRound.course?.name || "Round"}</span>
              <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)" }}>
                {["Round", prettyDate(lastRound.date), lastRound.layout || (lastRound.tees?.name ? `${lastRound.tees.name} tees` : null)].filter(Boolean).join(" · ")}
              </span>
            </span>
            <span style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: "0.1rem", flexShrink: 0 }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.35rem" }}>{lastRound.summary?.total ?? "—"}</span>
              {typeof lastRound.summary?.vsPar === "number" && (
                <span style={{ fontSize: "0.75rem", fontWeight: 600, color: lastRound.summary.vsPar > 0 ? "#e07b5a" : lastRound.summary.vsPar < 0 ? "#6fcf97" : "var(--gold)" }}>
                  {lastRound.summary.vsPar === 0 ? "E" : lastRound.summary.vsPar > 0 ? `+${lastRound.summary.vsPar}` : lastRound.summary.vsPar}
                </span>
              )}
            </span>
          </button>
        )}
        {lastPractice && (
          <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", justifyContent: "space-between", alignItems: "center", gap: "1rem" }}>
            <span style={{ display: "flex", flexDirection: "column", gap: "0.2rem", minWidth: 0 }}>
              <span style={{ fontSize: "0.92rem", fontWeight: 600, color: "var(--cream)" }}>{lastPractice.location || "Practice session"}</span>
              <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.6)" }}>
                {["Practice", prettyDate(lastPractice.date), lastPractice.duration].filter(Boolean).join(" · ")}
              </span>
            </span>
            {Array.isArray(lastPractice.focus) && lastPractice.focus.length > 0 && (
              <span style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.7)", textAlign: "right", flexShrink: 0, maxWidth: "45%" }}>{lastPractice.focus.join(", ")}</span>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
