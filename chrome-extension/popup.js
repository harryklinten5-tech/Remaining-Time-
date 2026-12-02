const status = document.getElementById('status');
const button = document.getElementById('sync');
const appUrlInput = document.getElementById('app-url');

function readVisibleTimesheet() {
  const normalize = value => String(value || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  const aliases = {
    date: ['date', 'work date', 'timesheet date', 'entry date', 'day'],
    project: ['project', 'project name'],
    task: ['task', 'task name', 'activity', 'work item', 'description'],
    hours: ['hours', 'logged hours', 'time spent', 'duration', 'total hours', 'worked hours', 'logged time', 'total duration', 'effective hours'],
    employee: ['employee', 'employee name', 'employee id', 'user']
  };

  const parseRowsFromTable = () => {
    const tables = [...document.querySelectorAll('table, [role="table"], [role="grid"]')];
    for (const table of tables) {
      const rows = [...table.querySelectorAll('tr, [role="row"]')];
      if (rows.length < 2) continue;
      for (let index = 0; index < Math.min(rows.length, 6); index += 1) {
        const cells = [...rows[index].querySelectorAll('th, td, [role="columnheader"], [role="cell"], [role="gridcell"]')];
        const labels = cells.map(cell => normalize(cell.innerText || cell.textContent));
        const columns = {};
        for (const [field, names] of Object.entries(aliases)) columns[field] = labels.findIndex(label => names.includes(label));
        if (columns.date < 0 || columns.hours < 0) continue;

        const data = [];
        for (const row of rows.slice(index + 1)) {
          const cells = [...row.querySelectorAll('th, td, [role="cell"], [role="gridcell"]')];
          const get = field => columns[field] >= 0 ? String(cells[columns[field]]?.innerText || cells[columns[field]]?.textContent || '').trim() : '';
          const item = { date: get('date'), project: get('project'), task: get('task'), hours: get('hours'), employee: get('employee') };
          if (item.date && item.hours && !/^(total|grand total|subtotal)$/i.test(item.date)) data.push(item);
        }
        if (data.length) return data;
      }
    }
    return [];
  };

  // Keka Attendance is often rendered as a responsive collection of DIVs,
  // not an HTML table. Its columns are typically Date, Attendance Visual,
  // Effective Hours, Break Hours, Gross Hours and Arrival/Logout.
  const parseAttendanceCards = () => {
    const datePattern = /\b(?:mon|tue|wed|thu|fri|sat|sun)[a-z]*,?\s+\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b|\b\d{1,2}\s+(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b/i;
    const durationPattern = /\b\d+\s*h(?:ours?)?\s*\d*\s*m(?:in(?:utes?)?)?\b|\b\d+\s*m(?:in(?:utes?)?)?\b/gi;
    const monthMap = { jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11 };
    const dateNodes = [...document.querySelectorAll('body *')].filter(el => {
      if (el.children.length > 3) return false;
      const text = (el.innerText || el.textContent || '').trim();
      return text.length > 0 && text.length < 45 && datePattern.test(text);
    });

    const found = new Map();
    for (const node of dateNodes) {
      let candidate = node;
      let candidateText = '';
      for (let depth = 0; depth < 9 && candidate && candidate !== document.body; depth += 1, candidate = candidate.parentElement) {
        const text = (candidate.innerText || candidate.textContent || '').replace(/\s+/g, ' ').trim();
        if (text.length > 900) break;
        const dateMatch = text.match(datePattern);
        const durations = [...text.matchAll(durationPattern)].map(match => match[0].replace(/\s+/g, ' ').trim());
        if (dateMatch && durations.length >= 1 && text.length > dateMatch[0].length + 2) {
          candidateText = text;
          break;
        }
      }
      if (!candidateText) continue;

      const dateMatch = candidateText.match(datePattern);
      const dateParts = dateMatch[0].match(/(\d{1,2})\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
      if (!dateParts) continue;
      let year = new Date().getFullYear();
      const month = monthMap[dateParts[2].toLowerCase()];
      const day = Number(dateParts[1]);
      const now = new Date();
      const date = new Date(year, month, day);
      if (date.getTime() - now.getTime() > 180 * 86400000) year -= 1;
      const isoDate = [year, String(month + 1).padStart(2,'0'), String(day).padStart(2,'0')].join('-');

      const durations = [...candidateText.matchAll(durationPattern)].map(match => match[0].replace(/\s+/g, '').toLowerCase());
      // Effective Hours is the first duration column in Keka Attendance;
      // Break and Gross Hours follow it. Do not use punch timestamps.
      const effective = durations[0];
      if (!effective) continue;
      const key = isoDate;
      if (!found.has(key)) {
        found.set(key, {
          date: isoDate,
          project: '',
          task: 'Keka attendance — effective hours',
          hours: effective,
          employee: ''
        });
      }
    }
    return [...found.values()];
  };

  const tableRows = parseRowsFromTable();
  const data = tableRows.length ? tableRows : parseAttendanceCards();
  if (!data.length) {
    const headings = [...document.querySelectorAll('th,[role="columnheader"],h1,h2,h3')]
      .map(el => (el.innerText || el.textContent || '').trim())
      .filter(Boolean).slice(0, 20);
    throw new Error('No attendance rows recognized. This Keka page is not exposing a standard table. Visible headings detected: ' + (headings.join(', ') || 'none') + '. Please send a screenshot with the Actions popup closed and the attendance columns visible.');
  }
  return { data, pageTitle: document.title, sourceUrl: location.origin, extractedAt: new Date().toISOString(), dataType: tableRows.length ? 'timesheet' : 'attendance' };
}

button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Reading your active Keka tab…';
  try {
    const appUrl = new URL(appUrlInput.value.trim());
    if (!['http:', 'https:'].includes(appUrl.protocol)) throw new Error('Enter a valid http:// or https:// Remaining Time app URL.');
    const originPattern = appUrl.origin + '/*';
    const granted = await chrome.permissions.request({ origins: [originPattern] });
    if (!granted) throw new Error('Permission to connect to the Remaining Time app was not granted.');

    const [kekaTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!kekaTab?.id || !/^https?:/.test(kekaTab.url || '')) throw new Error('Open your logged-in Keka Attendance or Timesheet tab before syncing.');
    if (new URL(kekaTab.url).origin === appUrl.origin) throw new Error('Your active tab is the app. Switch to the Keka tab and try again.');

    const appTabs = await chrome.tabs.query({ url: [originPattern] });
    const appTab = appTabs.find(tab => tab.id && tab.status === 'complete') || appTabs.find(tab => tab.id);
    if (!appTab?.id) throw new Error('Could not find an open Remaining Time tab at ' + appUrl.origin + '. Open the app in another tab first.');

    const [readResult] = await chrome.scripting.executeScript({ target: { tabId: kekaTab.id }, func: readVisibleTimesheet });
    if (readResult?.error) throw new Error(readResult.error.message || 'Unable to read the Keka page.');
    const payload = readResult?.result;
    if (!payload?.data?.length) throw new Error('No timesheet or attendance entries were found on the visible Keka page.');

    await chrome.scripting.executeScript({
      target: { tabId: appTab.id },
      func: (data) => window.dispatchEvent(new CustomEvent('remaining-time:keka-sync', { detail: data })),
      args: [payload]
    });
    const label = payload.dataType === 'attendance' ? 'attendance days' : 'timesheet entries';
    status.textContent = 'Synced ' + payload.data.length + ' ' + label + ' to Remaining Time. Switch to the app tab to view them.';
  } catch (error) {
    status.textContent = error?.message || 'Sync failed. Check that both tabs are open and try again.';
  } finally {
    button.disabled = false;
  }
});
