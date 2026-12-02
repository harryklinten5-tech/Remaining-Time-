const employee = {
  id: "keka-demo-emp-001",
  employeeNumber: "RT-001",
  firstName: "Alex",
  lastName: "Morgan",
  fullName: "Alex Morgan",
  email: "demo@remainingtime.app",
  designation: "Frontend Developer",
  department: "Engineering",
  location: "Pune",
  employmentStatus: "Active",
  joiningDate: "2024-04-15",
  manager: "Jordan Lee",
  source: "DEMO_SEED"
};

const attendance = [
  ["2026-11-16", "09:42", "18:31", "PRESENT"],
  ["2026-11-17", "09:51", "18:46", "PRESENT"],
  ["2026-11-18", "09:35", "18:20", "PRESENT"],
  ["2026-11-19", "10:04", "18:57", "PRESENT"],
  ["2026-11-20", "09:48", "18:32", "PRESENT"],
  ["2026-11-23", "09:40", "18:25", "PRESENT"],
  ["2026-11-24", "09:55", "18:40", "PRESENT"],
  ["2026-11-25", "09:38", "18:29", "PRESENT"],
  ["2026-11-26", "10:12", "18:51", "PRESENT"],
  ["2026-11-27", "09:44", "18:34", "PRESENT"],
  ["2026-11-30", "09:46", "18:30", "PRESENT"],
  ["2026-12-01", "09:53", "18:42", "PRESENT"],
  ["2026-12-02", "09:41", null, "PRESENT"]
].map(([date, checkIn, checkOut, status], index) => {
  const minutes = checkOut
    ? (Number(checkOut.slice(0, 2)) * 60 + Number(checkOut.slice(3))) -
      (Number(checkIn.slice(0, 2)) * 60 + Number(checkIn.slice(3))) - 60
    : null;

  return {
    id: `keka-demo-att-${String(index + 1).padStart(3, "0")}`,
    employeeId: employee.id,
    date,
    checkIn,
    checkOut,
    workedMinutes: minutes,
    workedHours: minutes === null ? null : Number((minutes / 60).toFixed(2)),
    status,
    source: "DEMO_SEED"
  };
});

const projects = [
  { id: "keka-demo-project-001", code: "RT-WEB", name: "Remaining Time Web", client: "Internal", status: "ACTIVE" },
  { id: "keka-demo-project-002", code: "RT-API", name: "HRMS Integration API", client: "Internal", status: "ACTIVE" },
  { id: "keka-demo-project-003", code: "OPS", name: "Engineering Operations", client: "Internal", status: "ACTIVE" }
];

const timesheets = [
  ["2026-11-24", "keka-demo-project-001", "UI development and responsive fixes", 240, "APPROVED"],
  ["2026-11-24", "keka-demo-project-002", "API contract review", 180, "APPROVED"],
  ["2026-11-25", "keka-demo-project-001", "Worked time input improvements", 300, "APPROVED"],
  ["2026-11-25", "keka-demo-project-003", "Daily stand-up and planning", 120, "APPROVED"],
  ["2026-11-26", "keka-demo-project-002", "Authentication flow implementation", 270, "PENDING"],
  ["2026-11-26", "keka-demo-project-001", "Mobile layout testing", 180, "PENDING"],
  ["2026-11-27", "keka-demo-project-001", "Bug fixes and QA", 300, "APPROVED"],
  ["2026-11-27", "keka-demo-project-003", "Team collaboration", 120, "APPROVED"],
  ["2026-11-30", "keka-demo-project-002", "Sync pipeline design", 240, "PENDING"],
  ["2026-11-30", "keka-demo-project-001", "Dashboard enhancements", 210, "PENDING"],
  ["2026-12-01", "keka-demo-project-001", "Frontend integration", 300, "PENDING"],
  ["2026-12-01", "keka-demo-project-003", "Code review and planning", 120, "PENDING"]
].map(([date, projectId, description, minutes, approvalStatus], index) => ({
  id: `keka-demo-time-${String(index + 1).padStart(3, "0")}`,
  employeeId: employee.id,
  projectId,
  date,
  description,
  minutes,
  hours: Number((minutes / 60).toFixed(2)),
  approvalStatus,
  source: "DEMO_SEED"
}));

export const demoData = { employee, attendance, timesheets, projects };
