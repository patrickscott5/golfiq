

export const TEE_COLOR_MAP = {
  black: "#1a1a1a", blue: "#3b82f6", white: "#e8e8e8", red: "#ef4444",
  gold: "#c4a050", silver: "#9ca3af", green: "#22c55e", yellow: "#eab308",
};

export function getTeeColor(tee) {
  const name = (tee.tee_name || tee.name || "").toLowerCase();
  for (const [key, val] of Object.entries(TEE_COLOR_MAP)) {
    if (name.includes(key)) return val;
  }
  return "#9ca3af";
}

// Fallback par layout when the course has no hole data. Yards and handicap are left blank (shown as "—")
// rather than invented.
export const DEFAULT_PARS = [4, 3, 5, 4, 4, 3, 5, 4, 4, 4, 5, 3, 4, 4, 5, 3, 4, 4];

export const DEFAULT_HOLES = DEFAULT_PARS.map(par => ({ par, yards: 0, hcp: 0 }));

export function buildHolesFromAPI(apiHoles, coursePar) {
  if (Array.isArray(apiHoles) && apiHoles.length > 0 && typeof apiHoles[0] === "object") {
    const mapped = [...apiHoles]
      .sort((a, b) => (a.number ?? a.hole ?? 0) - (b.number ?? b.hole ?? 0))
      .map((h, i) => ({
        number: i + 1,
        par: h.par || 4,
        yards: h.yards || h.yardage || h.distance || 0,
        hcp: h.handicap || h.hcp || h.stroke_index || h.handicap_index || 0,
      }));
    // Some courses list extra junk holes (e.g. a 9-hole course with 24 entries). Trim to the
    // length the course's total par implies: par 40 or less = 9 holes, otherwise 18.
    const expected = coursePar && coursePar <= 40 ? 9 : 18;
    return mapped.length > expected ? mapped.slice(0, expected) : mapped;
  }
  // No hole data: size the card from the course's total par.
  const numbered = arr => arr.map((h, i) => ({ ...h, number: i + 1 }));
  if (coursePar === 27) return numbered(Array.from({ length: 9 }, () => ({ par: 3, yards: 0, hcp: 0 })));   // 9-hole par-3 course
  if (coursePar === 54) return numbered(Array.from({ length: 18 }, () => ({ par: 3, yards: 0, hcp: 0 })));  // 18-hole par-3 course
  if (coursePar && coursePar <= 40) return numbered(DEFAULT_HOLES.slice(0, 9));                               // 9-hole course
  return numbered(DEFAULT_HOLES);
}

// /api/v1 is OpenGolfAPI's full free detail (tees + per-hole yardages). /v1 is the basic version (pars only),
// kept as a fallback.
export async function fetchCourseDetail(courseId) {
  const urls = [
    `https://api.opengolfapi.org/api/v1/courses/${encodeURIComponent(courseId)}`,
    `https://api.opengolfapi.org/v1/courses/${encodeURIComponent(courseId)}`,
  ];
  for (const url of urls) {
    try {
      const res = await fetch(url);
      if (res.ok) {
        const json = await res.json();
        return json.course || json.data || json;
      }
    } catch {}
  }
  throw new Error("Course detail unavailable");
}

// Full detail puts per-hole data in "holes_data" (par, handicap_index, yardages per tee); the basic version
// uses "scorecard". "holes" is a count, used to drop the extra junk holes some courses list.
export function extractCourseHoles(detail) {
  const holeList = [detail.holes_data, detail.scorecard, detail.holes].find(Array.isArray) || [];
  const holeCount = typeof detail.holes === "number" && detail.holes > 0 ? detail.holes : null;
  const sorted = [...holeList].sort((a, b) => (a.number ?? a.hole ?? 0) - (b.number ?? b.hole ?? 0));
  return holeCount && sorted.length > holeCount ? sorted.slice(0, holeCount) : sorted;
}

// Each hole lists a yardage per tee, keyed by the tee's name ("championship", "back", "middle", "forward"),
// which is also the first part of the tee_key ("back-male").
export function teeYardKey(tee) {
  return ((tee.tee_key || "").split("-")[0] || tee.tee_name || tee.name || "").toLowerCase();
}

export function holesForTee(rawHoles, yardKey) {
  return rawHoles.map(h => ({ ...h, yards: (h.yardages && yardKey && h.yardages[yardKey]) || h.yards || 0 }));
}

// Multi-nine clubs list each nine as its own course: "The Golf Club At Bradshaw Farm Blue Nine".
export function nineInfo(name) {
  const m = /^(.*\S)\s+(\w+)\s+Nine$/i.exec((name || "").trim());
  return m ? { base: m[1], label: m[2] } : null;
}
