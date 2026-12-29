import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createKekaBookmarklet } from './kekaBookmarklet.js';

const KEY = 'shift-tracker-v1';
const dateKey = (date = new Date()) => [date.getFullYear(), String(date.getMonth() + 1).padStart(2, '0'), String(date.getDate()).padStart(2, '0')].join('-');
const currentDefaults = () => {
  const now = new Date();
  return { shiftHours: '8', completed: '00:00', startDate: dateKey(now), startTime: String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0') };
};
const DEFAULTS = currentDefaults();

function loadToday() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (saved?.date === dateKey()) return { ...DEFAULTS, ...saved.values };
    localStorage.removeItem(KEY);
  } catch { localStorage.removeItem(KEY); }
  return DEFAULTS;
}

function TimeEntry({ value, onChange }) {
  return <input type="time" step="60" value={value} onChange={event => onChange(event.target.value)} />;
}

function WorkedTimeEntry({ value, onChange }) {
  const inputRef = useRef(null);
  const pendingCaret = useRef(null);
  const [caretVersion, setCaretVersion] = useState(0);

  useLayoutEffect(() => {
    if (pendingCaret.current === null || !inputRef.current) return;
    inputRef.current.setSelectionRange(pendingCaret.current, pendingCaret.current);
    pendingCaret.current = null;
  }, [value, caretVersion]);

  function handleChange(event) {
    const input = event.currentTarget;
    const beforeCaret = input.value.slice(0, input.selectionStart ?? input.value.length);
    const digitsBeforeCaret = beforeCaret.replace(/\D/g, '').length;
    const digits = input.value.replace(/\D/g, '').slice(0, 4);
    const formatted = digits.length > 2
      ? `${digits.slice(0, 2)}:${digits.slice(2)}`
      : digits.length === 2
        ? `${digits}:`
        : digits;

    // Count typed digits rather than characters so deleting the colon never
    // traps the caret or prevents the next digit from being entered.
    pendingCaret.current = digitsBeforeCaret + (digitsBeforeCaret >= 2 && digits.length >= 2 ? 1 : 0);
    setCaretVersion(version => version + 1);
    onChange(formatted);
  }

  return <div className="worked-time-entry">
    <input
      ref={inputRef}
      type="text"
      inputMode="numeric"
      autoComplete="off"
      aria-label="Time already worked, hours and minutes"
      placeholder="HH:MM"
      maxLength={5}
      value={value}
      onChange={handleChange}
    />
    <output className="time-preview" aria-live="polite">
      Preview: {/^\d{2}:\d{2}$/.test(value) ? value : value || '00:00'}
    </output>
  </div>;
}

function durationMinutes(value) {
  const match = /^\s*(\d{1,3})\s*[:.]\s*(\d{1,2})\s*$/.exec(value);
  if (!match || Number(match[2]) > 59) throw new Error('Enter completed time as HH:MM, with minutes from 00 to 59.');
  return Number(match[1]) * 60 + Number(match[2]);
}

function parseClock(value) {
  const match = /^\s*(\d{1,2}):(\d{2})\s*(AM|PM)?\s*$/i.exec(value);
  if (!match) throw new Error('Enter a time like 2:30 PM or 14:30.');
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();
  if (minute > 59) throw new Error('Minutes must be between 00 and 59.');
  if (meridiem) {
    if (hour < 1 || hour > 12) throw new Error('For AM/PM times, enter an hour from 1 to 12.');
    hour = (hour % 12) + (meridiem === 'PM' ? 12 : 0);
  } else if (hour > 23) {
    throw new Error('For 24-hour time, enter an hour from 00 to 23.');
  }
  return { hour, minute };
}

function duration(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map(n => String(n).padStart(2, '0')).join(':');
}

function formatTime(date, hour12) {
  return new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit', hour12 }).format(date);
}

