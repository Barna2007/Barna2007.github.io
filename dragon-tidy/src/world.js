// Sárkányrend – halls 4 to 8: free-form places on several levels. Their scenery is modelled piece by piece in src/hall<N>.js
// and baked here into a few big meshes; shelves, chests, stall, tree and dragon come from room.js and are set down where the hall wants them.
(() => {
'use strict';
if (!HALL.floors) return;
const H = HALL, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2;

// ---------- the floors ----------
// A hall is a list of floors, each { y(x, z) } giving its height there, or null where it is not. One stands on the highest floor within a step's height.
const UP = .6, floors = H.floors;
H.ground = (x, z, from) => { let g = null; for (const f of floors) { const h = f.y(x, z); if (h !== null && h <= from + UP && (g === null || h > g)) g = h; } return g; };
H.above = (x, z, from) => { let g = null; for (const f of floors) { const h = f.y(x, z); if (h !== null && h > from + UP && (g === null || h < g)) g = h; } return g; }; // the ceiling, seen from below

// ---------- the modelling kit ----------
function kit(low) {
  const root = new THREE.Group(), live = new THREE.Group(), lamps = [], mats = {}; let seed = 4711 + PART.n * 97;
  const rnd = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const k = seed / 2147483647; return b === undefined ? k * a : a + k * (b - a); };
  const q = n => Math.max(5, Math.round(low ? n * .6 : n)); // fewer sides on phones
  const mat = (color, o = {}) => { let k = color + ''; for (const n in o) k += n + (o[n] && o[n].isTexture ? o[n].uuid : JSON.stringify(o[n])); return mats[k] || (mats[k] = new THREE.MeshStandardMaterial({ color, roughness: .8, ...o })); };
  const glow = (color, k = 1.6) => mat(color, { emissive: color, emissiveIntensity: k });
  const put = (geo, m, x = 0, y = 0, z = 0, ry = 0, parent = root) => { const o = new THREE.Mesh(geo, m && m.isMaterial ? m : mat(m)); o.position.set(x, y, z); o.rotation.y = ry; parent.add(o); return o; };
  const K = {
    THREE, V, low, rnd, mat, glow, put, root, live, lamps, q,
    box: (w, h, d, m, x, y, z, ry, p) => put(new THREE.BoxGeometry(w, h, d), m, x, y, z, ry, p), // y = its centre
    cyl: (r1, r2, h, m, x, y, z, n = 20, p) => put(new THREE.CylinderGeometry(r1, r2, h, q(n)), m, x, y, z, 0, p),
    ball: (r, m, x, y, z, p, n = 14) => put(new THREE.SphereGeometry(r, q(n), Math.max(4, q(n * .65))), m, x, y, z, 0, p),
    tube: (pts, r, m, p, seg = 5, sides = 7) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(a => V(...a))), Math.max(2, Math.round(pts.length * seg * (low ? .7 : 1))), r, q(sides)), m, 0, 0, 0, 0, p),
    lathe: (pts, m, x, y, z, n = 18, p) => put(new THREE.LatheGeometry(pts.map(a => new THREE.Vector2(...a)), q(n)), m, x, y, z, 0, p),
    // a flat floor or plate of any outline: pts = [[x, z], …], its top at y, thickness t
    slab: (pts, m, y = 0, t = .4, p) => { const s = new THREE.Shape(pts.map(a => new THREE.Vector2(a[0], -a[1]))), g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }); g.rotateX(-Math.PI / 2); return put(g, m, 0, y - t, 0, 0, p); },
    canvas: (w, h, f, rx = 1, ry = 1) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const x = new THREE.CanvasTexture(c); x.colorSpace = THREE.SRGBColorSpace; x.wrapS = x.wrapT = THREE.RepeatWrapping; x.repeat.set(rx, ry); x.anisotropy = 4; return x; },
    group: (x = 0, y = 0, z = 0, ry = 0, p = root) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; p.add(g); return g; },
    // warm light painted into the scenery around a lantern: no real light, no cost
    lamp: (x, y, z, color = 0xffb35c, reach = 5, power = 1) => { lamps.push([x, y, z, new THREE.Color(color), reach, power]); },
    // many small glows in one draw call: [[x, y, z, size, color], …]
    halos: (list, parent = live) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap(a => a.slice(0, 3)), 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(list.map(a => a[3]), 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(list.flatMap(a => new THREE.Color(a[4]).toArray()), 3));
      const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexColors: true, uniforms: { k: { value: 1 }, h: { value: innerHeight } }, vertexShader: 'attribute float size; varying vec3 c; uniform float h; void main(){ c = color; vec4 p = modelViewMatrix * vec4(position, 1.); gl_Position = projectionMatrix * p; gl_PointSize = min(size * h * .7 / -p.z, 220.); }', fragmentShader: 'varying vec3 c; uniform float k; void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = max(0., 1. - d); gl_FragColor = vec4(c * (a * a * .75 + a * a * a * a * .6) * k, 1.); }' });
      const o = new THREE.Points(g, m); o.frustumCulled = false; parent.add(o); return o; }
  };
  return K;
}

