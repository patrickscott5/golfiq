"use client";

export function BottomNav({ activeTab, onTabChange }) {
  const tabs = [
    { id: "plan", icon: "📋", label: "My Plan" },
    { id: "practice", icon: "🏋️", label: "Practice" },
    { id: "round", icon: "⛳", label: "Round" },
    { id: "chat", icon: "💬", label: "Coach" },
    { id: "progress", icon: "📊", label: "Progress" },
    { id: "profile", icon: "👤", label: "Profile" },
  ];

  return (
    <div style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: "rgba(10,20,13,0.97)", backdropFilter: "blur(12px)",
      borderTop: "1px solid rgba(255,255,255,0.08)",
      display: "flex", alignItems: "stretch",
      zIndex: 100, paddingBottom: "env(safe-area-inset-bottom, 0)",
    }}>
      {tabs.map((tab) => {
        const active = activeTab === tab.id;
        return (
          <button key={tab.id} onClick={() => onTabChange(tab.id)}
            style={{
              flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              padding: "0.75rem 0.25rem 0.875rem", background: "transparent", border: "none", cursor: "pointer",
              gap: "0.3rem", transition: "all 0.18s ease",
            }}>
            <span style={{ fontSize: "1.2rem", lineHeight: 1 }}>{tab.icon}</span>
            <span style={{
              fontFamily: "var(--font-body)", fontSize: "0.65rem", letterSpacing: "0.06em",
              textTransform: "uppercase", fontWeight: active ? "600" : "400",
              color: active ? "var(--gold)" : "rgba(240,232,216,0.35)",
              transition: "color 0.18s ease",
            }}>
              {tab.label}
            </span>
            {active && (
              <div style={{ position: "absolute", bottom: 0, width: "24px", height: "2px", background: "var(--gold)", borderRadius: "1px" }} />
            )}
          </button>
        );
      })}
    </div>
  );
}
