export function createKekaBookmarklet() {
  // Read only the already-rendered Keka page. This bookmarklet deliberately
  // does not call fetch/XHR, inspect cookies, or contact any backend.
  const runtime = function () {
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
      style.textContent = '*{box-sizing:border-box}.panel{width:350px;max-width:calc(100vw - 24px);color:#17213b;background:#fff;border:1px solid #e2e7f0;border-radius:16px;box-shadow:0 18px 55px #11182735;font:13px/1.45 Inter,system-ui,-apple-system,sans-serif;overflow:hidden}.top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#f7f8ff;border-bottom:1px solid #edf0f6}.brand{font-weight:800;font-size:12px}.connection{font-size:10px;color:#18805e;font-weight:700;margin-left:auto;margin-right:10px}.connection.bad{color:#b45309}.close{border:0;background:transparent;color:#68728a;font-size:22px;cursor:pointer;line-height:1}.body{padding:14px}.eyebrow{margin:0 0 5px;color:#6d70d7;font-size:10px;font-weight:800;letter-spacing:.12em}.clock{font:600 30px/1.2 ui-monospace,SFMono-Regular,monospace;letter-spacing:-1.5px;color:#14775a;margin:4px 0}.sub{color:#748096;font-size:11px;margin:0 0 12px}.progress{height:7px;border-radius:9px;background:#edf1f6;overflow:hidden;margin:12px 0 14px}.bar{height:100%;width:0;background:#36a783;border-radius:9px}.meta{display:flex;justify-content:space-between;gap:12px;padding-top:10px;margin-top:10px;border-top:1px solid #edf0f5;color:#69758a;font-size:11px}.meta strong{color:#293650;font-weight:700;text-align:right}.error{padding:10px;border-radius:9px;background:#fff7ed;color:#9a3412;font-size:11px;overflow-wrap:anywhere}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.refresh,.inspect{border:1px solid #dce2ed;border-radius:8px;background:#fff;color:#34415a;padding:7px 10px;font:600 11px system-ui;cursor:pointer}.sync{font-size:10px;color:#98a1b1}.note{margin:12px 0 0;color:#9aa3b3;font-size:10px}.details{display:none;max-height:180px;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;background:#f7f8fb;padding:9px;border-radius:8px;font:10px/1.4 ui-monospace,monospace;color:#475569;margin-top:10px}';
      const panel = document.createElement('section');
      panel.className = 'panel';
      panel.setAttribute('aria-label', 'Remaining Time DOM reader');
      panel.innerHTML = '<header class="top"><span class="brand">⌛ Remaining Time</span><span class="connection" id="connection">Reading Keka page…</span><button class="close" type="button" aria-label="Close">×</button></header><div class="body"><p class="eyebrow">READING CURRENT KEKA PAGE</p><div class="clock" id="clock">--:--:--</div><p class="sub" id="status">Scanning visible attendance information…</p><div class="progress"><div class="bar" id="bar"></div></div><div class="meta"><span>Effective hours worked</span><strong id="worked">Not found</strong></div><div class="meta"><span>Required effective hours</span><strong id="required">Not found</strong></div><div class="meta"><span>Break taken</span><strong id="break">Not found</strong></div><div class="meta"><span>Estimated finish</span><strong id="finish">—</strong></div><p class="error" id="error" hidden></p><div class="actions"><button class="refresh" id="refresh" type="button">↻ Scan page again</button><button class="inspect" id="inspect" type="button">Show captured text</button></div><pre class="details" id="details"></pre><p class="note">DOM-only · Reads visible page content · No Keka API or backend requests.</p></div>';
      shadow.append(style, panel);
      (document.body || document.documentElement).appendChild(node);
      const $ = s => shadow.querySelector(s);
      const state = { worked: null, target: null, breakMinutes: null, liveSince: null, scanText: '', error: '', lastScan: 0 };

      const visible = el => {
        if (!el || !el.getBoundingClientRect) return false;
        const r = el.getBoundingClientRect();
        const css = getComputedStyle(el);
        return r.width > 0 && r.height > 0 && css.display !== 'none' && css.visibility !== 'hidden';
      };
      const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
      const parseDuration = value => {
        const text = clean(value).toLowerCase();
        let m = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\s*(\d+)?\s*(?:m|min|mins|minute|minutes)?/.exec(text);
        if (m) return Math.round(Number(m[1]) * 60 + Number(m[2] || 0));
        m = /(?:^|\s)(\d{1,3}):(\d{2})(?:\s|$)/.exec(text);
        if (m && Number(m[2]) < 60) return Number(m[1]) * 60 + Number(m[2]);
        m = /(\d+(?:\.\d+)?)\s*(?:h|hr|hrs|hour|hours)\b/.exec(text);
        if (m) return Math.round(Number(m[1]) * 60);
        return null;
      };
      const metric = (lines, patterns) => {
        for (let i = 0; i < lines.length; i++) {
          if (!patterns.some(re => re.test(lines[i]))) continue;
          const same = parseDuration(lines[i]);
          if (same !== null) return same;
          for (let j = i + 1; j < Math.min(lines.length, i + 3); j++) {
            const next = parseDuration(lines[j]);
            if (next !== null) return next;
          }
        }
        return null;
      };
      const scan = () => {
        const bodyText = clean(document.body?.innerText || '');
        const lines = (document.body?.innerText || '').split(/\n+/).map(clean).filter(Boolean);
        const rows = [...document.querySelectorAll('table tr,[role="row"]')]
          .filter(visible).map(row => clean(row.innerText)).filter(Boolean);
        const pageText = [...lines, ...rows].join('\n');
        state.scanText = pageText.slice(0, 9000);
        const worked = metric(lines, [/effective\s*(?:hours|time)\s*(?:worked)?/i, /total\s*effective/i, /worked\s*hours/i]);
        const target = metric(lines, [/required\s*effective/i, /shift\s*effective/i, /effective\s*duration/i, /shift\s*duration/i]);
        const breakMinutes = metric(lines, [/total\s*break/i, /break\s*duration/i, /break\s*taken/i]);
        state.worked = worked;
        state.target = target;
        state.breakMinutes = breakMinutes;
        state.liveSince = null;

        // Infer a running IN only from visible attendance table rows containing
        // an explicit IN/OUT label and a clock time. Never infer from hidden data.
        const punchRows = rows.map(text => {
          const time = text.match(/\b(?:[01]?\d|2[0-3]):[0-5]\d(?:\s?[AP]M)?\b/i);
          const kind = /\b(clock\s*in|check\s*in|\bin\b)\b/i.test(text) ? 'in'
            : /\b(clock\s*out|check\s*out|\bout\b)\b/i.test(text) ? 'out' : null;
          if (!time || !kind) return null;
          let stamp = new Date();
          const parsed = time[0].match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
          if (parsed) {
            let h = Number(parsed[1]), m = Number(parsed[2]);
            if (parsed[3]) h = (h % 12) + (/PM/i.test(parsed[3]) ? 12 : 0);
            stamp.setHours(h, m, 0, 0);
          }
          return { kind, stamp: stamp.getTime() };
        }).filter(Boolean);
        const latestIn = punchRows.filter(x => x.kind === 'in').sort((a,b) => b.stamp-a.stamp)[0];
        const latestOut = punchRows.filter(x => x.kind === 'out').sort((a,b) => b.stamp-a.stamp)[0];
        if (latestIn && (!latestOut || latestIn.stamp > latestOut.stamp) && latestIn.stamp <= Date.now()) state.liveSince = latestIn.stamp;

        state.lastScan = Date.now();
        state.error = worked === null || target === null
          ? 'Keka page is open, but the visible DOM labels for worked/required hours were not recognized yet. Use “Show captured text” to inspect what the page exposes.'
          : '';
        render();
      };
      const fmt = minutes => minutes === null ? 'Not found' : Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm';
      const render = () => {
        $('#worked').textContent = fmt(state.worked);
        $('#required').textContent = fmt(state.target);
        $('#break').textContent = fmt(state.breakMinutes);
        $('#connection').textContent = state.error ? 'DOM scan needs mapping' : '● Page data detected';
        $('#connection').classList.toggle('bad', Boolean(state.error));
        $('#error').hidden = !state.error;
        $('#error').textContent = state.error;
        if (state.worked === null || state.target === null) {
          $('#clock').textContent = '--:--:--';
          $('#finish').textContent = '—';
          $('#bar').style.width = '0%';
          $('#status').textContent = 'DOM scan: ' + document.querySelectorAll('table tr,[role="row"]').length + ' visible table rows found.';
          return;
        }
        const completed = state.worked + (state.liveSince ? Math.max(0, (Date.now() - state.liveSince) / 60000) : 0);
        const remaining = Math.max(0, state.target - completed);
        const seconds = Math.ceil(remaining * 60);
        $('#clock').textContent = [Math.floor(seconds / 3600), Math.floor(seconds % 3600 / 60), seconds % 60].map(n => String(n).padStart(2,'0')).join(':');
        $('#bar').style.width = Math.min(100, completed / state.target * 100) + '%';
        $('#finish').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(new Date(Date.now() + seconds * 1000));
        $('#status').textContent = state.liveSince ? 'Counting the visible active IN session.' : 'Calculated from values visible in the Keka page.';
      };
      let observerTimer;
      const observer = new MutationObserver(() => {
        clearTimeout(observerTimer);
        observerTimer = setTimeout(scan, 700);
      });
      observer.observe(document.body, { subtree: true, childList: true, characterData: true });
      const timer = setInterval(render, 1000);
      const close = () => {
        clearInterval(timer);
        clearTimeout(observerTimer);
        observer.disconnect();
        node.remove();
      };
      $('.close').addEventListener('click', close);
      $('#refresh').addEventListener('click', scan);
      $('#inspect').addEventListener('click', () => {
        const details = $('#details');
        details.style.display = details.style.display === 'block' ? 'none' : 'block';
        details.textContent = state.scanText || 'No visible page text captured.';
      });
      node.__remainingTimeStop = close;
      scan();
    } catch (error) {
      alert('Remaining Time could not read this Keka page: ' + (error?.message || String(error)));
    }
  };
  return 'javascript:(' + runtime.toString() + ')();void(0);';
}
