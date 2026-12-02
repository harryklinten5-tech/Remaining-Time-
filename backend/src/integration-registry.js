// Connector metadata only. A connector is not considered active until the user
// explicitly authorises it and its provider adapter has been implemented.
export const integrationCatalog = [
  {
    id: "browser-extension",
    name: "Browser extension",
    category: "BROWSER",
    capture: ["active domain", "active tab duration"],
    status: "PLANNED",
    permission: "User-installed extension with explicit host permissions"
  },
  {
    id: "desktop-agent",
    name: "Desktop activity agent",
    category: "DESKTOP",
    capture: ["foreground application", "active duration", "idle duration"],
    status: "PLANNED",
    permission: "Explicit OS-level accessibility/usage permission"
  },
  {
    id: "google-calendar",
    name: "Google Calendar",
    category: "CALENDAR",
    capture: ["meeting start/end", "calendar title if user permits"],
    status: "PLANNED",
    permission: "OAuth consent with least-privilege scopes"
  },
  {
    id: "keka",
    name: "Keka",
    category: "WORKFORCE",
    capture: ["attendance", "timesheets", "projects"],
    status: "DEMO",
    permission: "Authorised Keka integration required for real data"
  },
  {
    id: "github",
    name: "GitHub",
    category: "DEVELOPER",
    capture: ["commit timestamps", "pull request activity"],
    status: "PLANNED",
    permission: "OAuth or GitHub App installation"
  }
];
