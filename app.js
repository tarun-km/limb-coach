// LimbCoach v1 slice. Plain JavaScript, no build step, no network needed after first load.
// Storage: localStorage only. No account, no analytics, nothing leaves the device.
(function () {
  'use strict';

  const KEY = { lang: 'lc.lang', done: 'lc.done', reminder: 'lc.reminder', reminderFired: 'lc.reminderFired' };
  const UI_LANGS = ['en', 'mr', 'hi', 'ta', 'bn'];
  let content = null;
  let lang = localStorage.getItem(KEY.lang) || 'en';
  let mirrorTimer = null;
  let mirrorLeft = 0;
  let mirrorStream = null;

  const $ = (sel) => document.querySelector(sel);
  const el = (tag, attrs = {}, text) => {
    const n = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => (k in n ? (n[k] = v) : n.setAttribute(k, v)));
    if (text !== undefined) n.textContent = text;
    return n;
  };
  const pick = (obj, l) => (obj && (obj[l] || obj.en)) || '';
  const todayKey = () => new Date().toISOString().slice(0, 10);

  // ---------- storage helpers ----------
  function readDone() {
    try { return JSON.parse(localStorage.getItem(KEY.done)) || {}; } catch (e) { return {}; }
  }
  function writeDone(map) { localStorage.setItem(KEY.done, JSON.stringify(map)); }
  function markDone(item) {
    const map = readDone();
    const day = todayKey();
    map[day] = map[day] || [];
    if (!map[day].includes(item)) map[day].push(item);
    writeDone(map);
  }
  function unmarkDone(item) {
    const map = readDone();
    const day = todayKey();
    map[day] = (map[day] || []).filter((x) => x !== item);
    writeDone(map);
  }
  function streak() {
    const map = readDone();
    let n = 0;
    const d = new Date();
    // Count back from today; today counts only once something is done.
    if (!(map[todayKey()] || []).length) d.setDate(d.getDate() - 1);
    for (;;) {
      const key = d.toISOString().slice(0, 10);
      if (!(map[key] || []).length) break;
      n++;
      d.setDate(d.getDate() - 1);
    }
    return n;
  }

  // ---------- views ----------
  function show(view) {
    document.querySelectorAll('.view').forEach((s) => s.classList.toggle('active', s.id === 'view-' + view));
    document.querySelectorAll('.tab').forEach((b) => b.classList.toggle('active', b.dataset.view === view));
    window.scrollTo(0, 0);
  }

  function renderLanguages() {
    const select = $('#lang');
    select.innerHTML = '';
    UI_LANGS.forEach((code) => {
      const info = content.languages[code];
      if (!info) return;
      const opt = el('option', { value: code }, info.ready ? info.name : info.name + ' (soon)');
      opt.disabled = !info.ready;
      select.appendChild(opt);
    });
    select.value = content.languages[lang] && content.languages[lang].ready ? lang : 'en';
    lang = select.value;
    $('#draft-notice').textContent = content.status;
  }

  function renderLessons() {
    const box = $('#view-lessons');
    box.innerHTML = '';
    box.appendChild(el('h2', {}, 'Lessons'));
    box.appendChild(el('p', {}, 'Each lesson is about one minute. Read the steps, or tap Listen.'));
    content.lessons.forEach((lesson) => {
      const b = el('button', { className: 'card' });
      b.appendChild(el('span', { className: 'icon', 'aria-hidden': 'true' }, lesson.icon));
      const txt = el('span');
      txt.appendChild(el('strong', {}, pick(lesson.title, lang)));
      txt.appendChild(el('span', { className: 'meta' }, lesson.duration_seconds + ' sec'));
      b.appendChild(txt);
      b.addEventListener('click', () => openLesson(lesson.id));
      box.appendChild(b);
    });
  }

  function openLesson(id) {
    const lesson = content.lessons.find((l) => l.id === id);
    if (!lesson) return;
    const box = $('#view-lesson');
    box.innerHTML = '';
    box.appendChild(el('button', { className: 'btn secondary no-print', onclick: () => show('lessons') }, '← Back'));
    box.appendChild(el('h2', {}, lesson.icon + ' ' + pick(lesson.title, lang)));

    const steps = (lesson.steps[lang] && lesson.steps[lang].length) ? lesson.steps[lang] : lesson.steps.en;
    const ol = el('ol', { className: 'steps' });
    steps.forEach((s) => ol.appendChild(el('li', {}, s)));
    box.appendChild(ol);

    if (lesson.video) {
      box.appendChild(el('video', { controls: true, src: lesson.video, style: 'width:100%' }));
    } else {
      box.appendChild(el('div', { className: 'placeholder' },
        'Video will appear here after clinician sign-off.'));
    }

    const listen = el('button', { className: 'btn', onclick: () => speak(steps.join('. ')) }, '🔊 Listen');
    listen.disabled = !('speechSynthesis' in window);
    box.appendChild(listen);
    box.appendChild(el('button', { className: 'btn', onclick: () => {
      markDone(lesson.id); alert('Saved for today.');
    } }, 'I practised this today'));
    box.appendChild(el('button', { className: 'btn secondary', onclick: () => shareWhatsApp(lesson, steps) }, 'Share on WhatsApp'));
    show('lesson');
  }

  function speak(text) {
    if (!('speechSynthesis' in window)) return;
    const u = new SpeechSynthesisUtterance(text);
    const bcp = { mr: 'mr-IN', hi: 'hi-IN', ta: 'ta-IN', bn: 'bn-IN', en: 'en-IN' }[lang] || 'en-IN';
    u.lang = bcp;
    // Voice-over depends on voices installed on the device. Without one, the text still shows.
    speechSynthesis.cancel();
    speechSynthesis.speak(u);
  }

  function shareWhatsApp(lesson, steps) {
    const text = pick(lesson.title, lang) + '\n\n' + steps.map((s, i) => (i + 1) + '. ' + s).join('\n') +
      '\n\n(LimbCoach draft. Follow your clinic\'s advice.)';
    // Opens WhatsApp's own share screen. The app itself sends nothing.
    window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  }

  // ---------- mirror practice ----------
  function renderMirror() {
    const box = $('#view-mirror');
    const m = content.mirror_therapy;
    box.innerHTML = '';
    box.appendChild(el('h2', {}, pick(m.title, lang)));
    const ol = el('ol', { className: 'steps' });
    (m.steps[lang] || m.steps.en).forEach((s) => ol.appendChild(el('li', {}, s)));
    box.appendChild(ol);

    const wrap = el('div', { className: 'mirror-wrap off', id: 'mirror-wrap' });
    const video = el('video', { id: 'mirror-video', autoplay: true, playsInline: true, muted: true });
    wrap.appendChild(video);
    box.appendChild(wrap);

    const field = el('div', { className: 'field' });
    const sel = el('select', { id: 'mirror-min' });
    [3, 5, 10, 15].forEach((n) => sel.appendChild(el('option', { value: n }, n + ' min')));
    sel.value = String(m.default_minutes);
    field.appendChild(el('label', {}, 'Length '));
    field.appendChild(sel);
    box.appendChild(field);

    const display = el('div', { className: 'timer', id: 'mirror-display' }, fmt(Number(sel.value) * 60));
    box.appendChild(display);

    box.appendChild(el('button', { className: 'btn', id: 'mirror-start' }, 'Start'));
    box.appendChild(el('button', { className: 'btn secondary', id: 'mirror-reset' }, 'Reset'));
    box.appendChild(el('button', { className: 'btn secondary', id: 'mirror-cam' }, 'Use front camera'));
    box.appendChild(el('p', { className: 'meta' },
      'Camera is optional. It stays on this device and is not saved or sent.'));

    sel.addEventListener('change', () => { display.textContent = fmt(Number(sel.value) * 60); });
    $('#mirror-start').addEventListener('click', () => startMirror(Number(sel.value) * 60));
    $('#mirror-reset').addEventListener('click', () => resetMirror(Number(sel.value) * 60));
    $('#mirror-cam').addEventListener('click', toggleCamera);
  }

  function fmt(s) {
    const m = Math.floor(s / 60), r = s % 60;
    return String(m).padStart(2, '0') + ':' + String(r).padStart(2, '0');
  }

  function startMirror(total) {
    if (mirrorTimer) return;
    if (mirrorLeft <= 0) mirrorLeft = total;
    $('#mirror-start').textContent = 'Running…';
    mirrorTimer = setInterval(() => {
      mirrorLeft--;
      $('#mirror-display').textContent = fmt(mirrorLeft);
      if (mirrorLeft <= 0) {
        clearInterval(mirrorTimer); mirrorTimer = null;
        $('#mirror-start').textContent = 'Start';
        markDone('mirror');
        alert('Mirror practice done. Saved for today.');
      }
    }, 1000);
  }

  function resetMirror(total) {
    clearInterval(mirrorTimer); mirrorTimer = null; mirrorLeft = 0;
    $('#mirror-start').textContent = 'Start';
    $('#mirror-display').textContent = fmt(total);
  }

  async function toggleCamera() {
    const wrap = $('#mirror-wrap');
    const video = $('#mirror-video');
    if (mirrorStream) {
      mirrorStream.getTracks().forEach((t) => t.stop());
      mirrorStream = null; video.srcObject = null; wrap.classList.add('off');
      $('#mirror-cam').textContent = 'Use front camera';
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      alert('Camera is not available on this device. Use the timer alone.');
      return;
    }
    try {
      mirrorStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
      video.srcObject = mirrorStream;
      wrap.classList.remove('off');
      $('#mirror-cam').textContent = 'Turn camera off';
    } catch (e) {
      alert('Camera permission was not given. Use the timer alone.');
    }
  }

  // ---------- today: plan, streak, reminder ----------
  function renderToday() {
    const box = $('#view-today');
    box.innerHTML = '';
    box.appendChild(el('h2', {}, "Today's practice"));
    box.appendChild(el('p', { className: 'streak' }, 'Streak: ' + streak() + ' day(s)'));

    const done = (readDone()[todayKey()] || []);
    const items = content.lessons.map((l) => ({ id: l.id, label: pick(l.title, lang) }))
      .concat([{ id: 'mirror', label: pick(content.mirror_therapy.title, lang) }]);
    items.forEach((it) => {
      const row = el('label', { className: 'check' });
      const cb = el('input', { type: 'checkbox', checked: done.includes(it.id) });
      cb.addEventListener('change', () => { cb.checked ? markDone(it.id) : unmarkDone(it.id); renderToday(); });
      row.appendChild(cb);
      row.appendChild(el('span', {}, it.label));
      box.appendChild(row);
    });

    box.appendChild(el('h2', {}, 'Reminder'));
    const rem = localStorage.getItem(KEY.reminder) || '';
    const field = el('div', { className: 'field' });
    const time = el('input', { type: 'time', value: rem || '18:00' });
    const save = el('button', { className: 'btn' }, rem ? 'Update reminder' : 'Set reminder');
    save.addEventListener('click', async () => {
      if ('Notification' in window && Notification.permission !== 'granted') {
        const p = await Notification.requestPermission();
        if (p !== 'granted') { alert('Notifications are off. You can still use the plan.'); }
      }
      localStorage.setItem(KEY.reminder, time.value);
      alert('Reminder set for ' + time.value + '. It shows while LimbCoach is open in the browser.');
      renderToday();
    });
    field.appendChild(time); field.appendChild(save);
    box.appendChild(field);
    if (rem) {
      box.appendChild(el('button', { className: 'btn secondary', onclick: () => {
        localStorage.removeItem(KEY.reminder); renderToday();
      } }, 'Turn reminder off'));
    }
  }

  function checkReminder() {
    const rem = localStorage.getItem(KEY.reminder);
    if (!rem) return;
    const now = new Date();
    const hhmm = String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
    const firedKey = localStorage.getItem(KEY.reminderFired);
    if (hhmm === rem && firedKey !== todayKey()) {
      localStorage.setItem(KEY.reminderFired, todayKey());
      if ('Notification' in window && Notification.permission === 'granted') {
        new Notification('LimbCoach', { body: "Time for today's practice." });
      }
    }
  }

  // ---------- printable picture sheet ----------
  function renderPrint() {
    const box = $('#view-print');
    box.innerHTML = '';
    const btn = el('button', { className: 'btn no-print', onclick: () => window.print() }, 'Print this sheet');
    box.appendChild(btn);
    box.appendChild(el('h2', { className: 'no-print' }, 'Printable picture sheet'));
    content.lessons.forEach((lesson) => {
      const sheet = el('div', { className: 'sheet' });
      sheet.appendChild(el('h3', {}, lesson.icon + ' ' + pick(lesson.title, lang)));
      sheet.appendChild(el('div', { className: 'picture-box' }, 'Clinic picture here'));
      const ol = el('ol');
      (lesson.steps[lang] && lesson.steps[lang].length ? lesson.steps[lang] : lesson.steps.en)
        .forEach((s) => ol.appendChild(el('li', {}, s)));
      sheet.appendChild(ol);
      box.appendChild(sheet);
    });
  }

  // ---------- boot ----------
  async function boot() {
    try {
      content = await (await fetch('content/lessons.json')).json();
    } catch (e) {
      $('#view-lessons').textContent = 'Could not load lessons. Open the app once with internet so it can save them.';
      show('lessons');
      return;
    }
    renderLanguages();
    renderLessons();
    renderMirror();
    renderToday();
    renderPrint();
    show('lessons');

    $('#lang').addEventListener('change', (e) => {
      lang = e.target.value;
      localStorage.setItem(KEY.lang, lang);
      renderLessons(); renderMirror(); renderToday(); renderPrint();
    });
    document.querySelectorAll('.tab').forEach((b) => b.addEventListener('click', () => {
      if (b.dataset.view === 'today') renderToday();
      show(b.dataset.view);
    }));
    setInterval(checkReminder, 30000);
    checkReminder();

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(() => { /* offline cache optional */ });
    }
  }

  boot();
})();
