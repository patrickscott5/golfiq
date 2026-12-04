"use client";

export function getSectionForQuestion(quiz, qIndex) {
  let count = 0;
  for (const section of quiz.sections) {
    count += section.questions.length;
    if (qIndex < count) return section.label;
  }
  return "";
}

export function ProgressBar({ current, total }) {
  const pct = Math.round((current / total) * 100);
  return (
    <div style={{ width: "100%", marginBottom: "2rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "0.5rem" }}>
        <span style={{ fontSize: "0.75rem", letterSpacing: "0.12em", color: "var(--gold)", textTransform: "uppercase", fontFamily: "var(--font-body)" }}>Question {current} of {total}</span>
        <span style={{ fontSize: "0.75rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{pct}% complete</span>
      </div>
      <div style={{ height: "3px", background: "rgba(255,255,255,0.08)", borderRadius: "2px", overflow: "hidden" }}>
        <div style={{ height: "100%", width: `${pct}%`, background: "linear-gradient(90deg, var(--gold-dim), var(--gold))", borderRadius: "2px", transition: "width 0.5s cubic-bezier(0.4,0,0.2,1)" }} />
      </div>
    </div>
  );
}

export function SingleSelect({ options, value, onChange }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
      {options.map((opt) => {
        const selected = value === opt;
        return (
          <button key={opt} onClick={() => onChange(opt)} style={{ textAlign: "left", padding: "0.875rem 1.25rem", background: selected ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", border: selected ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: selected ? "var(--gold)" : "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.4", cursor: "pointer", transition: "all 0.18s ease", display: "flex", alignItems: "center", gap: "0.75rem" }}
            onMouseEnter={(e) => { if (!selected) { e.currentTarget.style.background = "rgba(255,255,255,0.07)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.25)"; } }}
            onMouseLeave={(e) => { if (!selected) { e.currentTarget.style.background = "rgba(255,255,255,0.03)"; e.currentTarget.style.borderColor = "rgba(255,255,255,0.1)"; } }}>
            <span style={{ width: "18px", height: "18px", minWidth: "18px", borderRadius: "50%", border: selected ? "2px solid var(--gold)" : "2px solid rgba(255,255,255,0.2)", background: selected ? "var(--gold)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s ease" }}>
              {selected && <span style={{ width: "7px", height: "7px", background: "var(--green-deep)", borderRadius: "50%" }} />}
            </span>
            {opt}
          </button>
        );
      })}
    </div>
  );
}

export function MultiSelect({ options, value = [], onChange, max }) {
  const toggle = (opt) => {
    if (value.includes(opt)) onChange(value.filter((v) => v !== opt));
    else if (value.length < max) onChange([...value, opt]);
  };
  return (
    <div>
      <p style={{ fontSize: "0.75rem", color: "var(--gold)", marginBottom: "0.75rem", fontFamily: "var(--font-body)", letterSpacing: "0.05em" }}>Select up to {max} · {value.length}/{max} chosen</p>
      <div style={{ display: "flex", flexDirection: "column", gap: "0.625rem" }}>
        {options.map((opt) => {
          const selected = value.includes(opt);
          const disabled = !selected && value.length >= max;
          return (
            <button key={opt} onClick={() => toggle(opt)} disabled={disabled} style={{ textAlign: "left", padding: "0.875rem 1.25rem", background: selected ? "rgba(196,160,80,0.15)" : "rgba(255,255,255,0.03)", border: selected ? "1px solid var(--gold)" : "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: selected ? "var(--gold)" : disabled ? "rgba(255,255,255,0.25)" : "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", cursor: disabled ? "not-allowed" : "pointer", transition: "all 0.18s ease", display: "flex", alignItems: "center", gap: "0.75rem", opacity: disabled ? 0.5 : 1 }}>
              <span style={{ width: "18px", height: "18px", minWidth: "18px", borderRadius: "4px", border: selected ? "2px solid var(--gold)" : "2px solid rgba(255,255,255,0.2)", background: selected ? "var(--gold)" : "transparent", display: "flex", alignItems: "center", justifyContent: "center", transition: "all 0.18s ease", fontSize: "11px", color: "var(--green-deep)", fontWeight: "bold" }}>
                {selected && "✓"}
              </span>
              {opt}
            </button>
          );
        })}
      </div>
    </div>
  );
}
