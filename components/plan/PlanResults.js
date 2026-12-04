"use client";
import { PlanSection, PlanText, RoadmapSection, Tag } from "@/components/plan/PlanParts";

export function PlanResults({ plan, onRetake, onUpdateAvailability }) {
  const { snapshot, priorities, schedule, round_goals, mental_game, tracking, checkin, roadmap } = plan;
  return (
    <div style={{ animation: "fadeSlideIn 0.5s ease forwards" }}>
      <div style={{ background: "linear-gradient(135deg, rgba(196,160,80,0.1), rgba(196,160,80,0.04))", border: "1px solid rgba(196,160,80,0.2)", borderRadius: "12px", padding: "1.5rem", marginBottom: "1.5rem" }}>
        <div style={{ fontSize: "0.65rem", letterSpacing: "0.2em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem" }}>Your Player Snapshot</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "clamp(1.1rem, 3vw, 1.4rem)", fontWeight: "400", color: "var(--cream)", lineHeight: "1.3", marginBottom: "1rem", fontStyle: "italic" }}>"{snapshot.headline}"</h2>
        <PlanText>{snapshot.summary}</PlanText>
        <div style={{ display: "flex", gap: "1.5rem", marginTop: "1rem", flexWrap: "wrap" }}>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Strengths</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>{snapshot.strengths.map((s, i) => <Tag key={i} color="green">{s}</Tag>)}</div>
          </div>
          <div>
            <div style={{ fontSize: "0.65rem", letterSpacing: "0.15em", color: "var(--cream-dim)", fontFamily: "var(--font-body)", textTransform: "uppercase", marginBottom: "0.4rem" }}>Focus Areas</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "0.4rem" }}>{snapshot.focus_areas.map((s, i) => <Tag key={i} color="red">{s}</Tag>)}</div>
          </div>
        </div>
      </div>

      <PlanSection title="Top Improvement Priorities" icon="🎯" defaultOpen={true}>
        {priorities.map((p) => (
          <div key={p.rank} style={{ marginBottom: "1.25rem", paddingBottom: "1.25rem", borderBottom: p.rank < priorities.length ? "1px solid rgba(255,255,255,0.06)" : "none" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.5rem" }}>
              <span style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold)", fontWeight: "500" }}>#{p.rank}</span>
              <span style={{ fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "600", color: "var(--cream)" }}>{p.area}</span>
            </div>
            <PlanText>{p.why}</PlanText>
            <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
              <Tag>📈 {p.impact}</Tag>
              <Tag>⏱ {p.timeline}</Tag>
            </div>
          </div>
        ))}
      </PlanSection>

      <PlanSection title="Weekly Practice Plan" icon="📅">
        <PlanText>{schedule.overview}</PlanText>
        <div style={{ display: "flex", flexDirection: "column", gap: "1.25rem", marginBottom: "1rem" }}>
          {(schedule.sessions || []).map((s, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", overflow: "hidden" }}>
              {/* Session header */}
              <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", borderBottom: "1px solid rgba(255,255,255,0.06)", gap: "0.5rem", flexWrap: "wrap" }}>
                <div>
                  <div style={{ fontSize: "0.75rem", color: "var(--gold)", fontFamily: "var(--font-body)", fontWeight: "600", letterSpacing: "0.04em" }}>{s.day}</div>
                  <div style={{ fontSize: "1rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontWeight: "600", marginTop: "0.1rem" }}>{s.focus}</div>
                </div>
                <div style={{ display: "flex", gap: "0.4rem", flexShrink: 0 }}>
                  <Tag>{s.duration}</Tag>
                  <Tag>{s.type}</Tag>
                </div>
              </div>
              {/* Why this session */}
              <div style={{ padding: "0.875rem 1rem", borderBottom: "1px solid rgba(255,255,255,0.05)" }}>
                <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Why This Session</div>
                <PlanText>{s.why}</PlanText>
                {s.goal && <div style={{ marginTop: "0.5rem", fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic" }}>🎯 Session goal: {s.goal}</div>}
              </div>
              {/* Drills */}
              <div style={{ padding: "0.875rem 1rem" }}>
                <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.75rem" }}>Drills</div>
                <div style={{ display: "flex", flexDirection: "column", gap: "0.875rem" }}>
                  {(s.drills || []).map((drill, j) => (
                    <div key={j} style={{ background: "rgba(0,0,0,0.15)", border: "1px solid rgba(255,255,255,0.06)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
                      <div style={{ fontSize: "0.9rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.3rem" }}>{drill.name}</div>
                      <div style={{ fontSize: "0.78rem", color: "rgba(196,160,80,0.8)", fontFamily: "var(--font-body)", marginBottom: "0.5rem", lineHeight: "1.5" }}>Fixes: {drill.problem}</div>
                      <PlanText>{drill.how}</PlanText>
                      <div style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap", marginTop: "0.5rem" }}>
                        <Tag>🔁 {drill.reps}</Tag>
                      </div>
                      <div style={{ marginTop: "0.5rem", fontSize: "0.78rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic" }}>✓ {drill.success}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Busy week fallback</div>
          <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{schedule.minimal_week}</div>
        </div>
      </PlanSection>

      <PlanSection title="Round Goals" icon="⛳">
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Process Goals</div>
          {round_goals.process_goals.map((g, i) => (
            <div key={i} style={{ display: "flex", gap: "0.6rem", marginBottom: "0.5rem", alignItems: "flex-start" }}>
              <span style={{ color: "var(--gold)", marginTop: "2px" }}>✦</span>
              <span style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>{g}</span>
            </div>
          ))}
        </div>
        <div style={{ background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "0.75rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Scoring Goal</div>
          <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)" }}>{round_goals.scoring_goal}</div>
        </div>
        <div style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Your One Thing This Month</div>
          <div style={{ fontSize: "0.9rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{round_goals.one_thing}</div>
        </div>
      </PlanSection>

      <PlanSection title="Mental Game" icon="🧠">
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem", color: "var(--gold)", marginBottom: "0.4rem", fontStyle: "italic" }}>{mental_game.theme}</div>
          <PlanText>{mental_game.why}</PlanText>
        </div>
        {mental_game.techniques.map((t, i) => (
          <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.875rem 1rem", marginBottom: "0.6rem" }}>
            <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.35rem" }}>{t.name}</div>
            <div style={{ fontSize: "0.875rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{t.description}</div>
          </div>
        ))}
        <div style={{ marginTop: "0.75rem", background: "rgba(196,160,80,0.06)", border: "1px solid rgba(196,160,80,0.15)", borderRadius: "8px", padding: "0.875rem 1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.35rem" }}>Pre-Shot Routine</div>
          <div style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>{mental_game.pre_shot_routine}</div>
        </div>
      </PlanSection>

      <PlanSection title="Tracking Metrics" icon="📊">
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", marginBottom: "1rem" }}>
          {tracking.metrics.map((m, i) => (
            <div key={i} style={{ background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.07)", borderRadius: "8px", padding: "0.75rem 1rem", display: "flex", gap: "1rem", alignItems: "flex-start" }}>
              <div style={{ flex: 1 }}>
                <div style={{ fontSize: "0.85rem", fontWeight: "600", color: "var(--cream)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>{m.metric}</div>
                <div style={{ fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{m.how}</div>
              </div>
              <Tag>{m.frequency}</Tag>
            </div>
          ))}
        </div>
        <div style={{ fontSize: "0.875rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontStyle: "italic", lineHeight: "1.6" }}>💡 {tracking.habit}</div>
      </PlanSection>

      {roadmap && <RoadmapSection roadmap={roadmap} />}

      <PlanSection title="Your Next Check-In" icon="📅">
        <div style={{ marginBottom: "1rem" }}><Tag>🗓 {checkin.date}</Tag></div>
        <div style={{ marginBottom: "1rem" }}>
          <div style={{ fontSize: "0.7rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.1em", textTransform: "uppercase", marginBottom: "0.5rem" }}>Bring to your check-in</div>
          {checkin.bring.map((b, i) => (
            <div key={i} style={{ display: "flex", gap: "0.6rem", marginBottom: "0.4rem", alignItems: "flex-start" }}>
              <span style={{ color: "var(--gold)" }}>✦</span>
              <span style={{ fontSize: "0.875rem", color: "var(--cream)", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>{b}</span>
            </div>
          ))}
        </div>
        <PlanText>{checkin.preview}</PlanText>
      </PlanSection>

      <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.75rem", justifyContent: "center", flexWrap: "wrap" }}>
        <button onClick={onUpdateAvailability} style={{ padding: "0.75rem 1.5rem", background: "rgba(196,160,80,0.08)", border: "1px solid rgba(196,160,80,0.25)", borderRadius: "8px", color: "var(--gold)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer", letterSpacing: "0.04em" }}>
          🗓 Update Availability
        </button>
        <button onClick={onRetake} style={{ padding: "0.75rem 1.5rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer", letterSpacing: "0.05em" }}>↩ Start Over</button>
      </div>
    </div>
  );
}
