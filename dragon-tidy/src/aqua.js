// Sárkányrend – "Akvarell és tus": the treasury (hall 1) on phones, painted in watercolour and brown ink.
// Everything here is paint: canvas textures, three colours and the shading used by lite.js. window.Aqua is null everywhere else,
// and then nothing changes. To see the old look again: ?old in the address.
(() => {
'use strict';
const on = window.LOOK === 'b';
if (!on) { window.Aqua = null; return; }
const TAU = Math.PI * 2; let seed = 90210;
const rnd = () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }, rr = (a, b) => a + (b - a) * rnd(), pick = l => l[Math.floor(rnd() * l.length)];
const INK = '#4a2e20', CREAM = '#f3e7cc', SAGE = '#9cad86', TERRA = '#c4693f';
const mk = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; };
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const tone = (h, k, a = 1) => { const c = rgb(h).map(v => Math.max(0, Math.min(255, k < 0 ? v * (1 + k) : v + (255 - v) * k)) | 0); return `rgba(${c},${a})`; };

// ---------- the paper: washes with darker pigment edges, blooms and grain, tileable, grey (multiplied over everything)
function noise(N, cells) { // tileable value noise
  const g = Array.from({ length: cells * cells }, rnd), o = new Float32Array(N * N), s = cells / N;
  for (let y = 0; y < N; y++) { const fy = y * s, j = fy | 0, v = fy - j, w = v * v * (3 - 2 * v), a = j * cells, b = (j + 1) % cells * cells;
    for (let x = 0; x < N; x++) { const fx = x * s, i = fx | 0, u = fx - i, t = u * u * (3 - 2 * u), q = (i + 1) % cells; const p = g[a + i] + (g[a + q] - g[a + i]) * t, r = g[b + i] + (g[b + q] - g[b + i]) * t; o[y * N + x] = p + (r - p) * w; } }
  return o;
}
const paper = mk(256, 256, (g, N) => {
  const a = noise(N, 4), b = noise(N, 9), c = noise(N, 32), f = noise(N, 128), im = g.createImageData(N, N), d = im.data;
  for (let k = 0; k < N * N; k++) {
    const v = a[k] * .55 + b[k] * .33 + c[k] * .12, e = Math.exp(-(((v - .52) / .016) ** 2)) * .55 + Math.exp(-(((v - .40) / .013) ** 2)) * .4; // where a wash dried, the pigment gathers in a line
    const t = v > .52 ? .0 : v > .40 ? .35 : .7, q = 244 - 26 * t - 26 * e - 26 * (f[k] - .3) * .8 - 12 * (c[k] - .5);
    d[k * 4] = d[k * 4 + 1] = d[k * 4 + 2] = q; d[k * 4 + 3] = 255;
  }
  g.putImageData(im, 0, 0);
});
const paperRG = mk(256, 256, (g, N) => { // the same for the shader, and in green where the wash turns from warm to cool: wet in wet
  g.drawImage(paper, 0, 0); const a = noise(N, 3), b = noise(N, 7), im = g.getImageData(0, 0, N, N), d = im.data;
  for (let k = 0; k < N * N; k++) { let v = a[k] * .68 + b[k] * .32; v = Math.max(0, Math.min(1, (v - .28) / .44)); d[k * 4 + 1] = 255 * v; } g.putImageData(im, 0, 0);
});
function wash(g, W, H, s = 1, a = 1) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = a; g.scale(s, s); g.fillStyle = g.createPattern(paper, 'repeat'); g.fillRect(0, 0, W / s, H / s); g.restore(); }

