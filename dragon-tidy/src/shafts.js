// Sárkányrend – sunbeams. One table says for every hall where the light comes in; from it are made
// · for computers and strong phones: a picture of all openings as the sun sees them (the "stencil"), through which fx.js marches its volumetric light,
// · for phones on Medium: a handful of soft sheets of light that turn towards the eye, in one draw call,
// · and slow dust in the beams of halls 4 to 14.
(() => {
'use strict';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), H = HALL, N = PART.n, LK = window.LOOK || 'old', PAINT = LK !== 'old' && !!(window.GOUACHE || window.Aqua || window.Paint), HOME = N === 1;

// dir: the way towards the light (nothing: the hall's sun, then shadows cut into the beams) · col, col2: two hues, a beam mixes them (its 5th number)
// at: beams [x, y, z, radius, hue 0…1, strength], each through the point x y z · auto: that many more, scattered over the floor, radius from … to
// win: beams through upright openings [x, y, z, half width, half height, turn, hue, strength] · bars: panes of a glass roof, metres
// k: strength · side: how much of it is seen from the side (0…1) · g: how strongly it gathers towards the sun · top: heights between which it fades out
// dust: unevenness · wave: ripples of water · low: more of it near this height · pool: brighter ground where a beam lands · sheets: how many on phones
const six = [-9, -4.5, 0, 4.5, 9];
const HALLS_LIGHT = {
  1: { dir: [-.66, .50, -.56], col: [.50, .74, 1.2], col2: [1.25, .78, .42], k: .38, side: .5, g: .5, top: [6.6, 8], dust: .8, pool: .5, floor: 0,
    win: [...six.map(z => [-16, 6, z, .62, 1.15, Math.PI / 2, .1, 1]), [-3.7, 5.9, -12, .62, 1.15, 0, .1, 1], [3.7, 5.9, -12, .62, 1.15, 0, .1, 1], [0, 5.85, -12, 1.4, 1.4, 0, 1, 1.15]] },
  2: { col: [1.3, .98, .55], col2: [1.05, 1.1, .8], k: .15, side: .42, g: .55, top: [9, 13], dust: .8, pool: .22, at: [[-14, 0, -9, 1.7, 0, 1], [-4, 0, -4, 1.5, .4, 1], [7, 0, -8, 1.7, 0, 1], [14, 0, 3, 1.6, .3, 1], [-10, 0, 5, 1.6, .2, 1], [3, 0, 8, 1.4, .5, 1]], auto: [3, .8, 1.3], sheets: 8 },
  3: { col: [.62, .68, 1.25], col2: [1.0, .8, 1.2], k: .17, side: .45, g: .5, top: [12, 16], dust: .8, pool: .2, at: [[-13, 0, -6, 1.5, 0, 1], [-3, 0, -9, 1.6, .5, 1], [9, 0, -4, 1.5, .1, 1], [14, 0, 6, 1.4, .6, 1], [-8, 0, 7, 1.5, .2, 1]], auto: [8, .6, 1.4], sheets: 7 },
  4: { col: [1.3, .8, .5], col2: [1.3, .62, .62], k: .3, side: .52, g: .6, top: [10, 20], dust: .8, pool: .18, auto: [15, .6, 1.9], sheets: 8 },
  5: { col: [1.25, .96, .64], col2: [.95, .78, 1.25], k: .22, side: .55, g: .45, top: [9, 13], dust: .9, pool: .3, at: [[-17.6, 9.5, -9.2, 3.4, 0, 1], [12.6, 8, -8.4, 2.7, .3, 1], [2.2, 7, 10.6, 3.2, .1, 1]], streak: 1, sheets: 9 },
  6: { col: [1.25, .92, .52], col2: [1.0, .75, .6], k: .2, side: .5, g: .45, top: [16, 18.5], dust: .9, pool: .3, at: [[0, 17.6, 0, 3.1, 0, 1]], ring: [0, 17.6, 0, 3.6, 7, .32], streak: 1, sheets: 0 },
  7: { col: [1.25, .98, .46], col2: [.75, 1.15, .7], k: .2, side: .52, g: .6, top: [12, 19], dust: .9, pool: .4, auto: [24, .3, 1.25], sheets: 10 },
  8: { col: [1.1, .85, .85], col2: [.8, .85, 1.2], k: .28, side: .52, g: .6, top: [10, 20], dust: .8, pool: .14, auto: [14, .6, 1.7], sheets: 7 },
  9: { col: [1.25, .92, .55], col2: [1.2, .75, .55], k: .27, side: .52, g: .62, top: [9, 20], dust: .8, pool: .12, auto: [14, .6, 1.8], sheets: 7 },
  10: { col: [.45, 1.1, 1.0], col2: [.5, .95, 1.3], k: .18, side: .55, g: .4, top: [16, 26], dust: .35, wave: 1, pool: .45, auto: [22, .5, 1.9], sheets: 9 },
  11: { col: [1.2, .95, .68], col2: [1.0, .8, 1.15], k: .28, side: .52, g: .6, top: [10, 20], dust: .8, pool: .12, auto: [14, .6, 1.7], sheets: 7 },
  12: { col: [.85, .78, 1.25], col2: [1.15, .75, 1.05], k: .22, side: .5, g: .5, top: [10, 20], dust: 1, low: [-1.5, .9], pool: .16, auto: [14, .7, 2], sheets: 8 },
  13: { col: [1.2, .9, .72], col2: [.75, 1.1, 1.0], k: .3, side: .52, g: .55, top: [10, 20], dust: .8, pool: .14, auto: [14, .6, 1.7], sheets: 8 },
  14: { dir: [.30, .52, -.80], col: [1.3, .92, .56], col2: [1.25, .7, .62], k: .14, side: .5, g: .5, top: [10.5, 14], dust: .8, pool: .2, win: [-20, -10, 0, 10, 20].map((x, i) => [x, 6.2, -17.5, 3, 4, 0, i % 2 * .5, 1]) } // the five windows on the evening street
};
const L = { ...HALLS_LIGHT[N] };
// hall 1 has its own pictures in the painted looks, and with them its own evening sun through the west windows
if (HOME && PAINT) { const D = window.GOUACHE ? [-1, GOUACHE.SX || .36, GOUACHE.SZ || .2] : window.Paint ? [-1, Paint.DY, Paint.DZ] : [-1, .4, .2]; Object.assign(L, { dir: D, col: [1.2, .8, .42], col2: [1.2, .8, .42], win: six.map(z => [-16, 6.05, z, .8, 1.2, Math.PI / 2, 0, 1]), k: window.Aqua ? .055 : .34, side: .6 }); }

let seed = 1000 + N * 77; const rnd = (a = 1, b) => { seed = seed * 16807 % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
const dir = V(), across = V(), along = V(), SPAN = Math.max(H.hx, H.hz) * 2 + 14;
const U = { uGobo: { value: null }, uGoboMat: { value: new T.Matrix4() }, uToSun: { value: dir }, uCol: { value: V() }, uCol2: { value: V() }, uTop: { value: new T.Vector2() }, uAir: { value: new T.Vector4() }, uSide: { value: new T.Vector3() }, uLow: { value: new T.Vector2(0, 0) }, uTime: { value: 0 } };
let beams = [], sheetM = null, dustM = null, scene = null, own = [], mode = 0, ready = false;
const ground = (x, z, y = 40) => { if (!H.ground) return Math.abs(x) < H.hx && Math.abs(z) < H.hz ? 0 : null; return H.ground(x, z, y); };

function plan() { // the list of beams: { x, y, z, r, hue, s, y0, y1 }
  for (const [x, y, z, r, hue, s] of L.at || []) beams.push({ x, y, z, r, hue, s });
  for (const [x, y, z, w, h, turn, hue, s] of L.win || []) beams.push({ x, y, z, r: w, hue, s, win: [w, h, turn], y1: y + h * .4 });
  if (L.auto) { const [n, a, b] = L.auto, put = beams.map(q => [q.x, q.z]); // each new one stands where the others leave most room, the first ones are the broadest
    for (let i = 0; i < n; i++) { let best = null, far = -1; for (let k = 0; k < 14; k++) { const x = rnd(-H.hx + 2, H.hx - 2), z = rnd(-H.hz + 2, H.hz - 2), y = ground(x, z); if (y === null) continue; const d = Math.min(30, ...put.map(p => Math.hypot(p[0] - x, p[1] - z))) * rnd(.7, 1); if (d > far) { far = d; best = [x, y, z]; } }
      if (!best) continue; put.push([best[0], best[2]]); const u = i / n; beams.push({ x: best[0], y: best[1], z: best[2], r: b + (a - b) * Math.min(1, u * 1.15) * rnd(.75, 1.1), hue: rnd() < .3 ? rnd(.4, 1) : rnd(.3), s: rnd(.75, 1) }); } }
  for (const b of beams) { let y = b.y, t = 0; if (L.at && L.at.some(q => q[1] > 3) || b.win) { b.y1 = b.y1 || b.y; for (; t < 40; t += .5) { const g = ground(b.x - dir.x * t, b.z - dir.z * t, b.y - dir.y * t); y = b.y - dir.y * t; if (g !== null && y <= g + .1 || y < -7) break; } } b.y0 = y; if (!b.y1) b.y1 = Math.min(b.y0 + 13, (L.top[0] + L.top[1]) / 2 + 1); }
}
function stencil() { // seen along the light: white where it comes in. Red = how much, green = how much of it has the second hue
  const S = 320, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d', { willReadFrequently: true }), m = S / SPAN, px = p => [S / 2 + p.dot(across) * m, S / 2 + p.dot(along) * m];
  g.fillStyle = '#000'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'lighten';
  const fill = (pts, s, hue) => { g.fillStyle = `rgb(${Math.round(255 * Math.min(1, s))},${Math.round(255 * Math.min(1, s) * hue)},0)`; g.beginPath(); pts.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](...px(p))); g.closePath(); g.fill(); };
  const ring = (x, y, z, r, f) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * Math.PI * 2, q = r * (f || 1); return V(x + Math.cos(a) * q, y, z + Math.sin(a) * q); });
  if (L.ring) { const [x, y, z, r0, r1, s] = L.ring; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283, b = a + .3; fill([[a, r0], [a, r1], [b, r1], [b, r0]].map(([q, r]) => V(x + Math.cos(q) * r, y, z + Math.sin(q) * r)), s * (i % 2 ? 1 : .6), i % 3 / 2); } }
  for (const b of beams) if (b.win) { const [w, h, t] = b.win, q = V(Math.cos(t), 0, -Math.sin(t)), at = (u, v) => V(b.x, b.y, b.z).addScaledVector(q, u * w).add(V(0, v * h, 0)); if (w === h) for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, e = a + .42; fill([[a, .25], [a, 1], [e, 1], [e, .25]].map(([n, r]) => at(Math.cos(n) * r, Math.sin(n) * r)), b.s, i % 3 ? 1 : 0); } else for (const s of [-1, 1]) fill([at(s * .08, -1), at(s, -1), at(s, .4), at(s * .75, .75), at(s * .08, 1)], b.s, b.hue); }
    else if (L.streak) { // a wide hole: its light breaks on rock, leaves and dust into a bundle
      fill(ring(b.x, b.y, b.z, b.r, 1.05), .3 * b.s, b.hue); for (let i = 0; i < 13; i++) { const a = rnd(6.283), q = Math.sqrt(rnd()) * b.r * .8, r = rnd(.12, .34) * b.r; fill(ring(b.x + Math.cos(a) * q, b.y, b.z + Math.sin(a) * q, Math.min(r, b.r * 1.02 - q)), rnd(.55, 1) * b.s, Math.min(1, b.hue + rnd(.3))); } }
    else { fill(ring(b.x, b.y, b.z, b.r), .55 * b.s, b.hue); for (let i = 0; i < 4; i++) { const a = rnd(6.283), q = rnd(.55) * b.r; fill(ring(b.x + Math.cos(a) * q, b.y, b.z + Math.sin(a) * q, b.r * rnd(.25, .5)), b.s * rnd(.75, 1), b.hue); } }
  if (L.bars) { g.globalCompositeOperation = 'source-over'; g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = Math.max(1, m * .2); for (let i = -20; i <= 20; i++) for (const e of [0, 1]) { const a = i * L.bars, p = e ? V(a, H.hy, -40) : V(-40, H.hy, a), q = e ? V(a, H.hy, 40) : V(40, H.hy, a); g.beginPath(); g.moveTo(...px(p)); g.lineTo(...px(q)); g.stroke(); } }
  const d = g.getImageData(0, 0, S, S).data, A = new Float32Array(S * S), B = new Float32Array(S * S), out = new Uint8Array(S * S * 4), R = PAINT && LK === 'a' ? 1 : 2;
  for (const [F, e] of [[A, 0], [B, 1]]) { for (let i = 0; i < F.length; i++) F[i] = d[i * 4 + e]; const G = new Float32Array(S * S); for (let k = 0; k < 4; k++) { const [a, b, st, sl] = k % 2 ? [G, F, S, 1] : [F, G, 1, S]; for (let j = 0; j < S; j++) { let s = 0; const o = j * sl; for (let i = -R; i < S; i++) { if (i + R < S) s += a[o + (i + R) * st]; if (i - R - 1 >= 0) s -= a[o + (i - R - 1) * st]; if (i >= 0) b[o + i * st] = s / (2 * R + 1); } } } }
  for (let i = 0; i < A.length; i++) { out[i * 4] = A[i] + .5; out[i * 4 + 1] = B[i] + .5; out[i * 4 + 3] = 255; }
  const t = new T.DataTexture(out, S, S, T.RGBAFormat); t.magFilter = t.minFilter = T.LinearFilter; t.needsUpdate = true; U.uGobo.value = t;
}

