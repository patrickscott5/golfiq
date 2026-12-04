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
