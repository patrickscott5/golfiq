"use client";
import { useState } from "react";
import { savePracticeSession } from "@/lib/db";
import { PostLogFeedback } from "@/components/coach/PostLogFeedback";

export function PracticeCheckIn({ plan, onBack, onComplete, onAskCoach }) {
  const [step, setStep] = useState(0);
  const [data, setData] = useState({ locations: [], duration: "", focus: [], drills: [], feel: "", wins: "", struggles: "", notes: "" });
  const [submitted, setSubmitted] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);
  const [savedItem, setSavedItem] = useState(null);

  async function handleSubmit() {
    if (saving) return;
    setSaveError(null);
    setSaving(true);
    try {
      const { locations, ...rest } = data;
      // Same shape as guided sessions: one readable location string plus the list.
      const details = { ...rest, location: locations.join(" + "), facilities: locations, source: "manual" };
      await savePracticeSession(details);
      setSavedItem(details);
      setSubmitted(true);
    } catch (e) {
      setSaveError("Couldn't save your session. Check your connection and try again.");
    } finally {
      setSaving(false);
    }
  }

  const locationOptions = ["Driving range", "Indoor simulator", "Putting green", "Chipping area", "Home / backyard", "Other"];
  const durationOptions = ["15–30 min", "30–60 min", "1–2 hours", "2+ hours"];
  const focusOptions = ["Driver / Tee shots", "Irons / Ball striking", "Wedges / Short game", "Chipping", "Putting", "Mental game / Routine"];
  const feelOptions = [
    { label: "🔥 Great", value: "great" },
    { label: "👍 Good", value: "good" },
    { label: "😐 Okay", value: "okay" },
    { label: "😕 Rough", value: "rough" },
  ];

  // What each place lets you work on. Home and "Other" could be anything.
  const ALL = focusOptions;
  const FOCUS_BY_PLACE = {
    "Driving range": ["Driver / Tee shots", "Irons / Ball striking", "Wedges / Short game", "Mental game / Routine"],
    "Indoor simulator": ["Driver / Tee shots", "Irons / Ball striking", "Wedges / Short game", "Mental game / Routine"],
    "Putting green": ["Putting", "Mental game / Routine"],
    "Chipping area": ["Wedges / Short game", "Chipping", "Mental game / Routine"],
    "Home / backyard": ALL,
    Other: ALL,
  };
  const allowedFocus = data.locations.length
    ? ALL.filter((f) => data.locations.some((l) => (FOCUS_BY_PLACE[l] || ALL).includes(f)))
    : ALL;

  // Plan drills from both plan styles (old: session.drills, new: session.blocks[].drills), without
  // full-swing drills when they only putted or chipped.
  const fullSwing = /driver|wood|hybrid|iron|full swing/i;
  const hitBalls = data.locations.some((l) => ["Driving range", "Indoor simulator", "Home / backyard", "Other"].includes(l));
  const drillsFromPlan = [...new Set(
    (plan?.schedule?.sessions || [])
      .flatMap((s) => [...(s.drills || []), ...(s.blocks || []).flatMap((b) => b.drills || [])])
      .filter((d) => d?.name && (hitBalls || !fullSwing.test(`${d.club || ""} ${d.name}`)))
      .map((d) => d.name)
  )];

  // Changing where they practiced drops answers that no longer fit.
  const toggleLocation = (loc) => {
    setData((prev) => {
      const locations = prev.locations.includes(loc) ? prev.locations.filter((l) => l !== loc) : [...prev.locations, loc];
      const ok = locations.length ? ALL.filter((f) => locations.some((l) => (FOCUS_BY_PLACE[l] || ALL).includes(f))) : ALL;
      return { ...prev, locations, focus: prev.focus.filter((f) => ok.includes(f)), drills: [] };
    });
  };

  const toggleArr = (key, val) => {
    setData((prev) => ({
      ...prev,
      [key]: prev[key].includes(val) ? prev[key].filter((v) => v !== val) : [...prev[key], val],
    }));
  };

  const chipStyle = (active) => ({
    padding: "0.5rem 1rem", borderRadius: "20px", border: active ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.12)",
    background: active ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", color: active ? "var(--gold)" : "var(--cream-dim)",
    fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", transition: "all 0.18s ease",
  });

  const label = (text) => (
    <div style={{ fontSize: "0.7rem", letterSpacing: "0.12em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>{text}</div>
  );

  if (submitted) {
    return (
      <div style={{ textAlign: "center", animation: "fadeSlideIn 0.4s ease forwards", padding: "2rem 0" }}>
        <div style={{ fontSize: "3rem", marginBottom: "1rem" }}>✅</div>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.6rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.75rem" }}>Session logged!</h2>
        <div style={{ marginBottom: "1.5rem" }}>
          {savedItem && <PostLogFeedback kind="practice" item={savedItem} plan={plan} onAskCoach={onAskCoach} />}
        </div>
        <button onClick={onBack} style={{ padding: "0.875rem 2.5rem", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", border: "none", borderRadius: "8px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontSize: "0.95rem", fontWeight: "700", cursor: "pointer" }}>
          Back to Home
        </button>
      </div>
    );
  }

  const steps = [
    // Step 0: Where & How Long
    <div key="s0" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.5rem" }}>Log Practice Session</h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", marginBottom: "2rem" }}>Quick check-in — takes about 60 seconds.</p>

      {label("Where did you practice? (Select all that apply)")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {locationOptions.map((o) => (
          <button key={o} type="button" aria-pressed={data.locations.includes(o)} style={chipStyle(data.locations.includes(o))} onClick={() => toggleLocation(o)}>{o}</button>
        ))}
      </div>

      {label("How long was your session?")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "2rem" }}>
        {durationOptions.map((o) => (
          <button key={o} style={chipStyle(data.duration === o)} onClick={() => setData((p) => ({ ...p, duration: o }))}>{o}</button>
        ))}
      </div>

      <button onClick={() => setStep(1)} disabled={!data.locations.length || !data.duration}
        style={{ width: "100%", padding: "0.875rem", background: data.locations.length > 0 && data.duration ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.locations.length > 0 && data.duration ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", cursor: data.locations.length > 0 && data.duration ? "pointer" : "not-allowed" }}>
        Next →
      </button>
    </div>,

    // Step 1: What did you work on?
    <div key="s1" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      {label("What did you work on? (Select all that apply)")}
      <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
        {allowedFocus.map((o) => (
          <button key={o} style={chipStyle(data.focus.includes(o))} onClick={() => toggleArr("focus", o)}>{o}</button>
        ))}
      </div>

      {drillsFromPlan.length > 0 && (
        <>
          {label("Which drills from your plan did you do?")}
          <div style={{ display: "flex", flexWrap: "wrap", gap: "0.5rem", marginBottom: "1.5rem" }}>
            {drillsFromPlan.map((d) => (
              <button key={d} style={chipStyle(data.drills.includes(d))} onClick={() => toggleArr("drills", d)}>{d}</button>
            ))}
            <button style={chipStyle(data.drills.includes("none"))} onClick={() => setData((p) => ({ ...p, drills: ["none"] }))}>None of my plan drills</button>
          </div>
        </>
      )}

      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button onClick={() => setStep(0)} style={{ padding: "0.875rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
        <button onClick={() => setStep(2)} disabled={data.focus.length === 0}
          style={{ flex: 1, padding: "0.875rem", background: data.focus.length > 0 ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.focus.length > 0 ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", cursor: data.focus.length > 0 ? "pointer" : "not-allowed" }}>
          Next →
        </button>
      </div>
    </div>,

    // Step 2: How did it feel + notes
    <div key="s2" style={{ animation: "fadeSlideIn 0.3s ease forwards" }}>
      {label("How did the session feel overall?")}
      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.5rem", flexWrap: "wrap" }}>
        {feelOptions.map((o) => (
          <button key={o.value} style={{ ...chipStyle(data.feel === o.value), fontSize: "0.9rem" }} onClick={() => setData((p) => ({ ...p, feel: o.value }))}>{o.label}</button>
        ))}
      </div>

      {label("Any wins? Something that clicked?")}
      <textarea value={data.wins} onChange={(e) => setData((p) => ({ ...p, wins: e.target.value }))}
        placeholder="e.g. My chip contact was really solid today…"
        style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem", padding: "0.875rem", resize: "vertical", minHeight: "80px", marginBottom: "1rem", outline: "none", lineHeight: "1.5" }} />

      {label("Anything you struggled with?")}
      <textarea value={data.struggles} onChange={(e) => setData((p) => ({ ...p, struggles: e.target.value }))}
        placeholder="e.g. Still flipping at impact on longer chips…"
        style={{ width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem", padding: "0.875rem", resize: "vertical", minHeight: "80px", marginBottom: "1.5rem", outline: "none", lineHeight: "1.5" }} />

      {saveError && (
        <div role="alert" style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: "#eb8f7a", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>
          {saveError}
        </div>
      )}
      <div style={{ display: "flex", gap: "0.75rem" }}>
        <button onClick={() => setStep(1)} style={{ padding: "0.875rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.15)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", cursor: "pointer" }}>← Back</button>
        <button onClick={handleSubmit} disabled={!data.feel || saving}
          style={{ flex: 1, padding: "0.875rem", background: data.feel ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)", border: "none", borderRadius: "8px", color: data.feel ? "var(--green-deep)" : "rgba(255,255,255,0.2)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "700", cursor: data.feel ? "pointer" : "not-allowed", letterSpacing: "0.04em" }}>
          {saving ? "Saving…" : "Log Session ✓"}
        </button>
      </div>
    </div>,
  ];

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      {/* Mini progress dots */}
      <div style={{ display: "flex", gap: "0.4rem", marginBottom: "2rem" }}>
        {steps.map((_, i) => (
          <div key={i} style={{ height: "3px", flex: 1, borderRadius: "2px", background: i <= step ? "var(--gold)" : "rgba(255,255,255,0.1)", transition: "background 0.3s ease" }} />
        ))}
      </div>
      {steps[step]}
    </div>
  );
}
