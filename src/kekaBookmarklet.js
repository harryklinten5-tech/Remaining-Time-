export function createKekaBookmarklet(config = {}) {
  const shiftHours = Number(config?.shiftHours);
  const safeShiftHours = Number.isFinite(shiftHours) && shiftHours >= 1 && shiftHours <= 12
    ? shiftHours
    : 8;

  // Reads only the visible Attendance Log DOM in the current Keka tab.
  // No fetch/XHR, cookies, Keka API, or external data transfer.
  const runtime = function (settings) {
    try {
      const host = location.hostname.toLowerCase();
      if (host !== 'keka.com' && !host.endsWith('.keka.com')) {
        alert('Open your signed-in Keka workspace before running Remaining Time.');
        return;
      }

      const selector = '[data-remaining-time-keka-widget]';
      const existing = document.querySelector(selector);
      if (existing) {
        existing.__remainingTimeStop?.();
        existing.remove();
        return;
      }

      const node = document.createElement('div');
      node.setAttribute('data-remaining-time-keka-widget', 'true');
      Object.assign(node.style, {
        all: 'initial', position: 'fixed', right: '18px', bottom: '18px',
        zIndex: '2147483647', display: 'block', visibility: 'visible',
        opacity: '1', pointerEvents: 'auto'
      });

      const shadow = node.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = `*{box-sizing:border-box}.panel{width:360px;max-width:calc(100vw - 24px);color:#17213b;background:#fff;border:1px solid #e2e7f0;border-radius:16px;box-shadow:0 18px 55px #11182735;font:13px/1.45 Inter,system-ui,-apple-system,sans-serif;overflow:hidden}.top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#f7f8ff;border-bottom:1px solid #edf0f6}.brand{font-weight:800;font-size:12px}.connection{font-size:10px;color:#18805e;font-weight:700;margin-left:auto;margin-right:10px}.connection.bad{color:#b45309}.close{border:0;background:transparent;color:#68728a;font-size:22px;cursor:pointer;line-height:1}.body{padding:14px}.eyebrow{margin:0 0 5px;color:#6d70d7;font-size:10px;font-weight:800;letter-spacing:.12em}.clock{font:600 30px/1.2 ui-monospace,SFMono-Regular,monospace;letter-spacing:-1.5px;color:#14775a;margin:4px 0}.sub{color:#748096;font-size:11px;margin:0 0 12px}.progress{height:7px;border-radius:9px;background:#edf1f6;overflow:hidden;margin:12px 0 14px}.bar{height:100%;width:0;background:#36a783;border-radius:9px}.meta{display:flex;justify-content:space-between;gap:12px;padding-top:10px;margin-top:10px;border-top:1px solid #edf0f5;color:#69758a;font-size:11px}.meta strong{color:#293650;font-weight:700;text-align:right}.error{padding:10px;border-radius:9px;background:#fff7ed;color:#9a3412;font-size:11px;overflow-wrap:anywhere}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.refresh,.inspect{border:1px solid #dce2ed;border-radius:8px;background:#fff;color:#34415a;padding:7px 10px;font:600 11px system-ui;cursor:pointer}.details{display:none;max-height:180px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f8fb;padding:9px;border-radius:8px;font:10px/1.4 ui-monospace,monospace;color:#475569;margin-top:10px}.note{margin:12px 0 0;color:#9aa3b3;font-size:10px}`;
      const panel = document.createElement('section');
      panel.className = 'panel';
      panel.setAttribute('aria-label', 'Remaining Time Keka attendance reader');
      panel.innerHTML = '<header class="top"><span class="brand">⌛ Remaining Time</span><span class="connection" id="connection">Reading Keka…</span><button class="close" type="button" aria-label="Close">×</button></header><div class="body"><p class="eyebrow">TODAY’S EFFECTIVE WORK TIME</p><div class="clock" id="clock">--:--:--</div><p class="sub" id="status">Reading the first Attendance Log row…</p><div class="progress"><div class="bar" id="bar"></div></div><div class="meta"><span>Effective hours (Keka)</span><strong id="worked">—</strong></div><div class="meta"><span>Required effective hours</span><strong id="required">—</strong></div><div class="meta"><span>Break taken</span><strong id="break">—</strong></div><div class="meta"><span>Gross hours</span><strong id="gross">—</strong></div><div class="meta"><span>Arrival</span><strong id="arrival">—</strong></div><div class="meta"><span>Attendance date</span><strong id="date">—</strong></div><div class="meta"><span>Estimated finish</span><strong id="finish">—</strong></div><p class="error" id="error" hidden></p><div class="actions"><button class="refresh" id="refresh" type="button">↻ Scan page again</button><button class="inspect" id="inspect" type="button">Show captured text</button></div><pre class="details" id="details"></pre><p class="note">DOM-only · Reads the visible Attendance Log · No Keka API or backend requests.</p></div>';
      (document.body || document.documentElement).appendChild(node);
      const shadow = node.shadowRoot;
      shadow.append(style, panel);
      const $ = selector => shadow.querySelector(selector);
      const state = {
        worked: null, breakMinutes: null, gross: null, arrival: '—',
        date: '—', scanText: '', error: '', lastScan: 0
      };
      const requiredMinutes = Number(settings.shiftHours) * 60;

      const visible = element => {
        if (!element?.getBoundingClientRect) return false;
        const rect = element.getBoundingClientRect();
        const css = getComputedStyle(element);
        return rect.width > 0 && rect.height > 0 && css.display !== 'none' && css.visibility !== 'hidden';
      };
      const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
      const parseDuration = value => {
        const text = clean(value).toLowerCase().replace(/\+/g, ' ');
        const hm = /(?:^|\s)(\d{1,3})\s*h\s*(\d{1,2})\s*m?(?:\s|$)/i.exec(text);
        if (hm && Number(hm[2]) < 60) return Number(hm[1]) * 60 + Number(hm[2]);
        const hoursMinutes = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\s*(\d+)?\s*(?:m|min|mins|minute|minutes)?/i.exec(text);
        if (hoursMinutes) return Math.round(Number(hoursMinutes[1]) * 60 + Number(hoursMinutes[2] || 0));
        const clock = /(?:^|\s)(\d{1,3}):(\d{2})(?:\s|$)/.exec(text);
        if (clock && Number(clock[2]) < 60) return Number(clock[1]) * 60 + Number(clock[2]);
        return null;
      };
      const fmt = minutes => minutes === null ? '—' : Math.floor(minutes / 60) + 'h ' + String(minutes % 60).padStart(2, '0') + 'm';

      const scan = () => {
        // Keka's Angular Attendance Logs component uses div rows, not table/tr.
        const rows = [...document.querySelectorAll('employee-attendance-logs .attendance-logs-row, .attendance-logs-row')]
          .filter(visible);
        const header = document.querySelector('employee-attendance-logs .card-header, .card-header');
        const headerLabels = header
          ? [...header.querySelectorAll('label')].map(label => clean(label.innerText))
          : [];
        const rowSummaries = rows.map(row => clean(row.innerText));
        state.scanText = [
          'Keka Attendance Log headers: ' + headerLabels.join(' | '),
          ...rows.slice(0, 8).map((row, index) => 'Row ' + (index + 1) + ': ' + clean(row.innerText))
        ].join('\n').slice(0, 9000);

        const todayRow = rows[0];
        if (!todayRow) {
          state.worked = state.breakMinutes = state.gross = null;
          state.error = 'Could not find a visible .attendance-logs-row. Open Me → Attendance → Logs & Requests → Attendance Log, then scan again.';
          render();
          return;
        }

        const dateCell = todayRow.querySelector('.w-250');
        const valueCells = [...todayRow.querySelectorAll('.w-50')];
        // The actual Keka DOM order is Effective Hours, Break Taken, Gross Hours, Arrival.
        const cellText = valueCells.map(cell => clean(cell.innerText));
        state.date = clean(dateCell?.innerText) || 'Today';
        state.worked = parseDuration(cellText[0] || '');
        state.breakMinutes = parseDuration(cellText[1] || '');
        state.gross = parseDuration(cellText[2] || '');
        state.arrival = cellText[3] || '—';
        state.error = state.worked === null
          ? 'The first Attendance Log row was found, but its Effective Hours value could not be parsed. Open “Show captured text” and share the output.'
          : '';
        state.lastScan = Date.now();
        render();
      };

      const render = () => {
        $('#worked').textContent = fmt(state.worked);
        $('#required').textContent = fmt(requiredMinutes);
        $('#break').textContent = fmt(state.breakMinutes);
        $('#gross').textContent = fmt(state.gross);
        $('#arrival').textContent = state.arrival;
        $('#date').textContent = state.date;
        $('#connection').textContent = state.error ? '● Check page mapping' : '● Keka data detected';
        $('#connection').classList.toggle('bad', Boolean(state.error));
        $('#error').hidden = !state.error;
        $('#error').textContent = state.error;
        if (state.worked === null) {
          $('#clock').textContent = '--:--:--';
          $('#finish').textContent = '—';
          $('#bar').style.width = '0%';
          $('#status').textContent = 'Waiting for a readable Effective Hours value.';
          return;
        }
        const remaining = Math.max(0, requiredMinutes - state.worked);
        const seconds = remaining * 60;
        $('#clock').textContent = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
        $('#bar').style.width = Math.min(100, state.worked / requiredMinutes * 100) + '%';
        // This is an estimate based on the displayed effective time and does not
        // assume Keka's value is continuously ticking between DOM updates.
        $('#finish').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(Date.now() + seconds * 1000));
        $('#status').textContent = state.date + ' · Remaining effective work time based on Keka’s displayed value.';
      };

      let observerTimer;
      const observer = new MutationObserver(() => {
        clearTimeout(observerTimer);
        observerTimer = setTimeout(scan, 500);
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true });
      const close = () => {
        clearTimeout(observerTimer);
        observer.disconnect();
        node.remove();
      };
      $('.close').addEventListener('click', close);
      $('#refresh').addEventListener('click', scan);
      $('#inspect').addEventListener('click', () => {
        const details = $('#details');
        details.style.display = details.style.display === 'block' ? 'none' : 'block';
        details.textContent = state.scanText || 'No Attendance Log content captured.';
      });
      node.__remainingTimeStop = close;
      scan();
    } catch (error) {
      alert('Remaining Time could not read this Keka page: ' + (error?.message || String(error)));
    }
  };

  return 'javascript:(' + runtime.toString() + ')(' + JSON.stringify({ shiftHours: safeShiftHours }) + ');void(0);';
}
