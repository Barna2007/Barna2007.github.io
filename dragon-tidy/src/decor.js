// The chores of the halls (thirsty flowers, sleeping stars) and the decorations from the shop.
(() => {
'use strict';
const P3 = PART.n === 3, TAU = Math.PI * 2, HX = HALL.hx, HZ = HALL.hz, V = (x, y, z) => new THREE.Vector3(x, y, z);
const mix = (a, b, k) => a + (b - a) * k, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); };
const back = k => { k = clamp(k, 0, 1) - 1; return 1 + k * k * (2.4 * k + 1.4); }; // a little too far, then home
const lin = h => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
let seed = 4711; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + (b - a) * rnd();

// ---------- building blocks ----------
const at = (x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = sx, sz = sx) => new THREE.Matrix4().compose(V(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')), V(sx, sy, sz));
class Pack { // many coloured pieces, one mesh
  constructor() { this.p = []; this.n = []; this.c = []; this.i = []; }
  get size() { return this.p.length / 3; }
  add(g, col, m = new THREE.Matrix4()) {
    const P = g.attributes.position, N = g.attributes.normal, C = g.attributes.color, o = this.size, v = V(), nm = new THREE.Matrix3().getNormalMatrix(m), [r, q, b] = lin(col === undefined ? 0xffffff : col), flip = m.determinant() < 0;
    for (let k = 0; k < P.count; k++) { v.fromBufferAttribute(P, k).applyMatrix4(m); this.p.push(v.x, v.y, v.z); v.fromBufferAttribute(N, k).applyMatrix3(nm).normalize(); this.n.push(v.x, v.y, v.z); if (C) this.c.push(C.getX(k) * r, C.getY(k) * q, C.getZ(k) * b); else this.c.push(r, q, b); }
    const I = g.index ? g.index.array : [...Array(P.count).keys()]; for (let k = 0; k < I.length; k += 3) this.i.push(o + I[k], o + I[k + (flip ? 2 : 1)], o + I[k + (flip ? 1 : 2)]);
    return this;
  }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
  mesh(m = matte()) { const o = new THREE.Mesh(this.geo(), m); o.castShadow = o.receiveShadow = true; return o; }
}
let _matte; const matte = () => _matte = _matte || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide, envMapIntensity: .3 });
const bare = o => new THREE.MeshBasicMaterial({ vertexColors: true, ...o }), glowing = o => bare({ transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, ...o });
const ball = (a = 10, b = 7) => new THREE.SphereGeometry(1, a, b), cyl = (a, b, h, n = 8) => new THREE.CylinderGeometry(a, b, h, n), ring = (R, r, n = 18, a = TAU, s = 5) => new THREE.TorusGeometry(R, r, s, n, a);
const lathe = (pts, n = 12) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n), tube = (pts, r, n = 10, s = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), n, r, s);
function starG(inner = .45, n = 5) { const p = [0, 0, 0], q = [0, 0, 1], ix = []; for (let k = 0; k < n * 2; k++) { const a = k / n * Math.PI, R = k % 2 ? inner : 1; p.push(Math.sin(a) * R, Math.cos(a) * R, 0); q.push(0, 0, 1); ix.push(0, 1 + (k + 1) % (n * 2), 1 + k); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setIndex(ix); return g; }
// Soft bodies: ellipsoids melted together, seen from a point inside them. prims: [x, y, z, rx, ry, rz]
const melt = (prims, k) => (x, y, z) => { let s = 9; for (const p of prims) { const a = (x - p[0]) / p[3], b = (y - p[1]) / p[4], c = (z - p[2]) / p[5], q = Math.hypot(a, b, c), w = Math.hypot(a / p[3], b / p[4], c / p[5]) || 1e-6, d = q * (q - 1) / w, h = Math.max(k - Math.abs(s - d), 0) / k; s = Math.min(s, d) - h * h * k / 4; } return s; };
function touchdown(f, c, d) { // from outside towards the middle, until the skin is met
  let r = 1.2; for (let k = 0; k < 60; k++) { const s = f(c[0] + d.x * r, c[1] + d.y * r, c[2] + d.z * r); if (s < .0006 || r < .01) break; r -= s * .8; }
  const p = V(c[0] + d.x * r, c[1] + d.y * r, c[2] + d.z * r), e = .004; return { p, n: V(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize() };
}
function blob(f, c, a, b, paint) { const g = ball(a, b), P = g.attributes.position, N = g.attributes.normal, C = [], d = V(), col = new THREE.Color(); for (let k = 0; k < P.count; k++) { d.fromBufferAttribute(P, k).normalize(); const h = touchdown(f, c, d); P.setXYZ(k, h.p.x, h.p.y, h.p.z); N.setXYZ(k, h.n.x, h.n.y, h.n.z); paint(h.p, h.n, col); C.push(col.r, col.g, col.b); } g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); return g; }
const facing = (h, s, spin = 0, lift = .004) => new THREE.Matrix4().compose(h.p.clone().addScaledVector(h.n, lift), new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), h.n).multiply(new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), spin)), V(s, s, s));
let _glow; function glowT() { if (_glow) return _glow; const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), a = g.createRadialGradient(32, 32, 0, 32, 32, 32); [[0, 1], [.1, .86], [.2, .6], [.34, .34], [.55, .12], [.78, .03], [1, 0]].forEach(q => a.addColorStop(q[0], `rgba(255,255,255,${q[1]})`)); g.fillStyle = a; g.fillRect(0, 0, 64, 64); return _glow = new THREE.CanvasTexture(c); }
const eyeOf = scene => scene.children.find(o => o.isCamera) || { position: V() };

