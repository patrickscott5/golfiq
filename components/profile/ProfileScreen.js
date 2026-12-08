"use client";
import { useState } from "react";
import { updateUserAttributes } from "aws-amplify/auth";
import { GolferDetails } from "@/components/profile/GolferDetails";

export function ProfileScreen({ user, onSignOut, answers, onSaveDetails }) {
  const [editing, setEditing] = useState(false);
  const [nameValue, setNameValue] = useState(user?.name || "");
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState(null);

  async function handleSaveName() {
    if (!nameValue.trim()) return;
    setSaving(true);
    setSaveMsg(null);
    try {
      await updateUserAttributes({ userAttributes: { given_name: nameValue.trim() } });
      setSaveMsg("Saved!");
      setEditing(false);
    } catch (e) {
      setSaveMsg("Error saving. Please try again.");
    } finally {
      setSaving(false);
      setTimeout(() => setSaveMsg(null), 3000);
    }
  }

  const sectionStyle = {
    background: "rgba(255,255,255,0.03)",
    border: "1px solid rgba(255,255,255,0.08)",
    borderRadius: "12px",
    padding: "1.25rem 1.25rem",
    marginBottom: "1rem",
  };
  const labelStyle = { fontSize: "0.65rem", letterSpacing: "0.15em", textTransform: "uppercase", color: "var(--gold)", fontFamily: "var(--font-body)", marginBottom: "0.5rem", display: "block" };
  const valueStyle = { fontSize: "0.95rem", color: "var(--cream)", fontFamily: "var(--font-body)" };
  const rowStyle = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: "1rem" };

  return (
    <div style={{ animation: "fadeSlideIn 0.35s ease forwards" }}>
      {/* Avatar / name header */}
      <div style={{ textAlign: "center", paddingBottom: "1.75rem", borderBottom: "1px solid rgba(255,255,255,0.06)", marginBottom: "1.5rem" }}>
        <div style={{ width: "64px", height: "64px", borderRadius: "50%", background: "linear-gradient(135deg, var(--gold-dim), var(--gold))", display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 0.875rem", fontSize: "1.6rem", color: "var(--green-deep)", fontFamily: "var(--font-display)", fontWeight: "700" }}>
          {(user?.name || user?.email || "?")[0].toUpperCase()}
        </div>
        <div style={{ fontFamily: "var(--font-display)", fontSize: "1.35rem", color: "var(--cream)", marginBottom: "0.25rem" }}>{user?.name || "—"}</div>
        <div style={{ fontSize: "0.8rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)" }}>{user?.email}</div>
      </div>

      {/* Account info section */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Account Info</span>
        <div style={{ ...rowStyle, marginBottom: "0.875rem" }}>
          <div>
            <div style={{ fontSize: "0.7rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>Name</div>
            {editing ? (
              <input
                value={nameValue}
                onChange={(e) => setNameValue(e.target.value)}
                style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "6px", padding: "0.4rem 0.65rem", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem", outline: "none", width: "180px" }}
                autoFocus
              />
            ) : (
              <div style={valueStyle}>{user?.name || "—"}</div>
            )}
          </div>
          {editing ? (
            <div style={{ display: "flex", gap: "0.5rem" }}>
              <button onClick={handleSaveName} disabled={saving} style={{ fontSize: "0.75rem", padding: "0.4rem 0.875rem", background: "var(--gold)", border: "none", borderRadius: "6px", color: "var(--green-deep)", fontFamily: "var(--font-body)", fontWeight: "600", cursor: saving ? "not-allowed" : "pointer" }}>
                {saving ? "Saving…" : "Save"}
              </button>
              <button onClick={() => { setEditing(false); setNameValue(user?.name || ""); }} style={{ fontSize: "0.75rem", padding: "0.4rem 0.875rem", background: "rgba(255,255,255,0.06)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: "6px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>
                Cancel
              </button>
            </div>
          ) : (
            <button onClick={() => setEditing(true)} style={{ fontSize: "0.75rem", padding: "0.35rem 0.875rem", background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "6px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", cursor: "pointer" }}>
              Edit
            </button>
          )}
        </div>
        {saveMsg && <div style={{ fontSize: "0.78rem", color: saveMsg === "Saved!" ? "#7ecba1" : "#eb8f7a", fontFamily: "var(--font-body)", marginTop: "0.5rem" }}>{saveMsg}</div>}

        <div>
          <div style={{ fontSize: "0.7rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", marginBottom: "0.2rem" }}>Email</div>
          <div style={valueStyle}>{user?.email || "—"}</div>
        </div>
      </div>

      {/* Optional golfer details (moved out of the quiz) */}
      {onSaveDetails && <GolferDetails answers={answers} onSave={onSaveDetails} sectionStyle={sectionStyle} labelStyle={labelStyle} />}

      {/* Subscription section */}
      <div style={sectionStyle}>
        <span style={labelStyle}>Subscription</span>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "0.75rem" }}>
          <div style={{ fontSize: "0.8rem", background: "rgba(196,160,80,0.12)", border: "1px solid rgba(196,160,80,0.3)", borderRadius: "4px", padding: "0.2rem 0.65rem", color: "var(--gold)", fontFamily: "var(--font-body)", letterSpacing: "0.08em", textTransform: "uppercase" }}>Free Plan</div>
        </div>
        <p style={{ fontSize: "0.82rem", color: "var(--cream-dim)", fontFamily: "var(--font-body)", lineHeight: "1.6" }}>
          Upgrade options — including unlimited rounds, advanced analytics, and custom coaching — are coming soon.
        </p>
      </div>

      {/* Sign out */}
      <button onClick={onSignOut} style={{ width: "100%", padding: "0.875rem", background: "transparent", border: "1px solid rgba(240,232,216,0.12)", borderRadius: "10px", color: "rgba(240,232,216,0.45)", fontFamily: "var(--font-body)", fontSize: "0.85rem", cursor: "pointer", letterSpacing: "0.05em", marginTop: "0.5rem", transition: "border-color 0.18s, color 0.18s" }}
        onMouseEnter={(e) => { e.target.style.borderColor = "rgba(240,232,216,0.25)"; e.target.style.color = "rgba(240,232,216,0.7)"; }}
        onMouseLeave={(e) => { e.target.style.borderColor = "rgba(240,232,216,0.12)"; e.target.style.color = "rgba(240,232,216,0.45)"; }}>
        Sign Out
      </button>
    </div>
  );
}
