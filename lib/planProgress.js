// lib/planProgress.js
// Where the golfer is in this week's plan. Sessions slide forward instead of piling up:
// the next one is whichever comes after however many practices were logged since Monday.
import { localDate } from "@/lib/db";

// Monday of the given date's week, as YYYY-MM-DD.
export function weekStart(d = new Date()) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7));
  return localDate(x);
}

// Review, pre-round warm-up and "something feels off" sessions are detours: they don't move the plan
// forward. Manual logs (no sessionType) and plan sessions do.
export const countsTowardPlan = (s) => !s.sessionType || s.sessionType === "plan";

// → { session, index, total, loggedThisWeek, weekComplete } (session is null if the plan has none)
export function nextPlanSession(plan, practiceSessions = [], today = new Date()) {
  const sessions = plan?.schedule?.sessions || [];
  const loggedThisWeek = practiceSessions.filter((s) => countsTowardPlan(s) && (s.date || "") >= weekStart(today)).length;
  const total = sessions.length;
  const index = total ? loggedThisWeek % total : 0;
  return { session: sessions[index] || null, index, total, loggedThisWeek, weekComplete: total > 0 && loggedThisWeek >= total };
}
