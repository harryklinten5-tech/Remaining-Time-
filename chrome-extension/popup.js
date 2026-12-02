const status = document.getElementById('status');
const button = document.getElementById('sync');

function readVisibleTimesheet() {
  const normalize = value => String(value || '').toLowerCase().replace(/[_-]+/g, ' ').replace(/\\s+/g, ' ').trim();
  const aliases = {
    date: ['date', 'work date', 'timesheet date', 'entry date', 'day'],
    project: ['project', 'project name'],
    task: ['task', 'task name', 'activity', 'work item', 'description'],
    hours: ['hours', 'logged hours', 'time spent', 'duration', 'total hours', 'worked hours', 'logged time', 'total duration'],
    employee: ['employee', 'employee name', 'employee id', 'user']
  };

  const tables = [...document.querySelectorAll('table, [role="table"]')];
  for (const table of tables) {
    const rows = [...table.querySelectorAll('tr, [role="row"]')];
    if (rows.length < 2) continue;
    let headerIndex = -1;
    let columns = null;
    for (let index = 0; index < Math.min(rows.length, 4); index += 1) {
      const cells = [...rows[index].querySelectorAll('th, td, [role="columnheader"], [role="cell"], [role="gridcell"]')];
      const labels = cells.map(cell => normalize(cell.innerText || cell.textContent));
      const found = {};
      for (const [field, names] of Object.entries(aliases)) {
        found[field] = labels.findIndex(label => names.includes(label));
      }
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
      const item = {
        date: get('date'),
        project: get('project'),
        task: get('task'),
        hours: get('hours'),
        employee: get('employee')
      };
      if (!item.date || !item.hours) continue;
      if (/^(total|grand total|subtotal)$/i.test(item.date)) continue;
      data.push(item);
    }
    if (data.length) return { data, pageTitle: document.title, sourceUrl: location.origin, extractedAt: new Date().toISOString() };
  }
  throw new Error('Could not find a visible timesheet table with Date and Hours columns. Open your Timesheet list/details page and try again.');
}

button.addEventListener('click', async () => {
  button.disabled = true;
  status.textContent = 'Reading the active Keka tab…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id) throw new Error('No active browser tab was found.');
    const [result] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: readVisibleTimesheet
    });
    if (result?.error) throw new Error(result.error.message || 'Unable to read this page.');
    const payload = result?.result;
    if (!payload?.data?.length) throw new Error('No timesheet entries were found on this page.');
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const objectUrl = URL.createObjectURL(blob);
    const filename = 'remaining-time-keka-timesheet-' + new Date().toISOString().slice(0, 10) + '.json';
    await chrome.downloads.download({ url: objectUrl, filename, saveAs: true });
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
    status.textContent = 'Exported ' + payload.data.length + ' timesheet entries. Import the downloaded JSON file in Remaining Time.';
  } catch (error) {
    status.textContent = error?.message || 'Could not read the timesheet. Try opening the timesheet table first.';
  } finally {
    button.disabled = false;
  }
});
