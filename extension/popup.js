const select = document.getElementById('requiredHours');
const status = document.getElementById('status');
const fetchButton = document.getElementById('fetchData');

chrome.storage.local.get({ requiredHours: 8 }, ({ requiredHours }) => {
  select.value = String(requiredHours);
});

document.getElementById('save').addEventListener('click', () => {
  const requiredHours = Number(select.value);
  chrome.storage.local.set({ requiredHours }, () => {
    status.textContent = 'Saved. The Keka widget will use this target.';
  });
});

async function fetchKekaData({ openFirstButton = false } = {}) {
  if (openFirstButton) {
    fetchButton.disabled = true;
    fetchButton.textContent = 'Opening Keka data…';
  }
  status.textContent = 'Checking the active Keka tab…';
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab?.id || !/^https:\/\/(?:[^/]+\.)?keka\.com\//i.test(tab.url || '')) {
      throw new Error('Open your signed-in Keka tab to fetch attendance data.');
    }
    const response = await chrome.tabs.sendMessage(tab.id, {
      type: openFirstButton ? 'REMAINING_TIME_OPEN_FIRST_ROW_BUTTON' : 'REMAINING_TIME_FETCH_KEKA_DOM'
    });
    if (!response?.ok) throw new Error(response?.message || 'Could not scan the Keka page.');
    if (response.clicked) {
      status.textContent = 'Opened the first button in the attendance row. ' +
        (response.status === 'ready' ? 'Keka data refreshed.' : response.message);
    } else if (response.status === 'ready') {
      status.textContent = 'Keka data refreshed' + (response.date ? ' for ' + response.date : '') + '.';
    } else {
      status.textContent = response.message || 'Keka page scanned; today’s attendance row is not ready yet.';
    }
  } catch (error) {
    status.textContent = error?.message || 'Unable to read Keka. Reload the extension and Keka tab, then try again.';
  } finally {
    fetchButton.disabled = false;
    fetchButton.textContent = '↻ Fetch Keka data';
  }
}

fetchButton.addEventListener('click', () => fetchKekaData());

// Opening the extension popup automatically opens the first button in the
// attendance data row, then reads the updated Keka DOM.
fetchKekaData({ openFirstButton: true });