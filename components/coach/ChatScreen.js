"use client";
import { useState, useEffect, useRef } from "react";
import { askClaude } from "@/lib/claude";
import { handicapIndex } from "@/lib/handicap";
import { getProfile, addCoachMessage, listCoachMessages, listPracticeSessions, listRounds, migrateLocalChat } from "@/lib/db";

export function ChatScreen({ plan }) {
  const [messages, setMessages] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);
  const [recentRounds, setRecentRounds] = useState([]);
  const [handicap, setHandicap] = useState(null);
  const [officialIndex, setOfficialIndex] = useState(null);
  const [recentSessions, setRecentSessions] = useState([]);

  // Load the conversation, and the golfer's last 10 rounds and practice sessions for the coach's context.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await migrateLocalChat();
        const history = await listCoachMessages();
        if (!cancelled) setMessages(history);
      } catch {}
      if (!cancelled) setHistoryLoaded(true);
    })();
    Promise.all([listRounds(), getProfile().catch(() => null)]).then(([list, profile]) => {
      if (cancelled) return;
      setRecentRounds(list.slice(-10));
      setOfficialIndex(profile?.officialIndex ?? null);
      setHandicap(handicapIndex(list, profile?.officialIndex ?? null).index);
    }).catch(() => {});
    listPracticeSessions().then((list) => { if (!cancelled) setRecentSessions(list.slice(-10)); }).catch(() => {});
    return () => { cancelled = true; };
  }, []);

  // Scroll to bottom whenever messages change
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);


  function buildSystemPrompt() {
    // Gather recent practice sessions & rounds for context
    let sessions = [];
    let rounds = [];
    sessions = recentSessions;
    rounds = recentRounds;

    const planSummary = plan ? `
PLAYER SNAPSHOT: ${plan.snapshot?.headline || ""}
${plan.snapshot?.summary || ""}

TOP 3 PRIORITIES:
${(plan.priorities || []).map((p, i) => `${i+1}. ${p.area}: ${p.why}`).join("\n")}

PRACTICE SCHEDULE OVERVIEW: ${plan.schedule?.overview || ""}

MENTAL GAME THEME: ${plan.mental_game?.theme || ""} — ${plan.mental_game?.why || ""}

ROUND GOALS: ${(plan.round_goals?.process_goals || []).join(", ")}
One Thing This Month: ${plan.round_goals?.one_thing || ""}

ROADMAP: ${plan.roadmap?.philosophy || ""}
` : "No plan generated yet — user has not completed the assessment.";

    const sessionContext = sessions.length > 0
      ? `\nRECENT PRACTICE SESSIONS (last ${sessions.length}):\n` + sessions.map(s =>
          `- ${s.date}: ${s.location}, ${s.duration}, ${s.sessionType && s.sessionType !== "plan" ? `${{ review: "review", warmup: "pre-round warm-up", issue: "something-feels-off" }[s.sessionType] || s.sessionType} session, ` : ""}${s.issue ? `golfer said: "${s.issue}", ` : ""}focused on ${(s.focus || []).join(", ")}. Feel: ${s.feel}. Wins: ${s.wins || "none noted"}. Struggles: ${s.struggles || "none noted"}.`
        ).join("\n")
      : "\nNo practice sessions logged yet.";

    const handicapLine = [
      officialIndex != null ? `\nOFFICIAL HANDICAP INDEX (entered by the golfer): ${officialIndex}` : "",
      handicap != null ? `\nGOLFIQ ESTIMATED INDEX: ${handicap.toFixed(1)} (from their logged rounds; an estimate, not official)` : "",
    ].join("");

    const roundContext = rounds.length > 0
      ? `\nRECENT ROUNDS (last ${rounds.length}):\n` + rounds.map(r =>
          `- ${r.date}: ${r.course?.name || "unnamed course"} (${r.tees?.name || ""} tees${r.layout ? `, ${r.layout}` : ""}), shot ${r.summary?.total ?? "?"}${r.summary?.vsPar !== undefined ? ` (${r.summary.vsPar >= 0 ? "+" : ""}${r.summary.vsPar})` : ""}${r.summary?.putts ? `, ${r.summary.putts} putts` : ""}${r.summary?.gir ? `, GIR: ${r.summary.gir}` : ""}${r.summary?.fir ? `, FIR: ${r.summary.fir}` : ""}.`
        ).join("\n")
      : "\nNo rounds logged yet.";

    return `You are an elite personal golf coach inside the GolfIQ app. You have the personality of a PGA Tour-level instructor: direct, encouraging, technically precise, and deeply practical. You believe in evidence-based improvement — real drills, real feedback, real results.

Your coaching philosophy:
- Short game improvements yield the fastest scoring gains. Prioritize around-the-green consistency.
- Swing mechanics changes take time. Never advise a wholesale rebuild right before competition.
- Mental game is 50% of scoring for mid-to-high handicappers. Help them manage expectations and emotions.
- Routine and repetition beat talent. Consistency > perfection.
- Always ask yourself: "What's the ONE thing that will help this player score lower this week?"

You have full access to this player's profile, plan, and logged sessions. Use this context to give hyper-personalized advice — reference their specific drills, struggles, and goals. Keep responses conversational, specific, and actionable. If they ask a question you can answer with their data, do it. If they're being too hard on themselves, challenge that. If they're slacking, hold them accountable with warmth.

Formatting: Keep responses to 2-4 short paragraphs. Use plain text — no markdown headers or bullet points unless listing drills/steps. Be warm but not sycophantic.

---
THIS PLAYER'S PLAN:
${planSummary}
${sessionContext}
${roundContext}${handicapLine}
---

Remember: you are their coach, not a generic chatbot. Everything you say should feel like it was written specifically for this player's game.`;
  }

  async function sendMessage() {
    const text = input.trim();
    if (!text || loading) return;
    setInput("");

    const userMsg = { role: "user", content: text, ts: Date.now() };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setLoading(true);
    addCoachMessage("user", text).catch(() => {});

    try {
      // Send the most recent 40 messages (the server caps a request at 60), leaving out error notices.
      // The conversation sent to Claude must start with something the golfer said.
      const apiMessages = updated.filter(m => !m.error).slice(-40).map(m => ({ role: m.role, content: m.content }));
      while (apiMessages.length && apiMessages[0].role !== "user") apiMessages.shift();
      const reply = await askClaude({ system: buildSystemPrompt(), messages: apiMessages, maxTokens: 1024 });
      setMessages(prev => [...prev, { role: "assistant", content: reply, ts: Date.now() }]);
      addCoachMessage("assistant", reply).catch(() => {});
    } catch (e) {
      setMessages(prev => [...prev, { role: "assistant", content: `Sorry, something went wrong: ${e.message}`, ts: Date.now(), error: true }]);
    } finally {
      setLoading(false);
    }
  }

  function handleKey(e) {
    if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); sendMessage(); }
  }

  const bubbleBase = {
    maxWidth: "82%", padding: "0.75rem 1rem", borderRadius: "12px",
    fontFamily: "var(--font-body)", fontSize: "0.9rem", lineHeight: "1.6",
    wordBreak: "break-word", whiteSpace: "pre-wrap",
  };

  return (
    <div style={{ display: "flex", flexDirection: "column", height: "calc(100vh - 14rem)", minHeight: "400px" }}>
      {/* Header */}
      <div style={{ marginBottom: "1.25rem", paddingBottom: "1rem", borderBottom: "1px solid rgba(255,255,255,0.08)" }}>
        <h2 style={{ fontFamily: "var(--font-display)", fontSize: "1.4rem", fontWeight: "400", color: "var(--cream)", marginBottom: "0.25rem" }}>
          AI <em style={{ color: "var(--gold)", fontStyle: "italic" }}>Coach</em>
        </h2>
        <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem" }}>
          Ask anything about your game — drills, strategy, mental game, your plan.
        </p>
      </div>

      {/* Message area */}
      <div style={{ flex: 1, overflowY: "auto", display: "flex", flexDirection: "column", gap: "0.875rem", paddingRight: "0.25rem", marginBottom: "1rem" }}>
        {historyLoaded && messages.length === 0 && (
          <div style={{ textAlign: "center", padding: "2rem 0", animation: "fadeSlideIn 0.4s ease forwards" }}>
            <div style={{ fontSize: "2.5rem", marginBottom: "0.75rem" }}>🏌️</div>
            <p style={{ color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.875rem", lineHeight: "1.6", maxWidth: "320px", margin: "0 auto 1.5rem" }}>
              Your coach is ready. Ask about your drills, your last round, your mental game — anything.
            </p>
            <div style={{ display: "flex", flexDirection: "column", gap: "0.5rem", maxWidth: "340px", margin: "0 auto" }}>
              {["What should I work on this week?", "Why am I still slicing my driver?", "How do I stop 3-putting?"].map(prompt => (
                <button key={prompt} onClick={() => { setInput(prompt); }}
                  style={{ padding: "0.6rem 1rem", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "8px", color: "var(--cream-dim)", fontFamily: "var(--font-body)", fontSize: "0.8rem", cursor: "pointer", textAlign: "left", transition: "all 0.18s ease" }}>
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg, i) => (
          <div key={i} style={{ display: "flex", justifyContent: msg.role === "user" ? "flex-end" : "flex-start" }}>
            {msg.role === "assistant" && (
              <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "rgba(196,160,80,0.15)", border: "1px solid rgba(196,160,80,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", marginRight: "0.5rem", flexShrink: 0, marginTop: "0.1rem" }}>
                🏌️
              </div>
            )}
            <div style={{
              ...bubbleBase,
              background: msg.role === "user" ? "rgba(196,160,80,0.12)" : "rgba(255,255,255,0.04)",
              border: msg.role === "user" ? "1px solid rgba(196,160,80,0.25)" : "1px solid rgba(255,255,255,0.08)",
              color: msg.error ? "#eb8f7a" : "var(--cream)",
              borderBottomRightRadius: msg.role === "user" ? "4px" : "12px",
              borderBottomLeftRadius: msg.role === "assistant" ? "4px" : "12px",
            }}>
              {msg.content}
            </div>
          </div>
        ))}

        {loading && (
          <div style={{ display: "flex", alignItems: "center", gap: "0.5rem" }}>
            <div style={{ width: "28px", height: "28px", borderRadius: "50%", background: "rgba(196,160,80,0.15)", border: "1px solid rgba(196,160,80,0.3)", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.85rem", flexShrink: 0 }}>🏌️</div>
            <div style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)", borderRadius: "12px", borderBottomLeftRadius: "4px", padding: "0.75rem 1rem", display: "flex", gap: "4px", alignItems: "center" }}>
              {[0,1,2].map(i => (
                <div key={i} style={{ width: "6px", height: "6px", borderRadius: "50%", background: "var(--gold)", opacity: 0.6, animation: `pulse 1.2s ease-in-out ${i * 0.2}s infinite` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div style={{ display: "flex", gap: "0.5rem", alignItems: "flex-end" }}>
        <textarea
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={handleKey}
          placeholder="Ask your coach anything…"
          rows={1}
          style={{
            flex: 1, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: "10px", color: "var(--cream)", fontFamily: "var(--font-body)", fontSize: "0.9rem",
            padding: "0.75rem 1rem", outline: "none", resize: "none", lineHeight: "1.5",
            maxHeight: "120px", overflowY: "auto",
          }}
        />
        <button onClick={sendMessage} disabled={!input.trim() || loading}
          style={{
            width: "42px", height: "42px", borderRadius: "10px", border: "none",
            background: input.trim() && !loading ? "linear-gradient(135deg, var(--gold-dim), var(--gold))" : "rgba(255,255,255,0.05)",
            color: input.trim() && !loading ? "var(--green-deep)" : "rgba(255,255,255,0.2)",
            cursor: input.trim() && !loading ? "pointer" : "not-allowed",
            fontSize: "1.1rem", display: "flex", alignItems: "center", justifyContent: "center",
            flexShrink: 0, transition: "all 0.18s ease",
          }}>
          ↑
        </button>
      </div>

      <style>{`
        @keyframes pulse { 0%, 100% { transform: scale(0.8); opacity: 0.4; } 50% { transform: scale(1.2); opacity: 1; } }
      `}</style>
    </div>
  );
}
