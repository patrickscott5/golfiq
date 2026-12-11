"use client";
import { Icon } from "@/components/ui/Icon";

// Logging rounds and practice lives on Home (quick actions), so the bar keeps just five destinations.
const TABS = [
  { id: "home", icon: "home", label: "Home" },
  { id: "plan", icon: "plan", label: "Plan" },
  { id: "chat", icon: "coach", label: "Coach" },
  { id: "progress", icon: "progress", label: "Progress" },
  { id: "profile", icon: "profile", label: "Profile" },
];

export function BottomNav({ activeTab, onTabChange }) {
  // Logging screens belong to Home, so Home stays highlighted while you're on them.
  const current = ["round", "practice", "session", "tests"].includes(activeTab) ? "home" : activeTab === "stats" ? "progress" : activeTab === "review" ? "plan" : activeTab;
  return (
    <nav aria-label="Main" style={{
      position: "fixed", bottom: 0, left: 0, right: 0,
      background: "rgba(10,20,13,0.97)", backdropFilter: "blur(12px)",
      borderTop: "1px solid rgba(255,255,255,0.08)",
      display: "grid", gridTemplateColumns: `repeat(${TABS.length}, minmax(0, 1fr))`,
      zIndex: 100, paddingBottom: "env(safe-area-inset-bottom, 0)",
    }}>
      {TABS.map((tab) => {
        const active = current === tab.id;
        return (
          <button key={tab.id} type="button" onClick={() => onTabChange(tab.id)} aria-current={active ? "page" : undefined}
            style={{
              position: "relative", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center",
              gap: "0.3rem", minHeight: "60px", padding: "0.6rem 0.25rem 0.7rem", background: "transparent", border: "none", cursor: "pointer",
              color: active ? "var(--gold)" : "rgba(240,232,216,0.55)",
            }}>
            <Icon name={tab.icon} size={22} />
            <span style={{ fontFamily: "var(--font-body)", fontSize: "0.68rem", letterSpacing: "0.04em", fontWeight: active ? 600 : 400 }}>{tab.label}</span>
            {active && <span style={{ position: "absolute", top: 0, width: "24px", height: "2px", background: "var(--gold)", borderRadius: "1px" }} />}
          </button>
        );
      })}
    </nav>
  );
}
