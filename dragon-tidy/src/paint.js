// Sárkányrend – the brush: painted textures and the light of a sunset for the first hall ("Naplemente-dioráma").
// Three colours carry the hall: apricot light, lavender to indigo stone and shadow, turquoise cloth. window.Paint is null in every other hall.
(() => {
'use strict';
window.Paint = null; if (window.LOOK !== 'c') return;
let s0 = 4711; const rnd = () => (s0 = s0 * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd(), TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
const hsl = (h, s, l, a = 1) => `hsla(${h | 0},${s | 0}%,${l.toFixed(1)}%,${a})`;

// The sun stands low in the west: from a window at x = -16 a ray falls DY and drifts DZ to the north with every metre it goes east.
const DY = .38, DZ = .3516;
const mask = (y, z) => { // the same shape as in GLSL below: how much of a window is seen from here
  const q = Math.abs(((z / 4.5 + .5) % 1 + 1) % 1 - .5) * 4.5, hw = 1.05 * (1 - .75 * sm(6.3, 7.6, y));
  return (1 - sm(hw - .2, hw + .28, q)) * sm(4.45, 4.95, y) * (1 - sm(7.1, 7.7, y)) * (Math.abs(z) < 11.4 ? 1 : 0) * (1 - .55 * (1 - sm(.03, .16, Math.abs(y - 5.95)))) * (1 - .5 * (1 - sm(.02, .1, q)));
};
const GLSL = `float sunMask(vec2 s) { float q = abs(fract(s.y / 4.5 + .5) - .5) * 4.5, hw = 1.05 * (1. - .75 * smoothstep(6.3, 7.6, s.x)); return (1. - smoothstep(hw - .2, hw + .28, q)) * smoothstep(4.45, 4.95, s.x) * (1. - smoothstep(7.1, 7.7, s.x)) * step(abs(s.y), 11.4); }\n`;

// One loaded brush: several bristles side by side, each a little lighter or darker than the next.
function dab(g, x, y, len, w, a, h, s, l, o, n = 4) {
  const c = Math.cos(a), d = Math.sin(a), bend = rr(-.12, .12) * len; g.lineCap = 'round';
  for (let k = 0; k < n; k++) {
    const u = n > 1 ? (k / (n - 1) - .5) * w : 0, L = len * rr(.72, 1.05) / 2, e = rr(-.1, .1) * len, x0 = x - d * u, y0 = y + c * u;
    g.strokeStyle = hsl(h + rr(-5, 5), s, l + rr(-4.5, 4.5), o * rr(.6, 1)); g.lineWidth = w / n * rr(1.05, 1.7);
    g.beginPath(); g.moveTo(x0 + c * (e - L), y0 + d * (e - L)); g.quadraticCurveTo(x0 - d * bend, y0 + c * bend, x0 + c * (e + L), y0 + d * (e + L)); g.stroke();
  }
}
const make = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
function pebble(g, x, y, w, h, r, j) { // a round-shouldered block with an unsteady outline
  const R = Math.min(r, w * .45, h * .45), [a, b, c, d] = j; g.beginPath(); g.moveTo(x + R, y + a); g.quadraticCurveTo(x + w / 2, y + b, x + w - R, y + a); g.quadraticCurveTo(x + w, y, x + w + c, y + R); g.quadraticCurveTo(x + w + d, y + h / 2, x + w + c, y + h - R);
  g.quadraticCurveTo(x + w, y + h, x + w - R, y + h + a); g.quadraticCurveTo(x + w / 2, y + h + b, x + R, y + h + a); g.quadraticCurveTo(x, y + h, x + c, y + h - R); g.quadraticCurveTo(x + d, y + h / 2, x + c, y + R); g.quadraticCurveTo(x, y, x + R, y + a); g.closePath();
}
// Masonry, stone by stone: ground colour, loose strokes, a light upper edge and a deep lower one.
function stones(S, rows, minW, maxW, o) {
  return make(S, S, g => {
    g.fillStyle = hsl(...o.gap); g.fillRect(0, 0, S, S); for (let k = 0; k < 90; k++) dab(g, rnd() * S, rnd() * S, S * .09, S * .02, rnd() * 3, o.gap[0] + rr(-10, 14), o.gap[1], o.gap[2] + rr(-4, 5), .6, 3);
    const block = (x, y, w, h) => {
      const G = o.joint * S, keep = s0, l = o.l * rr(.86, 1.13), H = o.h + rr(-14, 14) + (rnd() < o.odd ? 58 : 0), sat = o.s * rr(.7, 1.25), j = [rr(-1, 1) * G * .3, rr(-1, 1) * G * .5, rr(-1, 1) * G * .3, rr(-1, 1) * G * .5], seed = 1 + (keep * 31 + 7) % 2147483000;
      for (const off of [0, -S]) { if (x + off + w < 0 || x + off > S) continue; s0 = seed; const X = x + off + G, Y = y + G, W = w - 2 * G, HH = h - 2 * G, r = o.round * S;
        g.save(); pebble(g, X + G * .35, Y + G * .5, W, HH, r, j); g.fillStyle = hsl(o.gap[0], o.gap[1], o.gap[2] * .72, .7); g.fill(); pebble(g, X, Y, W, HH, r, j); g.fillStyle = hsl(H, sat, l); g.fill(); g.clip();
        const n = Math.round(W * HH / (S * S) * o.strokes), a0 = rr(-.5, .5);
        for (let k = 0; k < n; k++) { const u = rnd(), v = rnd(), t = (1 - v) * .6 + (1 - u) * .4; dab(g, X + u * W, Y + v * HH, S * rr(.05, .13), S * rr(.014, .03), a0 + rr(-.5, .5), H + (t > .5 ? rr(0, 26) : rr(-16, 4)), sat * rr(.8, 1.25), l + (t - .5) * o.vol + rr(-3.5, 3.5), .62); }
        for (let k = 0; k < W / S * 13; k++) dab(g, X + rnd() * W, Y + HH - S * rr(.002, .014), S * rr(.05, .1), S * .017, rr(-.12, .12), o.h - 8, sat * 1.3, l * .62, .6); // the lower edge falls into shadow
        for (let k = 0; k < HH / S * 9; k++) dab(g, X + W - S * rr(0, .008), Y + rnd() * HH, S * .06, S * .013, 1.57 + rr(-.1, .1), o.h - 8, sat * 1.2, l * .68, .5);
        for (let k = 0; k < W / S * 15; k++) dab(g, X + rnd() * W, Y + S * rr(.004, .013), S * rr(.05, .1), S * .011, rr(-.1, .1), rr(18, 34), 55, Math.min(84, l * 1.3), .42, 3); // and the upper one takes the sun
        for (let k = 0; k < HH / S * 9; k++) dab(g, X + S * rr(.003, .01), Y + rnd() * HH, S * .05, S * .009, 1.57 + rr(-.1, .1), 24, 50, Math.min(82, l * 1.26), .42, 2);
        g.restore(); }
      s0 = 1 + (seed * 13 + 5) % 2147483000;
    };
    for (let r = 0; r < rows; r++) { const h = S / rows, y = r * h, x0 = rr(0, S * .3); let x = 0; while (x < S - 2) { let w = rr(minW, maxW) * S; if (S - x - w < minW * S) w = S - x; if (o.split && rnd() < .3) { const c = h * rr(.42, .58); block(x + x0, y, w, c); block(x + x0, y + c, w, h - c); } else block(x + x0, y, w, h); x += w; } }
  });
}
const wall = S => stones(S, 7, .19, .34, { h: 254, s: 24, l: 57, gap: [254, 27, 36], joint: .0062, round: .034, odd: .08, strokes: 520, vol: 15 });
const floor = S => stones(S, 4, .24, .4, { h: 246, s: 20, l: 57, gap: [254, 27, 34], joint: .006, round: .04, odd: .1, strokes: 430, vol: 11, split: true });

const wood = () => make(384, 384, (g, S) => { // long wavy strokes with the grain, dark seams, a few knots; tileable
  g.fillStyle = '#d9c6bd'; g.fillRect(0, 0, S, S); const K = [[rr(60, 150), rr(60, 160)], [rr(230, 330), rr(210, 330)]];
  const line = (x, w, col, amp, ph) => { g.strokeStyle = col; g.lineWidth = w; for (const o of [-S, 0, S]) { g.beginPath(); for (let y = -8; y <= S + 8; y += 12) { let X = x + o + amp * Math.sin(y / S * TAU + ph) + amp * .4 * Math.sin(y / S * TAU * 2 + ph * 2); for (const k of K) { const dx = X - k[0], dy = (y - k[1]) / 3.2; X += Math.sign(dx || 1) * 17 * Math.exp(-(dx * dx + dy * dy) / 420); } y < 0 ? g.moveTo(X, y) : g.lineTo(X, y); } g.stroke(); } };
  for (let k = 0; k < 46; k++) line(rnd() * S, rr(5, 17), k % 2 ? `rgba(255,244,214,${rr(.2, .5)})` : `rgba(150,86,92,${rr(.12, .3)})`, rr(2, 7), rnd() * 6);
  for (let k = 0; k < 34; k++) line(rnd() * S, rr(1.2, 3.4), k % 3 ? `rgba(84,34,58,${rr(.3, .62)})` : `rgba(255,250,226,${rr(.4, .75)})`, rr(2, 7), rnd() * 6);
  for (const k of K) for (let q = 5; q > 0; q--) { g.fillStyle = q % 2 ? 'rgba(92,38,58,.55)' : 'rgba(226,186,164,.8)'; g.beginPath(); g.ellipse(k[0], k[1], q * 2.5, q * 6.5, .06, 0, TAU); g.fill(); }
});
const brush = () => brush.last = make(256, 256, (g, S) => { // plain brushwork for whatever has a colour of its own: pillars, arches, cloth, metal
  g.fillStyle = '#d8d4dc'; g.fillRect(0, 0, S, S);
  for (let k = 0; k < 210; k++) { const x = rnd() * S, y = rnd() * S, a = .95 + rr(-.5, .5), len = rr(28, 76), w = rr(8, 20), up = rnd() < .52, h = up ? 34 : 262, l = up ? 95 : 70, keep = s0; for (const ox of [-S, 0, S]) for (const oy of [-S, 0, S]) if (x + ox > -60 && x + ox < S + 60 && y + oy > -60 && y + oy < S + 60) { s0 = keep; dab(g, x + ox, y + oy, len, w, a, h, up ? 45 : 22, l, .3); } }
});

const PAL = { rug: ['#1a8f93', '#4d4285', '#1fa8a4', '#ffb14e', '#ffe0a0'] };
function rug(g, w, h, p) { // turquoise field, indigo border, big gold and apricot flowers
  s0 = 991; const st = (x, y, len, wd, a, col, o) => { g.globalAlpha = o; g.strokeStyle = col; g.lineCap = 'round'; for (let k = 0; k < 3; k++) { g.lineWidth = wd / 2.4 * rr(.7, 1.3); const d = (k - 1) * wd / 3; g.beginPath(); g.moveTo(x - Math.cos(a) * len / 2, y + d - Math.sin(a) * len / 2); g.quadraticCurveTo(x, y + d + rr(-3, 3), x + Math.cos(a) * len / 2, y + d + Math.sin(a) * len / 2); g.stroke(); } g.globalAlpha = 1; };
  g.fillStyle = p[1]; g.fillRect(0, 0, w, h); for (let k = 0; k < 500; k++) st(rnd() * w, rnd() * h, rr(20, 46), 9, rr(-.25, .25), k % 2 ? '#fff' : '#120a30', .07);
  g.fillStyle = p[3]; g.fillRect(10, 10, w - 20, 7); g.fillRect(10, h - 17, w - 20, 7); g.fillRect(10, 10, 7, h - 20); g.fillRect(w - 17, 10, 7, h - 20);
  g.fillStyle = p[3]; for (let y = 48; y < h - 30; y += 34) for (const x of [32, w - 32]) { const j = rr(-1.5, 1.5); g.beginPath(); g.moveTo(x + j, y - 11); g.quadraticCurveTo(x + 6, y - 5, x + 9, y + j); g.quadraticCurveTo(x + 5, y + 6, x, y + 11); g.quadraticCurveTo(x - 6, y + 5, x - 9, y); g.quadraticCurveTo(x - 5, y - 6, x + j, y - 11); g.fill(); }
  g.fillStyle = p[0]; g.fillRect(48, 48, w - 96, h - 96); for (let k = 0; k < 1100; k++) st(rr(56, w - 56), rr(52, h - 52), rr(14, 44), rr(6, 12), rr(-.35, .35), k % 3 ? (k % 2 ? p[2] : '#0b4f63') : '#8fe6d2', k % 3 ? .3 : .13);
  g.strokeStyle = p[4]; g.lineWidth = 4; g.strokeRect(50, 50, w - 100, h - 100);
  for (let y = 142; y < h - 90; y += 178) { g.save(); g.translate(w / 2, y);
    g.fillStyle = p[1]; g.beginPath(); g.moveTo(0, -74); g.quadraticCurveTo(26, -28, 62, 0); g.quadraticCurveTo(26, 28, 0, 74); g.quadraticCurveTo(-26, 28, -62, 0); g.quadraticCurveTo(-26, -28, 0, -74); g.fill(); g.lineWidth = 6; g.strokeStyle = p[3]; g.stroke(); g.lineWidth = 2; g.strokeStyle = 'rgba(255,240,200,.7)'; g.stroke();
    for (let a = 0; a < 8; a++) { g.save(); g.rotate(a * TAU / 8 + rr(-.05, .05)); g.fillStyle = a % 2 ? '#f0793c' : p[3]; g.beginPath(); g.ellipse(0, -20, 7.5, 16, 0, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,244,205,.65)'; g.beginPath(); g.ellipse(-2, -24, 2.4, 8, .1, 0, TAU); g.fill(); g.restore(); } g.fillStyle = p[4]; g.beginPath(); g.arc(0, 0, 8, 0, TAU); g.fill(); g.restore();
  }
  for (let k = 0; k < 420; k++) st(rnd() * w, rnd() * h, rr(16, 50), rr(4, 9), rr(-.2, .2), k % 2 ? '#fff2cf' : '#1a1048', .1); // worn pile
}

// The coin: a raised rim, a flame, warm hollows, broad soft highlights and scratches. The upper left corner of the picture holds the edge of the coin.
const coin = () => make(256, 256, g => {
  g.fillStyle = '#d2a28a'; g.fillRect(0, 0, 256, 256); g.translate(128, 128); const C = (r, x = 0, y = 0) => { g.beginPath(); g.arc(x, y, r, 0, TAU); };
  g.fillStyle = '#d6c4b4'; C(127); g.fill(); for (let k = 0; k < 150; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * 92, x = Math.cos(a) * r, y = Math.sin(a) * r, t = (-x - y) / 130; dab(g, x, y, rr(26, 60), rr(9, 18), -.75 + rr(-.35, .35), t > 0 ? 44 : 16, 34, 79 + t * 16, .5); }
  g.lineWidth = 24; g.strokeStyle = '#ead9c6'; C(111); g.stroke(); g.lineCap = 'round';
  const arc = (r, a, b, w, c) => { g.lineWidth = w; g.strokeStyle = c; g.beginPath(); g.arc(0, 0, r, a, b); g.stroke(); };
  for (let k = 0; k < 40; k++) { const a = rnd() * TAU, t = Math.cos(a + 2.36); arc(rr(103, 119), a, a + rr(.2, .5), rr(3, 7), hsl(t > 0 ? 44 : 14, 36, 80 + t * 15, .5)); }
  arc(98, 0, TAU, 5, 'rgba(120,48,44,.62)'); arc(96, 3.3, 5.6, 5, 'rgba(96,34,50,.5)'); arc(101, .3, 2.4, 3.5, 'rgba(255,250,225,.85)'); arc(112, 3.35, 5.1, 11, 'rgba(255,253,236,.95)'); arc(118, .2, 2.3, 9, 'rgba(150,66,54,.4)');
  const flame = () => { g.beginPath(); g.moveTo(2, -66); g.bezierCurveTo(12, -26, 54, -10, 40, 30); g.bezierCurveTo(30, 60, -30, 60, -41, 28); g.bezierCurveTo(-50, 0, -18, -10, -15, -32); g.bezierCurveTo(-5, -26, 0, -38, 2, -66); };
  g.save(); g.translate(5, 6); flame(); g.fillStyle = 'rgba(110,40,48,.62)'; g.fill(); g.restore(); flame(); g.fillStyle = '#fbe6c6'; g.fill(); g.save(); flame(); g.clip(); for (let k = 0; k < 26; k++) dab(g, rr(-40, 40), rr(-50, 56), 30, 11, 1.2 + rr(-.4, .4), 40, 60, rr(82, 97), .5); g.restore(); g.lineWidth = 3; g.strokeStyle = 'rgba(128,54,48,.5)'; flame(); g.stroke();
  g.fillStyle = '#94707a'; g.beginPath(); g.moveTo(1, -12); g.bezierCurveTo(10, 8, 25, 17, 16, 34); g.bezierCurveTo(8, 46, -12, 45, -17, 31); g.bezierCurveTo(-22, 15, -2, 10, 1, -12); g.fill();
  for (let k = 0; k < 9; k++) { const a = rnd() * TAU, r = rr(20, 105); g.lineWidth = rr(1, 2); g.strokeStyle = k % 2 ? 'rgba(255,252,232,.55)' : 'rgba(110,48,44,.35)'; g.beginPath(); g.moveTo(Math.cos(a) * r, Math.sin(a) * r); g.lineTo(Math.cos(a) * r + rr(-26, 26), Math.sin(a) * r + rr(-14, 14)); g.stroke(); }
  g.setTransform(1, 0, 0, 1, 0, 0); g.beginPath(); g.rect(0, 0, 38, 38); g.clip(); const q = g.createLinearGradient(0, 0, 0, 38); q.addColorStop(0, '#fff6dc'); q.addColorStop(.22, '#efdcc4'); q.addColorStop(.55, '#bfa090'); q.addColorStop(1, '#7c5660'); g.fillStyle = q; g.fillRect(0, 0, 38, 38); for (let x = 3; x < 38; x += 7) { g.fillStyle = 'rgba(110,60,66,.16)'; g.fillRect(x + rr(-1, 1), 9, 2.4, 29); g.fillStyle = 'rgba(255,240,205,.22)'; g.fillRect(x + 3, 6, 1.8, 20); }
});

const scales = () => make(256, 256, g => { // Morgó's hide: a dab of shade under every scale, a dab of light on it
  g.fillStyle = '#f6ece6'; g.fillRect(0, 0, 256, 256); for (let r = -1; r < 5; r++) for (let q = -1; q < 5; q++) { const x = q * 64 + (r & 1 ? 32 : 0), y = r * 64; g.lineCap = 'round'; for (const [w, o] of [[15, .1], [9, .16], [4, .22]]) { g.lineWidth = w; g.strokeStyle = `rgba(120,18,60,${o})`; g.beginPath(); g.arc(x, y, 33, .16, Math.PI - .16); g.stroke(); } g.lineWidth = 8; g.strokeStyle = 'rgba(255,255,240,.75)'; g.beginPath(); g.arc(x, y - 6, 26, .7, Math.PI - .8); g.stroke(); }
});

// What the sun paints on the floor: long window-shaped patches, cut by the shadows of the western pillars. Written into the green channel of the floor map.
function floorSun(g, W, H, hx, hz) {
  const im = g.getImageData(0, 0, W, H), d = im.data;
  for (let j = 0; j < H; j++) { const z = (j + .5) / H * hz * 2 - hz; for (let i = 0; i < W; i++) {
    const t = (i + .5) / W * hx * 2, k = (j * W + i) * 4; let m = 0;
    if (t > 11 && t < 21) { m = mask(t * DY, z + t * DZ); if (m > 0) for (const p of [-6, 0]) { const e = Math.abs(z + DZ * (t - 7.5) - p); if (e < .75) m *= .12 + .88 * sm(.38, .75, e); } } d[k + 1] = m * 255;
  } }
  g.putImageData(im, 0, 0);
}

// ---------- shading, for lite.js. The light of a hall: low and high from the ground and the sky, sun the warm glow that wraps round everything from dir,
// shadow what a shade on the floor turns into; rims: the outlines, cold away from the sun and warm towards it. patches: the pools of the
// western windows (pixel by pixel on big walls), only there where these windows are; elsewhere the sun simply falls on what looks towards it.
const light = (H, U) => H.n === 1 ? { dir: [-.8767, .3682, .3083], sun: [1, .50, .20], low: [.62, .37, .48], high: [.43, .41, .86], shadow: [.17, .13, .40], rims: [[.20, .18, .52], [1.15, .55, .20]], direct: [3.4, 1.7, .578], add: [.18, .12, .14], lamp: H.lamp, patches: true }
  : { dir: U.unit([H.dir[0] * 1.5, H.dir[1] * .75, H.dir[2] * 1.1]), sun: U.mix([1, .52, .22], U.hue(H.sun, 1), .2), low: U.mix([.52, .29, .52], U.hue(H.low, .54), .25), high: U.mix([.34, .31, .80], U.hue(H.high, .78), .25), shadow: [.17, .13, .40], rims: [[.24, .22, .60], [1.15, .60, .26]], direct: U.hue(U.mix([1, .54, .20], U.hue(H.sun, 1), .15), .62), add: [.18, .12, .14], lamp: H.lamp, floor: H.floor || 1, patches: false };
let bTex = null; const brushTex = () => { if (!bTex) { s0 = 5501; const last = brush.last; bTex = new THREE.CanvasTexture(brush()); brush.last = last; bTex.wrapS = bTex.wrapT = THREE.RepeatWrapping; } return { value: bTex }; };
const style = (L, U) => { const pix = o => L.patches && o.baked && o.map && !o.floor, own = o => !L.patches && !o.floor && !o.coin && !o.merged; return { key: 'c', tone: true,
  head: GLSL + 'varying vec3 vSun;\n#ifdef LITE_SUNPIX\nvarying vec2 vSp;\n#endif\n' + (L.patches ? '' : 'varying vec2 vPap;\n'),
  body: `
vec3 lit = mix(${U.vec(L.low)}, ${U.vec(L.high)}, ln.y * .5 + .5) * 1.5; // plum bounce from below, lavender from above
const vec3 sunL = ${U.vec(L.dir)}; float warmth = dot(ln, sunL);
lit += ${U.vec(L.sun)} * ${L.patches ? 'mix(3.0, 2.0, (lp.x + 16.) / 32.)' : '3.1'} * pow(clamp(warmth * .72 + .28, 0., 1.), 1.7); // the glow of the western sky, wrapped softly round every shape
${L.patches ? `{ float t = lp.x + 16.; vec2 sp = lp.x > 15.4 ? vec2(lp.y + .07 * t, lp.z + 2.25) : vec2(lp.y + ${DY} * t, lp.z + ${DZ} * t);
vSun = vec3(1., .50, .17) * 3.4 * max(warmth, 0.);
#ifdef LITE_SUNPIX
vSp = sp;
#else
#ifndef LITE_FLOOR
vSun *= sunMask(sp);
#endif
#endif
}` : `vSun = ${U.vec(L.direct)} * max(warmth, 0.); ${U.own('.36')}`}
${L.lamp ? `{ vec3 d = ${U.vec(L.lamp)} - lp; float q = length(d); lit += vec3(1., .62, .31) * 4.2 * max(dot(ln, d / q), 0.) * smoothstep(.82, .95, dot(-d / q, normalize(vec3(-1.5, -6., -6.4)))); }` : ''}
#ifdef LITE_BAKE
lit += bake * uFlick * vec3(.42, .36, .26);
#else
lit += ${U.vec(L.add)};
#endif
lit *= .3183;
if (metal > .25) { // worn metal: a broad soft sheen on the sunny side, plum in the hollows, no mirror
  vec3 r = reflect(-lv, ln); vec3 sky = mix(vec3(.26, .19, .30), vec3(.66, .58, .60), smoothstep(-.6, .9, r.y));
  sky += vec3(1.10, .76, .36) * smoothstep(.35, 1., dot(r, sunL)) + vec3(.16, .15, .34) * smoothstep(.3, 1., r.x);
  lit = mix(lit, sky + lit * .42, metal * .85); vSun *= 1. - .25 * metal;
}
#if !defined(LITE_FLOOR) && !defined(LITE_WALL)
{ float rf = 1. - max(dot(ln, lv), 0.); rf *= rf * rf; lit += rf * mix(${U.vec(L.rims[0])}, ${U.vec(L.rims[1])}, smoothstep(-.35, .45, warmth)) * .75${L.patches ? '' : ' * smoothstep(.97, .75, ln.y)'}; } // glowing outlines
#endif
vLit = lit;
#ifdef LITE_FLOOR
lit += vec3(.05, .03, .03) + vec3(.40, .22, .20) * pow(1. - max(lv.y, 0.), 4.); vLit = lit;
#endif
`,
  vary: 'varying vec3 vSun;\n#ifdef LITE_SUNPIX\nvarying vec2 vSp;\n' + GLSL + '#endif\n' + (L.patches ? '' : 'uniform sampler2D uPaper; varying vec2 vPap;\n'),
  uniforms: o => own(o) ? { uPaper: brushTex() } : null, defs: o => pix(o) ? '#define LITE_SUNPIX\n' : '',
  // lit colour, then the window-shaped sun on top; shadows on the floor turn indigo; the last line is the grading
  paint: o => 'vec3 em0 = vec3(0.);\n' + (own(o) ? BRUSH : '')
    + (o.floor ? `vec3 fl = texture2D(floorMap, vFl).rgb; vec3 li = vLit * mix(${U.vec(L.shadow)}, vec3(1.), fl.r) * (.80 + .40 * fl.b);` + (L.patches ? ' em0 = (outgoingLight * .9 + vec3(.10, .055, .02)) * vSun * vec3(2.5, 1.7, .8) * fl.g * (.45 + .55 * fl.r);\n' : ' li += vSun * fl.r; li *= mix(vec3(.80, .72, 1.12), vec3(1.20, 1.0, .84), smoothstep(.25, .75, fl.b)) * ' + U.num(L.floor) + ';\n') : pix(o) ? 'vec3 li = vLit + vSun * sunMask(vSp);\n' + KNEE : 'vec3 li = vLit + vSun;\n' + KNEE)
    + U.emit(o) + 'outgoingLight = outgoingLight * li; outgoingLight = max(mix(vec3(dot(outgoingLight, vec3(.3, .5, .2))), outgoingLight, 1.08), 0.) + em + em0 + vGlow;\n',
  // the edge has its own strip in the picture, lit above and dark below
  coin: { h: .029, up: .95, tilt: .3, edge(put, x, z, R, j, k) { const u = j === k ? .012 : .135; put(x * R, .029, z * R, x * .85, .53, z * .85, u, .99); put(x * R * .96, -.029, z * R * .96, x * .97, -.24, z * .97, u, .86); } },
  tint(P, C) { let lo = 1e9, hi = -1e9; for (let i = 1; i < P.length; i += 3) { lo = Math.min(lo, P[i]); hi = Math.max(hi, P[i]); } for (let i = 0; i < P.length; i += 3) { const u = (P[i + 1] - lo) / (hi - lo || 1), q = .03 * Math.sin(P[i] * 23 + P[i + 1] * 31) * Math.sin(P[i + 2] * 27 + 1); C[i] *= .74 + .34 * u + q; C[i + 1] *= .68 + .38 * u + q; C[i + 2] *= .84 + .20 * u + q; } }
}; };
const KNEE = '{ float m = max(li.r, max(li.g, li.b)); if (m > .9) li *= (.9 + (m - .9) / (1. + (m - .9) * .9)) / m; }\n'; // full sun levels off: cloth and stone keep their drawing
const BRUSH = 'vec3 bt = texture2D(uPaper, vPap).rgb; outgoingLight *= max(vec3(1.12) + (bt - vec3(.83, .81, .84)) * 3.2, .3);\n';
window.Paint = { light, style, wall, floor, wood, brush, rug, PAL, coin, scales, floorSun, GLSL, DY, DZ, dab, make, rnd, rr, reseed(v) { s0 = v; } };
})();
