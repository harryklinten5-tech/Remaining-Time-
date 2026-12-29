export function createKekaBookmarklet(form) {
  const initial = JSON.stringify({
    shiftHours: Number(form.shiftHours) || 8,
    completed: form.completed || '00:00',
    startDate: form.startDate || (() => {
      const d = new Date();
      return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
    })(),
    startTime: form.startTime || '09:00',
  });

  // Keep the bookmarklet self-contained: it runs in the Keka page and does not
  // depend on this app's origin, Angular internals, or Keka's component classes.
  const runtime = function (defaults) {
    try {
      const host = location.hostname.toLowerCase();
      if (host !== 'keka.com' && !host.endsWith('.keka.com')) {
        alert('Open your Keka workspace before running the Remaining Time bookmark.');
        return;
      }

      const selector = '[data-remaining-time-keka-widget]';
      const existing = document.querySelector(selector);
      if (existing) {
        if (existing.__remainingTimeTimer) clearInterval(existing.__remainingTimeTimer);
        existing.remove();
        return;
      }

      const storageKey = 'remaining-time-keka-widget-v2';
      const today = () => {
        const d = new Date();
        return [d.getFullYear(), String(d.getMonth() + 1).padStart(2, '0'), String(d.getDate()).padStart(2, '0')].join('-');
      };

      let data = { ...defaults };
      try {
        const stored = JSON.parse(localStorage.getItem(storageKey) || 'null');
        if (stored && stored.date === today() && stored.values) data = { ...data, ...stored.values };
      } catch (_) {}

      const node = document.createElement('div');
      node.setAttribute('data-remaining-time-keka-widget', 'true');
      node.style.setProperty('all', 'initial', 'important');
      node.style.setProperty('position', 'fixed', 'important');
      node.style.setProperty('right', '18px', 'important');
      node.style.setProperty('bottom', '18px', 'important');
      node.style.setProperty('z-index', '2147483647', 'important');
      node.style.setProperty('display', 'block', 'important');
      node.style.setProperty('visibility', 'visible', 'important');
      node.style.setProperty('opacity', '1', 'important');
      node.style.setProperty('pointer-events', 'auto', 'important');

      const shadow = node.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = '*{box-sizing:border-box}.panel{width:320px;max-width:calc(100vw - 24px);color:#17213b;background:#fff;border:1px solid #e2e7f0;border-radius:16px;box-shadow:0 18px 55px #11182735;font:13px/1.45 Inter,system-ui,-apple-system,sans-serif;overflow:hidden}.top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#f7f8ff;border-bottom:1px solid #edf0f6}.brand{font-weight:800;font-size:12px}.close{border:0;background:transparent;color:#68728a;font-size:22px;cursor:pointer;line-height:1}.body{padding:14px}.eyebrow{margin:0 0 5px;color:#6d70d7;font-size:10px;font-weight:800;letter-spacing:.12em}.clock{font:600 30px/1.2 ui-monospace,SFMono-Regular,monospace;letter-spacing:-1.5px;color:#14775a;margin:4px 0}.sub{color:#748096;font-size:11px;margin:0 0 12px}.progress{height:7px;border-radius:9px;background:#edf1f6;overflow:hidden;margin:12px 0 14px}.bar{height:100%;width:0;background:#36a783;border-radius:9px;transition:width .2s}.grid{display:grid;grid-template-columns:1fr 1fr;gap:9px}.field{display:grid;gap:4px;color:#536078;font-size:10px;font-weight:700}.field input,.field select{width:100%;min-width:0;height:34px;border:1px solid #dce2ed;border-radius:8px;padding:0 8px;background:#fbfcff;color:#17213b;font:12px system-ui}.meta{display:flex;justify-content:space-between;gap:12px;padding-top:10px;margin-top:10px;border-top:1px solid #edf0f5;color:#69758a;font-size:11px}.meta strong{color:#293650;font-weight:700}.note{margin:12px 0 0;color:#9aa3b3;font-size:10px}';
      const panel = document.createElement('section');
      panel.className = 'panel';
      panel.setAttribute('aria-label', 'Remaining Time widget');
      panel.innerHTML = '<header class="top"><span class="brand">⌛ Remaining Time</span><button class="close" type="button" aria-label="Close widget">×</button></header><div class="body"><p class="eyebrow">TIME LEFT IN YOUR SHIFT</p><div class="clock" id="clock">--:--:--</div><p class="sub" id="status">Calculating your shift…</p><div class="progress"><div class="bar" id="bar"></div></div><div class="grid"><label class="field">Shift length<select id="hours"></select></label><label class="field">Already worked<input id="worked" inputmode="numeric" maxlength="6" placeholder="00:00"></label><label class="field">Start date<input id="date" type="date"></label><label class="field">Start time<input id="time" type="time"></label></div><div class="meta"><span>Estimated finish</span><strong id="finish">—</strong></div><div class="meta"><span>Completed</span><strong id="done">—</strong></div><p class="note">Stored only in this Keka browser profile. Keka attendance is not changed.</p></div>';
      shadow.append(style, panel);

      // Append as a direct body child, alongside (not inside) Keka's Angular
      // root. This keeps the widget out of Angular's managed DOM while giving
      // the browser a normal document-body containing block for fixed positioning.
      const mount = document.body || document.documentElement;
      mount.appendChild(node);

      const $ = (selector) => shadow.querySelector(selector);
      for (let i = 1; i <= 12; i += 1) {
        const option = document.createElement('option');
        option.value = String(i);
        option.textContent = i + (i === 1 ? ' hour' : ' hours');
        $('#hours').appendChild(option);
      }

      $('#hours').value = String(data.shiftHours);
      $('#worked').value = data.completed;
      $('#date').value = data.startDate;
      $('#time').value = data.startTime;

      const parseWorked = (value) => {
        const match = /^(\d{1,3}):(\d{2})$/.exec(String(value).trim());
        if (!match || Number(match[2]) > 59) return null;
        return Number(match[1]) * 60 + Number(match[2]);
      };
      const save = () => {
        try { localStorage.setItem(storageKey, JSON.stringify({ date: today(), values: data })); } catch (_) {}
      };
      const render = () => {
        const total = Number(data.shiftHours) * 60;
        const completed = parseWorked(data.completed);
        const start = new Date(String(data.startDate) + 'T' + String(data.startTime) + ':00');
        if (!Number.isFinite(total) || total < 60 || total > 720 || completed === null || completed < 0 || completed > total || !Number.isFinite(start.getTime())) {
          $('#clock').textContent = '--:--:--';
          $('#status').textContent = 'Check shift length, worked time, date and start time.';
          $('#finish').textContent = '—';
          $('#done').textContent = '—';
          $('#bar').style.width = '0%';
          return;
        }
        const end = new Date(start.getTime() + (total - completed) * 60000);
        const seconds = Math.max(0, Math.floor((end.getTime() - Date.now()) / 1000));
        const pad = (n) => String(n).padStart(2, '0');
        $('#clock').textContent = pad(Math.floor(seconds / 3600)) + ':' + pad(Math.floor((seconds % 3600) / 60)) + ':' + pad(seconds % 60);
        $('#status').textContent = seconds === 0 ? 'Your shift is complete. Time to unwind!' : 'until your estimated shift end';
        $('#finish').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(end);
        $('#done').textContent = Math.floor(completed / 60) + 'h ' + completed % 60 + 'm';
        $('#bar').style.width = Math.min(100, (completed / total) * 100) + '%';
      };
      const update = (field, value) => { data[field] = value; save(); render(); };

      $('#hours').addEventListener('change', (event) => update('shiftHours', Number(event.target.value)));
      $('#worked').addEventListener('change', (event) => {
        const value = event.target.value.trim();
        if (parseWorked(value) === null) {
          event.target.setCustomValidity('Use HH:MM, for example 07:30.');
          event.target.reportValidity();
          return;
        }
        event.target.setCustomValidity('');
        update('completed', value);
      });
      $('#date').addEventListener('change', (event) => update('startDate', event.target.value));
      $('#time').addEventListener('change', (event) => update('startTime', event.target.value));

      let timer = null;
      $('.close').addEventListener('click', () => {
        if (timer) clearInterval(timer);
        node.remove();
      });
      save();
      render();
      timer = setInterval(render, 1000);
      node.__remainingTimeTimer = timer;
    } catch (error) {
      alert('Remaining Time could not start on this Keka page: ' + (error && error.message ? error.message : String(error)));
    }
  };

  return 'javascript:(' + runtime.toString() + ')(' + initial + ');void(0);';
}
