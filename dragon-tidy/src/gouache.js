// Sárkányrend – the storybook look of the first hall ("Aranyló mesekönyv"): opaque gouache in three colours, honey, forest green and
// wine red, lit by a low afternoon sun from the west. Only canvases and numbers live here; room.js, lite.js and game.js ask for them.
// In every other hall only its light and brush are used, not its pictures.
(() => {
'use strict';
if (window.LOOK !== 'a') return;
const TAU = Math.PI * 2; let sd = 4711;
const R = () => (sd = sd * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * R(), hsl = (h, s, l, a = 1) => `hsla(${h},${s}%,${l}%,${a})`;
const cv = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
// One stroke of a flat brush: a body with a ragged end and a few bristle marks. The ink is opaque enough to show its own edge.
function dab(g, x, y, l, w, a, h, s, li, al) {
  const c = Math.cos(a), n = Math.sin(a), b = rr(-.25, .25) * w, P = (u, v) => [x + u * c - v * n, y + u * n + v * c], q = (u, v, u2, v2) => { const p = P(u, v), r = P(u2, v2); g.quadraticCurveTo(p[0], p[1], r[0], r[1]); };
  g.fillStyle = hsl(h, s, li, al); g.beginPath(); g.moveTo(...P(-l / 2, -w * .3)); q(0, -w * .62 + b, l * .46, -w * .42); g.lineTo(...P(l * rr(.4, .52), -w * .12)); g.lineTo(...P(l * rr(.38, .5), w * .14)); g.lineTo(...P(l * .47, w * .4)); q(0, w * .6 + b, -l / 2, w * .32); q(-l * .56, 0, -l / 2, -w * .3); g.fill();
  if (w > 4) { g.lineWidth = Math.max(.7, w * .09); for (let k = 0; k < 2; k++) { const v = rr(-.36, .36) * w; g.strokeStyle = hsl(h, s, li + (k ? 7 : -7), al * .55); g.beginPath(); g.moveTo(...P(-l * rr(.2, .46), v)); q(0, v + b, l * rr(.25, .5), v); g.stroke(); } }
}
function blockPath(g, x, y, w, h, r) { // a stone cut by hand: no straight line, no sharp corner
  const j = () => rr(-1.6, 1.6); g.beginPath(); g.moveTo(x + r, y + j()); g.quadraticCurveTo(x + w / 2, y + j() * 1.6, x + w - r, y + j()); g.quadraticCurveTo(x + w, y, x + w + j(), y + r); g.quadraticCurveTo(x + w + j() * 1.4, y + h / 2, x + w + j(), y + h - r);
  g.quadraticCurveTo(x + w, y + h, x + w - r, y + h + j()); g.quadraticCurveTo(x + w / 2, y + h + j() * 1.6, x + r, y + h + j()); g.quadraticCurveTo(x, y + h, x + j(), y + h - r); g.quadraticCurveTo(x + j() * 1.4, y + h / 2, x + j(), y + r); g.quadraticCurveTo(x, y, x + r, y + j()); g.closePath();
}
// Masonry, tileable in both directions. pick() gives a stone its colour; the light comes from the upper left.
function stones(W, H, rows, minW, maxW, gap, joint, pick, split) {
  return cv(W, H, g => {
    g.fillStyle = hsl(...joint); g.fillRect(0, 0, W, H); for (let k = 0; k < 160; k++) dab(g, R() * W, R() * H, rr(20, 60), rr(5, 12), rr(-.4, .4), joint[0] + rr(-14, 18), joint[1], joint[2] + rr(-4, 5), .6);
    function one(x, y, w, h) {
      const [hu, sa, li] = pick(), s0 = sd; let after = s0;
      for (const X of x + w > W ? [x, x - W] : [x]) {
        sd = s0; const a = X + gap, b = y + gap, c = w - 2 * gap, d = h - 2 * gap, r = Math.min(c, d) * rr(.16, .26); g.save(); blockPath(g, a, b, c, d, r); g.fillStyle = hsl(hu, sa, li); g.fill(); g.clip();
        const n = c * d / 520; for (let k = 0; k < n; k++) { const v = R(); dab(g, a + R() * c, b + v * d, rr(18, 52), rr(7, 17), rr(-.35, .25), hu + rr(-5, 6), sa * rr(.85, 1.15), li + (.5 - v) * 9 + rr(-5, 5), .5); }
        for (let u = 0; u < c; u += rr(16, 34)) dab(g, a + u, b + d - rr(1, 5), rr(24, 46), rr(7, 13), rr(-.1, .1), hu + 26, sa * .8, li - 16, .5); // shade below, leaning to green
        for (let u = d * .2; u < d; u += rr(16, 30)) dab(g, a + c - rr(0, 4), b + u, rr(18, 34), rr(6, 10), 1.57 + rr(-.1, .1), hu + 24, sa * .8, li - 13, .45);
        for (let u = r; u < c - r; u += rr(14, 40)) if (R() < .82) dab(g, a + u, b + rr(3, 5.5), rr(20, 40), rr(3.5, 6), rr(-.06, .06), 42, 66, Math.min(90, li + 20), .7); // creamy edge above and on the left
        for (let u = r; u < d - r; u += rr(12, 26)) if (R() < .6) dab(g, a + rr(3, 5), b + u, rr(12, 26), rr(3, 5), 1.57 + rr(-.06, .06), 45, 74, Math.min(91, li + 20), .7);
        if (R() < .2) { let q = a + c * rr(.2, .8), t = b; g.strokeStyle = hsl(hu + 20, sa * .7, li - 24, .75); g.lineWidth = 2; g.beginPath(); g.moveTo(q, t); for (let k = 0; k < 4; k++) g.lineTo(q += rr(-9, 9), t += d * .13); g.stroke(); }
        g.restore(); after = sd;
      }
      sd = after;
    }
    for (let r = 0, y = 0; r < rows; r++) { const h = H / rows, x0 = rr(0, W * .1); let x = 0; while (x < W - 2) { let w = rr(minW, maxW) * W; if (W - x - w < minW * W) w = W - x; if (split && R() < .28) { const c = h * rr(.42, .58); one(x + x0, y, w, c); one(x + x0, y + c, w, h - c); } else one(x + x0, y, w, h); x += w; } y += h; }
  });
}
const around = (g, S, x, y, m, f) => { const s0 = sd; let s1 = s0; for (const a of [0, -S, S]) for (const b of [0, -S, S]) if (x + a > -m && x + a < S + m && y + b > -m && y + b < S + m) { sd = s0; f(x + a, y + b); s1 = sd; } sd = s1; };
const G = window.GOUACHE = {
  // the sun: direction towards it, and the pools it throws through the five west windows (the same sum runs in lite.js)
  SX: .36, SZ: .2, dir: [-.925, .333, .185], honey: '#d9a94e', green: '#2f5f3c', wine: '#8c1f2e',
  sun(x, y, z) {
    const s = x + 16, h = y + s * .36, w = z + s * .2, u = Math.abs(((w / 4.5 + .5) % 1 + 1) % 1 - .5) * 4.5; if (h < 4.7 || h > 7.45 || Math.abs(w) > 11) return 0;
    const sm = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }, tip = 1.02 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (h - 6.1) / 1.35), 2)));
    let a = sm(tip, tip - .2, u) * sm(4.7, 4.86, h); a *= 1 - .62 * sm(.1, .035, u); for (const b of [5.42, 6.14]) a *= 1 - .62 * sm(.075, .025, Math.abs(h - b)); // the bars of the window
    if (x > -8.4) { const q = z + (x + 8.5) * .2; if (Math.abs(q) < 9) a *= sm(.34, .52, Math.abs(((q / 6 + .5) % 1 + 1) % 1 - .5) * 6); } return a; // the pillars stand in the way
  },
  wall: () => stones(1024, 512, 6, .085, .16, 2.6, [58, 30, 27], () => { const q = R(); return q < .1 ? [78, 20, rr(50, 57)] : q < .17 ? [20, 34, rr(54, 60)] : [rr(31, 39), rr(38, 50), rr(54, 70)]; }),
  floor: () => stones(1024, 512, 4, .105, .17, 3, [75, 24, 17], () => { const q = R(); return q < .2 ? [88, 15, rr(36, 41)] : q < .28 ? [22, 22, rr(37, 42)] : [rr(36, 48), rr(22, 30), rr(38, 50)]; }, true),
  // white-based, multiplied with the colour of the piece
  wood: () => cv(512, 512, (g, S) => {
    g.fillStyle = hsl(34, 48, 80); g.fillRect(0, 0, S, S); const K = [[120, 150, 1], [360, 380, .8], [250, 30, .6]];
    const line = (x, w, st, amp, ph) => { for (const o of [-S, 0, S]) { g.strokeStyle = st; g.lineWidth = w; g.beginPath(); for (let y = 0; y <= S; y += 16) { let q = x + amp * Math.sin(y / S * TAU + ph) + amp * .4 * Math.sin(y / S * TAU * 2 + ph * 3); for (const [a, b, m] of K) { const d = q - a, e = Math.hypot(d, (y - b) * .32); q += (d < 0 ? -1 : 1) * m * 15 * Math.exp(-e * e / 700); } y ? g.lineTo(q + o, y) : g.moveTo(q + o, y); } g.stroke(); } };
    g.lineCap = 'round'; for (let k = 0; k < 46; k++) line(R() * S, rr(8, 24), R() < .5 ? hsl(42, 80, 88, .4) : hsl(26, 48, 62, .34), rr(2, 9), R() * 6);
    for (let k = 0; k < 74; k++) line(R() * S, rr(1.2, 4), R() < .32 ? hsl(46, 90, 94, .7) : hsl(20, 50, 40, .5), rr(2, 9), R() * 6);
    for (const [a, b, m] of K) { for (let q = 5; q > 0; q--) { g.fillStyle = q % 2 ? hsl(22, 55, 40, .75) : hsl(34, 60, 68, .8); g.beginPath(); g.ellipse(a, b, q * 2.5 * m, q * 7 * m, .06, 0, TAU); g.fill(); } }
    for (let k = 0; k < 70; k++) around(g, S, R() * S, R() * S, 60, (x, y) => dab(g, x, y, rr(40, 110), rr(3, 9), 1.57 + rr(-.05, .05), R() < .5 ? 44 : 24, 60, R() < .5 ? 90 : 58, .3));
  }),
  stone: () => cv(512, 512, (g, S) => {
    g.fillStyle = hsl(46, 22, 84); g.fillRect(0, 0, S, S);
    for (let k = 0; k < 560; k++) { const l = R(); around(g, S, R() * S, R() * S, 70, (x, y) => dab(g, x, y, rr(36, 100), rr(10, 28), rr(.15, 1.1), l < .5 ? 46 : 88, l < .5 ? 46 : 18, l < .5 ? rr(86, 95) : rr(66, 80), .42)); }
    for (let k = 0; k < 60; k++) around(g, S, R() * S, R() * S, 40, (x, y) => dab(g, x, y, rr(12, 30), rr(2, 5), rr(0, 1.5), R() < .5 ? 46 : 60, 30, R() < .5 ? 97 : 52, .6));
  }),
  scales: () => cv(256, 256, (g, S) => {
    g.fillStyle = hsl(40, 60, 93); g.fillRect(0, 0, S, S); for (let k = 0; k < 90; k++) { const l = R(); around(g, S, R() * S, R() * S, 60, (x, y) => dab(g, x, y, rr(30, 70), rr(10, 24), rr(-.5, .5), l < .55 ? 44 : 8, 80, l < .55 ? 97 : 82, .4)); }
    g.lineCap = 'round'; for (let r = -1; r < 5; r++) for (let q = -1; q < 5; q++) { const x = q * 64 + (r & 1 ? 32 : 0), y = r * 64; g.lineWidth = 7; g.strokeStyle = hsl(6, 62, 42, .34); g.beginPath(); g.arc(x, y, 33, .25, Math.PI - .25); g.stroke(); g.lineWidth = 4; g.strokeStyle = hsl(44, 90, 96, .55); g.beginPath(); g.arc(x, y - 6, 31, .5, Math.PI - .7); g.stroke(); }
  }),
  // half the carpet's length; it is laid mirrored
  rug(g, w, h, pal) {
    sd = 99; const c = document.createElement('canvas').getContext('2d'), hs = q => { c.fillStyle = q; const v = parseInt(c.fillStyle.slice(1), 16), r = (v >> 16) / 255, e = (v >> 8 & 255) / 255, b = (v & 255) / 255, M = Math.max(r, e, b), m = Math.min(r, e, b), d = M - m, l = (M + m) / 2; return [d ? 60 * (M === r ? ((e - b) / d + 6) % 6 : M === e ? (b - r) / d + 2 : (r - e) / d + 4) : 0, d ? 100 * d / (1 - Math.abs(2 * l - 1)) : 0, l * 100]; };
    const P = pal.map(hs), u = w / 3.1, v = h / 8.7, fill = (n, x0, y0, x1, y1, j) => { g.save(); g.beginPath(); g.rect(x0, y0, x1 - x0, y1 - y0 + 40); g.clip(); g.fillStyle = hsl(...P[n]); g.fillRect(x0, y0, x1 - x0, y1 - y0 + 40); const q = (x1 - x0) * (y1 - y0) / 700; for (let k = 0; k < q; k++) dab(g, rr(x0, x1), rr(y0, y1), rr(26, 70), rr(5, 12), rr(-.09, .09), P[n][0] + rr(-5, 5), P[n][1] * rr(.85, 1.1), P[n][2] + rr(-j, j), .5); g.restore(); };
    fill(1, 0, 0, w, h, 4); fill(3, .1 * u, .1 * v, w - .1 * u, h, 7); fill(1, .2 * u, .2 * v, w - .2 * u, h, 4); fill(3, .5 * u, .5 * v, w - .5 * u, h, 7); fill(2, .56 * u, .56 * v, w - .56 * u, h, 5);
    const gold = (path, n, k) => { g.save(); g.scale(u, v); g.beginPath(); path(); g.restore(); g.lineJoin = 'round'; g.fillStyle = hsl(P[n][0], P[n][1], P[n][2] - (k || 0)); g.fill(); g.strokeStyle = hsl(44, 70, 74, .45); g.lineWidth = 1.6; g.stroke(); };
    for (let y = .35, k = 0; y < 8.8; y += .29, k++) for (const x of [.35, 2.75]) gold(() => k % 2 ? g.arc(x, y, .045, 0, TAU) : g.ellipse(x, y, .075, .1, 0, 0, TAU), 3, 4);
    for (let k = 0, y = 1.62; y < 8.8; y += 1.77, k++) { // medallions: a rose of leaves in a lobed frame
      const lobe = r => () => { for (let a = 0; a <= 48; a++) { const t = a / 48 * TAU, q = r * (1 + .13 * Math.cos(t * 4)); g.lineTo(1.55 + Math.sin(t) * q, y + Math.cos(t) * q); } }; gold(lobe(.72), 3); gold(lobe(.655), 1); gold(lobe(.5), 0);
      for (let a = 0; a < 8; a++) { const t = a / 8 * TAU, s = Math.sin(t), q = Math.cos(t); gold(() => { g.moveTo(1.55 + s * .1, y + q * .1); g.quadraticCurveTo(1.55 + s * .24 + q * .11, y + q * .24 - s * .11, 1.55 + s * .41, y + q * .41); g.quadraticCurveTo(1.55 + s * .24 - q * .11, y + q * .24 + s * .11, 1.55 + s * .1, y + q * .1); }, a % 2 ? 3 : 4, a % 2 ? 0 : 5); } gold(() => g.arc(1.55, y, .08, 0, TAU), 4);
      for (const x of [.95, 2.15]) gold(() => { g.moveTo(x, y + .72); g.quadraticCurveTo(x + .1, y + .88, x, y + 1.04); g.quadraticCurveTo(x - .1, y + .88, x, y + .72); }, 3, 5);
    }
    for (let k = 0; k < 230; k++) dab(g, R() * w, R() * h, rr(30, 90), rr(2, 5), rr(-.05, .05), R() < .5 ? 42 : 340, 40, R() < .5 ? 74 : 12, .12); // worn pile
  },
  // Tone only: .5 is the coin's own colour, below it falls to its warm shade, above it rises to cream (see LITE_COIN in lite.js)
  coin: () => cv(256, 256, (g, N) => {
    const grey = (v, a) => `rgba(${v},${v},${v},${a})`, ring = (r, w, v, a) => { g.strokeStyle = grey(v, a); g.lineWidth = w; for (let k = 0; k < 7; k++) { const s = R() * TAU; g.beginPath(); g.arc(rr(-.8, .8), rr(-.8, .8), r + rr(-.8, .8), s, s + rr(1.2, 3.4)); g.stroke(); } };
    { const e = g.createLinearGradient(0, 0, 26, 26); e.addColorStop(.1, grey(48, 1)); e.addColorStop(.5, grey(108, 1)); e.addColorStop(.72, grey(150, 1)); e.addColorStop(.92, grey(250, 1)); g.fillStyle = e; g.fillRect(0, 0, N, N); g.fillStyle = grey(125, 1); g.fillRect(64, 0, N, N); g.fillRect(0, 64, N, N); } // the corner holds the coin's edge
     g.translate(N / 2, N / 2); g.lineCap = 'round'; g.fillStyle = grey(150, 1); g.beginPath(); g.arc(0, 0, 124, 0, TAU); g.fill();
    g.save(); g.beginPath(); g.arc(0, 0, 124, 0, TAU); g.clip(); for (let k = 0; k < 120; k++) { const a = R() * TAU, r = Math.sqrt(R()) * 118; g.save(); dab(g, Math.cos(a) * r, Math.sin(a) * r, rr(24, 64), rr(9, 20), rr(.4, .9), 0, 0, rr(42, 73), .5); g.restore(); } g.restore();
    ring(119, 9, 206, .7); ring(108, 8, 88, .75); ring(101, 2.5, 190, .6);
    for (let i = 0; i < 20; i++) { const a = i / 20 * TAU, x = Math.sin(a) * 86, y = Math.cos(a) * 86; g.fillStyle = grey(88, .8); g.beginPath(); g.arc(x + 1.6, y + 2, 6, 0, TAU); g.fill(); g.fillStyle = grey(200, .95); g.beginPath(); g.arc(x, y, 4.8, 0, TAU); g.fill(); }
    const flame = () => { g.beginPath(); g.moveTo(2, -62); g.bezierCurveTo(12, -26, 52, -8, 37, 28); g.bezierCurveTo(27, 56, -27, 56, -38, 26); g.bezierCurveTo(-46, 0, -17, -10, -14, -30); g.bezierCurveTo(-5, -26, 0, -38, 2, -62); };
    g.save(); g.translate(3, 4); flame(); g.fillStyle = grey(66, .85); g.fill(); g.lineWidth = 5; g.strokeStyle = grey(66, .6); g.stroke(); g.restore(); flame(); g.fillStyle = grey(214, 1); g.fill(); g.save(); flame(); g.clip(); for (let k = 0; k < 26; k++) dab(g, rr(-42, 42), rr(-50, 52), rr(20, 40), rr(6, 12), rr(1, 1.7), 0, 0, rr(72, 96), .5); g.restore();
    g.fillStyle = grey(92, 1); g.beginPath(); g.moveTo(1, -12); g.bezierCurveTo(9, 7, 22, 15, 14, 30); g.bezierCurveTo(6, 41, -11, 40, -15, 28); g.bezierCurveTo(-20, 13, -2, 8, 1, -12); g.fill();
    for (let k = 0; k < 14; k++) { const a = R() * TAU, r = rr(20, 104), x = Math.cos(a) * r, y = Math.sin(a) * r, t = R() * TAU, l = rr(8, 30); g.strokeStyle = grey(k % 3 ? 224 : 80, .5); g.lineWidth = rr(1, 2.2); g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(t) * l, y + Math.sin(t) * l); g.stroke(); } // scratches
  }),
  windows(g) { // left: the rose; right: a lancet with evening sky and hills behind the leading
    const LEAD = hsl(38, 34, 17), W = 768; sd = 321;
    const sky = (x0, w) => { const a = g.createLinearGradient(0, 0, 0, 512); a.addColorStop(0, '#fbe3a0'); a.addColorStop(.55, '#fff2c4'); a.addColorStop(1, '#ffd987'); g.fillStyle = a; g.fillRect(x0, 0, w, 512); for (let k = 0; k < 60; k++) dab(g, x0 + R() * w, R() * 420, rr(50, 130), rr(12, 30), rr(-.2, .1), rr(38, 50), 90, rr(80, 94), .4); };
    sky(0, 512); g.save(); g.translate(256, 256); const C = [[42, 88, 60], [354, 62, 38], [135, 34, 38], [36, 90, 70]];
    for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); const c = C[k % 4]; g.fillStyle = hsl(...c); g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(74, -150, 48, -238, 0, -238); g.bezierCurveTo(-48, -238, -74, -150, 0, -92); g.fill(); g.save(); g.clip(); for (let i = 0; i < 16; i++) dab(g, rr(-46, 46), rr(-235, -100), rr(30, 70), rr(9, 20), rr(1, 2), c[0] + rr(-6, 8), c[1], c[2] + rr(-4, 16), .5); g.restore(); g.lineWidth = 9; g.strokeStyle = LEAD; g.stroke(); g.restore(); }
    g.fillStyle = '#ffedb0'; g.beginPath(); g.arc(0, 0, 86, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = LEAD; g.stroke(); g.fillStyle = '#9c2734'; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(14, -26, 46, -14, 34, 26); g.bezierCurveTo(26, 56, -26, 56, -34, 26); g.bezierCurveTo(-40, 4, -20, 0, -18, -20); g.bezierCurveTo(-8, -14, 0, -30, 0, -62); g.fill();
    g.fillStyle = '#ffc650'; g.beginPath(); g.moveTo(2, -14); g.bezierCurveTo(12, 8, 22, 14, 14, 32); g.bezierCurveTo(8, 44, -12, 44, -16, 28); g.bezierCurveTo(-18, 12, 0, 8, 2, -14); g.fill(); g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.lineWidth = 18; g.stroke(); g.restore();
    g.save(); g.beginPath(); g.rect(512, 0, 256, 512); g.clip(); sky(512, 256); [[66, 36, 62, 400], [92, 32, 46, 440]].forEach(([h, s, l, y], i) => { g.fillStyle = hsl(h, s, l); g.beginPath(); g.moveTo(512, 512); for (let x = 512; x <= W; x += 16) g.lineTo(x, y - 22 * Math.sin((x - 512) * .02 + i * 2)); g.lineTo(W, 512); g.fill(); for (let k = 0; k < 22; k++) dab(g, 512 + R() * 256, y + rr(6, 60), rr(20, 60), rr(6, 14), rr(-.3, .3), h + rr(-8, 8), s, l + rr(-6, 8), .5); });
    g.strokeStyle = LEAD; g.lineWidth = 6; g.beginPath(); for (let k = -4; k < 8; k++) { g.moveTo(512 + k * 85, 0); g.lineTo(512 + k * 85 + 340, 512); g.moveTo(512 + k * 85, 0); g.lineTo(512 + k * 85 - 340, 512); } g.stroke(); g.lineWidth = 14; g.strokeRect(512, 0, 256, 512); g.restore();
  },
  // ---------- shading, for lite.js. The light of a hall: sun on the faces that look towards dir, shadow on those that look away; low and high
  // come from the ground and the sky; patches: the pools of the five west windows, only there where these windows are.
  light: (H, U) => H.n === 1 ? { dir: G.dir, sun: [.74, .50, .27], shadow: [.17, .235, .15], low: [.10, .062, .02], high: [.15, .135, .09], add: [.12, .085, .04], lamp: H.lamp, patches: true }
    : { dir: U.unit(H.dir), sun: U.mix([1.02, .72, .37], U.hue(H.sun, 1), .25), shadow: U.mix([.15, .26, .15], U.hue(H.low, .28), .25), low: U.mix([.12, .08, .035], U.hue(H.low, .14), .4), high: U.mix([.19, .175, .12], U.hue(H.high, .24), .5), add: [.12, .085, .04], lamp: H.lamp, floor: H.floor || 1, patches: false },
  style: (L, U) => ({ key: 'a', tone: false,
    head: L.patches ? `
float sunAt(vec3 p) {
  float s = p.x + 16., h = p.y + s * .36, w = p.z + s * .2, u = abs(fract(w / 4.5 + .5) - .5) * 4.5;
  float a = smoothstep(1.12, .78, u) * smoothstep(4.6, 5., h) * smoothstep(7.45, 6.9, h) * step(abs(w), 11.), q = p.z + (p.x + 8.5) * .2;
  return p.x > -7.9 && abs(q) < 9. ? a * smoothstep(.3, .6, abs(fract(q / 6. + .5) - .5) * 6.) : a;
}
` : 'varying vec2 vPap;\n',
    body: `
const vec3 S = ${U.vec(L.dir)}; float w = dot(ln, S), up = ln.y * .5 + .5;
vec3 lit = mix(${U.vec(L.shadow)}, ${U.vec(L.sun)}, smoothstep(-.8, .95, w)) + mix(${U.vec(L.low)}, ${U.vec(L.high)}, up);
${L.patches ? `float sun = sunAt(lp + ln * .04) * clamp(w * 1.1 + .3, 0., 1.);
lit += vec3(1.75, 1.10, .46) * sun;` : 'float sun = 0.; ' + U.own('.5')}
${L.lamp ? `{ vec3 d = ${U.vec(L.lamp)} - lp; float q = length(d); lit += vec3(.62, .44, .23) * max(dot(ln, d / q), 0.) * smoothstep(.82, .95, dot(-d / q, normalize(vec3(-1.5, -6., -6.4)))); }` : ''}
#ifdef LITE_BAKE
lit += bake * uFlick * vec3(.12, .115, .10);
#else
lit += ${U.vec(L.add)};
#endif
vec3 r = reflect(-lv, ln); float sheen = pow(max(dot(r, S), 0.), 3.);
if (metal > .25) lit = lit * .8 + vec3(1.15, .84, .46) * (.16 * smoothstep(-.3, .8, r.y) + .9 * sheen) * metal; // old metal: one broad soft light, no mirror
#ifdef LITE_COIN
lit = vec3(${L.patches ? '.20' : '.33'} + .22 * up + .20 * w + .55 * sheen, sun, 0.);
#endif
vLit = lit;
`,
    vary: L.patches ? '' : 'uniform sampler2D uPaper; varying vec2 vPap;\n', uniforms: o => L.patches ? null : { uPaper: brushTex() }, defs: () => '',
    map: 'float cT = sqrt(texture2D(map, vMapUv).r);', // the coin's picture is a tone, its colour comes from the metal
    paint: o => (o.coin ? `vec3 c = diffuseColor.rgb; float tn = cT * vLit.x * 2.; outgoingLight = mix(c * c * vec3(.62, .50, .34), c, smoothstep(.12, .72, tn)); outgoingLight = mix(outgoingLight, mix(c, vec3(1., .86, .54), .5) * 2.1, smoothstep(.72, 1.55, tn)) * (vec3(.80, .74, .64) + vec3(1.7, 1.18, .56) * vLit.y);\n`
      : o.floor ? `vec3 fl = texture2D(floorMap, vFl).rgb, fs = vec3(2.9, 1.8, .74) * ${L.patches ? 'fl.g' : '0.'} * (.3 + .7 * fl.r);\noutgoingLight *= vLit * mix(vec3(.17, .24, .11), vec3(.80, .72, .60), fl.r) * ${L.patches ? '(.72 + .5 * fl.b)' : 'mix(vec3(.80, .92, .72), vec3(1.40, 1.26, 1.06), smoothstep(.25, .75, fl.b)) * ' + U.num(L.floor)} + fs;\n`
        : (L.patches ? '' : BRUSH) + U.emit(o) + 'outgoingLight = outgoingLight * vLit + em + vGlow;\n')
      + `{ vec3 o = outgoingLight; float m = max(o.r, max(o.g, o.b)); outgoingLight = mix(o * (1. - exp(-1.5 * m)) / max(m, .001), 1. - exp(-1.5 * o), .45); outgoingLight = mix(vec3(.012, .016, .008), vec3(1., .98, .93), outgoingLight); }\n`, // the tone curve of paper: no black, no burnt white
    coin: { h: .025, up: .99, tilt: .3, edge(put, x, z, R, j) { const q = j % 2 ? .028 : 0; put(x * R, .025, z * R, x, .55, z, .075 + q, .925 + q); put(x * R, -.025, z * R, x, -.55, z, .02 + q, .98 + q); } }
  })
};
// Halls whose things have no painted picture of their own get the marks of the brush here: one small tile, laid on in the thing's own space so that it never swims.
const BRUSH = 'vec2 bt = texture2D(uPaper, vPap).rg; outgoingLight *= mix(vec3(.52, .64, .50), vec3(1.30, 1.19, .96), bt.r);\n';
let bTex = null; const brushTex = () => { if (!bTex) { sd = 777; bTex = new THREE.CanvasTexture(cv(256, 256, (g, S) => { g.fillStyle = hsl(0, 0, 60); g.fillRect(0, 0, S, S); for (let k = 0; k < 260; k++) { const l = R(); around(g, S, R() * S, R() * S, 60, (x, y) => dab(g, x, y, rr(26, 72), rr(8, 20), rr(.2, 1.1), 0, 0, 16 + l * 80, .55)); } })); bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping; } return { value: bTex }; };
})();
