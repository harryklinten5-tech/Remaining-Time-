import test from "node:test";
import assert from "node:assert/strict";
import { buildTimeReport, buildRecommendations, buildDailyReport } from "./time-intelligence.js";

const events = [
  { startedAt: "2026-12-01T09:00:00.000Z", durationSeconds: 3600, appName: "Editor", category: "FOCUS" },
  { startedAt: "2026-12-01T10:00:00.000Z", durationSeconds: 5400, appName: "Chat", category: "COMMUNICATION" },
  { startedAt: "2026-12-01T11:30:00.000Z", durationSeconds: 1800, appName: "Unknown", category: "UNCLASSIFIED" }
];

test("builds totals and category shares from captured events", () => {
  const report = buildTimeReport(events);
  assert.equal(report.totals.trackedMinutes, 180);
  assert.equal(report.totals.focusMinutes, 60);
  assert.equal(report.totals.communicationMinutes, 90);
  assert.equal(report.totals.unclassifiedMinutes, 30);
  assert.equal(report.categories.reduce((sum, item) => sum + item.share, 0), 100);
});

test("does not call unclassified activity wasted", () => {
  const report = buildTimeReport(events);
  const recommendation = buildRecommendations(events, report).find((item) => item.id === "classify-activity");
  assert.match(recommendation.description, /not automatically treated as wasted/i);
});

test("creates daily report buckets", () => {
  const report = buildDailyReport(events);
  assert.equal(report.length, 1);
  assert.equal(report[0].date, "2026-12-01");
});

test("returns a tracking prompt when there is no activity", () => {
  const recommendations = buildRecommendations([]);
  assert.equal(recommendations[0].id, "start-tracking");
});