// Everything under k.root is melted together: by kind of surface, and by 12-metre blocks so that what is out of sight costs nothing.
function bake(K, into) {
  const kinds = new Map(), c = new THREE.Color(), c2 = new THREE.Color(), v = V(), n = V(), nm = new THREE.Matrix3(), b = new THREE.Box3(), ctr = V(), BLOCK = 12;
  K.root.updateMatrixWorld(true);
  const im = new THREE.Matrix4(), M = new THREE.Matrix4(), jobs = [];
  K.root.traverse(o => { if (!o.isMesh) return; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, im); let tint = null; if (o.instanceColor) { tint = new THREE.Color(); o.getColorAt(i, tint); } jobs.push([o, new THREE.Matrix4().multiplyMatrices(o.matrixWorld, im), tint]); } else jobs.push([o, o.matrixWorld, null]); });
  for (const [o, mw, tint] of jobs) {
    const m = o.material; let g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); b.copy(g.boundingBox).applyMatrix4(mw).getCenter(ctr); const near = K.lamps.filter(l => b.distanceToPoint(V(l[0], l[1], l[2])) < l[4]); // only the lamps within reach
    if (m.flatShading && g.index) { g = g.toNonIndexed(); g.computeVertexNormals(); }
    const lit = m.isMeshStandardMaterial, shines = lit && m.emissiveIntensity > 0 && m.emissive.getHex() > 0 && !m.emissiveMap, own = m.map || m.transparent || !lit, kind = own ? m.uuid : shines ? 'glow' : (m.metalness > .3 ? 'metal' : 'solid') + (m.side === THREE.DoubleSide ? '2' : '');
    const span = b.max.x - b.min.x > 26 || b.max.z - b.min.z > 26, key = kind + (span ? 'all' : Math.floor(ctr.x / BLOCK) + '|' + Math.floor(ctr.z / BLOCK));
    let k = kinds.get(key); if (!k) kinds.set(key, k = { kind, m, own, P: [], N: [], C: [], U: [], I: [] });
    const p = g.attributes.position, na = g.attributes.normal, u = g.attributes.uv, vc = g.attributes.color, from = k.P.length / 3; nm.getNormalMatrix(mw);
    c.copy(m.color); if (tint) c.multiply(tint); if (kind === 'glow') { c2.copy(m.emissive).multiplyScalar(Math.min(2.4, m.emissiveIntensity)); c.multiplyScalar(.35).add(c2); }
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(mw); k.P.push(v.x, v.y, v.z); if (na) n.fromBufferAttribute(na, i).applyMatrix3(nm).normalize(); else n.set(0, 1, 0); k.N.push(n.x, n.y, n.z);
      let r = own ? 1 : c.r, e = own ? 1 : c.g, a = own ? 1 : c.b; if (vc && (m.vertexColors || !own)) { r *= vc.getX(i); e *= vc.getY(i); a *= vc.getZ(i); }
      if (kind !== 'glow') { let lr = 1, lg = 1, lb = 1; for (const [x, y, z, col, reach, pow] of near) { const dx = x - v.x, dy = y - v.y, dz = z - v.z, d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > reach) continue; const f = pow * (1 - d / reach) ** 2 * Math.max(0, .35 + .65 * (n.x * dx + n.y * dy + n.z * dz) / (d || 1)) * 2.2; lr += col.r * f; lg += col.g * f; lb += col.b * f; } r *= Math.min(3, lr); e *= Math.min(3, lg); a *= Math.min(3, lb); }
      k.C.push(r, e, a); if (own) k.U.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    const flip = mw.determinant() < 0, ix = g.index, cnt = ix ? ix.count : p.count; for (let i = 0; i < cnt; i += 3) { const A = ix ? ix.getX(i) : i, B = ix ? ix.getX(i + 1) : i + 1, C = ix ? ix.getX(i + 2) : i + 2; flip ? k.I.push(from + A, from + C, from + B) : k.I.push(from + A, from + B, from + C); }
  }
  const std = { solid: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8 }), solid2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .8, side: THREE.DoubleSide }), metal: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .75 }), metal2: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .35, metalness: .75, side: THREE.DoubleSide }), glow: new THREE.MeshBasicMaterial({ vertexColors: true }) };
  let tris = 0; for (const k of kinds.values()) {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(k.P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(k.N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(k.C, 3)); if (k.own) g.setAttribute('uv', new THREE.Float32BufferAttribute(k.U, 2)); g.setIndex(k.I); tris += k.I.length / 3;
    const m = k.own ? k.m : std[k.kind]; if (k.own) { m.vertexColors = true; m.needsUpdate = true; } const o = new THREE.Mesh(g, m); o.castShadow = k.kind !== 'glow' && !m.transparent; o.receiveShadow = true; into.add(o);
  }
  K.root.traverse(o => { if (o.geometry) o.geometry.dispose(); }); K.root.clear(); return { tris, meshes: kinds.size };
}

// ---------- the hall ----------
const buildRoom = Room.build;
Room.build = function (scene, opts) {
  const low = !!(opts && opts.lowPower), attic = new THREE.Scene(), old = buildRoom(attic, opts), hall = new THREE.Group(), K = kit(low); scene.add(hall); // the furniture is made as for the tower, then carried here
  const made = H.build(K, low) || {}, stats = bake(K, hall); hall.add(K.live); K.live.updateMatrixWorld(true);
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
