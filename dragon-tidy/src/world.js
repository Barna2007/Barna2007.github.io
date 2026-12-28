// Sárkányrend – halls 4 to 8: free-form places on several levels. Their scenery is modelled piece by piece in src/hall<N>.js
// and baked here into a few big meshes; shelves, chests, stall, tree and dragon come from room.js and are set down where the hall wants them.
(() => {
'use strict';
window.BalloonPad = balloonPad; // halls 1 to 3 have the same stage (src/room.js)
if (!HALL.floors) return;
const H = HALL, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// ---------- the floors ----------
// A hall is a list of floors, each { y(x, z) } giving its height there, or null where it is not. One stands on the highest floor within a step's height.
const UP = .6, floors = H.floors;
H.ground = (x, z, from) => { let g = null; for (const f of floors) { const h = f.y(x, z); if (h !== null && h <= from + UP && (g === null || h > g)) g = h; } return g; };
H.above = (x, z, from) => { let g = null; for (const f of floors) { const h = f.y(x, z); if (h !== null && h > from + UP && (g === null || h < g)) g = h; } return g; }; // the ceiling, seen from below

// ---------- the modelling kit ----------
function kit(low) {
  const root = new THREE.Group(), live = new THREE.Group(), lamps = [], wicks = new Float32Array(32), wickHue = Array.from({ length: 32 }, () => Glow.AMBER), mats = {}; let seed = 4711 + PART.n * 97;
  const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
  // How many sides a round thing needs to look round: n is what the hall asked for, r its radius in metres. Phones get about half, but nothing thick may look like a nut.
  const q = (n, r = .1) => { const least = r < .03 ? 4 : r < .07 ? 5 : r < .14 ? 7 : r < .3 ? 9 : r < .8 ? 12 : 14; return Math.round(low ? Math.max(least, Math.min(n * .6, least * 1.3)) : Math.max(least * 2, n * 1.35)); };
  const mat = (color, o = {}) => { let k = color + ''; for (const n in o) k += n + (o[n] && o[n].isTexture ? o[n].uuid : JSON.stringify(o[n])); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color, roughness: .8, ...o })); };
  const glow = (color, k = 1.6) => mat(color, { emissive: color, emissiveIntensity: k });
  const put = (geo, m, x = 0, y = 0, z = 0, ry = 0, parent = root) => { const o = new THREE.Mesh(geo, m && m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
  const K = {
    THREE, V, low, rnd, mat, glow, put, root, live, lamps, q,
    box: (w, h, d, m, x, y, z, ry, p) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry, p), // y = its centre
    cyl: (r1, r2, h, m, x, y, z, n = 20, p) => put(new THREE.CylinderGeometry(r1, r2, h, n < 8 ? n : q(n, Math.max(r1, r2))), m, x, y, z, 0, p),
    ball: (r, m, x, y, z, p, n = 14) => put(new THREE.SphereGeometry(r, q(n, r), Math.max(4, Math.round(q(n, r) * .62))), m, x, y, z, 0, p),
    tube: (pts, r, m, p, seg = 5, sides = 7) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), Math.max(2, Math.round(pts.length * seg * (low ? .8 : 1.5))), r, q(sides, r)), m, 0, 0, 0, 0, p),
    lathe: (pts, m, x, y, z, n = 18, p) => put(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), q(n, Math.max(...pts.map(a => a[0])))), m, x, y, z, 0, p),
    // a flat floor or plate of any outline: pts = [[x, z], …], its top at y, thickness t
    slab: (pts, m, y = 0, t = .4, p) => { const s = new THREE.Shape(pts.map(a => new THREE.Vector2(a[0], -a[1]))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return put(g, m, 0, y - t, 0, 0, p); },
    canvas: (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rx, ry); x.anisotropy = 4; return x; },
    group: (x = 0, y = 0, z = 0, ry = 0, p = root) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; },
    // Warm light painted into the scenery around a lantern: no real light, no cost. It falls off softly and unevenly, breaks on every plank, step and post
    // and is kept out of the shadow of things (see Glow below). color is only its hue: yellowish ones all become the same amber.
    lamp: (x, y, z, color = 0xffb35c, reach = 5, power = 1) => { lamps.push([x, y, z, new THREE.Color(color), reach, power]); },
    // The same for lanterns that are lit during play: number i (0 to 31) burns as brightly as wicks[i] (0 to 1) says; set that in update().
    wicks, wickHue, wick: (i, x, y, z, color = 0xffb35c, reach = 4.5, power = 1) => { lamps.push([x, y, z, new THREE.Color(color), reach, power, i]); },
    // a hall may choose its blocks itself: zone(mesh, its centre, 'solid' | 'metal' | 'glow') → the name of a block, or nothing for the usual 12 metres; a name with '-' in front casts no shadow
    zone: null,
    // many small glows in one draw call: [[x, y, z, size, color], …]: a soft uneven haze, no disc
    halos: (list, parent = live) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(a => a.slice(0, 3)), 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(list.map(a => a[3]), 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(a => new THREE.Color(a[4]).toArray()), 3));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { k: { value: 1 }, h: { value: innerHeight } }, vertexShader: 'attribute float size; varying vec3 c; varying float s, fade; uniform float h; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; s = fract(position.x * 3.1 + position.z * 1.7) * 6.28; gl_PointSize = min(size * h * .85 / -p.z, 380.); fade = smoothstep(.6, 2.2, -p.z); }', fragmentShader: 'varying vec3 c; varying float s, fade; uniform float k; void main(){ vec2 q = (gl_PointCoord - .5) * 2.; float w = atan(q.y, q.x), d = length(q) * (1. + .10 * sin(w * 3. + s) + .06 * sin(w * 5. - s * 2.)); float a = max(0., exp(-d * d * 4.6) - .012); gl_FragColor = vec4(c * vec3(1., .86, .72) * (a * .42 + a * a * a * .38) * k * fade, 1.); }' });
      const o = new THREE.Points(g, m); o.frustumCulled = false; parent.add(o); return o; }
  };
  return K;
}

