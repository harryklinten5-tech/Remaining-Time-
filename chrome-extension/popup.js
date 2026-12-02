const status = document.getElementById('status');
const button = document.getElementById('sync');
const appUrlInput = document.getElementById('app-url');

function readVisibleTimesheet() {
  const normalize = value => String(value || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\\s+/g, ' ').trim();
  const aliases = {
    date: ['date', 'work date', 'timesheet date', 'entry date', 'day'],
    project: ['project', 'project name'],
    task: ['task', 'task name', 'activity', 'work item', 'description'],
    hours: ['hours', 'logged hours', 'time spent', 'duration', 'total hours', 'worked hours', 'logged time', 'total duration'],
    employee: ['employee', 'employee name', 'employee id', 'user']
  };

  const tables = [...document.querySelectorAll('table, [role="table"], [role="grid"]')];
  for (const table of tables) {
    const rows = [...table.querySelectorAll('tr, [role="row"]')];
    if (rows.length < 2) continue;
    let headerIndex = -1;
    let columns = null;
    for (let index = 0; index < Math.min(rows.length, 5); index += 1) {
      const cells = [...rows[index].querySelectorAll('th, td, [role="columnheader"], [role="cell"], [role="gridcell"]')];
      const labels = cells.map(cell => normalize(cell.innerText || cell.textContent));
      const found = {};
      for (const [field, names] of Object.entries(aliases)) found[field] = labels.findIndex(label => names.includes(label));
      if (found.date >= 0 && found.hours >= 0) {
        headerIndex = index;
        columns = found;
        break;
      }
    }
    if (headerIndex < 0) continue;

    const data = [];
    for (const row of rows.slice(headerIndex + 1)) {
      const cells = [...row.querySelectorAll('th, td, [role="cell"], [role="gridcell"]')];
      if (!cells.length) continue;
      const get = field => columns[field] >= 0 ? String(cells[columns[field]]?.innerText || cells[columns[field]]?.textContent || '').trim() : '';
      const item = { date: get('date'), project: get('project'), task: get('task'), hours: get('hours'), employee: get('employee') };
      if (!item.date || !item.hours || /^(total|grand total|subtotal)$/i.test(item.date)) continue;
      data.push(item);
    }
    if (data.length) return { data, pageTitle: document.title, sourceUrl: location.origin, extractedAt: new Date().toISOString() };
  }
  throw new Error('Could not find a visible timesheet table with Date and Hours columns. Open your Keka Timesheet table and try again.');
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
    if (!kekaTab?.id || !/^https?:/.test(kekaTab.url || '')) throw new Error('Open your logged-in Keka Timesheet tab before syncing.');
    if (new URL(kekaTab.url).origin === appUrl.origin) throw new Error('Your active tab is the app. Switch to the Keka Timesheet tab and try again.');

    const appTabs = await chrome.tabs.query({ url: [originPattern] });
    const appTab = appTabs.find(tab => tab.id && tab.status === 'complete') || appTabs.find(tab => tab.id);
    if (!appTab?.id) throw new Error('Could not find an open Remaining Time tab at ' + appUrl.origin + '. Open the app in another tab first.');

    const [readResult] = await chrome.scripting.executeScript({ target: { tabId: kekaTab.id }, func: readVisibleTimesheet });
    if (readResult?.error) throw new Error(readResult.error.message || 'Unable to read the Keka page.');
    const payload = readResult?.result;
    if (!payload?.data?.length) throw new Error('No timesheet entries were found on the visible Keka page.');

    await chrome.scripting.executeScript({
      target: { tabId: appTab.id },
      func: (data) => window.dispatchEvent(new CustomEvent('remaining-time:keka-sync', { detail: data })),
      args: [payload]
    });
    status.textContent = 'Successfully sent ' + payload.data.length + ' entries to Remaining Time. Switch to the app tab to view them.';
  } catch (error) {
    status.textContent = error?.message || 'Sync failed. Check that both tabs are open and try again.';
  } finally {
    button.disabled = false;
  }
});