// Drops, sparks and halos: one cloud of points, each with its own size and colour. The first `still` ones are not moved here.
function motes(scene, still, n, additive) {
  const N = still + n, pos = new Float32Array(N * 3), col = new Float32Array(N * 4), size = new Float32Array(N), v = new Float32Array(N * 3), life = new Float32Array(N), full = new Float32Array(N).fill(1), pull = new Float32Array(N), turn = new Float32Array(N), big = new Float32Array(N); let next = 0, alive = 0;
  const g = new THREE.BufferGeometry(), A = new THREE.BufferAttribute(pos, 3), B = new THREE.BufferAttribute(col, 4), D = new THREE.BufferAttribute(size, 1); g.setAttribute('position', A); g.setAttribute('color', B); g.setAttribute('big', D);
  const m = new THREE.PointsMaterial({ map: glowT(), vertexColors: true, transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, size: 1, fog: false });
  m.onBeforeCompile = s => { s.vertexShader = 'attribute float big;\n' + s.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * big;'); }; m.customProgramCacheKey = () => 'motes';
  const o = new THREE.Points(g, m); o.frustumCulled = false; o.renderOrder = 7; scene.add(o);
  return {
    o, pos, col, size, touch() { A.needsUpdate = B.needsUpdate = D.needsUpdate = true; },
    halo(i, x, y, z, s, c, a) { pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; size[i] = s; col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = a; },
    // wait: seconds before it shows; fall: gravity; spin: how fast the flight bends round
    fire(x, y, z, vx, vy, vz, s, c, time, wait = 0, fall = 0, spin = 0) { const i = still + next; next = (next + 1) % n; pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; v[i * 3] = vx; v[i * 3 + 1] = vy; v[i * 3 + 2] = vz; big[i] = s; size[i] = 0; col[i * 4] = c[0]; col[i * 4 + 1] = c[1]; col[i * 4 + 2] = c[2]; col[i * 4 + 3] = 0; full[i] = time; life[i] = time + wait; pull[i] = fall; turn[i] = spin; alive = Math.max(alive, time + wait + .1); },
    update(dt) {
      if (alive <= 0) return; alive -= dt;
      for (let i = still; i < N; i++) if (life[i] > 0) {
        life[i] -= dt; const k = life[i] / full[i]; if (k > 1) continue; if (k <= 0) { size[i] = 0; col[i * 4 + 3] = 0; continue; }
        const j = i * 3; v[j + 1] -= pull[i] * dt; if (turn[i]) { const a = turn[i] * dt, x = v[j], z = v[j + 2]; v[j] = x * Math.cos(a) - z * Math.sin(a); v[j + 2] = x * Math.sin(a) + z * Math.cos(a); }
        pos[j] += v[j] * dt; pos[j + 1] += v[j + 1] * dt; pos[j + 2] += v[j + 2] * dt; size[i] = big[i] * Math.min(1, k * 2.5); col[i * 4 + 3] = Math.min(1, k * 3, (1 - k) * 12);
      }
      this.touch();
    }
  };
}
const _box = V(); const nearest = (box, cam, y) => { box.clampPoint(cam.position, _box); _box.y = y; return _box; };

// ================================================================= the garden: 24 thirsty flowers
// ring: [petals, length, width, how far open, curl, inner colour, outer colour]; eye: [radius, height, colour]
const KINDS = [
  { rings: [[13, .25, .043, 1.3, .3, 0xffffff, 0xf6f2ff]], eye: [.085, .5, 0xffb81e] }, // daisy
  { rings: [[13, .25, .05, 1.25, .35, 0xff9410, 0xffcf2a], [9, .19, .048, .95, .4, 0xff8408, 0xffbe1c]], eye: [.105, .4, 0x5a2c14] }, // sunflower
  { rings: [[6, .3, .125, .62, .5, 0x4a1230, 0xff4a38]], eye: [.05, 1.1, 0xffe27a] }, // poppy
  { rings: [[6, .34, .085, .8, 1.1, 0xe8f0ff, 0x4a7bff]], eye: [.03, 3.2, 0xffd24a] }, // star lily
  { rings: [[14, .27, .058, 1.35, .2, 0xe0277c, 0xff86bd], [10, .21, .054, .95, .3, 0xf0488f, 0xffa8cf], [6, .14, .046, .5, .3, 0xff86ae, 0xffd6e4]], eye: [.03, .8, 0xffe08a] }, // dahlia
  { rings: [[5, .3, .15, 1.05, .45, 0x6a1690, 0xb27aff]], eye: [.028, 5, 0xffe07a] }]; // mallow
const TINT = { stem: lin(0x4f9a3c), stemDry: lin(0x817b50), leaf: lin(0x3f8f3a), tip: lin(0x8fd05a), leafDry: lin(0x8f8a55), brown: lin(0x8a5426), petalDry: lin(0x6e5236), petalDry2: lin(0x9a805c) };
for (const k of KINDS) { for (const r of k.rings) { r[5] = lin(r[5]); r[6] = lin(r[6]); } k.eye[2] = lin(k.eye[2]); }

// The gardener writes one plant into a scratch buffer: u = how far it stands (0 hangs, 1 upright), v = how far it is open.
const MAX = 1500, sp = new Float32Array(MAX * 3), sn = new Float32Array(MAX * 3), sc = new Float32Array(MAX * 3); let vn = 0, ix = null;
let ox = 0, oy = 0, oz = 0, ca = 1, sa = 0, sz = 1; // where the plant (or its second stem) stands and which way it looks
function put(x, y, z, a, b, k, dark = 1) { const j = vn++ * 3; x *= sz; y *= sz; z *= sz; sp[j] = ox + x * ca + z * sa; sp[j + 1] = oy + y; sp[j + 2] = oz - x * sa + z * ca; sc[j] = mix(a[0], b[0], k) * dark; sc[j + 1] = mix(a[1], b[1], k) * dark; sc[j + 2] = mix(a[2], b[2], k) * dark; }
function quads(o, rows, cols, wrap) { if (!ix) return; const w = wrap ? cols : cols + 1; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const a = o + r * w + c, b = o + r * w + (c + 1) % w; ix.push(a, b, a + w, b, b + w, a + w); } }
const dry = [0, 0, 0], wet = [0, 0, 0], blend = (to, a, b, k) => { to[0] = mix(a[0], b[0], k); to[1] = mix(a[1], b[1], k); to[2] = mix(a[2], b[2], k); return to; };
function leaf(yaw, len, wide, rise, drop, v, brown) { // rise: how steeply it leaves the ground, drop: how much it bends over
  const o = vn, c = Math.cos(yaw), s = Math.sin(yaw), A = blend(dry, brown ? TINT.brown : TINT.leafDry, TINT.leaf, v), B = blend(wet, brown ? TINT.petalDry : TINT.leafDry, TINT.tip, v); let r = .02, y = 0;
  for (let k = 0; k <= 4; k++) { const t = k / 4, w = wide * Math.sin(Math.PI * Math.min(1, .1 + t * .9)) * mix(.62, 1, v); if (k) { const a = rise - drop * (t - .125); r += Math.cos(a) * len / 4; y += Math.sin(a) * len / 4; }
    for (let q = -1; q <= 1; q++) put(s * r + c * w * q, y + Math.abs(q) * w * mix(-.7, .45, v), c * r - s * w * q, A, B, t, q ? 1 : .82); }
  quads(o, 4, 2);
}
function stem(K, u, v, size, bow) {
  const L = mix(.7, .72, u) * size, N = 7; let y = 0, z = 0, th = 0, o = vn; const A = blend(dry, TINT.stemDry, TINT.stem, clamp(u, 0, 1));
  for (let k = 0; k <= N; k++) { const t = k / N; th = mix(-.1 + 2.95 * Math.pow(t, 1.9), .04 + bow * t, u); if (k) { y += Math.cos(th) * L / N; z += Math.sin(th) * L / N; } const r = mix(.019, .013, t); for (let q = 0; q < 5; q++) { const a = q / 5 * TAU; put(Math.cos(a) * r, y - Math.sin(a) * r * Math.sin(th), z + Math.sin(a) * r * Math.cos(th), A, A, 0, .85 + .15 * Math.cos(a)); } }
  quads(o, N, 5, true);
  // the blossom looks out of the stem's end, more to the hall the better it feels
  const al = th + mix(.1, .82, u), cA = Math.cos(al), sA = Math.sin(al), dot = (a, rad, ax, c, d, k, dark) => put(rad * Math.cos(a), y - rad * Math.sin(a) * sA + ax * cA, z + rad * Math.sin(a) * cA + ax * sA, c, d, k, dark), f = clamp(v, 0, 1);
  for (let n = 0; n < K.rings.length; n++) { const R = K.rings[n]; for (let p = 0; p < R[0]; p++) {
    const a = (p + n * .5) / R[0] * TAU + n, uneven = Math.sin(p * 7.3 + n * 2), len = R[1] * size * mix(.74 + .16 * uneven, 1 + .05 * uneven, v), wide = R[2] * size * mix(.72, 1, v), C = blend(dry, TINT.petalDry, R[5], f), D = blend(wet, TINT.petalDry2, R[6], .16 + .84 * f); o = vn; let r = .012 * size, x = 0;
    for (let k = 0; k <= 3; k++) { const t = k / 3; if (k) { const g = mix(.2 + .38 * (uneven > .3) - .25 * t, R[3] + R[4] * (t - .17), v); r += Math.sin(g) * len / 3; x += Math.cos(g) * len / 3; } const w = wide * [.35, .85, 1, .3][k] / Math.max(r, .02), lift = -.18 * wide * (k > 0); for (let q = -1; q <= 1; q++) { const g = Math.min(w, 1.2) * q; dot(a + g, r / Math.max(.45, Math.cos(g)) * (k === 3 && q ? .97 : 1), x - (q ? 0 : -lift), C, D, ease(t * 1.15), q ? 1 : .88); } }
    quads(o, 3, 2); } }
  o = vn; const E = K.eye, er = E[0] * size * mix(.55, 1, v), C = blend(dry, TINT.petalDry, E[2], f); for (let k = 0; k <= 3; k++) { const b = k / 3 * Math.PI / 2; for (let q = 0; q < 7; q++) dot(q / 7 * TAU, Math.cos(b) * er * (k === 3 ? .05 : 1), .012 + Math.sin(b) * er * E[1], C, C, 0, .72 + .28 * k / 3); } quads(o, 3, 7, true);
  return [y, z];
}
const _a = V(), _b = V(), _c = V();
function grow(s, u, v) {
  vn = 0; ox = s.x; oy = s.y; oz = s.z; sz = s.s; const f = clamp(v, 0, 1), K = KINDS[s.kind];
  const turn = a => { ca = Math.cos(a); sa = Math.sin(a); };
  turn(s.yaw); for (let k = 0; k < 6; k++) leaf((k - 2.5) * .62 + .1 * Math.sin(k * 5 + s.kind), mix(.36, .3, u) + .05 * Math.sin(k * 3), .068, mix(.8, 1.05 + .12 * (k % 2), u), mix(1.5, 1.0, u), f, k % 3 === 1);
  stem(K, u, v, 1, .5); turn(s.yaw + s.side * .75); sz = s.s * .66; ox += Math.sin(s.yaw + s.side * 1.2) * .05; oz += Math.cos(s.yaw + s.side * 1.2) * .05; stem(K, u * .97, v, 1, .75);
}
function smoothNormals(I) { sn.fill(0, 0, vn * 3); for (let k = 0; k < I.length; k += 3) { const a = I[k] * 3, b = I[k + 1] * 3, c = I[k + 2] * 3; _a.set(sp[b] - sp[a], sp[b + 1] - sp[a + 1], sp[b + 2] - sp[a + 2]); _b.set(sp[c] - sp[a], sp[c + 1] - sp[a + 1], sp[c + 2] - sp[a + 2]); _c.crossVectors(_a, _b); for (const q of [a, b, c]) { sn[q] += _c.x; sn[q + 1] += _c.y; sn[q + 2] += _c.z; } }
  for (let k = 0; k < vn * 3; k += 3) { const l = Math.hypot(sn[k], sn[k + 1], sn[k + 2]) || 1; sn[k] /= l; sn[k + 1] /= l; sn[k + 2] /= l; } }

