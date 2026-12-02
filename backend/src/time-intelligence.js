const MINUTE = 60;
const HOUR = 60 * MINUTE;

const categoryLabels = {
  FOCUS: "Focused work",
  COMMUNICATION: "Communication",
  MEETING: "Meetings",
  RESEARCH: "Research",
  ADMIN: "Administration",
  LEARNING: "Learning",
  ENTERTAINMENT: "Entertainment",
  UNCLASSIFIED: "Unclassified"
};

const minutes = (seconds) => Math.round(seconds / MINUTE);
const hours = (seconds) => Number((seconds / HOUR).toFixed(2));

export function buildTimeReport(events) {
  const totalSeconds = events.reduce((sum, event) => sum + event.durationSeconds, 0);
  const byCategory = new Map();
  const byApp = new Map();

  for (const event of events) {
    const category = event.category || "UNCLASSIFIED";
    byCategory.set(category, (byCategory.get(category) || 0) + event.durationSeconds);
    const appKey = event.appName || "Unknown app";
    const current = byApp.get(appKey) || { appName: appKey, seconds: 0, category };
    current.seconds += event.durationSeconds;
    byApp.set(appKey, current);
  }

  const focusSeconds = byCategory.get("FOCUS") || 0;
  const communicationSeconds = byCategory.get("COMMUNICATION") || 0;
  const meetingSeconds = byCategory.get("MEETING") || 0;
  const entertainmentSeconds = byCategory.get("ENTERTAINMENT") || 0;
  const unclassifiedSeconds = byCategory.get("UNCLASSIFIED") || 0;

  return {
    totals: {
      trackedSeconds: totalSeconds,
      trackedMinutes: minutes(totalSeconds),
      trackedHours: hours(totalSeconds),
      focusMinutes: minutes(focusSeconds),
      communicationMinutes: minutes(communicationSeconds),
      meetingMinutes: minutes(meetingSeconds),
      entertainmentMinutes: minutes(entertainmentSeconds),
      unclassifiedMinutes: minutes(unclassifiedSeconds),
      focusShare: totalSeconds ? Number((focusSeconds / totalSeconds * 100).toFixed(1)) : 0
    },
    categories: [...byCategory.entries()].map(([category, seconds]) => ({
      category,
      label: categoryLabels[category] || category,
      seconds,
      minutes: minutes(seconds),
      share: totalSeconds ? Number((seconds / totalSeconds * 100).toFixed(1)) : 0
    })).sort((a, b) => b.seconds - a.seconds),
    apps: [...byApp.values()].map((item) => ({
      ...item,
      minutes: minutes(item.seconds),
      hours: hours(item.seconds)
    })).sort((a, b) => b.seconds - a.seconds)
  };
}

export function buildRecommendations(events, report = buildTimeReport(events)) {
  const recommendations = [];
  const { totals } = report;

  if (totals.trackedMinutes === 0) {
    recommendations.push({
      id: "start-tracking",
      priority: "INFO",
      title: "Start with a day of activity data",
      description: "Connect an app or add a few activity sessions. The report becomes more useful as your activity history grows.",
      action: "Connect your first source"
    });
    return recommendations;
  }

  if (totals.focusShare < 35 && totals.trackedMinutes >= 120) {
    recommendations.push({
      id: "protect-focus",
      priority: "HIGH",
      title: "Protect a focused-work block",
      description: "Focused work is below 35% of tracked time. Try one 45-minute notification-free block and compare the next report.",
      action: "Schedule a 45-minute focus block"
    });
  }

  if (totals.communicationMinutes > 90) {
    recommendations.push({
      id: "batch-communication",
      priority: "MEDIUM",
      title: "Batch communication",
      description: "Communication has taken more than 90 minutes. Consider checking messages in two or three planned windows instead of continuously.",
      action: "Create message-check windows"
    });
  }

  if (totals.meetingMinutes > 120) {
    recommendations.push({
      id: "review-meetings",
      priority: "MEDIUM",
      title: "Review meeting load",
      description: "Meetings have taken more than two hours. Identify optional meetings or convert status updates to async notes.",
      action: "Review your calendar"
    });
  }

  if (totals.unclassifiedMinutes > 30) {
    recommendations.push({
      id: "classify-activity",
      priority: "INFO",
      title: "Classify unlabelled activity",
      description: "Some tracked time has no category. Classifying it improves future reports; unclassified time is not automatically treated as wasted.",
      action: "Review unclassified activity"
    });
  }

  if (totals.entertainmentMinutes > 30) {
    recommendations.push({
      id: "review-entertainment",
      priority: "LOW",
      title: "Review personal browsing time",
      description: "Entertainment apps were active for more than 30 minutes. Decide whether that time was intentional; personal breaks are not inherently wasted.",
      action: "Set an optional personal time budget"
    });
  }

  if (!recommendations.length) {
    recommendations.push({
      id: "maintain-rhythm",
      priority: "INFO",
      title: "Your tracked work looks balanced",
      description: "No major rule-based warning was triggered. Keep tracking and review trends across a full week.",
      action: "Review weekly trends"
    });
  }

  return recommendations;
}

export function buildDailyReport(events) {
  const grouped = new Map();
  for (const event of events) {
    const day = event.startedAt.slice(0, 10);
    grouped.set(day, [...(grouped.get(day) || []), event]);
  }
  return [...grouped.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([date, items]) => ({
    date,
    ...buildTimeReport(items).totals
  }));
}
