import express from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createAuthMiddleware } from "./src/auth.js";
import { demoData } from "./src/demo-data.js";
import { listActivityEvents, addActivityEvent, updateActivityClassification } from "./src/activity-store.js";
import { buildTimeReport, buildRecommendations, buildDailyReport } from "./src/time-intelligence.js";
import { integrationCatalog } from "./src/integration-registry.js";

const app = express();
const isProduction = process.env.NODE_ENV === "production";
const demoMode = process.env.DEMO_MODE !== "false";
const jwtSecret = process.env.JWT_SECRET;

app.disable("x-powered-by");
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN === "*"
    ? "*"
    : process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(",").map((value) => value.trim())
      : true,
  methods: ["GET", "POST", "PATCH", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization"]
}));
app.use(express.json({ limit: "100kb" }));

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many login attempts. Try again later." }
});

const authenticate = createAuthMiddleware({ jwtSecret: jwtSecret || "local-only-demo-secret-change-me" });
const demoPasswordHashPromise = bcrypt.hash(process.env.DEMO_PASSWORD || "Demo@12345", 10);

app.get("/api/health", (_req, res) => {
  res.json({
    success: true,
    service: "remaining-time-keka-demo-api",
    mode: demoMode ? "DEMO" : "INTEGRATION",
    timestamp: new Date().toISOString()
  });
});

app.post("/api/auth/login", loginLimiter, async (req, res) => {
  if (!demoMode) {
    return res.status(403).json({ success: false, message: "Demo login is disabled." });
  }
  if (isProduction && !jwtSecret) {
    return res.status(503).json({ success: false, message: "Server authentication is not configured." });
  }

  const email = String(req.body?.email || "").trim().toLowerCase();
  const password = String(req.body?.password || "");
  const demoEmail = (process.env.DEMO_EMAIL || "demo@remainingtime.app").toLowerCase();
  const demoPassword = process.env.DEMO_PASSWORD || "Demo@12345";

  const validEmail = email === demoEmail;
  const validPassword = await bcrypt.compare(password, await demoPasswordHashPromise);

  if (!validEmail || !validPassword) {
    return res.status(401).json({ success: false, message: "Invalid email or password." });
  }

  const token = jwt.sign({
    sub: demoData.employee.id,
    email: demoData.employee.email,
    name: demoData.employee.fullName,
    role: "DEMO_EMPLOYEE",
    tenantId: "remaining-time-demo"
  }, jwtSecret || "local-only-demo-secret-change-me", { expiresIn: process.env.JWT_EXPIRES_IN || "8h" });

  return res.json({
    success: true,
    token,
    tokenType: "Bearer",
    expiresIn: process.env.JWT_EXPIRES_IN || "8h",
    user: demoData.employee,
    mode: "DEMO"
  });
});

app.get("/api/auth/me", authenticate, (req, res) => {
  res.json({ success: true, user: { ...demoData.employee, id: req.user.sub } });
});

app.get("/api/keka/status", authenticate, (_req, res) => {
  res.json({
    success: true,
    connected: true,
    provider: "KEKA_DEMO",
    mode: "DEMO",
    account: demoData.employee.email,
    lastSyncedAt: "2026-12-02T12:30:00.000Z"
  });
});

app.get("/api/keka/employee", authenticate, (_req, res) => {
  res.json({ success: true, data: demoData.employee });
});

app.get("/api/keka/attendance", authenticate, (req, res) => {
  const { from, to } = req.query;
  const data = demoData.attendance.filter((item) =>
    (!from || item.date >= String(from)) && (!to || item.date <= String(to))
  );
  res.json({ success: true, count: data.length, data });
});

app.get("/api/keka/timesheets", authenticate, (req, res) => {
  const { from, to, status } = req.query;
  const data = demoData.timesheets.filter((item) =>
    (!from || item.date >= String(from)) &&
    (!to || item.date <= String(to)) &&
    (!status || item.approvalStatus === String(status).toUpperCase())
  );
  res.json({ success: true, count: data.length, data });
});

app.get("/api/keka/projects", authenticate, (_req, res) => {
  res.json({ success: true, count: demoData.projects.length, data: demoData.projects });
});

app.get("/api/keka/summary", authenticate, (_req, res) => {
  const completedAttendance = demoData.attendance.filter((item) => item.workedMinutes !== null);
  const totalWorkedMinutes = completedAttendance.reduce((sum, item) => sum + item.workedMinutes, 0);
  const pendingTimesheets = demoData.timesheets.filter((item) => item.approvalStatus === "PENDING").length;

  res.json({
    success: true,
    data: {
      employee: demoData.employee,
      attendanceDays: completedAttendance.length,
      totalWorkedMinutes,
      totalWorkedHours: Number((totalWorkedMinutes / 60).toFixed(2)),
      timesheetEntries: demoData.timesheets.length,
      pendingTimesheets,
      approvedTimesheets: demoData.timesheets.length - pendingTimesheets,
      projects: demoData.projects.length
    }
  });
});

