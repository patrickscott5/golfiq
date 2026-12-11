"use client";
import { useState } from "react";
import { buildHolesFromAPI, extractCourseHoles, fetchCourseDetail, holesForTee, nineInfo, teeYardKey } from "@/lib/courseData";

export function HoleCountSelector({ courseData, siblings = [], onConfirm, onBack }) {
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState(null);
  const tee = courseData._tee || {};
  const courseLabel = courseData.name || courseData.club_name || "this course";
  const thisNine = nineInfo(courseLabel);
  const base = buildHolesFromAPI(courseData._holes, courseData.par);

  const renumber = (holes, start) => holes.map((h, i) => ({ ...h, number: start + i }));
  const sumPar = holes => holes.reduce((a, h) => a + (h.par || 0), 0);
  const sumYards = holes => holes.reduce((a, h) => a + (h.yards || 0), 0);

  // Course rating and slope are measured for a layout. Two nines combine as rating = sum of both,
  // slope = average. A front or back 9 of an 18-hole course uses half the 18-hole rating at the same
  // slope (the usual estimate), so 9-hole rounds still count toward the handicap estimate.
  const half = (r) => (r ? Math.round((r / 2) * 10) / 10 : null);
  const options = [];
  if (base.length >= 18) {
    options.push({ key: "18", label: "18 holes", sub: "Full round", holes: base.slice(0, 18), layout: null, rating: tee.rating, slope: tee.slope });
    options.push({ key: "f9", label: "Front 9", sub: "Holes 1–9", holes: base.slice(0, 9), layout: "Front 9", rating: half(tee.rating), slope: tee.slope || null });
    options.push({ key: "b9", label: "Back 9", sub: "Holes 10–18", holes: base.slice(9, 18), layout: "Back 9", rating: half(tee.rating), slope: tee.slope || null });
  } else {
    options.push({ key: "9", label: "9 holes", sub: thisNine ? `${thisNine.label} nine` : "Once around", holes: base, layout: thisNine ? `${thisNine.label} nine` : "9 holes", rating: tee.rating, slope: tee.slope });
    const pairs = thisNine ? siblings.map(s => ({ sib: s, other: nineInfo(s.name) })).filter(p => p.other) : [];
    if (pairs.length > 0) {
      pairs.forEach(({ sib, other }) => {
        options.push({ key: `${sib.id}-a`, label: `18 holes: ${thisNine.label} then ${other.label}`, sub: "Combine two nines", combine: { sib, first: "this" }, layout: `${thisNine.label} / ${other.label}` });
        options.push({ key: `${sib.id}-b`, label: `18 holes: ${other.label} then ${thisNine.label}`, sub: "Combine two nines", combine: { sib, first: "other" }, layout: `${other.label} / ${thisNine.label}` });
      });
    } else {
      options.push({ key: "twice", label: "18 holes", sub: "Play the nine twice", holes: [...base, ...renumber(base, 10)], layout: "Nine played twice",
        rating: tee.rating ? Math.round(tee.rating * 2 * 10) / 10 : null, slope: tee.slope || null });
    }
  }

  async function choose(opt) {
    setError(null);
    let holes = opt.holes;
    let rating = opt.rating;
    let slope = opt.slope;
    let displayName = courseLabel;
    if (opt.combine) {
      setBusy(opt.key);
      try {
        const detail = await fetchCourseDetail(opt.combine.sib.id);
        const tees = Array.isArray(detail.tees) ? detail.tees : [];
        const match = tees.find(t => tee.key && t.tee_key === tee.key)
          || tees.find(t => (t.tee_name || "").toLowerCase() === (tee.name || "").toLowerCase())
          || tees[0];
        const otherHoles = buildHolesFromAPI(holesForTee(extractCourseHoles(detail), match ? teeYardKey(match) : tee.yardKey), opt.combine.sib.par);
        const first = opt.combine.first === "this" ? base : otherHoles;
        const second = opt.combine.first === "this" ? otherHoles : base;
        holes = [...renumber(first, 1), ...renumber(second, 10)];
        const otherRating = match && match.course_rating;
        const otherSlope = match && match.slope;
        rating = tee.rating && otherRating ? Math.round((tee.rating + otherRating) * 10) / 10 : null;
        slope = tee.slope && otherSlope ? Math.round((tee.slope + otherSlope) / 2) : null;
        displayName = `${thisNine.base} (${opt.layout})`;
      } catch {
        setError("Couldn't load the other nine. Try again, or play 9 holes.");
        setBusy(null);
        return;
      }
      setBusy(null);
    }
    onConfirm({
      ...courseData,
      _finalHoles: holes,
      _layout: opt.layout,
      _displayName: displayName,
      _tee: { ...tee, rating, slope, yards: sumYards(holes) || tee.yards },
    });
  }

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "transparent", border: "none", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
        ← Back
      </button>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>How many holes?</h2>
      <div style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "1.5rem" }}>
        {courseLabel}{tee.name ? ` · ${tee.name} tees` : ""}
      </div>
      {error && (
        <div style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: "#eb8f7a", fontFamily: "var(--font-body)" }}>
          {error}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {options.map(opt => (
          <button key={opt.key} onClick={() => choose(opt)} disabled={busy !== null}
            style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem", padding: "0.95rem 1rem", minHeight: "56px", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", cursor: busy ? "wait" : "pointer", textAlign: "left", transition: "all 0.18s ease", opacity: busy && busy !== opt.key ? 0.5 : 1 }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.2rem" }}>
              <span style={{ color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.92rem", fontWeight: "600" }}>{opt.label}</span>
              <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>{opt.sub}</span>
            </div>
            <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", whiteSpace: "nowrap" }}>
              {busy === opt.key ? "Loading…" : opt.holes ? `Par ${sumPar(opt.holes)}${sumYards(opt.holes) ? ` · ${sumYards(opt.holes).toLocaleString()} yds` : ""}` : ""}
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
