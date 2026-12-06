"use client";
// components/home/HomeScreen.js
// The screen GolfIQ opens on: what to do today, quick actions, goal progress, this month's focus, recent activity.

import { useEffect, useState } from "react";
import { Icon } from "@/components/ui/Icon";
import { listPracticeSessions, listRounds, localDate } from "@/lib/db";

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

// Monday of the current week, as YYYY-MM-DD.
function weekStart(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return localDate(x);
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
  const [showDrills, setShowDrills] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listRounds().catch(() => []), listPracticeSessions().catch(() => [])]).then(([r, s]) => {
      if (cancelled) return;
      setRounds(r);
      setSessions(s);
      setLoaded(true);
    });
    return () => { cancelled = true; };
  }, []);

  // ── Next session: sessions slide forward instead of piling up.
  // It's the next one in the plan after however many practices were logged since Monday.
  const planSessions = plan?.schedule?.sessions || [];
  const loggedThisWeek = sessions.filter((s) => (s.date || "") >= weekStart()).length;
  const weekComplete = planSessions.length > 0 && loggedThisWeek >= planSessions.length;
  const nextIndex = planSessions.length ? loggedThisWeek % planSessions.length : 0;
  const next = planSessions[nextIndex];

  // ── Goal: compare like with like, so only full 18-hole rounds count toward the scoring average.
  const eighteen = rounds.filter((r) => (r.summary?.holesPlayed ?? 0) >= 18 && r.summary?.total);
  const lastFive = eighteen.slice(-5);
  const avg = lastFive.length ? lastFive.reduce((a, r) => a + r.summary.total, 0) / lastFive.length : null;
  const scoringGoal = plan?.round_goals?.scoring_goal;
  const target = goalNumber(scoringGoal);
  const toGo = avg !== null && target !== null ? avg - target : null;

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
              {weekComplete ? "Week complete · bonus session" : `Next up · Session ${nextIndex + 1} of ${planSessions.length} this week`}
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

          {Array.isArray(next.drills) && next.drills.length > 0 && (
            <div>
              <button type="button" onClick={() => setShowDrills((v) => !v)} aria-expanded={showDrills}
                style={{ display: "flex", alignItems: "center", gap: "0.35rem", background: "none", border: "none", padding: "0.25rem 0", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer", minHeight: "44px" }}>
                {showDrills ? "Hide drills" : `See the ${next.drills.length} drills`}
                <Icon name={showDrills ? "chevronUp" : "chevronDown"} size={16} strokeWidth={2.2} />
              </button>
              {showDrills && (
                <ol style={{ listStyle: "none", margin: "0.25rem 0 0", padding: 0, display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {next.drills.map((d, i) => (
                    <li key={i} style={{ display: "flex", gap: "0.65rem" }}>
                      <span style={{ width: "22px", height: "22px", borderRadius: "50%", border: "1px solid rgba(240,232,216,0.25)", fontSize: "0.7rem", display: "flex", alignItems: "center", justifyContent: "center", color: "rgba(240,232,216,0.7)", flexShrink: 0, marginTop: "0.1rem" }}>{i + 1}</span>
                      <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
                        <span style={{ fontSize: "0.9rem", fontWeight: 600, color: "var(--cream)" }}>
                          {d.name}{d.reps ? <span style={{ fontWeight: 400, color: "rgba(240,232,216,0.6)" }}> · {d.reps}</span> : null}
                        </span>
                        {d.how && <span style={{ fontSize: "0.82rem", color: "rgba(240,232,216,0.72)", lineHeight: 1.5 }}>{d.how}</span>}
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}

          <button type="button" onClick={() => onTabChange("practice")}
            style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem", minHeight: "52px", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer" }}>
            Done it? Log this session <Icon name="arrow" size={18} strokeWidth={2.2} />
          </button>
        </section>
      ) : (
        <section style={card}>
          <span style={eyebrow}>Your plan</span>
          <p style={{ margin: "0.5rem 0 0", fontSize: "0.9rem", color: "rgba(240,232,216,0.75)", lineHeight: 1.55 }}>Your plan doesn&apos;t have practice sessions yet. Open the Plan tab to see it.</p>
        </section>
      )}

      {/* Quick actions */}
      <nav aria-label="Quick actions" style={{ display: "grid", gridTemplateColumns: "repeat(3, minmax(0, 1fr))", gap: "0.6rem" }}>
        {[
          { id: "round", icon: "flag", label: "Log round" },
          { id: "practice", icon: "practice", label: "Log practice" },
          { id: "chat", icon: "coach", label: "Ask coach" },
        ].map((a) => (
          <button key={a.id} type="button" onClick={() => onTabChange(a.id)}
            style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "0.5rem", padding: "1rem 0.5rem", minHeight: "84px", borderRadius: "16px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.09)", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.82rem", fontWeight: 600, cursor: "pointer" }}>
            <span style={{ color: "var(--gold)" }}><Icon name={a.icon} size={26} strokeWidth={1.8} /></span>
            {a.label}
          </button>
        ))}
      </nav>

      {/* Goal */}
      {scoringGoal && (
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
