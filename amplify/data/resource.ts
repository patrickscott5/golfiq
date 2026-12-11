import { type ClientSchema, a, defineData } from '@aws-amplify/backend';

/**
 * GolfIQ's database. Each model becomes a DynamoDB table.
 *
 * Security: every model uses allow.owner(). Amplify stamps each record with the
 * signed-in golfer's ID, and AWS only returns or changes records whose owner matches
 * the caller. One golfer can never read another's rounds, even if the app code had a bug.
 *
 * Flexible, nested data (the plan, a round's holes) is stored as JSON. The fields
 * the app filters or sorts on (dates, scores) are pulled out as their own columns.
 * @see https://docs.amplify.aws/gen2/build-a-backend/data
 */
const schema = a.schema({
  // One per golfer: quiz answers and onboarding progress (was localStorage golfiq_answers / golfiq_stage).
  PlayerProfile: a
    .model({
      quizAnswers: a.json(),
      onboardingStage: a.string(),
      // Official handicap index the golfer entered (e.g. from GHIN), and when.
      officialIndex: a.float(),
      officialIndexDate: a.date(),
      // A hole-by-hole round being played right now, saved as the golfer goes so nothing is lost.
      roundInProgress: a.json(),
      // Monthly plan review bookkeeping: { planId, month, decided: "updated" | "kept", at, snoozeUntil }.
      planReview: a.json(),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // A goal the golfer set (or the quiz goal). Most kinds are tracked automatically from rounds:
  // kind "score" | "stat" | "handicap" | "event" | "skill" (skill progress is marked by the golfer).
  // details holds the target, e.g. { score: 80, holes: 18 } or { stat: "putts", target: 32 }.
  Goal: a
    .model({
      title: a.string().required(),
      kind: a.string().required(),
      details: a.json(),
      targetDate: a.date(),
      status: a.string().default('active'), // active | done | archived
      source: a.string(), // quiz | golfer | coach
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // One benchmark practice test result (lib/practiceTests.js defines the tests).
  TestResult: a
    .model({
      testId: a.string().required(),
      score: a.integer().required(),
      max: a.integer(), // null for open-ended tests such as a longest streak
      takenOn: a.date().required(),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // The AI-generated plan (was golfiq_plan). Old plans are kept with isActive = false,
  // so the coach can see how the plan has changed over time.
  Plan: a
    .model({
      plan: a.json().required(),
      answers: a.json(),
      isActive: a.boolean().default(true),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // A logged round (was golfiq_rounds).
  Round: a
    .model({
      playedOn: a.date().required(),
      courseName: a.string().required(),
      course: a.json(),        // { id, name, rating, slope }
      tees: a.json(),          // { name, color }
      layout: a.string(),      // "Front 9", "Blue / White", or empty for a full 18
      holes: a.json(),         // per-hole score, putts, fairway, GIR, FIR
      summary: a.json(),       // totals and the eagles/birdies/pars breakdown
      totalScore: a.integer(),
      vsPar: a.integer(),
      holesPlayed: a.integer(),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // A practice check-in (was golfiq_practice_sessions).
  PracticeSession: a
    .model({
      sessionDate: a.date().required(),
      details: a.json().required(),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),

  // Coach chat history (was golfiq_chat_history).
  CoachMessage: a
    .model({
      role: a.enum(['user', 'assistant']),
      content: a.string().required(),
      // Read-only owner: a golfer can't reassign their records to someone else.
      owner: a.string().authorization((allow) => [allow.owner().to(['read', 'delete'])]),
    })
    .authorization((allow) => [allow.owner()]),
});

export type Schema = ClientSchema<typeof schema>;

export const data = defineData({
  schema,
  authorizationModes: {
    // Every request must come from a signed-in golfer (Cognito user pool).
    defaultAuthorizationMode: 'userPool',
  },
});
