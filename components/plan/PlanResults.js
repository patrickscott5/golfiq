"use client";
// components/plan/PlanResults.js
// My Plan: built to scan, not read. A "This month" card, then one tab at a time
// (Priorities · Week · Goals · Mental). The long-form writing lives in PlanOverview.

import { useState } from "react";
import { Tag } from "@/components/plan/PlanParts";
import { GoalsPanel } from "@/components/plan/GoalsPanel";
import { WhatChanged } from "@/components/plan/PlanReview";
import { SessionBlocks } from "@/components/plan/SessionBlocks";
import { Icon } from "@/components/ui/Icon";
import { sessionDrills } from "@/lib/planProgress";
import { priorityFor } from "@/lib/reviewPicker";

const TABS = [
  { id: "priorities", label: "Priorities" },
  { id: "week", label: "Week" },
  { id: "goals", label: "Goals" },
  { id: "mental", label: "Mental" },
];

const eyebrow = { fontSize: "0.68rem", letterSpacing: "0.14em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: 600 };
const card = { background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px" };
const body = { fontFamily: "var(--font-body)", fontSize: "0.9rem", color: "var(--cream)", lineHeight: 1.5 };
const dim = { fontFamily: "var(--font-body)", fontSize: "0.82rem", color: "rgba(240,232,216,0.65)", lineHeight: 1.5 };

function Bullets({ items, marker = "•" }) {
  return (
    <ul style={{ listStyle: "none", margin: 0, padding: 0, display: "flex", flexDirection: "column", gap: "0.5rem" }}>
      {items.map((t, i) => (
        <li key={i} style={{ display: "flex", gap: "0.6rem", alignItems: "baseline", ...body }}>
          <span style={{ color: "var(--gold)", flexShrink: 0, minWidth: "1ch" }}>{marker === "num" ? `${i + 1}.` : marker}</span>
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

// Older plans store the routine as one paragraph; newer ones as a list of steps.
function routineSteps(r) {
  if (Array.isArray(r)) return r;
  return String(r || "").split(/(?<=[.!?])\s+/).map((s) => s.trim()).filter(Boolean);
}

function Expandable({ title, sub, right, children, highlight }) {
  const [open, setOpen] = useState(false);
  return (
    <div style={{ ...card, ...(highlight ? { border: "1px solid rgba(196,160,80,0.3)", background: "rgba(196,160,80,0.06)" } : {}), overflow: "hidden" }}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
        style={{ width: "100%", minHeight: "56px", padding: "0.8rem 1rem", background: "none", border: "none", cursor: "pointer", textAlign: "left", display: "flex", alignItems: "center", gap: "0.75rem" }}>
        <span style={{ flex: 1, minWidth: 0, display: "flex", flexDirection: "column", gap: "0.2rem" }}>
          <span style={{ ...body, fontWeight: 700 }}>{title}</span>
          {sub && <span style={dim}>{sub}</span>}
        </span>
        {right}
        <span style={{ color: "var(--gold)", flexShrink: 0 }}><Icon name={open ? "chevronUp" : "chevronDown"} size={18} /></span>
      </button>
      {open && <div style={{ padding: "0 1rem 1rem", animation: "fadeSlideIn 0.2s ease forwards" }}>{children}</div>}
    </div>
  );
}

export function PlanResults({ plan, answers, onRetake, onUpdateAvailability, onShowOverview, onGoHome, initialTab = "priorities" }) {
  const [tab, setTab] = useState(initialTab);
  const [showChanges, setShowChanges] = useState(false);
  const { priorities = [], schedule = {}, round_goals = {}, mental_game = {}, checkin, roadmap } = plan;
  if (showChanges && plan.revision) return <WhatChanged revision={plan.revision} onContinue={() => setShowChanges(false)} />;
  const sessions = schedule.sessions || [];
  // How many of this week's sessions work on each priority (by tag, else by matching words).
  const sessionsFor = (area) => sessions.filter((s) => priorityFor({ priority: s.priority, focus: [s.focus, ...(s.blocks || []).map((b) => b?.name)] }, priorities) === area).length;
  const drillChip = (n) => (
    <span style={{ flexShrink: 0, fontSize: "0.72rem", fontFamily: "var(--font-body)", fontWeight: 600, color: "var(--gold)", background: "rgba(196,160,80,0.12)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "999px", padding: "0.2rem 0.55rem", whiteSpace: "nowrap" }}>
      {n} drill{n === 1 ? "" : "s"}
    </span>
  );

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", animation: "fadeSlideIn 0.4s ease forwards" }}>
      {/* This month */}
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.12), rgba(196,160,80,0.04))", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "14px", padding: "1.1rem 1.2rem", display: "flex", flexDirection: "column", gap: "0.7rem" }}>
        <div style={eyebrow}>This month</div>
        {[
          ["🎯", "One thing", round_goals.one_thing],
          ["⛳", "Scoring goal", round_goals.scoring_goal],
          ["🧠", "Mental theme", mental_game.theme],
        ].filter(([, , v]) => v).map(([icon, label, v]) => (
          <div key={label} style={{ display: "flex", gap: "0.7rem", alignItems: "baseline" }}>
            <span aria-hidden="true">{icon}</span>
            <span style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ ...dim, fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: "0.08em" }}>{label}</span>
              <span style={{ ...body, fontWeight: 600 }}>{v}</span>
            </span>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div role="tablist" aria-label="Plan sections" style={{ display: "grid", gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`, gap: "4px", padding: "4px", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px" }}>
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            style={{ minHeight: "44px", borderRadius: "9px", border: "none", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.85rem", fontWeight: tab === t.id ? 700 : 500,
              background: tab === t.id ? "rgba(196,160,80,0.18)" : "transparent", color: tab === t.id ? "var(--gold)" : "rgba(240,232,216,0.65)" }}>
            {t.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" key={tab} style={{ display: "flex", flexDirection: "column", gap: "0.6rem", animation: "fadeSlideIn 0.2s ease forwards" }}>
        {tab === "priorities" && priorities.map((p) => (
          <div key={p.rank} style={{ ...card, padding: "0.9rem 1rem", display: "flex", gap: "0.8rem" }}>
            <span style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", color: "var(--gold)", lineHeight: 1.1 }}>{p.rank}</span>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.4rem", minWidth: 0 }}>
              <span style={{ ...body, fontWeight: 700 }}>{p.area}</span>
              <span style={dim}>{p.why}</span>
              {sessionsFor(p.area) > 0 && (
                <button type="button" onClick={() => setTab("week")} style={{ alignSelf: "flex-start", background: "none", border: "none", padding: 0, minHeight: "28px", cursor: "pointer", fontFamily: "var(--font-body)", fontSize: "0.8rem", color: "var(--gold)" }}>
                  Worked on in {sessionsFor(p.area)} session{sessionsFor(p.area) === 1 ? "" : "s"} this week →
                </button>
              )}
              <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
                {p.impact && <Tag>📈 {p.impact}</Tag>}
                {p.timeline && <Tag>⏱ {p.timeline}</Tag>}
              </div>
            </div>
          </div>
        ))}

        {tab === "week" && (
          <>
            {sessions.map((s, i) => (
              <Expandable key={i} title={s.focus} sub={[s.day, s.type, s.duration].filter(Boolean).join(" · ")} right={sessionDrills(s).length > 0 ? drillChip(sessionDrills(s).length) : null}>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.75rem" }}>
                  {s.goal && <div style={dim}>🎯 {s.goal}</div>}
                  <SessionBlocks session={s} answers={answers} detailed />
                </div>
              </Expandable>
            ))}
            {schedule.minimal_week && (
              <div style={{ ...card, padding: "0.8rem 1rem", display: "flex", flexDirection: "column", gap: "0.25rem" }}>
                <span style={eyebrow}>Busy week?</span>
                <span style={body}>{schedule.minimal_week}</span>
              </div>
            )}
          </>
        )}

        {tab === "goals" && (
          <>
            <GoalsPanel plan={plan} />
            {round_goals.process_goals?.length > 0 && (
              <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <span style={eyebrow}>On the course</span>
                <Bullets items={round_goals.process_goals} marker="✦" />
              </div>
            )}
            {roadmap?.months?.length > 0 && (
              <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.7rem" }}>
                <span style={eyebrow}>Roadmap{roadmap.total_months ? ` · ${roadmap.total_months} months` : ""}</span>
                {roadmap.months.map((m) => (
                  <div key={m.month} style={{ display: "flex", gap: "0.75rem" }}>
                    <span style={{ ...dim, minWidth: "3.2rem", fontWeight: 700, color: "var(--gold)" }}>Month {m.month}</span>
                    <span style={{ display: "flex", flexDirection: "column", gap: "0.1rem" }}>
                      <span style={{ ...body, fontWeight: 600 }}>{m.theme}</span>
                      {m.goal && <span style={dim}>{m.goal}</span>}
                    </span>
                  </div>
                ))}
              </div>
            )}
            {checkin && (
              <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <span style={eyebrow}>Next check-in{checkin.date ? ` · ${checkin.date}` : ""}</span>
                {checkin.bring?.length > 0 && <Bullets items={checkin.bring} />}
              </div>
            )}
          </>
        )}

        {tab === "mental" && (
          <>
            {(mental_game.techniques || []).map((t, i) => (
              <Expandable key={i} title={t.name}>
                <span style={dim}>{t.description}</span>
              </Expandable>
            ))}
            {mental_game.pre_shot_routine && (
              <div style={{ ...card, padding: "0.9rem 1rem", display: "flex", flexDirection: "column", gap: "0.6rem" }}>
                <span style={eyebrow}>Pre-shot routine</span>
                <Bullets items={routineSteps(mental_game.pre_shot_routine)} marker="num" />
              </div>
            )}
          </>
        )}
      </div>

      {onGoHome && (
        <button type="button" onClick={onGoHome}
          style={{ width: "100%", minHeight: "52px", marginTop: "0.5rem", borderRadius: "12px", border: "none", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: 700, fontSize: "1rem", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "0.5rem" }}>
          Go to my dashboard <Icon name="arrow" size={18} strokeWidth={2.2} />
        </button>
      )}

      <div style={{ display: "flex", justifyContent: "center", gap: "1.25rem", flexWrap: "wrap" }}>
        {[...(plan.revision ? [["What changed this month", () => setShowChanges(true)]] : []), ["Coach's overview", onShowOverview], ["Update availability", onUpdateAvailability], ["Retake quiz", onRetake]].filter(([, fn]) => fn).map(([label, fn]) => (
          <button key={label} type="button" onClick={fn} style={{ background: "none", border: "none", minHeight: "44px", color: "rgba(240,232,216,0.6)", fontFamily: "var(--font-body)", fontSize: "0.82rem", cursor: "pointer", textDecoration: "underline", textUnderlineOffset: "3px" }}>
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
