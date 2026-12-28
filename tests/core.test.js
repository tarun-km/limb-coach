const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs'), path = require('path');
const C = require('../core.js'), S = require('../strings.js'), A = require('../art.js');
const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8');
const T = '2026-12-28';
const profile = (p) => ({ ...C.emptyState().profile, lang: 'mr', side: 'right', device: true, ...p });
const ids = (plan) => plan.map((x) => x.id);

test('day key uses the local day, also just after midnight', () => {
  assert.equal(C.dayKey(new Date(2026, 0, 5, 0, 10)), '2026-01-05');
  assert.equal(C.addDays('2026-03-01', -1), '2026-02-28');
  assert.equal(C.addDays('2026-12-31', 1), '2027-01-01');
});

test('plan: new user gets two lessons and skin care, no mirror until the clinic agrees', () => {
  assert.deepEqual(ids(C.planFor(profile(), [], T)), ['shirt', 'eat', 'skin']);
  assert.deepEqual(ids(C.planFor(profile({ mirrorOk: true }), [], T)), ['shirt', 'eat', 'skin', 'mirror']);
});

test('plan: device lessons never appear for someone without a device', () => {
  const p = profile({ device: false });
  assert.ok(C.lessonsFor(p).every((l) => l.cat !== 'device' && l.id !== 'clean'));
  assert.equal(C.lessonsFor(profile()).length, 9);
});

test('plan: hard lessons come back first, mastered ones last', () => {
  const log = [{ d: '2026-12-26', id: 'grip', r: 'notyet' }, { d: '2026-12-25', id: 'wash', r: 'help' }, { d: '2026-12-20', id: 'shirt', r: 'alone' }];
  assert.deepEqual(ids(C.planFor(profile(), log, T)).slice(0, 2), ['grip', 'wash']);
  const all = C.LESSONS.map((l, i) => ({ d: C.addDays(T, -9 + i), id: l.id, r: 'alone' }));
  assert.deepEqual(ids(C.planFor(profile(), all, T)).slice(0, 2), ['shirt', 'eat']);
});

test('plan stays the same while items are ticked off', () => {
  let s = { ...C.emptyState(), profile: profile() };
  const before = ids(C.planFor(s.profile, s.log, T));
  s = C.record(s, 'shirt', 'alone', T);
  const after = C.planFor(s.profile, s.log, T);
  assert.deepEqual(ids(after), before);
  assert.equal(after[0].done, true);
});

test('record: a second answer on the same day replaces the first', () => {
  let s = C.record(C.emptyState(), 'eat', 'notyet', T);
  s = C.record(s, 'eat', 'alone', T);
  assert.deepEqual(s.log, [{ d: T, id: 'eat', r: 'alone' }]);
  assert.equal(C.levelOf(s.log, 'eat').level, 'alone');
});

test('feeling worse after mirror practice locks it until the clinic agrees again', () => {
  const s = { ...C.emptyState(), profile: profile({ mirrorOk: true }) };
  assert.equal(C.record(s, 'mirror', 'worse', T).profile.mirrorOk, false);
  assert.equal(C.record(s, 'mirror', 'same', T).profile.mirrorOk, true);
});

test('damaged saved data is repaired, good data is kept', () => {
  for (const bad of [null, 'x', 5, [], {}, { profile: 7, log: 'no' }, { log: [null, { d: 'x', id: 'eat', r: 'alone' }, { d: T, id: 'zzz', r: 'alone' }, { d: T, id: 'eat', r: 'worse' }] }]) {
    assert.deepEqual(C.clean(bad).log, []);
    assert.equal(C.ready(C.clean(bad).profile), false);
  }
  const demo = C.demoState(T, 'mr');
  assert.deepEqual(C.clean(JSON.parse(JSON.stringify(demo))), demo);
  assert.equal(C.clean({ profile: { clinic: 'javascript:alert(1) 022-1234' } }).profile.clinic, '10221234');
});

test('28-day view ends today', () => {
  const v = C.last28([{ d: T }, { d: '2026-12-01' }, { d: '2026-11-30' }], T);
  assert.equal(v.length, 28);
  assert.equal(v[27].d, T);
  assert.equal(v.filter((d) => d.on).length, 2);
});

test('mirror session lasts exactly as long as chosen and ends with rest', () => {
  for (const m of [3, 5, 10]) {
    const p = C.mirrorPlan(m);
    assert.equal(p.reduce((a, x) => a + x.secs, 0), m * 60);
    assert.ok(p.every((x) => x.secs >= 15 && x.secs <= 45));
    assert.equal(p[0].move, 'settle');
    assert.equal(p[p.length - 1].move, 'rest');
    assert.equal(C.mirrorAt(p, 0).move, 'settle');
    assert.equal(C.mirrorAt(p, m * 60).move, 'end');
  }
  assert.equal(C.clock(125.9), '2:05');
});