function flowers(scene, room) {
  const spots = [], spot = (x, y, z, yaw, out, s) => { const n = spots.length; spots.push({ x: x + Math.sin(yaw) * out, y, z: z + Math.cos(yaw) * out, yaw, s, side: n % 2 ? 1 : -1, kind: [0, 2, 1, 5, 4, 3][n % 6] }); };
  for (const e of [-1, 1]) { // e = west, east
    for (const z of [-7.5, 6.5]) { spot(e * 9.5, .72, z, Math.atan2(-e, z < 0 ? .5 : -.35), .45, 1.26); spot(e * 9.5, .72, z, Math.atan2(e, z < 0 ? .7 : -.7), .45, 1.26); }
    for (const z of [-10.5, 0, 9]) spot(e * 16.8, .72, z, Math.atan2(-e, z < 0 ? .4 : -.3), .45, 1.26);
    for (const z of e < 0 ? [-5, 5, 10] : [-10, -5, 5]) spot(e * (HX - .4), .3, z, Math.atan2(-e, 0), .17, 1.34);
    for (const x of [9.2, 14.8]) spot(e * x, .34, -HZ + .5, 0, .22, 1.4);
  }
  const n = spots.length, P = [], N = [], C = [], I = []; let o = 0;
  for (const s of spots) { ix = s.ix = []; grow(s, 0, 0); ix = null; smoothNormals(s.ix); s.o = o; s.n = vn; s.dry = [sp.slice(0, vn * 3), sn.slice(0, vn * 3), sc.slice(0, vn * 3)]; for (const q of s.ix) I.push(o + q); o += vn; }
  const g = new THREE.BufferGeometry(), A = ['position', 'normal', 'color'].map(k => { const a = new THREE.BufferAttribute(new Float32Array(o * 3), 3); g.setAttribute(k, a); return a; }); g.setIndex(I);
  const write = (s, src) => A.forEach((a, k) => { const q = src[k]; a.array.set(q.length > s.n * 3 ? q.subarray(0, s.n * 3) : q, s.o * 3); if (going.size) a.addUpdateRange(s.o * 3, s.n * 3); a.needsUpdate = true; }), now = [sp, sn, sc];
  const pose = (s, u, v) => { grow(s, u, v); smoothNormals(s.ix); write(s, now); };
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide, envMapIntensity: .3 })); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m);
  // the drop that asks for water
  const dg = lathe([[0, -.062], [.03, -.056], [.052, -.036], [.06, -.008], [.05, .024], [.03, .058], [.012, .092], [0, .115]], 8), dc = [], w = lin(0xffffff), d1 = lin(0x1c74e0), d2 = lin(0x8fdcff); { const Q = dg.attributes.position; for (let k = 0; k < Q.count; k++) { const e = clamp(Q.getY(k) / .16 + .42, 0, 1), h = Q.getX(k) > .015 && Q.getY(k) > -.02 && Q.getY(k) < .04 ? .55 : 0; for (let j = 0; j < 3; j++) dc.push(mix(mix(d1[j], d2[j], e), w[j], h) * 1.15); } dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3)); }
  const drops = new THREE.InstancedMesh(dg, bare(), n); drops.frustumCulled = false; scene.add(drops);
  const fx = motes(scene, 0, 110), cam = eyeOf(scene), O = new THREE.Object3D(), done = new Uint8Array(n), going = new Map(), source = room.sourceBox || new THREE.Box3(V(-2.05, 0, -2.05), V(2.05, .78, 2.05)); let twinkle = 1;
  const water = lin(0x9fdcff), white = lin(0xffffff), gold = lin(0xffe27a);
  return {
    count: n, at: spots.map(s => V(s.x + Math.sin(s.yaw) * .17 * s.s, s.y + .3 * s.s, s.z + Math.cos(s.yaw) * .17 * s.s)), source,
    load(saved = {}) { going.clear(); for (const a of A) a.clearUpdateRanges(); spots.forEach((s, i) => { done[i] = saved[i] ? 1 : 0; if (done[i]) pose(s, 1, 1); else write(s, s.dry); }); },
    fill() { const p = nearest(source, cam, .62); for (let k = 0; k < 26; k++) { const a = rnd() * TAU, q = rr(.2, .9); fx.fire(p.x + Math.cos(a) * .1, p.y, p.z + Math.sin(a) * .1, Math.cos(a) * q, rr(1.4, 2.8), Math.sin(a) * q, rr(.1, .2), k % 3 ? water : white, .75, k * .012, 7); } },
    tend(i) {
      const s = spots[i], K = KINDS[s.kind].rings[0][6]; done[i] = 1; going.set(i, 0); const fx0 = Math.sin(s.yaw) * .16, fz0 = Math.cos(s.yaw) * .16;
      for (let k = 0; k < 34; k++) { const a = rnd() * TAU, r = Math.sqrt(rnd()) * .3; fx.fire(s.x + fx0 + Math.cos(a) * r, s.y + 1.3 + rnd() * .15, s.z + fz0 + Math.sin(a) * r, 0, -.4, 0, rr(.09, .15), k % 4 ? water : white, .5, k * .014, 7); }
      for (let k = 0; k < 22; k++) { const a = k / 22 * TAU, q = rr(.35, 1); fx.fire(s.x + fx0 * 2, s.y + .82 * s.s, s.z + fz0 * 2, Math.cos(a) * q * Math.cos(s.yaw), Math.sin(a) * q + .35, -Math.cos(a) * q * Math.sin(s.yaw), rr(.07, .15), k % 2 ? gold : K, .9, .72 + rnd() * .12, .9); }
    },
    update(dt, t) {
      if (going.size) { for (const a of A) a.clearUpdateRanges(); for (const [i, k] of going) { const q = k + dt / 1.35; if (q >= 1) { going.delete(i); pose(spots[i], 1, 1); for (const a of A) a.addUpdateRange(spots[i].o * 3, spots[i].n * 3); if (!going.size && room.refreshShadows) room.refreshShadows(); } else { going.set(i, q); pose(spots[i], back((q - .08) / .6), back((q - .42) / .56)); } } }
      for (let i = 0; i < n; i++) { const s = spots[i]; O.position.set(s.x + Math.sin(s.yaw) * .16, s.y + (.8 + .035 * Math.sin(t * 2.1 + i * 1.7)) * s.s, s.z + Math.cos(s.yaw) * .16); O.rotation.y = Math.atan2(cam.position.x - O.position.x, cam.position.z - O.position.z) ; const q = Math.sin(t * 2.1 + i * 1.7) * .04; O.scale.set(1 + q, 1 - q, 1 + q); if (done[i]) O.scale.setScalar(1e-5); O.updateMatrix(); drops.setMatrixAt(i, O.matrix); } drops.instanceMatrix.needsUpdate = true;
      if ((twinkle -= dt) < 0) { twinkle = .35; const i = Math.random() * n | 0, s = spots[i]; if (done[i] && !going.has(i)) fx.fire(s.x + Math.sin(s.yaw) * .4 + rr(-.25, .25), s.y + rr(.65, 1.1), s.z + Math.cos(s.yaw) * .4 + rr(-.25, .25), 0, .12, 0, .1, gold, 1.1); }
      fx.update(dt);
    }
  };
}

