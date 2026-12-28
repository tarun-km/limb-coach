// Drives an installed Chrome or Edge, no packages needed. Node 20 or newer.
//   npm run test:browser     checks the real screens
//   npm run screenshots      also rewrites docs/screenshots/
// Set CHROME=/path/to/chrome if the browser is not found.
const { spawn } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path'), assert = require('node:assert/strict');
const serve = require('../tools/serve.js');
const C = require('../core.js'), S = require('../strings.js');
const shotsDir = path.join(__dirname, '..', 'docs', 'screenshots');
// Parts are independent, so they can run side by side: --only=flow, --only=layout, --only=output
const only = (process.argv.find((a) => a.startsWith('--only=')) || '').slice(7);
const part = (name) => !only || only === name;
const wantShots = process.argv.includes('--screenshots') && part('output');
const exe = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find((p) => p && fs.existsSync(p));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  assert.ok(exe, 'Chrome or Edge not found. Set CHROME.');
  const server = await serve(0), base = `http://127.0.0.1:${server.address().port}/`;
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'limbcoach-'));
  const chrome = spawn(exe, ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + tmp, '--no-first-run', '--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let serverUp = true;
  try {
    const wsUrl = await new Promise((ok, no) => { let b = ''; chrome.stderr.on('data', (d) => { b += d; const m = b.match(/ws:\/\/\S+/); if (m) ok(m[0]); }); setTimeout(() => no(new Error('Browser did not start')), 20000).unref(); });
    const ws = new WebSocket(wsUrl); await new Promise((r) => { ws.onopen = r; });
    let id = 0; const waiting = new Map(), problems = [];
    ws.onmessage = (m) => {
      const d = JSON.parse(m.data);
      if (d.id) { const w = waiting.get(d.id); waiting.delete(d.id); d.error ? w.no(new Error(d.error.message)) : w.ok(d.result); }
      if (d.method === 'Runtime.exceptionThrown') problems.push(d.params.exceptionDetails.exception?.description || d.params.exceptionDetails.text);
      if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') problems.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
    };
    let sessionId;
    const send = (method, params = {}) => new Promise((ok, no) => { waiting.set(++id, { ok, no }); ws.send(JSON.stringify({ id, method, params, sessionId })); });
    const { targetId } = await send('Target.createTarget', { url: 'about:blank' });
    sessionId = (await send('Target.attachToTarget', { targetId, flatten: true })).sessionId;
    for (const d of ['Page', 'Runtime', 'Log']) await send(d + '.enable');
    const js = async (expression) => {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
      return r.result.value;
    };
    const size = (width, height, scale = 1) => send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: scale, mobile: true });
    const until = async (expr, what) => { for (let i = 0; i < 60; i++) { if (await js(expr).catch(() => false)) return; await sleep(100); } throw new Error('Timed out: ' + (what || expr)); };
    const open = async (url) => { await send('Page.navigate', { url: 'about:blank' }); await send('Page.navigate', { url: base + url }); await until('!!document.querySelector("#app h1")', url); };
    const click = (sel, n = 0) => js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(sel)})[${n}]; if(!e) throw new Error('No ${sel.replace(/['"]/g, '')}'); e.click()})()`);
    const shotTo = async (f) => fs.writeFileSync(f, Buffer.from((await send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    const h1 = () => js('document.querySelector("#app h1").textContent');
    const mr = (k) => S.TEXT[k][1];
    const ok = (name) => console.log('ok - ' + name);

    if (part('flow')) {
    // 1. First use, in Marathi, affected left arm, with a device
    await size(360, 740);
    await open('');
    await click('.bigrow', 1); assert.equal(await h1(), mr('setup_side'));
    await click('.piccard', 0); assert.equal(await h1(), mr('setup_device'));
    await click('.piccard', 0); await until(`document.querySelector("#app h1").textContent===${JSON.stringify(mr('today_title'))}`);
    assert.equal(await js('document.documentElement.lang'), 'mr');
    assert.equal(await js('document.querySelectorAll(".plan li").length'), 3);
    ok('setup by pictures leads to today\'s list');

    // 2. A whole lesson, then the answer is stored and survives a reload
    await click('.plan a'); await until('!!document.querySelector(".player")');
    assert.ok((await js('document.querySelector(".stage").innerHTML')).includes('scale(-1 1)'), 'picture is flipped for the left arm');
    const xy = await js('(()=>{const a=document.querySelector(".bar .btn").getBoundingClientRect(),b=document.querySelector(".bar .round").getBoundingClientRect();return a.left>b.left})()');
    assert.equal(xy, true, 'main button is on the right for a working right hand');
    const frame = await js('document.querySelector(".stage").innerHTML'); await sleep(500);
    assert.notEqual(await js('document.querySelector(".stage").innerHTML'), frame, 'picture moves');
    for (let i = 0; i < 5; i++) await click('.bar .btn');
    assert.equal(await h1(), mr('finish_q'));
    await click('.answer.help'); await until('!!document.querySelector(".item.done")');
    await open('');
    assert.equal(await js('document.querySelectorAll(".item.done").length'), 1);
    assert.equal(await js('JSON.parse(localStorage["limbcoach.v1"]).log[0].r'), 'help');
    ok('lesson plays, answer is saved');

    // 3. Mirror practice: gate, fake camera, true reflection
    await js('location.hash="#session/camera"'); await until('!!document.querySelector(".card .btn")');
    assert.equal(await js('!!document.querySelector("canvas")'), false, 'no session before the clinic question');
    await click('.card .btn', 1); assert.ok(await js('!!document.querySelector("[role=status].note")'));
    await click('.card .btn', 0); await js('location.hash="#session/camera"');
    await until('(()=>{const c=document.querySelector("canvas");return c&&!c.hidden&&c.width>300})()', 'camera');
    await sleep(400);
    const diff = await js(`(()=>{const c=document.querySelector('canvas'),g=c.getContext('2d'),w=c.width,h=c.height,d=g.getImageData(0,0,w,h).data;let s=0,n=0,v=new Set();for(let y=5;y<h;y+=23)for(let x=5;x<w/2-5;x+=17){const a=(y*w+x)*4,b=(y*w+(w-1-x))*4;s+=Math.abs(d[a]-d[b])+Math.abs(d[a+1]-d[b+1]);n++;v.add(d[a]+','+d[a+1])}return [s/n,v.size]})()`);
    assert.ok(diff[0] < 12 && diff[1] > 1, 'two halves are reflections: ' + diff);
    if (process.env.CAM_SHOT) await shotTo(process.env.CAM_SHOT);
    await click('.bar .btn', 0); await until('!document.querySelector("canvas")');
    ok('mirror practice asks first, then shows a true reflection');

    // 4. Works with the server gone
    await until('navigator.serviceWorker.ready.then(r=>!!r.active)'); await open('');
    await new Promise((r) => { server.closeAllConnections(); server.close(r); }); serverUp = false;
    await open(''); assert.equal(await h1(), mr('today_title'));
    await open('?demo=1#lesson/grip/2'); assert.equal(await h1(), S.TEXT['grip.t'][0]);
    assert.equal(await js('JSON.parse(localStorage["limbcoach.v1"]).log.length'), 1, 'demo never touches real data');
    ok('opens and plays with the server switched off, demo keeps real data safe');

    }

    if (part('layout')) {
    // 5. Every screen, every language, narrowest phone, largest text: nothing cut off, targets big enough, everything named
    const routes = ['today', 'learn', 'lesson/wear/5', 'mirror', 'session/drawing', 'more', 'help', 'reminder', 'sheets/grip', 'settings'];
    const layout = [];
    for (const { code } of S.LANGS) for (const text of ['normal', 'xl']) {
      await size(320, 640); await open(`?demo=1&still=1&lang=${code}&text=${text}#today`);
      for (const r of routes) {
        await js(`location.hash="#${r}"`); await sleep(60);
        const bad = await js(`(()=>{const out=[],W=innerWidth;if(/\\[object|undefined|NaN/.test(document.body.textContent.replace(/<script[^]*/,'')))out.push('broken text');if(location.hash==='#learn'&&document.querySelectorAll('.tile').length!==9)out.push('lessons missing');if(document.documentElement.scrollWidth>W)out.push('page scrolls sideways '+document.documentElement.scrollWidth);
          document.querySelectorAll('button,a,input,select').forEach(e=>{const b=e.getBoundingClientRect();if(!b.width)return;if(b.height<44||b.width<44)out.push('small '+e.className+b.width+'x'+b.height);if(!(e.textContent.trim()||e.getAttribute('aria-label')||(e.labels&&e.labels.length)))out.push('no name '+e.className)});
          document.querySelectorAll('h1,h2,p,strong,.btn,.chip,.pill,nav span').forEach(e=>{const b=e.getBoundingClientRect();if(!e.classList.contains('sr')&&b.width&&(b.right>W+1||b.left<-1||e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).display!=='inline'))out.push('cut '+e.textContent.slice(0,30))});return out})()`);
        if (bad.length) layout.push(`${code} ${text} ${r}: ${bad.join(' | ')}`);
      }
    }
    assert.equal(layout.join('\n'), '', 'layout:\n' + layout.join('\n'));
    ok('5 languages, 2 text sizes, 10 screens fit a 320 px phone');

    }

    if (part('output')) {
    // 6. Printed sheet is one A4 page. Shared picture is a real PNG.
    await size(360, 740); await open('?demo=1&lang=hi#sheets/wash');
    const pdf = Buffer.from((await send('Page.printToPDF', { preferCSSPageSize: true, printBackground: true })).data, 'base64').toString('latin1');
    assert.equal((pdf.match(/\/Type\s*\/Page[^s]/g) || []).length, 1, 'one page');
    await js('window.__png=null;navigator.canShare=undefined;const o=URL.createObjectURL;URL.createObjectURL=b=>{const r=new FileReader();r.onload=()=>window.__png=r.result;r.readAsDataURL(b);return o(b)};HTMLAnchorElement.prototype.click=()=>{}');
    await click('.noprint .btn', 1); await until('!!window.__png', 'share picture');
    const png = Buffer.from((await js('window.__png')).split(',')[1], 'base64');
    assert.equal(png.toString('latin1', 1, 4), 'PNG'); assert.ok(png.length > 40000);
    if (wantShots) fs.writeFileSync(path.join(shotsDir, 'shared-lesson-hindi.png'), png);
    ok('sheet prints on one page, lesson exports as a picture');

    }

    if (wantShots) {
      const shot = async (name, url, prep) => {
        await open(url); await sleep(300); if (prep) await prep(); await sleep(300);
        await shotTo(path.join(shotsDir, name + '.png'));
      };
      await size(390, 844, 1.5);
      await js('localStorage.clear()');
      await shot('01-language', '');
      await click('.bigrow', 1); await sleep(200);
      await shotTo(path.join(shotsDir, '02-side-marathi.png'));
      await shot('03-today', '?demo=1&still=1#today');
      await shot('04-learn', '?demo=1&still=1#learn');
      await shot('05-lesson', '?demo=1&still=1#lesson/grip/3');
      await shot('06-lesson-marathi-left', '?demo=1&still=1&lang=mr&side=left#lesson/grip/3');
      await shot('07-could-you-do-it', '?demo=1&still=1#lesson/grip/5', () => click('.bar .btn'));
      await shot('08-mirror', '?demo=1&still=1#mirror');
      await shot('09-mirror-session', '?demo=1&still=1#session/drawing', () => js('(async()=>{const real=performance.now.bind(performance);let k=0;performance.now=()=>real()+(k+=950);await new Promise(r=>setTimeout(r,900));const end=k;performance.now=()=>real()+end})()'));
      await shot('10-get-help', '?demo=1&still=1&lang=hi#help');
      await shot('11-settings-large-tamil', '?demo=1&still=1&lang=ta&text=large#settings');
      await shot('12-today-bengali', '?demo=1&still=1&lang=bn#today');
      await size(1100, 900); await shot('13-picture-sheet', '?demo=1&still=1&lang=mr#sheets/shirt');
      ok('screenshots written');
    }
    assert.deepEqual(problems.filter((p) => !/favicon/.test(p)), [], 'no console errors');
    ok('no errors in the console');
    ws.close();
  } finally {
    chrome.kill(); if (serverUp) server.close();
    await sleep(500); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* the browser may still hold a file */ }
  }
})().then(() => process.exit(0), (e) => { console.error('not ok - ' + e.message); process.exit(1); });
