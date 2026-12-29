export function createKekaBookmarklet() {
  // This runs in the user's authenticated Keka tab. The request is same-origin,
  // uses the existing Keka session, and only reads the employee's attendance summary.
  const runtime = function () {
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
        if (existing.__remainingTimeSync) clearInterval(existing.__remainingTimeSync);
        existing.remove();
        return;
      }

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
      style.textContent = '*{box-sizing:border-box}.panel{width:330px;max-width:calc(100vw - 24px);color:#17213b;background:#fff;border:1px solid #e2e7f0;border-radius:16px;box-shadow:0 18px 55px #11182735;font:13px/1.45 Inter,system-ui,-apple-system,sans-serif;overflow:hidden}.top{display:flex;align-items:center;justify-content:space-between;padding:12px 14px;background:#f7f8ff;border-bottom:1px solid #edf0f6}.brand{font-weight:800;font-size:12px}.connection{font-size:10px;color:#18805e;font-weight:700;margin-left:auto;margin-right:10px}.connection.bad{color:#b45309}.close{border:0;background:transparent;color:#68728a;font-size:22px;cursor:pointer;line-height:1}.body{padding:14px}.eyebrow{margin:0 0 5px;color:#6d70d7;font-size:10px;font-weight:800;letter-spacing:.12em}.clock{font:600 30px/1.2 ui-monospace,SFMono-Regular,monospace;letter-spacing:-1.5px;color:#14775a;margin:4px 0}.sub{color:#748096;font-size:11px;margin:0 0 12px}.progress{height:7px;border-radius:9px;background:#edf1f6;overflow:hidden;margin:12px 0 14px}.bar{height:100%;width:0;background:#36a783;border-radius:9px;transition:width .2s}.meta{display:flex;justify-content:space-between;gap:12px;padding-top:10px;margin-top:10px;border-top:1px solid #edf0f5;color:#69758a;font-size:11px}.meta strong{color:#293650;font-weight:700;text-align:right}.error{padding:10px;border-radius:9px;background:#fff7ed;color:#9a3412;font-size:11px;overflow-wrap:anywhere}.actions{display:flex;justify-content:space-between;align-items:center;margin-top:12px}.refresh{border:1px solid #dce2ed;border-radius:8px;background:#fff;color:#34415a;padding:7px 10px;font:600 11px system-ui;cursor:pointer}.sync{font-size:10px;color:#98a1b1}.note{margin:12px 0 0;color:#9aa3b3;font-size:10px}';
      const panel = document.createElement('section');
      panel.className = 'panel';
      panel.setAttribute('aria-label', 'Keka-connected Remaining Time widget');
      panel.innerHTML = '<header class="top"><span class="brand">⌛ Remaining Time</span><span class="connection" id="connection">Connecting to Keka…</span><button class="close" type="button" aria-label="Close widget">×</button></header><div class="body"><p class="eyebrow">TIME LEFT IN YOUR KEKA SHIFT</p><div class="clock" id="clock">--:--:--</div><p class="sub" id="status">Reading today’s attendance…</p><div class="progress"><div class="bar" id="bar"></div></div><div class="meta"><span>Effective hours worked</span><strong id="worked">—</strong></div><div class="meta"><span>Required effective hours</span><strong id="required">—</strong></div><div class="meta"><span>Break taken</span><strong id="break">—</strong></div><div class="meta"><span>Estimated finish</span><strong id="finish">—</strong></div><p class="error" id="error" hidden></p><div class="actions"><button class="refresh" id="refresh" type="button">↻ Refresh from Keka</button><span class="sync" id="sync">Not synced</span></div><p class="note">Read-only · Uses your signed-in Keka attendance session. Does not change attendance.</p></div>';
      shadow.append(style, panel);
      (document.body || document.documentElement).appendChild(node);

      const $ = (selector) => shadow.querySelector(selector);
      const state = { completedMinutes: 0, targetMinutes: 0, breakMinutes: 0, liveSince: null, syncedAt: null, record: null, error: '', busy: false, nonWorking: false };
      const pad = n => String(n).padStart(2, '0');
      const dateKey = () => {
        const d = new Date();
        return [d.getFullYear(), pad(d.getMonth() + 1), pad(d.getDate())].join('-');
      };
      const formatMinutes = value => {
        const minutes = Math.max(0, Math.round(value || 0));
        return Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm';
      };
      const parseHHMM = value => {
        const m = /^(\d+)h\s*(\d+)m$/i.exec(String(value || '').trim());
        return m ? Number(m[1]) * 60 + Number(m[2]) : 0;
      };
      const currentCompleted = () => {
        const liveExtra = state.liveSince ? Math.max(0, (Date.now() - state.liveSince) / 60000) : 0;
        return state.completedMinutes + liveExtra;
      };
      const render = () => {
        if (state.error) {
          $('#clock').textContent = '--:--:--';
          $('#status').textContent = 'Keka attendance could not be loaded.';
          $('#error').hidden = false;
          $('#error').textContent = state.error;
          $('#connection').textContent = 'Not connected';
          $('#connection').classList.add('bad');
          return;
        }
        $('#error').hidden = true;
        if (!state.record) return;
        $('#connection').textContent = '● Keka connected';
        $('#connection').classList.remove('bad');
        if (state.nonWorking || state.targetMinutes <= 0) {
          $('#clock').textContent = '—';
          $('#status').textContent = 'No scheduled working hours found for today.';
          $('#bar').style.width = '0%';
          $('#worked').textContent = formatMinutes(state.completedMinutes);
          $('#required').textContent = 'No shift';
          $('#break').textContent = formatMinutes(state.breakMinutes);
          $('#finish').textContent = '—';
          return;
        }
        const completed = currentCompleted();
        const remaining = Math.max(0, state.targetMinutes - completed);
        const seconds = Math.max(0, Math.ceil(remaining * 60));
        $('#clock').textContent = pad(Math.floor(seconds / 3600)) + ':' + pad(Math.floor((seconds % 3600) / 60)) + ':' + pad(seconds % 60);
        $('#status').textContent = remaining <= 0 ? 'Your required effective hours are complete.' : (state.liveSince ? 'Counting your active Keka work session.' : 'Based on your latest Keka attendance entries.');
        $('#bar').style.width = Math.min(100, completed / state.targetMinutes * 100) + '%';
        $('#worked').textContent = formatMinutes(completed);
        $('#required').textContent = formatMinutes(state.targetMinutes);
        $('#break').textContent = formatMinutes(state.breakMinutes);
        const finish = new Date(Date.now() + seconds * 1000);
        $('#finish').textContent = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(finish);
      };

      const sync = async () => {
        if (state.busy) return;
        state.busy = true;
        $('#refresh').textContent = 'Syncing…';
        try {
          const response = await fetch(location.origin + '/k/attendance/api/mytime/attendance/summary', {
            method: 'GET',
            credentials: 'same-origin',
            cache: 'no-store',
            headers: { 'Accept': 'application/json, text/plain, */*', 'X-Requested-With': 'XMLHttpRequest' }
          });
          if (!response.ok) throw new Error('Keka attendance request failed (HTTP ' + response.status + ').');
          const payload = await response.json();
          if (!payload || payload.succeeded === false || !Array.isArray(payload.data)) {
            throw new Error('Keka returned an unexpected attendance response. Reload Attendance Logs and try again.');
          }
          const today = dateKey();
          const record = payload.data.find(item => String(item.attendanceDate || '').slice(0, 10) === today);
          if (!record) throw new Error('Could not find today’s attendance record. Open Keka Attendance Logs and refresh the page.');
          const effectiveHours = Number(record.totalEffectiveHours);
          const targetHours = Number(record.shiftEffectiveDuration);
          const shiftHours = Number(record.shiftDuration);
          if (!Number.isFinite(effectiveHours)) throw new Error('Keka did not provide today’s effective-hours value.');
          const target = Number.isFinite(targetHours) && targetHours > 0 ? targetHours : shiftHours - Number(record.shiftBreakDuration || 0);
          state.completedMinutes = Math.max(0, Math.round(effectiveHours * 60));
          state.targetMinutes = Math.max(0, Math.round(target * 60));
          state.breakMinutes = Math.max(0, Math.round(Number(record.totalBreakDuration || 0) * 60));
          state.nonWorking = Boolean(record.isNonWorkingDay) || state.targetMinutes <= 0;
          state.record = record;
          state.liveSince = null;
          const logs = Array.isArray(record.timeEntries) ? record.timeEntries.filter(x => !x.isDeleted) : [];
          // Keka can append a status-4/system event after an IN event at the same
          // timestamp. Therefore the final array item is not a reliable clock state.
          // Compare the latest IN punch with the latest completed OUT pair instead.
          const inPunches = logs
            .filter(item => Number(item.punchStatus) === 0)
            .map(item => new Date(item.actualTimestamp || item.timestamp).getTime())
            .filter(stamp => Number.isFinite(stamp));
          const pairOuts = Array.isArray(record.validInOutPairs)
            ? record.validInOutPairs
                .map(pair => new Date(pair.outTime).getTime())
                .filter(stamp => Number.isFinite(stamp))
            : [];
          const fallbackOuts = logs
            .filter(item => Number(item.punchStatus) === 1)
            .map(item => new Date(item.actualTimestamp || item.timestamp).getTime())
            .filter(stamp => Number.isFinite(stamp));
          const latestIn = inPunches.length ? Math.max(...inPunches) : null;
          const allOuts = pairOuts.length ? pairOuts : fallbackOuts;
          const latestOut = allOuts.length ? Math.max(...allOuts) : null;
          if (latestIn !== null && latestIn <= Date.now() && (latestOut === null || latestIn > latestOut)) {
            state.liveSince = latestIn;
          }
          state.syncedAt = Date.now();
          state.error = '';
          $('#sync').textContent = 'Synced ' + new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(new Date(state.syncedAt));
        } catch (error) {
          state.error = error && error.message ? error.message : String(error);
        } finally {
          state.busy = false;
          $('#refresh').textContent = '↻ Refresh from Keka';
          render();
        }
      };

      let timer = setInterval(render, 1000);
      let syncTimer = setInterval(sync, 30000);
      $('.close').addEventListener('click', () => {
        clearInterval(timer);
        clearInterval(syncTimer);
        node.remove();
      });
      $('#refresh').addEventListener('click', sync);
      node.__remainingTimeTimer = timer;
      node.__remainingTimeSync = syncTimer;
      sync();
    } catch (error) {
      alert('Remaining Time could not start on this Keka page: ' + (error && error.message ? error.message : String(error)));
    }
  };
  return 'javascript:(' + runtime.toString() + ')();void(0);';
}