// ================================================================= the tower: 24 sleeping stars
const YELLOW = 0xffd24a;
function stars(scene, room) {
  let spots = room.lampSpots;
  if (!spots || spots.length < 24) { spots = []; for (const [x, z, f] of [[-13.5, -10.5, 1], [13.5, -10.5, -1], [-13.5, 8, 1], [13.5, 8, -1]]) for (const [a, y, b] of [[-3.3, 2.3, .5], [-1.9, 3, 0], [-.5, 2.5, -.4], [.8, 1.9, 0], [2.3, 1.7, .4], [2.9, 2.9, .2]]) spots.push([x + a * f, y, z + b]); }
  spots = spots.slice(0, 24); const n = spots.length, home = spots.map(s => V(s[0], s[1], s[2]));
  // a plump star in a brass hoop
  const body = new Pack(); { const A = 25, R = 3, p = [], c = [], q = [], ids = []; for (const f of [1, -1]) for (let r = 0; r <= R; r++) for (let k = 0; k < A; k++) { const a = k / A * TAU, t = r / R, w = .142 + .098 * Math.pow(.5 + .5 * Math.cos(a * 5), 1.5), s = Math.sin(t * Math.PI / 2); p.push(Math.sin(a) * w * s, Math.cos(a) * w * s, f * .088 * Math.cos(t * Math.PI / 2)); const l = 1.05 - .42 * t * t * (1 - .5 * Math.pow(.5 + .5 * Math.cos(a * 5), 2)) + .12 * Math.cos(a) * t; c.push(l, l * (1 - .1 * t), l * (1 - .28 * t)); q.push(0, 0, 1); }
    for (let f = 0; f < 2; f++) for (let r = 0; r < R; r++) for (let k = 0; k < A; k++) { const o = f * (R + 1) * A, a = o + r * A + k, b = o + r * A + (k + 1) % A; if (r) f ? ids.push(a, b, b + A) : ids.push(a, b + A, b); f ? ids.push(a, b + A, a + A) : ids.push(a, a + A, b + A); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(q, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ids); body.add(g); }
  body.add(ring(.285, .011, 20, TAU, 3), 0xb8a078).add(cyl(.02, .035, .035, 6), 0xb8a078, at(0, .305, 0)).add(ring(.022, .006, 8, TAU, 3), 0xb8a078, at(0, .34, 0));
  const shut = new Pack(), open = new Pack(), INK = 0x1a1430;
  for (const s of [-1, 1]) {
    shut.add(ring(.027, .0055, 6, Math.PI, 3), INK, at(s * .056, .02, .084, 0, 0, Math.PI)).add(ball(6, 4), 0x9a6a90, at(s * .092, -.022, .066, 0, 0, 0, .02, .012, .008));
    open.add(ball(8, 6), INK, at(s * .052, .016, .08, 0, 0, 0, .021, .029, .013)).add(ball(6, 4), 0xffffff, at(s * .052 + .007, .027, .092, 0, 0, 0, .0075, .009, .004)).add(ball(6, 4), 0xff7a5c, at(s * .094, -.02, .068, 0, 0, 0, .021, .013, .008));
  }
  shut.add(ball(6, 5), INK, at(.004, -.036, .086, 0, 0, 0, .009, .011, .005)); open.add(ring(.027, .006, 8, Math.PI, 4), INK, at(0, -.014, .087, 0, 0, Math.PI));
  { // the nightcap
    const path = [[0, 0], [.008, .05], [.035, .095], [.08, .115], [.118, .088]], g = tube(path.map(q => [q[0], q[1], 0]), 1, 7, 7), p = g.attributes.position, cv = new THREE.CatmullRomCurve3(path.map(q => V(q[0], q[1], 0))), v = V(), c = []; for (let k = 0; k < p.count; k++) { const r = Math.floor(k / 8), u = r / 7, w = .068 * Math.pow(1 - u, .7) + .008; cv.getPointAt(u, v); p.setXYZ(k, v.x + (p.getX(k) - v.x) * w, v.y + (p.getY(k) - v.y) * w, (p.getZ(k)) * w); const q = lin(r % 2 ? 0x5a63b8 : 0x8b93dc), l = .55 + .5 * clamp(p.getZ(k) / .06, -.5, 1); c.push(q[0] * l, q[1] * l, q[2] * l); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    const F = at(.012, .145, .004, 0, 0, -.12); shut.add(g, 0xffffff, F).add(ring(.066, .016, 10, TAU, 4), 0xc6cbe8, F.clone().multiply(at(0, .002, 0, Math.PI / 2))).add(ball(7, 5), 0xdfe3f6, F.clone().multiply(at(.122, .075, 0, 0, 0, 0, .025)));
  }
  const zz = new Pack(); zz.add(new THREE.BoxGeometry(.06, .013, .01), 0xffffff, at(0, .026, 0)).add(new THREE.BoxGeometry(.06, .013, .01), 0xffffff, at(0, -.026, 0)).add(new THREE.BoxGeometry(.072, .013, .01), 0xffffff, at(0, 0, 0, 0, 0, .78));
  const inst = (p, k, m = bare()) => { const o = new THREE.InstancedMesh(p.geo(), m, k); o.frustumCulled = false; scene.add(o); return o; };
  const bodies = inst(body, n), shuts = inst(shut, n), opens = inst(open, n), zs = inst(zz, n, bare({ color: 0xb9c4ff }));
  // a thread of light: two crossed ribbons, bright in the middle
  const rib = new Pack(); for (let q = 0; q < 2; q++) { const g = new THREE.PlaneGeometry(1, 1, 2, 1).rotateX(Math.PI / 2).translate(0, 0, .5), c = []; for (let k = 0; k < 6; k++) { const l = k % 3 === 1 ? 1 : 0; c.push(l, l, l); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); rib.add(g, 0xffffff, at(0, 0, 0, 0, 0, q * Math.PI / 2)); }
  const threads = inst(rib, n, glowing({ color: 0xffdf8a, fog: false })), links = []; for (let k = 0; k < n; k++) if (k % 6 < 5 && k + 1 < n) links.push(k); // from a star to the next of its six
  const fx = motes(scene, n, 90, true), cam = eyeOf(scene), O = new THREE.Object3D(), T = new THREE.Object3D(), done = new Uint8Array(n), wake = new Float32Array(n), yaw = new Float32Array(n), lit = new Float32Array(4), col = new THREE.Color(), DIM = [.17, .2, .38], source = room.sourceBox || new THREE.Box3(V(-1.6, 0, -1.6), V(1.6, 2.2, 1.6));
  const gold = lin(0xffd060), pale = lin(0xfff0c0), violet = lin(0xb69aff), halo = [1, .55, .13]; let twinkle = 1; bodies.setColorAt(0, col); home.forEach((h, i) => { yaw[i] = Math.atan2(-h.x, -h.z); }); O.rotation.order = 'YXZ';
  const whole = g => { for (let k = g * 6; k < g * 6 + 6; k++) if (!done[k]) return false; return true; };
  return {
    count: n, at: home, source,
    load(saved = {}) { for (let i = 0; i < n; i++) { done[i] = saved[i] ? 1 : 0; wake[i] = done[i]; } for (let g = 0; g < 4; g++) lit[g] = whole(g) ? 1 : 0; },
    fill() { const p = nearest(source, cam, clamp(cam.position.y - .45, .8, 1.6)); for (let k = 0; k < 60; k++) { const a = k * .7, r = .75 - k * .006; fx.fire(p.x + Math.cos(a) * r, p.y - .5 + k * .013, p.z + Math.sin(a) * r, -Math.sin(a) * r * 4.5, .35, Math.cos(a) * r * 4.5, rr(.04, .12), [gold, pale, violet][k % 3], 1.2, k * .012, 0, 4.5); } },
    tend(i) { done[i] = 1; const h = home[i]; for (let k = 0; k < 30; k++) { const a = k * 2.4, q = rr(.4, 1.3); fx.fire(h.x, h.y, h.z, Math.cos(a) * q, Math.sin(k) * q * .8 + .2, Math.sin(a) * q, rr(.06, .16), k % 3 ? gold : pale, 1.1, .3 + rnd() * .15, .8); } },
    update(dt, t) {
      let a = 0, b = 0, z = 0, l = 0;
      for (let i = 0; i < n; i++) {
        const h = home[i], k = wake[i] = done[i] ? Math.min(1, wake[i] + dt / 1.1) : 0, e = ease(k), dx = cam.position.x - h.x, dz = cam.position.z - h.z; let turn = Math.atan2(dx, dz) - yaw[i]; turn = Math.atan2(Math.sin(turn), Math.cos(turn)); yaw[i] += turn * Math.min(1, dt * (done[i] ? 3 : .9)); // even asleep they turn towards company
        const breath = Math.sin(t * 1.3 + i * 2.1), up = done[i] ? .02 * Math.sin(t * 1.9 + i) : 0;
        O.position.set(h.x, h.y + up, h.z); O.rotation.set(done[i] ? 0 : .1, yaw[i] + (k < 1 ? ease(k) * TAU : 0), done[i] ? .07 * Math.sin(t * 1.6 + i * 1.3) : .1 + .03 * breath); O.scale.setScalar((1 + (done[i] ? .02 : .025) * breath) * (1 + .28 * Math.sin(k * Math.PI)) * mix(1.25, 1.38, e)); O.updateMatrix(); bodies.setMatrixAt(i, O.matrix);
        const g = 1 + .1 * Math.sin(t * 2.3 + i * 1.9); bodies.setColorAt(i, col.setRGB(mix(DIM[0], 1.5 * g, e), mix(DIM[1], .86 * g, e), mix(DIM[2], .17, e)));
        if (k < .45) { shuts.setMatrixAt(a++, O.matrix); const s = (t * .32 + i * .37) % 1; T.position.set(h.x + Math.cos(yaw[i]) * (.13 + s * .14 + .03 * Math.sin(s * 9)), h.y + .32 + s * .34, h.z - Math.sin(yaw[i]) * (.13 + s * .14)); T.rotation.set(0, yaw[i], -.2 + .25 * Math.sin(s * 7)); T.scale.setScalar(k > 0 ? 1e-5 : Math.sin(s * Math.PI) * (.6 + s) + 1e-5); T.updateMatrix(); zs.setMatrixAt(z++, T.matrix); } else opens.setMatrixAt(b++, O.matrix);
        fx.halo(i, h.x, h.y, h.z, mix(.7, 1.7, e), halo, e * (.42 + .06 * Math.sin(t * 2.3 + i * 1.9)) + Math.sin(k * Math.PI) * .4);
      }
      for (let g = 0; g < 4; g++) if (whole(g) && wake[g * 6] + wake[g * 6 + 1] + wake[g * 6 + 2] + wake[g * 6 + 3] + wake[g * 6 + 4] + wake[g * 6 + 5] === 6) lit[g] = Math.min(1, lit[g] + dt / 2.2);
      for (const i of links) { const k = ease(lit[i / 6 | 0] * 5.4 - i % 6); if (!k) continue; const p = home[i], q = home[i + 1], d = p.distanceTo(q); T.position.copy(p).lerp(q, .38 / d); T.lookAt(q); T.scale.set(.05, .05, Math.max(.01, (d - .76) * k)); T.updateMatrix(); threads.setMatrixAt(l++, T.matrix); }
      shuts.count = a; opens.count = b; zs.count = z; threads.count = l; zs.visible = shuts.visible = a > 0; opens.visible = b > 0; threads.visible = l > 0; threads.material.color.setRGB(1.1, .72, .26).multiplyScalar(.8 + .2 * Math.sin(t * 1.4));
      if ((twinkle -= dt) < 0) { twinkle = .3; const i = links[Math.random() * links.length | 0]; if (i !== undefined && lit[i / 6 | 0] === 1) { const p = home[i], q = home[i + 1], u = Math.random(); fx.fire(mix(p.x, q.x, u), mix(p.y, q.y, u), mix(p.z, q.z, u), 0, -.08, 0, .16, pale, 1.2); } }
      for (const m of [bodies, shuts, opens, zs, threads]) m.instanceMatrix.needsUpdate = true; bodies.instanceColor.needsUpdate = true; fx.update(dt); fx.touch();
    }
  };
}

// ================================================================= decorations
const near = (cam, p, d) => Math.hypot(cam.position.x - p.x, cam.position.z - p.z) < d;
const MAKE = {
  // On guard, hand at the brow, spying into the distance. His hat has slipped over his eyes. Come close and he lifts it.
  gnome(room, cam) {
    const G = new THREE.Group(), b = new Pack(), SKIN = 0xf0b48c, COAT = 0x2f7f86, x = 3.18, z = HZ - 2.84; /* the corner of the top step */ G.position.set(x, room.stepAt ? room.stepAt(x, z) : 0, z); G.rotation.y = -2.5;
    const paint = h => { const q = new THREE.Color(h); return (p, n, c) => c.copy(q).multiplyScalar(.82 + .18 * n.y); };
    for (const s of [-1, 1]) b.add(blob(melt([[s * .075, .045, .05, .06, .045, .1], [s * .07, .1, 0, .05, .08, .055]], .05), [s * .073, .06, .02], 12, 8, paint(0x5a3520)));
    b.add(blob(melt([[0, .2, 0, .165, .13, .15], [0, .3, -.005, .115, .1, .1]], .1), [0, .22, 0], 20, 14, (p, n, c) => { c.set(p.y < .1 ? 0x24606a : COAT).multiplyScalar(.85 + .15 * n.y); }));
    b.add(ring(.163, .014, 22), 0x4a2a18, at(0, .185, 0, Math.PI / 2, 0, 0, 1, .93, 1.4)).add(new THREE.BoxGeometry(.07, .055, .02), 0xf0b83a, at(0, .185, .17)).add(new THREE.BoxGeometry(.042, .028, .024), 0x4a2a18, at(0, .185, .17));
    b.add(blob(melt([[0, .435, .01, .098, .09, .092], [-.062, .415, .06, .035, .03, .03], [.062, .415, .06, .035, .03, .03]], .05), [0, .43, .01], 16, 12, (p, n, c) => { c.set(SKIN).lerp(_red, .55 * ease(1 - Math.hypot(Math.abs(p.x) - .066, p.y - .415) / .04)); }));
    b.add(ball(10, 8), 0xf2937a, at(0, .422, .118, 0, 0, 0, .034, .03, .034)); for (const s of [-1, 1]) b.add(ball(7, 5), SKIN, at(s * .1, .43, 0, 0, 0, 0, .018, .028, .02)); // nose and ears
    b.add(blob((x, y, z) => { const a = Math.atan2(x, z); return melt([[0, .33, .082, .1, .085, .055], [0, .255, .126, .07, .085, .042], [0, .2, .142, .028, .04, .02]], .06)(x, y, z) - .005 * Math.sin(a * 9 + y * 26); }, [0, .27, .09], 26, 16, (p, n, c) => { const q = .84 + .16 * Math.sin(Math.atan2(p.x, p.z) * 9 + p.y * 26); c.setRGB(.93 * q, .92 * q, .88 * q); })); // beard
    for (const s of [-1, 1]) b.add(ball(9, 6), 0xf4f1e6, at(s * .042, .395, .112, 0, 0, s * -.42, .05, .02, .02)); // moustache
    for (const s of [-1, 1]) { b.add(ball(9, 7), 0xffffff, at(s * .036, .468, .088, 0, 0, 0, .021, .024, .014)).add(ball(7, 5), 0x2a1c14, at(s * .034, .467, .1, 0, 0, 0, .0095, .012, .006)).add(ball(7, 5), 0xf4f1e6, at(s * .038, .503, .092, 0, 0, s * .25, .026, .009, .012)); }
    b.add(tube([[-.13, .33, 0], [-.225, .3, .04], [-.235, .36, .1]], .034, 8, 8), COAT).add(tube([[-.236, .35, .095], [-.236, .368, .112]], .038, 2, 9), 0xe8dcc0).add(ball(9, 7), SKIN, at(-.236, .395, .128, 0, 0, 0, .034)); // the hand that holds the rake
    b.add(tube([[.12, .33, .01], [.235, .36, .03], [.2, .455, .1]], .033, 9, 8), COAT).add(tube([[.206, .445, .09], [.194, .465, .108]], .037, 2, 9), 0xe8dcc0); // and the one at his brow
    b.add(ball(9, 6), SKIN, at(.155, .492, .135, .35, 0, .28, .046, .012, .03));
    { const F = at(-.236, 0, .15, 0, .25, .03); b.add(cyl(.011, .013, .68, 7), 0xa8743c, F.clone().multiply(at(0, .34, 0))).add(new THREE.BoxGeometry(.21, .02, .022), 0x5f7f78, F.clone().multiply(at(0, .69, 0))); for (let k = 0; k < 6; k++) b.add(new THREE.ConeGeometry(.0085, .07, 4), 0x7f9f96, F.clone().multiply(at(-.093 + k * .0372, .72, .012, .35))); b.add(ring(.016, .006, 8), 0xf0b83a, F.clone().multiply(at(0, .672, 0, Math.PI / 2))); }
    const body = b.mesh(), h = new Pack(); // the hat and its lodger
    const path = [[0, 0, 0], [0, .09, -.004], [.012, .17, -.012], [.05, .235, -.02], [.108, .262, -.012]], cv = new THREE.CatmullRomCurve3(path.map(p => V(...p))), g = tube(path, 1, 14, 16), P = g.attributes.position, v = V(), c = []; for (let k = 0; k < P.count; k++) { const u = Math.floor(k / 17) / 14, w = .122 * Math.pow(1 - u, .72) + .012 + .005 * Math.sin(u * 34) * (1 - u); cv.getPointAt(u, v); P.setXYZ(k, v.x + (P.getX(k) - v.x) * w, v.y + (P.getY(k) - v.y) * w, v.z + (P.getZ(k) - v.z) * w); const l = .8 + .2 * Math.sin(u * 34 + 1.4); c.push(l, l, l); } g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    h.add(g, 0xd8342c).add(ring(.121, .021, 24, TAU, 7), 0xf6ead0, at(0, .006, 0, Math.PI / 2)).add(ball(9, 7), 0xf6ead0, at(.118, .255, -.01, 0, 0, 0, .026)).add(new THREE.CircleGeometry(.03, 7), 0x3f8a4a, at(-.04, .085, .102, -.2, -.35, .4, 1, .8, 1));
    { const F = at(.002, .182, .052, -.5, .2, .1, .9); h.add(tube([[-.05, 0, 0], [0, .004, .004], [.045, .008, 0], [.062, .034, 0]], .0105, 8, 6), 0xe8c890, F).add(ring(.017, .014, 14, TAU, 7), 0xb8703a, F.clone().multiply(at(-.005, .034, 0))).add(ball(7, 5), 0xe09a50, F.clone().multiply(at(-.005, .034, 0, 0, 0, 0, .012, .012, .017))); for (const s of [-1, 1]) h.add(tube([[.062, .036, s * .003], [.07, .062, s * .012]], .0028, 3, 4), 0xe8c890, F).add(ball(5, 4), 0x2a1c14, F.clone().multiply(at(.071, .064, s * .0125, 0, 0, 0, .005))); }
    const hat = new THREE.Group(); hat.add(h.mesh()); hat.position.set(0, .468, .012); G.add(body, hat); G.scale.setScalar(1.0); let up = 0;
    return { group: G, collider: { minX: x - .22, maxX: x + .22, minZ: z - .22, maxZ: z + .22 }, update(dt, t) { const want = near(cam, G.position, 2.6) ? 1 : 0; up += (want - up) * Math.min(1, dt * 5); hat.position.y = .468 + .058 * up; hat.position.z = .012 - .012 * up; hat.rotation.set(.17 - .36 * up, 0, .05 * Math.sin(t * .8) * (1 - up) - .04); } };
  },
  // Mother, three good ones and a careful one with a swimming ring.
  ducks(room) {
    const G = new THREE.Group(); G.position.y = .562;
    const duck = (main, wing, beak, baby) => { const b = new Pack(), M = new THREE.Color(main), W = new THREE.Color(wing), f = melt(baby ? [[0, .07, 0, .1, .085, .125], [0, .1, -.115, .035, .035, .05]] : [[0, .075, 0, .118, .1, .2], [0, .15, -.2, .045, .05, .075], [0, .14, .13, .07, .1, .07]], .08), hy = baby ? .2 : .3, hz = baby ? .075 : .165, hr = baby ? .078 : .074;
      b.add(blob(f, [0, .08, 0], 18, 12, (p, n, c) => { c.copy(M).multiplyScalar(.8 + .2 * n.y); })); if (!baby) b.add(tube([[0, .16, .12], [0, .23, .165], [0, .29, .16]], .048, 5, 9), main);
      b.add(ball(13, 10), main, at(0, hy, hz, 0, 0, 0, hr, hr * .96, hr)); b.add(blob(melt([[0, hy - .012, hz + hr + .012, .032, .011, .04], [0, hy - .008, hz + hr - .01, .026, .02, .02]], .02), [0, hy - .01, hz + hr], 10, 7, (p, n, c) => { c.set(beak).multiplyScalar(.85 + .15 * n.y); }));
      for (const s of [-1, 1]) { b.add(ball(7, 5), 0x1c1410, at(s * hr * .72, hy + .018, hz + hr * .58, 0, 0, 0, .0125, .015, .0125)).add(ball(5, 4), 0xffffff, at(s * hr * .8, hy + .024, hz + hr * .66, 0, 0, 0, .005)); const w = blob(melt([[0, 0, 0, .03, .06, .11], [0, .025, -.09, .014, .025, .05]], .04), [0, 0, -.02], 10, 8, (p, n, c) => { c.copy(W).multiplyScalar(.78 + .22 * Math.sin(p.z * 80) * (p.z < 0) + .1 * n.y); }); b.add(w, 0xffffff, at(s * (baby ? .09 : .108), baby ? .09 : .115, -.015, .12, 0, s * -.12, baby ? .66 : 1.32)); }
      b.add(new THREE.RingGeometry(.92, 1.06, 24), 0xe8fbff, at(0, .003, 0, -Math.PI / 2, 0, 0, baby ? .12 : .145, baby ? .16 : .25, 1)); return b; }; // foam where it meets the water
    const ma = duck(0xfaf3e4, 0xd8b98a, 0xf59a2c), kid = duck(0xffd83e, 0xf6b92a, 0xf28a24, true), shy = duck(0xffd83e, 0xf6b92a, 0xf28a24, true);
    for (const s of [-1, 1]) ma.add(new THREE.ConeGeometry(.032, .06, 8), 0x3a78d8, at(s * .034, .378, .15, 0, 0, s * Math.PI / 2)); ma.add(ball(7, 5), 0x2456a8, at(0, .378, .15, 0, 0, 0, .017)); // a ribbon
    for (let k = 0; k < 8; k++) shy.add(ring(.118, .036, 3, TAU / 8, 8), k % 2 ? 0xffffff : 0xf0483c, at(0, .065, .005, Math.PI / 2, 0, k * TAU / 8, 1, 1.12, 1));
    const mum = ma.mesh(), kids = new THREE.InstancedMesh(kid.geo(), matte(), 3), last = shy.mesh(), O = new THREE.Object3D(); kids.frustumCulled = false; O.rotation.order = 'YXZ'; mum.rotation.order = last.rotation.order = 'YXZ'; G.add(mum, kids, last); let dive = 6, who = 0;
    const swim = (o, w, t, i, s) => { const a = w, r = 1.66 + .09 * Math.sin(w * 3 + i) + (i ? .06 * Math.sin(t * 1.3 + i * 2) : 0); o.position.set(Math.sin(a) * r, .012 * Math.sin(t * 2.4 + i * 1.7) - .012, Math.cos(a) * r); o.rotation.set(.04 * Math.sin(t * 2.4 + i * 1.7 + 1), a + Math.PI / 2 + .12 * Math.sin(t * 1.1 + i), .05 * Math.sin(t * 2 + i)); o.scale.setScalar(s); };
    return { group: G, update(dt, t) {
      const w = t * .2; swim(mum, w, t, 0, 1.12); if ((dive -= dt) < -1.8) { dive = rr(5, 11); who = Math.random() * 3 | 0; }
      for (let k = 0; k < 3; k++) { swim(O, w - .27 - k * .155 - .02 * Math.sin(t * .9 + k * 2), t, k + 1, 1); if (dive < 0 && k === who) { const d = Math.sin(clamp(-dive / 1.8, 0, 1) * Math.PI); O.rotation.x += Math.min(1, d * 1.6) * 1.75; O.position.y += .05 * d; O.rotation.z += .12 * Math.sin(t * 22) * d; } O.updateMatrix(); kids.setMatrixAt(k, O.matrix); } kids.instanceMatrix.needsUpdate = true;
      swim(last, w - .82 - .1 * Math.sin(t * .31), t, 4, .96);
    } };
  },
  // Paper lanterns from palm to palm, and one string across in front of the dragon's hillock.
  lampions() {
    const G = new THREE.Group(), T = (x, z, h) => V(x, h + .5, z), N1 = [T(-9.5, -7.5, 3.9), T(9.5, -7.5, 4.6)], W = [T(-16.8, -10.5, 4.6), T(-16.8, 0, 3.9), T(-16.8, 9, 3.4)], E = [T(16.8, -10.5, 3.4), T(16.8, 0, 4.6), T(16.8, 9, 3.9)], S1 = [T(-9.5, 6.5, 3.4), T(9.5, 6.5, 3.9)];
    const lines = [[N1[0], N1[1], .75], [N1[0], W[0], .5], [N1[0], W[1], .7], [W[1], S1[0], .6], [S1[0], W[2], .5], [N1[1], E[0], .5], [N1[1], E[1], .7], [E[1], S1[1], .6], [S1[1], E[2], .5]], rope = new Pack(), spots = [];
    for (const [a, b, sag] of lines) { const d = a.distanceTo(b), p = u => { const q = a.clone().lerp(b, u); q.y -= sag * 4 * u * (1 - u); return q; }, n = Math.round(d / 1.55), yaw = Math.atan2(b.x - a.x, b.z - a.z); rope.add(tube(Array.from({ length: 9 }, (_, k) => p(k / 8).toArray()), .012, 16, 3), 0x5a4030); for (let k = 0; k < n; k++) spots.push([p((k + .5) / n + (k % 2 ? .008 : -.008)), yaw]); }
    const lamp = new Pack(), prof = []; for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI; prof.push([.055 + .13 * Math.pow(Math.sin(a), .8), -.36 + .3 * k / 6]); } const g = lathe(prof, 9), Q = g.attributes.position, c = []; for (let k = 0; k < Q.count; k++) { const y = (Q.getY(k) + .21) / .15, l = (1.14 - .5 * y * y) * (Math.round((y + 1) * 3) % 2 ? 1.08 : .88); c.push(l, l, l); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
    lamp.add(g).add(new THREE.ConeGeometry(.066, .06, 7, 1, true), 0x4a3426, at(0, -.03, 0)).add(new THREE.CylinderGeometry(.062, .058, .026, 7, 1, true), 0x4a3426, at(0, -.366, 0)).add(new THREE.ConeGeometry(.026, .13, 5, 1, true), 0xd8c0a0, at(0, -.43, 0));
    const n = spots.length, m = new THREE.InstancedMesh(lamp.geo(), bare({ side: THREE.DoubleSide }), n), O = new THREE.Object3D(), cols = [0xff5a48, 0xffb52e, 0xff7fb4, 0x36c8bc, 0xffe04a, 0xa884ff].map(h => new THREE.Color(h)), col = new THREE.Color(); m.frustumCulled = false; spots.forEach((_, i) => m.setColorAt(i, col.copy(cols[i * 5 % 6]).multiplyScalar(1.25)));
    const str = rope.mesh(); str.castShadow = false; const fx = motes(G, n, 1, true); spots.forEach((s, i) => { const q = cols[i * 5 % 6]; fx.halo(i, s[0].x, s[0].y - .27, s[0].z, 1.25, [q.r, q.g, q.b], .3); }); fx.touch(); O.rotation.order = 'YXZ'; G.add(str, m);
    return { group: G, update(dt, t) { for (let i = 0; i < n; i++) { const [p, yaw] = spots[i]; O.position.copy(p); O.rotation.set(.05 * Math.sin(t * .9 + i * 1.9), yaw, .13 * Math.sin(t * 1.15 + p.x * .5 + p.z * .3)); { const w = i % 3 === 1; O.scale.set(w ? 1.05 : 1.3, w ? 1.5 : 1.22, w ? 1.05 : 1.3); }; O.updateMatrix(); m.setMatrixAt(i, O.matrix); } m.instanceMatrix.needsUpdate = true; } };
  },
  // The tower cat on its cushion. Dozes, but knows exactly who is coming.
  cat(room, cam) {
    const s0 = room.catSpot || [4.6, 0, HZ - 1.15, -2.75], G = new THREE.Group(), S = 1.3; G.position.set(s0[0], s0[1], s0[2]); G.rotation.y = s0[3] || 0; G.scale.setScalar(S);
    const NIGHT = new THREE.Color(0x2c3478), DUSK = new THREE.Color(0x5a4fa8), MILK = new THREE.Color(0xd9d2f4), GOLD = 0xffd257, b = new Pack(), sg = starG(.42);
    const cu = lathe([[0, 0], [.3, .005], [.375, .05], [.395, .105], [.37, .155], [.3, .19], [.15, .185], [0, .17]], 26); b.add(cu, 0x8c2f5e).add(ring(.394, .013, 28), GOLD, at(0, .105, 0, Math.PI / 2)); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU; b.add(new THREE.ConeGeometry(.018, .07, 6), GOLD, at(Math.sin(a) * .405, .07, Math.cos(a) * .405)).add(ball(6, 4), GOLD, at(Math.sin(a) * .405, .108, Math.cos(a) * .405, 0, 0, 0, .016)); }
    const fur = (p, n, c) => { c.copy(NIGHT).lerp(DUSK, ease(.5 - n.y * .7) * .7).multiplyScalar(.82 + .18 * n.y); };
    const bc = [0, .3, -.02], bf = melt([[0, .3, -.06, .165, .145, .235], [0, .33, .12, .115, .13, .12], [-.115, .255, -.14, .085, .1, .125], [.115, .255, -.14, .085, .1, .125], [-.06, .215, .19, .048, .042, .1], [.06, .215, .19, .048, .042, .1]], .09);
    b.add(blob(bf, bc, 30, 20, (p, n, c) => { fur(p, n, c); c.lerp(MILK, .85 * ease((p.z - .19) / .05) * ease((.3 - p.y) / .05) + .7 * ease(1 - Math.hypot(p.x / .07, (p.y - .31) / .1)) * (n.z > .3)); }));
    const scatter = (to, f, c, n, big, ok) => { for (let k = 0, m = 0; k < n * 6 && m < n; k++) { const y = 1 - 2 * ((k * .75488) % 1), a = k * .56984 * TAU, r = Math.sqrt(1 - y * y), d = V(Math.cos(a) * r, y, Math.sin(a) * r); if (!ok(d)) continue; m++; const s = m % 4 === 0 ? big : m % 4 === 1 ? big * .62 : big * .34; to.add(sg, m % 5 === 2 ? 0xfff6d8 : GOLD, facing(touchdown(f, c, d), s, k)); } };
    scatter(b, bf, bc, 46, .034, d => d.y > -.25 && !(d.z > .55 && d.y < .5));
    // head: its own mesh, turning round the neck. The lids are pushed up and down by hand.
    const h = new Pack(), hc = [0, .03, .02], hf = melt([[0, .035, .01, .125, .108, .108], [-.05, 0, .085, .046, .036, .04], [.05, 0, .085, .046, .036, .04], [-.075, .005, .04, .055, .05, .055], [.075, .005, .04, .055, .05, .055], [0, -.026, .085, .036, .026, .034]], .05), on = (x, y, lift = 0) => { const q = touchdown(hf, hc, V(x, y - hc[1], .115 - .02).normalize()); q.p.addScaledVector(q.n, lift); return q; };
    h.add(blob(hf, hc, 28, 20, (p, n, c) => { fur(p, n, c); c.lerp(MILK, .9 * ease(1.25 - Math.hypot(p.x / .07, (p.y + .008) / .042)) * (p.z > .06)); }));
    for (const s of [-1, 1]) { h.add(new THREE.ConeGeometry(.058, .115, 14, 4), 0x2c3478, at(s * .077, .148, -.002, -.08, 0, s * -.3, 1, 1, .55)).add(new THREE.ConeGeometry(.036, .08, 10), 0xc88ac8, at(s * .075, .14, .015, -.08, 0, s * -.3, 1, 1, .45)); for (let k = 0; k < 3; k++) { const q = on(s * .06, .004 - k * .012); h.add(cyl(.0008, .0018, .13, 3), 0xe8e4ff, new THREE.Matrix4().compose(q.p.clone().add(V(s * .055, (1 - k) * .012, .01)), new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), V(s, (1 - k) * .22, .12).normalize()), V(1, 1, 1))); } }
    { const q = on(0, .012, .002); h.add(ball(8, 6), 0xf08aa0, at(q.p.x, q.p.y, q.p.z, 0, 0, 0, .0145, .01, .009)); for (const s of [-1, 1]) h.add(ring(.0125, .0026, 7, Math.PI, 4), 0x1c1838, at(s * .0125, q.p.y - .016, q.p.z - .001, .1, 0, Math.PI)); }
    scatter(h, hf, hc, 13, .022, d => d.y > .35 || d.z < -.2 && d.y > -.5); h.add(sg, GOLD, facing(on(0, .115), .03));
    const eyes = [-1, 1].map(s => on(s * .053, .05)); for (const q of eyes) { const F = facing(q, 1, 0, -.004); h.add(ball(12, 9), 0xffc93c, F.clone().multiply(at(0, 0, 0, 0, 0, 0, .031, .031, .0105))).add(ball(9, 7), 0x14102a, F.clone().multiply(at(0, 0, .0045, 0, 0, 0, .0125, .024, .0075))).add(ball(5, 4), 0xffffff, F.clone().multiply(at(.008, .011, .0105, 0, 0, 0, .006, .006, .0025))); }
    const from = h.size; for (const q of eyes) { const F = facing(q, 1, 0, -.002); h.add(ball(12, 9), 0x363e8a, F.clone().multiply(at(0, 0, 0, 0, 0, 0, .0345, .0345, .0145))).add(ring(.022, .004, 9, Math.PI * .8, 4), 0xd6d0ff, F.clone().multiply(at(0, .008, .0145, .12, 0, Math.PI * 1.1))); }
    const head = h.mesh(), HP = head.geometry.attributes.position, half = (h.size - from) / 2, rest = HP.array.slice(from * 3), top = eyes.map(q => q.p.y + .032); head.position.set(0, .475, .2); head.rotation.order = 'YXZ';
    const lids = o => { for (let k = 0; k < rest.length; k += 3) { const T = top[k / 3 < half ? 0 : 1]; HP.array[from * 3 + k + 1] = T + (rest[k + 1] - T) * (1 - .93 * o); HP.array[from * 3 + k + 2] = rest[k + 2] - .012 * o; } HP.clearUpdateRanges(); HP.addUpdateRange(from * 3, rest.length); HP.needsUpdate = true; };
    // the tail: a tube laid afresh every frame along the cushion's edge
    const L = 14, R = 7, tg = new THREE.BufferGeometry(), tp = new Float32Array((L + 1) * R * 3), tn = new Float32Array(tp.length), tc = [], ti = [], cx = new Float32Array((L + 1) * 3); for (let k = 0; k <= L; k++) for (let r = 0; r < R; r++) { const c = NIGHT.clone().lerp(DUSK, k / L * .6); if (k > L - 3) c.set(0xffe08a); tc.push(c.r, c.g, c.b); if (k < L) { const a = k * R + r, d = k * R + (r + 1) % R; ti.push(a, d, a + R, d, d + R, a + R); } }
    tg.setAttribute('position', new THREE.BufferAttribute(tp, 3)); tg.setAttribute('normal', new THREE.BufferAttribute(tn, 3)); tg.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); tg.setIndex(ti); const tail = new THREE.Mesh(tg, matte()); tail.frustumCulled = false; tail.castShadow = true;
    const wag = (t, w) => { for (let k = 0; k <= L; k++) { const u = k / L, a = Math.PI + .25 - u * 2.35 - .22 * w * Math.sin(t * 1.7 - u * 2.5) * u * u, r = mix(.24, .385, ease(u * 2.2)), lift = .05 * u * u * (1 + Math.sin(t * 1.7 - u * 3)) * w + (u > .75 ? (u - .75) * .36 : 0); cx[k * 3] = Math.sin(a) * r; cx[k * 3 + 1] = mix(.25, .212, ease(u * 3)) + lift; cx[k * 3 + 2] = Math.cos(a) * r; }
      for (let k = 0; k <= L; k++) { const i = Math.max(0, k - 1) * 3, j = Math.min(L, k + 1) * 3, o = k * 3; _a.set(cx[j] - cx[i], cx[j + 1] - cx[i + 1], cx[j + 2] - cx[i + 2]).normalize(); _b.set(_a.z, 0, -_a.x).normalize(); _c.crossVectors(_a, _b); const w = k === L ? .008 : .036 + .012 * Math.sin(k / L * 2.6); for (let r = 0; r < R; r++) { const q = r / R * TAU, c = Math.cos(q), s = Math.sin(q), v = (k * R + r) * 3; for (let e = 0; e < 3; e++) { const n = c * _b.getComponent(e) + s * _c.getComponent(e); tn[v + e] = n; tp[v + e] = cx[o + e] + n * w; } } } tg.attributes.position.needsUpdate = tg.attributes.normal.needsUpdate = true; };
    G.add(b.mesh(), head, tail); let look = 0, turn = 0, nod = 0, open = -1, blink = 3;
    return { group: G, collider: { minX: s0[0] - .5, maxX: s0[0] + .5, minZ: s0[2] - .5, maxZ: s0[2] + .5 }, update(dt, t) {
      const awake = near(cam, G.position, 5.5); look += ((awake ? 1 : 0) - look) * Math.min(1, dt * 2.5); if ((blink -= dt) < -.22) blink = rr(2, 5.5);
      let a = Math.atan2(cam.position.x - G.position.x, cam.position.z - G.position.z) - G.rotation.y; a = clamp(Math.atan2(Math.sin(a), Math.cos(a)), -1.25, 1.25); turn += ((awake ? a : .35 * Math.sin(t * .11)) - turn) * Math.min(1, dt * 3);
      const d = Math.hypot(cam.position.x - G.position.x, cam.position.z - G.position.z); nod += ((awake ? -clamp(Math.atan2(cam.position.y - G.position.y - .75, d), -.2, .75) * .8 : .2 + .03 * Math.sin(t * 1.1)) - nod) * Math.min(1, dt * 3); head.rotation.set(nod, turn, .1 * Math.sin(t * .37) * look); head.position.y = .475 + .004 * Math.sin(t * 1.4);
      const o = look * (blink < 0 ? Math.abs(-blink / .11 - 1) : 1) * (.86 + .1 * Math.sin(t * .5)); if (Math.abs(o - open) > .004) lids(open = o); wag(t, .45 + .55 * look);
    } };
  },
  // Now and then a wish comes past.
  comets(room, cam) {
    const G = new THREE.Group(), b = new Pack(), R = room.skyR || 42; const g = new THREE.BufferGeometry(), p = [], c = [], ids = [], head = [1, .97, .85], mid = [.42, .62, 1];
    for (let k = 0; k <= 10; k++) { const u = k / 10, w = .42 * Math.pow(1 - u, .8) * Math.min(1, .35 + u * 9), l = Math.pow(1 - u, 1.8); for (let q = -1; q <= 1; q++) { p.push(-u * 11, q * w, 0); for (let e = 0; e < 3; e++) c.push(q ? 0 : mix(mid[e], head[e], l) * l * 1.6); } if (k) { const o = (k - 1) * 3; ids.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } }
    const o = p.length / 3; p.push(0, 0, .02); c.push(3, 2.9, 2.6); for (let k = 0; k < 16; k++) { const a = k / 16 * TAU, r = k % 4 === 0 ? 1.15 : k % 2 ? .3 : .4; p.push(Math.cos(a) * r, Math.sin(a) * r, .02); c.push(0, 0, 0); ids.push(o, o + 1 + k, o + 1 + (k + 1) % 16); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ids); const m = new THREE.InstancedMesh(g, glowing({ fog: false }), 3); m.frustumCulled = false; m.renderOrder = 5; m.setColorAt(0, new THREE.Color()); m.count = 3; G.add(m);
    const fly = [0, 1, 2].map(() => ({ t: 9, T: 1, a: V(), b: V() })), O = new THREE.Object3D(), M = new THREE.Matrix4(), dir = V(), side = V(), to = V(), col = new THREE.Color(), dirOf = (v, az, el) => v.set(-Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).multiplyScalar(R); let wait = 1.5;
    const launch = (f, late) => { const yaw = cam.rotation ? cam.rotation.y : 0, s = Math.random() < .5 ? 1 : -1, az = yaw + rr(-.15, .75) * s, el = rr(.42, .6); dirOf(f.a, az, el); dirOf(f.b, az - s * rr(.55, .85), el - rr(.14, .26)); f.t = -late; f.T = rr(1.1, 1.7); };
    return { group: G, get busy() { return fly.some(f => f.t < f.T); }, launch() { launch(fly[0], 0); }, update(dt) {
      if ((wait -= dt) < 0) { wait = rr(6, 14); const n = Math.random() < .22 ? 3 : Math.random() < .3 ? 2 : 1; for (let k = 0; k < n; k++) launch(fly[k], k * rr(.25, .6)); }
      fly.forEach((f, i) => { f.t += dt; const k = f.t / f.T; if (k < 0 || k > 1) M.makeScale(1e-5, 1e-5, 1e-5); else { O.position.lerpVectors(f.a, f.b, k).setLength(R); dir.subVectors(f.b, f.a).normalize(); to.copy(cam.position).sub(O.position).normalize(); side.crossVectors(to, dir).normalize(); dir.crossVectors(side, to); const l = Math.min(1, k * 4), s = R / 42; M.makeBasis(dir.multiplyScalar(s * Math.max(.05, l)), side.multiplyScalar(s), to.multiplyScalar(s)).setPosition(O.position); m.setColorAt(i, col.setScalar(Math.min(1, k * 8, (1 - k) * 3))); m.instanceColor.needsUpdate = true; } m.setMatrixAt(i, M); }); m.instanceMatrix.needsUpdate = true;
    } };
  },
  // Three folds of a slow green curtain high over the far wall.
  aurora(room) {
    const R = room.skyR || 44, N = 72, p = [], uv = [], ids = []; for (let r = 0; r < 3; r++) for (let k = 0; k <= N; k++) for (let j = 0; j < 2; j++) { p.push(r, k / N, j); uv.push(k / N, j); const o = r * (N + 1) * 2 + k * 2; if (j && k < N) ids.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ids); const u = { t: { value: 0 }, on: { value: 0 } };
    const m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: `uniform float t; varying vec3 q; varying float f;
void main() { float r = position.x, a = (position.y - .5) * (2.3 - r * .25) + r * .22 - .1, s = t * .05 + r * 2.1;
 float w = sin(a * 5. + s * 2.) * .06 + sin(a * 11. - s * 3.) * .025; a += w; f = r;
 float R = ${R.toFixed(1)} - r * 1.5, lo = .3 + r * .075 + .035 * sin(a * 3. + s) + .015 * sin(a * 8. - s * 2.), hi = lo + .3 + .06 * sin(a * 4. + s * 1.7), e = mix(lo, hi, position.z);
 q = vec3(a, position.z, position.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(sin(a) * cos(e) * R, sin(e) * R, -cos(a) * cos(e) * R, 1.); }`,
      fragmentShader: `uniform float t, on; varying vec3 q; varying float f;
void main() { float x = q.x * 22. + f * 9., s = t * .35;
 float ray = .5 + .25 * sin(x * 1.7 + s + sin(x * .6 - s * .7) * 2.) + .25 * sin(x * 3.9 - s * 1.3), big = .55 + .45 * sin(q.x * 3.2 + t * .11 + f * 2.);
 float y = q.y, v = smoothstep(0., .1, y) * pow(1. - y, 1.6) * (.45 + .55 * ray), side = smoothstep(0., .3, q.z) * smoothstep(0., .3, 1. - q.z);
 vec3 c = mix(vec3(.07, .95, .3), vec3(.42, .16, .85), smoothstep(.12, .75, y + .18 * ray - f * .05)); c = mix(c, vec3(.45, 1., .5), .35 * (1. - smoothstep(0., .22, y)));
 gl_FragColor = vec4(c * v * big * side * on * (.46 - f * .07), 1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}` });
    const o = new THREE.Mesh(g, m), G = new THREE.Group(); o.frustumCulled = false; o.renderOrder = 4; G.add(o); return { group: G, show() { u.on.value = 0; }, update(dt, t) { u.t.value = t % 6283; u.on.value = Math.min(1, u.on.value + dt * .5); } };
  }
};
const _red = new THREE.Color(0xe8705c);

