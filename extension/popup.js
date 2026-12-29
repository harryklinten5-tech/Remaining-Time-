const select = document.getElementById('requiredHours');
const status = document.getElementById('status');

chrome.storage.local.get({ requiredHours: 8 }, ({ requiredHours }) => {
  select.value = String(requiredHours);
});

document.getElementById('save').addEventListener('click', () => {
  const requiredHours = Number(select.value);
  chrome.storage.local.set({ requiredHours }, () => {
    status.textContent = 'Saved. The Keka widget will use this target.';
  });
});