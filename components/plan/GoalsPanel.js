"use client";
// components/plan/GoalsPanel.js
// "Your goals" on My Plan → Goals: goals the golfer sets, tracked from their rounds where possible.

import { useEffect, useState } from "react";
import { deleteGoal, getProfile, listGoals, listRounds, listTestResults, saveGoal, updateGoal } from "@/lib/db";
import { PRACTICE_TESTS } from "@/lib/practiceTests";
import { GOAL_KINDS, SKILL_LEVELS, STATS, baselineFor, defaultTitle, goalProgress, suggestedScoreGoal } from "@/lib/goals";

const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 };
const card = { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px" };
const body = { fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--cream)", lineHeight: 1.5 };
const dim = { fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "rgba(240,232,216,0.65)", lineHeight: 1.45 };
const input = { minHeight: "44px", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", padding: "0 0.75rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "16px", minWidth: 0 };
const chip = (active) => ({
  minHeight: "40px", padding: "0 0.8rem", borderRadius: "10px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.85rem",
  fontWeight: active ? 700 : 500, border: active ? "1px solid var(--gold)" : "1px solid rgba(240,232,216,0.2)",
  background: active ? "rgba(196,160,80,0.16)" : "transparent", color: active ? "var(--gold)" : "rgba(240,232,216,0.8)",
});
const linkBtn = { background: "none", border: "none", padding: 0, minHeight: "36px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.82rem", color: "var(--gold)" };
const iconOf = (kind) => GOAL_KINDS.find((k) => k.id === kind)?.icon || "🎯";

function ProgressBar({ fraction, met }) {
  if (fraction == null && !met) return null;
  const pct = Math.round((met ? 1 : fraction) * 100);
  return (
    <div aria-hidden="true" style={{ height: "6px", borderRadius: "3px", background: "rgba(255,255,255,0.08)", overflow: "hidden" }}>
      <div style={{ width: `${pct}%`, height: "100%", borderRadius: "3px", background: met ? "#6fcf97" : "linear-gradient(90deg, var(--gold-dim), var(--gold))", transition: "width 0.4s ease" }} />
    </div>
  );
}

function AddGoal({ onSave, onCancel, preset }) {
  const [kind, setKind] = useState(preset?.kind || "score");
  const [score, setScore] = useState(preset?.details?.score ?? "");
  const [holes, setHoles] = useState(preset?.details?.holes ?? 18);
  const [stat, setStat] = useState("putts");
  const [testId, setTestId] = useState(PRACTICE_TESTS[0].id);
  const test = PRACTICE_TESTS.find((t) => t.id === testId);
  const [target, setTarget] = useState("");
  const [title, setTitle] = useState(preset?.title || "");
  const [titleEdited, setTitleEdited] = useState(Boolean(preset?.title));
  const [date, setDate] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  const details = kind === "score" ? { score: Number(score), holes } : kind === "stat" ? { stat, target: Number(target) } : kind === "test" ? { testId, target: Number(target) } : kind === "handicap" ? { target: Number(target) } : kind === "skill" ? { level: 0 } : {};
  const autoTitle = defaultTitle(kind, details);
  const shownTitle = titleEdited ? title : (["score", "stat", "handicap", "test"].includes(kind) && (score || target) ? autoTitle : title);
  const valid =
    (kind === "score" && Number(score) >= (holes === 9 ? 27 : 54) && Number(score) <= (holes === 9 ? 70 : 140)) ||
    (kind === "stat" && Number(target) > 0 && (STATS[stat].unit !== "%" || Number(target) <= 100)) ||
    (kind === "handicap" && target !== "" && Number(target) >= -10 && Number(target) <= 54) ||
    (kind === "test" && Number(target) > 0 && (!test.max || Number(target) <= test.max)) ||
    (kind === "event" && shownTitle.trim() && date) ||
    (kind === "skill" && shownTitle.trim());

  async function save() {
    if (!valid || saving) return;
    setSaving(true);
    setError(null);
    try {
      await onSave({ title: shownTitle.trim() || autoTitle, kind, details, targetDate: date || null, source: preset ? "quiz" : "golfer" });
    } catch {
      setError("Couldn't save your goal. Check your connection and try again.");
      setSaving(false);
    }
  }

  return (
    <div style={{ ...card, padding: "1rem", display: "flex", flexDirection: "column", gap: "0.9rem", border: "1px solid rgba(196,160,80,0.3)" }}>
      <span style={eyebrow}>New goal</span>
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
        {GOAL_KINDS.map((k) => (
          <button key={k.id} type="button" aria-pressed={kind === k.id} onClick={() => setKind(k.id)} style={chip(kind === k.id)}>{k.icon} {k.label}</button>
        ))}
      </div>
      <span style={dim}>{GOAL_KINDS.find((k) => k.id === kind)?.hint}</span>

      {kind === "score" && (
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
          <span style={body}>Break</span>
          <input type="number" inputMode="numeric" aria-label="Score to break" value={score} onChange={(e) => setScore(e.target.value)} placeholder="80" style={{ ...input, width: "5.5rem" }} />
          {[18, 9].map((h) => <button key={h} type="button" aria-pressed={holes === h} onClick={() => setHoles(h)} style={chip(holes === h)}>{h} holes</button>)}
        </div>
      )}
      {kind === "stat" && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {Object.entries(STATS).map(([id, s]) => <button key={id} type="button" aria-pressed={stat === id} onClick={() => setStat(id)} style={chip(stat === id)}>{s.label}</button>)}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <span style={body}>{STATS[stat].better === "lower" ? "At most" : "At least"}</span>
            <input type="number" inputMode="decimal" aria-label="Target" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={stat === "putts" ? "32" : stat === "penalties" ? "2" : "50"} style={{ ...input, width: "5.5rem" }} />
            <span style={dim}>{STATS[stat].unit === "%" ? "%, averaged over your last 5 rounds" : "a round, averaged over your last 5"}</span>
          </div>
        </>
      )}
      {kind === "test" && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
            {PRACTICE_TESTS.map((t) => <button key={t.id} type="button" aria-pressed={testId === t.id} onClick={() => setTestId(t.id)} style={chip(testId === t.id)}>{t.name}</button>)}
          </div>
          <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
            <span style={body}>Score at least</span>
            <input type="number" inputMode="numeric" aria-label="Target score" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={test.max ? String(Math.ceil(test.max * 0.7)) : "20"} style={{ ...input, width: "5.5rem" }} />
            {test.max && <span style={dim}>of {test.max}</span>}
          </div>
        </>
      )}
      {kind === "handicap" && (
        <div style={{ display: "flex", gap: "0.5rem", alignItems: "center" }}>
          <span style={body}>Get to</span>
          <input type="number" inputMode="decimal" aria-label="Target handicap index" value={target} onChange={(e) => setTarget(e.target.value)} placeholder="10" style={{ ...input, width: "5.5rem" }} />
        </div>
      )}

      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={dim}>{kind === "event" ? "What's the event?" : kind === "skill" ? "What do you want to be able to do?" : "Name (optional)"}</span>
        <input value={shownTitle} onChange={(e) => { setTitle(e.target.value); setTitleEdited(true); }} maxLength={120}
          placeholder={kind === "event" ? "e.g. Ready for the member-guest" : kind === "skill" ? "e.g. Hit driver with confidence on tight holes" : autoTitle || "e.g. Break 80"} style={input} />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "0.35rem" }}>
        <span style={dim}>{kind === "event" ? "Date" : "By when? (optional)"}</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} style={input} />
      </label>

      {error && <span role="alert" style={{ ...dim, color: "#eb8f7a" }}>{error}</span>}
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <button type="button" onClick={save} disabled={!valid || saving}
          style={{ flex: 1, minHeight: "48px", borderRadius: "10px", border: "none", background: valid ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.06)", color: valid ? "var(--green-deep)" : "rgba(240,232,216,0.35)", fontFamily: "var(--font-body)", fontWeight: 700, cursor: valid ? "pointer" : "not-allowed" }}>
          {saving ? "Saving…" : "Save goal"}
        </button>
        <button type="button" onClick={onCancel} style={{ minHeight: "48px", padding: "0 1rem", borderRadius: "10px", border: "1px solid rgba(255,255,255,0.15)", background: "transparent", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>Cancel</button>
      </div>
    </div>
  );
}

function GoalCard({ goal, progress, onUpdate, onDelete }) {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const run = async (fn) => { setBusy(true); try { await fn(); } finally { setBusy(false); } };
  const met = progress.met;
  return (
    <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.55rem", ...(met ? { border: "1px solid rgba(111,207,151,0.35)", background: "rgba(111,207,151,0.06)" } : {}) }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} style={{ background: "none", border: "none", padding: 0, cursor: "pointer", textAlign: "left", display: "flex", gap: "0.65rem", alignItems: "baseline" }}>
        <span aria-hidden="true">{met ? "✅" : iconOf(goal.kind)}</span>
        <span style={{ flex: 1, display: "flex", flexDirection: "column", gap: "0.15rem", minWidth: 0 }}>
          <span style={{ ...body, fontWeight: 700 }}>{goal.title}</span>
          <span style={{ ...dim, color: met ? "#6fcf97" : dim.color }}>{progress.line}</span>
        </span>
        {goal.targetDate && progress.daysLeft != null && goal.kind !== "event" && !met && (
          <span style={{ ...dim, fontSize: "0.72rem", whiteSpace: "nowrap" }}>{progress.daysLeft >= 0 ? `${progress.daysLeft}d left` : "past date"}</span>
        )}
      </button>
      <ProgressBar fraction={progress.fraction} met={met} />

      {open && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem", paddingTop: "0.3rem", animation: "fadeSlideIn 0.2s ease forwards" }}>
          {goal.kind === "skill" && (
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>
              {SKILL_LEVELS.map((lv, i) => (
                <button key={lv} type="button" disabled={busy} aria-pressed={(goal.details?.level || 0) === i}
                  onClick={() => run(() => onUpdate(goal.id, { details: { ...goal.details, level: i }, ...(i === SKILL_LEVELS.length - 1 ? { status: "done" } : { status: "active" }) }))}
                  style={chip((goal.details?.level || 0) === i)}>{lv}</button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
            {!met && goal.kind === "event" && <button type="button" disabled={busy} onClick={() => run(() => onUpdate(goal.id, { status: "done" }))} style={linkBtn}>Mark done</button>}
            {met && goal.status !== "done" && <button type="button" disabled={busy} onClick={() => run(() => onUpdate(goal.id, { status: "done" }))} style={linkBtn}>Move to completed</button>}
            {goal.status === "done" && <button type="button" disabled={busy} onClick={() => run(() => onUpdate(goal.id, { status: "active", ...(goal.kind === "skill" ? { details: { ...goal.details, level: SKILL_LEVELS.length - 2 } } : {}) }))} style={linkBtn}>Reopen</button>}
            <button type="button" disabled={busy} onClick={() => run(() => onDelete(goal.id))} style={{ ...linkBtn, color: "rgba(235,143,122,0.9)" }}>Delete</button>
          </div>
        </div>
      )}
    </div>
  );
}

export function GoalsPanel({ plan }) {
  const [goals, setGoals] = useState(null); // null = loading
  const [rounds, setRounds] = useState([]);
  const [officialIndex, setOfficialIndex] = useState(null);
  const [testResults, setTestResults] = useState([]);
  const [adding, setAdding] = useState(null); // null | {} | preset
  const [loadError, setLoadError] = useState(false);
  const [showDone, setShowDone] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([listGoals(), listRounds(), getProfile().catch(() => null), listTestResults().catch(() => [])])
      .then(([g, r, p, t]) => { if (!cancelled) { setGoals(g); setRounds(r); setOfficialIndex(p?.officialIndex ?? null); setTestResults(t); } })
      .catch(() => { if (!cancelled) { setLoadError(true); setGoals([]); } });
    return () => { cancelled = true; };
  }, []);

  async function add(goal) {
    const baseline = baselineFor(goal.kind, goal.details, { rounds, officialIndex, testResults });
    const saved = await saveGoal({ ...goal, details: { ...goal.details, ...baseline } });
    setGoals((g) => [...g, saved]);
    setAdding(null);
  }
  async function update(id, changes) {
    const saved = await updateGoal(id, changes);
    setGoals((g) => g.map((x) => (x.id === id ? saved : x)));
  }
  async function remove(id) {
    await deleteGoal(id);
    setGoals((g) => g.filter((x) => x.id !== id));
  }

  if (goals === null) return <div style={{ ...card, padding: "1rem", ...dim }}>Loading your goals…</div>;

  const withProgress = goals.filter((g) => g.status !== "archived").map((g) => ({ goal: g, progress: goalProgress(g, { rounds, officialIndex, testResults }) }));
  const active = withProgress.filter((x) => x.goal.status !== "done");
  const done = withProgress.filter((x) => x.goal.status === "done");
  const suggestion = goals.length === 0 ? suggestedScoreGoal(plan) : null;

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.6rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <span style={eyebrow}>Your goals</span>
        {!adding && active.length > 0 && <button type="button" onClick={() => setAdding({})} style={linkBtn}>+ Add a goal</button>}
      </div>
      {loadError && <span role="alert" style={{ ...dim, color: "#eb8f7a" }}>Couldn&apos;t load your goals. Check your connection.</span>}

      {active.map(({ goal, progress }) => <GoalCard key={goal.id} goal={goal} progress={progress} onUpdate={update} onDelete={remove} />)}

      {adding ? (
        <AddGoal preset={adding.kind ? adding : null} onSave={add} onCancel={() => setAdding(null)} />
      ) : active.length === 0 && (
        <div style={{ ...card, padding: "1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
          <span style={body}>Set a goal and GolfIQ tracks it from your rounds.</span>
          <div style={{ display: "flex", gap: "1.25rem", flexWrap: "wrap" }}>
            {suggestion && <button type="button" onClick={() => setAdding(suggestion)} style={linkBtn}>+ Start with “{suggestion.title}” from your plan</button>}
            <button type="button" onClick={() => setAdding({})} style={linkBtn}>+ Add a goal</button>
          </div>
        </div>
      )}

      {active.length >= 4 && !adding && <span style={dim}>Tip: 1–3 goals at a time keeps your practice focused.</span>}

      {done.length > 0 && (
        <>
          <button type="button" onClick={() => setShowDone((v) => !v)} style={{ ...linkBtn, alignSelf: "flex-start", color: "rgba(240,232,216,0.6)" }}>
            {showDone ? "Hide" : "Show"} completed ({done.length})
          </button>
          {showDone && done.map(({ goal, progress }) => <GoalCard key={goal.id} goal={goal} progress={progress} onUpdate={update} onDelete={remove} />)}
        </>
      )}
    </div>
  );
}