// Things that belong to the room itself and only change their looks: the highest one that is on counts.
const LOOKS = [[/^banner(\d)$/, (room, n) => room.setBanners && room.setBanners(n)], [/^water(\d)$/, (room, n) => room.waterLook && room.waterLook(n)]];
function decor(scene, room) {
  const made = {}, on = {}, cam = eyeOf(scene);
  return {
    made, set(id, want) {
      want = !!want; for (const [re, look] of LOOKS) { const m = re.exec(id); if (!m) continue; on[id] = want; let n = 0; for (const k in on) if (on[k] && re.test(k)) n = Math.max(n, +re.exec(k)[1]); if (want) n = +m[1]; look(room, n); return; }
      if (room.made && room.made.decor && /^h\d/.test(id)) { if (on[id] !== want) { on[id] = want; room.made.decor.set(id, want); if (window.Lite && Lite.on) Lite.apply(); } return; }
      if (!MAKE[id] || !want && !made[id]) return; let d = made[id];
      if (!d) { d = made[id] = MAKE[id](room, cam); d.on = false; scene.add(d.group); d.update(0, 0); if (window.Lite && Lite.on) Lite.apply(); }
      if (want === d.on) return; d.on = d.group.visible = want; if (want && d.show) d.show();
      if (d.collider && room.colliders) { const i = room.colliders.indexOf(d.collider); if (want && i < 0) room.colliders.push(d.collider); else if (!want && i >= 0) room.colliders.splice(i, 1); }
      if (room.refreshShadows) room.refreshShadows();
    },
    update(dt, t) { for (const k in made) if (made[k].on) made[k].update(dt, t); }
  };
}
Object.assign(window.Extras, { chores: (scene, room) => PART.n === 1 ? null : HALL.floors ? room.made.chores || null : P3 ? stars(scene, room) : flowers(scene, room), decor });
})();