// ---------- one hand-drawn shape: a wash, a darker edge, a bloom, and an ink line that is not quite straight
function outline(x, y, w, h, j, r) { // a wobbly rounded box as a list of points
  const p = [], n = Math.max(2, Math.round(w / 34)), m = Math.max(2, Math.round(h / 34)), q = () => rr(-j, j);
  for (let k = 0; k <= n; k++) p.push([x + r + (w - 2 * r) * k / n, y + q()]); for (let k = 0; k <= m; k++) p.push([x + w + q(), y + r + (h - 2 * r) * k / m]);
  for (let k = n; k >= 0; k--) p.push([x + r + (w - 2 * r) * k / n, y + h + q()]); for (let k = m; k >= 0; k--) p.push([x + q(), y + r + (h - 2 * r) * k / m]); return p;
}
function trace(g, p, dx = 0, cx = 0, cy = 0, s = 1) { // smooth closed line, optionally shrunk towards its middle
  const P = i => { const a = p[i % p.length]; return [cx + (a[0] - cx) * s + dx, cy + (a[1] - cy) * s]; }; let a = P(0), b = P(1);
  g.beginPath(); g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2); for (let i = 1; i <= p.length; i++) { a = P(i); b = P(i + 1); g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
}
function stone(g, S, x, y, w, h, col, line) {
  const p = outline(x, y, w, h, 1.6, Math.min(w, h) * .16), cx = x + w / 2, cy = y + h / 2, a = rnd() * TAU, R = (w + h) / 3.2, up = rr(.05, .2), dn = rr(.05, .17), bl = rnd() < .45 ? [rr(-.2, .2) * w, rr(-.15, .15) * h, Math.min(w, h) * rr(.22, .36)] : null, dash = [rr(60, 160), rr(3, 9), rr(30, 90), rr(2, 6)], sp = [rr(-1.6, 1.6), rr(-1.6, 1.6)];
  const br = Array.from({ length: 4 }, () => [rr(-.3, .3) * w, rr(-.3, .3) * h, w * rr(.1, .22), h * rr(.05, .13), rr(-.3, .3), rnd() < .5]);
  for (const o of [0, -S]) {
    if (x + w + o < -4 || x + o > S + 4) continue;
    trace(g, p, o); g.fillStyle = tone(col, -.2); g.fill(); // the edge of the wash, darker
    trace(g, p, o, cx, cy, 1 - 7 / Math.max(w, h)); const q = g.createLinearGradient(cx + o - Math.cos(a) * R, cy - Math.sin(a) * R, cx + o + Math.cos(a) * R, cy + Math.sin(a) * R); q.addColorStop(0, tone(col, up)); q.addColorStop(.55, col); q.addColorStop(1, tone(col, -dn)); g.fillStyle = q; g.fill();
    for (const b of br) { g.fillStyle = b[5] ? tone(col, .35, .22) : tone(col, -.3, .16); g.beginPath(); g.ellipse(cx + o + b[0], cy + b[1], b[2], b[3], b[4], 0, TAU); g.fill(); }
    if (bl) { const e = g.createRadialGradient(cx + o + bl[0], cy + bl[1], 0, cx + o + bl[0], cy + bl[1], bl[2]); e.addColorStop(0, tone(col, .55, .5)); e.addColorStop(.72, tone(col, .4, .28)); e.addColorStop(.86, tone(col, -.32, .3)); e.addColorStop(1, tone(col, -.3, 0)); g.fillStyle = e; g.beginPath(); g.arc(cx + o + bl[0], cy + bl[1], bl[2], 0, TAU); g.fill(); }
    g.lineJoin = g.lineCap = 'round'; g.strokeStyle = INK; g.globalAlpha = .82; g.lineWidth = line; g.setLineDash(dash); trace(g, p, o); g.stroke(); g.setLineDash([]); g.globalAlpha = .3; g.lineWidth = line * .45; trace(g, p, o + sp[0], cx, cy, 1 - sp[1] / 90); g.stroke(); g.globalAlpha = 1;
  }
}
function masonry(S, rows, lo, hi, cols, gap, line, joint) {
  return mk(S, S, g => {
    g.fillStyle = joint; g.fillRect(0, 0, S, S); const h = S / rows;
    for (let r = 0; r < rows; r++) { const x0 = rr(0, S * .3); let x = 0; while (x < S - 2) { let w = rr(lo, hi) * S; if (S - x - w < lo * S) w = S - x; stone(g, S, x + x0 + gap, r * h + gap, w - 2 * gap, h - 2 * gap, pick(cols), line); x += w; } }
    wash(g, S, S, S / 512, .9); wash(g, S, S, S / 1024, .45);
    g.strokeStyle = INK; g.lineCap = 'round'; for (let k = 0; k < 26; k++) { let x = rr(.05, .95) * S, y = rr(.05, .95) * S; g.globalAlpha = rr(.18, .45); g.lineWidth = line * rr(.35, .6); g.beginPath(); g.moveTo(x, y); for (let e = 0; e < 3; e++) { x += rr(-.012, .018) * S; y += rr(.002, .012) * S; g.lineTo(x, y); } g.stroke(); } g.globalAlpha = 1; // hairline cracks and dots of the pen
    g.fillStyle = INK; for (let k = 0; k < 90; k++) { g.globalAlpha = rr(.15, .4); g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(.4, 1) * line * .6, 0, TAU); g.fill(); } g.globalAlpha = 1;
  });
}
const wall = () => masonry(1024, 8, .15, .27, ['#f1e3c3', '#f1e3c3', '#ead8b4', '#f6ecd5', '#f6ecd5', '#e6d3ac', '#e3b592', '#cbd0ab'], 4, 3, '#cdb78b');
const floor = () => masonry(768, 4, .2, .36, ['#a9b795', '#9dad8a', '#b6c19f', '#a3b08f', '#92a17f', '#cfab86', '#cfcaa3', '#c5c39c'], 4.2, 3.4, '#7f8762');
const grain = wood => mk(256, 256, (g, S) => {
  g.fillStyle = '#f7f2ea'; g.fillRect(0, 0, S, S);
  if (!wood) { wash(g, S, S, 1); g.fillStyle = INK; for (let k = 0; k < 34; k++) { g.globalAlpha = rr(.1, .35); g.beginPath(); g.arc(rnd() * S, rnd() * S, rr(.6, 1.6), 0, TAU); g.fill(); } g.globalAlpha = 1; return; }
  for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(110,60,30,${rr(.03, .13)})`; g.fillRect(rnd() * S, 0, rr(6, 26), S); }
  g.strokeStyle = '#5a3420'; g.lineCap = 'round';
  for (let k = 0; k < 19; k++) { const x = (k + rr(.1, .9)) / 19 * S, a = rr(1, 5), p = rnd() * TAU; g.globalAlpha = rr(.16, .5); g.lineWidth = rr(.7, 2); for (const o of [-S, 0, S]) { g.beginPath(); for (let y = 0; y <= S; y += 16) { const X = x + o + a * Math.sin(y / S * TAU + p) + a * .4 * Math.sin(y / S * TAU * 2 + p * 2); y ? g.lineTo(X, y) : g.moveTo(X, y); } g.stroke(); } }
  for (let k = 0; k < 3; k++) { const x = rr(40, 216), y = rr(40, 216); for (let q = 1; q < 5; q++) { g.globalAlpha = .5 - q * .08; g.lineWidth = 1.5; g.beginPath(); g.ellipse(x, y, q * 3.4, q * 9, rr(-.08, .08), 0, TAU); g.stroke(); } g.globalAlpha = .4; g.fillStyle = '#6a3c24'; g.beginPath(); g.ellipse(x, y, 3, 7, 0, 0, TAU); g.fill(); }
  g.globalAlpha = 1; wash(g, S, S, 1, .7);
});
const scales = () => mk(256, 256, (g, S) => { // Morgó's hide: small overlapping washes, each with its own ink line
  g.fillStyle = '#fbf3ea'; g.fillRect(0, 0, S, S); g.lineCap = 'round';
  for (let r = -1; r < 9; r++) for (let q = -1; q < 5; q++) { const x = q * 64 + (r & 1 ? 32 : 0), y = r * 32, e = g.createRadialGradient(x, y + 4, 8, x, y, 37); e.addColorStop(0, 'rgba(150,60,30,0)'); e.addColorStop(.8, 'rgba(180,80,36,.065)'); e.addColorStop(1, 'rgba(150,60,30,0)'); g.fillStyle = e; g.fillRect(x - 38, y - 4, 76, 42); }
  for (let r = -1; r < 9; r++) for (let q = -1; q < 5; q++) { const x = q * 64 + (r & 1 ? 32 : 0), y = r * 32; g.strokeStyle = 'rgba(120,48,26,.42)'; g.lineWidth = 2.6; g.beginPath(); g.arc(x, y, 34, .35, Math.PI - .5); g.stroke(); g.lineWidth = 1.2; g.beginPath(); g.arc(x, y - 1, 30, .9, 1.7); g.stroke(); }
  wash(g, S, S, 1, .8);
});
function rug(g, w, h, pal) { // [ground, dark, field, border, flower]: hand-painted, every edge a pen line
  const P = pal, ink = (lw, a) => { g.strokeStyle = INK; g.lineWidth = lw; g.globalAlpha = a; g.lineJoin = g.lineCap = 'round'; };
  g.globalAlpha = 1; g.fillStyle = P[1]; g.fillRect(0, 0, w, h);
  const box = (i, c) => { g.fillStyle = c; g.beginPath(); for (let y = i; y <= h - i; y += 24) g.lineTo(i + rr(-1, 1), y); g.lineTo(i, h - i); for (let y = h - i; y >= i; y -= 24) g.lineTo(w - i + rr(-1, 1), y); g.lineTo(w - i, i); g.closePath(); g.fill(); ink(2.2, .7); g.stroke(); g.globalAlpha = 1; };
  box(9, P[3]); box(20, P[1]); box(46, P[3]); box(52, P[2]);
  for (let k = 0; k < 60; k++) { const x = rr(60, w - 60), y = rnd() * h, r = rr(16, 50), e = g.createRadialGradient(x, y, r * .3, x, y, r); e.addColorStop(0, 'rgba(255,230,200,.10)'); e.addColorStop(.85, 'rgba(110,40,20,.10)'); e.addColorStop(1, 'rgba(110,40,20,0)'); g.fillStyle = e; g.fillRect(Math.max(53, x - r), y - r, Math.min(w - 53, x + r) - Math.max(53, x - r), 2 * r); }
  for (let y = 36; y < h - 20; y += 26) for (const x of [33, w - 33]) { g.beginPath(); g.moveTo(x, y - 9); g.lineTo(x + 8, y + rr(-1, 1)); g.lineTo(x, y + 9); g.lineTo(x - 8, y); g.closePath(); g.fillStyle = P[4]; g.fill(); ink(1.6, .75); g.stroke(); g.globalAlpha = 1; }
  for (let y = 110; y < h - 60; y += 134) {
    g.save(); g.translate(w / 2, y); g.lineJoin = 'round'; const dia = r => { g.beginPath(); g.moveTo(rr(-1, 1), -r); g.lineTo(r * 1.02, rr(-1, 1)); g.lineTo(0, r); g.lineTo(-r * 1.02, 0); g.closePath(); };
    dia(60); g.fillStyle = P[3]; g.fill(); ink(2.4, .8); g.stroke(); g.globalAlpha = 1; dia(51); g.fillStyle = P[1]; g.fill(); ink(1.6, .7); g.stroke(); g.globalAlpha = 1;
    for (let a = 0; a < 8; a++) { g.rotate(TAU / 8); g.fillStyle = a % 2 ? P[4] : P[3]; g.beginPath(); g.ellipse(0, -20, 6, 15, 0, 0, TAU); g.fill(); ink(1.5, .8); g.stroke(); g.globalAlpha = 1; } g.fillStyle = P[0]; g.beginPath(); g.arc(0, 0, 6, 0, TAU); g.fill(); ink(1.6, .8); g.stroke(); g.globalAlpha = 1; g.restore();
  }
  wash(g, w, h, 1, 1); wash(g, w, h, 2, .6);
}
const panes = () => mk(768, 512, (g, W, H) => { // left the rose, right a lancet: the evening sky, cut by lead drawn in ink
  const a = g.createLinearGradient(0, 0, 0, H); a.addColorStop(0, '#dfe3cf'); a.addColorStop(.42, '#fbeec6'); a.addColorStop(.75, '#fddc98'); a.addColorStop(1, '#f3b877'); g.fillStyle = a; g.fillRect(0, 0, W, H);
  g.fillStyle = '#fffbe9'; g.beginPath(); g.arc(640, 262, 46, 0, TAU); g.fill(); for (let k = 0; k < 9; k++) { g.fillStyle = `rgba(255,252,238,${rr(.25, .5)})`; g.beginPath(); g.ellipse(rr(530, 750), rr(60, 420), rr(20, 60), rr(6, 14), rr(-.1, .1), 0, TAU); g.fill(); }
  g.fillStyle = 'rgba(140,160,120,.55)'; g.beginPath(); g.moveTo(512, H); for (let x = 512; x <= 768; x += 16) g.lineTo(x, 440 + 14 * Math.sin(x * .03) + 8 * Math.sin(x * .07)); g.lineTo(768, H); g.fill();
  g.save(); g.beginPath(); g.rect(512, 0, 256, H); g.clip(); g.strokeStyle = INK; g.lineCap = 'round'; g.globalAlpha = .75; for (let k = -8; k < 14; k++) { g.lineWidth = rr(3.4, 5); g.beginPath(); g.moveTo(512 + k * 64 + rr(-2, 2), 0); g.lineTo(852 + k * 64, H); g.moveTo(512 + k * 64, 0); g.lineTo(172 + k * 64 + rr(-2, 2), H); g.stroke(); } g.globalAlpha = 1; g.lineWidth = 15; g.strokeRect(512, 0, 256, H); g.restore();
  g.save(); g.translate(256, 256); g.fillStyle = '#efe0b8'; g.beginPath(); g.arc(0, 0, 250, 0, TAU); g.fill(); const cols = ['#e9b355', TERRA, '#8fa578', '#f1d9a0'];
  for (let k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); const c = cols[k % 4], e = g.createLinearGradient(0, -92, 0, -238); e.addColorStop(0, tone(c, .4)); e.addColorStop(.6, c); e.addColorStop(1, tone(c, -.18)); g.fillStyle = e; g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(74, -150, 48, -238, 0, -238); g.bezierCurveTo(-48, -238, -74, -150, 0, -92); g.fill(); g.lineWidth = 7; g.strokeStyle = INK; g.stroke(); g.restore(); }
  g.fillStyle = '#fff1c9'; g.beginPath(); g.arc(0, 0, 86, 0, TAU); g.fill(); g.lineWidth = 9; g.strokeStyle = INK; g.stroke(); g.fillStyle = TERRA; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(14, -26, 46, -14, 34, 26); g.bezierCurveTo(26, 56, -26, 56, -34, 26); g.bezierCurveTo(-40, 4, -20, 0, -18, -20); g.bezierCurveTo(-8, -14, 0, -30, 0, -62); g.fill(); g.lineWidth = 4; g.stroke();
  g.fillStyle = '#f6cf74'; g.beginPath(); g.moveTo(2, -14); g.bezierCurveTo(12, 8, 22, 14, 14, 32); g.bezierCurveTo(8, 44, -12, 44, -16, 28); g.bezierCurveTo(-18, 12, 0, 8, 2, -14); g.fill(); g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.lineWidth = 14; g.stroke(); g.restore(); wash(g, W, H, 1, .55);
});
const coin = () => mk(256, 256, g => { // white paper with pen and shadow; the metal's colour is multiplied in. Pure white stays white: the painted highlight
  g.fillStyle = '#efe9e0'; g.fillRect(0, 0, 256, 256); const M = 128, arc = (r, a = 0, b = TAU) => { g.beginPath(); g.arc(M, M, r, a, b); };
  const e = g.createLinearGradient(50, 40, 210, 220); e.addColorStop(0, '#f1eee8'); e.addColorStop(.55, '#ebe5db'); e.addColorStop(1, '#cdbfae'); g.fillStyle = e; arc(126); g.fill();
  g.fillStyle = 'rgba(120,84,60,.10)'; arc(94); g.fill(); g.lineCap = g.lineJoin = 'round';
  for (let k = 0; k < 16; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.12)' : 'rgba(110,70,44,.07)'; g.beginPath(); g.ellipse(rr(60, 196), rr(60, 196), rr(10, 30), rr(6, 16), rnd() * 3, 0, TAU); g.fill(); }
  g.strokeStyle = '#fff'; g.lineWidth = 9; arc(107, 3.35, 4.75); g.stroke(); g.lineWidth = 6; arc(107, 5.0, 5.35); g.stroke(); g.lineWidth = 5; arc(76, .5, 1.2); g.stroke(); // reserved paper: where the metal shines
  g.strokeStyle = '#5e3a24'; g.globalAlpha = .9; g.lineWidth = 3.4; arc(94, .2, 6.35); g.stroke(); g.globalAlpha = .55; g.lineWidth = 2; for (let k = 0; k < 24; k++) { const a = k / 24 * TAU; g.beginPath(); g.moveTo(M + Math.cos(a) * 82, M + Math.sin(a) * 82); g.lineTo(M + Math.cos(a) * 87, M + Math.sin(a) * 87); g.stroke(); } g.globalAlpha = 1;
  g.save(); g.translate(M, M); g.scale(1.18, 1.18); g.fillStyle = '#a5856a'; g.beginPath(); g.moveTo(2, -54); g.bezierCurveTo(10, -22, 44, -8, 32, 24); g.bezierCurveTo(24, 48, -24, 48, -33, 22); g.bezierCurveTo(-40, 0, -14, -8, -12, -26); g.bezierCurveTo(-4, -22, 0, -32, 2, -54); g.fill(); g.strokeStyle = '#4a2a18'; g.lineWidth = 4.4; g.stroke();
  g.fillStyle = '#f2ece2'; g.beginPath(); g.moveTo(1, -10); g.bezierCurveTo(8, 6, 20, 14, 13, 27); g.bezierCurveTo(6, 37, -10, 36, -14, 25); g.bezierCurveTo(-18, 12, -2, 8, 1, -10); g.fill(); g.lineWidth = 2.4; g.stroke(); g.restore();
  g.strokeStyle = '#4a2a18'; g.lineWidth = 8.5; arc(121.5); g.stroke();
  // the rim, in the corner of the picture: pen line above and below, milled in between
  const q = g.createLinearGradient(0, 0, 0, 30); q.addColorStop(0, '#ece2d4'); q.addColorStop(1, '#c3ad97'); g.fillStyle = q; g.fillRect(0, 0, 30, 30); g.fillStyle = '#4a2a18'; g.globalAlpha = .75; g.fillRect(0, 0, 30, 3.5); g.globalAlpha = 1; g.fillRect(0, 25, 30, 5); g.globalAlpha = .28; for (let x = 3; x < 30; x += 7) g.fillRect(x, 6, 2, 17); g.globalAlpha = 1;
});

// ---------- light: the evening sun comes in low through the western windows
// one step to the east: SLOPE down and DRIFT to the south. The same numbers paint the patches on the floor and light the coins in the beam.
const SLOPE = .34, DRIFT = .12, WEST = -HALL.hx, SILL = 4.75, TOP = 7.25;
function sunFloor(g, X, Z, u) { // window shapes lying on the floor, in the green channel
  g.save(); g.globalCompositeOperation = 'lighter';
  for (const z of [-9, -3, 3, 9]) { const at = (y, s) => { const t = y / SLOPE; return [X(WEST + t), Z(z + DRIFT * t + s)]; };
    for (const [k, a] of [[1.12, 60], [1, 70], [.86, 95]]) { g.fillStyle = `rgb(0,${a},0)`; const w = .66 * k, m = (SILL + TOP) / 2, S = m + (SILL - m) * k, T = m + (TOP - m) * k; g.beginPath(); g.moveTo(...at(S, -w)); g.lineTo(...at(S, w)); g.lineTo(...at(S + (T - S) * .58, w)); g.quadraticCurveTo(...at(S + (T - S) * .85, w * .95), ...at(T, 0)); g.quadraticCurveTo(...at(S + (T - S) * .85, -w * .95), ...at(S + (T - S) * .58, -w)); g.closePath(); g.fill(); }
    g.save(); g.globalCompositeOperation = 'multiply'; g.strokeStyle = 'rgb(255,150,255)'; g.lineWidth = Math.max(1, .09 * u); for (const s of [-.22, .22]) { g.beginPath(); g.moveTo(...at(SILL, s)); g.lineTo(...at(TOP - .5, s)); g.stroke(); } for (const y of [5.3, 5.9, 6.5]) { g.beginPath(); g.moveTo(...at(y, -.66)); g.lineTo(...at(y, .66)); g.stroke(); } g.restore();
  }
  g.restore();
}
function castFloor(g, X, Z, PX, PZ) { // long evening shadows of the pillars, in a few overlapping washes so that the edge stays soft (red channel, multiplied)
  for (const x of PX) for (const z of PZ) for (let k = 0; k < 6; k++) { const w = .62 - k * .06, L = 6.4 - k * .75, c = 255 * .87 | 0, q = g.createLinearGradient(X(x), 0, X(x + L), 0); q.addColorStop(0, `rgb(${c},255,255)`); q.addColorStop(.45, `rgb(${c},255,255)`); q.addColorStop(1, 'rgb(255,255,255)'); g.fillStyle = q; g.beginPath(); g.moveTo(X(x), Z(z - w)); g.lineTo(X(x + L), Z(z - w * .8 + DRIFT * L)); g.lineTo(X(x + L), Z(z + w * .8 + DRIFT * L)); g.lineTo(X(x), Z(z + w)); g.fill(); }
}
function beams(THREE) { // the light itself, a warm transparent wash in the air: one sheet through each window, one draw call
  const p = [], u = [], ix = [];
  for (const z of [-9, -3, 3, 9]) for (const s of [-.3, .3]) { const at = (y, k) => { const t = Math.min(y, y * k) / SLOPE; p.push(WEST + .1 + t, y - t * SLOPE, z + s + DRIFT * t); }, b = p.length / 3; at(TOP, 0); at(SILL, 0); at(TOP, 1); at(SILL, 1); u.push(0, 0, 1, 0, 0, 1, 1, 1); ix.push(b, b + 1, b + 2, b + 2, b + 1, b + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: false,
    vertexShader: 'varying vec2 u; varying float n; void main(){ u = uv; vec4 p = modelViewMatrix * vec4(position, 1.); n = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: 'varying vec2 u; varying float n; void main(){ float e = min(u.x, 1. - u.x); float a = smoothstep(0., .16, e) * (.8 + .35 * smoothstep(.16, .03, e)) * (1. - .62 * u.y) * smoothstep(1., .9, u.y); a *= .86 + .14 * sin(u.x * 23. + u.y * 2.); gl_FragColor = vec4(1., .90, .62, a * .34 * smoothstep(.6, 3., n)); }' }));
  m.renderOrder = 5; m.frustumCulled = false; return m;
}
// The picture ends before the sheet does: a narrow ring at the edge of the screen where the brush ran dry and the paper shows. It is measured in
// points of the screen, equally wide on all four sides whichever way the phone is held, and ends before the buttons and plates begin (12 points in).
function sheet(THREE) {
  const p = [], ix = []; for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) p.push(x, y, 0, x, y, 1); for (let k = 0; k < 4; k++) { const a = k * 2, b = (k + 1) % 4 * 2; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  const g = new THREE.BufferGeometry(), size = { value: new THREE.Vector2(800, 360) }; g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, fog: false, uniforms: { map: window.Aqua.paperTex(), size },
    vertexShader: 'uniform vec2 size; varying vec2 v; void main(){ v = position.xy * (1. - position.z * 44. / size); gl_Position = vec4(v, 0., 1.); }',
    fragmentShader: 'uniform sampler2D map; uniform vec2 size; varying vec2 v; void main(){ vec2 q = texture2D(map, v * size / 590.).rg; vec2 e = (1. - abs(v)) * size / 300.; float d = min(e.x, e.y) - .035 * smoothstep(.35, 0., length(e)) - (q.g - .5) * .035 - (.93 - q.r) * .13; float a = smoothstep(.034, .022, d), l = smoothstep(.070, .032, d) * .22; gl_FragColor = vec4(mix(vec3(.42, .25, .16), vec3(.968, .935, .855) * (q.r * .35 + .67), a), max(a, l)); }' }));
  m.userData.over = true; m.onBeforeRender = r => r.getSize(size.value); m.renderOrder = 20; m.frustumCulled = false; return m;
}
// a small soft wash under every single coin and relic on the floor, drawn out away from the sun: one draw call
function blobs(THREE, n) {
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false,
    vertexShader: 'varying vec2 u; void main(){ u = uv * 2. - 1.; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 u; void main(){ float r = length(u); gl_FragColor = vec4(.30, .15, .11, smoothstep(1., .42, r) * .56); }' }), n);
  m.count = 0; m.frustumCulled = false; m.renderOrder = 4; return m;
}
// ink hulls: the inside of a slightly fatter copy, seen only past the edge of the thing itself. The line keeps its width at any distance
function hullMat(THREE, two) {
  const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide, toneMapped: false });
  m.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <project_vertex>', `vec4 hp = modelMatrix * vec4(transformed, 1.); vec3 hn = normalize(mat3(modelMatrix) * normal); hp.xyz += hn * min(.008 + .0017 * distance(cameraPosition, hp.xyz), .03); vec4 mvPosition = viewMatrix * hp; gl_Position = projectionMatrix * mvPosition;`); };
  m.customProgramCacheKey = () => 'inkhull'; return m;
}

// ---------- shading, for lite.js: a colour is laid on once, then shadow and light are transparent washes over it. The light of a hall:
// low and high are the wash from below and above, sun what the main light (from dir) adds; round things turn from bright (towards turn) into shadow;
// bounce: thrown back by the floor. patches: the light of the western windows, only there where these windows are
const light = (H, U) => H.n === 1 ? { dir: [-.52, .74, .42], turn: [-.82, .35, .45], sun: [.27, .215, .12], low: [.80, .67, .62], high: [.86, .82, .77], shadow: [.74, .66, .70], bright: [1.05, 1.03, .98], bounce: [.10, .055, .03], patches: true }
  : { dir: U.unit(H.dir), turn: U.unit([H.dir[0] * 1.6, H.dir[1] * .45, H.dir[2] * 1.2]), sun: U.mix([.44, .34, .18], U.hue(H.sun, .42), .35), low: U.mix([.88, .72, .70], U.hue(H.low, .86), .2), high: U.mix([.97, .92, .85], U.hue(H.high, .95), .2), shadow: [.66, .52, .66], bright: [1.10, 1.07, 1.0], bounce: [.10, .055, .03], floor: H.floor || 1, patches: false };
const style = (L, U) => ({ key: 'b', tone: false,
  head: `
varying float vRim; varying vec2 vPap;
` + (L.patches ? `float sunAt(vec3 p) { float t = p.x - (${WEST}.); float y = p.y + ${SLOPE} * t, z = p.z - ${DRIFT} * t; return smoothstep(${SILL - .15}, ${SILL + .3}, y) * smoothstep(${TOP}, ${TOP - .7}, y) * smoothstep(.8, .45, abs(mod(z, 6.) - 3.)) * step(.4, t); }
` : 'varying vec3 vNor; varying vec3 vPos;\n'),
  body: `
float solidN = step(.75, length(normal));
#ifdef LITE_COIN
#define LITE_ROUND 0.
#else
#define LITE_ROUND solidN
#endif
float key = max(dot(ln, ${U.vec(L.dir)}), 0.)${L.patches ? ', sun = sunAt(lp)' : ''};
vec3 lit = mix(${U.vec(L.low)}, ${U.vec(L.high)}, smoothstep(-1., 1., ln.y)) + ${U.vec(L.sun)} * key; // the shadow is a plum-brown wash, never grey
lit *= mix(vec3(1.), mix(${U.vec(L.shadow)}, ${U.vec(L.bright)}, smoothstep(-.7, .55, dot(ln, ${U.vec(L.turn)}))), LITE_ROUND); // round things turn from light into a plum wash
lit += ${U.vec(L.bounce)} * max(-ln.y, 0.); // warm light thrown back by the floor
${L.patches ? `#ifndef LITE_FLOOR
lit += vec3(.95, .70, .30) * sun * (.35 + .65 * smoothstep(-.2, .6, dot(ln, vec3(-.8, .55, -.1))));
#endif
` : ''}#ifdef LITE_BAKE
lit += min(bake, vec3(7.)) * vec3(.034, .030, .022) * uFlick * .3183;
#endif
if (metal > .25) { // worn metal: a broad soft highlight above, a dark hollow below
  vec3 r = reflect(-lv, ln); float hi = smoothstep(.45, .98, r.y * .8 - r.x * .35 + .1);
  lit = lit * (.92 - .30 * smoothstep(.1, -.7, r.y)) + vec3(.40, .33, .20) * hi;
}
vLit = lit;
#ifdef LITE_COIN
vRim = 1.;${L.patches ? '' : ' vLit *= 1.22;'}
#else
vRim = mix(1., abs(dot(ln, lv)), solidN);
#endif
${L.patches ? 'vPap = vec2(lp.x + lp.z, lp.y + .37 * lp.z) * .16;' : 'vNor = ln; vPos = lp; ' + U.own('.3')}
#ifdef LITE_FLOOR
vRim = 1.;
#endif
`,
  vary: 'uniform sampler2D uPaper; varying float vRim; varying vec2 vPap;\n' + (L.patches ? '' : 'varying vec3 vNor; varying vec3 vPos;\n'),
  uniforms: o => o.floor || o.coin ? null : { uPaper: window.Aqua.paperTex() },
  defs: o => '#define LITE_PAPER ' + (o.baked || !L.patches ? 'vPap' : 'gl_FragCoord.xy * .0052') + '\n' + (o.baked || !L.patches && !o.merged ? '#define LITE_WASH\n' : ''),
  paint: o => `
${o.emap ? 'vec3 em = uEmit * diffuseColor.rgb * .22;' : 'vec3 em = uEmit * .6;'}
#ifdef LITE_FLOOR
vec3 fl = texture2D(floorMap, vFl).rgb;
outgoingLight *= vLit * mix(vec3(.17, .095, .10), vec3(1.), fl.r) * mix(vec3(.90, .95, .84), vec3(1.26, 1.19, 1.08), ${L.patches ? 'fl.b' : 'smoothstep(.2, .8, fl.b)'})${L.patches ? '' : ' * ' + U.num(L.floor)};
${L.patches ? 'outgoingLight += (outgoingLight * vec3(1.0, .82, .30) + vec3(.30, .205, .05)) * fl.g;' : ''}
#else
outgoingLight *= vLit;
#ifdef LITE_COIN
outgoingLight += vLit * vec3(.50, .47, .38) * smoothstep(.86, 1., sampledDiffuseColor.g);
#else
vec2 pg = texture2D(uPaper, LITE_PAPER).rg; float pap = pg.r; outgoingLight *= vec3(1.16, 1.15, 1.13) - (1. - pap) * vec3(1.7, 1.95, 2.1)${L.patches ? '' : ' * 1.6; outgoingLight = mix(vec3(dot(outgoingLight, vec3(.3, .5, .2))), outgoingLight, 1.10)'};
#ifdef LITE_WASH
outgoingLight *= mix(vec3(.90, .97, .86), vec3(1.13, 1.05, .98), pg.g);
#endif
#endif
float rim = vRim;
${L.patches ? '' : `#ifndef LITE_COIN
rim = mix(1., rim, smoothstep(.25, .8, length(fwidth(vNor)) / max(length(fwidth(vPos)), 1e-4))); // the pen follows what is round; a floor or a wall seen at a low angle has no outline
#endif
`}outgoingLight = mix(outgoingLight, vec3(.069, .027, .014), smoothstep(${L.patches ? '.32, .11' : '.36, .20'}, rim) * .72);
#endif
outgoingLight += em + vGlow;
`,
  coin: { h: .025, up: .99, tilt: .12, edge(put, x, z, R, j, k) { const u = (j - k ? 26 : 4) / 256; put(x * R, .025, z * R, x, 0, z, u, 1 - 1.5 / 256); put(x * R, -.025, z * R, x, 0, z, u, 1 - 28.5 / 256); } } // the edge has its own strip in the corner of the picture
});
let paperTex = null;
window.Aqua = { INK, CREAM, SAGE, TERRA, INKED: [.40, .27, .21], paper, wash, wall, floor, grain, scales, rug, panes, coin, sunFloor, castFloor, beams, sheet, blobs, hullMat, light, style, tone,
  paperTex: () => { if (!paperTex) { paperTex = new THREE.CanvasTexture(paperRG); paperTex.wrapS = paperTex.wrapT = THREE.RepeatWrapping; } return { value: paperTex }; },
  COINS: [0xffc234, 0xf0f2ee, 0xec7f4a], LUCKY: 0x3fbf92 };
})();
