// lib/roundDraft.js
// Keeps a hole-by-hole round safe while it's being played. Every change is written to this device
// at once, and to the golfer's account a moment later (so it also survives switching phones).
// Leaving the scorecard, closing the app or tapping another tab never loses holes.

import { getRoundInProgress, saveRoundInProgress } from "@/lib/db";

const KEY = "golfiq_round_draft";
const ACCOUNT_DELAY_MS = 1500; // batch quick taps into one account save
let timer = null;

function readLocal() {
  try { return JSON.parse(localStorage.getItem(KEY) || "null"); } catch { return null; }
}
function writeLocal(draft) {
  try { draft ? localStorage.setItem(KEY, JSON.stringify(draft)) : localStorage.removeItem(KEY); } catch { /* storage blocked */ }
}

// draft: { courseData, holeState, cur, startedAt, updatedAt }
export function saveDraft(draft) {
  const stamped = { ...draft, startedAt: draft.startedAt || new Date().toISOString(), updatedAt: new Date().toISOString() };
  writeLocal(stamped);
  clearTimeout(timer);
  timer = setTimeout(() => { saveRoundInProgress(stamped).catch(() => {}); }, ACCOUNT_DELAY_MS);
  return stamped;
}

// The newest copy: this device's or the account's.
export async function loadDraft() {
  const local = readLocal();
  const remote = await getRoundInProgress().catch(() => null);
  if (!local) return remote;
  if (!remote) return local;
  return (remote.updatedAt || "") > (local.updatedAt || "") ? remote : local;
}

export async function clearDraft() {
  clearTimeout(timer);
  writeLocal(null);
  await saveRoundInProgress(null).catch(() => {});
}

// Holes played, score and score vs par so far, for the "Round in progress" card.
export function draftSummary(draft) {
  const holes = draft?.holes || draft?.courseData?._finalHoles || [];
  const state = draft?.holeState || [];
  const played = state.map((s, i) => ({ s, h: holes[i] })).filter(({ s, h }) => s?.score != null && h);
  const total = played.reduce((a, { s }) => a + s.score, 0);
  const par = played.reduce((a, { h }) => a + (h.par || 0), 0);
  const ageHours = draft?.updatedAt ? (Date.now() - new Date(draft.updatedAt).getTime()) / 3600000 : 0;
  return {
    course: draft?.courseData?._displayName || draft?.courseData?.name || "your course",
    played: played.length, of: holes.length, total, vsPar: total - par,
    stale: ageHours > 24, startedAt: draft?.startedAt,
  };
}