app.post("/api/keka/sync", authenticate, (_req, res) => {
  const syncedAt = new Date().toISOString();
  res.json({
    success: true,
    mode: "DEMO",
    message: "Demo Keka data synchronized successfully.",
    syncedAt,
    counts: {
      employees: 1,
      attendance: demoData.attendance.length,
      timesheets: demoData.timesheets.length,
      projects: demoData.projects.length
    },
    data: demoData
  });
});

// Activity capture and time-intelligence APIs. This demo repository is in-memory;
// replace it with persistent tenant-scoped storage before production.
const validDate = (value) => !value || (!Number.isNaN(Date.parse(value)) && String(value).length <= 40);
const getActivityFilters = (req) => ({
  from: validDate(req.query.from) ? req.query.from : undefined,
  to: validDate(req.query.to) ? req.query.to : undefined
});

app.get("/api/integrations", authenticate, (_req, res) => {
  res.json({ success: true, data: integrationCatalog });
});

app.get("/api/activity/events", authenticate, (req, res) => {
  if (!validDate(req.query.from) || !validDate(req.query.to)) {
    return res.status(400).json({ success: false, message: "Invalid date filter." });
  }
  const data = listActivityEvents(req.user.sub, getActivityFilters(req));
  return res.json({ success: true, count: data.length, data });
});

app.post("/api/activity/events", authenticate, (req, res) => {
  const body = req.body || {};
  const allowedSources = ["DESKTOP_APP", "BROWSER", "CALENDAR", "MANUAL"];
  const started = Date.parse(body.startedAt);
  const ended = Date.parse(body.endedAt);
  if (!allowedSources.includes(body.sourceType) ||
      typeof body.appName !== "string" || !body.appName.trim() || body.appName.length > 100 ||
      !Number.isFinite(started) || !Number.isFinite(ended) ||
      ended <= started || ended - started > 24 * 60 * 60 * 1000) {
    return res.status(400).json({
      success: false,
      message: "Provide a valid sourceType, appName, startedAt and endedAt (maximum 24 hours)."
    });
  }
  const event = addActivityEvent(req.user.sub, {
    sourceType: body.sourceType,
    appName: body.appName.trim(),
    appId: typeof body.appId === "string" ? body.appId.slice(0, 150) : null,
    category: typeof body.category === "string" ? body.category.toUpperCase() : "UNCLASSIFIED",
    productive: typeof body.productive === "boolean" ? body.productive : null,
    startedAt: new Date(started).toISOString(),
    endedAt: new Date(ended).toISOString()
  });
  return res.status(201).json({ success: true, data: event });
});

app.patch("/api/activity/events/:eventId/classification", authenticate, (req, res) => {
  const { category, productive } = req.body || {};
  const allowedCategories = ["FOCUS", "COMMUNICATION", "MEETING", "RESEARCH", "ADMIN", "LEARNING", "ENTERTAINMENT", "UNCLASSIFIED"];
  if ((category && !allowedCategories.includes(String(category).toUpperCase())) ||
      (productive !== undefined && typeof productive !== "boolean")) {
    return res.status(400).json({ success: false, message: "Invalid activity classification." });
  }
  const updated = updateActivityClassification(req.user.sub, req.params.eventId, {
    category: category ? String(category).toUpperCase() : undefined,
    productive
  });
  if (!updated) return res.status(404).json({ success: false, message: "Activity event not found." });
  return res.json({ success: true, data: updated });
});

app.get("/api/insights/summary", authenticate, (req, res) => {
  if (!validDate(req.query.from) || !validDate(req.query.to)) {
    return res.status(400).json({ success: false, message: "Invalid date filter." });
  }
  const events = listActivityEvents(req.user.sub, getActivityFilters(req));
  const report = buildTimeReport(events);
  return res.json({ success: true, data: { ...report, recommendations: buildRecommendations(events, report) } });
});

app.get("/api/insights/daily", authenticate, (req, res) => {
  if (!validDate(req.query.from) || !validDate(req.query.to)) {
    return res.status(400).json({ success: false, message: "Invalid date filter." });
  }
  const events = listActivityEvents(req.user.sub, getActivityFilters(req));
  return res.json({ success: true, data: buildDailyReport(events) });
});

app.get("/api/insights/recommendations", authenticate, (req, res) => {
  const events = listActivityEvents(req.user.sub, getActivityFilters(req));
  return res.json({
    success: true,
    engine: "RULE_BASED_V1",
    note: "Evidence-based recommendations from tracked activity. LLM-generated coaching is not enabled yet.",
    data: buildRecommendations(events)
  });
});

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found.", path: req.path });
});

app.use((error, _req, res, _next) => {
  console.error("API error:", error?.message || error);
  res.status(500).json({ success: false, message: "Unexpected server error." });
});

export default app;
