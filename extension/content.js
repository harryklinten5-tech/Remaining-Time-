(() => {
  'use strict';

  const WIDGET_ATTRIBUTE = 'data-remaining-time-keka-widget';
  const ROOT_SELECTOR = 'employee-attendance-logs';
  const DEFAULT_REQUIRED_HOURS = 8;
  const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

  let requiredHours = DEFAULT_REQUIRED_HOURS;
  let observerTimer = 0;
  let widget = null;
  let widgetShadow = null;
  let latestReading = null;

  const clean = value => String(value ?? '').replace(/\s+/g, ' ').trim();
  const visible = element => {
    if (!element?.getBoundingClientRect) return false;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.display !== 'none' && style.visibility !== 'hidden';
  };

  function parseDuration(value) {
    const text = clean(value).replace(/\+/g, ' ').toLowerCase();
    let match = /(?:^|\s)(\d{1,3})\s*h\s*(\d{1,2})\s*m?(?:\s|$)/i.exec(text);
    if (match && Number(match[2]) < 60) return Number(match[1]) * 60 + Number(match[2]);
    match = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\s*(\d+)?\s*(?:m|min|mins|minute|minutes)?/i.exec(text);
    if (match) {
      const minutes = Number(match[2] || 0);
      if (minutes < 60) return Math.round(Number(match[1]) * 60 + minutes);
    }
    match = /(?:^|\s)(\d{1,3}):(\d{2})(?:\s|$)/.exec(text);
    if (match && Number(match[2]) < 60) return Number(match[1]) * 60 + Number(match[2]);
    return null;
  }

  function formatDuration(minutes) {
    if (minutes === null || !Number.isFinite(minutes)) return '—';
    return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`;
  }

  function isTodayDateLabel(label, now = new Date()) {
    const text = clean(label).toLowerCase();
    if (/\btoday\b/.test(text)) return true;
    const match = /(?:mon|tue|wed|thu|fri|sat|sun)?\s*,?\s*(\d{1,2})\s+([a-z]{3,})/i.exec(text);
    if (!match) return false;
    const day = Number(match[1]);
    const monthIndex = MONTHS.findIndex(month => month === match[2].slice(0, 3).toLowerCase());
    return day === now.getDate() && monthIndex === now.getMonth();
  }

  // Cache the latest open IN punch while Keka's detail popover is open.
  // Keka removes that detail DOM when the popover closes, so the cached
  // punch is retained and its elapsed duration keeps advancing.
  let lastKnownActivePunch = null;

  function readActivePunch() {
    const todayKey = dateKeyLocal();
    if (lastKnownActivePunch?.date !== todayKey) lastKnownActivePunch = null;
    const candidates = [...document.querySelectorAll('body *')]
      .filter(element => {
        if (element === widget || widget?.contains(element)) return false;
        const value = clean(element.innerText || element.textContent);
        if (!value || value.length > 1800 || !/\bmissing\b/i.test(value)) return false;
        if (!isTodayDateLabel(value)) return false;
        return (value.match(/\b\d{1,2}:\d{2}:\d{2}\b/g) || []).length >= 2;
      })
      .sort((a, b) => {
        const count = element => (clean(element.innerText || element.textContent).match(/\b\d{1,2}:\d{2}:\d{2}\b/g) || []).length;
        return count(b) - count(a) || clean(a.innerText || a.textContent).length - clean(b.innerText || b.textContent).length;
      });

    if (!candidates.length) return lastKnownActivePunch;
    const logText = clean(candidates[0].innerText || candidates[0].textContent);
    const times = [...logText.matchAll(/\b(\d{1,2}):(\d{2}):(\d{2})\b/g)];
    if (!times.length) return lastKnownActivePunch;
    // An odd count means the final punch is an IN without a matching OUT.
    if (times.length % 2 === 0) {
      lastKnownActivePunch = null;
      return null;
    }
    const last = times[times.length - 1];
    const now = new Date();
    const activeSince = new Date(now.getFullYear(), now.getMonth(), now.getDate(), Number(last[1]), Number(last[2]), Number(last[3]));
    if (!Number.isFinite(activeSince.getTime()) || activeSince.getTime() > Date.now() + 120000) return lastKnownActivePunch;
    lastKnownActivePunch = { date: todayKey, activeSince, logText };
    return lastKnownActivePunch;
  }

  function dateKeyLocal() {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  function readTodayRow() {
    const root = document.querySelector(ROOT_SELECTOR);
    if (!root) return { status: 'waiting', message: 'Waiting for Keka Attendance Logs to load…' };

    const rows = [...root.querySelectorAll('.attendance-logs-row.ng-star-inserted')].filter(visible);
    if (!rows.length) return { status: 'waiting', message: 'Waiting for today’s attendance row…' };

    const todayRow = rows.find(row => isTodayDateLabel(row.querySelector('.w-250')?.innerText));
    if (!todayRow) {
      const firstDate = clean(rows[0].querySelector('.w-250')?.innerText) || 'No date label';
      return { status: 'waiting', message: `Attendance rows found, but no row for today. Latest row: ${firstDate}.` };
    }

    const header = root.querySelector('.card-header');
    const labels = header
      ? [...header.querySelectorAll('label.w-50')].map(label => clean(label.innerText).toLowerCase())
      : [];
    const cells = [...todayRow.querySelectorAll('.w-50')].map(cell => clean(cell.innerText));
    const cellByLabel = new Map(labels.map((label, index) => [label, cells[index] ?? '']));

    const effectiveText = cellByLabel.get('effective hours') ?? cells[0] ?? '';
    const breakText = cellByLabel.get('break taken') ?? cells[1] ?? '';
    const grossText = cellByLabel.get('gross hours') ?? cells[2] ?? '';
    const arrivalText = cellByLabel.get('arrival') ?? cells[3] ?? '—';
    const emptyAttendance = /no time entries logged/i.test(todayRow.innerText);
    const effective = parseDuration(effectiveText) ?? (emptyAttendance ? 0 : null);
    const breakMinutes = parseDuration(breakText);
    const gross = parseDuration(grossText);

    if (effective === null) {
      return {
        status: 'error',
        message: 'Found today’s row, but could not read its Effective Hours cell. The Keka page structure may have changed.',
        debug: clean(todayRow.innerText)
      };
    }

    const activePunch = readActivePunch();
    return {
      status: 'ready',
      date: clean(todayRow.querySelector('.w-250')?.innerText) || 'Today',
      effective,
      activeSince: activePunch?.activeSince ?? null,
      breakMinutes,
      gross,
      arrival: arrivalText || '—',
      emptyAttendance,
      debug: `Date: ${clean(todayRow.querySelector('.w-250')?.innerText)}
Effective (Keka completed): ${effectiveText}
Break: ${breakText}
Gross: ${grossText}
Arrival: ${arrivalText}
Active IN: ${activePunch ? activePunch.activeSince.toLocaleTimeString() : 'No open punch log detected'}
Punch log: ${activePunch?.logText ?? 'Open today’s LOG details to detect an active session.'}`
    };
  }

  function createWidget() {
    if (widget?.isConnected) return;
    widget = document.createElement('div');
    widget.setAttribute(WIDGET_ATTRIBUTE, 'true');
    Object.assign(widget.style, {
      all: 'initial', position: 'fixed', right: '18px', bottom: '18px',
      zIndex: '2147483647', display: 'block', visibility: 'visible',
      opacity: '1', pointerEvents: 'auto'
    });
    widgetShadow = widget.attachShadow({ mode: 'open' });

    const style = document.createElement('style');
    style.textContent = `
      *{box-sizing:border-box}.panel{width:360px;max-width:calc(100vw - 24px);color:#17213b;background:#fff;border:1px solid #e2e7f0;border-radius:18px;box-shadow:0 20px 60px #11182730;overflow:hidden;font:13px/1.5 Inter,system-ui,-apple-system,sans-serif;transform-origin:bottom right;animation:panel-in .24s cubic-bezier(.2,.8,.2,1) both}@keyframes panel-in{from{opacity:0;transform:translateY(10px) scale(.985)}to{opacity:1;transform:translateY(0) scale(1)}}@media(prefers-reduced-motion:reduce){.panel{animation:none}.bar{transition:none}}
      .top{display:flex;align-items:center;gap:9px;padding:12px 14px;background:#f7f8ff;border-bottom:1px solid #edf0f6}.brand{font-size:12px;font-weight:800}.status{margin-left:auto;color:#18805e;font-size:10px;font-weight:750}.status.bad{color:#b45309}.close{border:0;background:transparent;color:#68728a;font-size:22px;cursor:pointer;line-height:1;padding:0 2px}
      .body{padding:14px}.eyebrow{margin:0 0 5px;color:#6d70d7;font-size:10px;font-weight:800;letter-spacing:.12em}.clock{margin:5px 0;color:#14775a;font:650 32px/1.2 ui-monospace,SFMono-Regular,monospace;letter-spacing:-1.4px;font-variant-numeric:tabular-nums;transition:color .2s}.sub{margin:0 0 12px;color:#748096;font-size:11px}.progress{height:7px;margin:12px 0 14px;border-radius:9px;background:#edf1f6;overflow:hidden}.bar{height:100%;width:0;background:linear-gradient(90deg,#36a783,#10a783);border-radius:9px;transition:width .45s ease}.meta{display:flex;justify-content:space-between;gap:12px;padding-top:9px;margin-top:9px;border-top:1px solid #edf0f5;color:#69758a;font-size:11px}.meta strong{color:#293650;font-weight:700;text-align:right}.error{padding:10px;border-radius:9px;background:#fff7ed;color:#9a3412;font-size:11px;overflow-wrap:anywhere}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.action{padding:7px 10px;border:1px solid #dce2ed;border-radius:8px;background:#fff;color:#34415a;font:600 11px system-ui;cursor:pointer}.details{display:none;max-height:150px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f8fb;padding:9px;border-radius:8px;font:10px/1.4 ui-monospace,monospace;color:#475569;margin-top:10px}.note{margin:12px 0 0;color:#9aa3b3;font-size:10px}
      @media(max-width:420px){.panel{width:calc(100vw - 20px)} }
    `;
    const panel = document.createElement('section');
    panel.className = 'panel';
    panel.setAttribute('aria-label', 'Remaining Time for Keka');
    panel.innerHTML = `
      <header class="top"><span class="brand">⌛ Remaining Time</span><span class="status" id="status">Waiting for Keka…</span><button class="close" id="close" type="button" aria-label="Close">×</button></header>
      <div class="body"><p class="eyebrow">TODAY’S EFFECTIVE WORK TIME</p><div class="clock" id="remaining">—</div><p class="sub" id="summary">Waiting for today’s attendance row…</p>
      <div class="progress"><div class="bar" id="bar"></div></div>
      <div class="meta"><span>Effective hours</span><strong id="effective">—</strong></div>
      <div class="meta"><span>Required effective</span><strong id="required">—</strong></div>
      <div class="meta"><span>Break taken</span><strong id="break">—</strong></div>
      <div class="meta"><span>Gross hours</span><strong id="gross">—</strong></div>
      <div class="meta"><span>Arrival</span><strong id="arrival">—</strong></div>
      <div class="meta"><span>Estimated finish*</span><strong id="finish">—</strong></div>
      <p class="error" id="error" hidden></p>
      <div class="actions"><button class="action" id="refresh" type="button">↻ Refresh</button><button class="action" id="inspect" type="button">Show detected values</button></div>
      <pre class="details" id="details"></pre><p class="note">*Assumes no additional breaks. The latest open IN punch stays active after the LOG details close. Reads Keka’s page DOM only.</p></div>`;
    widgetShadow.append(style, panel);
    (document.body || document.documentElement).appendChild(widget);

    const $ = selector => widgetShadow.querySelector(selector);
    $('#close').addEventListener('click', () => {
      if (widget) widget.style.display = 'none';
    });
    $('#refresh').addEventListener('click', scanAndRender);
    $('#inspect').addEventListener('click', () => {
      const details = $('#details');
      details.style.display = details.style.display === 'block' ? 'none' : 'block';
      details.textContent = latestReading?.debug || latestReading?.message || 'No attendance row detected yet.';
    });
  }

  function render(reading) {
    if (!widget?.isConnected) createWidget();
    const $ = selector => widgetShadow.querySelector(selector);
    const requiredMinutes = Math.round(requiredHours * 60);
    $('#status').textContent = reading.status === 'ready' ? '● Keka data detected' : reading.status === 'error' ? '● Check DOM' : '● Waiting';
    $('#status').classList.toggle('bad', reading.status !== 'ready');
    $('#required').textContent = formatDuration(requiredMinutes);

    if (reading.status !== 'ready') {
      $('#remaining').textContent = '—';
      $('#summary').textContent = reading.message;
      $('#effective').textContent = '—';
      $('#break').textContent = '—';
      $('#gross').textContent = '—';
      $('#arrival').textContent = '—';
      $('#finish').textContent = '—';
      $('#bar').style.width = '0%';
      $('#error').hidden = reading.status !== 'error';
      $('#error').textContent = reading.message;
      return;
    }

    // Completed IN/OUT pairs are already in Keka's total; add only the open interval.
    const activeMinutes = reading.activeSince
      ? Math.max(0, Math.floor((Date.now() - reading.activeSince.getTime()) / 60000))
      : 0;
    const effectiveTotal = reading.effective + activeMinutes;
    const remaining = Math.max(0, requiredMinutes - effectiveTotal);
    $('#remaining').textContent = formatDuration(remaining);
    $('#summary').textContent = reading.activeSince
      ? `${reading.date} · Includes live time since ${reading.activeSince.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      : `${reading.date} · Remaining effective work time`;
    $('#effective').textContent = formatDuration(effectiveTotal);
    $('#break').textContent = formatDuration(reading.breakMinutes);
    $('#gross').textContent = formatDuration(reading.gross);
    $('#arrival').textContent = reading.arrival;
    $('#bar').style.width = `${Math.min(100, effectiveTotal / requiredMinutes * 100)}%`;
    $('#finish').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(Date.now() + remaining * 60_000));
    $('#error').hidden = true;
    $('#error').textContent = '';
  }

  function scanAndRender() {
    if (widget?.isConnected) widget.style.display = 'block';
    latestReading = readTodayRow();
    // Do not inject on unrelated Keka pages. Wait until the Attendance Logs
    // component and today's Angular-rendered row exist.
    if (latestReading.status === 'waiting' && !document.querySelector(ROOT_SELECTOR)) {
      if (widget?.isConnected) render({ status: 'waiting', message: 'Open Keka → Attendance → Logs & Requests to read today’s attendance.' });
      return;
    }
    render(latestReading);
  }

  function scheduleScan() {
    window.clearTimeout(observerTimer);
    observerTimer = window.setTimeout(scanAndRender, 250);
  }

  function openFirstAttendanceRowButton() {
    const root = document.querySelector(ROOT_SELECTOR);
    if (!root) return { clicked: false, message: 'Attendance Logs component is not loaded yet.' };

    const rows = [...root.querySelectorAll('.attendance-logs-row.ng-star-inserted')].filter(visible);
    const todayRow = rows.find(row => isTodayDateLabel(row.querySelector('.w-250')?.innerText));
    const targetRow = todayRow || rows[0];
    if (!targetRow) return { clicked: false, message: 'No rendered attendance data row was found.' };

    // Open the first action button in the first available (preferably today’s) data row.
    const firstButton = targetRow.querySelector('button');
    if (!firstButton) return { clicked: false, message: 'No button was found inside the attendance data row.' };
    firstButton.click();
    return { clicked: true, message: 'Clicked the first button in the attendance data row.' };
  }

  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (!['REMAINING_TIME_FETCH_KEKA_DOM', 'REMAINING_TIME_OPEN_FIRST_ROW_BUTTON'].includes(message?.type)) return false;
    try {
      if (message?.type === 'REMAINING_TIME_OPEN_FIRST_ROW_BUTTON') {
        const result = openFirstAttendanceRowButton();
        // Keka updates the Angular DOM after opening the row action/details.
        window.setTimeout(() => {
          scanAndRender();
          sendResponse({
            ok: true,
            clicked: result.clicked,
            status: latestReading?.status ?? 'waiting',
            message: result.clicked
              ? (latestReading?.message ?? result.message)
              : result.message,
            date: latestReading?.date ?? null
          });
        }, result.clicked ? 500 : 0);
        return true;
      }
      scanAndRender();
      sendResponse({
        ok: true,
        status: latestReading?.status ?? 'waiting',
        message: latestReading?.message ?? 'Keka attendance DOM scanned.',
        date: latestReading?.date ?? null
      });
    } catch (error) {
      sendResponse({ ok: false, status: 'error', message: error?.message || 'Unable to scan the Keka page.' });
    }
    return true;
  });

  function start() {
    chrome.storage.local.get({ requiredHours: DEFAULT_REQUIRED_HOURS }, values => {
      const saved = Number(values.requiredHours);
      if (Number.isFinite(saved) && saved >= 1 && saved <= 12) requiredHours = saved;
      scanAndRender();
    });

    chrome.storage.onChanged.addListener((changes, areaName) => {
      if (areaName === 'local' && changes.requiredHours) {
        const saved = Number(changes.requiredHours.newValue);
        if (Number.isFinite(saved) && saved >= 1 && saved <= 12) {
          requiredHours = saved;
          scanAndRender();
        }
      }
    });

    window.setInterval(scanAndRender, 30000);

    const observer = new MutationObserver(scheduleScan);
    observer.observe(document.documentElement, { childList: true, subtree: true, characterData: true });
    window.addEventListener('hashchange', scheduleScan);
    window.addEventListener('pageshow', scheduleScan);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', start, { once: true });
  } else {
    start();
  }
})();