// ---------- the light of lanterns ----------
// How much of each lamp reaches a point of the scenery: a soft fall-off without an edge, a little uneven, less where something stands in between.
// What stands in between is looked up in a coarse grid of 25 cm cells, filled with everything that is modelled near a lamp.
const Glow = { AMBER: new THREE.Color().setRGB(1, .5, .17), CELL: .25 };
const wobble = (() => { const h = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); }, e = t => t * t * (3 - 2 * t); return (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), u = e(x - X), v = e(y - Y), w = e(z - Z); let r = 0; for (let k = 0; k < 8; k++) { const a = k & 1, b = k >> 1 & 1, c = k >> 2; r += h(X + a, Y + b, Z + c) * (a ? u : 1 - u) * (b ? v : 1 - v) * (c ? w : 1 - w); } return r; }; })();
function shade(K, jobs, boxes) {
  const L = K.lamps, S = 1 / Glow.CELL, lo = [0, 1, 2].map(e => Math.floor(Math.min(0, ...L.map(l => l[e] - l[4])) * S) - 1), [NX, NY, NZ] = [0, 1, 2].map(e => Math.ceil(Math.max(0, ...L.map(l => l[e] + l[4])) * S) + 1 - lo[e]), [X0, Y0, Z0] = lo;
  const full = new Uint8Array(L.length ? NX * NY * NZ : 1), key = (x, y, z) => { const a = Math.floor(x * S) - X0, b = Math.floor(y * S) - Y0, c = Math.floor(z * S) - Z0; return a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ ? -1 : (a * NY + b) * NZ + c; }; // one byte per cell; -1: out of reach of every lamp
  for (const l of L) { const c = l[3], q = c.getHSL({}); if (l[3].isDone) continue; if (q.h > .03 && q.h < .19) l[3] = Glow.AMBER.clone(); else { const m = Math.max(c.r, c.g, c.b) || 1; l[3] = c.clone().multiplyScalar(1 / m); } if (l.length > 6) K.wickHue[l[6]] = l[3]; }
  const near = (x, y, z, m) => L.some(l => { const a = l[0] - x, b = l[1] - y, c = l[2] - z, r = l[4] + m; return a * a + b * b + c * c < r * r; });
  const A = V(), B = V(), C = V(), P = V(), bx = new THREE.Box3();
  for (const [o, mw] of jobs) {
    const g = o.geometry, m = o.material; if (m.transparent || m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() > 0) continue; if (!g.boundingBox) g.computeBoundingBox(); bx.copy(g.boundingBox).applyMatrix4(mw); if (!L.some(l => bx.distanceToPoint(P.set(l[0], l[1], l[2])) < l[4])) continue;
    const p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, at = i => ix ? ix.getX(i) : i;
    for (let i = 0; i < n; i += 3) {
      A.fromBufferAttribute(p, at(i)).applyMatrix4(mw); B.fromBufferAttribute(p, at(i + 1)).applyMatrix4(mw); C.fromBufferAttribute(p, at(i + 2)).applyMatrix4(mw);
      const e = Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)), k = Math.max(1, Math.min(90, Math.ceil(e / .2))); if (!near((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3, (A.z + B.z + C.z) / 3, e)) continue;
      for (let a = 0; a <= k; a++) for (let b = 0; b <= k - a; b++) { const u = a / k, v = b / k, w = 1 - u - v, x = A.x * u + B.x * v + C.x * w, y = A.y * u + B.y * v + C.y * w, z = A.z * u + B.z * v + C.z * w, c = key(x, y, z); if (c >= 0 && !full[c] && near(x, y, z, 0)) full[c] = 1; }
    }
  }
  for (const b of boxes) for (let x = b.min.x; x <= b.max.x; x += .22) for (let y = b.min.y; y <= b.max.y; y += .22) for (let z = b.min.z; z <= b.max.z; z += .22) { const c = key(x, y, z); if (c >= 0 && !full[c] && near(x, y, z, 0)) full[c] = 1; }
  // the light of lamp l at a point with normal n
  return (l, x, y, z, nx, ny, nz) => {
    const dx = l[0] - x, dy = l[1] - y, dz = l[2] - z, d = Math.sqrt(dx * dx + dy * dy + dz * dz), t = d / l[4]; if (t >= 1) return 0;
    let f = l[5] * (1 - t * t) ** 2 / (1 + 5 * t * t) * Math.max(0, .22 + .78 * (nx * dx + ny * dy + nz * dz) / (d || 1)); if (f < .004) return 0;
    let hit = 0; const from = .42, to = d - .6, step = .24; for (let s = from; s < to; s += step) { const q = s / d; if (full[key(x + nx * .16 + dx * q, y + ny * .16 + dy * q, z + nz * .16 + dz * q)]) if (++hit > 3) break; }
    if (hit) f *= [1, .62, .4, .28, .22][hit]; return f * (.72 + .56 * wobble(x * 1.15, y * 1.15, z * 1.15));
  };
}
// Long faces near a lamp are cut finer, so that the light can fade along them. An edge is halved by a rule that looks at the edge alone: neighbours always agree and no seam opens.
function finer(K, g, mw) {
  const least = K.low ? 1.3 : .5; if (!g.boundingSphere) g.computeBoundingSphere(); if (g.boundingSphere.radius * 2 * mw.getMaxScaleOnAxis() < least) return g; // nothing long in it
  const o = g.boundingSphere.center.clone().applyMatrix4(mw), R = g.boundingSphere.radius * mw.getMaxScaleOnAxis(), L = K.lamps.filter(l => Math.hypot(l[0] - o.x, l[1] - o.y, l[2] - o.z) < l[4] + 2 * R); // those that can matter
  const p = g.attributes.position, ix = g.index, W = []; for (let i = 0; i < p.count; i++) W.push(V().fromBufferAttribute(p, i).applyMatrix4(mw));
  const names = Object.keys(g.attributes), out = {}, idx = [], mid = new Map(); for (const n of names) out[n] = Array.from(g.attributes[n].array.slice(0, p.count * g.attributes[n].itemSize));
  const long = (a, b) => { const A = W[a], B = W[b], e = A.distanceTo(B); if (e < least) return 0; const x = (A.x + B.x) / 2, y = (A.y + B.y) / 2, z = (A.z + B.z) / 2; for (const l of L) { const d = Math.max(0, Math.hypot(l[0] - x, l[1] - y, l[2] - z) - e / 2); if (d < l[4] * .9 && e > Math.max(least, (K.low ? .8 : .42) * d)) return e; } return 0; };
  const half = (a, b) => { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(k); if (m !== undefined) return m; m = W.length; W.push(V().addVectors(W[a], W[b]).multiplyScalar(.5)); for (const n of names) { const s = g.attributes[n].itemSize; for (let e = 0; e < s; e++) out[n].push(n === 'grain' && !e ? out[n][a * s] : (out[n][a * s + e] + out[n][b * s + e]) / 2); } mid.set(k, m); return m; };
  const cut = (a, b, c, deep) => { const x = long(a, b), y = long(b, c), z = long(c, a), m = Math.max(x, y, z); if (!m || deep > 14) { idx.push(a, b, c); return; } if (m === x) { const h = half(a, b); cut(a, h, c, deep + 1); cut(h, b, c, deep + 1); } else if (m === y) { const h = half(b, c); cut(b, h, a, deep + 1); cut(h, c, a, deep + 1); } else { const h = half(c, a); cut(c, h, b, deep + 1); cut(h, a, b, deep + 1); } };
  const n = ix ? ix.count : p.count, at = i => ix ? ix.getX(i) : i; for (let i = 0; i < n; i += 3) cut(at(i), at(i + 1), at(i + 2), 0);
  if (idx.length === n) return g; const r = new THREE.BufferGeometry(); for (const e of names) r.setAttribute(e, new THREE.Float32BufferAttribute(out[e], g.attributes[e].itemSize)); r.setIndex(idx); return r;
}
// Lanterns lit during play: every point remembers the one that reaches it best and how well; the shader multiplies that with how brightly it burns.
function wickCode(K) { const u = { value: K.wicks }, h = { value: K.wickHue }; return sh => { sh.uniforms.uWick = u; sh.uniforms.uWickHue = h; sh.vertexShader = 'attribute vec2 wick; uniform float uWick[32]; uniform vec3 uWickHue[32];\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\nfloat lk = uWick[int(wick.x + .5)] * wick.y; ' + (K.warm ? 'lk = 1.5 * (1. - exp(-1.6 * lk)); ' : '') + 'vColor.rgb *= 1. + lk * uWickHue[int(wick.x + .5)];' + (K.warm ? ' vColor.rgb *= mix(vec3(1.), vec3(1.06, .8, .3), min(1., lk * ' + K.warm.toFixed(2) + '));' : '')); }; } // K.warm: in a bright hall sand has no room left to get brighter, there the light is stronger and takes some blue away

