/* Sárkányrend – the 36 relics. Defines window.RELICS (needs global THREE).
   Every relic is written as a list of coloured parts; parts sharing a material
   are merged, colours live in vertex colours, so a relic is only 1-6 meshes.
   Materials are SHARED between relics: clone before changing one. */
(function () {
  'use strict';
  const PI = Math.PI, cos = Math.cos, sin = Math.sin;
  const GOLD = 0xffbe38, SILVER = 0xd3dde6, COPPER = 0xe07a45, STEEL = 0xa9bac9, BRASS = 0xc9963a, IRON = 0x4a5058;
  const WOOD = 0x7a4a28, DARKWOOD = 0x4b2c1a, PAPER = 0xf0dfb4, INK = 0x3a2a22;

  // ---------- shared materials ----------
  const mats = {};
  const mat = (key, opts) => mats[key] || (mats[key] = Object.assign(new THREE.MeshStandardMaterial(opts), { name: 'relic-' + key }));
  const metal = () => mat('metal', { vertexColors: true, metalness: 0.62, roughness: 0.34 });
  const matte = () => mat('matte', { vertexColors: true, metalness: 0, roughness: 0.75 });
  const glass = () => mat('glass', { vertexColors: true, metalness: 0.1, roughness: 0.08, transparent: true, opacity: 0.34, depthWrite: false });
  const glow = (c, i) => mat('glow' + c.toString(16) + '_' + i, { color: c, emissive: c, emissiveIntensity: i, metalness: 0.1, roughness: 0.18 });

  // ---------- part collector ----------
  class Kit {
    constructor() { this.bins = new Map(); this.stack = [new THREE.Matrix4()]; }
    static matrix(p, r, s) {
      p = p || [0, 0, 0]; r = r || [0, 0, 0];
      if (s === undefined) s = 1;
      if (typeof s === 'number') s = [s, s, s];
      return new THREE.Matrix4().compose(new THREE.Vector3(...p),
        new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), new THREE.Vector3(...s));
    }
    // run fn with everything inside moved/rotated/scaled
    at(p, r, s, fn) {
      this.stack.push(this.stack[this.stack.length - 1].clone().multiply(Kit.matrix(p, r, s)));
      fn(); this.stack.pop(); return this;
    }
    put(material, color, geo, p, r, s) {
      const m = this.stack[this.stack.length - 1].clone().multiply(Kit.matrix(p, r, s));
      const smooth = geo.userData.smooth;
      const g = geo.index ? geo.toNonIndexed() : geo;
      if (!smooth) g.computeVertexNormals();
      g.applyMatrix4(m);
      if (!this.bins.has(material)) this.bins.set(material, { pos: [], nor: [], col: [] });
      const bin = this.bins.get(material), P = g.attributes.position, N = g.attributes.normal;
      const c = new THREE.Color(color), flip = m.determinant() < 0;
      for (let i = 0; i < P.count; i++) {
        const k = flip ? i - (i % 3) + [0, 2, 1][i % 3] : i;
        bin.pos.push(P.getX(k), P.getY(k), P.getZ(k));
        bin.nor.push(N.getX(k), N.getY(k), N.getZ(k));
        bin.col.push(c.r, c.g, c.b);
      }
      return this;
    }
    M(c, g, p, r, s) { return this.put(metal(), c, g, p, r, s); }
    D(c, g, p, r, s) { return this.put(matte(), c, g, p, r, s); }
    T(c, g, p, r, s) { return this.put(glass(), c, g, p, r, s); }
    G(c, i, g, p, r, s) { return this.put(glow(c, i), 0xffffff, g, p, r, s); }
    // merge, centre, stand on y=0, scale to the wanted height (within .85 x .6)
    done(height) {
      const box = new THREE.Box3(), v = new THREE.Vector3();
      this.bins.forEach(b => { for (let i = 0; i < b.pos.length; i += 3) box.expandByPoint(v.fromArray(b.pos, i)); });
      const size = box.getSize(new THREE.Vector3()), mid = box.getCenter(new THREE.Vector3());
      const k = Math.min(height / size.y, 0.84 / size.x, 0.59 / size.z);
      const group = new THREE.Group();
      this.bins.forEach((b, material) => {
        const g = new THREE.BufferGeometry();
        for (let i = 0; i < b.pos.length; i += 3) {
          b.pos[i] = (b.pos[i] - mid.x) * k; b.pos[i + 1] = (b.pos[i + 1] - box.min.y) * k; b.pos[i + 2] = (b.pos[i + 2] - mid.z) * k;
        }
        g.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
        if (material.vertexColors) g.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
        const mesh = new THREE.Mesh(g, material);
        mesh.castShadow = !material.transparent; mesh.receiveShadow = !material.transparent;
        if (material.transparent) mesh.renderOrder = 2;
        group.add(mesh);
      });
      return group;
    }
  }

  // ---------- geometry shorthands (flat shaded unless wrapped in S) ----------
  const S = g => { g.userData.smooth = true; return g; };
  const box = (x, y, z) => new THREE.BoxGeometry(x, y, z);
  const cyl = (a, b, h, n = 10) => new THREE.CylinderGeometry(a, b, h, n);
  const cone = (r, h, n = 6) => new THREE.ConeGeometry(r, h, n);
  const ball = (r, w = 10, h = 7) => S(new THREE.SphereGeometry(r, w, h));
  const ico = (r, d = 0) => new THREE.IcosahedronGeometry(r, d);
  const oct = r => new THREE.OctahedronGeometry(r, 0);
  const ring = (R, r, n = 20, m = 6) => S(new THREE.TorusGeometry(R, r, m, n));
  const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n);
  const curve = pts => new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], p[1], p[2] || 0)));
  const tube = (pts, r, n = 12, m = 5) => S(new THREE.TubeGeometry(curve(pts), n, r, m, false));
  // tube whose radius shrinks from r0 to r1
  function horn(pts, r0, r1, n = 12, m = 6) {
    const c = curve(pts), g = new THREE.TubeGeometry(c, n, 1, m, false), P = g.attributes.position;
    for (let i = 0; i <= n; i++) {
      const o = c.getPointAt(i / n), r = r0 + (r1 - r0) * i / n;
      for (let j = 0; j <= m; j++) {
        const k = i * (m + 1) + j;
        P.setXYZ(k, o.x + (P.getX(k) - o.x) * r, o.y + (P.getY(k) - o.y) * r, o.z + (P.getZ(k) - o.z) * r);
      }
    }
    return S(g);
  }
  // extruded outline, centred on z
  function ext(shape, depth, bevel = 0, curveSegments = 5) {
    if (Array.isArray(shape)) shape = new THREE.Shape(shape.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(shape, { depth, curveSegments, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1 });
    g.translate(0, 0, -depth / 2);
    return g;
  }
  function star(n, R, r) {
    const p = [];
    for (let i = 0; i < n * 2; i++) { const a = i * PI / n + PI / 2, q = i % 2 ? r : R; p.push([cos(a) * q, sin(a) * q]); }
    return p;
  }
  function heart(s) {
    const h = new THREE.Shape();
    h.moveTo(0, -s);
    h.bezierCurveTo(-0.5 * s, -0.55 * s, -1.1 * s, -0.1 * s, -s, 0.4 * s);
    h.bezierCurveTo(-0.9 * s, 0.95 * s, -0.2 * s, 0.95 * s, 0, 0.42 * s);
    h.bezierCurveTo(0.2 * s, 0.95 * s, 0.9 * s, 0.95 * s, s, 0.4 * s);
    h.bezierCurveTo(1.1 * s, -0.1 * s, 0.5 * s, -0.55 * s, 0, -s);
    return h;
  }
  function moon(R) {
    const p = [];
    for (let i = 0; i <= 14; i++) { const a = 0.75 + i / 14 * (2 * PI - 1.5); p.push([cos(a) * R, sin(a) * R]); }
    const x0 = cos(0.75) * R, y0 = sin(0.75) * R, cx = 0.42 * R, q = Math.hypot(x0 - cx, y0), b = Math.atan2(y0, x0 - cx);
    for (let i = 1; i < 12; i++) { const a = -b - i / 12 * (2 * PI - 2 * b); p.push([cx + cos(a) * q, sin(a) * q]); }
    return p;
  }
  // surface from f(u,v) -> [x,y,z]; two = also add the back side
  function surf(f, nu, nv, two, side) { // side -1 = turned inside out
    const pos = [], q = (i, j) => f(i / nu, j / nv);
    const tri = (a, b, c) => { if (side === -1) pos.push(...a, ...c, ...b); else pos.push(...a, ...b, ...c); if (two) pos.push(...a, ...c, ...b); };
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const a = q(i, j), b = q(i + 1, j), c = q(i + 1, j + 1), d = q(i, j + 1);
      tri(a, b, c); tri(a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.computeVertexNormals();
    return g;
  }
  // crown wall: top edge follows height(angle), flares from r0 to r1, has thickness
  function wall(r0, r1, height, n = 40, t = 0.018) {
    const top = u => height(u * 2 * PI);
    return surf((u, v) => {
      const a = u * 2 * PI, h = top(u), rTop = r0 + (r1 - r0) * h / 0.4;
      const w = [[r0, 0], [rTop, h], [rTop - t, h], [r0 - t, 0]][Math.round(v * 3)];
      return [sin(a) * w[0], w[1], cos(a) * w[0]];
    }, n, 3, false);
  }
  // flat ribbon following a side profile [z,y], width along x
  const ribbon = (pts, w, n) => { const c = curve(pts.map(p => [0, p[1], p[0]])); return surf((u, v) => { const o = c.getPoint(u); return [(v - 0.5) * w, o.y, o.z]; }, n, 1, true); };
  function around(n, fn, off = 0) { for (let i = 0; i < n; i++) { const a = off + i / n * 2 * PI; fn(a, i, sin(a), cos(a)); } }

  // ---------- recurring props ----------
  function cushion(k, c, w = 0.36) {
    const g = new THREE.SphereGeometry(1, 16, 8), P = g.attributes.position, e = x => Math.sign(x) * Math.pow(Math.abs(x), 0.55);
    for (let i = 0; i < P.count; i++) P.setXYZ(i, e(P.getX(i)), P.getY(i), e(P.getZ(i)));
    g.computeVertexNormals();
    k.D(c, S(g), [0, 0.065, 0], null, [w, 0.065, w * 0.7]);
    [-1, 1].forEach(x => [-1, 1].forEach(z => k.M(GOLD, cone(0.028, 0.08), [x * w * 0.86, 0.05, z * w * 0.6], [z * 1.9, 0, -x * 1.3])));
  }
  function stand(k, w = 0.2, d = 0.13) {
    k.D(DARKWOOD, box(w * 2, 0.05, d * 2), [0, 0.025, 0]);
    k.D(WOOD, box(w * 1.6, 0.04, d * 1.5), [0, 0.07, 0]);
    k.M(BRASS, box(w * 0.7, 0.025, 0.01), [0, 0.028, d + 0.003]);
  }
  // closed book, standing, front cover to +z, spine on -x
  function book(k, w, h, d, c, spine) {
    k.D(c, box(w, h, 0.022), [0, h / 2, d / 2 - 0.011]);
    k.D(c, box(w, h, 0.022), [0, h / 2, -d / 2 + 0.011]);
    k.D(spine || c, box(0.03, h, d), [-w / 2, h / 2, 0]);
    k.D(PAPER, box(w - 0.04, h - 0.04, d - 0.044), [-0.005, h / 2, 0]);
  }
  function corners(k, w, h, z, c, s = 0.075) {
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(q => {
      const x = q[0], y = q[1] ? -1 : 1;
      k.M(c, ext([[0, 0], [-x * s, 0], [0, y * s]], 0.014), [x * w / 2, q[1] * h, z], null, 1);
    });
  }
  const cork = (k, y, r, h = 0.07) => k.D(0xb98552, cyl(r * 1.12, r * 0.9, h, 8), [0, y + h / 2, 0]);

  // ---------- the relics ----------
  const R = window.RELICS = [];
  const add = (cat, id, name, desc, height, model) => R.push({
    id, name, cat, desc, build() { const k = new Kit(); model(k); const g = k.done(height); g.name = id; return g; }
  });

  /* 0 – Koronák */
  add(0, 'hetfo_korona', 'Hétfő Királyának Koronája', 'Keddig senki sem merte felébreszteni alatta a királyt.', 0.56, k => {
    cushion(k, 0x3558a8);
    k.at([0, 0.14, 0], [0.05, 0, 0.09], 1, () => {
      k.D(0xb3202c, ball(0.21, 12, 6), [0, 0.12, 0], null, [1, 0.85, 1]);
      const n = 6, h = a => 0.13 + 0.17 * Math.pow(Math.abs(cos(a * n / 2)), 1.6);
      k.M(GOLD, wall(0.24, 0.31, h, 48));
      k.M(0xffd977, ring(0.245, 0.02, 24, 5), [0, 0.02, 0], [PI / 2, 0, 0]);
      around(n, (a, i, x, z) => {
        k.M(0xffd977, ball(0.032, 8, 5), [x * 0.292, 0.325, z * 0.292]);
        k.G(i % 2 ? 0x2fbf6b : 0xe8243c, 0.35, oct(0.036), [x * 0.262, 0.1, z * 0.262], [0, a, 0], [1, 1.2, 0.6]);
      });
    });
  });
  add(0, 'agancs_korona', 'A Mohakirály Agancsa', 'Ajtón csak oldalazva lehet benne közlekedni.', 0.68, k => {
    [0, 0.03, 0.06].forEach((y, i) => k.D([0x6b4426, 0x86582f, 0x5a3a20][i], ring(0.23, 0.032, 18, 5), [0, 0.04 + y, 0], [PI / 2 + (i - 1) * 0.09, i * 0.09 - 0.09, 0]));
    [-1, 1].forEach(s => {
      const A = pts => pts.map(p => [p[0] * s, p[1], p[2]]);
      k.D(0xd9b98a, horn(A([[0.19, 0.08, 0.02], [0.32, 0.22, 0.03], [0.36, 0.4, 0], [0.28, 0.62, -0.02]]), 0.036, 0.008, 10));
      k.D(0xd9b98a, horn(A([[0.32, 0.23, 0.03], [0.24, 0.32, 0.06], [0.22, 0.42, 0.07]]), 0.025, 0.006, 6, 5));
      k.D(0xd9b98a, horn(A([[0.36, 0.38, 0], [0.44, 0.45, 0.02], [0.46, 0.56, 0.02]]), 0.024, 0.006, 6, 5));
    });
    around(9, (a, i, x, z) => k.D([0x5f9e36, 0x3f7a2c, 0x86b845][i % 3], ico(0.05 + (i % 2) * 0.018), [x * 0.235, 0.09, z * 0.235], [i, i, 0], [1, 0.75, 1]));
    [[-0.08, 0.25], [0.02, 0.27], [0.11, 0.23]].forEach((q, i) => {
      k.D(0xf4e6c8, cyl(0.013, 0.017, 0.1, 6), [q[0], 0.15, q[1]]);
      k.D(0xf0a02c, lathe([[0.055, 0], [0.045, 0.03], [0, 0.05]], 8), [q[0], 0.18 + (i % 2) * 0.02, q[1]]);
    });
  });
  add(0, 'jeg_tiara', 'Fagyos Fruzsina Tiarája', 'Fejfájás ellen kiváló, nyáron külön öröm.', 0.6, k => {
    k.M(0xe8f4ff, wall(0.27, 0.28, () => 0.07, 28));
    k.M(SILVER, ring(0.275, 0.014, 24, 4), [0, 0.07, 0], [PI / 2, 0, 0]);
    const n = 13;
    for (let i = 0; i < n; i++) {
      const u = (i - 6) / 6, a = u * 2.1, h = 0.5 * (1 - 0.72 * Math.abs(u)) * (i % 2 ? 0.66 : 1);
      const g = lathe([[0, -0.06], [0.036, 0], [0.042, h * 0.7], [0, h]], 5);
      k.G(i % 2 ? 0xbfeaff : 0x5fc4f5, 0.28, g, [sin(a) * 0.275, 0.08, cos(a) * 0.275], [cos(a) * 0.12, i, -sin(a) * 0.12 - u * 0.1]);
    }
    k.G(0x2a6fe0, 0.6, oct(0.055), [0, 0.09, 0.31], null, [0.8, 1.2, 0.6]);
  });
  add(0, 'korall_korona', 'Kisnyugdíjas Tengeristen Koronája', 'Hetente egyszer sós vízben kell áztatni, különben sértődik.', 0.55, k => {
    k.M(0x1f9c96, wall(0.25, 0.28, a => 0.1 + 0.025 * sin(a * 10), 30));
    around(7, (a, i, x, z) => {
      const h = i % 2 ? 0.42 : 0.56, c = i % 2 ? 0xff8f77 : 0xf2553f;
      const P = (s, y, o) => [(x * o + z * s), y, (z * o - x * s)];
      k.D(c, horn([P(0, 0.07, 0.26), P(0.01, h * 0.6, 0.28), P(-0.01, h, 0.27)], 0.032, 0.016, 5, 4));
      k.D(c, horn([P(0, h * 0.4, 0.27), P(0.06, h * 0.6, 0.29), P(0.065, h * 0.85, 0.28)], 0.023, 0.012, 4, 4));
      k.D(c, horn([P(0, h * 0.5, 0.27), P(-0.055, h * 0.68, 0.29), P(-0.06, h * 0.85, 0.28)], 0.021, 0.011, 4, 4));
    });
    around(10, (a, i, x, z) => k.G(0xfff3e6, 0.12, ball(0.026, 6, 4), [x * 0.27, 0.045, z * 0.27]), PI / 10);
    k.D(0xffe0b0, ext(star(5, 0.1, 0.045), 0.02, 0.012), [0, 0.12, 0.31], [-0.1, 0, 0.2]);
  });
  add(0, 'fazek_korona', 'Leves Lajos Fazékkoronája', 'Uralkodni és főzni is lehet benne, de egyszerre nem ajánlott.', 0.58, k => {
    k.M(COPPER, lathe([[0.3, 0], [0.31, 0.02], [0.28, 0.04], [0.27, 0.27], [0.24, 0.31], [0, 0.32]], 18));
    k.M(COPPER, wall(0.31, 0.33, a => 0.02 + 0.11 * Math.abs(cos(a * 4)), 48));
    k.M(0x9c4a26, ring(0.275, 0.012, 20, 4), [0, 0.24, 0], [PI / 2, 0, 0]);
    [-1, 1].forEach(s => k.M(IRON, tube([[s * 0.27, 0.23, 0], [s * 0.38, 0.24, 0], [s * 0.38, 0.14, 0], [s * 0.28, 0.13, 0]], 0.02, 10)));
    k.at([0.02, 0.32, 0], [0, 0, -0.28], 1, () => {
      k.D(0xc58a4c, cyl(0.016, 0.02, 0.2, 6), [0, 0.08, 0]);
      k.D(0xd9a05e, ball(0.06, 8, 6), [0, 0.22, 0], null, [1, 1.25, 0.45]);
    });
    k.D(0xf08a24, cone(0.035, 0.13, 7), [-0.1, 0.35, 0.09], [0.4, 0, 2]);
    k.D(0x4f9c3a, cone(0.02, 0.08, 5), [-0.18, 0.38, 0.09], [0, 0, 1.1]);
    around(4, (a, i, x, z) => k.D(0xc9dd62, ball(0.026, 6, 4), [x * 0.33, 0.1, z * 0.33]));
  });
  add(0, 'hold_korona', 'Álmatlan Holdkorona', 'Éjfélkor magától világít, és megkérdezi, alszol-e már.', 0.72, k => {
    k.M(0x4a3a9a, wall(0.24, 0.27, a => 0.1 + 0.05 * Math.pow(Math.abs(cos(a * 2.5)), 2), 40));
    k.M(SILVER, ring(0.245, 0.014, 24, 4), [0, 0.01, 0], [PI / 2, 0, 0]);
    k.D(0x2b2360, ball(0.225, 12, 6), [0, 0.06, 0], null, [1, 0.45, 1]);
    k.G(0xcfe0ff, 0.65, ext(moon(0.19), 0.03, 0.014), [0, 0.35, 0.24], [0, 0, 0.35]);
    k.G(0xffe27a, 0.8, ext(star(5, 0.06, 0.026), 0.015, 0.006), [0.07, 0.38, 0.25], [0, 0, 0.1]);
    [-1, 1].forEach(s => {
      k.M(SILVER, tube([[s * 0.16, 0.1, 0.2], [s * 0.25, 0.22, 0.17], [s * 0.24, 0.3, 0.16]], 0.009, 6, 4));
      k.G(0xffe27a, 0.8, ext(star(4, 0.075, 0.025), 0.014, 0.006), [s * 0.24, 0.35, 0.16], [0, s * 0.4, 0]);
    });
    around(5, (a, i, x, z) => k.G(0xcfe0ff, 0.65, oct(0.022), [x * 0.265, 0.065, z * 0.265], [0, a, 0]));
  });

  /* 1 – Kelyhek */
  add(1, 'feneketlen_kupa', 'A Feneketlen Kupa', 'Háromszáz éve töltik, és még mindig csak félig van.', 0.68, k => {
    k.M(GOLD, lathe([[0.17, 0], [0.18, 0.03], [0.08, 0.07], [0.035, 0.13], [0.035, 0.17], [0.065, 0.2], [0.035, 0.23], [0.04, 0.27], [0.16, 0.33], [0.2, 0.44], [0.21, 0.6], [0.19, 0.6], [0.18, 0.54], [0, 0.54]], 16));
    k.D(0x8a1238, cyl(0.183, 0.183, 0.012, 16), [0, 0.55, 0]);
    k.M(0xffdf8a, ring(0.202, 0.014, 20, 4), [0, 0.59, 0], [PI / 2, 0, 0]);
    k.M(0xffdf8a, ring(0.19, 0.01, 20, 4), [0, 0.4, 0], [PI / 2, 0, 0]);
    around(6, (a, i, x, z) => {
      k.G(0xe8243c, 0.35, oct(0.04), [x * 0.205, 0.49, z * 0.205], [0, a, 0], [0.9, 1.2, 0.5]);
      k.G(0x2f7bea, 0.35, oct(0.02), [x * 0.068, 0.2, z * 0.068], [0, a, 0]);
    });
    [-1, 1].forEach(s => k.M(GOLD, tube([[s * 0.19, 0.53, 0], [s * 0.3, 0.56, 0], [s * 0.32, 0.44, 0], [s * 0.22, 0.38, 0], [s * 0.17, 0.35, 0]], 0.016, 12)));
  });
  add(1, 'koponya_kupa', 'Néhai Tódor Kupája', 'Tódor örül, hogy végre van valami a fejében.', 0.62, k => {
    k.M(0x8d97a3, lathe([[0.15, 0], [0.15, 0.03], [0.05, 0.06], [0.03, 0.14], [0.06, 0.17], [0.04, 0.2], [0, 0.2]], 10));
    const bone = 0xeadfc2;
    k.D(bone, S(new THREE.SphereGeometry(0.19, 16, 8, 0, 2 * PI, 0.75, PI - 0.75)), [0, 0.38, 0], null, [1, 1, 1.05]);
    k.D(bone, ext([[-0.075, -0.07], [0.075, -0.07], [0.1, -0.03], [0.1, 0.06], [-0.1, 0.06], [-0.1, -0.03]], 0.13), [0, 0.235, 0.093]);
    [-1, 1].forEach(s => k.D(bone, ball(0.045, 8, 5), [s * 0.095, 0.31, 0.12], null, [1, 0.8, 0.9]));
    k.M(GOLD, ring(0.133, 0.018, 18, 5), [0, 0.52, 0], [PI / 2, 0, 0]);
    k.G(0x6fe04a, 0.55, cyl(0.125, 0.125, 0.01, 14), [0, 0.51, 0]);
    k.G(0x6fe04a, 0.55, ball(0.035, 7, 5), [0.05, 0.525, 0.04]).G(0x6fe04a, 0.55, ball(0.024, 7, 5), [-0.05, 0.53, 0.05]);
    [-1, 1].forEach(s => {
      k.D(0x2a1f1c, ball(0.055, 9, 6), [s * 0.075, 0.385, 0.165], null, [1, 1.1, 0.5]);
      k.G(0x6fe04a, 0.55, ball(0.016, 6, 4), [s * 0.07, 0.38, 0.195]);
    });
    k.D(0x2a1f1c, cone(0.025, 0.05, 3), [0, 0.315, 0.193], [0, 0, 0], [1, 1, 0.5]);
    for (let i = 0; i < 5; i++) k.D(0x5b4a3c, box(0.007, 0.07, 0.006), [(i - 2) * 0.036, 0.215, 0.161]);
    k.D(0x5b4a3c, box(0.17, 0.007, 0.006), [0, 0.22, 0.161]);
    k.M(GOLD, box(0.028, 0.04, 0.006), [0.036, 0.243, 0.164]);
  });
  add(1, 'ivoszarv', 'Göröngy Bácsi Ivószarva', 'Letenni nem lehet, ezért ki kell inni.', 0.58, k => {
    const p = [[0.24, 0.52, 0], [0.16, 0.34, 0], [0, 0.22, 0], [-0.2, 0.25, 0], [-0.33, 0.42, 0]];
    k.D(0xe2c391, horn(p, 0.125, 0.012, 16, 10));
    const c = curve(p);
    [[0.0, 0.13], [0.3, 0.1], [0.62, 0.062]].forEach(q => {
      const o = c.getPointAt(q[0]), t = c.getTangentAt(q[0]);
      k.M(GOLD, ring(q[1], 0.015, 16, 5), [o.x, o.y, 0], [0, PI / 2, Math.atan2(t.y, t.x), 'ZYX']);
    });
    const t0 = c.getTangentAt(0);
    k.D(0xfff6dc, ball(0.115, 10, 6), [0.24, 0.52, 0], [0, 0, Math.atan2(t0.y, t0.x) + PI / 2], [1, 0.45, 1]);
    k.D(0xfff6dc, ball(0.05, 7, 5), [0.29, 0.55, 0.05]).D(0xfff6dc, ball(0.045, 7, 5), [0.19, 0.58, 0.04]);
    k.M(GOLD, ball(0.026, 7, 5), [-0.335, 0.43, 0]);
    k.D(0x6e2f24, box(0.36, 0.05, 0.24), [0, 0.025, 0]);
    [-0.12, 0.1].forEach(x => { [-1, 1].forEach(s => k.D(WOOD, box(0.03, 0.25, 0.03), [x, 0.14, s * 0.06], [s * 0.35, 0, 0])); });
  });
  add(1, 'karmos_serleg', 'Karmos Serleg', 'Ha tetszel neki, visszakoccint.', 0.66, k => {
    k.M(0x6f7f8e, lathe([[0.16, 0], [0.16, 0.025], [0.06, 0.06], [0.04, 0.17], [0.075, 0.21], [0, 0.23]], 8));
    k.G(0x12b886, 0.3, lathe([[0, 0.2], [0.1, 0.23], [0.165, 0.34], [0.15, 0.46], [0.175, 0.55], [0.155, 0.55], [0.13, 0.46], [0, 0.44]], 9));
    around(4, (a, i, x, z) => {
      const P = (r, y) => [x * r, y, z * r];
      k.M(SILVER, horn([P(0.05, 0.2), P(0.15, 0.24), P(0.205, 0.35), P(0.175, 0.45)], 0.034, 0.02, 8, 6));
      k.D(0x241d2c, horn([P(0.18, 0.44), P(0.165, 0.5), P(0.125, 0.55)], 0.024, 0.003, 4, 6));
      k.M(SILVER, ball(0.034, 7, 5), P(0.207, 0.35));
      k.M(SILVER, horn([P(0.1, 0.03), P(0.17, 0.045), P(0.21, 0.0)], 0.03, 0.006, 5, 5));
    }, PI / 4);
  });
  add(1, 'habos_korso', 'Habos Huba Korsója', 'A hab örök, a sört valaki mindig megissza.', 0.58, k => {
    around(12, (a, i, x, z) => k.D(i % 2 ? 0x9a6232 : 0x83502a, box(0.106, 0.4, 0.035), [x * 0.18, 0.22, z * 0.18], [0, a, 0]));
    k.D(DARKWOOD, cyl(0.18, 0.19, 0.03, 12), [0, 0.015, 0]);
    [0.08, 0.35].forEach(y => k.M(0x8b98a5, lathe([[0.207, 0], [0.213, 0.005], [0.213, 0.04], [0.207, 0.045]], 12), [0, y, 0], [0, PI / 12, 0]));
    k.D(WOOD, tube([[0.19, 0.36, 0], [0.33, 0.37, 0], [0.36, 0.23, 0], [0.31, 0.1, 0], [0.19, 0.1, 0]], 0.028, 12, 6));
    const f = 0xfff4d8;
    k.D(f, ball(0.17, 12, 6), [0, 0.42, 0], null, [1, 0.45, 1]);
    around(7, (a, i, x, z) => k.D(f, ball(0.07 + (i % 3) * 0.012, 8, 5), [x * 0.13, 0.44, z * 0.13]));
    k.D(f, ball(0.095, 9, 6), [0.01, 0.5, 0]);
    k.D(f, horn([[-0.09, 0.44, 0.17], [-0.095, 0.37, 0.21], [-0.095, 0.27, 0.21]], 0.034, 0.024, 5, 6)).D(f, ball(0.03, 7, 5), [-0.095, 0.26, 0.21]);
  });
  add(1, 'orias_csesze', 'Óriásnagyi Csészéje', 'Két cukorral kérte, a két cukor most is ott van.', 0.47, k => {
    const china = 0xfdf6ee, blue = 0x3a6fd0;
    k.D(china, lathe([[0, 0], [0.14, 0.0], [0.35, 0.05], [0.35, 0.065], [0.14, 0.03], [0, 0.03]], 16));
    k.D(blue, S(new THREE.TorusGeometry(0.342, 0.01, 4, 16)), [0, 0.06, 0], [PI / 2, 0, 0]);
    k.D(china, lathe([[0.1, 0.03], [0.11, 0.06], [0.19, 0.12], [0.235, 0.24], [0.27, 0.36], [0.25, 0.36], [0.22, 0.31], [0, 0.31]], 18));
    k.D(blue, S(new THREE.TorusGeometry(0.262, 0.012, 4, 18)), [0, 0.36, 0], [PI / 2, 0, 0]);
    k.D(0xa85a22, cyl(0.232, 0.232, 0.01, 18), [0, 0.325, 0]);
    k.D(china, tube([[0.235, 0.31, 0], [0.36, 0.33, 0], [0.37, 0.21, 0], [0.21, 0.14, 0]], 0.02, 9, 5));
    around(5, (a, i, x, z) => {
      k.at([x * 0.24, 0.225, z * 0.24], [0, a, 0], 1, () => {
        around(5, (b, j, u, w) => k.D(0xe85a7a, oct(0.026), [u * 0.034, w * 0.034, 0], null, [1, 1, 0.5]));
        k.D(0xffd24a, ico(0.018), [0, 0, 0.006]);
      });
    });
    k.D(0xffffff, box(0.07, 0.07, 0.07), [-0.2, 0.09, 0.17], [0, 0.5, 0]).D(0xffffff, box(0.07, 0.07, 0.07), [-0.11, 0.09, 0.25], [0, 0.1, 0]);
    k.M(SILVER, tube([[0.1, 0.32, 0.05], [0.16, 0.42, 0.08], [0.22, 0.52, 0.09]], 0.012, 6)).M(SILVER, ball(0.03, 7, 5), [0.225, 0.53, 0.09]);
  });

  /* 2 – Könyvek */
  add(2, 'harapos_lexikon', 'Harapós Lexikon, A–Hamm', 'Olvasás előtt etetni kell, lehetőleg nem ujjal.', 0.56, k => {
    const red = 0xb02a35, teeth = (y, dir) => { for (let i = 0; i < 7; i++) k.D(0xfffbe8, cone(0.034, 0.085, 4), [(i - 3) * 0.075, y, 0.185], [dir > 0 ? 0 : PI, 0, 0]); };
    k.D(red, box(0.6, 0.03, 0.44), [0, 0.015, 0]);
    k.D(PAPER, box(0.55, 0.09, 0.39), [0, 0.075, 0]);
    teeth(0.155, 1);
    k.D(0x7d1a28, box(0.6, 0.2, 0.04), [0, 0.1, -0.22]);
    k.at([0, 0.17, -0.21], [-0.62, 0, 0], 1, () => {
      k.D(PAPER, box(0.55, 0.08, 0.38), [0, 0.04, 0.2]);
      k.D(red, box(0.6, 0.035, 0.44), [0, 0.095, 0.21]);
      k.at([0, 0, 0.2], null, 1, () => teeth(-0.035, -1));
      [-1, 1].forEach(s => {
        k.D(0xfff7c9, ball(0.075, 10, 7), [s * 0.14, 0.15, 0.3]);
        k.D(0x1b1420, ball(0.036, 8, 5), [s * 0.13, 0.165, 0.355], null, [0.6, 1.2, 1]);
        k.D(0x7d1a28, box(0.17, 0.035, 0.05), [s * 0.14, 0.225, 0.31], [0, 0, s * 0.4]);
        k.M(GOLD, box(0.07, 0.05, 0.07), [s * 0.275, 0.095, 0.405]);
      });
    });
    k.D(0xe8607a, ribbon([[-0.1, 0.13], [0.12, 0.15], [0.25, 0.12], [0.28, 0.03]], 0.13, 8), [0.03, 0, 0]);
  });
  add(2, 'lovag_szakacskonyv', 'Lovag Nyárson: 99 Recept', 'A századik recept elszaladt.', 0.66, k => {
    k.at([0, 0, 0], [-0.08, 0, 0], 1, () => {
      book(k, 0.48, 0.62, 0.13, 0xe0781f, 0x9c4512);
      corners(k, 0.48, 0.62, 0.069, GOLD, 0.09);
      const z = 0.075;
      k.D(0xfff0cf, cyl(0.155, 0.155, 0.012, 18), [0.01, 0.33, z - 0.004], [PI / 2, 0, 0]);
      // helmet on a plate, fork and knife
      k.M(0x8fa3b5, S(new THREE.SphereGeometry(0.085, 12, 6, 0, 2 * PI, 0, PI / 2)), [0.01, 0.34, z], null, [1, 1.15, 0.6]);
      k.M(0x8fa3b5, box(0.17, 0.09, 0.09), [0.01, 0.3, z]);
      k.D(0x1c1a22, box(0.13, 0.022, 0.01), [0.01, 0.335, z + 0.052]);
      [-1, 0, 1].forEach(i => k.D(0x1c1a22, box(0.012, 0.045, 0.01), [0.01 + i * 0.035, 0.285, z + 0.042]));
      k.D(0xd6283a, horn([[0.01, 0.43, z], [0.06, 0.48, z], [0.12, 0.45, z]], 0.026, 0.006, 6, 5));
      k.M(SILVER, box(0.018, 0.26, 0.014), [-0.18, 0.3, z]);
      [-1, 0, 1].forEach(i => k.M(SILVER, box(0.01, 0.09, 0.012), [-0.18 + i * 0.02, 0.45, z]));
      k.M(SILVER, box(0.058, 0.018, 0.012), [-0.18, 0.41, z]);
      k.M(SILVER, ext([[-0.018, 0], [0.012, 0], [0.018, 0.2], [-0.018, 0.27]], 0.012), [0.2, 0.25, z]).D(INK, box(0.026, 0.1, 0.018), [0.196, 0.2, z]);
    });
    k.D(DARKWOOD, box(0.4, 0.04, 0.24), [0, 0.0, 0]);
  });
  add(2, 'beszelo_kronika', 'A Magától Beszélő Krónika', 'Minden mondatot úgy kezd: „Az én időmben…”', 0.64, k => {
    k.D(WOOD, cyl(0.16, 0.2, 0.05, 8), [0, 0.025, 0]).D(WOOD, cyl(0.035, 0.05, 0.26, 6), [0, 0.17, 0]);
    k.at([0, 0.33, 0], [0.75, 0, 0], 1, () => {
      k.D(DARKWOOD, box(0.5, 0.03, 0.36), [0, -0.02, 0]);
      k.D(0x23408f, box(0.66, 0.024, 0.42), [0, 0.01, 0]);
      const page = [[0, 0.02]]; for (let i = 0; i <= 6; i++) page.push([0.31 * i / 6, 0.035 + 0.055 * sin(PI * Math.pow(i / 6, 0.6))]); page.push([0.31, 0.02]);
      [1, -1].forEach(s => {
        k.D(PAPER, ext(page, 0.38), null, null, [s, 1, 1]);
        for (let i = 0; i < 6; i++) k.D(0x6d5a8c, box(0.17 - (i % 3) * 0.03, 0.004, 0.012), [s * 0.17, 0.094, -0.12 + i * 0.045], [0, 0, -s * 0.1]);
        [-1, 1].forEach(q => k.M(GOLD, box(0.05, 0.03, 0.05), [s * 0.312, 0.01, q * 0.19]));
      });
      k.D(0xd6283a, box(0.025, 0.006, 0.3), [0, 0.045, 0.12]);
    });
    // letters escaping from the page
    const c = 0x22c4f5;
    k.G(c, 0.6, ext(star(4, 0.05, 0.018), 0.012), [0, 0.6, -0.02]);
    k.G(c, 0.6, ring(0.032, 0.01, 10, 4), [-0.16, 0.56, 0.0]);
    k.G(c, 0.6, box(0.014, 0.08, 0.012), [0.15, 0.57, 0]).G(c, 0.9, box(0.055, 0.013, 0.012), [0.15, 0.6, 0]).G(c, 0.9, box(0.045, 0.013, 0.012), [0.15, 0.565, 0], [0, 0, 0.5]);
    k.G(c, 0.6, oct(0.018), [-0.07, 0.66, 0]).G(c, 0.9, oct(0.014), [0.08, 0.68, 0]).G(c, 0.9, oct(0.014), [-0.23, 0.63, 0]);
  });
  add(2, 'felbehagyott_trilogia', 'Félbehagyott Trilógia', 'A harmadik kötet végén ennyi áll: „folyt. köv.”', 0.66, k => {
    const lying = (y, w, h, c, r, d) => k.at([0, y, 0], [0, r, 0], 1, () => {
      k.D(c, box(w, 0.018, d), [0, 0.009, 0]).D(c, box(w, 0.018, d), [0, h - 0.009, 0]).D(c, box(w, h, 0.02), [0, h / 2, d / 2]);
      k.D(PAPER, box(w - 0.03, h - 0.03, d - 0.02), [0, h / 2, -0.01]);
      [-0.36, 0.36].forEach(q => k.M(GOLD, box(0.02, h + 0.004, 0.012), [q * w, h / 2, d / 2 + 0.008]));
      k.M(GOLD, box(w * 0.4, 0.03, 0.008), [0, h / 2, d / 2 + 0.01]);
    });
    lying(0, 0.62, 0.13, 0x1f7a5c, 0.05, 0.4); lying(0.13, 0.56, 0.11, 0xd1a02a, -0.12, 0.38); lying(0.24, 0.5, 0.12, 0x8a2f7a, 0.14, 0.34);
    k.M(BRASS, lathe([[0, 0], [0.09, 0], [0.1, 0.025], [0.04, 0.02], [0.035, 0.03], [0, 0.03]], 10), [0.08, 0.36, 0]);
    k.D(0xfff2d6, cyl(0.034, 0.038, 0.13, 8), [0.08, 0.45, 0]);
    k.D(0xfff2d6, ball(0.018, 6, 4), [0.05, 0.47, 0.028], null, [1, 2, 1]);
    k.G(0xff8a12, 0.9, lathe([[0, 0], [0.024, 0.03], [0.014, 0.065], [0, 0.1]], 6), [0.08, 0.525, 0]);
    k.D(0xfbfbf2, tube([[-0.12, 0.37, 0.05], [-0.17, 0.5, 0.0], [-0.22, 0.63, -0.03]], 0.005, 4, 4)); // quill
    k.D(0x3b9ad6, ext([[0, 0], [0.045, 0.06], [0.05, 0.16], [0, 0.24], [-0.03, 0.14], [-0.03, 0.05]], 0.006), [-0.16, 0.46, 0], [0, 0, 0.38]);
  });
  add(2, 'vegtelen_lista', 'A Végtelen Bevásárlólista', 'Az első tétel: „toll, hogy folytatni tudjam”.', 0.66, k => {
    k.D(DARKWOOD, box(0.6, 0.04, 0.26), [0, 0.02, -0.04]);
    [-1, 1].forEach(s => { k.D(WOOD, box(0.045, 0.6, 0.06), [s * 0.265, 0.32, -0.08]); k.M(GOLD, ball(0.045, 8, 6), [s * 0.3, 0.58, -0.08]); });
    k.D(0xe6cf98, cyl(0.075, 0.075, 0.44, 12), [0, 0.58, -0.08], [0, 0, PI / 2]);
    k.D(0xb38a4d, cyl(0.03, 0.03, 0.56, 8), [0, 0.58, -0.08], [0, 0, PI / 2]);
    k.D(PAPER, ribbon([[-0.03, 0.635], [0.0, 0.57], [0.0, 0.4], [0.01, 0.2], [0.08, 0.07], [0.2, 0.05], [0.29, 0.09], [0.28, 0.17], [0.21, 0.16], [0.21, 0.11]], 0.4, 30));
    for (let i = 0; i < 7; i++) {
      const y = 0.52 - i * 0.052, w = [0.2, 0.14, 0.23, 0.17, 0.21, 0.12, 0.19][i];
      k.D(INK, box(w, 0.014, 0.008), [-0.09 + w / 2, y, 0.009]);
      if (i < 3) k.D(0xd6283a, box(0.012, 0.045, 0.008), [-0.13, y + 0.005, 0.009], [0, 0, -0.7]).D(0xd6283a, box(0.01, 0.025, 0.008), [-0.15, y, 0.009], [0, 0, 0.7]);
      else k.D(INK, box(0.026, 0.026, 0.008), [-0.14, y, 0.009]);
    }
  });
  add(2, 'tilos_konyv', 'Tilos Kinyitni!', 'Hátul apró betűvel: „Na jó, egyszer szabad.”', 0.66, k => {
    book(k, 0.46, 0.64, 0.17, 0x4a2f78, 0x35205a);
    corners(k, 0.46, 0.64, 0.088, 0x8b98a5, 0.09);
    const link = (x, y, z, r, i) => k.M(0x9aa7b4, new THREE.TorusGeometry(0.03, 0.0095, 3, 7), [x, y, z], [i % 2 ? 1.0 : 0, 0, r], [1.35, 0.85, 1]);
    for (let i = 0; i < 9; i++) { const u = (i - 4) / 4; link(u * 0.225, 0.32 + u * 0.24, 0.105, 0.82, i); if (i !== 4) link(u * 0.225, 0.32 - u * 0.24, 0.105, -0.82, i); }
    k.M(GOLD, box(0.17, 0.14, 0.05), [0, 0.3, 0.125]);
    k.M(SILVER, tube([[-0.055, 0.36, 0.125], [-0.055, 0.44, 0.125], [0, 0.475, 0.125], [0.055, 0.44, 0.125], [0.055, 0.36, 0.125]], 0.016, 10));
    k.G(0xb44dff, 1.1, cyl(0.022, 0.022, 0.01, 8), [0, 0.315, 0.152], [PI / 2, 0, 0]).G(0xb44dff, 1.1, box(0.018, 0.055, 0.01), [0, 0.28, 0.152]);
    k.G(0xb44dff, 1.1, box(0.008, 0.57, 0.12), [0.213, 0.32, 0]); // light leaking between the pages
    k.G(0xb44dff, 1.1, box(0.39, 0.008, 0.11), [0, 0.622, 0]);
  });

  /* 3 – Fegyverek */
  add(3, 'sajtkard', 'Sajtba Szorult Kard', 'Aki kihúzza, király lesz, vagy legalább jóllakik.', 0.84, k => {
    k.D(0xc98b45, cyl(0.29, 0.3, 0.03, 14), [0, 0.015, 0]);
    const c = 0xffb30f;
    k.at([-0.03, 0.03, 0.02], [0, 0.35, 0], 1, () => {
      const w = [[0, -0.21]]; for (let i = 0; i <= 8; i++) { const a = -0.62 + i / 8 * 1.24; w.push([sin(a) * 0.42, -0.21 + cos(a) * 0.42]); }
      k.at(null, [0, 0, 0], 1, () => k.D(c, ext(w, 0.2), [0, 0.1, 0], [PI / 2, 0, 0]));
      const back = 0.215;
      [[-0.12, 0.13, 0.035], [0.02, 0.07, 0.045], [0.11, 0.145, 0.03], [-0.03, 0.155, 0.022], [-0.17, 0.05, 0.02], [0.17, 0.06, 0.022]].forEach(q => k.D(0xc87a08, cyl(q[2], q[2], 0.012, 9), [q[0], q[1], back - 0.215 + Math.sqrt(0.1764 - q[0] * q[0]) - 0.21 + 0.003], [PI / 2, 0, -q[0] * 2.4]));
      k.D(0xc87a08, cyl(0.03, 0.03, 0.01, 9), [-0.09, 0.2, 0.08]).D(0xc87a08, cyl(0.02, 0.02, 0.01, 9), [0.12, 0.2, 0.12]);
    });
    k.at([0.0, 0.2, 0.04], [0, 0, -0.13], 1, () => {
      k.M(0xdfeaf2, new THREE.CylinderGeometry(0.06, 0.06, 0.36, 4), [0, 0.13, 0], null, [1, 1, 0.3]);
      k.M(GOLD, ext([[-0.17, 0.02], [-0.15, -0.03], [0, -0.01], [0.15, -0.03], [0.17, 0.02], [0.14, 0.03], [0, 0.035], [-0.14, 0.03]], 0.05, 0.006), [0, 0.32, 0]);
      k.D(0x2f5fb8, cyl(0.026, 0.03, 0.17, 7), [0, 0.43, 0]);
      [0.38, 0.43, 0.48].forEach(y => k.M(GOLD, ring(0.029, 0.007, 8, 4), [0, y, 0], [PI / 2, 0, 0]));
      k.M(GOLD, ball(0.05, 8, 6), [0, 0.55, 0]);
      k.G(0xe8243c, 0.35, oct(0.03), [0, 0.33, 0.035], null, [1, 1, 0.6]);
    });
  });
  add(3, 'etelka_fejsze', 'Etelka, a Kétélű Fejsze', 'Etelkának mindenről két éles véleménye van.', 0.84, k => {
    stand(k, 0.16);
    k.D(0x6a3d22, cyl(0.026, 0.032, 0.72, 7), [0, 0.44, 0]);
    [0.17, 0.21, 0.25, 0.29].forEach(y => k.D(0x8f2f6a, cyl(0.037, 0.037, 0.022, 7), [0, y, 0]));
    const b = new THREE.Shape();
    b.moveTo(0.03, 0.07); b.quadraticCurveTo(0.12, 0.09, 0.2, 0.2); b.quadraticCurveTo(0.36, 0, 0.2, -0.2); b.quadraticCurveTo(0.12, -0.09, 0.03, -0.07);
    const e = new THREE.Shape();
    e.moveTo(0.19, 0.215); e.quadraticCurveTo(0.41, 0, 0.19, -0.215); e.quadraticCurveTo(0.32, 0, 0.19, 0.215);
    [1, -1].forEach(s => {
      k.M(0xa878ee, ext(b, 0.03, 0.008), [0, 0.64, 0], null, [s, 1, 1]);
      k.M(0xe9f2f8, ext(e, 0.05, 0.004, 7), [0, 0.64, 0], null, [s, 1, 1]);
      k.M(GOLD, ext(star(4, 0.045, 0.018), 0.05), [s * 0.17, 0.64, 0]);
    });
    k.M(GOLD, box(0.085, 0.17, 0.085), [0, 0.64, 0]);
    k.G(0xff5fb0, 0.5, oct(0.04), [0, 0.64, 0.045], null, [1, 1.3, 0.7]);
    k.M(SILVER, cone(0.034, 0.13, 6), [0, 0.86, 0]);
  });
  add(3, 'csirkepajzs', 'A Gyáva Lovag Pajzsa', 'Elölről bátor, hátulról már messze jár.', 0.74, k => {
    k.D(DARKWOOD, box(0.4, 0.04, 0.26), [0, 0.02, -0.04]);
    [-1, 1].forEach(s => k.D(WOOD, box(0.035, 0.56, 0.03), [s * 0.12, 0.28, -0.11], [0.3, 0, 0]));
    k.D(WOOD, box(0.32, 0.04, 0.05), [0, 0.055, 0.045]);
    const kite = q => { const s = new THREE.Shape(); s.moveTo(-0.29 * q, 0.27 * q); s.quadraticCurveTo(0, 0.4 * q, 0.29 * q, 0.27 * q); s.bezierCurveTo(0.31 * q, -0.05 * q, 0.18 * q, -0.27 * q, 0, -0.38 * q); s.bezierCurveTo(-0.18 * q, -0.27 * q, -0.31 * q, -0.05 * q, -0.29 * q, 0.27 * q); return s; };
    k.at([0, 0.42, 0], [-0.14, 0, 0], 1, () => {
      k.M(0xb9c6d2, ext(kite(1), 0.03, 0.014)); k.D(0x2b62b8, ext(kite(0.87), 0.03, 0.006), [0, 0, 0.022]);
      // the hen
      const z = 0.05, w = 0xfff8ea;
      k.D(w, ext([[-0.14, 0.13], [-0.1, 0.05], [0, 0.03], [0.045, 0.13], [0.09, 0.17], [0.125, 0.13], [0.12, 0.02], [0.07, -0.08], [-0.03, -0.1], [-0.11, -0.04], [-0.16, 0.05]], 0.02, 0.008), [0, 0.02, z]);
      k.D(0xe9d9b6, ext([[-0.08, 0.01], [0.03, 0.02], [0.02, -0.04], [-0.04, -0.05]], 0.012, 0.004), [0, 0.02, z + 0.02]);
      k.D(0xe0303c, ext([[0.05, 0.17], [0.05, 0.215], [0.075, 0.195], [0.09, 0.225], [0.105, 0.195], [0.13, 0.2], [0.12, 0.155]], 0.022), [0, 0.02, z]);
      k.D(0xff9d1f, ext([[0.125, 0.15], [0.18, 0.125], [0.125, 0.105]], 0.022), [0, 0.02, z]);
      k.D(0x1b1420, ball(0.013, 6, 5), [0.092, 0.16, z + 0.02]);
      [-0.03, 0.03].forEach(x => k.D(0xff9d1f, box(0.014, 0.09, 0.014), [x + 0.02, -0.12, z]).D(0xff9d1f, box(0.05, 0.014, 0.014), [x + 0.03, -0.165, z]));
      [[-0.25, 0.25], [0.25, 0.25], [-0.235, 0.02], [0.235, 0.02], [0, -0.34], [0, 0.31]].forEach(q => k.M(GOLD, ball(0.019, 6, 4), [q[0], q[1], 0.03]));
    });
  });
  add(3, 'joreggelt_buzogany', 'Jó Reggelt Buzogány', 'Egyetlen koppintás, és garantáltan nem alszol vissza.', 0.8, k => {
    stand(k, 0.16);
    k.D(0x8a2f22, cyl(0.03, 0.036, 0.3, 8), [0, 0.24, 0]);
    [0.14, 0.2, 0.26, 0.32].forEach(y => k.D(0xe0b070, cyl(0.039, 0.039, 0.018, 8), [0, y, 0], [0.18, 0, 0.18]));
    k.M(GOLD, lathe([[0, 0], [0.065, 0.01], [0.065, 0.03], [0.03, 0.05], [0.03, 0.12], [0.07, 0.15], [0, 0.17]], 8), [0, 0.38, 0]);
    k.M(0x7f8da0, new THREE.IcosahedronGeometry(0.155, 1), [0, 0.67, 0]);
    const d = new THREE.IcosahedronGeometry(1, 0).attributes.position, seen = {}, q = new THREE.Quaternion(), e = new THREE.Euler(), up = new THREE.Vector3(0, 1, 0);
    for (let i = 0; i < d.count; i++) {
      const v = new THREE.Vector3().fromBufferAttribute(d, i).normalize(), key = v.toArray().map(x => x.toFixed(2)).join();
      if (seen[key] || v.y < -0.95) continue; seen[key] = 1;
      e.setFromQuaternion(q.setFromUnitVectors(up, v));
      k.M(GOLD, cone(0.042, 0.12, 6), [v.x * 0.195, 0.67 + v.y * 0.195, v.z * 0.195], [e.x, e.y, e.z]);
      k.M(0x8b98a5, cyl(0.048, 0.055, 0.02, 6), [v.x * 0.14, 0.67 + v.y * 0.14, v.z * 0.14], [e.x, e.y, e.z]);
    }
  });
  add(3, 'kancsal_ij', 'Kancsal Kelemen Íja', 'Mindig célba talál, csak sosem abba, amelyikbe kéne.', 0.84, k => {
    stand(k, 0.17);
    k.M(BRASS, cyl(0.014, 0.018, 0.2, 6), [-0.1, 0.18, 0]);
    k.at([0, 0.47, 0], null, 1, () => {
      const g = 0x3f9a4c;
      [1, -1].forEach(s => {
        k.D(g, horn([[-0.14, 0, 0], [-0.13, s * 0.13, 0], [-0.03, s * 0.27, 0], [0.08, s * 0.34, 0], [0.09, s * 0.385, 0], [0.05, s * 0.395, 0]], 0.03, 0.012, 14, 6));
        k.M(GOLD, ring(0.028, 0.01, 8, 4), [-0.122, s * 0.15, 0], [PI / 2, 0.2 * s, 0]);
        k.D(0x7cc95a, ext([[0, 0], [0.05, 0.02], [0.09, 0], [0.05, -0.025]], 0.01), [-0.05, s * 0.26, 0.01], [0, 0, s * 0.3 + 2.4]);
        k.D(0xfff2d6, tube([[0.075, s * 0.35, 0], [0.12, s * 0.17, 0], [0.165, 0, 0]], 0.005, 3, 4));
      });
      k.D(0x7a3b1e, cyl(0.036, 0.036, 0.13, 8), [-0.142, 0, 0]);
      // an arrow that was bent on principle
      k.D(0xe8c48a, tube([[0.17, 0, 0], [0.04, 0, 0], [-0.03, 0.055, 0.03], [-0.1, -0.035, 0.05], [-0.18, 0.03, 0.04], [-0.29, 0.03, 0.02]], 0.011, 20, 5));
      k.M(STEEL, cone(0.036, 0.1, 4), [-0.33, 0.03, 0.015], [0, 0, PI / 2]);
      [0.5, -0.5].forEach(r => k.D(0xe0303c, ext([[0, 0], [0.09, 0], [0.12, 0.05], [0.03, 0.05]], 0.008), [0.08, 0, 0], [r > 0 ? 0 : PI, 0, 0]));
    });
  });
  add(3, 'csipos_tor', 'A Csípős Tőr', 'Vágás után kérjük, ne dörzsölje meg a szemét.', 0.82, k => {
    stand(k, 0.17);
    const L = [], Q = [], n = 9;
    for (let i = 0; i <= n; i++) { const u = i / n, y = u * 0.42, m = sin(u * 10) * 0.028 * (0.4 + u), w = 0.062 * Math.pow(1 - u, 0.55); L.push([m - w, y]); if (i < n) Q.unshift([m + w, y]); }
    k.at([0, 0.5, 0], [0, 0, 0], 1, () => {
      k.G(0xff4a08, 0.55, ext(L.concat(Q), 0.022, 0.006), [0, 0.02, 0]);
      const inner = L.concat(Q).map(p => [p[0] * 0.5, p[1] * 0.78]);
      k.G(0xffb81c, 0.7, ext(inner, 0.044), [0, 0.03, 0]);
      k.M(0x6b7080, ext([[-0.15, 0.05], [-0.13, -0.02], [0, -0.035], [0.13, -0.02], [0.15, 0.05], [0.08, 0.02], [0, 0.03], [-0.08, 0.02]], 0.05, 0.008));
      k.M(GOLD, ball(0.03, 8, 5), [0, 0, 0.034]);
    });
    // chilli hilt, hanging from its green cap
    k.D(0xd81e2c, horn([[0, 0.47, 0], [0.012, 0.36, 0], [0, 0.25, 0], [-0.05, 0.16, 0]], 0.055, 0.012, 12, 8));
    k.D(0x3f9a3c, lathe([[0.075, -0.05], [0.062, 0.0], [0, 0.02]], 6), [0, 0.465, 0]);
    k.M(BRASS, ring(0.057, 0.012, 14, 5), [0.005, 0.31, 0], [PI / 2, 0, 0]);
    [-1, 1].forEach(s => k.M(BRASS, tube([[s * 0.056, 0.31, 0], [s * 0.12, 0.27, 0], [s * 0.12, 0.07, 0]], 0.014, 8, 5)));
  });

  /* 4 – Drágakövek */
  add(4, 'morgo_koszive', 'Morgó Pót-Kőszíve', 'Egyszer megrepedt, azóta csak halkan dorombol.', 0.66, k => {
    k.M(GOLD, lathe([[0.17, 0], [0.17, 0.03], [0.07, 0.06], [0.04, 0.12], [0.08, 0.17], [0, 0.17]], 10));
    [-1, 1].forEach(s => k.M(GOLD, horn([[s * 0.04, 0.14, 0], [s * 0.14, 0.2, 0.03], [s * 0.19, 0.32, 0.05]], 0.026, 0.01, 6, 5)));
    k.at([0, 0.42, 0], [0, 0, 0.06], 1, () => {
      k.G(0xe0122e, 0.3, ext(heart(0.2), 0.07, 0.055, 4));
      k.G(0xff5468, 0.45, ext(heart(0.13), 0.02, 0.02, 3), [0, 0.01, 0.092]);
      [0.7, -0.7].forEach((r, i) => k.D(0xf3d3a2, box(0.17, 0.05, 0.012), [0.11, 0.1, 0.118 + i * 0.006], [0, 0, r]));
      k.D(0xe0b47e, box(0.05, 0.05, 0.012), [0.11, 0.1, 0.129], [0, 0, 0.7]);
    });
  });
  add(4, 'irigyseg_smaragd', 'Az Irigység Smaragdja', 'Zöld lett, amikor meglátta a szomszéd rubint.', 0.74, k => {
    const o = (w, h, c) => [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
    k.M(0x59636f, box(0.36, 0.05, 0.24), [0, 0.025, 0]).M(SILVER, box(0.26, 0.05, 0.17), [0, 0.07, 0]);
    k.at([0, 0.42, 0], [-0.08, 0, 0], 1, () => {
      k.G(0x0c8f4c, 0.3, ext(o(0.17, 0.25, 0.07), 0.05, 0.05));
      k.G(0x1fc46c, 0.4, ext(o(0.125, 0.205, 0.05), 0.1, 0.03));
      k.G(0x6ff2a4, 0.4, ext(o(0.08, 0.16, 0.035), 0.16, 0.012));
      [-1, 1].forEach(s => {
        k.M(SILVER, horn([[s * 0.06, -0.34, 0], [s * 0.2, -0.28, 0.02], [s * 0.245, -0.16, 0.05], [s * 0.19, -0.1, 0.085]], 0.026, 0.012, 8, 6));
        k.M(SILVER, horn([[s * 0.22, -0.2, -0.05], [s * 0.255, 0.05, -0.02], [s * 0.225, 0.2, 0.04], [s * 0.15, 0.22, 0.08]], 0.02, 0.01, 10, 6));
      });
      k.M(SILVER, cone(0.04, 0.09, 5), [0, 0.33, 0]);
    });
  });
  add(4, 'ametiszt_barlang', 'Zsebbarlang Ametisztből', 'Apró denevért is adunk hozzá, ha jól viselkedsz.', 0.6, k => {
    k.at([0, 0.27, 0], [-0.25, 0, 0], 1, () => {
      const g = new THREE.SphereGeometry(0.3, 14, 6, 0, 2 * PI, 0, PI / 2), P = g.attributes.position;
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i), z = P.getZ(i), f = 1 + 0.07 * sin(x * 23 + 1) * cos(z * 19) + 0.05 * sin(y * 31 + z * 11);
        P.setXYZ(i, x * f, y * f * 0.8, z * f);
      }
      g.rotateX(-PI / 2); // dome towards the back
      k.D(0x6d6a72, g);
      k.D(0xe9dcf2, new THREE.TorusGeometry(0.272, 0.035, 5, 14), [0, 0, 0.005]);
      k.D(0x6d6a72, new THREE.TorusGeometry(0.31, 0.034, 5, 14), [0, 0, -0.02]);
      k.G(0x6a26b8, 0.35, cyl(0.25, 0.25, 0.02, 14), [0, 0, -0.02], [PI / 2, 0, 0]);
      const cr = (x, y, h, r, i) => k.G(i % 3 ? 0x9b4dea : 0xd29bff, i % 3 ? 0.35 : 0.45, lathe([[r, 0], [r, h * 0.7], [0, h]], 6), [x, y, -0.03], [PI / 2 - y * 2.2 + 0.1, 0, -x * 2.2]);
      cr(0, 0, 0.3, 0.055, 0);
      around(6, (a, i, x, y) => cr(x * 0.1, y * 0.1, 0.2 + (i % 2) * 0.05, 0.042, i + 1));
      around(11, (a, i, x, y) => cr(x * 0.2, y * 0.2, 0.1 + (i % 3) * 0.035, 0.036, i), 0.2);
    });
    [[-0.2, 0.05, 0.06], [0.21, 0.045, 0.02], [0.02, 0.04, 0.14]].forEach((q, i) => k.D(0x57545c, ico(0.075), [q[0], q[1] - 0.02, q[2]], [i, i * 2, 0]));
  });
  add(4, 'gyanus_gyemant', 'Gyanúsan Nagy Gyémánt', 'A becsüs ránézett, elsápadt, majd hazament.', 0.6, k => {
    cushion(k, 0x2a2236, 0.3);
    k.at([0, 0.115, 0], [0.12, 0.2, -0.08], 1, () => {
      const d = lathe([[0, 0], [0.27, 0.27], [0.27, 0.295], [0.17, 0.4], [0, 0.4]], 8);
      k.G(0xc4ecff, 0.18, d);
      around(8, (a, i, x, z) => { // painted sparkle facets
        k.G(0xffffff, 0.55, ext([[-0.05, 0], [0.05, 0], [0, 0.085]], 0.004), [x * 0.24, 0.313, z * 0.24], [-0.72, a, 0, 'YXZ'], 1);
        if (i % 2) k.G(0x6fb6ff, 0.35, ext([[-0.055, 0.32], [0, 0.06], [0.055, 0.32]], 0.004), [x * 0.004, -0.004, z * 0.004], [0.745, a, 0, 'YXZ'], 1);
      }, PI / 8);
    });
    k.G(0xffffff, 0.55, ext(star(4, 0.07, 0.014), 0.006), [0.2, 0.52, 0.1]).G(0xffffff, 0.55, ext(star(4, 0.045, 0.01), 0.006), [-0.24, 0.45, 0.12]);
    k.D(0xc9a36a, tube([[0.18, 0.4, 0.16], [0.24, 0.3, 0.24], [0.25, 0.2, 0.26]], 0.004, 5, 3));
    k.at([0.25, 0.14, 0.27], [-0.25, 0.1, 0.15], 1, () => {
      k.D(0xffe08a, ext([[-0.055, -0.07], [0.055, -0.07], [0.055, 0.04], [0, 0.08], [-0.055, 0.04]], 0.01));
      k.D(0xc22a35, box(0.014, 0.05, 0.006), [0, 0.01, 0.007]).D(0xc22a35, box(0.016, 0.016, 0.006), [0, -0.04, 0.007]);
    });
  });
  add(4, 'borostyan_bela', 'Borostyán Béla', 'Ötvenmillió éve csak egy percre ugrott be.', 0.7, k => {
    k.D(0x3d5a3a, cyl(0.19, 0.22, 0.05, 9), [0, 0.025, 0]).M(BRASS, lathe([[0.15, 0], [0.16, 0.03], [0.1, 0.06], [0.12, 0.09], [0, 0.09]], 10), [0, 0.05, 0]);
    const drop = f => { const p = []; for (let i = 0; i <= 8; i++) { const u = i / 8; p.push([f * 0.235 * Math.pow(sin(PI * Math.pow(u, 0.72)), 0.85), u * 0.53]); } return lathe(p, 10); };
    const a = mat('amber', { color: 0xff8a08, emissive: 0xff6a00, emissiveIntensity: 0.6, metalness: 0.1, roughness: 0.1, transparent: true, opacity: 0.3, depthWrite: false });
    k.at([0, 0.11, 0], null, 1, () => {
      k.put(a, 0xffffff, drop(1), null, null, [1, 1, 0.8]);
      k.put(mat('amberBack', { color: 0xffa020, emissive: 0xff7a00, emissiveIntensity: 0.45, roughness: 0.4, side: THREE.BackSide }), 0xffffff, drop(0.96), null, null, [1, 1, 0.8]);
      const c = 0x2a1712;
      k.D(c, ball(0.05, 9, 6), [0, 0.17, 0.06], null, [1, 1.5, 0.8]).D(c, ball(0.042, 8, 6), [0, 0.265, 0.07]);
      [-1, 1].forEach(s => {
        k.D(0xffffff, ball(0.022, 7, 5), [s * 0.022, 0.275, 0.105]).D(0x000000, ball(0.01, 5, 4), [s * 0.02, 0.273, 0.126]);
        [0, 1, 2].forEach(i => k.D(c, tube([[s * 0.035, 0.2 - i * 0.035, 0.06], [s * 0.1, 0.235 - i * 0.06, 0.07], [s * 0.125, 0.185 - i * 0.06, 0.07]], 0.008, 5, 4)));
        k.D(0xfff0c8, ball(0.05, 7, 4), [s * 0.07, 0.24, 0.035], [0, 0, s * -0.9], [0.55, 1.5, 0.15]);
      });
      k.D(0x5a1f6a, cyl(0.048, 0.048, 0.008, 10), [0, 0.303, 0.075]).D(0x5a1f6a, cyl(0.032, 0.03, 0.055, 10), [0, 0.332, 0.075]).D(0xffd24a, cyl(0.033, 0.033, 0.012, 10), [0, 0.313, 0.075]);
    });
    around(3, (b, i, x, z) => k.M(BRASS, horn([[x * 0.1, 0.1, z * 0.08], [x * 0.2, 0.17, z * 0.17], [x * 0.235, 0.27, z * 0.195]], 0.02, 0.008, 6, 5)), PI);
  });
  add(4, 'duzzogo_kagylo', 'A Duzzogó Kagyló Gyöngye', 'Odaadja, de közben nagyon néz.', 0.58, k => {
    const shell = (dome, out, side) => surf((u, v) => {
      const a = (u - 0.5) * 2.9, r = v, rib = Math.abs(cos(u * PI * 9));
      const q = 0.34 * r * (1 + 0.06 * rib * r) * (1 - 0.1 * Math.abs(u - 0.5));
      return [sin(a) * q, dome * Math.sqrt(Math.max(0, 1 - Math.pow(r * 1.6 - 0.6, 2) * 0.96)) * (1 - 0.13 * (1 - rib)) * out, cos(a) * q];
    }, 18, 5, false, side);
    k.D(0xe8c993, lathe([[0.32, 0], [0.26, 0.035], [0, 0.05]], 11), null, null, [1, 1, 0.8]);
    k.at([0, 0.16, -0.17], [0, 0, 0], 1, () => {
      k.D(0xffa3b8, shell(0.12, -1, 1)); k.D(0xffe3dc, shell(0.12, -1, -1));
      k.at([0, 0.0, 0], [-1.05, 0, 0], 1, () => { k.D(0xffa3b8, shell(0.13, 1, -1)); k.D(0xffe3dc, shell(0.13, 1, 1)); });
      k.D(0xb9566e, ball(0.05, 7, 5), [0, 0, 0], null, [1.6, 1, 1]);
      k.D(0xf0607f, ball(0.15, 10, 5), [0, -0.03, 0.18], null, [1.2, 0.35, 0.8]);
      k.G(0xfdf4ff, 0.22, S(new THREE.SphereGeometry(0.1, 14, 10)), [0, 0.075, 0.2]);
    });
    k.D(0x2fae9c, ext(star(5, 0.065, 0.028), 0.014, 0.008), [0.25, 0.06, 0.18], [-1.0, 0, 0.3]);
  });

  /* 5 – Bájitalok */
  add(5, 'folyekony_napsutes', 'Folyékony Napsütés', 'Télen kanállal, nyáron napszemüveggel fogyasztandó.', 0.76, k => {
    around(3, (a, i, x, z) => k.M(BRASS, tube([[x * 0.15, 0.17, z * 0.15], [x * 0.21, 0.1, z * 0.21], [x * 0.22, 0, z * 0.22]], 0.017, 6, 5)));
    k.M(BRASS, ring(0.155, 0.018, 18, 5), [0, 0.17, 0], [PI / 2, 0, 0]);
    k.G(0xff9500, 0.42, ball(0.19, 14, 9), [0, 0.29, 0]);
    k.T(0xfff0c0, S(lathe([[0, 0.08], [0.12, 0.12], [0.2, 0.2], [0.21, 0.29], [0.18, 0.4], [0.1, 0.47], [0.055, 0.5], [0.055, 0.63], [0.075, 0.64]], 16)));
    k.G(0xff9500, 0.42, cyl(0.042, 0.06, 0.1, 8), [0, 0.49, 0]);
    k.at([0, 0.29, 0.205], null, 1, () => {
      k.M(GOLD, ext(star(10, 0.125, 0.075), 0.012, 0.004)); k.D(0xfff0b0, cyl(0.065, 0.065, 0.012, 14), [0, 0, 0.014], [PI / 2, 0, 0]);
      [-1, 1].forEach(s => k.D(INK, ball(0.009, 6, 4), [s * 0.022, 0.014, 0.022])); // smiling sun
      k.D(INK, S(new THREE.TorusGeometry(0.028, 0.005, 4, 8, PI)), [0, -0.006, 0.021], [0, 0, PI]);
    });
    k.M(GOLD, ring(0.06, 0.013, 14, 5), [0, 0.52, 0], [PI / 2, 0, 0]);
    cork(k, 0.6, 0.05, 0.09);
  });
  add(5, 'palackozott_ejszaka', 'Palackozott Éjszaka', 'Felrázni tilos, mert összekeverednek a csillagképek.', 0.72, k => {
    k.G(0x3a22b0, 0.45, lathe([[0, 0.02], [0.22, 0.02], [0.225, 0.05], [0.115, 0.36], [0, 0.36]], 14));
    k.T(0xd8ccff, S(lathe([[0, 0], [0.23, 0.0], [0.25, 0.04], [0.07, 0.5], [0.07, 0.6], [0.095, 0.62]], 16)));
    const c = 0xfff0a0, on = (y, a, s, n) => { const r = 0.25 - (y - 0.04) * 0.391 + 0.004; k.at([0, y, 0], [0, a, 0], 1, () => k.G(c, 1.0, ext(star(n, s, s * 0.4), 0.008), [0, 0, r], [-0.37, 0, a * 3])); };
    on(0.1, -0.5, 0.045, 5); on(0.12, 0.55, 0.035, 4); on(0.3, -0.45, 0.03, 4); on(0.33, 0.4, 0.04, 5); on(0.08, 0.05, 0.022, 4); on(0.2, 0.95, 0.03, 5); on(0.2, -1.05, 0.03, 4); on(0.2, PI, 0.05, 5);
    k.at([0, 0.21, 0.195], [-0.37, 0, 0.3], 1, () => k.G(c, 1.0, ext(moon(0.062), 0.012)));
    k.M(SILVER, ring(0.078, 0.016, 16, 5), [0, 0.5, 0], [PI / 2, 0, 0]);
    k.M(SILVER, lathe([[0.062, 0], [0.09, 0.03], [0.05, 0.05], [0, 0.05]], 10), [0, 0.61, 0]);
    k.M(SILVER, ext(moon(0.075), 0.022, 0.006), [0, 0.73, 0], [0, 0, 0.5]);
  });
  add(5, 'noveszto_nedu', 'Növesztő Nedű', 'Mellékhatás: beütheted a fejed a mellékhatásba.', 0.84, k => {
    const twisty = (R, y0, y1, n) => surf((u, v) => {
      const a = u * 2 * PI, r = R * (0.62 + 0.38 * sin(PI * Math.min(1, 0.22 + v * 0.8))) * (1 + 0.17 * cos(4 * a)), t = a + v * 2.6;
      return [sin(t) * r, y0 + (y1 - y0) * v, cos(t) * r];
    }, 20, n, false);
    k.G(0x0884ee, 0.35, twisty(0.125, 0.05, 0.54, 11));
    k.T(0xc8f2ff, twisty(0.145, 0.04, 0.6, 8));
    k.M(0x7d8fa0, lathe([[0, 0], [0.15, 0], [0.155, 0.025], [0.12, 0.05], [0, 0.05]], 12));
    k.T(0xc8f2ff, S(cyl(0.05, 0.07, 0.13, 10)), [0, 0.66, 0]);
    k.M(SILVER, ring(0.07, 0.018, 14, 5), [0, 0.6, 0], [PI / 2, 0, 0]);
    cork(k, 0.71, 0.045, 0.06);
    k.D(0x55b33f, tube([[0, 0.76, 0], [0.01, 0.82, 0.01], [-0.02, 0.88, 0.02]], 0.01, 6, 5)); // the cork has begun to grow
    [1, -1].forEach(s => k.D(0x7ed957, ball(0.04, 7, 5), [-0.02 + s * 0.045, 0.895, 0.02], [0, 0, s * 0.5], [1.2, 0.35, 0.7]));
    k.at([0, 0.33, 0.165], null, 1, () => { k.D(PAPER, box(0.13, 0.15, 0.008)); k.D(0xe0303c, ext([[-0.018, -0.05], [0.018, -0.05], [0.018, 0], [0.042, 0], [0, 0.055], [-0.042, 0], [-0.018, 0]], 0.01), [0, 0, 0.006]); });
  });
  add(5, 'gomba_csepp', 'Kalapos Gombacsepp', 'Két csepptől minden tehén rokonodnak tűnik.', 0.66, k => {
    k.D(0xf3e3c0, S(lathe([[0, 0], [0.13, 0], [0.175, 0.06], [0.17, 0.16], [0.1, 0.27], [0.075, 0.34], [0, 0.34]], 14)));
    k.M(BRASS, ring(0.085, 0.014, 14, 5), [0, 0.32, 0], [PI / 2, 0, 0]);
    k.D(0xd9252f, S(lathe([[0.26, 0.36], [0.285, 0.38], [0.25, 0.48], [0.15, 0.57], [0, 0.6]], 16)));
    k.D(0xffe9c9, lathe([[0.07, 0.33], [0.26, 0.36]], 16)).D(0xffe9c9, lathe([[0.262, 0.362], [0.07, 0.32]], 16));
    [[0, 0.52, 0.2, 0.05], [0.2, 0.46, 0.17, 0.042], [-0.19, 0.47, 0.17, 0.045], [0.09, 0.41, 0.265, 0.028], [-0.09, 0.415, 0.262, 0.03], [0.12, 0.565, 0.06, 0.036], [-0.11, 0.57, 0.05, 0.04], [0.0, 0.47, -0.25, 0.05], [0.25, 0.47, -0.05, 0.036], [-0.25, 0.47, -0.05, 0.036]]
      .forEach(q => k.D(0xfffaf0, ball(q[3], 7, 4), [q[0], q[1], q[2]], [q[2] * 2, 0, -q[0] * 3], [1, 0.5, 1]));
    [-1, 1].forEach(s => { k.D(INK, ball(0.02, 7, 5), [s * 0.055, 0.17, 0.163], null, [0.8, 1.2, 0.6]); k.D(0xf59a9a, ball(0.022, 6, 4), [s * 0.1, 0.13, 0.142], null, [1, 0.6, 0.5]); });
    k.D(INK, S(new THREE.TorusGeometry(0.022, 0.006, 4, 8, PI)), [0, 0.138, 0.175], [0, 0, PI]);
    [-0.2, 0.19].forEach((x, i) => { k.D(0xf3e3c0, cyl(0.02, 0.028, 0.09, 7), [x, 0.045, 0.08]); k.D(0xd9252f, lathe([[0.06, 0], [0.045, 0.035], [0, 0.055]], 8), [x, 0.08 + i * 0.02, 0.08]); });
  });
  add(5, 'kotyvalek', 'Dédi Gyógykotyvaléka', 'Rögtön meggyógyulsz, csak ne kelljen még egy kanállal.', 0.62, k => {
    k.D(0x35363f, lathe([[0, 0.07], [0.15, 0.08], [0.25, 0.17], [0.27, 0.28], [0.22, 0.37], [0.26, 0.41], [0.24, 0.425], [0.2, 0.38], [0, 0.38]], 14));
    around(3, (a, i, x, z) => k.D(0x35363f, horn([[x * 0.17, 0.13, z * 0.17], [x * 0.22, 0.05, z * 0.22], [x * 0.23, 0, z * 0.23]], 0.04, 0.022, 3, 5)));
    const g = 0x5fd010;
    k.G(g, 0.3, cyl(0.225, 0.2, 0.02, 14), [0, 0.4, 0]);
    [[0.05, 0.42, 0.1, 0.06], [-0.09, 0.42, 0.06, 0.075], [0.12, 0.41, -0.02, 0.045], [-0.02, 0.415, 0.16, 0.035], [-0.05, 0.54, 0.02, 0.028], [0.03, 0.6, 0.03, 0.018]].forEach(q => k.G(g, 0.3, ball(q[3], 8, 5), [q[0], q[1], q[2]]));
    k.G(g, 0.3, horn([[0.1, 0.42, 0.21], [0.115, 0.38, 0.25], [0.125, 0.27, 0.265]], 0.04, 0.026, 5, 6)).G(g, 0.3, ball(0.034, 7, 5), [0.125, 0.26, 0.262]);
    k.G(g, 0.3, horn([[-0.12, 0.42, 0.2], [-0.13, 0.38, 0.235], [-0.13, 0.33, 0.235]], 0.03, 0.02, 4, 6)).G(g, 0.3, ball(0.026, 7, 5), [-0.13, 0.32, 0.235]);
    [-1, 1].forEach(s => { k.M(BRASS, ring(0.055, 0.013, 10, 4), [s * 0.3, 0.27, 0], [0, 0, 0]); k.M(BRASS, ball(0.03, 7, 5), [s * 0.265, 0.31, 0]); });
    k.D(0xb87840, cyl(0.018, 0.022, 0.36, 7), [0.15, 0.53, -0.06], [-0.15, 0, -0.42]); k.D(0xd09353, ball(0.032, 7, 5), [0.222, 0.7, -0.087]);
  });
  add(5, 'lejart_szerelem', 'Enyhén Lejárt Szerelmi Bájital', 'Már csak udvarias érdeklődést vált ki.', 0.64, k => {
    k.G(0xf52f86, 0.3, lathe([[0, 0.05], [0.12, 0.05], [0.2, 0.16], [0.17, 0.29], [0, 0.29]], 8), null, null, [1, 1, 0.75]);
    k.T(0xffd6ea, lathe([[0, 0.02], [0.14, 0.02], [0.235, 0.16], [0.2, 0.3], [0.06, 0.39], [0.05, 0.43]], 8), null, null, [1, 1, 0.75]);
    k.M(GOLD, lathe([[0, 0], [0.15, 0], [0.15, 0.022], [0, 0.03]], 8), null, null, [1, 1, 0.75]);
    k.M(GOLD, lathe([[0.06, 0], [0.07, 0.03], [0.035, 0.05], [0.035, 0.1], [0.055, 0.11], [0.04, 0.15], [0, 0.17]], 10), [0, 0.41, 0]);
    k.M(GOLD, cyl(0.016, 0.026, 0.07, 8), [-0.06, 0.5, 0.0], [0, 0, PI / 2]);
    k.D(0x8a2456, tube([[0.03, 0.5, 0], [0.16, 0.54, 0.02], [0.27, 0.47, 0.05], [0.3, 0.36, 0.07]], 0.013, 12, 6));
    k.D(0xc93a78, ball(0.075, 10, 8), [0.305, 0.27, 0.075], null, [1, 1.25, 1]); k.M(GOLD, cyl(0.026, 0.034, 0.03, 8), [0.303, 0.365, 0.075]);
    k.M(GOLD, ball(0.02, 6, 4), [0.305, 0.17, 0.075]); k.D(0xffc6de, cone(0.035, 0.1, 7), [0.305, 0.12, 0.075]);
    k.M(GOLD, ext(heart(0.082), 0.012, 0.008), [0, 0.185, 0.185]); k.D(0xe0203f, ext(heart(0.058), 0.016, 0.008), [0, 0.187, 0.197]);
    [[-0.17, 0.53, 0.032], [-0.25, 0.58, 0.024], [-0.21, 0.47, 0.018]].forEach(q => k.G(0xf52f86, 0.3, ext(heart(q[2]), 0.01, 0.004, 3), [q[0], q[1], 0], [0, 0, q[0]]));
  });
  // toolbox for items2.js
  window.RelicKit = { Kit, add, mat, metal, matte, glass, glow, S, box, cyl, cone, ball, ico, oct, ring, lathe, curve, tube, horn, ext, star, heart, moon, surf, wall, ribbon, around, cushion, stand, cork,
    C: { GOLD, SILVER, COPPER, STEEL, BRASS, IRON, WOOD, DARKWOOD, PAPER, INK } };
})();
