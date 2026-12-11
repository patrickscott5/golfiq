"use client";
import { useState, useEffect } from "react";
import { extractCourseHoles, fetchCourseDetail, getTeeColor, holesForTee, teeYardKey } from "@/lib/courseData";

export function TeeSelector({ course, onTeeSelected, onBack }) {
  const [tees, setTees] = useState([]);
  // A manually entered course has no tees to fetch, so it never starts in the loading state.
  const [loading, setLoading] = useState(!course._manual);
  const [manualMode, setManualMode] = useState(course._manual || false);
  const [courseHoles, setCourseHoles] = useState([]);

  useEffect(() => {
    if (course._manual) return;
    async function loadTees() {
      try {
        const courseId = course.id || course.course_id;
        if (!courseId) { setManualMode(true); return; }
        const detail = await fetchCourseDetail(courseId);
        const teeList = detail.tees || detail.tee_sets || detail.teeBoxes || [];
        setCourseHoles(extractCourseHoles(detail));
        if (!Array.isArray(teeList) || teeList.length === 0) setManualMode(true);
        else setTees(teeList);
      } catch { setManualMode(true); }
      finally { setLoading(false); }
    }
    loadTees();
  }, [course]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "3rem 0", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.875rem" }}>
        Loading tees…
      </div>
    );
  }

  const commonTees = [
    { name: "Black", color: "#1a1a1a" }, { name: "Blue", color: "#3b82f6" },
    { name: "White", color: "#e8e8e8" }, { name: "Gold", color: "#c4a050" },
    { name: "Red", color: "#ef4444" },   { name: "Green", color: "#22c55e" },
  ];

  if (manualMode || tees.length === 0) {
    return (
      <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
        <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "transparent", border: "none", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
          ← Back
        </button>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>Which tees?</h2>
        <div style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "1.5rem" }}>{course.name || course.club_name}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {commonTees.map(t => (
            <button key={t.name} onClick={() => onTeeSelected({ ...course, _tee: { name: t.name, color: t.color, rating: course.rating, slope: course.slope }, _holes: courseHoles })}
              style={{ display: "flex", alignItems: "center", gap: "1rem", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", cursor: "pointer", transition: "all 0.18s ease" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}>
              <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: t.color, display: "inline-block", flexShrink: 0, border: t.color === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
              <span style={{ color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "500" }}>{t.name} Tees</span>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <button onClick={onBack} style={{ display: "flex", alignItems: "center", gap: "0.4rem", background: "transparent", border: "none", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", marginBottom: "1.25rem", padding: 0 }}>
        ← Back
      </button>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>Choose Tees</h2>
      <div style={{ fontSize: "0.8rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)", marginBottom: "1.5rem" }}>{course.name || course.club_name}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
        {tees.map((tee, i) => {
          const dotColor = getTeeColor(tee);
          const teeName = tee.tee_name || tee.name || tee.color || `Tee ${i + 1}`;
          const rating = tee.course_rating || tee.rating || tee.courseRating;
          const slope = tee.slope_rating || tee.slope || tee.slopeRating;
          const yards = tee.total_yards || tee.yards || tee.yardage || tee.total_yardage;
          const yardKey = teeYardKey(tee);
          const teeHoles = Array.isArray(tee.holes) && tee.holes.length ? tee.holes : holesForTee(courseHoles, yardKey);
          const genderLabel = tee.gender === "Male" ? "Men's" : tee.gender === "Female" ? "Women's" : null;
          return (
            <button key={i} onClick={() => onTeeSelected({ ...course, _tee: { name: teeName, color: dotColor, rating, slope, yards, key: tee.tee_key, yardKey }, _holes: teeHoles })}
              style={{ display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px", cursor: "pointer", transition: "all 0.18s ease" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}>
              <div style={{ display: "flex", alignItems: "center", gap: "0.75rem" }}>
                <span style={{ width: "12px", height: "12px", borderRadius: "50%", background: dotColor, display: "inline-block", flexShrink: 0, border: dotColor === "#e8e8e8" ? "1px solid rgba(255,255,255,0.3)" : "none" }} />
                <span style={{ color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "500" }}>{teeName}</span>
                {genderLabel && <span style={{ fontSize: "0.72rem", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)" }}>{genderLabel}</span>}
              </div>
              <div style={{ display: "flex", gap: "0.75rem", fontSize: "0.72rem", color: "rgba(240,232,216,0.5)", fontFamily: "var(--font-body)" }}>
                {rating && <span>⭐ {rating}</span>}
                {slope && <span>Slope {slope}</span>}
                {yards && <span>{yards.toLocaleString()} yds</span>}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
