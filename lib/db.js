"use client";
// lib/db.js
// The one place GolfIQ reads and writes its database (the Amplify Gen 2 tables in amplify/data/resource.ts).
// Every request is made as the signed-in golfer, and each table is owner-only, so these functions
// only ever see the current golfer's own records.

import { generateClient } from "aws-amplify/data";

let client;
function db() {
  // Created on first use, after AuthContext has called Amplify.configure().
  if (!client) client = generateClient();
  return client;
}

// JSON fields (a.json()) travel as text: stringify on the way in, parse on the way out.
const toJSON = (v) => (v === undefined || v === null ? null : JSON.stringify(v));
function fromJSON(v) {
  if (typeof v !== "string") return v ?? null;
  try { return JSON.parse(v); } catch { return v; }
}

function check(errors, action) {
  if (errors && errors.length) throw new Error(`${action}: ${errors.map((e) => e.message).join("; ")}`);
}

// list() returns results a page at a time; keep asking until there are no more pages.
async function listAll(model, action) {
  const items = [];
  let nextToken = null;
  do {
    const res = await model.list({ limit: 1000, nextToken });
    check(res.errors, action);
    items.push(...(res.data || []));
    nextToken = res.nextToken || null;
  } while (nextToken);
  return items;
}

// Today's date in the golfer's own time zone, as YYYY-MM-DD.
export function localDate(d = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// ── Rounds ──────────────────────────────────────────────────────────────────
// The app works with rounds in this shape (the same one it used in localStorage):
//   { id, date, course: { name, rating, slope }, tees: { name, color }, layout, holes: [...], summary: {...} }

function roundToRecord(r) {
  return {
    playedOn: r.date,
    courseName: r.course?.name || "Unknown course",
    course: toJSON(r.course),
    tees: toJSON(r.tees),
    layout: r.layout || null,
    holes: toJSON(r.holes),
    summary: toJSON(r.summary),
    totalScore: r.summary?.total ?? null,
    vsPar: r.summary?.vsPar ?? null,
    holesPlayed: r.summary?.holesPlayed ?? null,
  };
}

function recordToRound(rec) {
  return {
    id: rec.id,
    date: rec.playedOn,
    course: fromJSON(rec.course) || { name: rec.courseName },
    tees: fromJSON(rec.tees) || {},
    layout: rec.layout || null,
    holes: fromJSON(rec.holes) || [],
    summary: fromJSON(rec.summary) || {},
    createdAt: rec.createdAt,
  };
}

export async function saveRound(round) {
  const { data, errors } = await db().models.Round.create(roundToRecord(round));
  check(errors, "Couldn't save the round");
  return recordToRound(data);
}

// Oldest first, so the newest round is last (the order the app has always used).
export async function listRounds() {
  const records = await listAll(db().models.Round, "Couldn't load rounds");
  return records
    .map(recordToRound)
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.createdAt || "").localeCompare(b.createdAt || ""));
}

// One-time move of rounds saved in this browser (before the backend existed) into the golfer's account.
// Each round is marked as moved once it uploads, so a failure part-way never creates duplicates.
// The browser copy is left in place as a backup.
export async function migrateLocalRounds() {
  let local = [];
  let moved = [];
  try {
    local = JSON.parse(localStorage.getItem("golfiq_rounds") || "[]");
    moved = JSON.parse(localStorage.getItem("golfiq_rounds_moved") || "[]");
  } catch {
    return 0;
  }
  let count = 0;
  for (const round of local) {
    const key = String(round.id);
    if (moved.includes(key)) continue;
    await saveRound(round);
    moved.push(key);
    localStorage.setItem("golfiq_rounds_moved", JSON.stringify(moved));
    count++;
  }
  return count;
}

// ── Plans ───────────────────────────────────────────────────────────────────
// A golfer has one active plan. Older plans are kept (isActive: false) so the coach
// can later look back at how the plan has changed.

