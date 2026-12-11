"use client";
// lib/claude.js
// Asks Claude through GolfIQ's own server function (amplify/functions/claude), which holds the API key.
// The browser only sends the golfer's sign-in token; it never sees the key.

import outputs from "@/amplify_outputs.json";
import { fetchAuthSession } from "aws-amplify/auth";

// messages: [{ role: "user" | "assistant", content: "..." }]. Returns Claude's reply as text.
export async function askClaude({ system, messages, maxTokens = 1024 }) {
  const url = outputs?.custom?.claudeUrl;
  if (!url) throw new Error("The AI service isn't set up yet. Make sure the Amplify sandbox has finished deploying, then refresh.");

  const session = await fetchAuthSession();
  const idToken = session.tokens?.idToken?.toString();
  if (!idToken) throw new Error("Please sign in again.");

  let res;
  try {
    res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${idToken}` },
      body: JSON.stringify({ system, messages, max_tokens: maxTokens }),
    });
  } catch {
    throw new Error("Couldn't reach GolfIQ's AI service. Check your connection and try again.");
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `The AI request failed (${res.status}).`);
  const text = (data.content || []).map((b) => b.text || "").join("").trim();
  // A reply that hit its length cap before saying anything is useless; say so instead of returning "".
  if (!text && data.stop_reason === "max_tokens") throw new Error("the AI reply ran out of room before answering");
  return text;
}
