/* Screens. Plain JavaScript, no build step. State lives only in this browser's localStorage. */
(function () {
  'use strict';
  const { LANGS, TEXT } = window.LC_STRINGS;
  const C = window.LC_CORE, A = window.LC_ART;
  const KEY = 'limbcoach.v1';
  const query = new URLSearchParams(location.search);
  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const today = () => C.dayKey(new Date());

  let demo = query.has('demo');
  let state = demo ? C.demoState(today(), query.get('lang')) : load();
  if (demo && query.get('side')) state = C.clean({ ...state, profile: { ...state.profile, side: query.get('side') } });
  if (demo && query.get('text')) state = C.clean({ ...state, profile: { ...state.profile, text: query.get('text') } });
  let stopView = () => {};   // stops timers, voice and camera of the screen being left

  function load() {
    try { return C.clean(JSON.parse(localStorage.getItem(KEY))); } catch (e) { return C.emptyState(); }
  }
  function save(next) {
    state = next;
    if (demo) return; // demo data never overwrites real practice
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* storage full or blocked: keep going */ }
  }
  const setProfile = (patch) => save({ ...state, profile: { ...state.profile, ...patch } });

  // ---- text and DOM helpers ----
  const langIx = () => Math.max(0, LANGS.findIndex((l) => l.code === state.profile.lang));
  const t = (key, vars) => C.fill(TEXT[key][langIx()] || TEXT[key][0], vars);
  const $ = (s) => document.querySelector(s);
  function h(tag, props, ...kids) {
    const n = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === undefined || v === false) return;
      if (k === 'on') Object.entries(v).forEach(([e, f]) => n.addEventListener(e, f));
      else if (k === 'svg') n.innerHTML = v; // only ever our own drawings, never user text
      else if (k === 'class') n.className = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    kids.flat(Infinity).forEach((c) => { if (c !== null && c !== undefined && c !== false) n.append(c); });
    return n;
  }
  const btn = (cls, label, fn, extra) => h('button', { class: 'btn ' + cls, type: 'button', on: { click: fn }, ...extra }, label);
  const icon = (d) => h('span', { class: 'ico', 'aria-hidden': 'true', svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>` });
  const I = {
    today: '<path d="M4 6h16v14H4zM4 10h16M8 3v4M16 3v4"/>', learn: '<path d="M12 6c-2-2-5-2-9-2v14c4 0 7 0 9 2 2-2 5-2 9-2V4c-4 0-7 0-9 2zM12 6v14"/>',
    mirror: '<path d="M12 3v18M9 7L3 17h6zM15 7l6 10h-6z"/>', more: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9zM16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11"/>', share: '<path d="M12 15V4M8 7l4-4 4 4M5 12v8h14v-8"/>',
    print: '<path d="M7 9V3h10v6M7 17H4V9h16v8h-3M7 14h10v7H7z"/>', check: '<path d="M5 13l4 4L19 7"/>', bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 1H4zM10 21h4"/>',
    alert: '<path d="M12 4L2.5 20h19zM12 10v4M12 17v.5"/>', gear: '<circle cx="12" cy="12" r="3.5"/><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2 2M16.7 16.7l2 2M18.7 5.3l-2 2M7.3 16.7l-2 2"/>',
    phone: '<path d="M6 3h4l2 5-3 2a12 12 0 005 5l2-3 5 2v4c0 2-2 3-4 2C10 18 6 13 4 7c-1-2 0-4 2-4z"/>', again: '<path d="M4 5v5h5M5 10a8 8 0 111 7"/>'
  };
  let toastTimer;
  function toast(msg) {
    $('#toast').textContent = msg; $('#toast').classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 4500);
  }
  const pic = (svg, cls) => h('div', { class: 'pic ' + (cls || ''), svg });
  const draftTag = () => h('p', { class: 'draft' }, t('draft'));
  const go = (hash) => { if (location.hash === hash) render(); else location.hash = hash; };
  const link = (hash, cls, ...kids) => h('a', { class: cls, href: hash }, ...kids);
  // Buttons where one is chosen. `now` is the chosen value.
  const choices = (label, items, now, pickFn, cls) => h('div', { class: 'choices ' + (cls || ''), role: 'group', 'aria-label': label },
    items.map(([value, text]) => h('button', { type: 'button', class: 'chip', 'aria-pressed': String(value === now), on: { click: () => pickFn(value) } }, text)));

  // ---- voice ----
  let voiceWarned = false;
  function speak(text, asked) {
    if (!('speechSynthesis' in window)) { if (asked) toast(t('voice_missing')); return; }
    const want = LANGS[langIx()].voice, voices = speechSynthesis.getVoices();
    const match = voices.filter((v) => v.lang.replace('_', '-').toLowerCase().startsWith(want.slice(0, 2)));
    const voice = match.find((v) => v.localService && v.lang.replace('_', '-') === want) || match.find((v) => v.localService) || match[0];
    speechSynthesis.cancel();
    if (voices.length && !voice) { if (asked || !voiceWarned) toast(t('voice_missing')); voiceWarned = true; return; }
    const u = new SpeechSynthesisUtterance(text);
    u.lang = want; if (voice) u.voice = voice; u.rate = 0.9;
    speechSynthesis.speak(u);
  }
  const hush = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  if ('speechSynthesis' in window) speechSynthesis.getVoices(); // starts loading the list

  // ---- animation: calls draw(seconds) about 20 times a second until stopped ----
  function animate(draw) {
    let id, last = 0; const t0 = performance.now();
    const tick = (now) => { if (now - last > 48) { last = now; draw((now - t0) / 1000); } id = requestAnimationFrame(tick); };
    id = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(id);
  }
  // Move for 2.6 seconds, hold for 1.6, repeat.
  const loopT = (s) => { const k = Math.min(1, (s % 4.2) / 2.6); return k * k * (3 - 2 * k); };

  // ---- setup ----
  function viewSetup() {
    const p = state.profile;
    if (!p.lang) return h('section', { class: 'setup' },
      h('div', { class: 'brand' }, h('img', { src: 'icon.svg', alt: '', width: 56, height: 56 }), 'LimbCoach'),
      h('h1', { tabindex: -1 }, TEXT.setup_lang[0]),
      h('div', { class: 'stack' }, LANGS.map((l, i) => h('button', { type: 'button', class: 'bigrow', lang: l.code, on: { click: () => { setProfile({ lang: l.code }); render(); } } },
        h('strong', {}, l.name), h('span', {}, TEXT.setup_lang[i])))));
    const ask = (title, note, options) => h('section', { class: 'setup' },
      h('button', { type: 'button', class: 'round', 'aria-label': t('back'), on: { click: () => { setProfile(p.side ? { side: null } : { lang: null }); render(); } } }, icon(I.left)),
      h('h1', { tabindex: -1 }, title), note && h('p', { class: 'lead' }, note),
      btn('ghost', [icon(I.sound), t('listen')], () => speak([title, note || ''].join(' '), true)),
      h('div', { class: 'pair' }, options.map(([svg, label, fn]) => h('button', { type: 'button', class: 'piccard', on: { click: fn } }, pic(svg), h('strong', {}, label)))));
    if (!p.side) return ask(t('setup_side'), t('setup_mirror'), ['left', 'right'].map((s) => [A.side(s), t('side_' + s), () => { setProfile({ side: s }); render(); }]));
    return ask(t('setup_device'), null, [[true, 'yes'], [false, 'no']].map(([v, k]) => [A.hasDevice(v, p.side), t(k), () => { setProfile({ device: v }); go('#today'); render(); }]));
  }

  // ---- today ----
  const itemTitle = (id) => (id === 'mirror' ? t('mirror_title') : t(id + '.t'));
  const itemPic = (id) => (id === 'mirror' ? A.hands('fist', 0.6) : A.step(id, id === 'grip' ? 2 : id === 'skin' ? 2 : 1, state.profile.side));
  const itemHash = (id) => (id === 'mirror' ? '#mirror' : '#lesson/' + id);
  function viewToday() {
    const plan = C.planFor(state.profile, state.log, today());
    const n = plan.filter((x) => x.done).length, all = n === plan.length, next = plan.find((x) => !x.done);
    const days = C.last28(state.log, today()), count = days.filter((d) => d.on).length;
    const R = 52, len = 2 * Math.PI * R;
    const missed = !days[26].on && state.log.length > 0 && n === 0;
    return h('section', {},
      h('h1', { tabindex: -1 }, t('today_title')),
      h('div', { class: 'hero' },
        h('div', { class: 'dial', 'aria-hidden': 'true', svg: `<svg viewBox="0 0 128 128"><circle cx="64" cy="64" r="${R}" fill="none" stroke="#33403a" stroke-width="12"/><circle cx="64" cy="64" r="${R}" fill="none" stroke="#dfff4f" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(len * n / plan.length).toFixed(1)} ${len.toFixed(1)}" ${n ? '' : 'opacity="0"'} transform="rotate(-90 64 64)"/><text x="64" y="76" text-anchor="middle" font-size="36" font-weight="700" fill="#fff">${n}/${plan.length}</text></svg>` }),
        h('p', {}, all ? t('all_done') : t('done_of', { a: n, b: plan.length }))),
      missed && h('p', { class: 'note' }, t('rest_ok')),
      h('ul', { class: 'plan' }, plan.map((x) => h('li', {}, link(itemHash(x.id), 'item' + (x.done ? ' done' : x === next ? ' next' : ''),
        pic(itemPic(x.id), 'thumb'),
        h('span', { class: 'grow' }, h('strong', {}, itemTitle(x.id)), h('span', { class: 'pill' }, x.done ? [icon(I.check), t('done')] : t('start'))), icon(I.right))))),
      h('div', { class: 'card' }, h('h2', {}, t('days_practised', { n: count })),
        h('div', { class: 'dots', 'aria-hidden': 'true' }, days.map((d, i) => h('i', { class: (d.on ? 'on' : '') + (i === 27 ? ' now' : '') })))));
  }

  // ---- learn ----
  function viewLearn() {
    const list = C.lessonsFor(state.profile);
    return h('section', { class: 'wide' }, h('h1', { tabindex: -1 }, t('learn_title')), draftTag(),
      ['onehand', 'device', 'care'].map((cat) => {
        const some = list.filter((l) => l.cat === cat);
        return some.length > 0 && [h('h2', {}, t('cat_' + cat)), h('div', { class: 'grid' }, some.map((l) => {
          const { level } = C.levelOf(state.log, l.id);
          return link('#lesson/' + l.id, 'tile', pic(itemPic(l.id)), h('strong', {}, t(l.id + '.t')), h('span', { class: 'pill ' + level }, t('level_' + level)));
        }))];
      }));
  }

  // ---- lesson player ----
  function viewLesson(id, start) {
    const lesson = C.lessonsFor(state.profile).find((l) => l.id === id);
    if (!lesson) return viewLearn();
    let i = Math.max(0, Math.min(lesson.steps - 1, (parseInt(start, 10) || 1) - 1)), stop = () => {};
    const box = h('section', { class: 'player' });
    const picture = pic('', 'stage'), text = h('p', { class: 'steptext', 'aria-live': 'polite' }), segs = h('div', { class: 'segs', 'aria-hidden': 'true' });
    const label = h('p', { class: 'stepno' });
    const back = h('button', { type: 'button', class: 'round big', 'aria-label': t('back'), on: { click: () => { if (i) { i--; show(true); } } } }, icon(I.left));
    const next = btn('primary grow', [t('next'), icon(I.right)], () => { if (i < lesson.steps - 1) { i++; show(true); } else finish(); });
    function show(talk) {
      stop();
      const line = t(id + '.' + (i + 1));
      text.textContent = line;
      label.textContent = t('step_of', { a: i + 1, b: lesson.steps });
      segs.replaceChildren(...Array.from({ length: lesson.steps }, (_, k) => h('i', { class: k <= i ? 'on' : '' })));
      back.disabled = i === 0;
      const still = reduced() || query.has('still');
      picture.innerHTML = A.step(id, i, state.profile.side, still ? undefined : 0);
      if (!still) stop = animate((s) => { picture.innerHTML = A.step(id, i, state.profile.side, loopT(s)); });
      if (talk && state.profile.speak) speak(line);
    }
    function finish() {
      stop(); hush();
      const title = h('h1', { tabindex: -1 }, t('finish_q'));
      box.replaceChildren(top(), h('div', { class: 'finish' }, title,
        h('div', { class: 'stack' }, C.RATINGS.map((r) => h('button', { type: 'button', class: 'answer ' + r, on: { click: () => {
          save(C.record(state, id, r, today())); toast(t('saved')); go('#today');
        } } }, h('span', { class: 'face', 'aria-hidden': 'true', svg: face(r) }), t('r_' + r)))),
        h('div', { class: 'row wrap' }, btn('dark', [icon(I.again), t('again')], () => { i = 0; build(true); }),
          btn('dark', [icon(I.share), t('share')], () => shareLesson(lesson)))));
      title.focus();
    }
    const top = () => h('div', { class: 'row' }, link('#learn', 'round', h('span', { class: 'sr' }, t('close')), icon(I.x)), h('span', { class: 'grow' }), lesson.review !== 'approved' && draftTag());
    function build(talk) {
      box.replaceChildren(top(), h('h1', { tabindex: -1 }, t(id + '.t')), segs, picture,
        h('div', { class: 'row between' }, label, btn('dark', [icon(I.sound), t('listen')], () => speak(t(id + '.' + (i + 1)), true))), text,
        h('div', { class: 'bar' }, back, next));
      show(talk);
    }
    build(false);
    if (state.profile.speak && navigator.userActivation && navigator.userActivation.hasBeenActive) speak(t(id + '.' + (i + 1)));
    stopView = () => { stop(); hush(); };
    return box;
  }
  const face = (r) => {
    const m = { alone: 'M8 14.5q4 4 8 0', better: 'M8 14.5q4 4 8 0', help: 'M8 15.5h8', same: 'M8 15.5h8', notyet: 'M8 16.5q4-3.5 8 0', worse: 'M8 16.5q4-3.5 8 0' }[r];
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><path d="M9 9v1M15 9v1M${m.slice(1)}"/></svg>`;
  };

  // ---- one lesson as one picture, for WhatsApp ----
  async function lessonImage(lesson) {
    const W = 1080, rowH = 330, H = 190 + lesson.steps * rowH + 90;
    const c = h('canvas', { width: W, height: H }), g = c.getContext('2d');
    const font = (px, w) => `${w || 600} ${px}px system-ui, "Noto Sans", "Nirmala UI", sans-serif`;
    g.fillStyle = '#f3f2ea'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#0d120f'; g.font = font(64, 700); g.textBaseline = 'middle'; g.fillText(t(lesson.id + '.t'), 48, 100, W - 96);
    const wrapText = (text, x, y, max, lh) => {
      const lines = []; let line = '';
      text.split(' ').forEach((w) => { const next = line ? line + ' ' + w : w; if (g.measureText(next).width > max && line) { lines.push(line); line = w; } else line = next; });
      lines.push(line);
      lines.forEach((l, k) => g.fillText(l, x, y + (k - (lines.length - 1) / 2) * lh));
    };
    for (let i = 0; i < lesson.steps; i++) {
      const y = 180 + i * rowH, img = new Image();
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(A.step(lesson.id, i, state.profile.side).replace('<svg ', '<svg width="640" height="480" '));
      await img.decode();
      g.fillStyle = '#fff'; g.beginPath(); if (g.roundRect) g.roundRect(32, y, W - 64, rowH - 20, 36); else g.rect(32, y, W - 64, rowH - 20); g.fill();
      g.drawImage(img, 44, y + 10, 387, 290);
      g.fillStyle = '#dfff4f'; g.beginPath(); g.arc(478, y + 62, 34, 0, 7); g.fill();
      g.fillStyle = '#0d120f'; g.font = font(40, 700); g.textAlign = 'center'; g.fillText(String(i + 1), 478, y + 64); g.textAlign = 'left';
      g.font = font(38); wrapText(t(lesson.id + '.' + (i + 1)), 530, y + rowH / 2 - 10, W - 530 - 60, 52);
    }
    g.font = font(30, 500); g.fillStyle = '#4d564f'; g.fillText('LimbCoach. ' + t('share_foot'), 48, H - 50, W - 96);
    return new Promise((ok) => c.toBlob(ok, 'image/png'));
  }
  function download(blob, name) {
    const url = URL.createObjectURL(blob), a = h('a', { href: url, download: name });
    document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 10000);
  }
  async function shareLesson(lesson) {
    const name = 'limbcoach-' + lesson.id + '.png', blob = await lessonImage(lesson);
    const file = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], title: t(lesson.id + '.t') }); return; } catch (e) { if (e.name === 'AbortError') return; }
    }
    download(blob, name); toast(t('share_saved'));
  }

  // ---- mirror practice ----
  function viewMirror() {
    const p = state.profile;
    const head = [h('h1', { tabindex: -1 }, t('mirror_title')), draftTag(), pic(A.hands('rest', 0), 'stage'), h('p', { class: 'lead' }, t('mirror_what')), h('p', { class: 'note' }, t('mirror_evidence'))];
    if (!p.mirrorOk) {
      const reply = h('div', {});
      return h('section', {}, head, h('div', { class: 'card' }, h('h2', {}, t('mirror_gate')), h('div', { class: 'row' },
        btn('primary grow', t('yes'), () => { setProfile({ mirrorOk: true }); render(); }),
        btn('ghost grow', t('no'), () => reply.replaceChildren(h('p', { class: 'note warn', role: 'status' }, t('mirror_ask')))))), reply);
    }
    return h('section', {}, head, h('div', { class: 'card' }, h('h2', {}, t('how_long')),
      choices(t('how_long'), [3, 5, 10].map((n) => [n, t('minutes', { n })]), p.mirrorMin, (n) => { setProfile({ mirrorMin: n }); render(); })),
    h('p', { class: 'note warn' }, icon(I.alert), t('mv_stop')),
    h('div', { class: 'stack' }, btn('primary', t('cam_use'), () => go('#session/camera')), btn('ghost', t('cam_none'), () => go('#session/drawing'))),
    h('p', { class: 'small' }, t('cam_private')));
  }
  function viewSession(mode) {
    const p = state.profile;
    if (!p.mirrorOk) return viewMirror();
    const plan = C.mirrorPlan(p.mirrorMin), total = p.mirrorMin * 60;
    let camera = mode === 'camera', elapsed = 0, prev = performance.now(), paused = false, seen = -1, stream = null, gone = false, wake = null;
    const canvas = h('canvas', { class: 'cam', role: 'img', 'aria-label': t('mirror_title'), hidden: true }), g = canvas.getContext('2d');
    const video = h('video', { playsinline: true }); video.muted = true;
    const drawing = pic('', 'stage'), cue = h('p', { class: 'steptext', 'aria-live': 'polite' });
    const time = h('span', { class: 'time' }), bar = h('i', {});
    const box = h('section', { class: 'player session' });
    const pauseBtn = btn('primary grow', t('pause'), () => { paused = !paused; pauseBtn.textContent = t(paused ? 'resume' : 'pause'); if (paused) hush(); });
    box.append(h('h1', { class: 'sr', tabindex: -1 }, t('mirror_title')),
      h('div', { class: 'row between' }, h('span', { class: 'small' }, t('time_left')), time), h('div', { class: 'meter', 'aria-hidden': 'true' }, bar),
      h('div', { class: 'views' }, canvas, drawing), cue, h('p', { class: 'small' }, t('mv_stop')),
      h('div', { class: 'bar' }, btn('dark', t('finish'), () => end()), pauseBtn));
    async function openCamera() {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 } }, audio: false });
        if (gone) return stream.getTracks().forEach((x) => x.stop());
        video.srcObject = stream; await video.play();
        canvas.hidden = false; box.classList.add('withcam');
      } catch (e) { camera = false; if (!gone) toast(t('cam_fail')); }
    }
    function drawMirror() {
      const w = video.videoWidth, hh = video.videoHeight; if (!w) return;
      if (canvas.width !== w) { canvas.width = w; canvas.height = hh; }
      const m = C.mirrorHalf(p.side, w), half = w / 2;
      const plain = (x) => g.drawImage(video, m.sx, 0, m.sw, hh, x, 0, half, hh);
      const flipped = (x) => { g.save(); g.translate(x + half, 0); g.scale(-1, 1); plain(0); g.restore(); };
      if (m.good === 'left') { flipped(0); plain(half); } else { plain(0); flipped(half); }
    }
    function finishView() {
      const title = h('h1', { tabindex: -1 }, t('after_q'));
      box.className = 'player';
      box.replaceChildren(h('div', { class: 'finish' }, title, h('div', { class: 'stack' }, C.FEELINGS.map((f) => h('button', { type: 'button', class: 'answer ' + f, on: { click: () => {
        save(C.record(state, 'mirror', f, today()));
        if (f !== 'worse') { toast(t('saved')); go('#today'); return; }
        box.replaceChildren(h('div', { class: 'finish' }, h('h1', { tabindex: -1 }, t('worse_msg')), link('#help', 'btn primary', t('help')), link('#today', 'btn dark', t('close'))));
        box.querySelector('h1').focus();
      } } }, h('span', { class: 'face', 'aria-hidden': 'true', svg: face(f) }), t('f_' + f))))));
      title.focus();
    }
    function end() { shut(); if (elapsed < 30) go('#mirror'); else finishView(); }
    const stopLoop = animate(() => {
      const now = performance.now(); if (!paused) elapsed += Math.min(1, (now - prev) / 1000); prev = now;
      if (camera && stream) drawMirror();
      const at = C.mirrorAt(plan, elapsed);
      if (at.move === 'end') return end();
      if (at.i !== seen) { seen = at.i; const line = t('mv_' + at.move); cue.textContent = line; if (p.speak) speak(line); }
      if (!paused) drawing.innerHTML = A.hands(at.move, reduced() ? 1.5 : at.into);
      time.textContent = C.clock(Math.max(0, total - elapsed)); bar.style.width = (100 * elapsed / total) + '%';
    });
    function shut() {
      gone = true; stopLoop(); hush();
      if (stream) stream.getTracks().forEach((x) => x.stop());
      if (wake) wake.release().catch(() => {});
    }
    if (camera) openCamera();
    if (navigator.wakeLock) navigator.wakeLock.request('screen').then((w) => { if (gone) w.release(); else wake = w; }).catch(() => {});
    stopView = shut;
    return box;
  }

  // ---- more ----
  function viewMore() {
    const row = (hash, ic, key) => link(hash, 'item', h('span', { class: 'badge' }, icon(I[ic])), h('strong', { class: 'grow' }, t(key)), icon(I.right));
    return h('section', {}, h('h1', { tabindex: -1 }, t('more_title')),
      h('div', { class: 'plan' }, row('#help', 'alert', 'help'), row('#sheets', 'print', 'sheets'), row('#reminder', 'bell', 'reminder'), row('#settings', 'gear', 'settings')),
      h('div', { class: 'card' }, h('h2', {}, t('about')), h('p', {}, t('about_1')), h('p', {}, t('about_2')), draftTag()));
  }
  const backRow = () => link('#more', 'round', h('span', { class: 'sr' }, t('back')), icon(I.left));
  function viewHelp() {
    const callBox = h('div', {});
    const showCall = () => callBox.replaceChildren(...(state.profile.clinic ? [h('a', { class: 'btn primary full', href: 'tel:' + state.profile.clinic }, icon(I.phone), t('call_clinic'))] : []));
    showCall();
    return h('section', {}, backRow(), h('h1', { tabindex: -1 }, t('help')), draftTag(),
      h('p', { class: 'lead' }, t('help_lead')),
      h('ul', { class: 'signs' }, [1, 2, 3, 4].map((n) => h('li', {}, icon(I.alert), h('span', {}, t('help_' + n))))),
      h('p', { class: 'note warn strong' }, t('help_now')),
      btn('ghost', [icon(I.sound), t('listen')], () => speak([t('help_lead'), t('help_1'), t('help_2'), t('help_3'), t('help_4'), t('help_now')].join('. '), true)),
      h('div', { class: 'card' }, h('label', { for: 'clinic' }, t('clinic_phone')),
        h('input', { id: 'clinic', type: 'tel', autocomplete: 'off', value: state.profile.clinic, on: { input: (e) => { setProfile({ clinic: C.phone(e.target.value) }); showCall(); } } }), callBox));
  }
  function viewReminder() {
    let hour = 18;
    const holder = h('div', {});
    const draw = () => holder.replaceChildren(choices(t('reminder'), [[8, t('morning') + ' 8:00'], [14, t('afternoon') + ' 2:00'], [18, t('evening') + ' 6:00']], hour, (v) => { hour = v; draw(); holder.querySelector('[aria-pressed=true]').focus(); }, 'col'));
    draw();
    return h('section', {}, backRow(), h('h1', { tabindex: -1 }, t('reminder')), h('p', { class: 'lead' }, t('reminder_note')), holder,
      btn('primary full', [icon(I.bell), t('reminder_add')], () => {
        download(new Blob([C.reminderIcs(hour, 'LimbCoach: ' + t('today_title'), today())], { type: 'text/calendar' }), 'limbcoach-reminder.ics'); toast(t('reminder_open'));
      }));
  }
  function viewSheets(id) {
    const list = C.lessonsFor(state.profile), lesson = list.find((l) => l.id === id) || list[0];
    const sel = h('select', { id: 'pick', on: { change: (e) => { location.replace('#sheets/' + e.target.value); } } }, list.map((l) => h('option', { value: l.id, selected: l.id === lesson.id }, t(l.id + '.t'))));
    return h('section', { class: 'wide' }, h('div', { class: 'noprint' }, backRow(), h('h1', { tabindex: -1 }, t('sheets')), h('label', { for: 'pick' }, t('sheet_pick')), sel,
      h('div', { class: 'row wrap' }, btn('primary', [icon(I.print), t('sheet_print')], () => window.print()), btn('ghost', [icon(I.share), t('share')], () => shareLesson(lesson)))),
    h('article', { class: 'sheet' }, h('h2', {}, t(lesson.id + '.t')),
      h('ol', {}, Array.from({ length: lesson.steps }, (_, i) => h('li', {}, pic(A.step(lesson.id, i, state.profile.side)), h('p', {}, h('b', {}, String(i + 1)), h('span', {}, t(lesson.id + '.' + (i + 1))))))),
      h('p', {}, t('sheet_days')), h('div', { class: 'ticks', 'aria-hidden': 'true' }, Array.from({ length: 28 }, () => h('i', {}))),
      h('p', { class: 'small' }, 'LimbCoach. ' + t('share_foot'))));
  }
  function viewSettings() {
    const p = state.profile;
    const set = (key, label, items) => h('div', { class: 'card' }, h('h2', {}, t(label)), choices(t(label), items, p[key], (v) => { const y = scrollY; setProfile({ [key]: v }); render(true); scrollTo(0, y); const c = [...document.querySelectorAll('.choices')].find((n) => n.getAttribute('aria-label') === t(label)); if (c) c.querySelector('[aria-pressed=true]').focus({ preventScroll: true }); }));
    return h('section', {}, backRow(), h('h1', { tabindex: -1 }, t('settings')),
      set('lang', 'language', LANGS.map((l) => [l.code, l.name])),
      set('side', 'side', [['left', t('side_left')], ['right', t('side_right')]]),
      set('device', 'device', [[true, t('yes')], [false, t('no')]]),
      set('text', 'text_size', [['normal', t('t_normal')], ['large', t('t_large')], ['xl', t('t_xl')]]),
      set('speak', 'read_aloud', [[true, t('on')], [false, t('off')]]),
      h('div', { class: 'stack' },
        demo ? btn('ghost', t('leave_demo'), () => { demo = false; state = load(); history.replaceState(null, '', location.pathname + '#today'); render(); })
          : btn('ghost', t('load_demo'), () => { demo = true; state = C.demoState(today(), p.lang); go('#today'); }),
        !demo && btn('danger', t('erase'), askErase)));
  }
  function askErase() {
    const d = $('#dialog');
    d.replaceChildren(h('p', { class: 'lead', id: 'dq' }, t('erase_q')), h('div', { class: 'stack' },
      btn('ghost', t('cancel'), () => d.close()),
      btn('danger', t('erase'), () => { d.close(); try { localStorage.removeItem(KEY); } catch (e) { /* nothing stored */ } state = C.emptyState(); go('#setup'); })));
    d.setAttribute('aria-labelledby', 'dq'); d.showModal();
  }

  // ---- routing ----
  const VIEWS = { today: viewToday, learn: viewLearn, lesson: viewLesson, mirror: viewMirror, session: viewSession, more: viewMore, help: viewHelp, reminder: viewReminder, sheets: viewSheets, settings: viewSettings };
  const TABS = [['today', 'today'], ['learn', 'learn'], ['mirror', 'mirror'], ['more', 'more']];
  let first = true;
  function render(keepFocus) {
    stopView(); stopView = () => {};
    const p = state.profile, root = document.documentElement;
    root.lang = p.lang || 'en'; root.dataset.text = p.text;
    root.dataset.hand = p.side === 'left' ? 'right' : 'left'; // the working hand; right when nothing is set yet
    if (!p.side) root.dataset.hand = 'right';
    const [name, ...args] = location.hash.slice(1).split('/');
    const set = C.ready(p), key = set && VIEWS[name] ? name : 'today';
    const view = set ? VIEWS[key](...args) : viewSetup();
    const dark = view.classList.contains('player');
    document.body.classList.toggle('dark', dark);
    $('#app').replaceChildren(...(demo ? [h('p', { class: 'demo noprint' }, t('demo'))] : []), view);
    const nav = $('#nav'); nav.hidden = !set || dark; nav.setAttribute('aria-label', t('nav'));
    const tab = ['help', 'reminder', 'sheets', 'settings'].includes(key) ? 'more' : key;
    nav.replaceChildren(...TABS.map(([k, ic]) => h('a', { href: '#' + k, 'aria-current': k === tab ? 'page' : undefined }, icon(I[ic]), h('span', {}, t('nav_' + k)))));
    const title = view.querySelector('h1');
    document.title = (title ? title.textContent + ' - ' : '') + 'LimbCoach';
    if (!keepFocus) { scrollTo(0, 0); if (title && !first) title.focus({ preventScroll: true }); }
    first = false;
  }
  addEventListener('hashchange', () => render());
  addEventListener('pagehide', () => stopView());
  render();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