// ---------- phones: one strip per beam, turned about its own axis towards the eye
function sheets() {
  const list = L.streak ? beams.flatMap(b => Array.from({ length: Math.round(L.sheets / beams.length) }, (_, i) => { const a = i * 2.2 + b.x, q = i ? b.r * .55 : 0; return { ...b, x: b.x + Math.cos(a) * q, z: b.z + Math.sin(a) * q, r: b.r * (i ? .22 : .42), s: b.s * (i ? .85 : .6) }; })) : beams.slice(0, L.sheets || 8); if (!list.length) return;
  const A = [], B = [], C = [], K = [], I = []; for (const [n, b] of list.entries()) { const t0 = (b.y0 - .1 - b.y) / dir.y, t1 = (b.y1 - b.y) / dir.y, o = V(b.x, b.y, b.z), p = o.clone().addScaledVector(dir, t0), q = o.clone().addScaledVector(dir, t1), c = V(...L.col).lerp(V(...L.col2), b.hue).multiplyScalar(b.s); for (const [e, f] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) { const a = f ? q : p; A.push(a.x, a.y, a.z); B.push(e, f, b.r * (f ? 1 : 1.35)); C.push(c.x, c.y, c.z); K.push(n * 1.7); } I.push(n * 4, n * 4 + 1, n * 4 + 2, n * 4 + 2, n * 4 + 1, n * 4 + 3); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(A, 3)); g.setAttribute('edge', new T.Float32BufferAttribute(B, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('nth', new T.Float32BufferAttribute(K, 1)); g.setIndex(I);
  sheetM = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor, uniforms: { t: U.uTime, sun: U.uToSun, power: { value: LK === 'b' ? .55 : .7 } },
    // near the eye, or when one looks along it, a strip closes up altogether: it costs nothing then
    vertexShader: `attribute vec3 edge, color; attribute float nth; varying vec2 u; varying vec3 c; varying float s; uniform vec3 sun; uniform float t, power; void main(){
 vec3 e = cameraPosition - position, side = cross(sun, e); float d = length(side), l = length(e), k = smoothstep(2., 5.5, d) * smoothstep(.12, .4, d / l) * smoothstep(60., 30., l);
 u = vec2(edge.x, edge.y); s = nth; float hg = .55 + .75 * pow(max(dot(-e / l, sun), 0.), 3.); c = color * power * .8 * k * hg * (.86 + .14 * sin(t * .45 + nth * 2.3));
 gl_Position = projectionMatrix * viewMatrix * vec4(position + side / max(d, 1e-3) * edge.x * edge.z * step(.01, k), 1.); }`,
    fragmentShader: `varying vec2 u; varying vec3 c; varying float s; uniform float t; void main(){ float e = 1. - u.x * u.x; ${LK === 'a' ? 'e = smoothstep(.0, .45, e) * .8;' : 'e *= e;'}
 float r = ${LK === 'a' ? '1.' : '.74 + .17 * sin(u.x * 9. + s * 5. + t * .11) + .13 * sin(u.x * 21. - s * 3. - t * .17)'}; gl_FragColor = vec4(c * e * r * smoothstep(0., .16, u.y) * smoothstep(1., .55, u.y), 1.); }` }));
  sheetM.renderOrder = 6; sheetM.frustumCulled = false; sheetM.name = 'sunbeams'; scene.add(sheetM);
}
function dust() { // slow motes, most of them in the beams
  if (N < 4 || !beams.length) return; const n = 110, P = [], S = []; for (let i = 0; i < n; i++) { const b = beams[i % Math.min(beams.length, 14)], y = rnd(b.y0 + .4, Math.min(b.y1, b.y0 + 7)), t = (y - b.y) / dir.y, a = rnd(6.283), q = Math.sqrt(rnd()) * b.r * 1.05; P.push(b.x + dir.x * t + Math.cos(a) * q, y, b.z + dir.z * t + Math.sin(a) * q); S.push(rnd(6.283), rnd(.6, 1.3)); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('own', new T.Float32BufferAttribute(S, 2)); const c = V(...L.col), m = Math.max(c.x, c.y, c.z); c.multiplyScalar(1 / m).lerp(V(1, 1, 1), .35);
  dustM = new T.Points(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: T.AdditiveBlending, uniforms: { t: U.uTime, h: { value: 700 }, c: { value: c } },
    vertexShader: 'attribute vec2 own; uniform float t, h; varying float a; void main(){ float s = own.x; vec4 p = modelViewMatrix * vec4(position + vec3(sin(t * .21 + s), .6 * sin(t * .13 + s * 3.), cos(t * .17 + s * 2.)) * .55, 1.); gl_Position = projectionMatrix * p; gl_PointSize = clamp(.034 * own.y * h / -p.z, 1.5, 9.); a = smoothstep(.5, 1.6, -p.z) * smoothstep(26., 12., -p.z) * (.55 + .45 * sin(t * .7 + s * 5.)); }',
    fragmentShader: 'uniform vec3 c; varying float a; void main(){ vec2 q = gl_PointCoord * 2. - 1.; gl_FragColor = vec4(c * a * .6 * smoothstep(1., .1, dot(q, q)), 1.); }' }));
  dustM.onBeforeRender = r => { dustM.material.uniforms.h.value = r.domElement.height; }; dustM.renderOrder = 6; dustM.frustumCulled = false; scene.add(dustM);
}