test('mirror view copies the half of the camera frame that holds the good hand', () => {
  assert.deepEqual(C.mirrorHalf('right', 640), { sx: 320, sw: 320, good: 'left' });
  assert.deepEqual(C.mirrorHalf('left', 640), { sx: 0, sw: 320, good: 'right' });
});

test('calendar reminder repeats daily with an alarm', () => {
  const ics = C.reminderIcs(8, 'A, b; c', T);
  for (const part of ['DTSTART:20261228T080000', 'RRULE:FREQ=DAILY', 'BEGIN:VALARM', 'SUMMARY:A\\, b\\; c']) assert.ok(ics.includes(part), part);
  assert.ok(ics.split('\r\n').length > 10);
});

test('every string exists in every language with the same placeholders', () => {
  for (const [key, row] of Object.entries(S.TEXT)) {
    assert.equal(row.length, S.LANGS.length, key);
    const want = (row[0].match(/\{\w+\}/g) || []).sort().join();
    row.forEach((s, i) => {
      assert.ok(s && s.trim(), `${key} ${S.LANGS[i].code} is empty`);
      assert.equal((s.match(/\{\w+\}/g) || []).sort().join(), want, `${key} ${S.LANGS[i].code} placeholders`);
    });
  }
  const script = { mr: /[\u0900-\u097F]/, hi: /[\u0900-\u097F]/, ta: /[\u0B80-\u0BFF]/, bn: /[\u0980-\u09FF]/ };
  const other = { mr: /[\u0980-\u0BFF]/, hi: /[\u0980-\u0BFF]/, ta: /[\u0900-\u09FF]/, bn: /[\u0900-\u0963\u0966-\u097F\u0B80-\u0BFF]/ };
  for (const [key, row] of Object.entries(S.TEXT)) {
    if (key === 'app') continue;
    S.LANGS.forEach(({ code }, i) => { if (script[code]) { assert.match(row[i], script[code], key + ' ' + code); assert.doesNotMatch(row[i], other[code], key + ' ' + code + ' mixes scripts'); } });
  }
});

test('every lesson step has words and a picture that flips for the other side', () => {
  for (const l of C.LESSONS) {
    assert.ok(S.TEXT[l.id + '.t'], l.id);
    assert.equal(A.SCENES[l.id].length, l.steps, l.id);
    assert.ok(!S.TEXT[l.id + '.' + (l.steps + 1)], l.id + ' has extra text');
    for (let i = 0; i < l.steps; i++) {
      assert.ok(S.TEXT[`${l.id}.${i + 1}`], `${l.id}.${i + 1}`);
      for (const t of [0, 0.33, 0.66, 1]) assert.doesNotMatch(A.step(l.id, i, 'right', t), /NaN|undefined|Infinity/, `${l.id}.${i + 1} at ${t}`);
      assert.ok(A.step(l.id, i, 'left').includes('scale(-1 1)'));
    }
  }
  for (const m of ['settle', 'rest', ...C.MOVES]) for (const s of [0, 1.1, 4, 14.9]) assert.doesNotMatch(A.hands(m, s), /NaN|undefined/);
});

test('no lesson claims a clinical review that is not written down', () => {
  const doc = read('docs/REVIEW.md');
  for (const l of C.LESSONS) if (l.review === 'approved') assert.match(doc, new RegExp(`\\| ${l.id} \\| approved \\|`)); else assert.equal(l.review, 'draft');
});

test('app keeps its text in strings.js, and uses only keys that exist', () => {
  const app = read('app.js');
  for (const [, k] of app.matchAll(/\bt\('([\w.]+)'[,)]/g)) assert.ok(S.TEXT[k], 'missing key ' + k);
  for (const [, , k] of app.matchAll(/row\('(#\w+)', '\w+', '(\w+)'\)/g)) assert.ok(S.TEXT[k], 'missing key ' + k);
});

test('offline list matches the files the page loads, and nothing is loaded from the internet', () => {
  const html = read('index.html'), sw = read('sw.js');
  for (const [, f] of html.matchAll(/(?:src|href)="([^"]+)"/g)) { assert.doesNotMatch(f, /^(https?:)?\/\//); assert.ok(sw.includes(`'${f}'`), f + ' is not cached'); }
  for (const f of ['app.js', 'core.js', 'art.js', 'styles.css']) assert.doesNotMatch(read(f).replace(/http:\/\/www\.w3\.org\/2000\/svg/g, ''), /https?:\/\/|fetch\(|XMLHttpRequest|sendBeacon/, f);
});