// Everything under k.root is melted together: by kind of surface, and by 12-metre blocks so that what is out of sight costs nothing.
function bake(K, into, boxes = [], stands = []) {
  const kinds = new Map(), c = new THREE.Color(), c2 = new THREE.Color(), v = V(), n = V(), nm = new THREE.Matrix3(), b = new THREE.Box3(), ctr = V(), BLOCK = 12;
  K.root.updateMatrixWorld(true);
  const im = new THREE.Matrix4(), M = new THREE.Matrix4(), jobs = [];
  K.root.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); let tint = null; if (o.instanceColor) { tint = new THREE.Color(); o.getColorAt(i, tint); } jobs.push([o, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, im), tint]); } else jobs.push([o, o.matrixWorld, null]); });
  const light = shade(K, jobs, boxes), hasWicks = K.lamps.some(l => l.length > 6), code = hasWicks && wickCode(K);
  // How open every place lies (ao.js): everything solid goes into a grid, long edges are cut where the shade changes along them.
  const shiny = m => m.emissiveIntensity > 0 && m.emissive && m.emissive.getHex() > 0, dull = m => m.isMeshStandardMaterial && !m.transparent && !(shiny(m) && !m.emissiveMap), reach = b => K.lamps.filter(l => b.distanceToPoint(V(l[0], l[1], l[2])) < l[4]);
  const work = jobs.map(([o, mw]) => { const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); return [!shiny(o.material) && reach(b.copy(g.boundingBox).applyMatrix4(mw)).length ? finer(K, g, mw) : g, mw]; });
  let air = null; const tint3 = [1, 1, 1], hue = window.AO ? AO.hue((H.lite || {}).low || [.46, .4, .42]) : null;
  if (window.AO) { const t0 = performance.now(); air = into.userData.air = AO.grid([-H.hx - 4, -7, -H.hz - 4], [H.hx + 4, 13, H.hz + 4], .25, K.low); jobs.forEach(([o, mw]) => { if (dull(o.material)) { b.copy(o.geometry.boundingBox).applyMatrix4(mw); if (!air.crumb(b, b.getCenter(ctr))) air.mesh(o.geometry, mw); } }); stands.forEach(a => air.box(...a)); air.done(); const t1 = performance.now();
    let all = 0; for (const [g] of work) all += (g.index ? g.index.count : g.attributes.position.count) / 3; const l = work.filter((w, i) => dull(jobs[i][0].material)); AO.info.before = all; AO.cut(air, l, Math.round(all * (K.low ? .11 : .12)), K.low ? 1.3 : .7, K.low ? 3 : 4); AO.info.grid = t1 - t0; AO.info.cut = performance.now() - t1; AO.info.cutPoints = AO.info.points; }
  let nth = 0; const swell = V(), hs = V(); let job = 0;
  for (const [o, mw, tint] of jobs) {
    const m = o.material; let g = work[job++][0]; if (!g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox).applyMatrix4(mw).getCenter(ctr); const near = reach(b), shut = air && dull(m), tiny = K.low && b.max.x - b.min.x + b.max.y - b.min.y + b.max.z - b.min.z < .7; // tiny: one place stands for the whole piece · near: only the lamps within reach
    if (m.flatShading && g.index) { g = g.toNonIndexed(); g.computeVertexNormals(); }
    const lit = m.isMeshStandardMaterial, shines = lit && m.emissiveIntensity > 0 && m.emissive.getHex() > 0 && !m.emissiveMap, own = m.map || m.transparent || !lit, kind = own ? m.uuid : shines ? 'glow' : (m.metalness > .3 ? 'metal' : 'solid') + (m.side === THREE.DoubleSide ? '2' : '');
    const span = b.max.x - b.min.x > 26 || b.max.z - b.min.z > 26, zone = K.zone && K.zone(o, ctr, kind), key = kind + (zone ? zone : span ? 'all' : Math.floor(ctr.x / BLOCK) + '|' + Math.floor(ctr.z / BLOCK));
    let k = kinds.get(key); if (!k) kinds.set(key, k = { kind, m, own, flat: !!zone && zone[0] === '-', P: [], N: [], C: [], U: [], I: [], W: null, A: null });
    // No two pieces end in the very same plane (they would flicker): each grows by its own hair's breadth, what was added later mostly a little more. Whole floors stay as they are.
    const hair = o.userData.exact || Math.max(b.max.x - b.min.x, b.max.z - b.min.z) > 14 ? 0 : .001 * (1 + nth++ % 7); b.getSize(hs).multiplyScalar(.5); swell.set(hs.x > .02 ? hair / hs.x : 0, hs.y > .02 ? hair / hs.y : 0, hs.z > .02 ? hair / hs.z : 0); const slab = hair && (hs.x < .02 || hs.y < .02 || hs.z < .02);
    const p = g.attributes.position, na = g.attributes.normal, u = g.attributes.uv, vc = g.attributes.color, from = k.P.length / 3; nm.getNormalMatrix(mw); const grain = window.Grain && !own && kind !== 'glow' ? Grain.piece(o, g, mw, tint, b) : null; if (grain && !k.G) k.G = []; // what it is made of
    c.copy(m.color); if (tint) c.multiply(tint); if (kind === 'glow') { c2.copy(m.emissive).multiplyScalar(Math.min(2.4, m.emissiveIntensity)); c.multiplyScalar(.35).add(c2); }
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mw); if (na) n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0);
      if (hair) { v.x += (v.x - ctr.x) * swell.x; v.y += (v.y - ctr.y) * swell.y; v.z += (v.z - ctr.z) * swell.z; if (slab) { if (hs.x < .02) v.x += n.x * hair; if (hs.y < .02) v.y += n.y * hair; if (hs.z < .02) v.z += n.z * hair; } }
      k.P.push(v.x, v.y, v.z); k.N.push(n.x, n.y, n.z);
      let r = own ? 1 : c.r, e = own ? 1 : c.g, a = own ? 1 : c.b; if (vc && (m.vertexColors || !own)) { r *= vc.getX(i); e *= vc.getY(i); a *= vc.getZ(i); }
      if (shut) { AO.tone(tint3, tiny ? air.shut(ctr.x, ctr.y, ctr.z, n.x, n.y, n.z) : air.shut(v.x, v.y, v.z, n.x, n.y, n.z), own ? .5 : r, own ? .5 : e, own ? .5 : a, hue); r *= tint3[0]; e *= tint3[1]; a *= tint3[2]; }
      if (kind !== 'glow' && near.length) {
        let sr = 0, sg = 0, sb = 0, wi = 0, wv = 0; for (const l of near) { const f = light(l, v.x, v.y, v.z, n.x, n.y, n.z); if (!f) continue; if (l.length > 6) { if (f > wv) { wv = f; wi = l[6]; } } else { sr += l[3].r * f; sg += l[3].g * f; sb += l[3].b * f; } }
        const G = 1.15 * (1 - .5 * Math.min(1, own ? .55 : r * .35 + e * .5 + a * .15)); // pale things shine back enough as it is
        if (wv > .004) { if (!k.W) k.W = []; while (k.W.length < k.P.length / 3 * 2 - 2) k.W.push(0); k.W.push(wi, G * (1 - Math.exp(-1.7 * wv))); }
        const a0 = G * (1 - Math.exp(-1.7 * sr)), a1 = G * (1 - Math.exp(-1.7 * sg)), a2 = G * (1 - Math.exp(-1.7 * sb)); r *= 1 + a0; e *= 1 + a1; a *= 1 + a2;
        if (sr + sg + sb > .004) { const A = k.A || (k.A = []), j = k.P.length / 3 * 4 - 4; while (A.length < j) A.push(0); A[j] = a0 * 212; A[j + 1] = a1 * 212; A[j + 2] = a2 * 212; A[j + 3] = 0; } // for the shade of the sun (lite.js): this part of the colour is lamplight
      }
      k.C.push(r, e, a); if (grain) grain(k.G, i, v, n); if (own) k.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    const flip = mw.determinant() < 0, ix = g.index, cnt = ix ? ix.count : p.count; for (let i = 0; i < cnt; i += 3) { const A = ix ? ix.getX(i) : i, B = ix ? ix.getX(i + 1) : i + 1, C = ix ? ix.getX(i + 2) : i + 2; flip ? k.I.push(from + A, from + C, from + B) : k.I.push(from + A, from + B, from + C); }
  }
  const std = { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), solid2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .75 }), metal2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .75, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  if (window.Grain) for (const n in std) if (n !== 'glow') { std[n].userData.grain = 1; Grain.film(std[n], K.low); }
  const wicked = new Map(); let tris = 0; for (const k of kinds.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k.C, 3)); if (k.own) g.setAttribute('uv', new THREE.Float32BufferAttribute(k.U, 2)); if (k.W) { while (k.W.length < k.P.length / 3 * 2) k.W.push(0); g.setAttribute('wick', new THREE.Float32BufferAttribute(k.W, 2)); } if (k.G) g.setAttribute('grain', Grain.attr(k.G)); g.setIndex(k.I); { const A = new Uint8Array(k.P.length / 3 * 4); if (k.A) A.set(k.A.map(v => Math.min(255, v))); g.setAttribute('lamp', new THREE.BufferAttribute(A, 4, true)); } tris += k.I.length / 3;
    let m = k.own ? k.m : std[k.kind]; if (k.W) { m = wicked.get(m) || wicked.set(m, m.clone()).get(m); if (!m.userData.wick) { m.userData = { ...m.userData, wick: code }; if (k.G) Grain.film(m, K.low, code); else { m.onBeforeCompile = code; m.customProgramCacheKey = () => 'wick'; } } } m.userData.lamps = true; if (k.own) { m.vertexColors = true; m.needsUpdate = true; } const o = new THREE.Mesh(g, m); o.castShadow = k.kind !== 'glow' && !m.transparent && !k.flat; o.receiveShadow = true; o.userData.nocast = k.flat; into.add(o);
  }
  K.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); K.root.clear(); return { tris, meshes: kinds.size };
}

