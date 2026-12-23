// Shared organization event (PUMKHAT, B91): biblehrampi.com/e/?t=<token>.
// Calls the public RPC org160_event_public_v1 with the publishable key only (the server decides what is public:
// published + not revoked + verified org + switch on). Everything from the server is set with textContent.
(() => {
  'use strict';
  const SUPABASE_URL = 'https://ugywfnycmklabxunuinl.supabase.co';
  const PUBLISHABLE_KEY = 'sb_publishable_gTlOIDFJFZXA9N7dEoil5g_IdDRamgK'; // public by design; security is server-side
  const GET_APP_URL = 'https://pumkhat.biblehrampi.com/support/'; // swap for the App Store link once PUMKHAT is listed

  const $ = (sel) => document.querySelector(sel);
  const status = $('.status'), card = $('.event'), gone = $('.unavailable');

  function unavailable() {
    status.hidden = true; card.hidden = true; gone.hidden = false;
    document.title = 'Event link not available | Bible Hrampi';
  }

  const token = new URLSearchParams(location.search).get('t') || '';
  if (!/^[0-9a-f]{64}$/.test(token)) { unavailable(); return; }

  // ---- formatting (dates are calendar dates, never shifted by the visitor's own time zone) ----
  const parseDate = (s) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || ''); return m ? new Date(Date.UTC(+m[1], +m[2] - 1, +m[3], 12)) : null; };
  const addDays = (d, n) => new Date(d.getTime() + n * 86400000);
  const sameDay = (a, b) => a.toISOString().slice(0, 10) === b.toISOString().slice(0, 10);
  const thisYear = new Date().getUTCFullYear();
  const dayText = (d) => d.toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', ...(d.getUTCFullYear() !== thisYear ? { year: 'numeric' } : {}) });
  const timeText = (t) => { const m = /^(\d{2}):(\d{2})/.exec(t || ''); if (!m) return ''; const h = +m[1]; return `${h % 12 || 12}:${m[2]} ${h < 12 ? 'AM' : 'PM'}`; };
  const zoneText = (zone, d) => {
    try { return new Intl.DateTimeFormat('en-US', { timeZone: zone, timeZoneName: 'short' }).formatToParts(d).find((p) => p.type === 'timeZoneName')?.value || ''; }
    catch { return ''; }
  };

  function whenText(e) {
    const start = parseDate(e.localDate); if (!start) return '';
    const end = parseDate(e.endDate) || start;
    if (e.allDay === true) {
      const last = addDays(end, -1); // all-day endDate is exclusive
      return (!last || last <= start ? dayText(start) : `${dayText(start)} – ${dayText(last)}`) + ' · All day';
    }
    const zone = zoneText(e.timeZone, start), st = timeText(e.startTime), et = timeText(e.endTime);
    const tail = zone ? ` ${zone}` : '';
    if (sameDay(start, end)) return `${dayText(start)} · ${st}${et ? ` – ${et}` : ''}${tail}`;
    return `${dayText(start)}, ${st} – ${dayText(end)}, ${et}${tail}`;
  }

  function show(e) {
    const text = (v) => (typeof v === 'string' ? v.trim() : '');
    if (!text(e.title)) { unavailable(); return; }
    $('[data-field="org"]').textContent = text(e.organizationName) || 'A PUMKHAT organization';
    $('[data-field="title"]').textContent = text(e.title);
    $('[data-field="when"]').textContent = whenText(e) || 'Date to be announced';
    const place = text(e.location);
    if (place) $('[data-field="place"]').textContent = place; else $('.place-row').hidden = true;
    $('[data-field="open"]').href = `pumkhat://org-event?token=${encodeURIComponent(token)}`;
    $('[data-field="get"]').href = GET_APP_URL;
    document.title = `${text(e.title)} | Bible Hrampi`;
    status.hidden = true; gone.hidden = true; card.hidden = false;
  }

  const ctl = new AbortController(); const timer = setTimeout(() => ctl.abort(), 12000);
  fetch(`${SUPABASE_URL}/rest/v1/rpc/org160_event_public_v1`, {
    method: 'POST', signal: ctl.signal, referrerPolicy: 'no-referrer', credentials: 'omit',
    headers: { apikey: PUBLISHABLE_KEY, 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ target_token: token }),
  })
    .then((r) => (r.ok ? r.json() : null))
    .then((data) => { if (data && data.found === true) show(data); else unavailable(); })
    .catch(() => unavailable()) // one neutral message for missing, revoked, switched off or unreachable
    .finally(() => clearTimeout(timer));
})();
