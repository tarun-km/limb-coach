/* Core logic. No DOM, no network. Runs in the browser and in Node tests. */
(function (root) {
  'use strict';

  // `review` must stay 'draft' until a qualified clinician signs the lesson off (see docs/REVIEW.md).
  const LESSONS = [
    { id: 'shirt', cat: 'onehand', steps: 5, review: 'draft' },
    { id: 'eat', cat: 'onehand', steps: 4, review: 'draft' },
    { id: 'wash', cat: 'onehand', steps: 5, review: 'draft' },
    { id: 'open', cat: 'onehand', steps: 4, review: 'draft' },
    { id: 'wear', cat: 'device', steps: 5, review: 'draft' },
    { id: 'grip', cat: 'device', steps: 5, review: 'draft' },
    { id: 'help', cat: 'device', steps: 4, review: 'draft' },
    { id: 'skin', cat: 'care', steps: 5, review: 'draft' },
    { id: 'clean', cat: 'care', steps: 5, review: 'draft', needsDevice: true }
  ];
  const RATINGS = ['alone', 'help', 'notyet'];
  const FEELINGS = ['better', 'same', 'worse'];
  const MOVES = ['fist', 'turn', 'tap', 'bend'];

  const pad = (n) => String(n).padStart(2, '0');
  // Local calendar day. toISOString() would give yesterday before 5:30 am in India.
  const dayKey = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (key, n) => {
    const [y, m, d] = key.split('-').map(Number);
    return dayKey(new Date(y, m - 1, d + n));
  };

  const emptyState = () => ({
    v: 1,
    profile: { lang: null, side: null, device: null, mirrorOk: false, mirrorMin: 5, text: 'normal', speak: true, clinic: '' },
    log: []
  });

  // Accept only known values, so a damaged or old save can never break the app.
  function clean(raw) {
    const s = emptyState();
    if (!raw || typeof raw !== 'object') return s;
    const p = raw.profile || {};
    const one = (v, list, dflt) => (list.includes(v) ? v : dflt);
    s.profile.lang = one(p.lang, ['en', 'mr', 'hi', 'ta', 'bn'], null);
    s.profile.side = one(p.side, ['left', 'right'], null);
    s.profile.device = one(p.device, [true, false], null);
    s.profile.mirrorOk = p.mirrorOk === true;
    s.profile.mirrorMin = one(p.mirrorMin, [3, 5, 10], 5);
    s.profile.text = one(p.text, ['normal', 'large', 'xl'], 'normal');
    s.profile.speak = p.speak !== false;
    s.profile.clinic = phone(p.clinic);
    const ids = LESSONS.map((l) => l.id);
    s.log = (Array.isArray(raw.log) ? raw.log : []).filter((e) => e && /^\d{4}-\d{2}-\d{2}$/.test(e.d) &&
      ((ids.includes(e.id) && RATINGS.includes(e.r)) || (e.id === 'mirror' && FEELINGS.includes(e.r))))
      .map((e) => ({ d: e.d, id: e.id, r: e.r }));
    return s;
  }

  const phone = (v) => String(v || '').replace(/[^\d+]/g, '').slice(0, 15);
  const ready = (p) => !!(p.lang && p.side && p.device !== null);
  const lessonsFor = (p) => LESSONS.filter((l) => p.device || (l.cat !== 'device' && !l.needsDevice));

  // Latest answer for a lesson, optionally only from days before `before`.
  function levelOf(log, id, before) {
    let level = 'new', day = '';
    log.forEach((e) => { if (e.id === id && (!before || e.d < before) && e.d >= day) { level = e.r; day = e.d; } });
    return { level, day };
  }

  // Today's list: skin care every day, two lessons, and mirror practice once the clinic has agreed.
  // Lessons still being learned come first, then new ones, then the ones done longest ago.
  // It looks only at earlier days, so the list does not change while today's items are ticked off.
  function planFor(profile, log, today) {
    const rank = { notyet: 0, help: 1, new: 2, alone: 3 };
    const picked = lessonsFor(profile).filter((l) => l.id !== 'skin')
      .map((l, i) => ({ id: l.id, i, ...levelOf(log, l.id, today) }))
      .sort((a, b) => rank[a.level] - rank[b.level] || (a.day < b.day ? -1 : a.day > b.day ? 1 : 0) || a.i - b.i)
      .slice(0, 2).map((x) => x.id);
    const ids = picked.concat('skin', profile.mirrorOk ? 'mirror' : []);
    return ids.map((id) => ({ id, done: log.some((e) => e.id === id && e.d === today) }));
  }

  // One entry per lesson per day: a second answer on the same day replaces the first.
  function record(state, id, r, today) {
    const log = state.log.filter((e) => !(e.id === id && e.d === today)).concat({ d: today, id, r });
    const profile = { ...state.profile };
    if (id === 'mirror' && r === 'worse') profile.mirrorOk = false; // ask the clinic again
    return { ...state, profile, log };
  }

  // Last 28 days, oldest first.
  function last28(log, today) {
    const days = new Set(log.map((e) => e.d));
    return Array.from({ length: 28 }, (_, i) => { const d = addDays(today, i - 27); return { d, on: days.has(d) }; });
  }

  // Mirror session: settle, then short movements with rests, then a final rest. Seconds always add up.
  function mirrorPlan(minutes) {
    const total = minutes * 60, out = [{ move: 'settle', secs: 15 }];
    let left = total - 15 - 15, i = 0;
    while (left > 0) {
      const secs = left < 45 ? left : 30;
      out.push({ move: MOVES[i % MOVES.length], secs });
      left -= secs; i++;
      if (i % 4 === 0 && left >= 45) { out.push({ move: 'rest', secs: 15 }); left -= 15; }
    }
    out.push({ move: 'rest', secs: 15 });
    return out;
  }
  function mirrorAt(plan, elapsed) {
    let start = 0;
    for (let i = 0; i < plan.length; i++) {
      if (elapsed < start + plan[i].secs) return { i, move: plan[i].move, into: elapsed - start };
      start += plan[i].secs;
    }
    return { i: plan.length, move: 'end', into: 0 };
  }
  const clock = (s) => Math.floor(s / 60) + ':' + pad(Math.floor(s % 60));

  // The self-view is shown like a mirror: your left is on the left of the screen.
  // The camera's raw frame is the other way round, so the good hand's half is on the opposite side of it.
  // Returns the half of the raw frame to copy, and which screen half needs an extra flip.
  function mirrorHalf(affected, width) {
    const w = Math.floor(width / 2);
    return affected === 'right' ? { sx: width - w, sw: w, good: 'left' } : { sx: 0, sw: w, good: 'right' };
  }

  // Calendar file with a daily alarm. Works in any calendar app, offline.
  function reminderIcs(hour, title, today) {
    const d = today.replace(/-/g, ''), esc = title.replace(/([\\;,])/g, '\\$1');
    return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//LimbCoach//EN', 'BEGIN:VEVENT', 'UID:limbcoach-daily@local',
      'DTSTAMP:' + d + 'T000000Z', 'DTSTART:' + d + 'T' + pad(hour) + '0000', 'DURATION:PT15M', 'RRULE:FREQ=DAILY',
      'SUMMARY:' + esc, 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:' + esc, 'TRIGGER:PT0M', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
  }

  // Invented person, for demos and screenshots only.
  function demoState(today, lang) {
    const s = emptyState();
    Object.assign(s.profile, { lang: lang || 'en', side: 'right', device: true, mirrorOk: true });
    const add = (ago, id, r) => s.log.push({ d: addDays(today, -ago), id, r });
    [24, 23, 21, 20, 18, 17, 16, 14, 13, 11, 10, 9, 7, 6, 4, 3, 2, 1].forEach((ago) => add(ago, 'skin', 'alone'));
    add(24, 'shirt', 'notyet'); add(21, 'shirt', 'help'); add(17, 'shirt', 'help'); add(9, 'shirt', 'alone');
    add(23, 'eat', 'help'); add(14, 'eat', 'alone'); add(20, 'wash', 'help'); add(7, 'wash', 'alone');
    add(13, 'wear', 'help'); add(4, 'wear', 'alone'); add(6, 'grip', 'notyet'); add(2, 'grip', 'help');
    add(11, 'mirror', 'same'); add(6, 'mirror', 'better'); add(3, 'mirror', 'better');
    add(0, 'skin', 'alone');
    return s;
  }

  const fill = (text, vars) => text.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m));

  const api = { LESSONS, RATINGS, FEELINGS, MOVES, dayKey, addDays, emptyState, clean, phone, ready, lessonsFor, levelOf,
    planFor, record, last28, mirrorPlan, mirrorAt, clock, mirrorHalf, reminderIcs, demoState, fill };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LC_CORE = api;
})(this);