// The landing place of the balloon, the same in every hall: a round wooden stage with a star, lamps on its rim and a wind sock.
function balloonPad(k, [x, y, z], turn = 0) {
  const { put, cyl, ball, mat, glow } = k, g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = turn; k.root.add(g);
  cyl(1.72, 1.8, .1, mat(0xa9683a), 0, .05, 0, 36, g); for (let i = 0; i < 7; i++) { const w = -1.5 + i * .5, l = Math.sqrt(1.6 * 1.6 - w * w) * 2; put(new THREE.BoxGeometry(.44, .03, l), mat(i % 2 ? 0xd79a58 : 0xe6b272), w, .105, 0, 0, g); }
  put(new THREE.TorusGeometry(1.7, .06, 6, 40), mat(0xffbe34, { metalness: .6 }), 0, .1, 0, 0, g).rotation.x = Math.PI / 2;
  const star = (n, R, r, c, h, a0 = 0) => { const s = new THREE.Shape(); for (let i = 0; i < n * 2; i++) { const a = a0 + i / n * Math.PI, q = i % 2 ? r : R; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * q, Math.cos(a) * q); } const e = new THREE.ExtrudeGeometry(s, { depth: .02, bevelEnabled: false }); put(e, mat(c), 0, h, 0, 0, g).rotation.x = -Math.PI / 2; };
  star(4, 1.3, .36, 0x2f9d9a, .115, Math.PI / 4); star(4, 1.42, .4, 0xe4463c, .13);
  for (let i = 0; i < 8; i++) { const a = (i + .5) / 8 * Math.PI * 2; ball(.075, i % 2 ? glow(0xffd98a, 1.1) : glow(0xff9f6a, 1.1), Math.sin(a) * 1.7, .16, Math.cos(a) * 1.7, g, 8); }
  const a = Math.PI * .75, px = Math.sin(a) * 1.62, pz = -Math.abs(Math.cos(a) * 1.62); cyl(.045, .06, 2.9, mat(0xfff1d2), px, 1.5, pz, 8, g); ball(.09, mat(0xffbe34, { metalness: .6 }), px, 2.98, pz, g, 8); // the wind sock
  for (let i = 0; i < 4; i++) { const c = cyl(.2 - i * .035, .17 - i * .035, .26, mat(i % 2 ? 0xfff1d2 : 0xe4463c), px + .17 + i * .25, 2.72 - i * .05, pz, 10, g); c.rotation.z = Math.PI / 2 + .2; }
}