export default function App() {
  const [form, setForm] = useState(loadToday);
  const [now, setNow] = useState(Date.now());
  const [message, setMessage] = useState('');
  const [saved, setSaved] = useState(false);
  const [showKekaSetup, setShowKekaSetup] = useState(false);
  const [bookmarkletCopied, setBookmarkletCopied] = useState(false);
  const bookmarkletAnchorRef = useRef(null);
  const bookmarklet = useMemo(() => createKekaBookmarklet(form), [form]);
  useEffect(() => {
    // React 19 sanitizes javascript: URLs passed through JSX props. Set the
    // bookmarklet URL directly on the DOM node so browsers can drag it as a bookmark.
    if (bookmarkletAnchorRef.current) bookmarkletAnchorRef.current.setAttribute('href', bookmarklet);
  }, [bookmarklet, showKekaSetup]);
  useEffect(() => {
    const tick = () => {
      setNow(Date.now());
      try {
        const stored = JSON.parse(localStorage.getItem(KEY) || 'null');
        if (stored?.date && stored.date !== dateKey()) {
          localStorage.removeItem(KEY);
          setForm(DEFAULTS);
          setSaved(false);
        }
      } catch { localStorage.removeItem(KEY); }
    };
    const timer = window.setInterval(tick, 1000);
    window.addEventListener('focus', tick);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', tick); };
  }, []);

  const result = useMemo(() => {
    try {
      const total = Number(form.shiftHours) * 60;
      if (!Number.isInteger(total) || total < 60 || total > 720) throw new Error('Select a shift length from 1 to 12 hours.');
      const completed = durationMinutes(form.completed);
      const remaining = Math.max(0, total - completed);
      let start;
      if (!form.startDate && !form.startTime) {
        start = new Date(now);
      } else {
        if (!form.startDate || !form.startTime) throw new Error('Enter both the counting start date and time.');
        const { hour, minute } = parseClock(form.startTime);
        const [year, month, day] = form.startDate.split('-').map(Number);
        start = new Date(year, month - 1, day, hour, minute, 0, 0);
        if (Number.isNaN(start.getTime()) || start.getFullYear() !== year || start.getMonth() !== month - 1 || start.getDate() !== day) {
          throw new Error('Choose a valid start date.');
        }
      }
      const end = new Date(start.getTime() + remaining * 60000);
      return { remaining, completed, end, seconds: Math.max(0, Math.floor((end.getTime() - now) / 1000)) };
    } catch (error) { return { error: error.message }; }
  }, [form, now]);

  const shiftComplete = !result.error && result.seconds === 0;

  useEffect(() => {
    if (result.error) { setSaved(false); return; }
    if (JSON.stringify(form) === JSON.stringify(DEFAULTS)) {
      localStorage.removeItem(KEY);
      setSaved(false);
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify({ date: dateKey(), values: form }));
      setSaved(true);
    } catch { setSaved(false); }
  }, [form, result.error]);

  const update = (key, value) => { setForm(current => ({ ...current, [key]: value })); setSaved(false); setMessage(''); };
  const save = event => {
    event.preventDefault();
    if (result.error) { setMessage(result.error); return; }
    localStorage.setItem(KEY, JSON.stringify({ date: dateKey(), values: form }));
    setSaved(true);
    setMessage('');
  };
  const reset = () => { localStorage.removeItem(KEY); setForm(DEFAULTS); setSaved(false); setMessage(''); };
  const copyBookmarklet = async () => {
    try {
      await navigator.clipboard.writeText(bookmarklet);
      setBookmarkletCopied(true);
    } catch {
      const field = document.createElement('textarea');
      field.value = bookmarklet;
      field.style.position = 'fixed';
      field.style.opacity = '0';
      document.body.appendChild(field);
      field.select();
      const copied = document.execCommand('copy');
      field.remove();
      setBookmarkletCopied(copied);
    }
  };

  return <main className="page">
    <section className="card">
      <header className="header">
        <div className="logo">⌛</div>
        <p className="eyebrow">WORKDAY COMPANION</p>
        <h1>Shift tracker</h1>
        <p className="subtitle">Know exactly how much of your workday is left.</p>
        <span className="date">{new Intl.DateTimeFormat(undefined, { dateStyle: 'full' }).format(new Date(now))}</span>
      </header>
      <form onSubmit={save}>
        <label>Total shift length
          <select value={form.shiftHours} onChange={e => update('shiftHours', e.target.value)}>
            {Array.from({ length: 12 }, (_, i) => i + 1).map(n => <option key={n} value={String(n)}>{n} {n === 1 ? 'hour' : 'hours'}</option>)}
          </select>
        </label>
        <label>Time already worked <small>(hours:minutes)</small>
          <WorkedTimeEntry value={form.completed} onChange={value => update('completed', value)} />
          <small>Enter hours and minutes in 24-hour style (for example, 08:30). No AM/PM needed.</small>
        </label>
        <label>Counting start date <small>(optional)</small>
          <input type="date" value={form.startDate} onChange={e => update('startDate', e.target.value)} />
        </label>
        <label>Counting start time <small>(optional)</small>
          <TimeEntry value={form.startTime} onChange={value => update('startTime', value)} />
          <small>Use the same time picker as “Time already worked.” AM/PM appears when your device/browser uses a 12-hour clock. The date and time default to today and now; change either if needed.</small>
        </label>
        {message && <p className="error" role="alert">{message}</p>}
        {result.error && !message && <p className="hint">{result.error}</p>}
        <div className="buttons"><button className="primary" type="submit">Save today’s entry</button><button className="secondary" type="button" onClick={reset}>Reset</button></div>
        <p className="privacy">{saved ? 'Saved on this device. It expires at local midnight.' : 'Saved entries stay on this device for today and expire at local midnight.'}</p>
      </form>
      <section className="result" aria-live="polite">
        <p className="eyebrow">TIME REMAINING</p>
        <h2>{result.error ? '--:--:--' : duration(result.seconds)}</h2>
        <p>until your estimated shift end</p>
        <div><span>Estimated end (12-hour)</span><strong>{result.error ? '—' : formatTime(result.end, true)}</strong></div>
        <div><span>Estimated end (24-hour)</span><strong>{result.error ? '—' : formatTime(result.end, false)}</strong></div>
        <div><span>Completed</span><strong>{result.error ? '—' : Math.floor(result.completed / 60) + 'h ' + result.completed % 60 + 'm'}</strong></div>
      </section>
      <section className="keka-integration">
        <div className="keka-copy">
          <span className="keka-icon" aria-hidden="true">↗</span>
          <div><strong>Use Remaining Time inside Keka</strong><p>Add a bookmark that reads the attendance information already visible on your Keka page and calculates your remaining effective work time.</p></div>
        </div>
        <button className="keka-button" type="button" onClick={() => { setShowKekaSetup(true); setBookmarkletCopied(false); }}>Add Keka bookmark</button>
      </section>
      {shiftComplete && <section className="celebration" aria-live="polite" aria-label="Shift complete">
        <p className="eyebrow">SHIFT COMPLETE</p>
        <h2>Great work today!</h2>
        <p>You’ve earned your time to unwind.</p>
      </section>}
      {showKekaSetup && <div className="keka-modal-backdrop" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget) setShowKekaSetup(false); }}>
        <section className="keka-modal" role="dialog" aria-modal="true" aria-labelledby="keka-modal-title">
          <button className="keka-modal-close" type="button" aria-label="Close" onClick={() => setShowKekaSetup(false)}>×</button>
          <p className="eyebrow">BROWSER BOOKMARKLET</p>
          <h2 id="keka-modal-title">Add Remaining Time to Keka</h2>
          <p className="keka-modal-intro">This version reads the visible content of your open Keka Attendance Logs page. It does not call Keka APIs or send attendance data to a backend.</p>
          <button className="primary keka-copy-button" type="button" onClick={copyBookmarklet}>{bookmarkletCopied ? 'Bookmarklet copied' : 'Copy Keka bookmarklet'}</button>
          <textarea
            aria-label="Keka bookmarklet code"
            readOnly
            value={bookmarklet}
            onFocus={event => event.currentTarget.select()}
            rows={3}
            style={{ width: '100%', marginTop: '10px', resize: 'vertical', fontSize: '11px' }}
          />
          <ol className="keka-steps">
            <li>Open your browser’s bookmark manager and create a new bookmark named <strong>Remaining Time</strong>.</li>
            <li>Paste the copied code into the bookmark’s <strong>URL / address</strong> field. Do not paste it into the browser address bar.</li>
            <li>Check that the saved URL starts with <code>javascript:</code>. If the browser removes that prefix, edit the bookmark URL and add it back, then save.</li>
            <li>Open <a href="https://heaptrace.keka.com/#/me/attendance/logs" target="_blank" rel="noreferrer">Keka Attendance Logs</a> and click the saved bookmark.</li>
          </ol>
          <div className="keka-mobile-fallback">
            <small>On Chrome for Android, first save any normal bookmark, then edit that bookmark and replace its URL with the copied code. If Chrome strips <code>javascript:</code>, the bookmarklet cannot run in that browser; we’ll switch to a Chrome extension.</small>
          </div>
          <p className="keka-security-note"><strong>Privacy:</strong> The bookmark reads the visible Attendance Log row in your current Keka tab (Effective Hours, Break Taken, Gross Hours and Arrival). It does not make network requests, read cookies, send attendance data to a server or modify Keka.</p>
          <p className="keka-security-note">After this update, delete any older “Remaining Time” bookmark and create a fresh one. Saved bookmarks contain their own copy of the code and do not update automatically when this app changes.</p>
        </section>
      </div>}
    </section>
    {shiftComplete && <div className="confetti" aria-hidden="true">{Array.from({ length: 32 }, (_, i) => <span key={i} style={{ '--i': i }} />)}</div>}
    <footer>Local-first · No account required · Your time stays private</footer>
  </main>;
}
