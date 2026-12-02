import test from "node:test";
import assert from "node:assert/strict";
import { demoData } from "./demo-data.js";

test("demo seed contains one employee and the expected sample records", () => {
  assert.equal(demoData.employee.email, "demo@remainingtime.app");
  assert.equal(demoData.attendance.length, 13);
  assert.equal(demoData.timesheets.length, 12);
  assert.equal(demoData.projects.length, 3);
});

test("all seeded attendance and timesheet records belong to the demo employee", () => {
  assert.ok(demoData.attendance.every((item) => item.employeeId === demoData.employee.id));
  assert.ok(demoData.timesheets.every((item) => item.employeeId === demoData.employee.id));
});

test("timesheet project references resolve to seeded projects", () => {
  const projectIds = new Set(demoData.projects.map((project) => project.id));
  assert.ok(demoData.timesheets.every((item) => projectIds.has(item.projectId)));
});