// ---------- the hall ----------
const spinBox = (p, w, h, d) => { const b = new THREE.Box3(), a = p[3] || 0; for (const x of [-w / 2, w / 2]) for (const z of [-d / 2, d / 2]) for (const y of [0, h]) b.expandByPoint(V(p[0] + x * Math.cos(a) + z * Math.sin(a), p[1] + y, p[2] - x * Math.sin(a) + z * Math.cos(a))); return b; };
const buildRoom = Room.build;
Room.build = function (scene, opts) {
  const low = !!(opts && opts.lowPower), attic = new THREE.Scene(), old = buildRoom(attic, opts), hall = new THREE.Group(), K = kit(low); scene.add(hall); // the furniture is made as for the tower, then carried here
  if (H.balloon) balloonPad(K, H.balloon, H.balloonPad);
  const made = H.build(K, low) || {}, stats = bake(K, hall, [...H.shelves.map(p => spinBox(p, 3.2, 3.4, .8)), ...H.chests.map(p => spinBox(p, 1.8, 1.1, 1)), spinBox(H.stall, 3.6, 1.1, 1.3)], [...H.shelves.map(p => [p, 3.2, 3.1, .75]), ...H.chests.map(p => [p, 1.8, 1.05, 1.1]), [H.stall, 3.6, 1.1, 1.2], [H.tree, 1, .9, 1], [H.dragon, 4.6, .5, 2.9], ...(H.balloon ? [[H.balloon, 1.3, 1.1, 1.3]] : [])]); hall.add(K.live); K.live.updateMatrixWorld(true);
  const take = (g, [x, y, z, ry = 0]) => { attic.updateMatrixWorld(true); hall.add(g); g.position.set(x, y, z); g.rotation.set(0, ry, 0); g.scale.setScalar(1); g.updateMatrixWorld(true); return g; };
  // the tower's night blue becomes the colour of this hall
  const done = new Set(), paint = g => { if (!H.paint) return; const to = new THREE.Color(H.paint).getHSL({}), c = new THREE.Color(), q = {}; g.traverse(o => { const a = o.geometry && o.geometry.attributes.color; if (!a || done.has(a)) return; done.add(a); for (let i = 0; i < a.count; i++) { c.setRGB(a.getX(i), a.getY(i), a.getZ(i)).getHSL(q); if (q.h > .55 && q.h < .8 && q.s > .12) { c.setHSL(to.h, Math.min(1, q.s * (to.s / .55)), Math.min(.95, q.l * (to.l / .35))); a.setXYZ(i, c.r, c.g, c.b); } } a.needsUpdate = true; }); };
  old.shelves.forEach(paint); paint(old.merchant.group);
  H.shelves.forEach((p, i) => take(old.shelves[i], p));
  H.chests.forEach((p, i) => take(old.chests[i].group, p));
  take(old.merchant.group, H.stall); take(old.tree.group, H.tree);
  { const g = take(old.dragon.group, H.dragon); g.scale.setScalar(1.25); g.position.y += .12; g.updateMatrixWorld(true); }
  let balloon = old.balloon; if (balloon) { const o = new THREE.Group(), p = balloon.group.position; o.position.set(H.balloon[0] - p.x, H.balloon[1], H.balloon[2] - p.z); o.add(balloon.group); hall.add(o); }
  attic.children.forEach(o => o.clear()); // what is left of the tower can go
  const L = H.sun || {}, hemi = new THREE.HemisphereLight(L.sky || 0xcfe4ff, L.ground || 0x8a7a68, L.fill || 1.4), sun = new THREE.DirectionalLight(L.color || 0xffe8c8, L.power || 2.4); sun.position.set(...(L.at || [-8, 20, 12])); scene.add(hemi, sun, sun.target);
  sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); { const c = sun.shadow.camera, r = Math.max(H.hx, H.hz) + 2; c.left = c.bottom = -r; c.right = c.top = r; c.near = .5; c.far = 80; } sun.shadow.bias = -.0012; sun.shadow.normalBias = .1; sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true;
  scene.fog = new THREE.FogExp2(H.fog ? H.fog[0] : 0x88a0c0, H.fog ? H.fog[1] : .006); scene.background = new THREE.Color(H.back || (H.fog ? H.fog[0] : 0x88a0c0));
  hall.traverse(o => { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = o.material.userData.env || (o.material.metalness > .3 ? .9 : .3); });
  const boxOf = (g, w, h, d, y = 0, out = 0) => { const b = new THREE.Box3(); for (const x of [-w / 2, w / 2]) for (const z of [-d / 2 + out, d / 2 + out]) for (const e of [y, y + h]) b.expandByPoint(V(x, e, z).applyMatrix4(g.matrixWorld)); return b; };
  const solid = (H.colliders || []).slice(), wall = (b, pad = 0) => solid.push({ minX: b.min.x + pad, maxX: b.max.x - pad, minZ: b.min.z + pad, maxZ: b.max.z - pad, y0: b.min.y, y1: b.max.y });
  const spin = (p, w, h, d) => { const g = new THREE.Object3D(); g.position.set(p[0], p[1], p[2]); g.rotation.y = p[3] || 0; g.updateMatrixWorld(true); return boxOf(g, w, h, d); };
  // what stands askew is a row of round posts: the box around it would be an invisible wall in front of it
  const askew = (p, w, h, d, pad) => { const a = p[3] || 0; if (Math.abs(Math.sin(2 * a)) < .1) return wall(spin(p, w, h, d), pad); const r = d / 2 - pad, l = w / 2 - pad - r, n = Math.max(1, Math.ceil(l / r)); for (let i = -n; i <= n; i++) { const x = p[0] + Math.cos(a) * l * i / n, z = p[2] - Math.sin(a) * l * i / n; solid.push({ x, z, r, minX: x - r, maxX: x + r, minZ: z - r, maxZ: z + r, y0: p[1], y1: p[1] + h }); } };
  H.shelves.forEach(p => askew(p, 3.2, 3, .8, .06)); H.chests.forEach(p => askew(p, 2, 1.2, 1, .04)); askew(H.stall, 3.8, 2.4, 1.3, .05); wall(spin(H.tree, 1, 1, 1), .05); if (H.dragon[4] !== 'open') askew(H.dragon, 4.8, 1.6, 3, .2);
  if (balloon) { const g = new THREE.Object3D(), a = Math.PI * .75; g.position.set(H.balloon[0], H.balloon[1], H.balloon[2]); g.rotation.y = H.balloonPad || 0; g.updateMatrixWorld(true); const q = V(Math.sin(a) * 1.62, 0, -Math.abs(Math.cos(a) * 1.62)).applyMatrix4(g.matrixWorld); solid.push({ x: q.x, z: q.z, r: .1, minX: q.x - .1, maxX: q.x + .1, minZ: q.z - .1, maxZ: q.z + .1, y0: q.y, y1: q.y + 2.9 }); } // the pole of the wind sock
  if (balloon) wall(spin([H.balloon[0], H.balloon[1], H.balloon[2], 0], 1.4, 1.2, 1.4), 0);
  if (H.piles) window.__hallStats = stats;
  return Object.assign({}, old, {
    colliders: solid, group: hall, stats, made, kit: K, balloon: balloon && Object.assign(Object.create(balloon), { box: spin([H.balloon[0], H.balloon[1], H.balloon[2], 0], 1.6, 1.6, 1.6), show() { }, lift: () => balloon.lift() }), stepAt: () => 0, aside() { },
    gate: { shown: false, ready: false, isOpen: false, open() { }, half: 0, end: H.hz, z: H.hz }, sourceBox: null, lampSpots: null, catSpot: null, setCarpet() { }, setBanners() { }, waterLook: null,
    lights: { hemi, key: sun, points: [], spot: old.lights.spot }, refreshShadows() { sun.shadow.needsUpdate = true; },
    places: { chestBox: H.chests.map(p => spin(p, 2, 1.7, 1.5)), shelfBox: H.shelves.map(p => spin(p, 3.4, 3.5, 1)), morgo: spin(H.dragon, 5, 2.6, 3.4), bogyo: spin(H.stall, 3.6, 2.9, 1.8), tree: spin(H.tree, 1.8, 2.8, 1.8) },
    update(dt, t) { old.update(dt, t); if (made.update) made.update(Math.min(dt, .1), t); }
  });
};
})();
