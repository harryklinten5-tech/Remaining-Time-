import { randomUUID } from "node:crypto";

// Replace this in-memory adapter with PostgreSQL before multi-instance production use.
// Events are scoped by userId and never store page contents, keystrokes, or message text.
const demoUserId = "keka-demo-emp-001";

const seed = [
  ["2026-12-01T09:05:00+05:30", "2026-12-01T10:35:00+05:30", "VS Code", "com.microsoft.VSCode", "FOCUS", true],
  ["2026-12-01T10:35:00+05:30", "2026-12-01T10:55:00+05:30", "Slack", "com.slack", "COMMUNICATION", true],
  ["2026-12-01T10:55:00+05:30", "2026-12-01T11:40:00+05:30", "Chrome", "com.google.Chrome", "RESEARCH", true],
  ["2026-12-01T11:40:00+05:30", "2026-12-01T12:05:00+05:30", "YouTube", "com.google.youtube", "ENTERTAINMENT", false],
  ["2026-12-01T13:00:00+05:30", "2026-12-01T14:25:00+05:30", "VS Code", "com.microsoft.VSCode", "FOCUS", true],
  ["2026-12-01T14:25:00+05:30", "2026-12-01T14:50:00+05:30", "Google Meet", "com.google.meet", "MEETING", true],
  ["2026-12-01T14:50:00+05:30", "2026-12-01T15:30:00+05:30", "Gmail", "com.google.gmail", "COMMUNICATION", true],
  ["2026-12-01T15:30:00+05:30", "2026-12-01T16:00:00+05:30", "Chrome", "com.google.Chrome", "UNCLASSIFIED", null],
  ["2026-12-01T16:00:00+05:30", "2026-12-01T17:15:00+05:30", "VS Code", "com.microsoft.VSCode", "FOCUS", true]
].map(([startedAt, endedAt, appName, appId, category, productive]) => ({
  id: randomUUID(),
  userId: demoUserId,
  source: "DEMO_SEED",
  sourceType: "DESKTOP_APP",
  appName,
  appId,
  category,
  productive,
  startedAt,
  endedAt,
  durationSeconds: Math.round((Date.parse(endedAt) - Date.parse(startedAt)) / 1000),
  title: null,
  metadata: {}
}));

const events = [...seed];

export function listActivityEvents(userId, { from, to } = {}) {
  return events.filter((event) =>
    event.userId === userId &&
    (!from || event.startedAt >= from) &&
    (!to || event.startedAt <= to)
  ).sort((a, b) => a.startedAt.localeCompare(b.startedAt));
}

export function addActivityEvent(userId, input) {
  const event = {
    id: randomUUID(),
    userId,
    source: "USER_CAPTURE",
    sourceType: input.sourceType,
    appName: input.appName,
    appId: input.appId || null,
    category: input.category || "UNCLASSIFIED",
    productive: typeof input.productive === "boolean" ? input.productive : null,
    startedAt: input.startedAt,
    endedAt: input.endedAt,
    durationSeconds: Math.round((Date.parse(input.endedAt) - Date.parse(input.startedAt)) / 1000),
    title: input.title || null,
    metadata: {}
  };
  events.push(event);
  return event;
}

export function updateActivityClassification(userId, eventId, { category, productive }) {
  const event = events.find((item) => item.id === eventId && item.userId === userId);
  if (!event) return null;
  if (category) event.category = category;
  if (typeof productive === "boolean") event.productive = productive;
  event.source = "USER_CLASSIFIED";
  return event;
}

export const activityDemoSeed = seed;