window.Shafts = {
  U, L, get mode() { return mode; }, get beams() { return beams; }, get sheet() { return sheetM; }, get motes() { return dustM; }, get ready() { return ready; }, sunny: !L.dir, // sunny: the beams run along the hall's own sun, so its shadow map fits them
  init(theScene) { scene = theScene;
    if (L.dir) dir.set(...L.dir).normalize(); else dir.copy(Light.dir); across.crossVectors(V(0, 1, 0), dir).normalize(); along.crossVectors(dir, across);
    const a = across, b = along, d = dir, k = 1 / SPAN; U.uGoboMat.value.set(a.x * k, a.y * k, a.z * k, .5, b.x * k, b.y * k, b.z * k, .5, d.x * k, d.y * k, d.z * k, 0, 0, 0, 0, 1);
    U.uCol.value.set(...L.col); U.uCol2.value.set(...L.col2); U.uTop.value.set(...L.top); U.uSide.value.set(L.side, L.g, L.pool); U.uAir.value.set(L.dust, L.wave || 0, L.k, 0); if (L.low) U.uLow.value.set(L.low[0], L.low[1]);
    plan(); scene.traverse(o => { if (o.userData.sheet) own.push(o); }); ready = true; },
  // 0: nothing · 1: sheets of light (phones on Medium) · 2: fx.js marches through the air
  set(q) { if (!ready) return; mode = q; if (q > 1 && !U.uGobo.value) stencil(); if (q === 1 && !sheetM && L.sheets !== 0 && !(HOME && PAINT)) sheets(); if (q && !dustM) dust(); if (sheetM) sheetM.visible = q === 1; if (dustM) dustM.visible = q > 0; if (q > 1) for (const o of own) o.visible = false; else for (const o of own) o.visible = !(o.userData.heavy && Lite.on); },
  tick(t) { U.uTime.value = t % 3600; }
};
})();