export async function getActivePlan() {
  const records = await listAll(db().models.Plan, "Couldn't load your plan");
  const newest = records
    .filter((r) => r.isActive !== false)
    .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))[0];
  if (!newest) return null;
  return { id: newest.id, plan: fromJSON(newest.plan), answers: fromJSON(newest.answers) || {}, createdAt: newest.createdAt };
}

// Archive every active plan except `keepId`.
export async function retireActivePlans(keepId = null) {
  const records = await listAll(db().models.Plan, "Couldn't load your plans");
  for (const r of records) {
    if (r.isActive === false || r.id === keepId) continue;
    const { errors } = await db().models.Plan.update({ id: r.id, isActive: false });
    check(errors, "Couldn't archive your old plan");
  }
}

// Save a new plan as the active one. The new plan is created first and only then are older
// ones archived, so a failure part-way never leaves the golfer without an active plan.
// Update the golfer's answers on their active plan (e.g. Profile details) without making a new plan.
export async function updatePlanAnswers(id, answers) {
  const { errors } = await db().models.Plan.update({ id, answers: toJSON(answers) });
  check(errors, "Couldn't save your details");
}

export async function savePlan(plan, answers) {
  const { data, errors } = await db().models.Plan.create({ plan: toJSON(plan), answers: toJSON(answers), isActive: true });
  check(errors, "Couldn't save your plan");
  await retireActivePlans(data.id);
  return data.id;
}

// One-time move of a plan saved in this browser. Skipped if the account already has a plan.
export async function migrateLocalPlan() {
  let plan = null;
  let answers = {};
  try {
    if (localStorage.getItem("golfiq_plan_moved")) return false;
    plan = JSON.parse(localStorage.getItem("golfiq_plan") || "null");
    answers = JSON.parse(localStorage.getItem("golfiq_answers") || "{}");
  } catch {
    return false;
  }
  if (plan && !(await getActivePlan())) await savePlan(plan, answers);
  localStorage.setItem("golfiq_plan_moved", "1");
  return Boolean(plan);
}

// ── Practice sessions ───────────────────────────────────────────────────────
// The app works with sessions as { id, date, location, duration, focus, drills, feel, wins, struggles, notes }.

export async function savePracticeSession(details) {
  const { data, errors } = await db().models.PracticeSession.create({ sessionDate: localDate(), details: toJSON(details) });
  check(errors, "Couldn't save the practice session");
  return data.id;
}

// Oldest first.
export async function listPracticeSessions() {
  const records = await listAll(db().models.PracticeSession, "Couldn't load practice sessions");
  return records
    .map((rec) => ({ ...(fromJSON(rec.details) || {}), id: rec.id, date: rec.sessionDate, createdAt: rec.createdAt }))
    .sort((a, b) => (a.date || "").localeCompare(b.date || "") || (a.createdAt || "").localeCompare(b.createdAt || ""));
}

// ── Coach chat ──────────────────────────────────────────────────────────────

export async function addCoachMessage(role, content) {
  const { errors } = await db().models.CoachMessage.create({ role, content });
  check(errors, "Couldn't save the message");
}

// Oldest first, in the { role, content, ts } shape the chat screen uses.
export async function listCoachMessages() {
  const records = await listAll(db().models.CoachMessage, "Couldn't load your coach conversation");
  return records
    .sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""))
    .map((rec) => ({ role: rec.role, content: rec.content, ts: Date.parse(rec.createdAt) || 0 }));
}

// One-time move of the chat history saved in this browser. Failed-reply notices aren't moved.
// Messages upload one at a time, in order, so they keep their order in the account.
export async function migrateLocalChat() {
  let messages = [];
  let movedCount = 0;
  try {
    messages = JSON.parse(localStorage.getItem("golfiq_chat_history") || "[]");
    movedCount = Number(localStorage.getItem("golfiq_chat_moved_count") || 0);
  } catch {
    return 0;
  }
  let count = 0;
  for (let i = movedCount; i < messages.length; i++) {
    const m = messages[i];
    if (!m.error && (m.role === "user" || m.role === "assistant") && m.content) {
      await addCoachMessage(m.role, m.content);
      count++;
    }
    localStorage.setItem("golfiq_chat_moved_count", String(i + 1));
  }
  return count;
}

