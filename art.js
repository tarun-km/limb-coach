/* Step pictures, drawn in code. Each picture is a function of t (0 to 1) so it can move without any video file.
 * Everything is drawn for an affected RIGHT arm, seen as in a mirror (right arm on the right of the picture).
 * For an affected left arm the whole picture is flipped. Nothing here contains text, so flipping is safe. */
(function (root) {
  'use strict';
  const C = { skin: '#B07A54', skinD: '#8A5939', hair: '#1E1814', shirt: '#2F6B55', shirtD: '#24543F', vest: '#FFFFFF', legs: '#4A5A6A',
    table: '#C9B78F', tableD: '#B39F74', metal: '#8F9B98', metalD: '#4E5956', cuff: '#DFFF4F', cloth: '#F0A04B', clothD: '#D8842C',
    water: '#58AFD6', white: '#FFFFFF', line: '#0D120F', red: '#D23B2B', yellow: '#F5D94E', steel: '#C4CCCA', steelD: '#97A19E' };

  const mix = (a, b, t) => a + (b - a) * t;
  const at = (t, a, b) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];
  const seg = (t, a, b) => Math.max(0, Math.min(1, (t - a) / (b - a)));
  const n = (v) => Math.round(v * 10) / 10;
  const P = (d, fill, extra) => `<path d="${d}" fill="${fill || 'none'}" ${extra || ''}/>`;
  const L = (pts, color, w, extra) => `<polyline points="${pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' ')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${extra || ''}/>`;
  const R = (x, y, w, h, r, fill, extra) => `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="${r}" fill="${fill}" ${extra || ''}/>`;
  const O = (x, y, r, fill, extra) => `<circle cx="${n(x)}" cy="${n(y)}" r="${n(r)}" fill="${fill}" ${extra || ''}/>`;
  const E = (x, y, rx, ry, fill, extra) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" ${extra || ''}/>`;
  const G = (x, y, s, inner, rot) => `<g transform="translate(${n(x)} ${n(y)}) rotate(${n(rot || 0)}) scale(${s})">${inner}</g>`;

  // ---- the person ----
  const SG = [118, 112], SA = [202, 112]; // shoulders: good (left), affected (right)
  function elbow(s, h, out, soft) {
    const d = Math.hypot(h[0] - s[0], h[1] - s[1]);
    const k = Math.sqrt(Math.max(0, 52 * 52 - (d / 2) * (d / 2))) * (soft || 0.72);
    return [(s[0] + h[0]) / 2 + out * k * 0.8, (s[1] + h[1]) / 2 + k * 0.75];
  }
  function hook(h, ang, open) {
    const a = 6 + open * 24;
    return G(h[0], h[1], 1, `<g transform="rotate(${n(-a)})">${P('M0 0 q-9 11 -3 22 q3 6 8 4', 'none', `stroke="${C.metalD}" stroke-width="5" stroke-linecap="round"`)}</g>
      <g transform="rotate(${n(a)})">${P('M0 0 q9 11 3 22 q-1 4 -4 5', 'none', `stroke="${C.metalD}" stroke-width="5" stroke-linecap="round"`)}</g>${O(0, 0, 6, C.metalD)}`, ang);
  }
  function person(o) {
    const good = o.hand || [120, 190], bad = o.dev ? o.limb : [o.limb[0] + 14, o.limb[1] + 22];
    const eg = elbow(SG, good, -1), ea = o.ea || (o.dev ? elbow(SA, bad, 1) : elbow(SA, bad, 1, 0.3));
    const top = o.vest ? C.vest : C.shirt, sleeve = o.vest ? null : C.shirt;
    const cut = at(0.42, ea, bad);
    const ang = Math.atan2(bad[1] - ea[1], bad[0] - ea[0]) * 180 / Math.PI - 90;
    let s = '';
    s += R(150, 74, 20, 26, 8, C.skinD);
    s += P('M112 104 Q116 94 144 92 L176 92 Q204 94 208 104 L202 206 L118 206 Z', top, o.vest ? 'stroke="#D5D8D0" stroke-width="2"' : '');
    if (o.vest) s += P('M144 92 Q160 112 176 92', C.skin);
    if (o.over) s += o.over;
    s += O(160, 58, 27, C.skin) + P('M132 58 Q130 28 160 28 Q190 28 188 58 Q180 42 160 43 Q140 42 132 58Z', C.hair);
    s += O(151, 60, 2.6, C.line) + O(169, 60, 2.6, C.line) + P(o.sad ? 'M152 74 Q160 69 168 74' : 'M151 71 Q160 78 169 71', 'none', `stroke="${C.line}" stroke-width="2.6" stroke-linecap="round"`);
    if (o.legs) s += L([[142, 200], [126, 246]], C.legs, 34) + L([[178, 200], [194, 246]], C.legs, 34);
    if (o.table !== false && !o.legs) s += R(16, 186, 288, 14, 4, C.table) + R(16, 197, 288, 5, 2, C.tableD);
    if (o.back) s += o.back;
    // affected arm
    s += L([SA, ea], sleeve || C.skin, 21);
    if (sleeve) s += L([at(0.7, SA, ea), ea], C.skin, 19) + L([SA, at(0.62, SA, ea)], sleeve, 24);
    if (o.dev) {
      s += L([ea, bad], C.metal, 18) + L([ea, at(0.3, ea, bad)], C.cuff, 22) + hook(bad, ang, o.open || 0);
    } else s += L([ea, cut], C.skin, 19) + G(cut[0], cut[1], 1, P('M-5 5 q5 4 10 0', 'none', `stroke="${C.skinD}" stroke-width="2.2" stroke-linecap="round"`), ang * 0.5);
    if (o.affOver) s += o.affOver(SA, ea, cut);
    if (o.mid) s += o.mid;
    // good arm
    s += L([SG, eg, good], C.skin, 18);
    if (sleeve) s += L([SG, at(0.62, SG, eg)], sleeve, 24);
    if (o.goodOver) s += o.goodOver(SG, eg, good);
    s += O(good[0], good[1], 11, C.skin);
    if (o.front) s += o.front;
    return s;
  }

  // ---- things ----
  const plate = (x, y) => E(x, y, 46, 11, C.steelD) + E(x, y - 3, 46, 11, C.steel) + E(x, y - 3, 35, 7, '#E3E8E6');
  const damp = (x, y, w) => R(x - w / 2, y, w, 8, 4, C.cloth) + R(x - w / 2, y + 4, w, 4, 2, C.clothD);
  const rice = (x, y, s) => G(x, y, s, E(0, 0, 13, 7, '#FFF8E1', 'stroke="#D9CBA0" stroke-width="1.5"'));
  const glass = (x, y, lvl) => P(`M${n(x - 12)} ${n(y - 34)} L${n(x - 9)} ${n(y)} L${n(x + 9)} ${n(y)} L${n(x + 12)} ${n(y - 34)} Z`, '#EAF4F7', `stroke="${C.steelD}" stroke-width="2.5"`) +
    P(`M${n(x - 9 - lvl * 3)} ${n(y - 3 - lvl * 30)} L${n(x - 8)} ${n(y - 2)} L${n(x + 8)} ${n(y - 2)} L${n(x + 9 + lvl * 3)} ${n(y - 3 - lvl * 30)} Z`, C.water);
  const bucket = (x, y) => P(`M${x - 30} ${y - 42} L${x - 22} ${y} L${x + 22} ${y} L${x + 30} ${y - 42} Z`, '#3F7FB0') + E(x, y - 42, 30, 8, '#2F658E') + E(x, y - 41, 25, 5.5, C.water);
  const mug = (x, y) => R(x - 12, y - 20, 24, 22, 4, '#D9534A') + P(`M${n(x + 12)} ${n(y - 15)} q12 5 0 13`, 'none', 'stroke="#D9534A" stroke-width="4"');
  const bottle = (x, y, turn) => R(x - 13, y - 46, 26, 52, 8, '#8CCBE4', 'stroke="#5A9DB8" stroke-width="2"') + R(x - 7, y - 58, 14, 13, 2, '#8CCBE4') + cap(x, y - 63, turn);
  const cap = (x, y, turn) => R(x - 10, y - 6, 20, 12, 3, C.yellow, 'stroke="#C9A91E" stroke-width="1.5"') + [-6, 0, 6].map((k) => { const p = ((k + (turn || 0) * 24 + 90) % 18) - 9; return L([[x + p, y - 4], [x + p, y + 4]], '#C9A91E', 1.6); }).join('');
  const sponge = (x, y, w) => R(x - w / 2, y - 22, w, 24, 6, C.yellow, 'stroke="#CDB12B" stroke-width="2"') + O(x - 4, y - 14, 2, '#CDB12B') + O(x + 4, y - 7, 2, '#CDB12B');
  const bag = (x, y) => P(`M${n(x - 11)} ${n(y + 6)} Q${n(x)} ${n(y - 14)} ${n(x + 11)} ${n(y + 6)}`, 'none', `stroke="${C.clothD}" stroke-width="4"`) + R(x - 20, y + 5, 40, 38, 7, C.cloth);
  const arrow = (x, y, rot, t) => G(x, y, 1, `<g opacity="${n(0.55 + 0.45 * t)}">` + L([[-14, 0], [12, 0]], C.line, 5) + L([[3, -9], [13, 0], [3, 9]], C.line, 5) + '</g>', rot);
  const cross = (x, y, s) => G(x, y, s, O(0, 0, 20, C.red) + L([[-8, -8], [8, 8]], C.white, 6) + L([[8, -8], [-8, 8]], C.white, 6));
  const tick = (x, y, s) => G(x, y, s, O(0, 0, 20, '#1F7A4D') + L([[-9, 0], [-2, 8], [10, -8]], C.white, 6));
  const drops = (x, y, t) => [0, 1, 2].map((i) => { const k = (t + i / 3) % 1; return E(x + (i - 1) * 14, y + k * 34, 3.4, 5, C.water, `opacity="${n(1 - k * 0.7)}"`); }).join('');
  const bubbles = (x, y, t) => [[0, 0, 6], [14, -7, 4], [-13, -5, 5], [6, -15, 3.5]].map((b, i) => O(x + b[0], y + b[1] - 3 * Math.sin(6.28 * (t + i / 4)), b[2], '#FFFFFF', 'stroke="#9CC9DC" stroke-width="1.5"')).join('');
  const moon = (x, y) => P(`M${x} ${y - 20} a20 20 0 1 0 18 28 a16 16 0 1 1 -18 -28z`, C.yellow, 'stroke="#C9A91E" stroke-width="2"');
  const clockFace = (x, y, r, t) => O(x, y, r, C.white, `stroke="${C.line}" stroke-width="4"`) + L([[x, y - r * 0.62], [x, y]], C.line, 4) + G(x, y, 1, L([[0, 0], [0, -r * 0.45]], '#1F7A4D', 5), 30 + t * 60);

  // Close view of the affected forearm, coming in from the right.
  const bigArm = (o) => P('M330 78 L176 84 Q118 88 118 124 Q118 160 176 164 L330 170 Z', C.skin) + P('M176 164 L330 170 L330 158 L178 152 Q140 150 124 138 Q134 162 176 164Z', C.skinD, 'opacity=".45"') +
    P('M130 116 q8 8 0 17', 'none', `stroke="${C.skinD}" stroke-width="3" stroke-linecap="round"`) + (o && o.mark ? E(192, 116, 20, 12, C.red, 'opacity=".75"') + E(192, 116, 9, 5, '#8E1D12') : '');
  // Close view of a hand, wrist at the bottom.
  function hand(o) {
    const open = o.open === undefined ? 1 : o.open, turn = o.turn === undefined ? 1 : o.turn, tap = o.tap === undefined ? -1 : o.tap;
    let s = R(-17, 4, 34, 84, 12, C.skin);
    const f = [[-20, 30, -8], [-7, 38, -3], [7, 36, 3], [20, 27, 9]];
    let fingers = '';
    f.forEach(([x, len, lean], i) => {
      const o1 = tap === i ? 0.45 : open;
      const l = mix(5, len, o1), lx = mix(0, lean, o1);
      fingers += L([[x, -36], [x + lx, -36 - l]], C.skinD, 14.5) + L([[x, -36], [x + lx, -36 - l]], C.skin, 12);
    });
    s += fingers + R(-28, -44, 56, 54, 18, C.skin);
    if (turn > 0) s += P('M-14 -22 Q0 -12 15 -24 M-16 -8 Q-2 -2 6 4', 'none', `stroke="${C.skinD}" stroke-width="2.4" stroke-linecap="round"`);
    else s += [-20, -7, 7, 20].map((x) => L([[x - 3, -34], [x + 3, -34]], C.skinD, 2.4)).join('');
    const tip = tap >= 0 ? [f[tap][0] + 4, -52] : [mix(4, 46, open), mix(-22, -34, open)];
    s += L([[24, -6], [mix(26, 38, tap >= 0 ? 0.3 : open), -20], tip], C.skinD, 15.5) + L([[24, -6], [mix(26, 38, tap >= 0 ? 0.3 : open), -20], tip], C.skin, 13);
    return `<g transform="scale(${n(Math.max(0.12, Math.abs(turn)) * 100) / 100} 1)">${s}</g>`;
  }
  // Close view of the device: socket on the right, hook on the left.
  const device = (o) => P('M286 86 L176 98 Q160 100 160 124 Q160 148 176 150 L286 164 Q300 164 300 125 Q300 86 286 86Z', C.metal) + E(288, 125, 13, 39, '#2B3330') + E(290, 125, 9, 31, '#0D120F') +
    P('M238 91 L262 88.6 L262 161 L238 158Z', C.cuff) + L([[230, 90], [150, 104], [142, 116]], C.line, 3) + hook([160, 124], 90, o && o.open ? o.open : 0.25) + G(160, 124, 1.5, O(0, 0, 6, C.metalD)) + [190, 214].map((x) => O(x, 124, 4, C.metalD)).join('');
  const wipe = (x, y) => P(`M${n(x - 20)} ${n(y - 14)} Q${n(x)} ${n(y - 26)} ${n(x + 20)} ${n(y - 12)} L${n(x + 24)} ${n(y + 14)} Q${n(x)} ${n(y + 24)} ${n(x - 22)} ${n(y + 14)}Z`, C.cloth, `stroke="${C.clothD}" stroke-width="2"`);
  const sock = (x, y, s, rot) => G(x, y, s, P('M-17 -40 H17 V22 Q17 42 0 42 Q-17 42 -17 22Z', C.white, 'stroke="#A9B2AE" stroke-width="3"') + R(-17, -40, 34, 9, 3, C.cuff), rot);
  const shirtFlat = (x, y, s) => G(x, y, s, P('M-34 -22 L-14 -32 Q0 -22 14 -32 L34 -22 L48 6 L32 14 L28 4 L28 36 L-28 36 L-28 4 L-32 14 L-48 6Z', C.shirt, `stroke="${C.shirtD}" stroke-width="2.5"`) + L([[0, -24], [0, 36]], C.shirtD, 2.5) + [-10, 4, 18].map((v) => O(5, v, 2.4, C.white)).join(''));
  const halfShirt = (side) => (side === 'aff' ? P('M160 98 L176 92 Q204 94 208 104 L202 206 L164 206Z', C.shirt) : P('M160 98 L144 92 Q116 94 112 104 L118 206 L160 206Z', C.shirt));

  const swing = (t) => Math.sin(t * Math.PI * 4); // two small strokes per cycle
  const S = {
    shirt: [
      (t) => person({ vest: 1, legs: 1, hand: at(t, [104, 168], [138, 196]), limb: [214, 168], back: shirtFlat(160, mix(188, 204, t), 0.95) }),
      (t) => person({ vest: 1, legs: 1, limb: at(t, [226, 178], [232, 160]), hand: at(t, [214, 206], [206, 168]), affOver: (s, e, c) => L([c, at(mix(0.95, 0.15, t), c, e)], C.shirt, 26), back: shirtFlat(160, 208, 0.7) }),
      (t) => person({ vest: 1, legs: 1, limb: [226, 168], hand: at(t, [212, 156], [194, 108]), affOver: (s, e, c) => L([c, e, at(t, e, s)], C.shirt, 25), over: t > 0.75 ? halfShirt('aff') : '' }),
      (t) => person({ vest: 1, legs: 1, limb: [220, 176], over: halfShirt('aff') + (t > 0.7 ? halfShirt('good') : ''), affOver: (s, e, c) => L([s, e, c], C.shirt, 25), hand: at(t, [92, 118], [88, 178]), goodOver: (s, e, h) => L([s, at(seg(t, 0.2, 1), s, e), at(seg(t, 0.4, 1) * 0.8, e, h)], C.shirt, 25), mid: arrow(66, 100, 80, t) }),
      (t) => person({ legs: 1, limb: [220, 180], affOver: (s, e, c) => L([s, e, c], C.shirt, 25), hand: at(t, [150, 192], [152, 118]), mid: L([[160, 98], [160, 206]], C.shirtD, 3) + [190, 166, 142, 118].map((y) => O(160, y, 4, y >= mix(196, 116, t) ? C.yellow : C.white)).join('') })
    ],
    eat: [
      (t) => person({ hand: at(t, [96, 172], [116, 176]), limb: [214, 176], front: damp(160, 180, 116) + plate(160, mix(160, 180, t)) }),
      (t) => person({ limb: [214, 176], hand: at(t, [176, 172], [140, 172]), mid: damp(160, 180, 116) + plate(160, 180), front: rice(mix(160, 124, t), 172, 1.1) }),
      (t) => person({ limb: [214, 176], hand: at(t, [130, 170], [148, 84]), mid: damp(160, 180, 116) + plate(160, 180) + rice(178, 173, 1), front: G(...at(t, [130, 160], [152, 75]), 0.7, rice(0, 0, 1)) }),
      (t) => person({ limb: [214, 176], hand: at(t, [92, 168], [130, 96]), mid: plate(180, 180), front: glass(...at(t, [104, 184], [144, 104]), 0.5) + O(...at(t, [93, 168], [131, 94]), 10, C.skin) })
    ],
    wash: [
      (t) => person({ vest: 1, legs: 1, hand: at(t, [92, 176], [82, 190]), limb: [216, 178], front: bucket(58, 236) + mug(mix(88, 74, t), 192) }),
      (t) => person({ vest: 1, legs: 1, hand: at(t, [78, 168], [62, 192]), limb: [216, 178], front: bucket(58, 236) + tick(270, 60, mix(0.8, 1, t)) }),
      (t) => person({ vest: 1, legs: 1, limb: [216, 178], hand: at(t, [92, 150], [92, 168]), front: L([[92, mix(150, 168, t)], [92, mix(166, 184, t)]], C.line, 2.5) + R(76, mix(164, 182, t), 32, 36, 10, 'none', `stroke="${C.metalD}" stroke-width="2" stroke-dasharray="3 3"`) + R(82, mix(172, 190, t), 20, 22, 6, '#F4A7B9') }),
      (t) => person({ vest: 1, legs: 1, limb: [220, 178], hand: [mix(122, 142, 0.5 + swing(t) / 2), 206], back: R(108, 202, 52, 20, 7, C.white, `stroke="${C.steelD}" stroke-width="2"`), front: bubbles(120, 194, t) }),
      (t) => person({ vest: 1, legs: 1, limb: [222, 160], hand: [mix(204, 224, 0.5 + swing(t) / 2), 164], front: wipe(mix(212, 230, 0.5 + swing(t) / 2), 158) + drops(60, 60, t) })
    ],
    open: [
      (t) => person({ legs: 1, limb: [218, 174], hand: at(t, [110, 150], [136, 172]), front: bottle(160, mix(212, 226, t), 0) + arrow(108, 214, 0, t) + arrow(212, 214, 180, t) }),
      (t) => person({ legs: 1, limb: [218, 174], hand: at(t, [108, 120], [148, 152]), back: bottle(160, 226, 0), front: wipe(...at(t, [118, 116], [160, 162])) }),
      (t) => person({ legs: 1, limb: [218, 174], hand: at(t, [142, 158], [168, 156]), back: bottle(160, 226, t), front: P('M130 142 Q160 118 190 142', 'none', `stroke="${C.line}" stroke-width="5" stroke-linecap="round"`) + L([[178, 140], [191, 143], [193, 129]], C.line, 5) }),
      (t) => person({ legs: 1, sad: 1, limb: [218, 174], hand: at(t, [112, 160], [122, 112]), front: G(...at(t, [122, 168], [136, 100]), 0.7, bottle(0, 0, 0), 38) + cross(262, 64, mix(1, 1.15, t)) })
    ],
    wear: [
      (t) => bigArm({}) + G(mix(150, 210, t), 118, 1, O(0, 0, 34, '#FFFFFF', `fill-opacity=".35" stroke="${C.line}" stroke-width="6"`) + L([[24, 24], [48, 50]], C.line, 9)),
      (t) => bigArm({}) + P(`M${n(mix(130, 262, t))} 82 L176 81 Q112 86 112 124 Q112 164 176 167 L${n(mix(130, 262, t))} 169 Z`, C.white, 'stroke="#A9B2AE" stroke-width="3"') + R(mix(124, 256, t), 79, 13, 93, 5, C.cuff) + G(mix(122, 254, t), 176, 0.7, hand({ open: 0.2 })),
      (t) => `<g transform="translate(${n(mix(96, 34, t))} 0)">${bigArm({})}${P('M236 80 L176 81 Q112 86 112 124 Q112 164 176 167 L236 169Z', C.white, 'stroke="#A9B2AE" stroke-width="3"')}</g>` + `<g transform="translate(${n(mix(-124, -96, t))} 0)">${device({})}</g>` + arrow(210, 210, 180, t),
      (t) => person({ dev: 1, limb: [222, 178], hand: at(t, [186, 116], [118, 104]), table: false, mid: P(`M202 104 Q${n(mix(200, 160, t))} ${n(mix(120, 128, t))} ${n(mix(188, 116, t))} ${n(mix(122, 100, t))}`, 'none', `stroke="${C.line}" stroke-width="8" stroke-linecap="round"`) + P(`M202 104 Q${n(mix(200, 160, t))} ${n(mix(120, 128, t))} ${n(mix(188, 116, t))} ${n(mix(122, 100, t))}`, 'none', `stroke="${C.cuff}" stroke-width="4" stroke-linecap="round"`) }),
      (t) => person({ dev: 1, limb: [222, 178], hand: [112, 176], front: clockFace(52, 62, 32, t) })
    ],
    grip: [
      (t) => person({ dev: 1, limb: [222, 168], hand: at(t, [104, 170], [142, 174]), front: sponge(mix(118, 166, t), 185, 30) }),
      (t) => person({ dev: 1, ea: at(t, [240, 146], [236, 142]), limb: at(t, [222, 172], [202, 160]), open: t, hand: [110, 176], front: sponge(158, 185, 30) + arrow(268, 118, 180, t) }),
      (t) => person({ dev: 1, ea: at(seg(t, 0, 0.5), [240, 142], [224, 140]), limb: at(seg(t, 0, 0.5), [208, 158], [184, 162]), open: 1 - seg(t, 0.55, 1) * 0.5, hand: [110, 176], back: sponge(164, 185, mix(30, 25, seg(t, 0.6, 1))) }),
      (t) => person({ dev: 1, ea: [224, mix(140, 122, t)], limb: [184, mix(162, 134, t)], open: 0.5, hand: [110, 176], back: sponge(164, mix(185, 157, t), 25), front: arrow(258, 130, -90, t) }),
      (t) => person({ dev: 1, limb: [222, 176], open: 0, hand: at(t, [150, 150], [192, 116]), front: sponge(150, 185, 30) + P('M224 92 q12 -10 6 -24 M240 100 q18 -14 10 -36', 'none', `stroke="${C.line}" stroke-width="4" stroke-linecap="round" opacity="${n(0.3 + 0.7 * t)}"`) })
    ],
    help: [
      (t) => person({ dev: 1, ea: [238, 146], limb: [206, 162], open: 0.5, hand: [mix(140, 162, 0.5 + swing(t) / 2), 146], back: glass(186, 187, 0.6), front: L([[mix(146, 166, 0.5 + swing(t) / 2), 138], [mix(180, 188, 0.5 + swing(t) / 2), 176]], C.steelD, 4) }),
      (t) => person({ dev: 1, ea: [236, 148], limb: [212, 168], open: 0.2, hand: [mix(128, 160, t), 172 + swing(t) * 2], back: P('M108 180 L212 180 L222 192 L98 192Z', C.white, `stroke="${C.steelD}" stroke-width="2"`), front: L([[mix(122, 154, t), 158], [mix(134, 166, t), 184]], C.yellow, 5) + L([[122, 186], [mix(124, 160, t), 186]], C.line, 2.5) }),
      (t) => person({ dev: 1, table: false, limb: [226, mix(176, 168, t)], open: 0, hand: [104, 184], front: bag(229, mix(190, 182, t)) }),
      (t) => person({ dev: 1, sad: 1, table: false, limb: at(t, [232, 156], [210, 176]), hand: [110, 180], front: P(`M276 200 q-22 -20 -8 -44 q2 12 10 12 q-4 -18 10 -30 q2 20 14 30 q8 18 -8 32z`, '#EF7B2D') + P('M280 200 q-12 -10 -2 -24 q8 6 10 14 q4 6 -2 10z', C.yellow) + cross(272, 92, mix(0.95, 1.1, t)) })
    ],
    skin: [
      (t) => bigArm({}) + `<g transform="translate(${n(mix(-36, -124, t))} 0)">${device({})}</g>` + moon(272, 40) + arrow(150, 208, 180, t),
      (t) => bigArm({}) + `<g transform="translate(${n(mix(150, 230, t))} 206)">${R(-34, -24, 68, 38, 8, C.metalD)}${R(-28, -19, 56, 28, 5, '#CFE8F2')}${P('M-18 6 L-2 -16 M-4 6 L10 -14', 'none', 'stroke="#FFFFFF" stroke-width="4" stroke-linecap="round"')}</g>` + G(mix(176, 256, t), 46, 1, P('M-26 0 Q0 -22 26 0 Q0 22 -26 0Z', C.white, `stroke="${C.line}" stroke-width="4"`) + O(0, 0, 8, C.line)),
      (t) => bigArm({}) + drops(176, 26, t) + G(mix(150, 226, 0.5 + swing(t) / 2), 156, 0.85, hand({ open: 0.5 })) + bubbles(mix(150, 226, 0.5 + swing(t) / 2), 100, t) + R(48, 196, 46, 26, 9, '#F4A7B9') + bubbles(72, 190, t),
      (t) => bigArm({}) + wipe(168 + 40 * Math.round(t), mix(92, 104, Math.abs(Math.sin(t * 9)))) + G(168 + 40 * Math.round(t), 160, 0.8, hand({ open: 0.35 })),
      (t) => bigArm({ mark: 1 }) + O(192, 116, mix(28, 34, t), 'none', `stroke="${C.red}" stroke-width="5"`) + cross(66, 60, 1) + G(262, 40, 1, R(-26, -20, 52, 40, 8, C.white, `stroke="${C.line}" stroke-width="3"`) + R(-5, -13, 10, 26, 2, C.red) + R(-13, -5, 26, 10, 2, C.red))
    ],
    clean: [
      (t) => device({}) + wipe(mix(300, 276, 0.5 + swing(t) / 2), 126) + bubbles(286, 84, t) + G(mix(304, 282, 0.5 + swing(t) / 2), 178, 0.75, hand({ open: 0.3 })),
      (t) => device({}) + moon(66, 62) + drops(230, 172, t),
      (t) => R(60, 34, 200, 5, 2, C.metalD) + sock(112, 104, 1.25, swing(t) * 3) + sock(206, 104, 1.25, -swing(t) * 3) + drops(112, 166, t) + drops(206, 170, (t + 0.4) % 1),
      (t) => device({}) + P('M296 104 Q250 34 170 40 Q110 46 96 84', 'none', `stroke="${C.line}" stroke-width="10" stroke-linecap="round"`) + P('M296 104 Q250 34 170 40 Q110 46 96 84', 'none', `stroke="${C.cloth}" stroke-width="5" stroke-linecap="round"`) + O(...[[230, 48], [176, 104], [202, 124]][Math.min(2, Math.floor(t * 3))], 24, 'none', `stroke="${C.line}" stroke-width="5"`),
      (t) => device({ open: 0.8 }) + P('M206 98 L214 116 L204 126 L216 150', 'none', `stroke="${C.red}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"`) + cross(80, 60, mix(1, 1.12, t))
    ]
  };

  const wrap = (inner, flip, cls) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 240" ${cls ? `class="${cls}"` : ''} aria-hidden="true" focusable="false">${flip ? `<g transform="translate(320 0) scale(-1 1)">${inner}</g>` : inner}</svg>`;
  // A still picture shows the step nearly finished.
  const step = (id, i, side, t) => wrap(S[id][i](t === undefined ? 0.8 : t), side === 'left');

  // Two matching hands for mirror practice. s is seconds into the movement.
  function hands(move, s) {
    const wave = 0.5 - 0.5 * Math.cos(s * 2 * Math.PI / 6); // one slow cycle every 6 seconds
    let o = { open: 0.75 }, rot = 0;
    if (move === 'fist') o = { open: 1 - wave };
    if (move === 'turn') o = { open: 0.9, turn: Math.cos(s * 2 * Math.PI / 6) };
    if (move === 'tap') { const k = Math.floor(s / 1.5) % 6, i = [3, 2, 1, 0, 1, 2][k]; o = { open: 0.95, tap: (s % 1.5) < 0.95 ? i : -1 }; }
    if (move === 'bend') { o = { open: 0.9 }; rot = (wave - 0.5) * 44; }
    const h = `<g transform="translate(92 150) rotate(${n(rot)}) scale(1.25)">${hand(o)}</g>`;
    return wrap(h + `<g transform="translate(320 0) scale(-1 1)">${h}</g>`);
  }
  // Setup pictures
  const side = (affected) => wrap(person({ limb: [214, 176], hand: [106, 178], table: false }) + O(217, 160, 34, 'none', `stroke="${C.line}" stroke-width="5" stroke-dasharray="9 7"`), affected === 'left');
  const hasDevice = (yes, s) => wrap(person({ dev: yes, limb: [218, 180], hand: [106, 178], table: false }), s === 'left');

  const api = { step, hands, side, hasDevice, SCENES: S };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LC_ART = api;
})(this);
