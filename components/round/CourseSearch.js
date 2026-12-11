"use client";
import { useState } from "react";
import { nineInfo } from "@/lib/courseData";

export function CourseSearch({ onCourseSelected }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [searched, setSearched] = useState(false);
  const [attribution, setAttribution] = useState(null);

  async function doSearch() {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setSearched(true);
    try {
      const url = `https://api.opengolfapi.org/v1/courses/search?q=${encodeURIComponent(query.trim())}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error("Search failed");
      const json = await res.json();
      const list = Array.isArray(json) ? json : (json.courses || json.data || []);
      setResults(list);
      setAttribution(json._attribution || null);
    } catch (e) {
      setError("Couldn't reach the course database. Try again or enter course details manually.");
      setResults([]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter") doSearch();
  }

  const inputStyle = {
    flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem",
    padding: "0.75rem 1rem", outline: "none",
  };

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.5rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.4rem" }}>
        Log a <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Round</em>
      </h2>
      <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.85rem", marginBottom: "1.75rem" }}>
        Search for the course you played.
      </p>

      <div style={{ display: "flex", gap: "0.5rem", marginBottom: "1.25rem" }}>
        <input
          type="text"
          value={query}
          onChange={e => setQuery(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Course name or city…"
          style={inputStyle}
        />
        <button onClick={doSearch} disabled={loading || !query.trim()}
          style={{
            padding: "0.75rem 1.1rem", borderRadius: "8px", border: "none", cursor: "pointer",
            background: query.trim() && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
            color: query.trim() && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
            fontFamily: "var(--font-body)", fontSize: "0.9rem", fontWeight: "600", whiteSpace: "nowrap",
          }}>
          {loading ? "…" : "Search"}
        </button>
      </div>

      {error && (
        <div style={{ background: "rgba(196,80,80,0.08)", border: "1px solid rgba(196,80,80,0.25)", borderRadius: "8px", padding: "0.75rem 1rem", marginBottom: "1rem", fontSize: "0.82rem", color: "#eb8f7a", fontFamily: "var(--font-body)", lineHeight: "1.5" }}>
          {error}
        </div>
      )}

      {results.length > 0 && (
        <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem" }}>
          {results.map((course, i) => (
            <button key={i} onClick={() => {
              // Other nines from the same club in these results, so the golfer can combine two into 18.
              const mine = nineInfo(course.name);
              const siblings = mine ? results.filter(o => o.id !== course.id && nineInfo(o.name)?.base === mine.base) : [];
              onCourseSelected(course, siblings);
            }}
              style={{
                textAlign: "left", padding: "0.875rem 1rem", background: "rgba(255,255,255,0.03)",
                border: "1px solid rgba(255,255,255,0.09)", borderRadius: "10px",
                color: "var(--cream)", fontFamily: "var(--font-body)", cursor: "pointer",
                transition: "all 0.18s ease",
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = "rgba(196,160,80,0.4)"; e.currentTarget.style.background = "rgba(196,160,80,0.06)"; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = "rgba(255,255,255,0.09)"; e.currentTarget.style.background = "rgba(255,255,255,0.03)"; }}
            >
              <div style={{ fontSize: "0.9rem", fontWeight: "600", marginBottom: "0.2rem" }}>{course.name || course.club_name || "Unnamed Course"}</div>
              <div style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.5)" }}>
                {[
                  [course.city && course.city.trim(), course.state].filter(Boolean).join(", "),
                  course.type,
                  course.par ? `Par ${course.par}` : null,
                ].filter(Boolean).join(" · ")}
              </div>
            </button>
          ))}
        </div>
      )}

      {results.length > 0 && (
        <div style={{ marginTop: "0.75rem", fontSize: "0.65rem", lineHeight: "1.5", color: "rgba(240,232,216,0.35)", fontFamily: "var(--font-body)" }}>
          {attribution || "Contains data from OpenGolfAPI (opengolfapi.org), ODbL 1.0"}
        </div>
      )}

      {searched && !loading && results.length === 0 && !error && (
        <div style={{ textAlign: "center", padding: "1.5rem 0", color: "rgba(240,232,216,0.4)", fontSize: "0.85rem", fontFamily: "var(--font-body)" }}>
          No courses found. Try a different name or city.
        </div>
      )}

      <div style={{ marginTop: "1.5rem", paddingTop: "1.25rem", borderTop: "1px solid rgba(255,255,255,0.07)" }}>
        <p style={{ fontSize: "0.75rem", color: "rgba(240,232,216,0.4)", fontFamily: "var(--font-body)", marginBottom: "0.75rem" }}>
          Can&apos;t find your course? Enter manually:
        </p>
        <ManualCourseEntry onSubmit={onCourseSelected} />
      </div>
    </div>
  );
}

export function ManualCourseEntry({ onSubmit }) {
  const [name, setName] = useState("");
  const [rating, setRating] = useState("");
  const [slope, setSlope] = useState("");
  const [open, setOpen] = useState(false);

  const inputStyle = {
    width: "100%", background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
    borderRadius: "8px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.875rem",
    padding: "0.7rem 0.875rem", outline: "none", marginBottom: "0.75rem",
  };

  if (!open) {
    return (
      <button onClick={() => setOpen(true)}
        style={{
          padding: "0.6rem 1.25rem", background: "transparent", border: "1px solid rgba(255,255,255,0.1)",
          borderRadius: "8px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.8rem",
          cursor: "pointer",
        }}>
        + Enter manually
      </button>
    );
  }

  return (
    <div style={{ animation: "fadeSlideIn 0.25s ease forwards" }}>
      <input type="text" placeholder="Course name *" value={name} onChange={e => setName(e.target.value)} style={inputStyle} />
      <div style={{ display: "flex", gap: "0.5rem" }}>
        <input type="number" placeholder="Rating (e.g. 72.1)" value={rating} onChange={e => setRating(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
        <input type="number" placeholder="Slope (e.g. 131)" value={slope} onChange={e => setSlope(e.target.value)} style={{ ...inputStyle, flex: 1 }} />
      </div>
      <button onClick={() => {
        if (!name.trim()) return;
        onSubmit({ name: name.trim(), rating: parseFloat(rating) || null, slope: parseInt(slope) || null, _manual: true });
      }}
        disabled={!name.trim()}
        style={{
          width: "100%", padding: "0.75rem",
          background: name.trim() ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
          border: "none", borderRadius: "8px",
          color: name.trim() ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
          fontFamily: "var(--font-body)", fontSize: "0.875rem", fontWeight: "600",
          cursor: name.trim() ? "pointer" : "not-allowed",
        }}>
        Continue →
      </button>
    </div>
  );
}