// ── Player profile (official handicap index) ───────────────────────────────

// The golfer's one profile record, or null.
export async function getProfile() {
  const records = await listAll(db().models.PlayerProfile, "Couldn't load your profile");
  return records.sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""))[0] || null;
}

// Save (or clear, with null) the official handicap index the golfer entered.
export async function saveOfficialIndex(index) {
  const value = index == null || index === "" ? null : Number(index);
  const fields = { officialIndex: value, officialIndexDate: value == null ? null : localDate() };
  const existing = await getProfile();
  const { data, errors } = existing
    ? await db().models.PlayerProfile.update({ id: existing.id, ...fields })
    : await db().models.PlayerProfile.create(fields);
  check(errors, "Couldn't save your handicap index");
  return data;
}

// ── Goals ──────────────────────────────────────────────────────────────────

const goalFromRecord = (rec) => ({ ...rec, details: fromJSON(rec.details) || {} });

// Oldest first.
export async function listGoals() {
  const records = await listAll(db().models.Goal, "Couldn't load your goals");
  return records.map(goalFromRecord).sort((a, b) => (a.createdAt || "").localeCompare(b.createdAt || ""));
}

export async function saveGoal({ title, kind, details = {}, targetDate = null, source = "golfer" }) {
  const { data, errors } = await db().models.Goal.create({ title, kind, details: toJSON(details), targetDate, status: "active", source });
  check(errors, "Couldn't save your goal");
  return goalFromRecord(data);
}

export async function updateGoal(id, changes) {
  const fields = { id, ...changes };
  if (changes.details !== undefined) fields.details = toJSON(changes.details);
  const { data, errors } = await db().models.Goal.update(fields);
  check(errors, "Couldn't update your goal");
  return goalFromRecord(data);
}

export async function deleteGoal(id) {
  const { errors } = await db().models.Goal.delete({ id });
  check(errors, "Couldn't delete your goal");
}

// ── Practice test results ──────────────────────────────────────────────────

// Oldest first.
export async function listTestResults() {
  const records = await listAll(db().models.TestResult, "Couldn't load your test results");
  return records.sort((a, b) => (a.takenOn || "").localeCompare(b.takenOn || "") || (a.createdAt || "").localeCompare(b.createdAt || ""));
}

export async function saveTestResult({ testId, score, max = null }) {
  const { data, errors } = await db().models.TestResult.create({ testId, score, max, takenOn: localDate() });
  check(errors, "Couldn't save your test result");
  return data;
}

// ── Round in progress (saved as the golfer plays) ──────────────────────────

export async function getRoundInProgress() {
  const profile = await getProfile();
  return fromJSON(profile?.roundInProgress) || null;
}

// Save the round in progress, or clear it with null.
export async function saveRoundInProgress(draft) {
  const existing = await getProfile();
  const fields = { roundInProgress: draft ? toJSON(draft) : null };
  const { errors } = existing
    ? await db().models.PlayerProfile.update({ id: existing.id, ...fields })
    : await db().models.PlayerProfile.create(fields);
  check(errors, "Couldn't save your round in progress");
}

// ── Monthly plan review ────────────────────────────────────────────────────

export async function getPlanReview() {
  const profile = await getProfile();
  return fromJSON(profile?.planReview) || null;
}

export async function savePlanReview(review) {
  const existing = await getProfile();
  const fields = { planReview: toJSON(review) };
  const { errors } = existing
    ? await db().models.PlayerProfile.update({ id: existing.id, ...fields })
    : await db().models.PlayerProfile.create(fields);
  check(errors, "Couldn't save your plan review");
}

// Make an earlier plan the active one again (undoing a plan update). Reactivate first, then archive
// the rest, so there's never a moment without an active plan.
export async function restorePlan(id) {
  const { data, errors } = await db().models.Plan.update({ id, isActive: true });
  check(errors, "Couldn't restore your previous plan");
  await retireActivePlans(id);
  return { id, plan: fromJSON(data.plan), answers: fromJSON(data.answers) || {}, createdAt: data.createdAt };
}
