/* Sárkányrend – room.js : the treasure hall, its shelves, chests, lights and Morgó the dragon.
   Exposes window.Room = { build(scene, {lowPower}) }. Needs global THREE (r160). */
(function () {
  'use strict';

  var H = window.HALL.floors ? Object.assign({}, window.HALLS[3], { cats: window.HALL.cats, icon: window.HALL.icon, shelfZ: [-9, -3, 3, 9] }) : window.HALL, P3 = window.PART.n >= 3, P2 = window.PART.n === 2 || P3, G2 = P2 && !P3; // P2: not the first hall; P3: the star tower; G2: the garden only
  var CATS = H.cats;
  var SHELF_Z = H.shelfZ, NS = SHELF_Z.length, HX = H.hx, HZ = H.hz, HY = H.hy; // hall half-width, half-length, height
  var TAU = Math.PI * 2;
  /* The painted looks: GO gouache storybook (gouache.js), AQ watercolour and ink (aqua.js), PT sunset (paint.js); all three null in the old look.
     TONE holds the plain colours and sizes in which they differ: first the hall as it always was, then what each look changes. Bigger differences stand where they happen. */
  var HOME = window.PART.n === 1; // the treasury has pictures of its own for every look; the other halls are repainted by lite.js alone
  var GO = HOME && window.GOUACHE || null, AQ = HOME && window.Aqua || null, PT = HOME && window.Paint || null, LK = GO || AQ || PT;
  var TONE = Object.assign({
    bevel: 1, bevelMax: 0.45, // chamfers: factor, and the largest part of a side they may take
    mat: null, dais: null, // [STONE, STONE_D, STONE_L, OAK, OAK_D, IRON, GOLD]; the three steps
    slab: 0x47768a, ceil: 0x54402c, beam: 0x745532, arch: 0x518296, archBevel: 0.05, archSeg: 9,
    rings: [[3.6, 0.402], [1.2, 0.402]], ringW: 0.034, ringSeg: [3, 9], // golden rings of the pillars: [height, radius]
    rug: ['#8e2430', '#5b1826', '#9c2a33', '#d99a3a', '#e8b04a'], rugTint: 0xc4b6b0, rugY: 0.006, flags: [0x9c2a33, 0x1f6b70], curtain: 0x5b2a55, pane: [1.25, 1.3, 1.45],
    bed: 0x2c5c9c, cap: 0x2d6d8f, shelf: null, // shelf: other tones for the fixed ones of the shelves
    sign: P3 ? ['#262060', '#d99a3f', '#ffe2a0', '#ffc557', '#262060'] : P2 ? ['#17453d', '#d99a3f', '#ffe2a0', '#ffc557', '#17453d'] : ['#2a1a14', '#d99a3f', '#ffe2a0', '#ffc557', '#2a1a14'], // ground, frame, writing, icon, inside of the icon
    shopSign: ['#3a1f42', '#e0a83f', '#ffe9b8'], treeSign: ['#2a1a14', '#d99a3f', '#ffe9b0'], shopPanel: 0x5b2f63, awning: 0x7a4596, shopCloth: 0x3d6f98,
    pad: [0x1c6a5c, 0x0f6a58], leafGlow: 0x18b48c, leaves: [0x1f9f78, 0x9fd848, 0x0f6a68], treeHalo: 0x3fe0b4,
    tapestry: { sky: ['#1b2f4e', '#31607a', '#c98a4a'], moon: '#f6e3a8', moonShade: '#234763', stars: '#f2d488', hills: ['#2c5a5c', '#234a42', '#1a3a30'], frame: '#7a2430' },
    glow: [G2 ? 0.9 : 2.0, 0xff8a2c, G2 ? 0.16 : 0.34], // around the flames: size, colour, strength
    fog: P3 ? [0x5a58b0, 0.007] : P2 ? [0xcfe6ea, 0.006] : [0x1a3040, 0.008], back: P3 ? 0x4a4aa0 : P2 ? 0xa9d6ea : 0x12272a,
    hemi: P3 ? [0xbcc0ff, 0x9a7a9c, 1.5] : P2 ? [0xcfe8ff, 0x8a8a5c, 1.35] : [0xa9c4e6, 0x6a5a48, 0], sun: P3 ? [0xd4d8ff, 2.7] : P2 ? [0xffe2b0, 2.7] : [0xc4d6ff, 1.9] // hemi strength 0: by lowPower
  }, GO ? { // honey, forest green, wine red
    bevel: 1.45, mat: [0xd9b67c, 0xa08a58, 0xf0dcae, 0xb98142, 0x84552b, 0x5a4c38, 0xffc24a],
    slab: 0xd2aa68, ceil: 0x8a6236, beam: 0xa8733a, arch: 0xcfa763, archBevel: 0.09, archSeg: 14, rings: [[3.6, 0.425], [1.2, 0.462]], ringW: 0.045, ringSeg: [5, 16],
    rug: ['#7d1c2a', '#4c0f1d', '#871e2b', '#a8752f', '#c08d42'], rugTint: 0xffffff, flags: [0xa32636, 0x3a7048], curtain: 0x611221, pane: [1.5, 1.42, 1.3],
    bed: 0x2f6b40, cap: 0x35703f, shelf: { 0xa8824d: 0xdba75c, 0x745532: 0x9a6833, 0x54402c: 0x4c4526, 0x75593b: 0x7c6237 },
    sign: ['#1e3f29', '#d99a3f', '#ffe2a0', '#ffc557', '#2a1a14'], shopSign: ['#641a28', '#e0a83f', '#ffe9b8'], shopPanel: 0x2f5f3a, awning: 0x972636, shopCloth: 0x3a6a44,
    pad: [0x2f6a34, 0x2c5a1c], leafGlow: 0x5a9430, leaves: [0x4f8f3c, 0xc4c850, 0x24583a], treeHalo: 0xb8c860,
    tapestry: { sky: ['#1e4030', '#7d8a4c', '#e0a852'], moon: '#f6e3a8', moonShade: '#3a5838', stars: '#f2d488', hills: ['#2c5a5c', '#234a42', '#1a3a30'], frame: '#7a2430' },
    fog: [[0.76, 0.55, 0.3], 0.011], hemi: [0xffe6b4, 0x6f7a4a, 1.5], sun: [0xffd592, 1.9]
  } : AQ ? { // cream, sage and terracotta: every other tone here is one of the three with more or less water; see also WASH
    bevel: 0.62, mat: [0xb3c09b, 0x93a47e, 0xf2e6c9, 0xd9a36e, 0xb57c52, 0x6a584c, 0xecb04a], ceil: 0xe9d3a8,
    rug: ['#c4693f', '#9a4a2e', '#cf7a4e', '#f0dcae', '#f6ebcf'], rugTint: 0xffffff, flags: [0xc4693f, 0x8fa578], curtain: 0x7f9869, pane: [1, 1, 1], bed: 0xf0e0bc,
    sign: ['#f6ebcf', '#a4532f', '#46281a', '#b0532e', '#f6ebcf'], shopSign: ['#f6ebcf', '#a4532f', '#46281a'], treeSign: ['#f6ebcf', '#a4532f', '#46281a'], shopCloth: 0x9cad86,
    tapestry: { sky: ['#f3e3bd', '#f6d9a0', '#e6a06c'], moon: '#fffaf0', stars: 'rgba(164,83,47,.55)', hills: ['#c3ca9f', '#a3b48a', '#7f9869'], frame: '#b85d38' },
    glow: [2.1, 0xff8a2c, 0.13], fog: [0xf0e0c0, 0.012], back: 0xe9d9b8
  } : PT ? { // apricot light, lavender to indigo stone, turquoise cloth
    bevel: 1.5, bevelMax: 0.3, mat: [0xa79be0, 0x7a6fc4, 0xdcc8e6, 0xc07c48, 0x8c5650, 0x64506e, 0xffbc3e], dais: [0x1f8d92, 0x36b0a8, 0x5fc9ba],
    slab: 0x9488d2, ceil: 0x7c5a80, beam: 0xb06f4c, arch: 0x9e92da, rings: [[3.02, 0.485], [2.3, 0.485]], ringW: 0.045, ringSeg: [3, 14],
    rug: PT.PAL.rug, rugTint: 0xffffff, rugY: 0.012, flags: [0x1fa39f, 0xf08a4a], curtain: 0x23808e, pane: [1.75, 1.3, 0.95],
    bed: 0x6454c0, shelf: { 0xa8824d: 0xe0a05c, 0x745532: 0xa8685a, 0x54402c: 0x9a76a8, 0x75593b: 0xb88cae }, sign: ['#0d4f5c', '#ffb347', '#fff2cc', '#ffc557', '#0d4f5c'],
    glow: [2.2, 0xff8430, 0.3], fog: [0xa880a8, 0.019], back: 0x4a3a70, hemi: [0xb0a8ff, 0xb07a80, 1.9], sun: [0xffa860, 2.7]
  } : {});
  // watercolour only: the old hall's fixed tones and what they become wherever a Batch meets them
  var WASH = AQ ? { 0x54402c: 0x7d5238, 0x745532: 0xb0764c, 0xa8824d: 0xeac48e, 0x75593b: 0x99694a, 0x47768a: 0xf0e2c2, 0x518296: 0xd5d8b8, 0xb87442: 0xd9a06c, 0x5b2f63: 0x8fa578, 0x9c7446: 0xdcae7a, 0x3a2016: 0x7a4a30, 0x7a4596: 0xc4693f, 0x3d6f98: 0x9cad86 } : {};
  var ROUND = /Sphere|Lathe|Cylinder|Cone|Torus|Tube|Icosa|Octa|Capsule/;

  /* ------------------------------------------------------------------ helpers */
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }
  function rr(a, b) { return a + (b - a) * rnd(); }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(a, b, v) { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function mat4(x, y, z, rx, ry, rz, sx, sy, sz) {
    var s = sx === undefined ? 1 : sx;
    return new THREE.Matrix4().compose(
      new THREE.Vector3(x, y, z),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0, 'YXZ')),
      new THREE.Vector3(s, sy === undefined ? s : sy, sz === undefined ? s : sz));
  }

  /* Collects many coloured pieces and merges them into a single mesh. */
  function Batch(uvMode) {
    this.uvMode = uvMode || 'grain';
    this.p = []; this.n = []; this.u = []; this.c = []; this.i = [];
  }
  var _v = new THREE.Vector3(), _nm = new THREE.Matrix3(), _col = new THREE.Color(), _col2 = new THREE.Color();
  Batch.prototype.add = function (geo, color, m, jitter) {
    var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color, RIM = geo.attributes.rim, wrap = geo.userData.wrap; // wrap: the grain runs round the piece, [times around, per metre of height]
    var base = this.p.length / 3, k, x, y, z;
    if (WASH[color] !== undefined) color = WASH[color];
    m = m || new THREE.Matrix4();
    _nm.getNormalMatrix(m);
    _col.set(color === undefined ? 0xffffff : color);
    var j = 1 + (jitter ? rr(-jitter, jitter) : 0), r = _col.r * j, g = _col.g * j, b = _col.b * j;
    if (!geo.boundingBox) geo.computeBoundingBox();
    var bb = geo.boundingBox, dx = bb.max.x - bb.min.x, dy = bb.max.y - bb.min.y, dz = bb.max.z - bb.min.z;
    var len = AQ && !(geo.userData.round || ROUND.test(geo.type)) ? 0.5 : 1; // watercolour: a short normal says flat, no ink by angle of view
    var ax = dy >= dx && dy >= dz ? 1 : dx >= dz ? 0 : 2, ou = rnd(), ov = rnd();
    for (k = 0; k < P.count; k++) {
      x = P.getX(k); y = P.getY(k); z = P.getZ(k);
      if (this.uvMode === 'grain') {
        // grain runs along the piece's longest side
        var l = ax === 1 ? y : ax === 0 ? x : z, a = ax === 1 ? x + z : ax === 0 ? y + z : x + y;
        if (wrap) this.u.push(U.getX(k) * wrap[0], l * wrap[1] + ov); else this.u.push(a * 0.9 + ou, l * (this.iso ? 0.9 : 0.45) + ov);
      } else if (this.uvMode === 'keep') this.u.push(U.getX(k), U.getY(k));
      _v.set(x, y, z).applyMatrix4(m);
      this.p.push(_v.x, _v.y, _v.z);
      var wx = _v.x, wy = _v.y, wz = _v.z;
      _v.set(N.getX(k), N.getY(k), N.getZ(k)).applyMatrix3(_nm).normalize();
      this.n.push(_v.x * len, _v.y * len, _v.z * len);
      if (this.uvMode === 'world') {
        var nx = Math.abs(_v.x), ny = Math.abs(_v.y), nz = Math.abs(_v.z);
        if (ny > nx && ny > nz) this.u.push(wx / 4, wz / 4);
        else if (nx > nz) this.u.push(wz / 4, wy / 4); else this.u.push(wx / 4, wy / 4);
      }
      var e = RIM && RIM.getX(k) ? (_v.y > -0.3 ? 1.42 : 0.7) : 1, eb = e > 1 ? e * 0.95 : e; // storybook: a painted light edge above, a dark one below
      if (C) this.c.push(C.getX(k) * r * e, C.getY(k) * g * e, C.getZ(k) * b * eb); else this.c.push(r * e, g * e, b * eb);
    }
    if (geo.index) for (k = 0; k < geo.index.count; k++) this.i.push(base + geo.index.getX(k));
    else for (k = 0; k < P.count; k++) this.i.push(base + k);
    return this;
  };
  Batch.prototype.geo = function () {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.setIndex(this.i);
    return g;
  };
  Batch.prototype.mesh = function (mat, cast, receive) {
    var m = new THREE.Mesh(this.geo(), mat);
    m.castShadow = !!cast; m.receiveShadow = receive !== false;
    return m;
  };

  /* Box with chamfered edges, centred on the origin. The painted looks show the chamfers: gouache marks them in `rim` for Batch and rounds the normals,
     watercolour draws them as pen lines, the sunset keeps the normals of the faces and lets the edges glow. */
  function cbox(w, h, d, c) {
    c = Math.min((c === undefined ? 0.03 : c) * TONE.bevel, w * TONE.bevelMax, h * TONE.bevelMax, d * TONE.bevelMax);
    var H = [w / 2, h / 2, d / 2], pos = [], idx = [], nor = [], rim = [], tone = [], id = {};
    function v(sx, sy, sz, ax) { // corner vertex belonging to the face of axis ax
      var s = [sx, sy, sz], q = [];
      for (var k = 0; k < 3; k++) q.push(s[k] * (k === ax ? H[k] : H[k] - c));
      q.ax = ax; return q;
    }
    function poly(pts, edge) {
      var a = pts[0], b = pts[1], e = pts[2];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = e[0] - a[0], wy = e[1] - a[1], wz = e[2] - a[2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1;
      var out = nx * (a[0] + e[0]) + ny * (a[1] + e[1]) + nz * (a[2] + e[2]) >= 0 ? 1 : -1;
      var s = pos.length / 3, n0 = out * nx / l, n1 = out * ny / l, n2 = out * nz / l;
      pts.forEach(function (p) {
        pos.push(p[0], p[1], p[2]);
        if (GO) { var K = 0.3, a0 = n0 + K * Math.sign(p[0]), a1 = n1 + K * Math.sign(p[1]), a2 = n2 + K * Math.sign(p[2]), m = Math.hypot(a0, a1, a2); nor.push(a0 / m, a1 / m, a2 / m); rim.push(edge ? 1 : 0); }
        else if (PT) { var o = [0, 0, 0], t = edge ? 1.12 + 0.3 * Math.max(0, n1) : 1; o[p.ax] = p[p.ax] < 0 ? -1 : 1; nor.push(o[0], o[1], o[2]); tone.push(t, edge ? t * 0.97 : t, edge ? t * 0.93 : t); }
        else { nor.push(n0, n1, n2); if (AQ) tone.push.apply(tone, edge ? AQ.INKED : [1, 1, 1]); }
      });
      for (var k = 1; k < pts.length - 1; k++) out > 0 ? idx.push(s, s + k, s + k + 1) : idx.push(s, s + k + 1, s + k);
    }
    var S = [-1, 1];
    for (var ax = 0; ax < 3; ax++) S.forEach(function (s) {
      var q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (t) {
        var a = [0, 0, 0]; a[ax] = s; a[(ax + 1) % 3] = t[0]; a[(ax + 2) % 3] = t[1]; return v(a[0], a[1], a[2], ax);
      });
      poly(q);
    });
    for (ax = 0; ax < 3; ax++) S.forEach(function (s1) { S.forEach(function (s2) {
      var a = (ax + 1) % 3, b = (ax + 2) % 3, mk = function (t, f) { var o = [0, 0, 0]; o[ax] = t; o[a] = s1; o[b] = s2; return v(o[0], o[1], o[2], f); };
      poly([mk(-1, a), mk(1, a), mk(1, b), mk(-1, b)], true);
    }); });
    S.forEach(function (x) { S.forEach(function (y) { S.forEach(function (z) { poly([v(x, y, z, 0), v(x, y, z, 1), v(x, y, z, 2)], true); }); }); });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (rim.length) g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1)); if (tone.length) g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3));
    g.setIndex(idx);
    return g;
  }
  /* Cheaper wall-hugging block: chamfered front, no hidden back (18 triangles). */
  function slab(w, h, d, c) {
    if (AQ) c *= TONE.bevel; else if (PT) c = Math.min(c * 1.7, w * 0.3, h * 0.3, d * 0.8);
    var g = new THREE.BufferGeometry(), a = w / 2, b = h / 2, f = d / 2, A = a - c, B = b - c, p = [], n = [], ix = [], rim = [], tone = [];
    function q(v, nx, ny, nz) { var s = p.length / 3, edge = nz > 0 && nz < 1; v.forEach(function (e) {
      p.push(e[0], e[1], e[2]);
      if (GO) { var K = 0.22, x = nx + K * Math.sign(e[0]), y = ny + K * Math.sign(e[1]), z = nz + K, l = Math.hypot(x, y, z); n.push(x / l, y / l, z / l); rim.push(edge ? 1 : 0); }
      else if (PT) { var t = edge ? 1.1 + 0.32 * Math.max(0, ny) : 1; if (edge && e[2] === f) n.push(0, 0, 1); else n.push(Math.round(nx), Math.round(ny), edge ? 0 : nz); tone.push(t, edge ? t * 0.97 : t, edge ? t * 0.93 : t); }
      else { n.push(nx, ny, nz); if (AQ) tone.push.apply(tone, edge ? AQ.INKED : [1, 1, 1]); }
    }); ix.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    var m = f - c, k = Math.SQRT1_2;
    q([[-A, -B, f], [A, -B, f], [A, B, f], [-A, B, f]], 0, 0, 1);
    q([[A, -B, f], [a, -b, m], [a, b, m], [A, B, f]], k, 0, k); q([[-a, -b, m], [-A, -B, f], [-A, B, f], [-a, b, m]], -k, 0, k);
    q([[-A, B, f], [A, B, f], [a, b, m], [-a, b, m]], 0, k, k); q([[-a, -b, m], [a, -b, m], [A, -B, f], [-A, -B, f]], 0, -k, k);
    q([[a, -b, m], [a, -b, -f], [a, b, -f], [a, b, m]], 1, 0, 0); q([[-a, -b, -f], [-a, -b, m], [-a, b, m], [-a, b, -f]], -1, 0, 0);
    q([[-a, b, m], [a, b, m], [a, b, -f], [-a, b, -f]], 0, 1, 0); q([[-a, -b, -f], [a, -b, -f], [a, -b, m], [-a, -b, m]], 0, -1, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); if (rim.length) g.setAttribute('rim', new THREE.Float32BufferAttribute(rim, 1)); if (tone.length) g.setAttribute('color', new THREE.Float32BufferAttribute(tone, 3)); g.setIndex(ix); return g;
  }
  /* How many sides a round thing needs to look round: n is what the piece asks for, r its radius. FINE (computers) gets about twice as many; on phones only
     thick things get more than they ask for. Pedestals and capitals with eight sides are meant to have eight. */
  var FINE = false;
  function sides(n, r) { var least = r < 0.012 ? 3 : r < 0.03 ? 4 : r < 0.07 ? 5 : r < 0.14 ? 7 : r < 0.3 ? 9 : r < 0.8 ? 12 : 14; return FINE ? Math.max(least * 2, Math.round(n * 1.35)) : r < 0.14 ? n : Math.max(n, least); }
  function cyl(r1, r2, h, n, open) { var r = Math.max(r1, r2); return new THREE.CylinderGeometry(r1, r2, h, n === 8 && r > 0.4 ? 8 : sides(n || 10, r), 1, !!open); }
  function ball(r, a, b) { var n = sides(a || 10, r === 1 ? 0.1 : r); return new THREE.SphereGeometry(r, n, FINE ? Math.max(b || 7, Math.round(n * 0.62)) : b || 7); }
  function lathe(pts, n) { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), sides(n || 10, pts.reduce(function (a, p) { return Math.max(a, p[0]); }, 0))); }
  function tube(pts, r, seg, rad) {
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]); })), Math.round((seg || 16) * (FINE ? 1.6 : 1)), r, sides(rad || 6, r));
  }
  function torus(R, r, a, b, arc) { // a = 3: a link of a chain, there are very many of them
    if (FINE) { b = Math.max(Math.round(b * (a === 3 && R < 0.1 ? 1.4 : 1.35)), a === 3 && R < 0.1 ? 0 : Math.round((R < 0.15 ? 18 : R < 0.4 ? 26 : R < 1.5 ? 44 : 64) * (arc ? arc / TAU : 1))); a = a === 3 && R < 0.1 ? 4 : sides(a, r); }
    return new THREE.TorusGeometry(R, r, a, b, arc);
  }

  /* ----------------------------------------------------------------- textures */
  var HID = !!window.HALL.floors, blank = false; // halls 4 to 8 only take the furniture (world.js): the tower around it is neither built nor painted
  function canvas(w, h, draw) {
    var c = document.createElement('canvas'); if (blank) { c.width = c.height = 1; return c; } c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h); return c;
  }
  function tex(c, repeat, linear) {
    var t = new THREE.CanvasTexture(c);
    if (!linear) t.colorSpace = THREE.SRGBColorSpace;
    if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = 8; if (c.sign) c.sign.tex = t;
    return t;
  }
  function rrect(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r);
    g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  }
  /* Tileable masonry: a colour canvas plus a matching height canvas for relief(). */
  function masonry(size, rows, minW, maxW, hue, sat, lig, gap, flags) {
    var S = size, hc = document.createElement('canvas'); hc.width = hc.height = S; var H = hc.getContext('2d');
    var col = canvas(S, S, function (g) {
      g.fillStyle = 'hsl(' + hue + ',' + sat + '%,' + (lig * 0.42) + '%)'; g.fillRect(0, 0, S, S); H.fillStyle = '#2a2a2a'; H.fillRect(0, 0, S, S);
      function block(x, y, w, h) {
        var l = lig * rr(0.8, 1.17), hh = hue + rr(-16, 14), ss = sat * rr(0.6, 1.2), b = rr(150, 205), a = rnd() * TAU, tilt = rr(4, 20), dx = Math.cos(a), dy = Math.sin(a), ch = rnd();
        if (rnd() < (flags ? 0.25 : 0.07)) { hh = rr(26, 44); ss = sat * (flags ? 0.8 : 0.35); }
        for (var q = -1; q <= 0; q++) {
          var X = x + q * S, cx = X + w / 2, cy = y + h / 2, R = (w + h) / 4;
          var gr = g.createLinearGradient(cx - dx * R, cy - dy * R, cx + dx * R, cy + dy * R); gr.addColorStop(0, 'hsl(' + hh + ',' + ss + '%,' + l * 0.93 + '%)'); gr.addColorStop(1, 'hsl(' + (hh + 6) + ',' + ss + '%,' + l * 1.08 + '%)');
          g.fillStyle = gr; rrect(g, X + gap, y + gap, w - 2 * gap, h - 2 * gap, S * 0.014); g.fill();
          g.strokeStyle = 'rgba(255,244,215,.1)'; g.lineWidth = S / 340; rrect(g, X + gap * 2, y + gap * 2, w - 4 * gap, h - 4 * gap, S * 0.01); g.stroke();
          [[0.7, 0.6], [1.5, 0.82], [2.6, 0.95]].forEach(function (e) { var v = b * e[1] | 0; H.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; rrect(H, X + gap * e[0], y + gap * e[0], w - 2 * gap * e[0], h - 2 * gap * e[0], S * 0.014); H.fill(); });
          var hg = H.createLinearGradient(cx - dx * R, cy - dy * R, cx + dx * R, cy + dy * R), v0 = b - tilt | 0, v1 = b + tilt | 0; hg.addColorStop(0, 'rgb(' + v0 + ',' + v0 + ',' + v0 + ')'); hg.addColorStop(1, 'rgb(' + v1 + ',' + v1 + ',' + v1 + ')');
          H.fillStyle = hg; rrect(H, X + gap * 3.6, y + gap * 3.6, w - 7.2 * gap, h - 7.2 * gap, S * 0.012); H.fill();
          if (ch < 0.3) { H.fillStyle = 'rgba(42,42,42,.75)'; H.beginPath(); H.arc(X + gap, y + (ch < 0.15 ? gap : h - gap), S * (0.012 + ch * 0.05), 0, TAU); H.fill(); } // a broken corner
        }
      }
      for (var r = 0, y = 0; r < rows; r++) {
        var h = S / rows, x0 = rr(0, S * 0.3), x = 0;
        while (x < S - 2) { var w = rr(minW, maxW) * S; if (S - x - w < minW * S) w = S - x; if (flags && rnd() < 0.3) { var c = h * rr(0.38, 0.62); block(x + x0, y, w, c); block(x + x0, y + c, w, h - c); } else block(x + x0, y, w, h); x += w; }
        y += h;
      }
      for (var k = 0; k < 1300; k++) {
        var up = rnd() < 0.5, s = rr(1, S / 70), ex = rnd() * S, ey = rnd() * S, f = rr(0.4, 1), an = rnd() * 3; g.fillStyle = up ? 'rgba(255,248,225,.05)' : 'rgba(0,12,16,.08)'; H.fillStyle = up ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
        g.beginPath(); g.ellipse(ex, ey, s, s * f, an, 0, TAU); g.fill(); H.beginPath(); H.ellipse(ex, ey, s, s * f, an, 0, TAU); H.fill();
      }
      g.strokeStyle = 'rgba(0,14,18,.4)'; g.lineWidth = S / 520; H.strokeStyle = 'rgba(20,20,20,.55)'; H.lineWidth = S / 330;
      for (k = 0; k < 12; k++) {
        var cx = rr(0.1, 0.9) * S, cy = rr(0.1, 0.9) * S; g.beginPath(); H.beginPath(); g.moveTo(cx, cy); H.moveTo(cx, cy);
        for (var e = 0; e < 5; e++) { cx += rr(-0.03, 0.04) * S; cy += rr(0.005, 0.025) * S; g.lineTo(cx, cy); H.lineTo(cx, cy); } g.stroke(); H.stroke();
      }
    });
    return { color: col, height: hc };
  }
  /* Height canvas -> tangent-space normal map, and optionally a roughness map (low = polished). */
  function relief(hc, power, grit, rough) {
    var W = hc.width, H = hc.height, src = hc.getContext('2d').getImageData(0, 0, W, H).data, h = new Float32Array(W * H), k, x, y, sd = 1;
    for (k = 0; k < h.length; k++) { sd = (sd * 1103515245 + 12345) & 0x7fffffff; h[k] = (src[k * 4] + ((sd >> 16 & 255) / 255 - 0.5) * grit) * power / 255; }
    function out(fill) { var c = document.createElement('canvas'); c.width = W; c.height = H; var g = c.getContext('2d'), im = g.createImageData(W, H); fill(im.data); g.putImageData(im, 0, 0); return tex(c, true, true); }
    var res = { normal: out(function (d) {
      for (y = 0; y < H; y++) { var u = (y + H - 1) % H * W, n = (y + 1) % H * W, o = y * W; for (x = 0; x < W; x++) {
        var a = h[o + (x + W - 1) % W] - h[o + (x + 1) % W], b = h[n + x] - h[u + x], l = 127 / Math.sqrt(a * a + b * b + 1), i = (o + x) * 4; d[i] = 128 + a * l; d[i + 1] = 128 + b * l; d[i + 2] = 128 + l; d[i + 3] = 255;
      } }
    }) };
    if (rough) res.rough = out(function (d) { for (k = 0; k < W * H; k++) { var v = src[k * 4] / 255, q = v < 0.45 ? 1 : rough[0] + (rough[1] - rough[0]) * (0.5 + 0.5 * Math.sin(v * 60)); d[k * 4] = d[k * 4 + 2] = 0; d[k * 4 + 1] = q * 255; d[k * 4 + 3] = 255; } });
    return res;
  }
  function grainCanvas(wood) {
    return canvas(256, 256, function (g, S) {
      g.fillStyle = '#e9e9e9'; g.fillRect(0, 0, S, S);
      for (var k = 0; k < (wood ? 70 : 500); k++) {
        g.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.12)' : 'rgba(40,30,30,.09)';
        if (wood) g.fillRect(rnd() * S, 0, rr(1, 5), S);
        else { var s = rr(1, 9); g.beginPath(); g.ellipse(rnd() * S, rnd() * S, s, s * 0.7, rnd() * 3, 0, TAU); g.fill(); }
      }
      if (wood) for (k = 0; k < 3; k++) {
        g.strokeStyle = 'rgba(40,20,10,.16)'; g.lineWidth = 2; var x = rr(40, 216), y = rr(40, 216);
        for (var q = 1; q < 4; q++) { g.beginPath(); g.ellipse(x, y, q * 4, q * 11, 0, 0, TAU); g.stroke(); }
      }
    });
  }
  function glowCanvas() { // a haze: bright only in the very middle, fading softly and a little unevenly, with no edge anywhere
    return canvas(96, 96, function (g, S) {
      var im = g.createImageData(S, S), d = im.data; for (var y = 0; y < S; y++) for (var x = 0; x < S; x++) {
        var u = (x + 0.5) / S * 2 - 1, v = (y + 0.5) / S * 2 - 1, w = Math.atan2(v, u), q = Math.hypot(u, v), e = q * (1 + 0.09 * Math.sin(w * 3 + 0.7) + 0.05 * Math.sin(w * 5 - 1.4)), a = (0.6 * Math.exp(-e * e * 5) + 0.4 * Math.exp(-e * e * 26)) * smooth(1, 0.55, q), k = (y * S + x) * 4;
        d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * a;
      }
      g.putImageData(im, 0, 0);
    });
  }

  /* category icons, drawn in a 100x100 box */
  function icon(g, i, x, y, s, main, dark) {
    g.save(); g.translate(x, y); g.scale(s / 100, s / 100);
    g.fillStyle = main; g.strokeStyle = dark; g.lineWidth = 5; g.lineJoin = 'round'; g.lineCap = 'round';
    function P(a, open) { g.beginPath(); for (var k = 0; k < a.length; k += 2) k ? g.lineTo(a[k], a[k + 1]) : g.moveTo(a[0], a[1]); if (!open) g.closePath(); }
    function C(cx, cy, r) { g.beginPath(); g.arc(cx, cy, r, 0, TAU); }
    if (i === 0) {
      P([14, 78, 6, 30, 30, 50, 50, 16, 70, 50, 94, 30, 86, 78]); g.fill(); g.fillRect(14, 82, 72, 11);
      C(6, 26, 7); g.fill(); C(50, 12, 8); g.fill(); C(94, 26, 7); g.fill();
      g.fillStyle = dark; C(50, 64, 7); g.fill(); C(28, 66, 5); g.fill(); C(72, 66, 5); g.fill();
    } else if (i === 1) {
      g.beginPath(); g.moveTo(22, 8); g.lineTo(78, 8); g.bezierCurveTo(80, 44, 66, 58, 56, 60); g.lineTo(56, 78); g.lineTo(76, 92); g.lineTo(24, 92); g.lineTo(44, 78); g.lineTo(44, 60); g.bezierCurveTo(34, 58, 20, 44, 22, 8); g.fill();
      g.strokeStyle = main; g.lineWidth = 7; g.beginPath(); g.arc(20, 27, 13, 1.2, 4.9); g.stroke(); g.beginPath(); g.arc(80, 27, 13, -1.75, 1.95); g.stroke();
      g.strokeStyle = dark; g.lineWidth = 5; P([30, 22, 70, 22], 1); g.stroke();
    } else if (i === 2) {
      g.beginPath(); g.moveTo(50, 24); g.quadraticCurveTo(28, 8, 4, 18); g.lineTo(4, 82); g.quadraticCurveTo(28, 72, 50, 88); g.quadraticCurveTo(72, 72, 96, 82); g.lineTo(96, 18); g.quadraticCurveTo(72, 8, 50, 24); g.fill();
      P([50, 26, 50, 84], 1); g.stroke(); g.lineWidth = 4;
      [34, 48, 62].forEach(function (q) { P([15, q, 39, q + 5], 1); g.stroke(); P([85, q, 61, q + 5], 1); g.stroke(); });
    } else if (i === 3) {
      [1, -1].forEach(function (s2) {
        g.save(); g.translate(50, 50); g.rotate(s2 * 0.75);
        P([-7, 22, -7, -44, 0, -58, 7, -44, 7, 22]); g.fill(); g.lineWidth = 3; g.stroke();
        g.fillRect(-20, 22, 40, 8); g.fillRect(-5, 30, 10, 18); C(0, 52, 7); g.fill(); g.restore();
      });
    } else if (i === 4) {
      P([24, 14, 76, 14, 96, 40, 50, 94, 4, 40]); g.fill(); g.lineWidth = 4;
      P([4, 40, 96, 40], 1); g.stroke(); P([24, 14, 34, 40, 50, 94, 66, 40, 76, 14], 1); g.stroke(); P([34, 40, 50, 14, 66, 40], 1); g.stroke();
    } else if (i === 6) { // lute
      g.save(); g.translate(50, 50); g.rotate(0.7); g.fillRect(-6, -50, 12, 52); g.fillRect(-13, -60, 26, 14);
      g.beginPath(); g.ellipse(0, 24, 27, 33, 0, 0, TAU); g.fill(); g.fillStyle = dark; C(0, 14, 9); g.fill(); g.fillRect(-13, 38, 26, 5);
      g.lineWidth = 2.5; P([-3, -44, -3, 38], 1); g.stroke(); P([3, -44, 3, 38], 1); g.stroke(); g.restore();
    } else if (i === 7) { // pocket watch
      C(50, 57, 38); g.fill(); g.fillRect(43, 8, 14, 14); g.strokeStyle = main; g.lineWidth = 6; C(50, 7, 9); g.stroke();
      g.fillStyle = dark; C(50, 57, 29); g.fill(); g.fillStyle = main; for (var h = 0; h < 12; h++) { C(50 + Math.sin(h * TAU / 12) * 23, 57 - Math.cos(h * TAU / 12) * 23, h % 3 ? 2 : 3.6); g.fill(); }
      g.lineWidth = 6; P([50, 40, 50, 57, 63, 65], 1); g.stroke();
    } else if (i === 8) { // boot
      g.beginPath(); g.moveTo(24, 8); g.lineTo(60, 8); g.lineTo(58, 50); g.bezierCurveTo(66, 62, 94, 60, 94, 80); g.lineTo(94, 84); g.lineTo(22, 84); g.bezierCurveTo(26, 60, 26, 40, 24, 8); g.fill();
      g.fillRect(20, 86, 76, 8); g.fillRect(20, 86, 22, 12); g.lineWidth = 5; P([25, 22, 60, 22], 1); g.stroke(); P([46, 40, 60, 36], 1); g.stroke(); P([46, 52, 62, 48], 1); g.stroke();
    } else if (i === 9) { // bust on a plinth
      g.beginPath(); g.ellipse(50, 27, 17, 21, 0, 0, TAU); g.fill(); P([43, 40, 57, 40, 59, 54, 80, 62, 84, 78, 16, 78, 20, 62, 41, 54]); g.fill(); g.fillRect(24, 82, 52, 8); g.fillRect(16, 90, 68, 8);
      g.lineWidth = 4; P([33, 18, 50, 12, 67, 18], 1); g.stroke(); P([36, 62, 50, 70, 64, 62], 1); g.stroke();
    } else if (i < 20) {
      P([38, 10, 62, 10, 62, 38, 88, 80, 82, 94, 18, 94, 12, 80, 38, 38]); g.fill(); g.fillRect(32, 4, 36, 11);
      g.fillStyle = dark; P([29, 62, 71, 62, 80, 80, 77, 87, 23, 87, 20, 80]); g.fill();
      g.fillStyle = main; C(42, 76, 6); g.fill(); C(58, 70, 4.5); g.fill();
    }
    if (i === 20) { g.beginPath(); g.ellipse(50, 48, 34, 42, 0, 0, TAU); g.fill(); g.fillStyle = dark; [34, 66].forEach(function (q) { g.beginPath(); g.ellipse(q, 42, 10, 6, 0, 0, TAU); g.fill(); }); g.beginPath(); g.arc(50, 62, 14, 0.3, 2.84); g.stroke(); }
    else if (i === 21) { g.lineWidth = 11; g.strokeStyle = main; C(50, 24, 16); g.stroke(); P([50, 42, 50, 94], 1); g.stroke(); P([50, 90, 72, 90], 1); g.stroke(); P([50, 72, 66, 72], 1); g.stroke(); }
    else if (i === 22) { P([30, 30, 70, 30, 74, 86, 26, 86]); g.fill(); P([22, 30, 50, 10, 78, 30]); g.fill(); g.fillRect(20, 86, 60, 9); g.fillStyle = dark; g.beginPath(); g.moveTo(50, 40); g.quadraticCurveTo(66, 62, 50, 76); g.quadraticCurveTo(34, 62, 50, 40); g.fill(); }
    else if (i === 23) { g.beginPath(); g.moveTo(50, 92); g.lineTo(8, 46); g.quadraticCurveTo(14, 12, 50, 10); g.quadraticCurveTo(86, 12, 92, 46); g.closePath(); g.fill(); [22, 40, 60, 78].forEach(function (q) { P([50, 86, q, 22], 1); g.stroke(); }); }
    else if (i === 24) { g.beginPath(); g.moveTo(50, 6); g.bezierCurveTo(76, 14, 90, 94, 50, 94); g.bezierCurveTo(10, 94, 24, 14, 50, 6); g.fill(); P([24, 52, 36, 42, 50, 54, 64, 42, 76, 52], 1); g.stroke(); }
    else if (i === 25) { g.beginPath(); g.ellipse(46, 62, 30, 28, 0, 0, TAU); g.fill(); P([70, 60, 94, 36, 86, 32, 68, 48]); g.fill(); g.strokeStyle = main; g.lineWidth = 8; g.beginPath(); g.arc(16, 58, 14, 1.4, 4.9); g.stroke(); g.fillRect(28, 26, 36, 8); C(46, 20, 7); g.fill(); }
    else if (i === 26) { C(50, 50, 42); g.fill(); g.fillStyle = dark; P([50, 16, 60, 50, 40, 50]); g.fill(); g.lineWidth = 5; P([40, 52, 50, 84, 60, 52]); g.stroke(); }
    else if (i === 27) { [[26, 20], [74, 20]].forEach(function (q) { C(q[0], q[1], 14); g.fill(); }); C(50, 48, 36); g.fill(); g.fillStyle = dark; C(37, 42, 5); g.fill(); C(63, 42, 5); g.fill(); g.beginPath(); g.ellipse(50, 56, 8, 6, 0, 0, TAU); g.fill(); P([50, 60, 50, 70], 1); g.stroke(); }
    else if (i === 28) { P([26, 64, 74, 64, 68, 94, 32, 94]); g.fill(); g.strokeStyle = main; g.lineWidth = 7; P([50, 64, 50, 24], 1); g.stroke(); [[30, 34, 0.6], [70, 34, -0.6], [50, 16, 1.57]].forEach(function (q) { g.beginPath(); g.ellipse(q[0], q[1], 21, 10, q[2], 0, TAU); g.fill(); }); }
    else if (i === 29) { g.beginPath(); g.moveTo(6, 52); g.quadraticCurveTo(14, 8, 50, 8); g.quadraticCurveTo(86, 8, 94, 52); g.closePath(); g.fill(); P([40, 54, 60, 54, 66, 94, 34, 94]); g.fill(); g.fillStyle = dark; C(34, 32, 7); g.fill(); C(62, 26, 8); g.fill(); C(76, 42, 5); g.fill(); }
    else if (i === 30) { P([6, 66, 94, 66, 78, 92, 22, 92]); g.fill(); P([48, 8, 48, 58, 14, 58]); g.fill(); P([56, 20, 56, 58, 84, 58]); g.fill(); }
    else if (i === 31) { g.beginPath(); g.moveTo(50, 14); g.bezierCurveTo(82, 18, 72, 58, 92, 74); g.lineTo(8, 74); g.bezierCurveTo(28, 58, 18, 18, 50, 14); g.fill(); C(50, 12, 7); g.fill(); C(50, 84, 9); g.fill(); }
    // the star tower
    else if (i >= 100) { var SG = window.SIGNS && window.SIGNS[Math.floor(i / 100)]; if (SG && SG[i % 100]) SG[i % 100](g, 50, 50, 100, main, dark); else { C(50, 50, 30); g.fill(); } }
    else if (i === 40) { C(50, 50, 29); g.fill(); g.save(); g.translate(50, 50); g.rotate(-0.38); g.beginPath(); g.ellipse(0, 0, 47, 13, 0, -0.35, Math.PI + 0.35); g.lineWidth = 15; g.stroke(); g.strokeStyle = main; g.lineWidth = 7; g.stroke(); g.restore(); C(86, 16, 5); g.fill(); C(14, 22, 4); g.fill(); }
    else if (i === 41) { g.save(); g.translate(50, 50); g.rotate(0.6); P([-14, 8, -32, 26, -30, 42, -12, 30]); g.fill(); P([14, 8, 32, 26, 30, 42, 12, 30]); g.fill(); g.beginPath(); g.moveTo(0, -54); g.bezierCurveTo(24, -32, 22, 8, 13, 32); g.lineTo(-13, 32); g.bezierCurveTo(-22, 8, -24, -32, 0, -54); g.fill(); P([-9, 37, 9, 37, 0, 56]); g.fill(); g.fillStyle = dark; C(0, -12, 9); g.fill(); g.restore(); }
    else if (i === 42) { P([22, 72, 34, 38, 38, 12, 62, 6, 86, 22, 64, 26, 70, 48, 78, 72]); g.fill(); g.beginPath(); g.ellipse(50, 80, 46, 12, 0, 0, TAU); g.fill(); C(88, 25, 6); g.fill(); g.lineWidth = 7; g.beginPath(); g.moveTo(26, 64); g.quadraticCurveTo(50, 74, 75, 64); g.stroke(); g.fillStyle = dark; C(50, 42, 6); g.fill(); }
    else if (i === 43) { g.beginPath(); g.moveTo(4, 52); g.bezierCurveTo(8, 0, 92, 0, 96, 52); g.quadraticCurveTo(84, 42, 73, 52); g.quadraticCurveTo(62, 42, 50, 52); g.quadraticCurveTo(38, 42, 27, 52); g.quadraticCurveTo(16, 42, 4, 52); g.fill(); g.fillRect(47, 4, 6, 12); g.lineWidth = 4; g.beginPath(); g.moveTo(27, 48); g.quadraticCurveTo(32, 24, 50, 14); g.quadraticCurveTo(68, 24, 73, 48); g.stroke(); g.strokeStyle = main; g.lineWidth = 7; g.beginPath(); g.moveTo(50, 48); g.lineTo(50, 82); g.arc(61, 82, 11, Math.PI, 0, true); g.stroke(); }
    else if (i === 44) { g.beginPath(); g.moveTo(8, 16); g.quadraticCurveTo(50, 28, 92, 16); g.quadraticCurveTo(82, 50, 92, 84); g.quadraticCurveTo(50, 72, 8, 84); g.quadraticCurveTo(18, 50, 8, 16); g.fill(); [[8, 16], [92, 16], [92, 84], [8, 84]].forEach(function (q) { C(q[0], q[1], 7); g.fill(); }); [36, 64].forEach(function (q) { g.beginPath(); g.arc(q, 46, 8, 0.2, 2.94); g.stroke(); }); g.beginPath(); g.arc(50, 58, 6, 0.3, 2.84); g.stroke(); }
    else if (i === 45) { g.fillRect(8, 58, 84, 32); g.fillRect(22, 32, 56, 24); [32, 50, 68].forEach(function (q) { g.fillRect(q - 3, 18, 6, 14); g.beginPath(); g.ellipse(q, 10, 4, 7, 0, 0, TAU); g.fill(); }); g.beginPath(); g.moveTo(10, 66); [22, 36, 50, 64, 78, 90].forEach(function (q, k) { g.quadraticCurveTo(q - 7, k % 2 ? 62 : 82, q, 68); }); g.stroke(); P([22, 57, 78, 57], 1); g.lineWidth = 3; g.stroke(); g.fillRect(2, 91, 96, 6); }
    else if (i === 46) { g.fillRect(20, 26, 60, 44); g.fillRect(30, 76, 40, 20); g.fillRect(8, 38, 9, 20); g.fillRect(83, 38, 9, 20); g.fillRect(47, 10, 6, 16); C(50, 9, 7); g.fill(); g.fillStyle = dark; C(37, 43, 7.5); g.fill(); C(63, 43, 7.5); g.fill(); g.fillRect(34, 57, 32, 6); }
    else if (i === 47) { g.beginPath(); g.ellipse(46, 56, 36, 25, 0, 0, TAU); g.fill(); g.fillRect(20, 72, 13, 20); g.fillRect(58, 72, 13, 20); P([60, 36, 72, 18, 78, 42]); g.fill(); g.fillRect(74, 48, 20, 19); g.strokeStyle = main; g.lineWidth = 5; g.beginPath(); g.arc(8, 44, 7, 0.4, 5); g.stroke(); C(42, 14, 11); g.fill(); g.strokeStyle = dark; P([30, 37, 54, 37], 1); g.stroke(); g.fillStyle = dark; C(68, 50, 4); g.fill(); C(87, 57, 3); g.fill(); }
    else if (i === 48) { g.strokeStyle = main; g.lineWidth = 9; C(26, 56, 20); g.stroke(); C(74, 56, 20); g.stroke(); g.beginPath(); g.arc(50, 54, 7, Math.PI, 0); g.stroke(); P([6, 50, 10, 26, 22, 22], 1); g.stroke(); P([94, 50, 90, 26, 78, 22], 1); g.stroke(); g.lineWidth = 5; P([18, 58, 28, 47], 1); g.stroke(); P([66, 58, 76, 47], 1); g.stroke(); }
    else if (i === 49) { g.strokeStyle = main; g.lineWidth = 10; P([10, 92, 52, 48], 1); g.stroke(); g.beginPath(); for (var w = 0; w < 10; w++) { var wr = w % 2 ? 13 : 30, wa = w * Math.PI / 5 - 0.75; g.lineTo(65 + Math.sin(wa) * wr, 35 - Math.cos(wa) * wr); } g.closePath(); g.fill(); [[22, 24, 6], [84, 78, 6], [52, 88, 4], [12, 52, 4]].forEach(function (q) { P([q[0], q[1] - q[2] * 2, q[0] + q[2] * 0.6, q[1] - q[2] * 0.6, q[0] + q[2] * 2, q[1], q[0] + q[2] * 0.6, q[1] + q[2] * 0.6, q[0], q[1] + q[2] * 2, q[0] - q[2] * 0.6, q[1] + q[2] * 0.6, q[0] - q[2] * 2, q[1], q[0] - q[2] * 0.6, q[1] - q[2] * 0.6]); g.fill(); }); }
    else if (i === 50) { g.strokeStyle = main; g.lineWidth = 6; C(50, 42, 36); g.stroke(); P([18, 78, 82, 78, 90, 96, 10, 96]); g.fill(); g.beginPath(); g.arc(50, 42, 34, 0.55, 2.59); g.fill(); P([50, 14, 64, 38, 57, 38, 68, 60, 32, 60, 43, 38, 36, 38]); g.fill(); [[28, 32], [74, 34], [66, 20], [32, 48]].forEach(function (q) { C(q[0], q[1], 3.2); g.fill(); }); }
    else if (i === 51) { g.beginPath(); g.moveTo(8, 62); g.lineTo(8, 36); g.arc(27, 34, 19, Math.PI, 0); g.lineTo(46, 62); g.fill(); g.beginPath(); g.moveTo(30, 15); g.lineTo(74, 15); g.quadraticCurveTo(94, 17, 94, 36); g.lineTo(94, 62); g.lineTo(51, 62); g.lineTo(51, 34); g.quadraticCurveTo(50, 20, 38, 15); g.fill(); g.fillRect(44, 62, 13, 34); g.fillStyle = dark; g.fillRect(15, 36, 24, 6); g.lineWidth = 6; P([72, 46, 72, 26], 1); g.stroke(); g.fillRect(70, 23, 17, 11); }
    g.restore();
  }
  var FONT = 'Georgia, "Palatino Linotype", "Noto Serif", "DejaVu Serif", serif';
  var signs = [];
  function signCanvas(w, h, bg, edge, fg, dark, drawIcon, key) {
    var draw = function (g) {
      var text = window.L ? L.t(key) : key; g.textAlign = 'left'; g.lineCap = 'butt';
      g.fillStyle = bg; g.fillRect(0, 0, w, h); if (AQ) AQ.wash(g, w, h, 1.3, 1);
      for (var k = 0; k < (AQ ? 0 : 40); k++) { g.fillStyle = k % 2 ? 'rgba(255,220,170,.035)' : 'rgba(0,0,0,.09)'; g.fillRect(0, rnd() * h, w, rr(1, 6)); }
      g.strokeStyle = edge; g.lineWidth = h * 0.045; rrect(g, h * 0.07, h * 0.07, w - h * 0.14, h * 0.86, h * 0.14); g.stroke();
      var is = h * 0.62, size = h * 0.6, avail = w - is - h * 0.75;
      g.font = 'bold ' + size + 'px ' + FONT;
      var tw = g.measureText(text).width; if (tw > avail) { size *= avail / tw; g.font = 'bold ' + size + 'px ' + FONT; tw = g.measureText(text).width; }
      var x = (w - (is + h * 0.22 + tw)) / 2;
      drawIcon(g, x, h * 0.19, is);
      g.textBaseline = 'alphabetic'; g.fillStyle = AQ ? 'rgba(196,105,63,.35)' : 'rgba(0,0,0,.7)'; g.fillText(text, x + is + h * 0.22 + h * 0.018, h * 0.5 + size * 0.34 + h * 0.025);
      g.fillStyle = fg; g.fillText(text, x + is + h * 0.22, h * 0.5 + size * 0.34);
    }, c = canvas(w, h, draw); c.sign = { redraw: function () { draw(c.getContext('2d')); c.sign.tex.needsUpdate = true; } }; signs.push(c.sign); return c;
  }

  /* ---------------------------------------------- smooth clay shapes (SDF + surface nets) */
  function prim(cx, cy, cz, rx, ry, rz, k, ex, ey, ez) {
    var o = { c: [cx, cy, cz], r: [rx, ry, rz], k: k || 0.1, m: null };
    if (ex || ey || ez) o.m = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(ex || 0, ey || 0, ez || 0)).transpose().elements;
    return o;
  }
  function sdfOf(prims) {
    return function (x, y, z) {
      var d = 1e3;
      for (var i = 0; i < prims.length; i++) {
        var q = prims[i], a = x - q.c[0], b = y - q.c[1], c = z - q.c[2], m = q.m;
        if (m) { var A = m[0] * a + m[4] * b + m[8] * c, B = m[1] * a + m[5] * b + m[9] * c; c = m[2] * a + m[6] * b + m[10] * c; a = A; b = B; }
        var rx = q.r[0], ry = q.r[1], rz = q.r[2];
        a /= rx; b /= ry; c /= rz;
        var k0 = Math.sqrt(a * a + b * b + c * c);
        a /= rx; b /= ry; c /= rz;
        var k1 = Math.sqrt(a * a + b * b + c * c) || 1e-6, e = k0 * (k0 - 1) / k1;
        if (k0 < 1e-4) e = -Math.min(rx, ry, rz);
        var h = Math.max(q.k - Math.abs(d - e), 0) / q.k;
        d = Math.min(d, e) - h * h * q.k * 0.25;
      }
      return d;
    };
  }
  function clay(sdf, colour, lo, hi, cell) {
    var nx = Math.ceil((hi[0] - lo[0]) / cell) + 1, ny = Math.ceil((hi[1] - lo[1]) / cell) + 1, nz = Math.ceil((hi[2] - lo[2]) / cell) + 1;
    var F = new Float32Array(nx * ny * nz), V = new Int32Array(nx * ny * nz).fill(-1), sx = 1, sy = nx, sz = nx * ny, i, j, k, o;
    for (k = 0; k < nz; k++) for (j = 0; j < ny; j++) for (i = 0; i < nx; i++) F[i + j * sy + k * sz] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    var P = [], N = [], C = [], I = [], U = [], c = new THREE.Color(), e = cell * 0.4;
    var E = [];
    for (var a = 0; a < 8; a++) for (var b = 0; b < 3; b++) if (!(a & (1 << b))) E.push([a, a | (1 << b)]);
    for (k = 0; k < nz - 1; k++) for (j = 0; j < ny - 1; j++) for (i = 0; i < nx - 1; i++) {
      o = i + j * sy + k * sz; var X = 0, Y = 0, Z = 0, n = 0;
      for (a = 0; a < 12; a++) {
        var p = E[a][0], q = E[a][1];
        var f = F[o + (p & 1) + ((p >> 1) & 1) * sy + (p >> 2) * sz], g = F[o + (q & 1) + ((q >> 1) & 1) * sy + (q >> 2) * sz];
        if ((f < 0) === (g < 0)) continue;
        var t = f / (f - g);
        X += (p & 1) + t * ((q & 1) - (p & 1)); Y += ((p >> 1) & 1) + t * (((q >> 1) & 1) - ((p >> 1) & 1)); Z += (p >> 2) + t * ((q >> 2) - (p >> 2)); n++;
      }
      if (!n) continue;
      X = lo[0] + (i + X / n) * cell; Y = lo[1] + (j + Y / n) * cell; Z = lo[2] + (k + Z / n) * cell;
      V[o] = P.length / 3; P.push(X, Y, Z);
      var gx = sdf(X + e, Y, Z) - sdf(X - e, Y, Z), gy = sdf(X, Y + e, Z) - sdf(X, Y - e, Z), gz = sdf(X, Y, Z + e) - sdf(X, Y, Z - e), l = Math.hypot(gx, gy, gz) || 1;
      N.push(gx / l, gy / l, gz / l); colour(X, Y, Z, gx / l, gy / l, gz / l, c); C.push(c.r, c.g, c.b);
      U.push((X + Z * 0.8) * 1.6, (Y + Z * 0.35) * 1.6);
    }
    function quad(o, u, v, flip) {
      var a = V[o], b = V[o - u], c2 = V[o - u - v], d = V[o - v];
      if (a < 0 || b < 0 || c2 < 0 || d < 0) return;
      flip ? I.push(a, c2, b, a, d, c2) : I.push(a, b, c2, a, c2, d);
    }
    for (k = 1; k < nz - 1; k++) for (j = 1; j < ny - 1; j++) for (i = 1; i < nx - 1; i++) {
      o = i + j * sy + k * sz; var s = F[o] < 0;
      if (s !== (F[o + sx] < 0)) quad(o, sy, sz, !s);
      if (s !== (F[o + sy] < 0)) quad(o, sz, sx, !s);
      if (s !== (F[o + sz] < 0)) quad(o, sx, sy, !s);
    }
    var G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    G.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
    G.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    G.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
    G.setIndex(I);
    return G;
  }

  /* Far version of a mesh: same vertex buffers, but an index in which neighbours within one grid cell are merged. */
  function addFar(o, cell, dist) {
    var g = o.geometry, P = g.attributes.position, ix = g.index, rep = new Uint32Array(P.count), seen = new Map(), out = [], k, parent = o.parent;
    for (k = 0; k < P.count; k++) {
      var key = (Math.round(P.getX(k) / cell) + 512) * 1048576 + (Math.round(P.getY(k) / cell) + 512) * 1024 + Math.round(P.getZ(k) / cell) + 512, f = seen.get(key);
      if (f === undefined) { seen.set(key, k); f = k; } rep[k] = f;
    }
    for (k = 0; k < ix.count; k += 3) { var a = rep[ix.getX(k)], b = rep[ix.getX(k + 1)], c = rep[ix.getX(k + 2)]; if (a !== b && b !== c && a !== c) out.push(a, b, c); }
    if (out.length > ix.count * 0.8) return;
    var h = new THREE.BufferGeometry(); for (var n in g.attributes) h.setAttribute(n, g.attributes[n]); h.setIndex(out);
    var far = new THREE.Mesh(h, o.material), lod = new THREE.LOD(); far.castShadow = o.castShadow; far.receiveShadow = o.receiveShadow; far.renderOrder = o.renderOrder; far.scale.copy(o.scale);
    lod.position.copy(o.position); o.position.set(0, 0, 0); parent.add(lod); lod.addLevel(o, 0); lod.addLevel(far, dist, 0.05); lod.name = parent.name;
  }
  function farAll(root, cell, dist, min) {
    var l = []; root.traverse(function (o) { if (o.isMesh && !o.isInstancedMesh && o.frustumCulled && !o.userData.noFar && !o.parent.isLOD && o.geometry.index && o.geometry.index.count / 3 > min) l.push(o); });
    l.forEach(function (o) { addFar(o, cell, dist); });
  }

  /* A tube that can be re-posed every frame without allocating (tail and neck). */
  function BendyTube(rings, segs, count, radius, colour, grain) {
    var n = (rings + 1) * (segs + 1), idx = [], col = [], uv = [], c = new THREE.Color();
    this.rings = rings; this.segs = segs; this.radius = radius;
    this.pts = new Float32Array(count * 3); this.count = count;
    this.centre = new Float32Array((rings + 1) * 3); this.up = new Float32Array((rings + 1) * 3); this.dir = new Float32Array((rings + 1) * 3);
    var g = this.geo = new THREE.BufferGeometry();
    this.P = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.N = new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3).setUsage(THREE.DynamicDrawUsage);
    for (var i = 0; i <= rings; i++) for (var j = 0; j <= segs; j++) {
      colour(i / rings, j / segs, c); col.push(c.r, c.g, c.b); uv.push(j / segs * 3, i / rings * grain);
      if (i < rings && j < segs) { var a = i * (segs + 1) + j, b = a + segs + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); } // wound so that the outside is the front
    }
    for (j = 1; j < segs - 1; j++) { a = rings * (segs + 1); idx.push(0, j, j + 1, a, a + j + 1, a + j); }    // both ends closed
    g.setAttribute('position', this.P); g.setAttribute('normal', this.N);
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
    this.cos = new Float32Array(segs + 1); this.sin = new Float32Array(segs + 1);
    for (j = 0; j <= segs; j++) { this.cos[j] = Math.cos(j / segs * TAU); this.sin[j] = Math.sin(j / segs * TAU); }
  }
  BendyTube.prototype.set = function (i, x, y, z) { this.pts[i * 3] = x; this.pts[i * 3 + 1] = y; this.pts[i * 3 + 2] = z; };
  BendyTube.prototype.pose = function () {
    var p = this.pts, C = this.centre, R = this.rings, S = this.segs, n = this.count, i, j, k;
    for (i = 0; i <= R; i++) {
      var u = i / R * (n - 1), s = Math.min(Math.floor(u), n - 2), t = u - s, a = Math.max(s - 1, 0), d = Math.min(s + 2, n - 1);
      for (k = 0; k < 3; k++) {
        var A = p[a * 3 + k], B = p[s * 3 + k], D = p[(s + 1) * 3 + k], E = p[d * 3 + k];
        C[i * 3 + k] = 0.5 * (2 * B + (D - A) * t + (2 * A - 5 * B + 4 * D - E) * t * t + (3 * B - A - 3 * D + E) * t * t * t);
      }
    }
    var pa = this.P.array, na = this.N.array, o = 0;
    for (i = 0; i <= R; i++) {
      var h = Math.min(i + 1, R) * 3, l = Math.max(i - 1, 0) * 3;
      var tx = C[h] - C[l], ty = C[h + 1] - C[l + 1], tz = C[h + 2] - C[l + 2], q = Math.hypot(tx, ty, tz) || 1; tx /= q; ty /= q; tz /= q;
      var sx = -tz, sz = tx; q = Math.hypot(sx, sz) || 1; sx /= q; sz /= q; // side = tangent x up
      var ux = -sz * ty, uy = sz * tx - sx * tz, uz = sx * ty;              // up = side x tangent
      this.up[i * 3] = ux; this.up[i * 3 + 1] = uy; this.up[i * 3 + 2] = uz; this.dir[i * 3] = tx; this.dir[i * 3 + 1] = ty; this.dir[i * 3 + 2] = tz;
      var r = this.radius(i / R);
      for (j = 0; j <= S; j++) {
        var c = this.cos[j], v = this.sin[j], x = sx * c + ux * v, y = uy * v, z = sz * c + uz * v;
        pa[o] = C[i * 3] + x * r; pa[o + 1] = C[i * 3 + 1] + y * r; pa[o + 2] = C[i * 3 + 2] + z * r;
        na[o] = x; na[o + 1] = y; na[o + 2] = z; o += 3;
      }
    }
    this.P.needsUpdate = true; this.N.needsUpdate = true;
  };

  /* =================================================================== DRAGON */
  function buildDragon(low) {
    var root = new THREE.Group(); root.name = 'dragon';
    var CORAL = new THREE.Color(0xcf4e28), DEEP = new THREE.Color(0x8c2220), CREAM = new THREE.Color(0xf2c07c), BLUSH = new THREE.Color(0xf0605a), AMBER = 0xffb63c, MAW = new THREE.Color(0x5a1418);
    if (AQ) { CORAL.set(0xf5743c); DEEP.set(0xcf4a2c); CREAM.set(0xffe6b4); BLUSH.set(0xf0705a); }
    var scales = tex(LK ? LK.scales() : canvas(128, 128, function (g) {
      g.fillStyle = '#fff'; g.fillRect(0, 0, 128, 128); g.lineWidth = 2.5; g.strokeStyle = 'rgba(120,30,20,.17)';
      for (var r = -1; r < 5; r++) for (var q = -1; q < 5; q++) { g.beginPath(); g.arc(q * 32 + (r & 1 ? 16 : 0), r * 32, 17, 0.1, Math.PI - 0.1); g.stroke(); }
    }), true);
    var scaleN = low ? null : relief(canvas(256, 256, function (g) { // overlapping scales, each a soft little dome
      g.fillStyle = '#555'; g.fillRect(0, 0, 256, 256);
      for (var r = -1; r < 9; r++) for (var q = -1; q < 9; q++) { var x = q * 32 + (r & 1 ? 16 : 0), y = (8 - r) * 32 - 16, d = g.createRadialGradient(x, y - 7, 2, x, y - 3, 21); d.addColorStop(0, '#d8d8d8'); d.addColorStop(0.75, '#a0a0a0'); d.addColorStop(1, '#5a5a5a'); g.fillStyle = d; g.beginPath(); g.arc(x, y - 3, 20, 0, TAU); g.fill(); }
    }), 2.2, 6).normal;
    // a soft light along the silhouette, stronger on edges that face up
    function rim(m, color, power) {
      m.onBeforeCompile = function (sh) { sh.uniforms.rimC = { value: new THREE.Color(color).multiplyScalar(power) }; sh.fragmentShader = 'uniform vec3 rimC;\n' + sh.fragmentShader.replace('#include <opaque_fragment>', 'float rimF = pow(1.0 - saturate(dot(normal, normalize(vViewPosition))), 3.5); outgoingLight += rimC * rimF * (0.35 + 0.65 * saturate(normal.y * 0.8 + 0.35));\n#include <opaque_fragment>'); };
      m.customProgramCacheKey = function () { return 'rim'; }; return m;
    }
    var skin = rim(new THREE.MeshStandardMaterial({ vertexColors: true, map: scales, roughness: 0.5, metalness: 0 }), 0xffa060, 0.32);
    if (AQ) skin.color.setRGB(1.22, 1.2, 1.16);
    if (scaleN) { skin.normalMap = scaleN; skin.normalScale.set(0.55, 0.55); }
    var plain = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide }), 0xffc890, 0.18);
    var cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    if (GO) cloth.map = GO.tex; else if (PT) { cloth.map = tex(PT.brush.last || PT.brush(), true); cloth.map.repeat.set(4, 2.5); }
    function mesh(g, m, parent, cast) { var o = new THREE.Mesh(g, m); o.castShadow = cast !== false; o.receiveShadow = true; (parent || root).add(o); return o; }

    /* bed: an enormous, well-loved cushion */
    var bed = new Batch('keep'), cg = new THREE.SphereGeometry(1, FINE ? 72 : 42, FINE ? 20 : 14), cp = cg.attributes.position, cc = [], i;
    for (i = 0; i < cp.count; i++) {
      var x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), f = Math.hypot(x, z) || 1e-5, q = Math.pow(f, 0.55) / f, an = Math.atan2(z, x);
      var se = 1 / Math.pow(Math.pow(Math.abs(Math.cos(an)), 3.2) + Math.pow(Math.abs(Math.sin(an)), 3.2), 1 / 3.2);
      var puff = 1 + 0.05 * Math.sin(an * 14) * smooth(0.5, 1, f);
      cp.setXYZ(i, x * q * se * 2.42, (y > 0 ? Math.pow(y, 0.42) * 0.275 : -Math.pow(-y, 0.4) * 0.275) * puff, z * q * se * 1.27);
      var st = Math.sin(an * 14) > 0 ? 1 : 0.8; cc.push(st, st, st);
    }
    cg.computeVertexNormals(); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    bed.add(cg, TONE.bed, mat4(0, -0.2, 0));
    var cord = [];
    for (i = 0; i < 40; i++) { an = i / 40 * TAU; se = 1 / Math.pow(Math.pow(Math.abs(Math.cos(an)), 3.2) + Math.pow(Math.abs(Math.sin(an)), 3.2), 1 / 3.2); cord.push(new THREE.Vector3(Math.cos(an) * se * 2.44, -0.2, Math.sin(an) * se * 1.29)); }
    bed.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord, true), FINE ? 96 : 60, 0.045, FINE ? 10 : 5, true), 0xf2b441);
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (s) {
      var X = s[0] * 1.98, Z = s[1] * 1.07; bed.add(ball(0.09, 8, 6), 0xf2b441, mat4(X, -0.22, Z)); bed.add(cyl(0.05, 0.12, 0.24, 8), 0xf7c765, mat4(X, -0.37, Z + s[1] * 0.03));
    });
    mesh(bed.geo(), cloth);

    /* body */
    var bp = [
      prim(-0.35, 0.68, -0.45, 1.22, 0.86, 0.78, 0.3), prim(0.5, 0.58, -0.35, 0.72, 0.66, 0.66, 0.35), prim(0.72, 0.8, -0.45, 0.46, 0.46, 0.42, 0.3),
      prim(-0.98, 0.46, 0.12, 0.6, 0.54, 0.48, 0.13, 0, 0.25, 0.1),                                    // haunch
      prim(-0.62, 0.13, 0.62, 0.23, 0.15, 0.34, 0.12, 0, 0.2, 0),                                      // hind foot
      prim(-0.71, 0.13, 0.93, 0.1, 0.1, 0.11, 0.05), prim(-0.55, 0.14, 0.97, 0.1, 0.11, 0.11, 0.05), prim(-0.4, 0.13, 0.91, 0.095, 0.1, 0.11, 0.05),
      prim(-1.45, 0.4, -0.45, 0.45, 0.4, 0.4, 0.3)                                                      // tail root
    ];
    [[1.28, 1], [0.12, -1]].forEach(function (a) {                                                        // arms and mitten paws
      bp.push(prim(a[0] - a[1] * 0.02, 0.32, 0.15, 0.26, 0.28, 0.48, 0.16), prim(a[0], 0.14, 0.72, 0.21, 0.16, 0.32, 0.14));
      [-0.13, 0, 0.13].forEach(function (d) { bp.push(prim(a[0] + d, 0.13, 1.0 - Math.abs(d) * 0.35, 0.088, 0.1, 0.12, 0.045)); });
    });
    var bs = sdfOf(bp), spots = [];
    for (i = 0; i < 15; i++) spots.push([rr(-1.4, 0.5), rr(0.75, 1.6), rr(-0.6, 0.45), rr(0.06, 0.14)]);
    var bodyGeo = clay(bs, function (x, y, z, nx, ny, nz, c) {
      c.copy(CORAL).lerp(DEEP, smooth(0.5, 1.45, y + ny * 0.2) * 0.75);
      for (var k = 0; k < spots.length; k++) { var s = spots[k], d = Math.hypot(x - s[0], y - s[1], z - s[2]); if (d < s[3] * 1.5) c.lerp(DEEP, 0.7 * (1 - smooth(s[3] * 0.9, s[3] * 1.5, d))); }
      var toe = smooth(0.8, 0.95, z) * 0.45; if (y < 0.4) c.lerp(CREAM, toe);
      c.lerp(CREAM, 0.85 * smooth(0.55, 0.3, Math.hypot((x - 0.68) * 0.9, (y - 0.45) * 0.6)) * smooth(0, 0.5, nz));
      c.multiplyScalar((AQ ? 0.86 : 0.62) + (AQ ? 0.14 : 0.38) * smooth(-0.05, 0.45, y));
    }, [-2.05, -0.12, -1.4], [1.75, 1.72, 1.3], !FINE ? 0.115 : 0.088);
    var body = new THREE.Group(); root.add(body); body.position.set(-0.2, 0, -0.45);
    var bm = mesh(bodyGeo, skin, body); bm.position.set(0.2, 0, 0.45);

    /* claws, collected once */
    var cl = new Batch('keep'), claw = new THREE.ConeGeometry(0.035, 0.11, 6);
    [[1.15, 1.07], [1.28, 1.11], [1.41, 1.07], [-0.01, 1.07], [0.12, 1.11], [0.25, 1.07], [-0.73, 1.02], [-0.55, 1.07], [-0.38, 1.01]].forEach(function (a) { cl.add(claw, 0xfff0d0, mat4(a[0], 0.08, a[1], 1.75)); });
    mesh(cl.geo(), plain);

    /* tail */
    var tail = new BendyTube(34, 12, 8, function (u) { return u > 0.985 ? 0.012 : 0.06 + 0.33 * Math.pow(1 - u, 1.15); }, function (u, v, c) {
      c.copy(CORAL).lerp(DEEP, 0.65 * smooth(0.3, 1, Math.sin(v * TAU)) + 0.25 * (Math.sin(u * 60) > 0.55 ? 1 : 0));
      c.lerp(CREAM, 0.85 * smooth(-0.2, -0.6, Math.sin(v * TAU)) * smooth(0.06, 0.3, u));
    }, -7);
    var tailMesh = mesh(tail.geo, skin); tailMesh.frustumCulled = false;
    var TAIL = [[-1.35, 0.42, -0.5], [-1.92, 0.38, -0.3], [-2.08, 0.31, 0.25], [-1.76, 0.25, 0.74], [-1.25, 0.2, 1.0], [-0.78, 0.16, 1.16], [-0.42, 0.2, 1.2], [-0.24, 0.36, 1.2]];
    var tip = new THREE.Group(); root.add(tip); // a plump leaf-shaped tip
    var tb = new Batch('keep'), leaf = new THREE.Shape();
    leaf.moveTo(0, -0.03); leaf.bezierCurveTo(-0.05, 0.02, -0.21, 0.0, -0.19, 0.13); leaf.bezierCurveTo(-0.17, 0.23, -0.06, 0.27, 0, 0.38); leaf.bezierCurveTo(0.06, 0.27, 0.17, 0.23, 0.19, 0.13); leaf.bezierCurveTo(0.21, 0.0, 0.05, 0.02, 0, -0.03);
    tb.add(new THREE.ExtrudeGeometry(leaf, { depth: 0.03, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.035, bevelSegments: 3, curveSegments: 7 }), AMBER, mat4(0, 0, -0.012, 0, 0, 0, 0.82)); mesh(tb.geo(), plain, tip);

    /* neck */
    var neck = new BendyTube(14, 16, 5, function (u) { return 0.44 - 0.11 * Math.sin(u * Math.PI * 0.8); }, function (u, v, c) {
      var s = Math.sin(v * TAU); c.copy(CORAL).lerp(DEEP, smooth(0.2, 1, s) * 0.7);
      if (s < -0.1) c.lerp(CREAM, smooth(-0.1, -0.5, s) * (Math.sin(u * 46) > -0.5 ? 0.9 : 0.6));
    }, 3);
    var neckMesh = mesh(neck.geo, skin); neckMesh.frustumCulled = false;

    /* back spikes ride on body, tail and neck */
    var spikeG = lathe([[0.1, -0.05], [0.085, 0.05], [0.045, 0.15], [0.001, 0.2]], 8);
    var spikes = new THREE.InstancedMesh(spikeG, new THREE.MeshStandardMaterial({ color: AMBER, roughness: 0.5 }), 26);
    spikes.castShadow = true; spikes.frustumCulled = false; root.add(spikes);
    var bodySpikes = [];
    for (i = 0; i < 9; i++) {
      var sx = -1.42 + i * 0.235, sy = 2.2; while (bs(sx, sy, -0.47) > 0 && sy > 0.2) sy -= 0.02;
      bodySpikes.push([sx, sy, -0.47, clamp((-0.35 - sx) * 0.55, -0.6, 0.6) * -1, 0.8 + 0.65 * Math.sin((i + 0.6) / 9.4 * Math.PI)]);
    }

    /* tiny, hopeful wings */
    var wingB = new Batch('keep');
    (function () {
      var sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.12, 0.42, 0.08, 0.72); sh.quadraticCurveTo(0.4, 0.8, 0.98, 0.62);
      sh.quadraticCurveTo(0.72, 0.52, 0.76, 0.3); sh.quadraticCurveTo(0.52, 0.34, 0.46, 0.08); sh.quadraticCurveTo(0.26, 0.16, 0, 0);
      var g = new THREE.ShapeGeometry(sh, 8), p = g.attributes.position; // slight cup
      for (var k = 0; k < p.count; k++) p.setZ(k, 0.16 * Math.sin(p.getX(k) * 2.6) - 0.05);
      g.computeVertexNormals(); wingB.add(g, 0xffa04e);
      function bone(a, r) { a.forEach(function (v) { v[2] = 0.16 * Math.sin(v[0] * 2.6) - 0.045; }); wingB.add(tube(a, r, 10, 6), 0xb23a2a); }
      bone([[0, 0, 0], [0.1, 0.4, 0], [0.08, 0.72, 0]], 0.05); bone([[0.08, 0.72, 0], [0.5, 0.77, 0], [0.98, 0.62, 0]], 0.032);
      bone([[0.08, 0.72, 0], [0.45, 0.58, 0], [0.76, 0.3, 0]], 0.024); bone([[0.08, 0.72, 0], [0.32, 0.42, 0], [0.46, 0.08, 0]], 0.022);
      var sown = seed; [[0.98, 0.62, 0.032], [0.76, 0.3, 0.024], [0.46, 0.08, 0.022]].forEach(function (v) { wingB.add(ball(v[2] * 1.12, 7, 5), 0xb23a2a, mat4(v[0], v[1], 0.16 * Math.sin(v[0] * 2.6) - 0.045)); }); seed = sown;
      wingB.add(ball(0.065, 8, 6), 0xb23a2a, mat4(0.08, 0.72, -0.01)); wingB.add(new THREE.ConeGeometry(0.04, 0.15, 6), 0xfff0d0, mat4(0.06, 0.82, 0, 0, 0, 0.2));
    })();
    var wg = wingB.geo(), wingL = new THREE.Group(), wingR = new THREE.Group();
    mesh(wg, plain, wingL); mesh(wg, plain, wingR).scale.x = -1;
    // both are drawn in body space: the near one on the flank, the far one behind the spine
    wingR.position.set(-0.15, 0.88, 0.42); wingL.position.set(0.42, 1.05, 0.0); body.add(wingL, wingR);

    /* head: faces +z, origin in the middle of the skull */
    var head = new THREE.Group(); root.add(head);
    var JAW = prim(0, -0.19, 0.4, 0.3, 0.185, 0.33, 0.12), PEACH = AQ ? new THREE.Color(1.15, 0.78, 0.5) : P2 ? new THREE.Color(2.15, 1.1, 0.56) : new THREE.Color(1.9, 1.2, 0.85), // over-bright on purpose: the chin only ever gets the dim light from the floor
      faceP = [
      prim(0, 0.1, -0.02, 0.53, 0.46, 0.47, 0.1), prim(-0.3, -0.08, 0.2, 0.27, 0.25, 0.27, 0.16), prim(0.3, -0.08, 0.2, 0.27, 0.25, 0.27, 0.16),
      prim(0, -0.05, 0.5, 0.36, 0.215, 0.34, 0.16),
      prim(-0.17, 0.09, 0.71, 0.105, 0.085, 0.1, 0.09), prim(0.17, 0.09, 0.71, 0.105, 0.085, 0.1, 0.09),
      prim(-0.26, 0.4, 0.32, 0.19, 0.06, 0.1, 0.07, 0.35, -0.3, -0.1), prim(0.26, 0.4, 0.32, 0.19, 0.06, 0.1, 0.07, 0.35, 0.3, 0.1) // heavy grumpy brows
    ], hs = sdfOf(faceP.concat([JAW])), skull = sdfOf(faceP);
    // the mouth is one curve, a slight smile: the head ends just below it, the lower jaw is a cup that closes around the head from below
    function lipY(x) { return -0.182 + 0.86 * Math.pow(Math.min(Math.abs(x), 0.42), 2.1) + 0.012 * Math.exp(-x * x * 150); }
    function upper(x, y, z) { var w = Math.max(smooth(0.3, 0.38, Math.abs(x)), smooth(0.34, 0.2, z)), s = w < 1 ? skull(x, y, z) : 0; if (w > 0) s += (hs(x, y, z) - s) * w; return Math.max(s, lipY(x) - 0.05 - 0.5 * Math.max(smooth(0.42, 0.12, z), smooth(0.31, 0.38, Math.abs(x))) - y); }
    function lower(x, y, z) { return Math.max(hs(x, y, z) + 0.022 - 0.036 * smooth(0.46, 0.34, Math.abs(x)) * smooth(0.1, 0.3, z), y - lipY(x) + 0.12 * smooth(0.335, 0.4, Math.abs(x))); }
    function face(x, y, z, nx, ny, nz, c) {
      var ax = Math.abs(x);
      c.copy(CORAL).lerp(DEEP, 0.6 * smooth(0.2, 0.55, y) * smooth(0.45, 0.05, z));
      c.lerp(DEEP, 0.65 * smooth(0.37, 0.43, y) * smooth(0.2, 0.32, z));
      c.lerp(CREAM, 0.42 * smooth(0.45, 0.72, z) * smooth(0.2, 0.05, y)); c.lerp(PEACH, 0.95 * smooth(-0.1, -0.95, ny) * smooth(-0.08, -0.3, y) * smooth(-0.3, 0.6, z) * (1 - 0.45 * smooth(0.08, 0.34, ax)));
      c.lerp(BLUSH, 0.75 * smooth(0.2, 0.08, Math.hypot(ax - 0.45, y + 0.02, z - 0.33)));
      [[0.1, 0.17, 0.62], [0.03, 0.2, 0.54], [0.15, 0.21, 0.5]].forEach(function (s) { if (Math.hypot(ax - s[0], y - s[1], z - s[2]) < 0.034) c.lerp(DEEP, 0.7); });
    }
    var headGeo = clay(upper, function (x, y, z, nx, ny, nz, c) { face(x, y, z, nx, ny, nz, c); c.lerp(MAW, smooth(0.004, -0.02, y - lipY(x)) * smooth(0.35, 0.31, Math.abs(x)) * smooth(0.3, 0.4, z)); }, [-0.72, -0.5, -0.62], [0.72, 0.68, 1.0], !FINE ? 0.058 : 0.049);
    var headM = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }), 0xffa060, 0.28); if (scaleN) { headM.normalMap = scaleN.clone(); headM.normalMap.repeat.set(1.7, 1.7); headM.normalScale.set(0.22, 0.22); }
    mesh(headGeo, headM, head);
    // lower jaw: its own piece, hinged below the ears, so Morgó can talk
    var jaw = new THREE.Group(), JY = -0.13, JZ = 0.08; jaw.position.set(0, JY, JZ); head.add(jaw);
    var jawB = new Batch('keep'), jawGeo = clay(lower, function (x, y, z, nx, ny, nz, c) { slope(_v.set(x, y, z), _v); face(x, y, z, _v.x, _v.y, _v.z, c); c.lerp(MAW, smooth(0.45, 0.8, ny) * smooth(-0.03, -0.012, y - lipY(x)) * smooth(0.34, 0.29, Math.abs(x))); }, [-0.5, -0.46, -0.06], [0.5, 0.04, 0.92], !FINE ? 0.054 : 0.048), jp = jawGeo.attributes.position, jn = jawGeo.attributes.normal;
    jawB.add(ball(1, 12, 8), 0xe8636a, mat4(0, -0.165 - JY, 0.52 - JZ, 0, 0, 0, 0.17, 0.045, 0.19));
    function onFace(x, y, lift) { var z = 1.1, d; while ((d = hs(x, y, z)) > 0 && z > -0.2) z -= Math.max(0.004, d * 0.5); return new THREE.Vector3(x, y, z + (lift || 0)); }

    // a point on the closed face, lifted off along the surface normal
    function onSkin(x, y, lift) {
      var p = onFace(x, y); return p.addScaledVector(slope(p, new THREE.Vector3()), lift);
    }
    function slope(p, to) { var x = p.x, y = p.y, z = p.z, e = 0.02; return to.set(hs(x + e, y, z) - hs(x - e, y, z), hs(x, y + e, z) - hs(x, y - e, z), hs(x, y, z + e) - hs(x, y, z - e)).normalize(); }
    function rope(pts, n, sides, r, tint) { // a tube with its own thickness (and colour) at every point
      var c = new THREE.CatmullRomCurve3(pts), g = new THREE.TubeGeometry(c, n, 1, sides), p = g.attributes.position, o = new THREE.Vector3(), col = [];
      for (var k = 0; k < p.count; k++) {
        var u = Math.floor(k / (sides + 1)) / n; c.getPointAt(u, o); var w = r(u, o);
        p.setXYZ(k, o.x + (p.getX(k) - o.x) * w, o.y + (p.getY(k) - o.y) * w, o.z + (p.getZ(k) - o.z) * w); _col.set(0xffffff); if (tint) tint(u, _col); col.push(_col.r, _col.g, _col.b);
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); return g;
    }
    for (i = 0; i < jp.count; i++) if (jp.getY(i) < lipY(jp.getX(i)) - 0.004) { _v.set(jp.getX(i), jp.getY(i), jp.getZ(i)); slope(_v, _v); jn.setXYZ(i, _v.x, _v.y, _v.z); } // the cut must not show in the shading of the chin
    var hb = new Batch('keep'), mouth = [], lip = [], FANGS = [[0.195, 0.148, 0.046], [-0.215, 0.085, 0.031]], sown;
    sown = seed; for (i = -12; i <= 12; i++) { var mx = i / 12 * 0.385; mouth.push(onSkin(mx, lipY(mx) + 0.02 + 0.03 * Math.pow(Math.abs(i / 12), 12), 0.004)); if (Math.abs(i) < 12) lip.push(onSkin(mx, lipY(mx) - 0.009, 0.011)); }
    hb.add(rope(mouth, 40, 6, function (u) { return 0.004 + 0.016 * Math.pow(Math.sin(Math.PI * u), 0.35); }), 0x54141a);
    jawGeo.userData.round = true; jawB.add(jawGeo, 0xffffff, mat4(0, -JY, -JZ));
    // lower lip, swollen where a fang grows out of it
    jawB.add(rope(lip, 36, 6, function (u, o) { var w = 0.004 + 0.02 * Math.pow(Math.sin(Math.PI * u), 0.35); FANGS.forEach(function (f) { var d = (o.x - f[0]) / f[2] / 1.4; w += f[2] * 0.52 * Math.exp(-d * d); }); return w; }), 0xdb5f3c, mat4(0, -JY, -JZ));
    FANGS.forEach(function (f) { // the snaggle tooth and its little brother grow from the lower jaw and lie over the upper lip
      var y = lipY(f[0]) - 0.004, q = [];
      for (var k = 0; k <= 4; k++) q.push(onSkin(f[0] + Math.sign(f[0]) * f[1] * 0.18 * k * k / 16, y + f[1] * k / 4, f[2] * (0.05 + 0.5 * Math.sin(k / 4 * Math.PI) + 0.08 * k)));
      var g = rope(q, 8, 9, function (u) { return f[2] * Math.pow(1 - u, 0.72) * (0.6 + 0.4 * smooth(0, 0.16, u) + 0.36 * u) + 0.0015; }, function (u, c) { c.setRGB(1.12, 1.04 + 0.03 * u, 0.8 + 0.16 * u); }), n = g.attributes.normal;
      for (k = 0; k < n.count; k++) n.setXYZ(k, n.getX(k), n.getY(k) + 0.45, n.getZ(k) + 0.2); // catches the light from above, also when seen from below
      jawB.add(g, 0xffffff, mat4(0, -JY, -JZ));
    });
    seed = sown; for (i = 0; i < 6; i++) rnd(); // the hall behind him is built from the same dice
    [-1, 1].forEach(function (s) {
      hb.add(ball(0.045, 10, 7), 0x4a1218, mat4(s * 0.175, 0.105, 0.795, 0.1, s * 0.35, s * 0.4, 1, 0.68, 0.45));                               // nostrils
      hb.add(tube([[s * 0.3, 0.38, -0.12], [s * 0.41, 0.6, -0.2], [s * 0.53, 0.75, -0.36], [s * 0.56, 0.8, -0.52]], 0.075, 12, 8), 0xffe6b8);  // horns
      hb.add(ball(0.076, 8, 6), 0xf2b45c, mat4(s * 0.56, 0.8, -0.53)); hb.add(torus(0.082, 0.02, 6, 12), 0xf2b45c, mat4(s * 0.43, 0.63, -0.22, 0.9, s * 0.35, 0));
      // frilled ear
      var es = new THREE.Shape(); es.moveTo(0, 0.11); es.quadraticCurveTo(0.24, 0.24, 0.5, 0.12); es.quadraticCurveTo(0.34, 0.08, 0.36, -0.04); es.quadraticCurveTo(0.22, 0, 0.2, -0.13); es.quadraticCurveTo(0.1, -0.06, 0, -0.1);
      var eg = new THREE.ShapeGeometry(es, 6), ep = eg.attributes.position; for (var k = 0; k < ep.count; k++) ep.setZ(k, 0.1 * Math.sin(ep.getX(k) * 5)); eg.computeVertexNormals();
      hb.add(eg, 0xffa04e, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, s > 0 ? -0.25 : -0.25));
      hb.add(tube([[0, 0.1, 0], [0.24, 0.19, 0.09], [0.5, 0.12, 0.06]], 0.028, 8, 6), 0xb23a2a, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, -0.25));
      sown = seed; hb.add(ball(0.031, 7, 5), 0xb23a2a, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, -0.25).multiply(mat4(0.5, 0.12, 0.06))); seed = sown;
    });
    mesh(jawB.geo(), plain, jaw);
    mesh(hb.geo(), plain, head);
    if (AQ) { var hullM = AQ.hullMat(THREE); [[bodyGeo, body, bm], [tail.geo, root, tailMesh], [neck.geo, root, neckMesh], [headGeo, head]].forEach(function (h) { var o = new THREE.Mesh(h[0], hullM); o.castShadow = false; if (h[2]) { o.position.copy(h[2].position); o.frustumCulled = h[2].frustumCulled; } h[1].add(o); }); } // his ink contour

    /* eyes: ball, painted iris, lower lid, rotating upper lid */
    var eyeTex = tex(canvas(512, 256, function (g) {
      g.fillStyle = '#fff3dc'; g.fillRect(0, 0, 512, 256); g.translate(128, 128); // u=.25 looks to +z on a three.js sphere
      function disc(r, f, x, y) { g.fillStyle = f; g.beginPath(); g.arc(x || 0, y || 0, r, 0, TAU); g.fill(); }
      var sh = g.createRadialGradient(0, 0, 58, 0, 0, 92); sh.addColorStop(0, 'rgba(150,70,40,.55)'); sh.addColorStop(1, 'rgba(150,70,40,0)'); disc(92, sh);
      disc(63, '#4a1a08'); var ir = g.createRadialGradient(0, 14, 16, 0, 0, 60); ir.addColorStop(0, '#ffe98a'); ir.addColorStop(0.45, '#ffb52a'); ir.addColorStop(0.85, '#e8730f'); ir.addColorStop(1, '#8a3408'); disc(59, ir);
      for (var k = 0; k < 64; k++) { var a = k / 64 * TAU + rnd() * 0.05, r0 = rr(34, 42), r1 = rr(48, 57); g.strokeStyle = k % 2 ? 'rgba(255,240,150,.5)' : 'rgba(140,50,8,.4)'; g.lineWidth = rr(1, 2.6); g.beginPath(); g.moveTo(Math.cos(a) * r0, Math.sin(a) * r0); g.lineTo(Math.cos(a) * r1, Math.sin(a) * r1); g.stroke(); }
      disc(40, 'rgba(60,18,8,.55)'); disc(38, '#160a10'); var gl = g.createRadialGradient(0, 26, 2, 0, 20, 30); gl.addColorStop(0, 'rgba(210,90,40,.6)'); gl.addColorStop(1, 'rgba(210,90,40,0)'); disc(37, gl);
      disc(17, '#fff', 17, -21); disc(8, 'rgba(255,255,255,.95)', -19, 18); disc(4, 'rgba(255,255,255,.8)', -8, 27);
    }));
    var eyeMat = new THREE.MeshStandardMaterial({ map: eyeTex, roughness: 0.06, emissiveMap: eyeTex, emissive: 0xffffff, emissiveIntensity: 0.16 }); eyeMat.userData.env = 0.8;
    var ER = 0.178, eyeG = new THREE.SphereGeometry(ER, 26, 18), lidB = new Batch('keep'), lowB = new Batch('keep');
    lidB.add(new THREE.SphereGeometry(ER * 1.1, 20, 8, 0, TAU, 0, Math.PI / 2), 0xcc4d28);
    var lash = []; for (i = 0; i <= 16; i++) { an = Math.PI * (0.04 + 0.92 * i / 16); lash.push([Math.cos(an) * ER * 1.11, 0, Math.sin(an) * ER * 1.11]); }
    lidB.add(tube(lash, 0.0145, 24, 6), 0x4a1218);
    lowB.add(new THREE.SphereGeometry(ER * 1.07, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), 0xee7048, mat4(0, 0, 0, 0.3));
    var lids = [], eyeballs = [], lidG = lidB.geo(), lowG = lowB.geo();
    [-1, 1].forEach(function (s) {
      var e = new THREE.Group(); e.position.set(s * 0.262, 0.185, 0.32); e.rotation.set(-0.06, s * 0.3, s * -0.05); head.add(e);
      var b = mesh(eyeG, eyeMat, e, false); b.rotation.y = -s * 0.24; eyeballs.push(b);
      mesh(lowG, plain, e, false); lids.push(mesh(lidG, plain, e, false));
    });

    /* nightcap */
    var cap = new THREE.Group(); cap.position.set(-0.06, 0.45, -0.06); cap.rotation.set(-0.18, 0, 0.2); head.add(cap);
    var cb = new Batch('keep'), rad = [0.335, 0.32, 0.29, 0.25, 0.2, 0.15, 0.11, 0.075, 0.045], path = new THREE.CatmullRomCurve3([[0, 0, 0], [0.01, 0.2, 0], [-0.07, 0.4, 0.02], [-0.28, 0.5, 0.06], [-0.5, 0.36, 0.12], [-0.58, 0.12, 0.16]].map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    var tg = new THREE.TubeGeometry(path, 32, 1, 16), tp = tg.attributes.position, tcol = [], ctr = new THREE.Vector3();
    for (i = 0; i < tp.count; i++) {
      var ri = Math.floor(i / 17), uu = ri / 32, rf = uu * 8, r0 = Math.min(Math.floor(rf), 7), rad2 = rad[r0] + (rad[r0 + 1] - rad[r0]) * (rf - r0); path.getPointAt(uu, ctr);
      tp.setXYZ(i, ctr.x + (tp.getX(i) - ctr.x) * rad2, ctr.y + (tp.getY(i) - ctr.y) * rad2, ctr.z + (tp.getZ(i) - ctr.z) * rad2);
      var stripe = Math.floor(uu * 9) % 2 ? 1 : 0; _col.set(stripe ? 0xf6ecd2 : TONE.cap); tcol.push(_col.r, _col.g, _col.b);
    }
    tg.computeVertexNormals(); tg.setAttribute('color', new THREE.Float32BufferAttribute(tcol, 3)); cb.add(tg, 0xffffff);
    cb.add(torus(0.335, 0.075, 8, 24), 0xfff4dc, mat4(0, 0.02, 0, Math.PI / 2)); cb.add(new THREE.IcosahedronGeometry(0.12, 2), 0xfff4dc, mat4(-0.59, 0.03, 0.17));
    var hats = { nightcap: mesh(cb.geo(), cloth, cap) }, hatName = 'nightcap'; hats.nightcap.userData.noFar = true;
    // the other hats are only built when they are first worn
    var HATS = {
      crown: function (b) {
        b.add(lathe([[0.3, -0.05], [0.33, -0.04], [0.33, 0.01], [0.305, 0.03], [0.325, 0.2], [0.3, 0.2], [0.285, 0], [0.29, -0.05]], 28), 0xffc02e);
        b.add(new THREE.SphereGeometry(0.29, 18, 8, 0, TAU, 0, Math.PI / 2), 0xa3203c, mat4(0, 0.06, 0, 0, 0, 0, 1, 0.95, 1));
        for (var k = 0; k < 8; k++) {
          var a = k / 8 * TAU, F = mat4(Math.sin(a) * 0.318, 0.2, Math.cos(a) * 0.318, 0, a, 0), big = k % 2 === 0;
          var P = function (g, c, m) { b.add(g, c, F.clone().multiply(m)); };
          P(new THREE.ConeGeometry(0.1, big ? 0.24 : 0.15, 4), 0xffc02e, mat4(0, big ? 0.11 : 0.065, 0, 0.12, 0, 0, 1.1, 1, 0.3)); P(ball(big ? 0.042 : 0.03, 9, 7), big ? 0xffe6a0 : 0xffd35a, mat4(0, big ? 0.24 : 0.15, 0.03));
          P(new THREE.OctahedronGeometry(0.042, 0), big ? 0x2fc4a0 : 0xe8354d, mat4(0, -0.1, 0.005, 0, 0, 0, 1, 1.25, 0.6));
        }
      },
      flowers: function (b) {
        b.add(torus(0.335, 0.05, 6, 26), 0x3f7a3c, mat4(0, 0.01, 0, Math.PI / 2));
        var cols = [0xffd9e6, 0xf27fa5, 0xfff3d0, 0x9c7be0, 0xffb84a];
        for (var k = 0; k < 11; k++) {
          var a = k / 11 * TAU + 0.12, F = mat4(Math.sin(a) * 0.36, 0.05 + 0.03 * (k % 2), Math.cos(a) * 0.36, -0.45, a, 0, 1 + 0.25 * (k % 3 === 0)), c = cols[(k * 3) % 5];
          for (var q = 0; q < 5; q++) { var h = q / 5 * TAU; b.add(ball(1, 7, 5), c, F.clone().multiply(mat4(Math.sin(h) * 0.062, Math.cos(h) * 0.062, 0.03, 0, 0, -h, 0.042, 0.058, 0.02))); }
          b.add(ball(0.036, 8, 6), c === 0xffb84a ? 0x8a4a1c : 0xffc22e, F.clone().multiply(mat4(0, 0, 0.045)));
          b.add(ball(1, 6, 4), k % 2 ? 0x5fa04a : 0x3f7a3c, F.clone().multiply(mat4(0.1, -0.075, 0, 0, 0, 0.9, 0.035, 0.085, 0.014)));
        }
      },
      chef: function (b) {
        b.add(lathe([[0.3, -0.05], [0.335, -0.04], [0.33, 0.2], [0.3, 0.21]], 26), 0xf4efe4);
        for (var k = 0; k < 7; k++) { var a = k / 7 * TAU; b.add(ball(1, 14, 10), k % 2 ? 0xffffff : 0xf1eadb, mat4(Math.sin(a) * 0.23, 0.32 + 0.03 * (k % 2), Math.cos(a) * 0.23, 0, 0, 0, 0.2, 0.19, 0.2)); }
        b.add(ball(1, 14, 10), 0xffffff, mat4(0, 0.43, 0, 0, 0, 0, 0.27, 0.17, 0.27)); b.add(torus(0.336, 0.02, 6, 26), 0xd8473f, mat4(0, 0.02, 0, Math.PI / 2));
        b.add(lathe([[0.001, 0], [0.045, 0], [0.05, 0.02], [0.03, 0.2], [0.05, 0.24], [0.06, 0.3], [0.03, 0.35], [0.001, 0.36]], 10), 0xb9793f, mat4(0.34, 0.02, 0.1, 0.25, 0, -0.35)); // a wooden spoon behind the band
      },
      pirate: function (b) {
        b.add(new THREE.SphereGeometry(0.32, 20, 10, 0, TAU, 0, Math.PI / 2), 0x2f2a44, mat4(0, 0, 0, 0, 0, 0, 1, 1.05, 1));
        var brim = function (o) { var q = new THREE.Shape(); q.moveTo(-0.72 - o, 0.1 + o); q.bezierCurveTo(-0.5, 0.12 + o, -0.32, 0.44 + o, 0, 0.46 + o); q.bezierCurveTo(0.32, 0.44 + o, 0.5, 0.12 + o, 0.72 + o, 0.1 + o); q.bezierCurveTo(0.45, -0.1 - o, -0.45, -0.1 - o, -0.72 - o, 0.1 + o); return new THREE.ExtrudeGeometry(q, { depth: 0.03, bevelEnabled: false, curveSegments: 8 }); };
        [1, -1].forEach(function (s) { // the brim, turned up in front and behind
          b.add(brim(0), 0x3a3354, mat4(0, -0.04, s * 0.3 - 0.015, s * 0.14)); b.add(brim(0.03), 0xffc22e, mat4(0, -0.04, s * 0.27 - 0.015, s * 0.14)); });
        b.add(new THREE.CylinderGeometry(0.1, 0.1, 0.03, 20), 0xffc22e, mat4(0, 0.17, 0.355, Math.PI / 2 + 0.14)); b.add(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 20), 0xfff1d2, mat4(0, 0.17, 0.365, Math.PI / 2 + 0.14));
        for (var k = 0; k < 6; k++) b.add(ball(1, 8, 6), k % 2 ? 0xf27f5a : 0xe8453d, mat4(-0.46 - k * 0.055, 0.2 + k * 0.075 - k * k * 0.006, 0.06, 0, 0, 0.75 + k * 0.05, 0.12 - k * 0.01, 0.055, 0.02)); // a feather
      },
      phones: function (b) {
        var X = 0.6, y = -0.3; b.add(torus(X, 0.05, 8, 30, Math.PI), 0x2f3350, mat4(0, y, 0, 0, 0, 0, 1, 0.78, 1)); b.add(torus(X, 0.075, 8, 18, 1.5), 0x35d6c0, mat4(0, y - 0.02, 0, 0, 0, Math.PI / 2 - 0.75, 1, 1, 1).premultiply(mat4(0, 0, 0, 0, 0, 0, 1, 0.78, 1)));
        [1, -1].forEach(function (s) {
          b.add(new THREE.CylinderGeometry(0.21, 0.23, 0.13, 22), 0xe8453d, mat4(s * (X + 0.05), y - 0.04, 0, 0, 0, Math.PI / 2)); b.add(torus(0.16, 0.07, 8, 20), 0x2b2436, mat4(s * (X - 0.04), y - 0.04, 0, 0, Math.PI / 2, 0));
          b.add(new THREE.CylinderGeometry(0.11, 0.11, 0.03, 18), 0xffc22e, mat4(s * (X + 0.125), y - 0.04, 0, 0, 0, Math.PI / 2)); });
      },
      wizard: function (b) {
        b.add(lathe([[0.001, 0], [0.3, 0], [0.5, -0.05], [0.64, -0.02], [0.645, 0.005], [0.5, -0.02], [0.33, 0.045], [0.31, 0.05]], 26), 0x43358f);
        var path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 0.32, -0.02), new THREE.Vector3(0.05, 0.6, -0.06), new THREE.Vector3(0.2, 0.8, -0.06), new THREE.Vector3(0.4, 0.8, 0)]);
        var g = new THREE.TubeGeometry(path, 16, 1, 16), p = g.attributes.position, v = new THREE.Vector3();
        for (var k = 0; k < p.count; k++) { var u = Math.floor(k / 17) / 16, w = 0.33 * Math.pow(1 - u, 0.8) + 0.012 + 0.016 * Math.sin(u * 40) * (1 - u); path.getPointAt(u, v); p.setXYZ(k, v.x + (p.getX(k) - v.x) * w, v.y + (p.getY(k) - v.y) * w, v.z + (p.getZ(k) - v.z) * w); }
        g.computeVertexNormals(); b.add(g, 0x4d3da6); b.add(torus(0.315, 0.035, 6, 24), 0xf2b441, mat4(0, 0.075, 0, Math.PI / 2, 0, 0, 1, 1, 1.4));
        var st = new THREE.Shape(); for (k = 0; k < 10; k++) { var a = k / 10 * TAU, R = k % 2 ? 0.45 : 1; k ? st.lineTo(Math.sin(a) * R, Math.cos(a) * R) : st.moveTo(0, 1); }
        var sg = new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false });
        [[0.02, 0.24, 0.075, 0], [-0.55, 0.36, 0.05, 0.3], [0.75, 0.33, 0.055, 0.5], [0.15, 0.47, 0.045, 0.6], [-1.5, 0.22, 0.06, 0.2], [1.7, 0.2, 0.065, 0.1]].forEach(function (q) { var h = 0.335 * Math.pow(1 - q[1] / 1.08, 0.8) + 0.012; b.add(sg, 0xffd24a, mat4(Math.sin(q[0]) * h, q[1], Math.cos(q[0]) * h - 0.015, -0.3, q[0], q[3], q[2])); });
        b.add(ball(0.05, 9, 7), 0xffd24a, mat4(0.43, 0.78, 0.01));
      },
      stars: function (b) { // a ring of golden stars for supporters
        b.add(torus(0.325, 0.03, 8, 30), 0xffc02e, mat4(0, 0.01, 0, Math.PI / 2));
        var st = new THREE.Shape(), k; for (k = 0; k < 10; k++) { var a = k / 10 * TAU, R = k % 2 ? 0.45 : 1; k ? st.lineTo(Math.sin(a) * R, Math.cos(a) * R) : st.moveTo(0, 1); }
        var sg = new THREE.ExtrudeGeometry(st, { depth: 0.35, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.1, bevelSegments: 1 });
        for (k = 0; k < 9; k++) { var h = k / 9 * TAU, s = k === 0 ? 0.13 : k % 2 ? 0.07 : 0.095; b.add(sg, k % 2 ? 0x7de8ff : 0xffd24a, mat4(Math.sin(h) * 0.33, 0.06 + s, Math.cos(h) * 0.33 - 0.01, 0, h, 0, s)); if (k) b.add(ball(0.022, 7, 5), 0xfff4dc, mat4(Math.sin(h - 0.35) * 0.345, 0.03, Math.cos(h - 0.35) * 0.345)); }
      },
      party: function (b) {
        var n = 10, cols = [0xf0486a, 0xffd447, 0x35b6b0];
        for (var k = 0; k < n; k++) { var a = 0.27 * (1 - k / n) + 0.012, c = 0.27 * (1 - (k + 1) / n) + 0.012, g = cyl(c, a, 0.066, 18, true); b.add(g, cols[k % 3], mat4(0, 0.033 + k * 0.066, 0)); }
        for (k = 0; k < 14; k++) { a = k / 14 * TAU; b.add(ball(0.05, 7, 5), k % 2 ? 0xfff4dc : 0xffd447, mat4(Math.sin(a) * 0.27, 0.0, Math.cos(a) * 0.27)); }
        for (k = 0; k < 9; k++) { a = k / 9 * TAU; b.add(cyl(0.004, 0.022, 0.2, 5), cols[k % 3], mat4(Math.sin(a) * 0.06, 0.72, Math.cos(a) * 0.06, Math.cos(a) * 0.75, 0, -Math.sin(a) * 0.75)); }
        b.add(ball(0.055, 9, 7), 0xfff4dc, mat4(0, 0.67, 0));
      },
      straw: function (b) { // a straw hat for the garden. The nest came with the first spring
        var k, a, pr = [[0.001, 0.3], [0.1, 0.298], [0.19, 0.275], [0.25, 0.225], [0.275, 0.15], [0.29, 0.07], [0.31, 0.01], [0.38, -0.012], [0.45, -0.02], [0.52, -0.018], [0.59, -0.008], [0.655, 0.012], [0.67, 0.026]], g = new THREE.LatheGeometry(pr.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 30), p = g.attributes.position, c = [];
        for (k = 0; k < p.count; k++) { var ring = k % 13, turn = Math.floor(k / 13), x = p.getX(k), z = p.getZ(k), r = Math.hypot(x, z), w = ring > 6 ? (r - 0.31) / 0.36 : 0; a = Math.atan2(x, z); p.setY(k, p.getY(k) + 0.03 + 0.02 * Math.min(1, w * 4) + w * w * (0.05 * Math.sin(a * 2 + 0.6) + 0.02 * Math.sin(a * 5)) + w * 0.09 * Math.max(0, -Math.sin(a + 0.5))); var q = (ring % 2 ? 0.86 : 1.04) * (turn % 2 ? 0.93 : 1.05); c.push(q, q * 0.98, q * 0.9); }
        g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.add(g, 0xf4c452);
        for (k = 0; k < 9; k++) { a = k * 0.7 + 0.2; b.add(cyl(0.003, 0.005, 0.11, 4), 0xe0b450, mat4(Math.sin(a) * 0.69, 0.06 + 0.09 * Math.max(0, -Math.sin(a + 0.5)) + 0.05 * Math.sin(a * 2 + 0.6), Math.cos(a) * 0.69, Math.cos(a) * 1.4, 0, -Math.sin(a) * 1.4 + (k % 3 - 1) * 0.3)); } // loose straws
        b.add(lathe([[0.312, 0.042], [0.303, 0.08], [0.292, 0.118]], 30), 0xc8202e); // the ribbon and its bow, tails hanging over the brim
        [-1, 1].forEach(function (s) { b.add(ball(1, 9, 6), 0xd8283a, mat4(-0.3 + s * 0.012, 0.09 + s * 0.012, 0.125 + s * 0.075, 0, -1.18, s * 0.35, 0.082, 0.052, 0.026)); b.add(tube([[-0.31, 0.08, 0.13 + s * 0.02], [-0.42, 0.063, 0.17 + s * 0.05], [-0.54, 0.09, 0.21 + s * 0.09]], 0.02, 6, 5), 0xc8202e); }); b.add(ball(0.034, 8, 6), 0xa8182a, mat4(-0.315, 0.09, 0.13));
        var N = mat4(0.14, 0.292, 0.1, 0.24, 0, -0.3); function on(geo, col, m) { b.add(geo, col, N.clone().multiply(m)); } // the nest
        for (k = 0; k < 5; k++) on(torus(0.1 + 0.012 * (k % 3), 0.022, 5, 16), [0x8a6238, 0x6e4a28, 0xa87c48][k % 3], mat4(0.004 * Math.sin(k * 2), 0.012 + k * 0.017, 0.004 * Math.cos(k * 3), Math.PI / 2 + 0.1 * Math.sin(k * 4), 0.1 * Math.cos(k * 3)));
        on(new THREE.CircleGeometry(0.1, 12).rotateX(-Math.PI / 2), 0x5a3c20, mat4(0, 0.035, 0)); for (k = 0; k < 12; k++) { a = k * 2.4; on(cyl(0.003, 0.004, 0.15, 4), k % 2 ? 0xb88c54 : 0x6e4a28, mat4(Math.sin(a) * 0.115, 0.03 + 0.05 * (k % 4) / 3, Math.cos(a) * 0.115, 1.3 + 0.3 * Math.sin(k), a + 1.3)); }
        on(ball(1, 8, 6), 0x9fe0e8, mat4(-0.055, 0.075, 0.035, 0, 0, 0.3, 0.032, 0.04, 0.032)); on(ball(1, 8, 6), 0xb8ecf0, mat4(-0.045, 0.072, -0.04, 0.3, 0, 0, 0.032, 0.04, 0.032));
        // the tenant, fast asleep as well
        on(ball(1, 11, 8), 0x4a8fe0, mat4(0.03, 0.115, 0, -0.2, 0, 0, 0.066, 0.06, 0.08)); on(ball(1, 9, 7), 0xffb36a, mat4(0.03, 0.105, 0.03, 0, 0, 0, 0.052, 0.045, 0.058)); on(ball(0.05, 11, 8), 0x5a9fee, mat4(0.03, 0.182, 0.048)); on(new THREE.ConeGeometry(0.014, 0.042, 6), 0xffb020, mat4(0.03, 0.176, 0.108, Math.PI / 2)); on(ball(1, 7, 5), 0x3a78c8, mat4(0.03, 0.125, -0.095, 0.5, 0, 0, 0.026, 0.01, 0.055));
        [-1, 1].forEach(function (s) { on(torus(0.0095, 0.0032, 4, 7, Math.PI), 0x1a2038, mat4(0.03 + s * 0.026, 0.19, 0.09, 0, s * 0.5, Math.PI)); on(ball(1, 7, 5), 0x3a78c8, mat4(0.03 + s * 0.06, 0.118, -0.012, -0.25, 0, s * 0.2, 0.014, 0.036, 0.055)); });
        [[0.006, 0.05], [0, 0.056], [-0.006, 0.05]].forEach(function (q) { on(cyl(0.0015, 0.004, 0.03, 4), 0x5a9fee, mat4(0.03 + q[0] * 1.5, 0.182 + q[1], 0.04, -0.3, 0, -q[0] * 60)); });
      },
      astro: function (b) { // an astronomer's cone, tall and midnight blue; the tip has nodded off with him
        var path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0, 0), new THREE.Vector3(0, 0.3, -0.03), new THREE.Vector3(-0.02, 0.62, -0.06), new THREE.Vector3(-0.13, 0.86, -0.05), new THREE.Vector3(-0.32, 0.88, 0.02), new THREE.Vector3(-0.44, 0.7, 0.07)]);
        var NU = 22, NR = 18, g = new THREE.TubeGeometry(path, NU, 1, NR), p = g.attributes.position, v = new THREE.Vector3(), c = [], k, a, A = new THREE.Color(0x101b56), B = new THREE.Color(0x3b3fa8);
        function wide(u) { return 0.318 * Math.pow(1 - u, 0.82) + 0.016 + 0.012 * Math.sin(u * 46) * Math.min(1, u * 4) * (1 - u); }
        for (k = 0; k < p.count; k++) { var u = Math.floor(k / (NR + 1)) / NU, w = wide(u); path.getPointAt(u, v); p.setXYZ(k, v.x + (p.getX(k) - v.x) * w, v.y + (p.getY(k) - v.y) * w, v.z + (p.getZ(k) - v.z) * w); _col.copy(A).lerp(B, u * 0.8); c.push(_col.r, _col.g, _col.b); }
        g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); b.add(g, 0xffffff);
        // turned-up cuff with a golden hem
        b.add(lathe([[0.318, -0.02], [0.352, -0.005], [0.368, 0.05], [0.366, 0.11], [0.345, 0.135], [0.318, 0.12]], 28), 0x2b2f86); [[0.365, 0.128, 0.013], [0.35, -0.004, 0.011]].forEach(function (q) { b.add(torus(q[0], q[2], 5, 30), 0xf6c044, mat4(0, q[1], 0, Math.PI / 2)); });
        var st = new THREE.Shape(); for (k = 0; k < 10; k++) { a = k / 10 * TAU; var R = k % 2 ? 0.44 : 1; k ? st.lineTo(Math.sin(a) * R, Math.cos(a) * R) : st.moveTo(0, 1); }
        var sg = new THREE.ExtrudeGeometry(st, { depth: 0.16, bevelEnabled: false }), T = new THREE.Vector3(), O = new THREE.Vector3(), X = new THREE.Vector3(), Y = new THREE.Vector3();
        function skin(u, turn, lift) { path.getPointAt(u, v); path.getTangentAt(u, T); O.set(Math.sin(turn), 0, Math.cos(turn)); O.addScaledVector(T, -O.dot(T)).normalize(); X.crossVectors(T, O).normalize(); Y.crossVectors(O, X); return v.clone().addScaledVector(O, wide(u) + lift); } // a place on the cone, and its axes
        function star(u, turn, s, spin) { var q = skin(u, turn, -s * 0.05), slope = 0.32; b.add(sg, 0xffd24a, new THREE.Matrix4().makeBasis(X, Y, O).setPosition(q).multiply(mat4(0, 0, 0, -slope, 0, spin, s))); return q; }
        // one constellation across the front, single stars all around
        var con = [[0.2, -0.62, 0.05], [0.3, -0.22, 0.07], [0.24, 0.24, 0.045], [0.37, 0.5, 0.055], [0.46, 0.05, 0.05]].map(function (q, n) { star(q[0], q[1], q[2], n * 0.5); return skin(q[0], q[1], 0.006); });
        for (k = 0; k < 4; k++) { var P = con[k], Q = con[k + 1], mid = skin((k === 0 ? 0.255 : k === 1 ? 0.275 : k === 2 ? 0.31 : 0.42), (k === 0 ? -0.42 : k === 1 ? 0.01 : k === 2 ? 0.37 : 0.28), 0.006); b.add(tube([P, mid, Q], 0.0045, 6, 4), 0xffe9a8); }
        [[0.22, 1.35, 0.06], [0.4, 1.7, 0.05], [0.25, 2.5, 0.055], [0.42, 3.1, 0.06], [0.22, 3.9, 0.05], [0.38, 4.6, 0.055], [0.22, 5.1, 0.045], [0.58, 0.5, 0.042], [0.62, 2.2, 0.04], [0.7, 4.2, 0.036]].forEach(function (q, n) { star(q[0], q[1], q[2], n); });
        for (k = 0; k < 22; k++) { var d = skin(0.17 + 0.6 * (k * 0.755 % 1), k * 0.5698 * TAU, 0.001); b.add(ball(0.007 + 0.004 * (k % 3), 5, 4), 0xfff2c8, mat4(d.x, d.y, d.z)); }
        // a crescent moon dangling from the tip
        var tip = path.getPointAt(1), m = new THREE.Shape(); m.absarc(0, 0, 0.085, 0.75, TAU - 0.75, false); m.absarc(0.05, 0, 0.0605, TAU - 1.27, 1.27, true); b.add(ball(0.026, 8, 6), 0xf6c044, mat4(tip.x, tip.y, tip.z)); b.add(cyl(0.0035, 0.0035, 0.08, 4), 0xf6c044, mat4(tip.x, tip.y - 0.05, tip.z));
        b.add(new THREE.ExtrudeGeometry(m, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 1, curveSegments: 12 }), 0xffd24a, mat4(tip.x + 0.008, tip.y - 0.17, tip.z - 0.011, 0, 0.2, 0.25));
        // the little spyglass he can never find, tucked in the cuff
        var F = mat4(0.255, 0.17, 0.262, 0.12, 0.77, -0.32); [[0.03, 0.12, 0, 0x7a3f22], [0.025, 0.09, 0.095, 0xe8b440], [0.033, 0.018, 0.147, 0xf6c044], [0.034, 0.018, 0.052, 0xf6c044]].forEach(function (q) { b.add(cyl(q[0], q[0], q[1], 10), q[3], F.clone().multiply(mat4(0, q[2], 0))); }); b.add(ball(1, 8, 4), 0xbfe8ff, F.clone().multiply(mat4(0, 0.156, 0, 0, 0, 0, 0.026, 0.008, 0.026)));
      }
    };
    var hatMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.9 });
    function setHat(n) {
      var won = window.StarPrize && StarPrize.hats || {}; if (n !== 'nightcap' && !HATS[n] && !won[n]) n = 'nightcap';
      if (!hats[n] && won[n]) { hats[n] = won[n]({ Batch: Batch, mat4: mat4, ball: ball, lathe: lathe, tube: tube, torus: torus, cyl: cyl, plain: plain, metal: hatMetal }); cap.add(hats[n]); plain.envMapIntensity = 0.3; } // the hats for the stars are made in starprize.js
      if (!hats[n]) { var b = new Batch('keep'); HATS[n](b); hats[n] = mesh(b.geo(), n === 'crown' || n === 'stars' ? hatMetal : plain, cap); hats[n].material.envMapIntensity = n === 'crown' || n === 'stars' ? 0.9 : 0.3; if (n === 'party') { hats[n].position.set(0.05, 0.06, 0.04); } if (n === 'crown') hats[n].position.set(0.05, 0.03, 0.02); }
      for (var k in hats) hats[k].visible = k === n; hatName = n;
    }

    /* smoke puffs + floating Z letters */
    var PUFFS = 8, puffG = new THREE.IcosahedronGeometry(1, 1);
    var puffs = new THREE.InstancedMesh(puffG, new THREE.MeshBasicMaterial({ color: 0xe9e4da, transparent: true, opacity: 0.3, depthWrite: false }), PUFFS); puffs.frustumCulled = false; root.add(puffs);
    var zTex = tex(canvas(64, 64, function (g) { g.font = 'bold 58px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = 'rgba(40,24,40,.75)'; g.strokeText('Z', 32, 34); g.fillStyle = '#ffeec4'; g.fillText('Z', 32, 34); }));
    var zeds = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: zTex, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 3); zeds.frustumCulled = false; root.add(zeds);

    /* ---- animation (all scratch objects are reused) */
    var M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), S = new THREE.Vector3(), V = new THREE.Vector3(), W = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), E = new THREE.Euler(), nose = new THREE.Vector3();
    var also = null, target = 0, eyeTarget = 0, awake = 0, eyes = 0, push = 0, talkOn = false, talkAmt = 0, k;
    var MODES = { sleep: [0, 0], drowsy: [0.45, 0.52], awake: [1, 1] };
    function place(inst, n, x, y, z, s) { S.set(s, s, s); V.set(x, y, z); M.compose(V, Q, S); inst.setMatrixAt(n, M); }
    function along(tb, ring) { W.set(tb.up[ring * 3], tb.up[ring * 3 + 1], tb.up[ring * 3 + 2]); Q.setFromUnitVectors(UP, W); }
    function update(dt, t) {
      var step = clamp(target - awake, -dt * 0.5, dt * 0.75); awake += step; eyes += clamp(eyeTarget - eyes, -dt * 0.6, dt * 0.9);
      push += ((step > 0 ? 1 : 0) - push) * Math.min(1, dt * 6); talkAmt += ((talkOn ? 1 : 0) - talkAmt) * Math.min(1, dt * 9);
      var a = awake * awake * (3 - 2 * awake), over = Math.sin(awake * Math.PI) * 0.08 * push, half = clamp(1 - Math.abs(awake - 0.45) / 0.45, 0, 1); // half: how drowsy
      var nod = half * (0.5 + 0.5 * Math.sin(t * 0.62)); nod = nod * nod * 0.16;                 // the head sinks, then catches itself
      var chat = talkAmt * (0.35 + 0.65 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.35 * Math.sin(t * 13.7)));
      jaw.rotation.x = 0.02 * (0.5 + 0.5 * Math.sin(t * 1.25)) + chat * 0.36;
      var ph = t * (1.25 + 0), br = Math.sin(ph), inh = 0.5 + 0.5 * br;               // breath
      body.scale.set(1 + 0.012 * br, 1 + 0.032 * br, 1 + 0.02 * br);
      // tail: slow drift with a now-and-then twitch of the tip
      var tw = Math.max(0, Math.sin(t * 0.7)); tw = tw * tw * tw * tw * Math.sin(t * 9) * 0.1 + 0.03 * Math.sin(t * 1.1) + a * 0.12 * Math.sin(t * 2.6);
      for (k = 0; k < 8; k++) { var w = Math.max(0, (k - 4) / 3); tail.set(k, TAIL[k][0] + tw * w * w * 0.9, TAIL[k][1] + w * w * (0.05 + Math.abs(tw) * 0.8), TAIL[k][2]); }
      tail.pose();
      tip.position.set(tail.centre[102], tail.centre[103], tail.centre[104]); tip.rotation.z = Math.atan2(-tail.dir[102], tail.dir[103]);
      // head
      head.position.set(0.7 - 0.12 * a + 0.03 * a * Math.sin(t * 0.8), 0.42 + 0.018 * br * (1 - a) + a * (0.93 + 0.02 * br) + over - nod * 0.35 + chat * 0.02, 0.4 + 0.02 * a);
      head.rotation.set(0.05 * (1 - a) + a * (0.1 + 0.03 * Math.sin(t * 0.9)) - over * 2.5 + nod - chat * 0.05, -0.13 * (1 - a) + a * (-0.1 + 0.08 * Math.sin(t * 0.55)), 0.09 * (1 - a) + a * 0.05 * Math.sin(t * 0.7));
      cap.rotation.z = 0.2 + 0.02 * br + over * 1.6; if (hats[hatName].userData.tick) hats[hatName].userData.tick(t); if (also) also(t);
      // neck follows
      head.updateMatrix(); V.set(0, -0.03, -0.12).applyMatrix4(head.matrix); W.set(0, 0.04 - 0.35 * a, -0.42).applyMatrix4(head.matrix);
      neck.set(0, 0.55, 0.62, -0.62); neck.set(1, 0.72, 0.84 + 0.12 * a, -0.55 + 0.04 * a); neck.set(2, (0.74 + W.x) / 2, (0.88 + W.y) / 2 + 0.03 + 0.04 * a, (-0.5 + W.z) / 2 - 0.05); neck.set(3, W.x, W.y, W.z); neck.set(4, V.x, V.y, V.z); neck.pose();
      // spikes: 9 body, 11 tail, 5 neck
      var n = 0;
      for (k = 0; k < 9; k++) { var b = bodySpikes[k]; E.set(-0.1, 0, b[3]); Q.setFromEuler(E); place(spikes, n++, b[0] , b[1] * (1 + 0.032 * br), b[2], b[4]); }
      for (k = 0; k < 11; k++) { var r = 4 + Math.round(k * 2.6), R = tail.radius(r / 34); along(tail, r); place(spikes, n++, tail.centre[r * 3] + W.x * R * 0.96, tail.centre[r * 3 + 1] + W.y * R * 0.96, tail.centre[r * 3 + 2] + W.z * R * 0.96, 0.85 - k * 0.045); }
      for (k = 0; k < 5; k++) { r = 3 + k * 2; R = neck.radius(r / 14); along(neck, r); place(spikes, n++, neck.centre[r * 3] + W.x * R * 0.97, neck.centre[r * 3 + 1] + W.y * R * 0.97, neck.centre[r * 3 + 2] + W.z * R * 0.97, 0.85); }
      spikes.count = n; spikes.instanceMatrix.needsUpdate = true;
      // eyelids: closed 1.0, heavy-lidded when awake, with blinks
      var open = eyes * (1 - nod * 1.8 * half), bl = t * 0.27 % 1; bl = bl > 0.955 ? Math.sin((bl - 0.955) / 0.045 * Math.PI) : 0;
      var lid = 0.36 - open * (1 - bl) * 1.12;
      lids[0].rotation.x = lids[1].rotation.x = lid;
      // wings: a sleepy flutter
      var fl = Math.max(0, Math.sin(t * 0.43 + 2)); fl = Math.pow(fl, 12) * Math.sin(t * 16) * 0.09 + 0.03 * br + a * 0.16;
      wingR.rotation.set(-0.42, 0.18 + fl, 0.42 + fl); wingL.rotation.set(-0.2, 0.15 - fl, 0.12 - fl);
      // smoke
      nose.set(0, 0.12, 0.86).applyMatrix4(head.matrix); Q.identity();
      for (k = 0; k < PUFFS; k++) {
        var side = k & 1 ? 1 : -1, life = (t * 0.199 + (k >> 1) * 0.055 + (k >> 2) * 0.445) % 1, age = life * 5; // one exhale per breath
        if (age > 2.6) { place(puffs, k, 0, -5, 0, 0.0001); continue; }
        var g = age / 2.6; place(puffs, k, nose.x + side * (0.17 + g * (0.14 + 0.5 * a + 0.4 * half)) + Math.sin(age * 2 + k) * 0.03, nose.y + g * g * 0.85 + g * 0.1, nose.z + 0.05 + g * 0.22, (0.022 + 0.085 * g) * Math.sin(Math.min(1, (1 - g) * 1.6) * Math.PI / 2) * (1 - 0.6 * a - 0.35 * half));
      }
      puffs.instanceMatrix.needsUpdate = true;
      zeds.visible = awake < 0.15 && !talkOn;
      if (zeds.visible) {
        for (k = 0; k < 3; k++) { g = (t * 0.17 + k / 3) % 1; E.set(0, 0, 0.25 * Math.sin(t * 1.3 + k * 2)); Q.setFromEuler(E); place(zeds, k, 1.25 + g * 0.45 + 0.07 * Math.sin(g * 9), 1.05 + g * 1.0, 0.45, (0.1 + 0.2 * g) * smooth(0, 0.12, g) * smooth(1, 0.8, g) + 0.0001); }
        zeds.instanceMatrix.needsUpdate = true;
      }
    }
    update(0, 0);
    return { group: root, update: update, setMode: function (m) { var q = MODES[m] || MODES.sleep; target = q[0]; eyeTarget = q[1]; }, talk: function (on) { talkOn = !!on; }, setHat: setHat, hat: function () { return hatName; }, parts: { body: bm, head: head, neck: neckMesh, tail: tailMesh, cap: cap, skins: [skin, headM] }, also: function (f) { also = f; } };
  }

  /* ===================================================================== ROOM */
  function build(scene, opts) {
    FINE = !(opts && opts.lowPower); // geometry goes by FINE, materials and pictures by low
    var low = !FINE || window.LOOK !== 'old'; seed = 7; // the painted looks are always drawn with the light materials (lite.js), so nothing for the full renderer is made
    var room = new THREE.Group(); room.name = 'room'; scene.add(room);
    var colliders = [];
    function solid(x, z, w, d) { colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); }
    var later = { off: [], on: [], due: false }, POT = [23.36, 15.34]; // garden: the coins are laid out around the colliders in `off`; on the first step those in `on` take their place

    /* ---- materials */
    var stoneT = tex(GO ? GO.stone() : AQ ? AQ.grain(false) : PT ? PT.brush() : grainCanvas(false), true), woodT = tex(GO ? GO.wood() : AQ ? AQ.grain(true) : PT ? PT.wood() : grainCanvas(true), true), glowT = tex(glowCanvas()); if (GO) GO.tex = stoneT;
    var WS = low ? 512 : 1024, none = HID && { color: document.createElement('canvas') }, wallC = LK ? { color: LK.wall(768) } : none || P3 ? none || veined(WS) : P2 ? masonry(WS, 8, 0.2, 0.36, 42, 24, 70, 3) : masonry(WS, 8, 0.14, 0.27, 194, 27, 35, 4), floorC = LK ? { color: LK.floor(768) } : none || P3 ? none || marble(WS) : P2 ? masonry(WS, 4, 0.24, 0.26, 38, 26, 62, 4, true) : masonry(WS, 4, 0.2, 0.36, 205, 12, 27, 4.5, true);
    var wallT = tex(wallC.color, true), floorT = tex(floorC.color, true); if (GO) { wallT.repeat.set(0.5, 1); floorT.repeat.set(0.5, 1); }
    function std(o) { return new THREE.MeshStandardMaterial(o); }
    /* Baked light: every static vertex carries the glow of nearby torches, candles and lanterns, so the hall can be
       full of warm pools without extra real-time lights. uFlick lets that glow breathe with the flames. */
    var lampC = LAMP(1.6, 1.4, 1.15), LB = [], uFlick = { value: 1 }, FLOORMAP = { value: null };
    function baked(m, isFloor) {
      m.userData.flick = uFlick; if (isFloor) m.userData.floor = FLOORMAP;
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uFlick = uFlick; if (isFloor) sh.uniforms.floorMap = FLOORMAP;
        sh.vertexShader = 'attribute vec3 bake;\nvarying vec3 vBake;\n' + (isFloor ? 'varying vec2 vFl;\n' : '') + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvBake = bake;' + (isFloor ? ' vFl = vec2(position.x / ' + (HX * 2).toFixed(1) + ' + 0.5, 0.5 - position.z / ' + (HZ * 2).toFixed(1) + ');' : ''));
        var f = 'uniform float uFlick;\nvarying vec3 vBake;\n' + (isFloor ? 'uniform sampler2D floorMap;\nvarying vec2 vFl;\n' : '') + sh.fragmentShader;
        f = f.replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#if defined( RE_IndirectDiffuse )\n irradiance += vBake * uFlick;\n#endif');
        // floorMap: r = contact shadow, g = wear (polish), b = large stains
        if (isFloor) f = f.replace('#include <map_fragment>', '#include <map_fragment>\n vec3 fl = texture2D(floorMap, vFl).rgb; diffuseColor.rgb *= fl.r * (0.62 + 0.76 * fl.b);').replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\n roughnessFactor = clamp(roughnessFactor * (1.18 - 0.95 * fl.g), 0.16, 1.0);').replace('#include <opaque_fragment>', 'outgoingLight *= 0.45 + 0.55 * fl.r;\n#include <opaque_fragment>');
        sh.fragmentShader = f;
      };
      m.customProgramCacheKey = function () { return isFloor ? 'bakedFloor' : 'baked'; }; return m;
    }
    function bake(geo) { // fills the 'bake' attribute; call once all lights are known
      var P = geo.attributes.position.array, N = geo.attributes.normal.array, B = new Float32Array(P.length), nl = LB.length;
      if (AQ) { N = N.slice(); for (var a = 0; a < N.length; a += 3) { var l = Math.hypot(N[a], N[a + 1], N[a + 2]) || 1; N[a] /= l; N[a + 1] /= l; N[a + 2] /= l; } } // see len in Batch
      var near = [], lx = 1e9, ly = 0, lz = 0;
      for (var i = 0; i < P.length; i += 3) {
        var r = 0, g = 0, b = 0;
        if (Math.abs(P[i] - lx) + Math.abs(P[i + 1] - ly) + Math.abs(P[i + 2] - lz) > 1) { // refresh the list of lights within reach
          lx = P[i]; ly = P[i + 1]; lz = P[i + 2]; near.length = 0;
          for (var j = 0; j < nl; j++) { var q0 = LB[j], e0 = Math.hypot(q0[0] - lx, q0[1] - ly, q0[2] - lz) - 1; if (e0 < 0 || e0 * e0 < q0[6]) near.push(q0); }
        }
        for (var k = 0; k < near.length; k++) {
          var L = near[k], x = L[0] - P[i], y = L[1] - P[i + 1], z = L[2] - P[i + 2], d = x * x + y * y + z * z, R = L[6]; if (d > R) continue;
          var w = (x * N[i] + y * N[i + 1] + z * N[i + 2]) / Math.sqrt(d + 1e-4); w = (w + 0.3) / 1.3; if (w <= 0) continue;
          var q = 1 - d / R; w *= q * q / (d + 0.3); r += L[3] * w; g += L[4] * w; b += L[5] * w;
        }
        // close to a flame it levels off instead of burning out, and it never lies quite evenly
        var top = Math.max(r, g, b); if (top) { var e = (1 + 0.2 * Math.sin(P[i] * 1.9 + P[i + 2] * 1.3) * Math.sin(P[i + 2] * 2.3 - P[i + 1] * 1.7 + 1)) * 6.5 * (1 - Math.exp(-top / 6.5)) / top; r *= e; g *= e; b *= e; }
        B[i] = r; B[i + 1] = g; B[i + 2] = b;
      }
      geo.setAttribute('bake', new THREE.BufferAttribute(B, 3)); return geo;
    }
    function LAMP(r, g, b) { return low && window.LOOK !== 'old' && window.LOOK !== 'c' ? new THREE.Color(1, Math.min(1, g / r * 1.28), Math.min(1, b / r * 1.75)) : new THREE.Color(r, g, b); }
    function warm(x, y, z, p, reach) { p *= 0.6; LB.push([x, y, z, p, p * 0.5, p * 0.17, reach * reach]); }
    var mStone = baked(std({ vertexColors: true, map: stoneT, roughness: 0.86 }));
    var mWood = baked(std({ vertexColors: true, map: woodT, roughness: 0.62 }));
    var mMetal = baked(std({ vertexColors: true, roughness: 0.32, metalness: 0.7 }));
    var mCloth = baked(std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    var mWall = baked(std({ vertexColors: true, map: wallT, roughness: 0.9 })), mFloor = baked(std({ map: floorT, roughness: 0.8 }), true); mFloor.userData.env = 0.75; mWall.userData.wall = true; if (AQ) mWall.color.setRGB(1.16, 1.12, 1.04);
    if (GO || PT) mCloth.map = mMetal.map = stoneT; // brushwork on cloth and metal too
    if (!low) {
      if (!HID) { var wr = relief(wallC.height, 5.5, 9), frl = relief(floorC.height, 3.6, 5, P3 ? [0.28, 0.5] : [0.5, 0.85]);
      mWall.normalMap = wr.normal; mWall.normalScale.set(0.85, 0.85); mFloor.normalMap = frl.normal; mFloor.normalScale.set(0.7, 0.7); mFloor.roughnessMap = frl.rough; mFloor.roughness = 1; }
      mStone.normalMap = relief(canvas(256, 256, function (g) { g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256); for (var k = 0; k < 520; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, rr(1, 9), rr(1, 3.5), 0.8 + rr(-0.4, 0.4), 0, TAU); g.fill(); } }), 3, 14).normal; mStone.normalScale.set(0.6, 0.6);
      mWood.normalMap = relief(woodT.image, 4, 5).normal; mWood.normalScale.set(0.5, 0.5);
    } else { mWall.bumpMap = wallT; mWall.bumpScale = 2.5; }

    var stone = new Batch('grain'), wood = new Batch('grain'), beams = new Batch('grain'), metal = new Batch('grain'), cloth = new Batch('keep'), wall = new Batch('world'), arch = new Batch('grain'); stone.iso = arch.iso = !!GO;
    var STONE = 0x5c8ea0, STONE_D = 0x406b7c, STONE_L = 0x8aacb0, OAK = 0x8f6b40, OAK_D = 0x5e4529, IRON = 0x4d4a50, GOLD = 0xffc348;
    if (P2) { STONE = 0xd9cfba; STONE_D = 0xb3a78c; STONE_L = 0xf4ecdb; IRON = 0x2f6f62; }
    if (P3) { STONE = 0xa59edb; STONE_D = 0x6f67b4; STONE_L = 0xd6d0f7; IRON = 0xa87434; }
    if (TONE.mat) { STONE = TONE.mat[0]; STONE_D = TONE.mat[1]; STONE_L = TONE.mat[2]; OAK = TONE.mat[3]; OAK_D = TONE.mat[4]; IRON = TONE.mat[5]; GOLD = TONE.mat[6]; }
    var flames = [], glows = []; // [x,y,z,size]
    function add(m, parent) { (parent || room).add(m); return m; }

    /* ---- floor, carpet */
    var fg = new THREE.PlaneGeometry(HX * 2, HZ * 2, HID ? 1 : !FINE ? HX * 2 : 64, HID ? 1 : !FINE ? HZ * 2 : 48).rotateX(-Math.PI / 2), fu = fg.attributes.uv; for (var i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * HX * 2 / 4.4, fu.getY(i) * HZ * 2 / 4.4);
    if (P3) for (i = 0; i < fu.count; i++) { var fp = fg.attributes.position, fx = fp.getX(i), fz = fp.getZ(i), over = (Math.abs(fx) + Math.abs(fz) - HX - HZ + 3.2) / 2; if (over > 0) { fx -= Math.sign(fx) * over; fz -= Math.sign(fz) * over; fp.setX(i, fx); fp.setZ(i, fz); fu.setXY(i, (fx + HX) / 4.4, (HZ - fz) / 4.4); } } // the corners of the tower are cut off
    var floor = add(new THREE.Mesh(fg, mFloor)); floor.receiveShadow = true;
    // carpet and banner colours can be changed from the shop
    var RUGS = [TONE.rug, ['#14555c', '#0c353f', '#1a6a70', '#e0b050', '#f0cf80'], ['#4a2a6e', '#2c1848', '#5c3688', '#d9a4d8', '#f0c8e6'], ['#a86f1c', '#5e3510', '#c48a2a', '#7a1f28', '#8e2430']];
    function drawRug(g, w, h, pal) {
      var k; if (LK) return LK.rug(g, w, h, pal);
      g.fillStyle = pal[0]; g.fillRect(0, 0, w, h); g.fillStyle = pal[3]; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = pal[1]; g.fillRect(22, 22, w - 44, h - 44); g.fillStyle = pal[2]; g.fillRect(46, 46, w - 92, h - 92);
      g.fillStyle = pal[3]; for (var y = 34; y < h - 20; y += 24) [34, w - 34].forEach(function (x) { g.beginPath(); g.moveTo(x, y - 8); g.lineTo(x + 7, y); g.lineTo(x, y + 8); g.lineTo(x - 7, y); g.fill(); });
      for (y = 110; y < h - 60; y += 134) {
        g.save(); g.translate(w / 2, y); g.strokeStyle = pal[3]; g.lineWidth = 4; g.beginPath(); g.moveTo(0, -56); g.lineTo(58, 0); g.lineTo(0, 56); g.lineTo(-58, 0); g.closePath(); g.stroke();
        g.fillStyle = pal[1]; g.beginPath(); g.moveTo(0, -42); g.lineTo(44, 0); g.lineTo(0, 42); g.lineTo(-44, 0); g.fill();
        g.fillStyle = pal[4]; for (var a = 0; a < 8; a++) { g.rotate(TAU / 8); g.beginPath(); g.ellipse(0, -14, 4, 11, 0, 0, TAU); g.fill(); } g.restore();
      }
      for (y = 0; y < h; y += 3) { g.fillStyle = y % 2 ? 'rgba(0,0,0,.09)' : 'rgba(255,225,180,.05)'; g.fillRect(0, y, w, 1.5); } for (y = 0; y < w; y += 3) { g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(y, 0, 1, h); }
      for (k = 0; k < 420; k++) { g.fillStyle = k % 2 ? 'rgba(0,0,0,.07)' : 'rgba(255,215,160,.07)'; g.fillRect(rnd() * w, rnd() * h, rr(5, 40), 1.5); } // uneven dye
      for (k = 0; k < 60; k++) { g.fillStyle = 'rgba(230,200,150,.05)'; g.beginPath(); g.arc(rnd() * w, rnd() * h, rr(5, 30), 0, TAU); g.fill(); }
    }
    var rugC = none ? none.color : canvas(GO ? 512 : 256, GO ? 768 : 1536, function (g, w, h) { drawRug(g, w, h, RUGS[0]); }), carpetT = tex(rugC), rug = 0; if (GO) { carpetT.wrapT = THREE.MirroredRepeatWrapping; carpetT.repeat.y = 2; carpetT.offset.y = 1; }
    function setCarpet(i) { i = clamp(i | 0, 0, 3); if (P2) { i = i || 1; if (i !== rug && mosaicT) { rug = i; (P3 ? starMap : mosaic)(rugC2.getContext('2d'), RUGS[i], i); mosaicT.needsUpdate = true; } return; } if (i === rug) return; rug = i; drawRug(rugC.getContext('2d'), rugC.width, rugC.height, RUGS[i]); carpetT.needsUpdate = true; }
    var mRug = baked(std({ map: carpetT, color: TONE.rugTint, roughness: 0.98, polygonOffset: !AQ && !PT, polygonOffsetFactor: GO ? 0 : -2, polygonOffsetUnits: -2 }), !!LK); // painted: the shadows of the floor lie on the carpet too, and no offset lifts them over far coins
    if (!low) { // basket weave
      mRug.normalMap = relief(canvas(64, 64, function (g) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var o = (x + y) & 1, a = o ? g.createLinearGradient(x * 16, 0, x * 16 + 16, 0) : g.createLinearGradient(0, y * 16, 0, y * 16 + 16); a.addColorStop(0, '#333'); a.addColorStop(0.5, '#eee'); a.addColorStop(1, '#333'); g.fillStyle = a; g.fillRect(x * 16, y * 16, 16, 16); } }), 1.6, 18).normal;
      mRug.normalMap.repeat.set(22, 124); mRug.normalScale.set(0.8, 0.8);
    }
    var rugG = null, carpet;
    if (!P2) {
    rugG = new THREE.PlaneGeometry(3.1, 17.4, 4, 24).rotateX(-Math.PI / 2).translate(0, TONE.rugY, 0.4); carpet = add(new THREE.Mesh(rugG, mRug)); carpet.receiveShadow = true;
    (function () { // knotted fringe at both ends
      var g = new THREE.BufferGeometry(), p = [], n = [], u = [], ix = [], N = !FINE ? 40 : 74;
      [-1, 1].forEach(function (s) { for (var k = 0; k < N; k++) { var x = -1.53 + (k + 0.5) * 3.06 / N, z = 0.4 + s * 8.69, w = 0.0125, l = rr(0.15, 0.22), d = rr(-0.035, 0.035), b = p.length / 3; p.push(x - w, 0.009, z, x + w, 0.009, z, x + d + w * 1.5, 0.007, z + s * l, x + d - w * 1.5, 0.007, z + s * l); for (var q = 0; q < 4; q++) { n.push(0, 1, 0); u.push(0, 0); } ix.push(b, b + 1, b + 2, b, b + 2, b + 3); } });
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); cloth.add(g, 0xe8c888);
    })();
    }
    var DOOR = { w: 2.6, top: 3.95, y: 0.57 }; // the door between the two halls
    /* ---- walls, ceiling */
    if (!P2) {
    [[0, -HZ, 0, HX * 2], [0, HZ, Math.PI, HX * 2], [-HX, 0, Math.PI / 2, HZ * 2], [HX, 0, -Math.PI / 2, HZ * 2]].forEach(function (w) {
      var top = HY / 2 + 0.05, D0 = DOOR.w / 2, k; // the wall behind the dais leaves room for the hidden door
      (w[1] === -HZ ? [[-HX, -D0, -top, top], [D0, HX, -top, top], [-D0, D0, DOOR.top - HY / 2, top]] : [[-w[3] / 2, w[3] / 2, -top, top]]).forEach(function (q) {
      var ww = q[1] - q[0], g = new THREE.PlaneGeometry(ww, q[3] - q[2], Math.max(1, Math.round(!FINE ? ww / (GO ? 1 : 2) : ww * 2)), !FINE ? GO ? 12 : 6 : 18).translate((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, 0), p = g.attributes.position, c = [];
      for (var k = 0; k < p.count; k++) {
        var X = p.getX(k), y = (p.getY(k) + HY / 2) / HY, s = 0.6 + 0.4 * smooth(0, 0.22, y) - 0.32 * smooth(0.6, 1, y); s *= 0.72 + 0.28 * smooth(0, 1.6, w[3] / 2 - Math.abs(X));
        var ms = smooth(0.35, 0.95, 0.5 + 0.5 * Math.sin(X * 1.7 + w[2] * 3) * Math.sin(X * 0.61 + 2)) * smooth(0.3, 0.02, y) + 0.5 * smooth(0.62, 0.95, Math.sin(X * 1.13 + 1)) * smooth(0.62, 0.52, y) * smooth(0.3, 0.5, y); // damp and moss
        if (GO) { // shade leans to green, light spills round the windows
          var e1 = (0.45 + 0.55 * smooth(0, 0.34, y)) * (1 - 0.42 * smooth(0.74, 1, y)) * (0.62 + 0.38 * smooth(0, 2.6, w[3] / 2 - Math.abs(X))), wd = w[1] === HZ ? 9 : w[1] === -HZ ? Math.min(Math.abs(Math.abs(X) - 3.7), Math.abs(Math.abs(X) - 13.7), Math.abs(X)) : Math.abs(X - 4.5 * Math.round(X / 4.5)), wg = 0.5 * Math.exp(-(wd * wd + Math.pow(y * HY - 5.9, 2) * 0.35) / 1.5);
          c.push(0.12 + 0.76 * e1 + wg, 0.17 + 0.67 * e1 + wg * 0.84, 0.12 + 0.68 * e1 + wg * 0.48); continue;
        }
        if (LK) { // shade gathers under the ceiling, at the foot and in the corners: a wash in watercolour, indigo with a warm breath in between at sunset
          var up = smooth(0.62, 1, y), dn = 1 - smooth(0, AQ ? 0.3 : 0.26, y), cn = 1 - smooth(0, 2.2, w[3] / 2 - Math.abs(X)), sh = Math.min(1, AQ ? up * 0.6 + dn * 0.45 + cn * 0.5 : 0.55 * dn + 0.45 * up + 0.5 * cn), wa = 0.5 + 0.5 * Math.sin(X * 0.9 + w[2]) * Math.sin(y * 7 + X * 0.4);
          if (AQ) c.push((1 - 0.30 * sh) * (1 - 0.26 * ms), (1 - 0.41 * sh) * (1 - 0.08 * ms), (1 - 0.44 * sh) * (1 - 0.36 * ms)); else c.push((1 - 0.46 * sh) * (1 + 0.1 * wa), (1 - 0.52 * sh) * (1 + 0.01 * wa), (1 - 0.2 * sh) * (1 - 0.05 * wa)); continue;
        }
        c.push(s * (1 - 0.42 * ms), s * (1 + 0.02 * ms), s * (1 - 0.62 * ms));
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); wall.add(g, 0xffffff, mat4(w[0], HY / 2, w[1], 0, w[2], 0)); });
      var len = w[3], F = mat4(w[0], 0, w[1], 0, w[2], 0);
      function on(geo, col, x, y, z, j) { stone.add(geo, col, F.clone().multiply(mat4(x, y, z)), j); }
      var n = Math.round(len / 1.5), CORN = w[1] === HZ ? 3.72 : 4.3, b = slab(len / n - 0.03, 0.42, 0.2, 0.05), b2 = slab(len / n - 0.02, 0.2, 0.26, 0.05);
      for (k = 0; k < n; k++) { on(b, STONE_D, -len / 2 + (k + 0.5) * len / n, 0.21, 0.06, 0.12); if (w[1] !== HZ || Math.abs(-len / 2 + (k + 0.5) * len / n) > 6.4) on(b2, STONE, -len / 2 + (k + 0.5) * len / n, CORN, 0.06, 0.1); }
      for (k = 0; k < 24; k++) { // proud stones, kept clear of windows, shelves and niches
        var px = rr(-len / 2 + 0.6, len / 2 - 0.6), py = rr(0.7, 7.3), ap = Math.abs(px), busy = w[1] === HZ ? ap < 6.8 || (ap < 12.6 && py < 4) : w[1] === -HZ ? py > 3.9 || ap < 4.6 : py < 4.6 || Math.abs((ap + 2.25) % 4.5 - 2.25) < 1.2;
        if (!busy && !LK) on(slab(rr(0.4, 0.75), rr(0.3, 0.44), 0.12, 0.04), TONE.slab, px, py, 0.015, 0.16);
      }
      // moulded top course; under the cornice a row of small carved teeth
      n = Math.round(len / (!FINE ? 4 : 2)); b = slab(len / n - 0.015, 0.3, 0.34, 0.08); for (k = 0; k < n; k++) on(b, STONE, -len / 2 + (k + 0.5) * len / n, 7.62, 0.06, 0.1);
      if (FINE) { n = Math.round(len / 0.62); b = slab(0.24, 0.17, 0.2, 0.05); for (k = 0; k < n; k++) { px = -len / 2 + (k + 0.5) * len / n; if (w[1] !== HZ || Math.abs(px) > 6.6) on(b, STONE_D, px, CORN - 0.18, 0.05, 0.12); } }
      // pilasters behind the torches
      (w[1] === -HZ ? [-5.3, 5.3, -12.6, 12.6] : w[1] === HZ ? [-12.55, 12.55] : [-6.75, -2.25, 2.25, 6.75]).forEach(function (x) {
        on(slab(0.62, 0.5, 0.26, 0.05), STONE_D, x, 0.25, 0.1); on(slab(0.46, CORN - 0.95, 0.14, 0.05), STONE, x, 0.5 + (CORN - 0.95) / 2, 0.05, 0.05); on(slab(0.58, 0.14, 0.24, 0.04), STONE_L, x, CORN - 0.42, 0.08); on(slab(0.68, 0.16, 0.32, 0.05), STONE_L, x, CORN - 0.28, 0.1);
        if (!FINE) return;
        stone.add(new THREE.OctahedronGeometry(0.15, 0), STONE_L, F.clone().multiply(mat4(x, CORN - 1.0, 0.12, 0, 0, 0, 0.8, 1.3, 0.35)));
        on(slab(0.05, 1.0, 0.05, 0.02), STONE_D, x - 0.13, 1.35, 0.115); on(slab(0.05, 1.0, 0.05, 0.02), STONE_D, x + 0.13, 1.35, 0.115);
      });
    });
    }
    // arch made of wedge stones, on plane F
    function voussoirs(F, cx, cy, r, n, w, d, col, squash) {
      var q = squash || 1; // a flattened arch: every wedge follows the curve and is cut to its own length
      for (var k = 0; k < n; k++) { var a = Math.PI * (k + 0.5) / n, key = n % 2 && k === (n - 1) / 2; stone.add(slab(Math.PI * r / n * 0.97 * Math.hypot(Math.sin(a), Math.cos(a) * q), w * (key ? 1.35 : 1), d * (key ? 1.35 : 1), 0.03), key ? STONE_L : col, F.clone().multiply(mat4(cx + Math.cos(a) * r, cy + Math.sin(a) * r * q, 0, 0, 0, Math.atan2(Math.sin(a), Math.cos(a) * q) - Math.PI / 2)), 0.1); }
    }
    var PX = [-8.5, 8.5], PZ = [-6, 0, 6];
    if (!P2) {
    beams.add(new THREE.PlaneGeometry(HX * 2, HZ * 2), TONE.ceil, mat4(0, HY, 0, Math.PI / 2));
    for (i = 0; i < 13; i++) beams.add(cbox(0.26, 0.28, HZ * 2, 0.04), OAK_D, mat4(-14.4 + i * 2.4, HY - 0.13, 0), 0.12);
    [-9, -3, 3, 9].forEach(function (z) { beams.add(cbox(HX * 2, 0.36, 0.38, 0.05), TONE.beam, mat4(0, HY - 0.36, z), 0.08); });

    /* ---- pillars and arcades */
    function pillarGO(x, z) { // one swelling shaft with two dark joints, green in the shade of its foot; a round capital
      var g = lathe([[0.47, 0.46], [0.53, 0.52], [0.54, 0.6], [0.5, 0.68], [0.45, 0.74], [0.455, 1.1], [0.455, 1.6], [0.45, 2.08], [0.433, 2.1], [0.45, 2.12], [0.43, 3.08], [0.415, 3.1], [0.43, 3.12], [0.41, 4], [0.395, 4.5], [0.4, 4.62], [0.45, 4.68], [0.45, 4.78], [0.4, 4.84]], 16), c = [], p = g.attributes.position;
      for (var k = 0; k < p.count; k++) { var y = p.getY(k), e = (0.5 + 0.5 * smooth(0.5, 2.2, y)) * (1 - 0.35 * smooth(3.4, 4.7, y)) * (Math.abs(y - 2.1) < 0.01 || Math.abs(y - 3.1) < 0.01 ? 0.45 : y < 2.13 && y > 2.11 || y < 3.13 && y > 3.11 ? 1.3 : 1); c.push(e, e, e); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.userData.wrap = [3, 0.45]; stone.add(g, 0x4b7d4c, mat4(x, 0, z));
      stone.add(lathe([[0.41, 4.82], [0.44, 4.88], [0.52, 4.96], [0.64, 5.06], [0.7, 5.17], [0.68, 5.26], [0.5, 5.28]], 16), STONE_L, mat4(x, 0, z));
    }
    function pillarAQ(x, z) { // stacked drums: pen lines at the joints, a wash that pools at the foot of each, the grain wrapped around
      var J = [0.72, 1.62, 2.55, 3.45, 4.58], pts = [[0.48, 0.46, 1], [0.51, 0.55, 1], [0.48, 0.64, 0.9], [0.415, 0.70, 0]], k;
      for (k = 0; k < 4; k++) pts.push([0.408 - k * 0.008, J[k] + 0.014, 0], [0.412 - k * 0.008, J[k] + 0.03, 0.78], [0.41 - k * 0.008, J[k] + 0.3, 0.98], [0.402 - k * 0.008, J[k + 1] - 0.03, 1.06], [0.398 - k * 0.008, J[k + 1] - 0.012, 0]);
      pts.push([0.42, 4.67, 1], [0.42, 4.78, 1], [0.38, 4.83, 0.5]);
      var g = lathe(pts, 12), p = g.attributes.position, c = [], q = AQ.INKED; for (k = 0; k < p.count; k++) { var v = pts[k % pts.length][2]; v ? c.push(v, v, v * 0.98) : c.push(q[0], q[1], q[2]); }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.userData.wrap = [2, 0.8]; stone.add(g, STONE, mat4(x, 0, z, 0, x + z));
    }
    function pillarPT(x, z) { // five drums in two lavenders, the middle one and the collar turquoise
      stone.add(lathe([[0.52, 0.46], [0.57, 0.52], [0.575, 0.6], [0.52, 0.7], [0.47, 0.73]], 14), STONE_L, mat4(x, 0, z));
      [[0.73, 1.5, 0], [1.5, 2.3, 0], [2.3, 3.02, 1], [3.02, 3.85, 0], [3.85, 4.7, 0]].forEach(function (q, k) { var a = q[0], b = q[1], r = 0.485 - 0.007 * k + (q[2] ? 0.02 : 0); stone.add(lathe([[0.44, a], [r, a + 0.05], [r + 0.012, (a + b) / 2], [r, b - 0.05], [0.44, b]], 14), q[2] ? 0x24a5a2 : k % 2 ? 0x968ad4 : 0xaca0e2, mat4(x, 0, z)); });
      stone.add(lathe([[0.42, 4.68], [0.5, 4.72], [0.5, 4.8], [0.42, 4.86]], 14), 0x24a5a2, mat4(x, 0, z));
    }
    PX.forEach(function (x) { PZ.forEach(function (z) {
      solid(x, z, 1.1, 1.1);
      stone.add(cbox(1.12, 0.28, 1.12, 0.05), STONE_D, mat4(x, 0.14, z)); stone.add(cbox(0.98, 0.18, 0.98, 0.05), STONE, mat4(x, 0.37, z));
      if (GO) pillarGO(x, z); else if (AQ) pillarAQ(x, z); else if (PT) pillarPT(x, z); else stone.add(lathe([[0.48, 0.46], [0.51, 0.55], [0.48, 0.64], [0.41, 0.71], [0.39, 2.6], [0.375, 4.6], [0.42, 4.67], [0.42, 4.78], [0.38, 4.83]], 12), STONE, mat4(x, 0, z));
      if (!GO) stone.add(cyl(0.7, 0.41, 0.44, 8), STONE_L, mat4(x, 5.05, z, 0, Math.PI / 8)); stone.add(cbox(1.16, 0.22, 1.16, 0.05), STONE, mat4(x, 5.36, z));
      TONE.rings.forEach(function (r) { metal.add(torus(r[1], TONE.ringW, FINE ? 6 : TONE.ringSeg[0], FINE ? 28 : Math.max(12, TONE.ringSeg[1])), GOLD, mat4(x, r[0], z, Math.PI / 2)); });
    }); });
    function arcade(len, spans, m) {
      var sh = new THREE.Shape(); sh.moveTo(-len / 2, HY); sh.lineTo(-len / 2, 5.47);
      spans.forEach(function (s) { sh.lineTo(s[0], 5.47); sh.absellipse((s[0] + s[1]) / 2, 5.47, (s[1] - s[0]) / 2, s[2], Math.PI, 0, true); });
      sh.lineTo(len / 2, 5.47); sh.lineTo(len / 2, HY);
      arch.add(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelSize: TONE.archBevel, bevelThickness: TONE.archBevel, bevelSegments: 1, curveSegments: TONE.archSeg }), TONE.arch, m.clone().multiply(mat4(0, 0, -0.3)));
    }
    PZ.forEach(function (z) { z ? arcade(HX * 2, [[-15.6, -8.98, 1.7], [-8.02, 8.02, 2.15], [8.98, 15.6, 1.7]], mat4(0, 0, z)) : arcade(17.6, [[-8.02, 8.02, 2.15]], mat4(0, 0, 0)); }); // the middle one ends at the pillars: a window looks into the aisle there
    PX.forEach(function (x) { arcade(HZ * 2, [[-11.6, -6.48, 1.6], [-5.52, -0.48, 1.6], [0.48, 5.52, 1.6], [6.48, 11.6, 1.6]], mat4(x, 0, 0, 0, Math.PI / 2)); });
    }
    /* ================================================================= THE GLASS GARDEN
       Marble, copper gone green, palms, water and afternoon sun: everything the first hall is not. */
    var lampB = new Batch('keep'), alive = null, rugC2 = null, leafy = new Batch('keep'), mLeaf = null;
    function garden() {
      var k, a, i, VY = 4.2, VH = 6.4, COP = 0x4a9c86, COP_D = 0x2f7564, LEAF = [0x4f9a4a, 0x6fb455, 0x3f8048, 0x8cc763], BLOOM = [0xff7fae, 0xffd257, 0xffffff, 0xb58cff, 0xff8a5a, 0x7ac4ff];
      // ---- the country outside: one picture, looked up by the direction of view, so that all panes show the same distant hills.
      // The horizon is at eye level (v = .34); above and below it the elevation is spread so that most of the picture is near the horizon.
      var sky = tex(canvas(2048, 512, function (g, W, H) {
        function Y(deg) { var t = deg / 90; return H * (1 - (0.34 + 0.66 * 3 * t / (t > 0 ? 1 + 2 * t : 1))); }
        function wave(x, f, p) { return Math.sin(x / W * TAU * f + p); }
        function ridge(col, f) { g.fillStyle = col; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W; x += 4) g.lineTo(x, Y(f(x))); g.lineTo(W, H); g.fill(); }
        function round(x, f) { for (var o = -W; o <= W; o += W) { g.save(); g.translate(x + o, 0); f(); g.restore(); } } // things on the seam are drawn on both sides
        var q = g.createLinearGradient(0, 0, 0, Y(0)); q.addColorStop(0, '#3f97d8'); q.addColorStop(0.45, '#66b6e6'); q.addColorStop(0.75, '#a8dbf0'); q.addColorStop(0.93, '#fbeccb'); q.addColorStop(1, '#ffe6b8'); g.fillStyle = q; g.fillRect(0, 0, W, H);
        for (k = 0; k < 15; k++) { // heaps of fair-weather cloud, flat below; drawn in degrees, because the picture is squeezed higher up
          var e = 14 + 34 * Math.pow(rnd(), 1.4), s = rr(2.6, 6.4) * (0.8 + e / 60), cx = rnd() * W, puffs = [], KX = W / 180 / Math.cos(e * Math.PI / 180), KY = Y(e) - Y(e + 1);
          for (i = 0; i < 11; i++) { var u = i < 7 ? (i - 3) / 3 : (i - 8.5) / 3.4; puffs.push([u * s * 1.6 + rr(-0.3, 0.3), i < 7 ? 0.1 * s : s * rr(0.3, 0.5) * (1 - u * u), s * (0.26 + 0.24 * (1 - u * u))]); }
          round(cx, function () { g.save(); g.translate(0, Y(e)); g.scale(KX, KY); [['rgba(206,226,238,.9)', 0, 1], ['#f4f9fb', 0.13, 0.93], ['#fffdf4', 0.3, 0.68]].forEach(function (c) { puffs.forEach(function (p) { g.fillStyle = c[0]; g.beginPath(); g.ellipse(p[0] - s * c[1] * 0.3, -p[1] - s * c[1] * 0.3, p[2] * 1.25 * c[2], p[2] * 0.8 * c[2], 0, 0, TAU); g.fill(); }); }); g.restore(); });
        }
        ridge('#a9cfdf', function (x) { return 9.5 + 3.2 * wave(x, 3, 0.4) + 1.8 * wave(x, 7, 2) + 0.7 * wave(x, 17, 1); });
        ridge('#8fc0c4', function (x) { return 6.4 + 2.4 * wave(x, 4, 2.6) + 1.3 * wave(x, 9, 0.5) + 0.4 * wave(x, 23, 1); });
        ridge('#84b98f', function (x) { return 3.8 + 1.8 * wave(x, 3, 4.1) + 1.0 * wave(x, 8, 1.7); });
        ridge('#6fab72', function (x) { return 1.5 + 1.4 * wave(x, 5, 0.9) + 0.6 * wave(x, 11, 3); });
        // the lake: from the far shore down to the near one, with light lying on it
        q = g.createLinearGradient(0, Y(-0.2), 0, Y(-7)); q.addColorStop(0, '#d9f0f2'); q.addColorStop(0.35, '#8fcfe2'); q.addColorStop(1, '#4e9dc4');
        g.fillStyle = q; g.beginPath(); g.moveTo(0, H); for (var x = 0; x <= W; x += 4) g.lineTo(x, Y(-0.35 - 2.6 * smooth(0.1, 0.9, -wave(x, 2, 0.6)))); g.lineTo(W, H); g.fill();
        for (k = 0; k < 150; k++) { g.fillStyle = k % 3 ? 'rgba(255,255,255,.28)' : 'rgba(60,130,120,.16)'; var ly = -0.8 - 6 * Math.pow(rnd(), 1.5); g.fillRect(rnd() * W, Y(ly), rr(12, 60), 1 + -ly * 0.4); }
        // trees along the shores, near ones larger; then the meadow under the windows
        function trees(n, deg, size, cols) { for (var t = 0; t < n; t++) { var tx = rnd() * W, ty = Y(deg(tx)) + size * 0.3, r = size * rr(0.6, 1.2), c = cols[t % cols.length], tall = rnd() < 0.3; round(tx, function () { g.fillStyle = c; g.beginPath(); if (tall) g.ellipse(0, ty - r * 1.2, r * 0.42, r * 1.6, 0, 0, TAU); else { g.arc(0, ty - r * 0.7, r, 0, TAU); g.arc(-r * 0.9, ty - r * 0.3, r * 0.65, 0, TAU); g.arc(r * 0.9, ty - r * 0.35, r * 0.7, 0, TAU); } g.fill(); if (!tall) { g.fillStyle = 'rgba(255,250,190,.16)'; g.beginPath(); g.arc(-r * 0.25, ty - r * 0.95, r * 0.55, 0, TAU); g.fill(); } }); } }
        trees(110, function (x) { return -0.2 - 2.6 * smooth(0.1, 0.9, -wave(x, 2, 0.6)); }, 5, ['#4f9160', '#5b9d66', '#438457']);
        var near = function (x) { return -5.2 + 1.5 * wave(x, 3, 1.2) + 0.7 * wave(x, 7, 0.3); };
        trees(34, function (x) { return near(x) - 0.2; }, 17, ['#4c8f4a', '#3f8048', '#5fa550']); ridge('#7dbb5c', near); ridge('#6bab50', function (x) { return -8.5 + 1.1 * wave(x, 4, 3) + 0.5 * wave(x, 9, 1); }); ridge('#5d9c48', function (x) { return -12 + 0.8 * wave(x, 5, 0.7); });
        for (k = 0; k < 420; k++) { var md = -6.5 - 8.5 * rnd(), r1 = 0.8 - md * 0.13; g.fillStyle = ['#ffffff', '#ffe27a', '#ffb0cc', '#8cc763', '#4f8f42', '#8cc763'][k % 6]; g.beginPath(); g.ellipse(rnd() * W, Y(md), r1 * 1.4, r1, 0, 0, TAU); g.fill(); }
      })); sky.wrapS = THREE.RepeatWrapping; sky.wrapT = THREE.ClampToEdgeWrapping; sky.generateMipmaps = false; sky.minFilter = THREE.LinearFilter;
      var outside = new THREE.MeshBasicMaterial({ map: sky, color: new THREE.Color(1.12, 1.12, 1.1), fog: false, side: THREE.DoubleSide });
      outside.onBeforeCompile = function (sh) {
        sh.vertexShader = 'varying vec3 vOut;\n' + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\nvOut = (modelMatrix * vec4(transformed, 1.0)).xyz - cameraPosition;');
        sh.fragmentShader = 'varying vec3 vOut;\n' + sh.fragmentShader.replace('#include <map_fragment>', 'vec3 dir = normalize(vOut); float el = asin(clamp(dir.y, -1.0, 1.0)) / 1.5707963;\n' +
          'diffuseColor *= texture2D(map, vec2(atan(dir.x, -dir.z) / 3.14159265, clamp(0.34 + 1.98 * el / (1.0 + 2.0 * max(el, 0.0)), 0.003, 0.997)));\n' +
          'float sn = max(dot(dir, vec3(-0.281, 0.812, 0.512)), 0.0); diffuseColor.rgb += vec3(1.0, 0.80, 0.42) * (0.10 * pow(sn, 8.0) + 0.30 * pow(sn, 50.0) + 0.7 * smoothstep(0.9950, 0.9992, sn));'); // the sun stands where the light comes from
      };
      outside.customProgramCacheKey = function () { return 'outside'; };
      var glassB = new Batch('keep');
      (function () { // the vault, seen from inside
        var nz = 8, na = 20, p = [], n = [], u = [], ix = []; for (var b = 0; b <= na; b++) for (var c = 0; c <= nz; c++) { var t = b / na * Math.PI, z = -HZ + c / nz * HZ * 2; p.push(Math.cos(t) * HX, VY + Math.sin(t) * VH, z); n.push(-Math.cos(t), -Math.sin(t), 0); u.push((b * 2 < na ? c / nz : 1.5 - c / nz) * 1.3, Math.sin(t)); }
        for (b = 0; b < na; b++) for (c = 0; c < nz; c++) { var o = b * (nz + 1) + c; ix.push(o, o + 1, o + nz + 1, o + 1, o + nz + 2, o + nz + 1); }
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); glassB.add(g, 0xffffff);
        [-1, 1].forEach(function (s) { var h = new THREE.Shape(); h.moveTo(-HX, 0); h.lineTo(HX, 0); h.absellipse(0, 0, HX, VH, 0, Math.PI); var q = new THREE.ShapeGeometry(h, 24), P = q.attributes.position, U = q.attributes.uv; for (k = 0; k < P.count; k++) U.setXY(k, P.getX(k) / HX * 0.9 + s, P.getY(k) / VH); glassB.add(q, 0xffffff, mat4(0, VY, s * HZ, 0, s > 0 ? Math.PI : 0, 0)); });
        // tall windows in the north wall, either side of Morgó
        [-20, -15.6, -11.2, -6.8, 6.8, 11.2, 15.6, 20].forEach(function (x) { var h = new THREE.Shape(); h.moveTo(-1.3, 0); h.lineTo(1.3, 0); h.lineTo(1.3, 1.5); h.absellipse(0, 1.5, 1.3, 1.1, 0, Math.PI); var q = new THREE.ShapeGeometry(h, 12), P = q.attributes.position, U = q.attributes.uv; for (k = 0; k < P.count; k++) U.setXY(k, (x + P.getX(k)) / HX * 0.9, P.getY(k) / 2.6 * 0.42); glassB.add(q, 0xffffff, mat4(x, 1.25, -HZ + 0.03)); var F = mat4(x, 1.25, -HZ); voussoirs(F, 0, 1.5, 1.42, 9, 0.24, 0.26, STONE_L, 0.86); [-1, 1].forEach(function (s) { for (var b = 0; b < 4; b++) stone.add(slab(0.24, 0.4, 0.24, 0.04), b % 2 ? STONE : STONE_L, F.clone().multiply(mat4(s * 1.42, 0.2 + b * 0.41, 0)), 0.08); }); stone.add(cbox(3.2, 0.16, 0.42, 0.04), STONE_L, F.clone().multiply(mat4(0, -0.06, 0.1))); metal.add(cbox(0.07, 2.55, 0.07, 0.01), COP, F.clone().multiply(mat4(0, 1.3, 0.05))); metal.add(cbox(2.6, 0.07, 0.07, 0.01), COP, F.clone().multiply(mat4(0, 1.45, 0.05))); });
        var gm = add(new THREE.Mesh(glassB.geo(), outside)); gm.renderOrder = 4; gm.frustumCulled = false;
      })();
      // ---- ribs and bars
      function rib(z, r) { var p = []; for (k = 0; k <= 12; k++) { a = k / 12 * Math.PI; p.push([Math.cos(a) * (HX - 0.1), VY + Math.sin(a) * (VH - 0.1), z]); } metal.add(tube(p, r, !FINE ? 22 : 40, !FINE ? 4 : 6), COP); }
      for (i = 0; i <= 8; i++) rib(-HZ + 0.1 + i * (HZ * 2 - 0.2) / 8, i % 2 ? 0.07 : 0.13);
      for (i = 1; i < 10; i++) { a = i / 10 * Math.PI; metal.add(cbox(0.1, 0.1, HZ * 2, 0.02), i === 5 ? COP : COP_D, mat4(Math.cos(a) * (HX - 0.1), VY + Math.sin(a) * (VH - 0.1), 0, 0, 0, a)); }
      [-1, 1].forEach(function (s) { for (i = 1; i < 12; i++) { a = i / 12 * Math.PI; var l = Math.hypot(Math.cos(a) * HX, Math.sin(a) * VH), t = Math.atan2(Math.sin(a) * VH, Math.cos(a) * HX); metal.add(cbox(l - 2, 0.08, 0.08, 0.01), COP_D, mat4(Math.cos(t) * (l / 2 + 1), VY + Math.sin(t) * (l / 2 + 1), s * (HZ - 0.08), 0, 0, t)); } var p = []; for (k = 0; k <= 10; k++) { a = k / 10 * Math.PI; p.push([Math.cos(a) * 2, VY + Math.sin(a) * 2, s * (HZ - 0.08)]); } metal.add(tube(p, 0.08, 16, 5), GOLD); });
      // ---- low marble walls with panels and a moulded top
      [[0, -HZ, 0, HX * 2], [0, HZ, Math.PI, HX * 2], [-HX, 0, Math.PI / 2, HZ * 2], [HX, 0, -Math.PI / 2, HZ * 2]].forEach(function (w) {
        var F = mat4(w[0], 0, w[1], 0, w[2], 0), L = w[3], D0 = DOOR.w / 2; function on(g, c, x, y, z, j) { stone.add(g, c, F.clone().multiply(mat4(x, y, z)), j); }
        (w[1] === HZ ? [[-L / 2, -D0, 0, VY], [D0, L / 2, 0, VY], [-D0, D0, DOOR.top, VY]] : [[-L / 2, L / 2, 0, VY]]).forEach(function (q) { var W = q[1] - q[0], g = new THREE.PlaneGeometry(W, q[3] - q[2], Math.max(1, Math.round(W / (!FINE ? 2 : 1))), 4).translate((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, 0), P = g.attributes.position, c = []; for (k = 0; k < P.count; k++) { var y = P.getY(k) / VY, s = 0.74 + 0.26 * smooth(0, 0.3, y); c.push(s, s, s * 0.98); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); wall.add(g, 0xffffff, F); });
        var n = Math.round(L / 2); for (k = 0; k < n; k++) { var x = -L / 2 + (k + 0.5) * L / n; if (w[1] !== HZ || Math.abs(x) > 2) on(slab(L / n - 0.02, 0.36, 0.2, 0.05), STONE_D, x, 0.18, 0.05, 0.06); on(slab(L / n - 0.015, 0.2, 0.34, 0.06), STONE_L, x, VY, 0.08, 0.05); on(slab(L / n - 0.015, 0.12, 0.24, 0.04), STONE, x, VY - 0.18, 0.06, 0.05); }
      });
      // ---- plants. One picture holds sprigs, ivy, grass, flowers and a butterfly's wing; everything leafy is cut out of it as flat cards
      var AW = 1024, AH2 = 512, TINT = [0xffffff, 0xe2f2c8, 0xcfe8cf, 0xf6ffd8], CELL = [[0, 0, 256, 256], [256, 0, 256, 256], [512, 0, 256, 256], [768, 0, 256, 256], [768, 256, 256, 256], [512, 256, 256, 256]]; for (k = 0; k < 8; k++) CELL.push([(k % 4) * 128, 256 + (k >> 2) * 128, 128, 128]);
      var atlas = (function () {
        var c = canvas(AW, AH2, function (g) {
          function at(n, f) { var q = CELL[n]; g.save(); g.beginPath(); g.rect(q[0] + 2, q[1] + 2, q[2] - 4, q[3] - 4); g.clip(); g.translate(q[0], q[1]); f(q[2]); g.restore(); }
          function leaf(x, y, l, w, a, c1, c2) { g.save(); g.translate(x, y); g.rotate(a); var q = g.createLinearGradient(0, 0, 0, -l); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * 0.25, w * 0.8, -l * 0.7, 0, -l); g.bezierCurveTo(-w * 0.8, -l * 0.7, -w, -l * 0.25, 0, 0); g.fill(); g.fillStyle = 'rgba(0,30,10,.13)'; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(w, -l * 0.25, w * 0.8, -l * 0.7, 0, -l); g.fill(); g.strokeStyle = 'rgba(235,255,190,.5)'; g.lineWidth = Math.max(1.5, w * 0.1); g.beginPath(); g.moveTo(0, -l * 0.05); g.lineTo(0, -l * 0.85); g.stroke(); g.restore(); }
          function ivy(x, y, s, a, c1, c2) { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); var q = g.createLinearGradient(0, 0, 0, -1); q.addColorStop(0, c1); q.addColorStop(1, c2); g.fillStyle = q; g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(0.3, 0.12, 0.52, -0.08); g.quadraticCurveTo(0.42, -0.3, 0.36, -0.36); g.quadraticCurveTo(0.44, -0.5, 0.5, -0.6); g.quadraticCurveTo(0.26, -0.62, 0.2, -0.64); g.quadraticCurveTo(0.12, -0.86, 0, -1); g.quadraticCurveTo(-0.12, -0.86, -0.2, -0.64); g.quadraticCurveTo(-0.26, -0.62, -0.5, -0.6); g.quadraticCurveTo(-0.44, -0.5, -0.36, -0.36); g.quadraticCurveTo(-0.42, -0.3, -0.52, -0.08); g.quadraticCurveTo(-0.3, 0.12, 0, 0); g.fill(); g.strokeStyle = 'rgba(225,250,190,.55)'; g.lineWidth = 0.05; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -0.8); g.moveTo(0, -0.08); g.lineTo(0.34, -0.14); g.moveTo(0, -0.08); g.lineTo(-0.34, -0.14); g.moveTo(0, -0.3); g.lineTo(0.32, -0.52); g.moveTo(0, -0.3); g.lineTo(-0.32, -0.52); g.stroke(); g.restore(); }
          function flower(x, y, r, n, w, col, tip, eye) { for (var p = 0; p < n; p++) { g.save(); g.translate(x, y); g.rotate(p / n * TAU); var q = g.createLinearGradient(0, 0, 0, -r); q.addColorStop(0.15, col); q.addColorStop(1, tip); g.fillStyle = q; g.beginPath(); g.ellipse(0, -r * 0.58, r * w, r * 0.42, 0, 0, TAU); g.fill(); g.strokeStyle = 'rgba(70,20,50,.22)'; g.lineWidth = r * 0.03; g.stroke(); g.restore(); } g.fillStyle = eye[0]; g.beginPath(); g.arc(x, y, r * 0.27, 0, TAU); g.fill(); g.fillStyle = eye[1]; g.beginPath(); g.arc(x, y, r * 0.15, 0, TAU); g.fill(); }
          var n, u;
          at(0, function () { for (n = 0; n < 30; n++) { u = n / 29; var sd = n % 2 ? 1 : -1, an = sd * (1.35 - 1.3 * u) + rr(-0.12, 0.12); leaf(128 + sd * rr(0, 62) * (1 - u * 0.5), 250 - u * 26, rr(120, 165) + 62 * (1 - Math.abs(an) / 1.5), rr(26, 36), an, ['#1f5a2e', '#2f7a3a', '#3a8a40'][Math.min(2, u * 3 | 0)], ['#3c8a40', '#62ad4e', '#93cf62'][Math.min(2, u * 3 | 0)]); } });
          at(1, function () { for (n = 0; n < 150; n++) { u = n / 149; var an = rr(-1.5, 1.5), d = Math.pow(rnd(), 0.6) * 200, bx = 128 + Math.sin(an) * d * 0.58, by = 246 - Math.cos(an) * d; leaf(bx, by, rr(32, 48), rr(12, 17), an * 0.8 + rr(-0.7, 0.7), ['#1d5230', '#2c7038', '#478f3e'][Math.min(2, u * 3 | 0)], ['#2f7a3c', '#57a04a', '#a5d46a'][Math.min(2, u * 3 | 0)]); } });
          at(2, function () { g.strokeStyle = '#5a4526'; g.lineWidth = 5; g.beginPath(); g.moveTo(128, 256); g.bezierCurveTo(90, 170, 170, 100, 122, 24); g.stroke(); for (n = 0; n < 11; n++) { u = n / 10; ivy(128 + (n % 2 ? 1 : -1) * rr(18, 56) * (1 - u * 0.4), 236 - u * 168, rr(74, 96) * (1 - u * 0.25), (n % 2 ? 1 : -1) * rr(0.3, 1.1), ['#1f5a30', '#2f7436'][n % 2], ['#4d9a45', '#82bb50'][n * 7 % 2]); } });
          at(3, function () { for (n = 0; n < 34; n++) { u = n / 33; var bx = 128 + rr(-78, 78), a2 = (bx - 128) / 78 * 0.55 + rr(-0.25, 0.25); leaf(bx, 254, rr(110, 235) * (1 - Math.abs(a2) * 0.35), rr(9, 14), a2, u < 0.5 ? '#3f8a3c' : '#58a044', u < 0.5 ? '#79b850' : '#b6dc70'); } });
          at(4, function () { g.strokeStyle = '#4a6a30'; g.lineWidth = 6; g.beginPath(); g.moveTo(128, 0); g.bezierCurveTo(150, 80, 106, 170, 128, 256); g.stroke(); for (n = 0; n < 15; n++) { u = n / 14; ivy(128 + (n % 2 ? 1 : -1) * rr(12, 44), 14 + u * 204, rr(56, 78), Math.PI + (n % 2 ? -1 : 1) * rr(0.4, 1.2), '#2f7a3a', ['#6cb14c', '#9acb5c'][n % 2]); } for (n = 0; n < 4; n++) flower(80 + n % 2 * 96, 50 + n * 52, 24, 5, 0.4, '#ff9fc4', '#ffe0ec', ['#ffd257', '#f0a030']); });
          at(5, function () { // the right wing, seen from above: body on the left, head up; white takes the colour of each butterfly
            function wing(col, w) { g.fillStyle = col; g.strokeStyle = col; g.lineWidth = w; g.lineJoin = 'round'; g.beginPath(); g.moveTo(6, 108); g.bezierCurveTo(60, 20, 170, 4, 232, 22); g.bezierCurveTo(250, 60, 214, 120, 150, 140); g.bezierCurveTo(100, 150, 40, 140, 6, 108); g.fill(); if (w) g.stroke(); g.beginPath(); g.moveTo(6, 116); g.bezierCurveTo(60, 128, 140, 140, 176, 156); g.bezierCurveTo(196, 200, 150, 236, 112, 232); g.bezierCurveTo(70, 236, 30, 170, 6, 116); g.fill(); if (w) g.stroke(); }
            wing('#3a2620', 14); wing('#ffffff', 0); g.save(); g.translate(20, 22); g.scale(0.78, 0.78); wing('#c9b9a8', 0); g.translate(14, 14); g.scale(0.8, 0.8); wing('#ffffff', 0); g.restore();
            g.strokeStyle = 'rgba(58,38,32,.75)'; g.lineWidth = 4; [[214, 50], [190, 96], [150, 128], [150, 196], [108, 214]].forEach(function (p) { g.beginPath(); g.moveTo(8, 112); g.quadraticCurveTo(p[0] * 0.5, p[1] * 0.5 + 50, p[0], p[1]); g.stroke(); }); g.fillStyle = '#3a2620'; g.beginPath(); g.moveTo(236, 18); g.quadraticCurveTo(190, 14, 172, 24); g.quadraticCurveTo(214, 60, 214, 100); g.quadraticCurveTo(246, 60, 236, 18); g.fill(); g.fillStyle = '#fff6e0'; [[212, 38, 7], [224, 60, 5], [160, 206, 7], [136, 220, 5]].forEach(function (p) { g.beginPath(); g.arc(p[0], p[1], p[2], 0, TAU); g.fill(); });
            g.strokeStyle = '#3a2620'; g.lineWidth = 6; g.beginPath(); g.moveTo(3, 70); g.quadraticCurveTo(8, 30, 34, 12); g.stroke(); g.beginPath(); g.arc(35, 12, 6, 0, TAU); g.fillStyle = '#3a2620'; g.fill(); g.fillRect(2, 236, 18, 18); });
          [['#ffffff', '#f4f0ff', 9, 0.2, ['#f7b733', '#e08a1e']], ['#ff7fb0', '#ffc4dc', 6, 0.33, ['#ffe08a', '#e8a030']], ['#ffcf3f', '#fff0a0', 8, 0.24, ['#a8571e', '#6e3412']], ['#a87bf0', '#e0ccff', 5, 0.42, ['#fff3b0', '#f0b030']], ['#ff8a4a', '#ffd0a0', 7, 0.28, ['#7a2f1c', '#4a1a10']], ['#58a8f0', '#cfeaff', 5, 0.4, ['#fff6c8', '#ffc83a']], ['#ff5f6d', '#ffa8a0', 6, 0.36, ['#4a2020', '#ffd257']], ['#ffffff', '#ffd6e6', 5, 0.44, ['#ffd257', '#f09a2a']]].forEach(function (f, n) { at(6 + n, function () { flower(64, 64, 59, f[2], f[3], f[0], f[1], f[4]); }); });
        });
        // the empty part of the picture gets the colour of its surroundings: no dark seams around the leaves
        var im = c.getContext('2d').getImageData(0, 0, AW, AH2), d = im.data; for (var y = 0; y < AH2; y++) for (var x = 0; x < AW; x++) { var o = (y * AW + x) * 4; if (d[o + 3] < 8) { var w = y > 255 && x < 512 ? [240, 200, 200] : y > 255 && x < 768 ? [80, 60, 50] : [70, 130, 66]; d[o] = w[0]; d[o + 1] = w[1]; d[o + 2] = w[2]; d[o + 3] = 0; } }
        var t = new THREE.DataTexture(new Uint8Array(d.buffer), AW, AH2); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
      })();
      mLeaf = baked(std({ map: atlas, vertexColors: true, alphaTest: 0.42, side: THREE.DoubleSide, roughness: 0.9 }));
      mLeaf.userData.leaf = true; (function (first) { // a leaf seen from behind is as bright as from the front
        mLeaf.onBeforeCompile = function (sh) { first(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')); }; mLeaf.customProgramCacheKey = function () { return 'bakedLeaf'; };
      })(mLeaf.onBeforeCompile);
      var cardG = CELL.map(function (q) { var c = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), U = c.attributes.uv; for (var n = 0; n < 4; n++) U.setXY(n, (q[0] + 2 + U.getX(n) * (q[2] - 4)) / AW, (q[1] + 2 + (1 - U.getY(n)) * (q[3] - 4)) / AH2); return c; });
      // a card standing on (x, y, z), facing `yaw`, its top leaning forward by `tilt`. Lit like the surface of a round bush, not like a board
      function card(n, x, y, z, yaw, tilt, w, h, col, roll, up) { leafy.add(cardG[n], col, mat4(x, y, z, tilt, yaw, roll || 0, w, h, 1), 0.08); var N = leafy.n, o = N.length - 12, U = up === undefined ? 1 : up, l = Math.hypot(1, U); for (var e = 0; e < 4; e++) { N[o + e * 3] = Math.sin(yaw) / l; N[o + e * 3 + 1] = U / l; N[o + e * 3 + 2] = Math.cos(yaw) / l; } }
      function bloom(n, x, y, z, yaw, tilt, s) { card(6 + n % 8, x, y, z, yaw, tilt, s, s, 0xffffff, 0, 1.4); }
      function leafCard(b, m, w, l, bend, col) { // a leaf folded along its spine, drooping towards the tip
        var p = [], c = [], ix = [], N = 4; _col.set(col); for (k = 0; k <= N; k++) { var u = k / N, y = Math.sin(u * bend) * l * 0.6, z = u * l * (1 - 0.22 * u * bend / 2), q = w * Math.sin(Math.PI * Math.min(1, 0.12 + u * 0.9)), d = -u * u * bend * l * 0.34, sh = 0.7 + 0.45 * u; p.push(-q, y + d - q * 0.35, z, 0, y + d, z, q, y + d - q * 0.35, z); for (i = 0; i < 3; i++) c.push(sh * (i === 1 ? 0.86 : 1), sh, sh * 0.9); if (k) { var o = (k - 1) * 3; ix.push(o, o + 1, o + 3, o + 1, o + 4, o + 3, o + 1, o + 2, o + 4, o + 2, o + 5, o + 4); } }
        var g = new THREE.BufferGeometry(), un = []; for (k = 0; k < p.length / 3; k++) un.push(0, 0); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(un, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix); g.computeVertexNormals(); b.add(g, col, m);
      }
      function palm(x, z, h) {
        solid(x, z, 1.5, 1.5); stone.add(cbox(1.5, 0.14, 1.5, 0.05), STONE_D, mat4(x, 0.07, z)); stone.add(lathe([[0.52, 0.14], [0.6, 0.3], [0.7, 0.62], [0.78, 0.66], [0.78, 0.8], [0.66, 0.82], [0.62, 0.72], [0.001, 0.72]], 12), STONE_L, mat4(x, 0, z)); for (var q = 0; q < 8; q++) { a = q / 8 * TAU; metal.add(ball(0.05, 6, 4), GOLD, mat4(x + Math.sin(a) * 0.72, 0.52, z + Math.cos(a) * 0.72)); }
        cloth.add(ball(0.62, 9, 5), 0x5a4030, mat4(x, 0.72, z, 0, 0, 0, 1, 0.16, 1)); var lean = rr(-0.5, 0.5), dir = rnd() * TAU, X = x, Z = z, seg = 7;
        for (q = 0; q < seg; q++) { var u = q / seg, nx = x + Math.sin(dir) * lean * u * u, nz = z + Math.cos(dir) * lean * u * u; var u1 = (q + 1) / seg, mx = x + Math.sin(dir) * lean * u1 * u1, mz = z + Math.cos(dir) * lean * u1 * u1; // each piece leans along the bent trunk
          _v.set(mx - nx, h / seg, mz - nz); wood.add(cyl(0.2 - u * 0.07, 0.15 - u * 0.05, _v.length() + 0.05, 8), q % 2 ? 0xc29a6c : 0xa8804f, new THREE.Matrix4().compose(new THREE.Vector3((nx + mx) / 2, 0.75 + (q + 0.5) * h / seg, (nz + mz) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), _v.normalize()), new THREE.Vector3(1, 1, 1))); X = mx; Z = mz; }
        var top = 0.75 + h; for (q = 0; q < 11; q++) leafCard(cloth, mat4(X, top, Z, 0, q * 2.4, 0).multiply(mat4(0, 0, 0, -0.55 + (q % 3) * 0.22)), 0.26, rr(1.9, 2.6), rr(1.2, 1.7), LEAF[q % 4]); for (q = 0; q < 3; q++) wood.add(ball(0.12, 7, 5), 0x7a4a28, mat4(X + Math.sin(q * 2.1) * 0.18, top - 0.12, Z + Math.cos(q * 2.1) * 0.18));
        for (q = 0; q < 7; q++) { a = q * TAU / 7 + x; card(q % 2, x + Math.sin(a) * 0.36, 0.7, z + Math.cos(a) * 0.36, a, 0.45, 0.52, 0.36, TINT[q % 4]); }
        for (q = 0; q < 6; q++) { a = q * TAU / 6 + x + 0.4; bloom((q % 2 ? 2 : 5) + (x > 0 ? 1 : 0), x + Math.sin(a) * 0.56, 0.86 + 0.06 * (q % 3), z + Math.cos(a) * 0.56, a, -0.6, 0.17); }
      }
      [[-9.5, -7.5], [9.5, -7.5], [-9.5, 6.5], [9.5, 6.5], [-16.8, -10.5], [16.8, -10.5], [-16.8, 0], [16.8, 0], [-16.8, 9], [16.8, 9]].forEach(function (p, n) { palm(p[0], p[1], [3.9, 4.6, 3.4][n % 3]); });
      // a stone trough along a wall: soil, a low dark cushion of leaves, three rows of sprigs and some flowers, all inside the stone. F: its middle on the floor, +z into the hall
      function bed(F, L, D, H, n) {
        stone.add(cbox(L, H, D, 0.05), STONE_L, F.clone().multiply(mat4(0, H / 2, 0))); stone.add(new THREE.PlaneGeometry(L - 0.16, D - 0.16).rotateX(-Math.PI / 2), 0x5a4030, F.clone().multiply(mat4(0, H + 0.004, 0)));
        cloth.add(new THREE.SphereGeometry(1, 8, 3, 0, TAU, 0, Math.PI / 2), 0x2c6a34, F.clone().multiply(mat4(0, H, -D * 0.1, 0, 0, 0, L * 0.43, 0.27, D * 0.27)));
        var yaw = Math.atan2(F.elements[8], F.elements[10]), m = Math.round(L * 4), p = new THREE.Vector3(), r, q, x;
        for (r = 0; r < 3; r++) for (q = 0; q < m; q++) { x = ((q + 0.5) / m - 0.5) * (L - 0.42) + rr(-0.05, 0.05); p.set(x, H - 0.03, [-0.2, 0.04, 0.2][r] * D).applyMatrix4(F); card((q + r + n) % 3 === 1 ? 1 : 0, p.x, p.y, p.z, yaw + x / L * 1.5 + rr(-0.3, 0.3), [-0.05, 0.15, 0.4][r], rr(0.44, 0.56), [0.5, 0.42, 0.3][r] * rr(0.88, 1.08), TINT[(q + r * 2 + n) % 4]); }
        [-1, 1].forEach(function (s) { p.set(s * (L / 2 - 0.2), H - 0.03, 0).applyMatrix4(F); card(1, p.x, p.y, p.z, yaw + s * 1.4, 0.2, D * 0.62, 0.32, TINT[n % 4]); });
        m = Math.round(L * 3); for (q = 0; q < m; q++) { x = ((q + 0.5) / m - 0.5) * (L - 0.34); p.set(x, H + [0.22, 0.32, 0.12][(q + n) % 3], [0.3, 0.16, 0.42][(q + n) % 3] * D).applyMatrix4(F); bloom(n * 3 + (q % 2) * 2, p.x, p.y, p.z, yaw + x / L * 0.9, -0.35, rr(0.13, 0.17)); }
      }
      // beds between the shelves and along the north wall
      for (k = 0; k < NS - 1; k++) [-1, 1].forEach(function (s) { bed(mat4(s * (HX - 0.4), 0, (SHELF_Z[k] + SHELF_Z[k + 1]) / 2, 0, -s * Math.PI / 2), 1.36, 0.7, 0.3, k + (s > 0 ? 5 : 0)); });
      [-1, 1].forEach(function (s) { [6.4, 9.2, 12, 14.8, 17.6].forEach(function (x, n) { bed(mat4(s * x, 0, -HZ + 0.5), 2.5, 0.8, 0.34, n + (s > 0 ? 3 : 0)); }); solid(s * 12, -HZ + 0.45, 14, 0.9); });
      // a potted plant and ivy in every corner. The coins still keep clear of where the pots used to stand
      [[-21.6, -13.4], [21.6, -13.4], [21.8, HZ - 1.2], [-21.9, HZ - 1.2]].forEach(function (p, n) {
        solid(p[0], p[1], 0.9, 0.9); later.off.push(colliders[colliders.length - 1]); var sx = p[0] < 0 ? -1 : 1, sz = p[1] < 0 ? -1 : 1, x = sx * POT[0], z = sz * POT[1], out = Math.atan2(-sx, -sz), q;
        stone.add(lathe([[0.3, 0], [0.42, 0.1], [0.5, 0.42], [0.56, 0.5], [0.44, 0.5], [0.001, 0.46]].map(function (v) { return [v[0] * 0.76, v[1] * 0.86]; }), 12), n % 2 ? 0xc87048 : 0x4a8fb0, mat4(x, 0, z));
        for (q = 0; q < 10; q++) { a = out + (q - 4.5) * 0.36 * (q % 2 ? 1 : -1); leafCard(cloth, mat4(x, 0.38, z, 0, a, 0).multiply(mat4(0, 0, 0, -1.28 + (q % 3) * 0.13)), 0.13, rr(0.95, 1.4), 0.55, LEAF[(q + n) % 4]); }
        for (q = 0; q < 5; q++) { a = out + (q - 2) * 0.75; card(1, x + Math.sin(a) * 0.17, 0.36, z + Math.cos(a) * 0.17, a, 0.3, 0.36, 0.26, TINT[q % 4]); }
        // one stem up each wall, rooted in the floor behind the pot and thinning out below the moulding
        [[0.42, 0.62, 0.3, 0.72, 0.5, 3.75, 0], [0.5, 0.95, 0.6, 1.25, 0.85, 3.3, 1]].forEach(function (v) {
          var pts = [], j; for (j = 0; j < 5; j++) { var d = v[j], y = j / 4 * v[5]; pts.push(new THREE.Vector3(v[6] ? sx * (HX - d) : sx * (HX - 0.05), y, v[6] ? sz * (HZ - 0.05) : sz * (HZ - d))); }
          var cv = new THREE.CatmullRomCurve3(pts), w = v[6] ? (sz < 0 ? 0 : Math.PI) : -sx * Math.PI / 2, N = 24, P = new THREE.Vector3(); wood.add(new THREE.TubeGeometry(cv, 12, 0.02, 3), 0x5a4526);
          for (j = 0; j < N; j++) { var u = (j + 0.4) / N, s = rr(0.42, 0.56) * (1 - 0.5 * u), side = (j % 2 ? 1 : -1) * rr(0.03, 0.3) * (1 - 0.7 * u); cv.getPointAt(u, P); if (v[6]) P.x += side; else P.z += side; var ro = (j % 2 ? 1 : -1) * rr(0.2, 0.9), off = 0.05 + 0.03 * (j % 3); card(2, P.x + (v[6] ? 0 : -sx * off) , P.y - 0.12, P.z + (v[6] ? -sz * off : 0), w, rr(0.05, 0.22), s, s, TINT[j % 4], ro, 0.5); }
        });
      });
      // vines hanging from the ribs
      for (k = 0; k < (!FINE ? 14 : 24); k++) { a = rr(0.12, 0.42) * Math.PI; if (k % 2) a = Math.PI - a; var vx = Math.cos(a) * (HX - 0.12), vy = VY + Math.sin(a) * (VH - 0.12), vz = -HZ + 0.1 + (1 + k % 7) * (HZ * 2 - 0.2) / 8, nl = 2 + k * 3 % 4; for (var q = 0; q < nl; q++) for (i = 0; i < 2; i++) card(4, vx, vy - (q + 1) * 0.62, vz, k + i * Math.PI / 2, 0, 0.46 * (1 - q * 0.13), 0.64, TINT[(q + k) % 4], 0, 0.6); }
      // Morgó's sunny hillock: grass and flowers round the edge, where the cushion leaves room
      (function () {
        var hg = ball(1, 26, 9), P = hg.attributes.position, c = []; for (k = 0; k < P.count; k++) { var s = 0.86 + 0.1 * Math.sin(P.getX(k) * 9 + P.getZ(k) * 5) + 0.12 * P.getY(k); c.push(s, s, s * 0.9); } hg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); cloth.add(hg, 0x6fae50, mat4(0, 0, -HZ + 2, 0, 0, 0, 4.2, 0.62, 1.75));
        for (k = 0; k < 46; k++) { a = (k * 0.618 % 1 - 0.5) * 4.4; var hr = 0.83 + 0.15 * (k * 0.37 % 1), y = 0.62 * Math.sqrt(1 - hr * hr), x = Math.sin(a) * 4.2 * hr, z = -HZ + 2 + Math.cos(a) * 1.75 * hr, w = Math.atan2(Math.sin(a) / 4.2, Math.cos(a) / 1.75); card(3, x, y - 0.03, z, w + rr(-0.4, 0.4), 0.18, rr(0.3, 0.44), rr(0.15, 0.26), TINT[k % 4], 0, 1.6); if (k % 2) bloom(k * 5 % 8, x + 0.1, y + 0.1 + 0.05 * (k % 3), z + Math.cos(w) * 0.05, w, -0.45, rr(0.12, 0.16)); }
      })();
      // ---- the fountain in the middle, on a round mosaic
      solid(0, 0, 5, 2.6); solid(0, 0, 2.6, 5); solid(0, 0, 4.1, 4.1);
      stone.add(lathe([[2.3, 0], [2.5, 0.06], [2.5, 0.16], [2.36, 0.22], [2.36, 0.5], [2.52, 0.56], [2.52, 0.68], [2.2, 0.68], [2.16, 0.2], [0.001, 0.2]], !FINE ? 20 : 32), STONE_L, mat4(0, 0, 0)); stone.add(lathe([[0.5, 0.2], [0.34, 0.4], [0.24, 0.9], [0.3, 1.25], [1.1, 1.5], [1.18, 1.62], [1.04, 1.62], [0.2, 1.42], [0.15, 1.9], [0.22, 2.1], [0.5, 2.22], [0.54, 2.3], [0.001, 2.2]], !FINE ? 14 : 22), STONE, mat4(0, 0, 0));
      for (k = 0; k < 12; k++) { a = k / 12 * TAU; metal.add(ball(0.09, 7, 5), GOLD, mat4(Math.sin(a) * 2.37, 0.36, Math.cos(a) * 2.37)); } metal.add(ball(0.17, 9, 7), GOLD, mat4(0, 2.42, 0));
      rugC2 = canvas(low ? 512 : 1024, low ? 512 : 1024, function (g) { mosaic(g, RUGS[1]); }); var mt = tex(rugC2, true), mg = new THREE.CircleGeometry(5.4, 48).rotateX(-Math.PI / 2).translate(0, 0.008, 0); mosaicT = mt; bake(mg);
      add(new THREE.Mesh(mg, baked(std({ map: mt, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))).receiveShadow = true;
      var wm = std({ color: 0x6fd0e6, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.78 }), water = add(new THREE.Mesh(new THREE.CircleGeometry(2.2, 28).rotateX(-Math.PI / 2), wm)), water2 = add(new THREE.Mesh(new THREE.CircleGeometry(1.06, 18).rotateX(-Math.PI / 2).translate(0, 1.57, 0), wm)); water.position.y = 0.56;
      var ND = !FINE ? 90 : 220, dp = new Float32Array(ND * 3), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); var drops = add(new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.13, map: glowT, color: 0xe8fbff, transparent: true, opacity: 0.85, depthWrite: false }))); drops.frustumCulled = false; waterM = [wm, drops.material]; sourceBox = new THREE.Box3(new THREE.Vector3(-2.52, 0, -2.52), new THREE.Vector3(2.52, 0.95, 2.52));
      // ---- butterflies
      var NB = !FINE ? 10 : 18, wing = new Batch('keep'), O = new THREE.Object3D(), W = new THREE.Object3D(), wc = CELL[5], wq = new THREE.BufferGeometry(), bd = new THREE.ConeGeometry(0.0085, 0.05, 4).rotateX(Math.PI / 2).translate(0, 0, 0.032), bt = new THREE.ConeGeometry(0.007, 0.075, 4).rotateX(-Math.PI / 2).translate(0, 0, -0.03);
      function wu(x, y) { return [(wc[0] + x) / AW, (wc[1] + y) / AH2]; } [bd, bt].forEach(function (g) { var U = g.attributes.uv, d = wu(10, 246); for (k = 0; k < U.count; k++) U.setXY(k, d[0], d[1]); });
      wq.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0.075, 0.12, 0, 0.075, 0, 0, -0.06, 0.12, 0, -0.06], 3)); wq.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3)); wq.setAttribute('uv', new THREE.Float32BufferAttribute([].concat(wu(3, 3), wu(253, 3), wu(3, 235), wu(253, 235)), 2)); wq.setIndex([0, 1, 2, 1, 3, 2]); wing.add(wq).add(bd).add(bt); // a wing and the body it is hinged to
      var fly = new THREE.InstancedMesh(wing.geo(), new THREE.MeshBasicMaterial({ map: atlas, alphaTest: 0.42, side: THREE.DoubleSide }), NB * 2); fly.frustumCulled = false; O.add(W); for (k = 0; k < NB * 2; k++) fly.setColorAt(k, _col.set([0xff9a3c, 0x5ab8ff, 0xffd83a, 0xff7fb0, 0xf4f0ff][(k >> 1) % 5])); add(fly);
      function flyX(t, s) { return Math.sin((t * 0.16 + s) * 1.3 + s) * 17 + Math.sin(t * 0.9 + s) * 0.6; } function flyZ(t, s) { return Math.cos(t * 0.16 + s * 3) * 11 + Math.cos(t * 0.7 + s) * 0.6; }
      alive = function (dt, t) {
        water.position.y = 0.56 + 0.012 * Math.sin(t * 1.7); for (k = 0; k < ND; k++) { var tier = k % 3, l = (t * (tier ? 0.9 : 0.75) + k * 0.618) % 1, an = k * 2.4, r0 = tier === 0 ? 0.05 : tier === 1 ? 0.52 : 1.14, y0 = tier === 0 ? 2.5 : tier === 1 ? 2.28 : 1.6, rr0 = r0 + l * (tier === 0 ? 0.42 : tier === 1 ? 0.45 : 0.7); dp[k * 3] = Math.sin(an) * rr0; dp[k * 3 + 2] = Math.cos(an) * rr0; dp[k * 3 + 1] = tier === 0 ? y0 + l * 1.9 - l * l * 2.1 : y0 + l * 0.2 - l * l * (tier === 1 ? 0.95 : 1.25); } dg.attributes.position.needsUpdate = true;
        for (k = 0; k < NB; k++) {
          var s = k * 13.7, x1 = flyX(t + 0.15, s), z1 = flyZ(t + 0.15, s), u = t * 0.16 + s; O.position.set(flyX(t, s), 1.7 + 0.9 * Math.sin(u * 2.9) + 0.14 * Math.sin(t * 5 + s), flyZ(t, s));
          O.rotation.y = Math.atan2(x1 - O.position.x, z1 - O.position.z); O.rotation.x = -0.25; var fl = 0.35 + Math.sin(t * 15 + s) * 0.85; for (var q = 0; q < 2; q++) { W.rotation.z = q ? Math.PI - fl : fl; O.updateMatrixWorld(); fly.setMatrixAt(k * 2 + q, W.matrixWorld); }
        } fly.instanceMatrix.needsUpdate = true;
      };
      // ---- sunbeams
      [[-14, -9], [-4, -4], [7, -8], [14, 3], [-10, 5], [3, 8]].forEach(function (p) { shaftFrom(mat4(p[0], 0, p[1], 0, -0.6, 0), 9.4, 3, 2.4, 4.6, 9.39, 0xffe0a8); });
      LB.push([-14, 1, -4, 1.4, 1.1, 0.7, 60], [14, 1, 4, 1.4, 1.1, 0.7, 60], [0, 1.2, -9, 1.6, 1.2, 0.8, 50]);
    }
    var mosaicT = null;
    /* ================================================================= THE STAR TOWER
       An open observatory above the clouds: violet marble, brass ribs, the night sky all around. */
    var lampSpots = null, sourceBox = null, waterM = null, catSpot = null, skyT = null;
    function starG(n, R, r, h) { // a faceted star in the xy plane, its middle raised towards +z
      var p = [], k, a, b; for (k = 0; k < n * 2; k++) { a = k * Math.PI / n; b = a + Math.PI / n; var ra = k % 2 ? r : R, rb = k % 2 ? R : r; p.push(0, 0, h, Math.sin(b) * rb, Math.cos(b) * rb, 0, Math.sin(a) * ra, Math.cos(a) * ra, 0); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); g.computeVertexNormals(); return g;
    }
    function marble(S) { // polished slabs in two shades, veined, with thin brass between them; plus the height picture for the relief
      var T = S / 4, hc = canvas(S, S, function (g) { g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, S, S); }), H = hc.getContext('2d');
      return { height: hc, color: canvas(S, S, function (g) {
        for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) {
          var o = (x + y) % 2, l = (o ? 45 : 36) + rr(-2, 2); g.save(); g.beginPath(); g.rect(x * T, y * T, T, T); g.clip(); g.fillStyle = 'hsl(' + (o ? 258 : 266) + ',' + (o ? 24 : 27) + '%,' + l + '%)'; g.fillRect(x * T, y * T, T, T);
          for (var k = 0; k < 16; k++) { g.fillStyle = k % 2 ? 'rgba(190,190,255,.07)' : 'rgba(24,14,70,.09)'; g.beginPath(); g.ellipse(x * T + rnd() * T, y * T + rnd() * T, rr(0.1, 0.4) * T, rr(0.05, 0.16) * T, rnd() * 3, 0, TAU); g.fill(); }
          for (k = 0; k < 4; k++) { var X = (x + rnd()) * T, Y = y * T; g.strokeStyle = 'rgba(214,208,255,' + rr(0.12, 0.34) + ')'; g.lineWidth = S / 512 * rr(0.7, 2); g.beginPath(); g.moveTo(X, Y); for (var e = 0; e < 7; e++) { X += rr(-0.16, 0.2) * T; Y += T / 6; g.lineTo(X, Y); } g.stroke(); }
          g.restore();
        }
        g.strokeStyle = '#b98c4a'; g.lineWidth = S / 170; H.strokeStyle = '#8a8a8a'; H.lineWidth = S / 150; for (k = 0; k <= 4; k++) [g, H].forEach(function (q) { q.beginPath(); q.moveTo(k * T, 0); q.lineTo(k * T, S); q.moveTo(0, k * T); q.lineTo(S, k * T); q.stroke(); });
        for (y = 0; y <= 4; y++) for (x = 0; x <= 4; x++) if ((x + y) % 2 === 0) { g.fillStyle = '#d6a85a'; g.beginPath(); var d = T * 0.1; g.moveTo(x * T, y * T - d); g.lineTo(x * T + d, y * T); g.lineTo(x * T, y * T + d); g.lineTo(x * T - d, y * T); g.fill(); }
      }) };
    }
    function starMap(g, pal, i) { // the inlaid floor: a ring of invented constellations round a chart of the sky; the middle is hidden by the orrery
      var W = g.canvas.width, c = W / 2, k, a, R = c - 2, sd = seed; seed = 90 + i * 7; g.clearRect(0, 0, W, W); g.save(); g.translate(c, c);
      function ring(r, w, col) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.arc(0, 0, r * R, 0, TAU); g.stroke(); }
      function star(x, y, r, n, q, col, rot) { g.fillStyle = col; g.beginPath(); for (var e = 0; e < n * 2; e++) { var b = e * Math.PI / n + (rot || 0), l = e % 2 ? r * q : r; g.lineTo(x + Math.sin(b) * l, y - Math.cos(b) * l); } g.fill(); }
      var NIGHT = ['', '#2a2c5e', '#45295f', '#d9ac5a'][i], BAND = ['', '#3d4684', '#63407f', '#7a2f5e'][i], LINE = i === 3 ? '#7a2f5e' : '#e8b75a', PALE = i === 3 ? '#8a2f4a' : '#ffe7ae';
      g.fillStyle = NIGHT; g.beginPath(); g.arc(0, 0, R, 0, TAU); g.fill(); g.lineWidth = R * 0.17; g.strokeStyle = BAND; g.beginPath(); g.arc(0, 0, R * 0.885, 0, TAU); g.stroke();
      ring(0.988, W * 0.012, '#e8b75a'); ring(0.8, W * 0.007, '#e8b75a'); ring(0.42, W * 0.006, LINE); [0.55, 0.68].forEach(function (r) { ring(r, W * 0.0022, LINE); });
      for (k = 0; k < 72; k++) { g.save(); g.rotate(k / 72 * TAU); g.fillStyle = '#e8b75a'; g.fillRect(-W * 0.0012, -R * 0.975, W * 0.0024, R * (k % 6 ? 0.02 : 0.045)); g.restore(); }
      for (k = 0; k < 12; k++) { // twelve signs that are in no almanac
        g.save(); g.rotate((k + 0.5) / 12 * TAU); g.translate(0, -R * 0.88); var P = [], n = 4 + (k * 5) % 3; for (var e = 0; e < n; e++) P.push([(e / (n - 1) - 0.5) * R * 0.3, rr(-0.045, 0.045) * R]);
        g.strokeStyle = 'rgba(255,226,160,.65)'; g.lineWidth = W * 0.0025; g.beginPath(); P.forEach(function (p, q) { q ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); }); if (k % 3 === 0) g.lineTo(P[1][0], P[1][1]); g.stroke(); P.forEach(function (p, q) { star(p[0], p[1], W * (q === k % n ? 0.013 : 0.008), 4, 0.36, '#fff0c4', 0.3 * q); }); g.restore();
        g.save(); g.rotate(k / 12 * TAU); g.fillStyle = '#e8b75a'; g.fillRect(-W * 0.0018, -R * 0.965, W * 0.0036, R * 0.16); g.restore();
      }
      for (k = 0; k < 90; k++) { a = rnd() * TAU; var r = rr(0.44, 0.79) * R; star(Math.sin(a) * r, Math.cos(a) * r, W * rr(0.002, 0.006), 4, 0.4, PALE); }
      if (i === 1) for (k = 0; k < 16; k++) { g.save(); g.rotate(k / 16 * TAU); var L = k % 2 ? 0.63 : k % 4 ? 0.72 : 0.79; [['#f3cd78', 1], ['#b07a32', -1]].forEach(function (q) { g.fillStyle = q[0]; g.beginPath(); g.moveTo(0, -R * L); g.lineTo(q[1] * R * (k % 2 ? 0.028 : 0.05), -R * 0.42); g.lineTo(0, -R * 0.42); g.fill(); }); g.restore(); }
      else if (i === 2) for (k = 0; k < 8; k++) { // the moon through her month
        a = k / 8 * TAU; g.save(); g.translate(Math.sin(a) * R * 0.61, -Math.cos(a) * R * 0.61); var m = R * 0.085; g.fillStyle = '#2a1650'; g.beginPath(); g.arc(0, 0, m, 0, TAU); g.fill(); g.strokeStyle = LINE; g.lineWidth = W * 0.003; g.stroke(); var f = Math.cos(k / 8 * TAU), s = k < 4 ? 1 : -1; g.fillStyle = '#fbeec8';
        if (k) { g.beginPath(); g.arc(0, 0, m * 0.93, -Math.PI / 2, Math.PI / 2, s < 0); g.ellipse(0, 0, Math.abs(f) * m * 0.93, m * 0.93, 0, Math.PI / 2, -Math.PI / 2, (f > 0) === (s > 0)); g.fill(); } g.restore(); }
      else { for (k = 0; k < 24; k++) { g.save(); g.rotate(k / 24 * TAU); g.fillStyle = k % 2 ? '#c4527a' : '#8a2f6a'; g.beginPath(); g.moveTo(-R * 0.05, -R * 0.42); g.quadraticCurveTo(-R * 0.06, -R * 0.55, R * 0.02, -R * (k % 2 ? 0.62 : 0.77)); g.quadraticCurveTo(R * 0.01, -R * 0.55, R * 0.05, -R * 0.42); g.fill(); g.restore(); } }
      for (k = 0; k < 700; k++) { a = rnd() * TAU; var d = Math.sqrt(rnd()) * R; g.fillStyle = k % 2 ? 'rgba(255,255,255,.035)' : 'rgba(0,0,30,.06)'; g.beginPath(); g.ellipse(Math.sin(a) * d, Math.cos(a) * d, rr(3, 26), rr(1, 5), 0.6, 0, TAU); g.fill(); }
      g.restore(); seed = sd;
    }
    function veined(S) { // plain light marble for the parapet
      var hc = canvas(S, S, function (g) { g.fillStyle = '#c0c0c0'; g.fillRect(0, 0, S, S); }); return { height: hc, color: canvas(S, S, function (g) {
        g.fillStyle = '#b9b1e4'; g.fillRect(0, 0, S, S); for (var k = 0; k < 90; k++) { var r = rr(0.03, 0.12) * S; g.fillStyle = k % 2 ? 'rgba(240,236,255,.13)' : 'rgba(110,96,180,.10)'; g.beginPath(); g.ellipse(rr(0.12, 0.88) * S, rr(0.12, 0.88) * S, r, r * 0.4, 0.5, 0, TAU); g.fill(); }
        for (k = 0; k < 26; k++) { var x = rnd() * S, y = rnd() * S * 0.8; g.strokeStyle = k % 3 ? 'rgba(120,104,190,.35)' : 'rgba(255,250,255,.45)'; g.lineWidth = S / 512 * rr(0.8, 2.2); g.beginPath(); g.moveTo(x, y); for (var e = 0; e < 5; e++) { x += rr(-0.02, 0.07) * S; y += rr(0.01, 0.05) * S; g.lineTo(x, y); } g.stroke(); } }) };
    }
    var MOON = [0.235, 0.36]; // azimuth to the right of north, height above the horizon (radians)
    function nightSky() {
      var k, i, K = 4096 / 360, lin = function (h) { var c = new THREE.Color(h); return 'vec3(' + [c.r, c.g, c.b].map(function (v) { return v.toFixed(4); }).join(',') + ')'; };
      // the sea of clouds and what floats in it: 360 degrees by 45, from 13 above the horizon to 32 below
      var pano = tex(canvas(4096, 512, function (g, W, H) {
        function Y(e) { return (13 - e) * K; }
        function seam(x, r, f) { for (var o = -W; o <= W; o += W) if (x + o + r > 0 && x + o - r < W) { g.save(); g.translate(x + o, 0); f(); g.restore(); } }
        var tones = [['#d3cdf6', '#a9a6e2', '#8c8ad0'], ['#e6e4ff', '#aeb0ea', '#7f80ca'], ['#f1f0ff', '#a6abe8', '#6a6cbb']].map(function (t) { return canvas(128, 128, function (q) {
          q.fillStyle = t[1]; q.beginPath(); q.arc(64, 64, 58, 0, TAU); q.fill(); var a = q.createRadialGradient(80, 36, 4, 70, 56, 62); a.addColorStop(0, t[0]); a.addColorStop(0.45, t[0]); a.addColorStop(1, 'rgba(255,255,255,0)'); q.globalCompositeOperation = 'source-atop'; q.fillStyle = a; q.fillRect(0, 0, 128, 128);
          a = q.createLinearGradient(0, 50, 0, 128); a.addColorStop(0, 'rgba(0,0,0,0)'); a.addColorStop(1, t[2]); q.fillStyle = a; q.fillRect(0, 0, 128, 128); }); });
        function row(u) {
          var el = -0.35 - 31 * Math.pow(u, 1.55), s = 0.9 + 8.5 * Math.pow(u, 1.15), n = Math.ceil(360 / (s * 0.62)), im = tones[u < 0.12 ? 0 : u < 0.4 ? 1 : 2], q = g.createLinearGradient(0, Y(el), 0, Y(el - s * 1.6)); q.addColorStop(0, ['#a9a6e2', '#a3a5e2', '#9a9ede'][u < 0.12 ? 0 : u < 0.4 ? 1 : 2]); q.addColorStop(1, '#7a7cc8'); g.fillStyle = q; g.fillRect(0, Y(el), W, H);
          for (var j = 0; j < n; j++) { var r = s * rr(0.45, 1.05) * K, x = (j + rnd()) / n * W, y = Y(el) + rr(-0.12, 0.35) * r + 0.35 * s * K * Math.sin(x / W * TAU * 5 + u * 9); seam(x, r, function () { g.drawImage(im, -r, y - r * 0.62, r * 2, r * 1.24); }); }
        }
        function isle(az, el, w, far, kind) { // drawn 100 units wide; the moon shines from the upper right
          var s = w * K / 100, x = ((az + 360) % 360) * K, C = far ? { r1: '#8480c4', r2: '#6c68b0', g: '#7fa6c8', g2: '#93b8d6', t: '#aeaae4', td: '#8d89cc', ro: '#b186b8', tr: '#6f8fc0' } : { r1: '#6a62ac', r2: '#4c4590', g: '#5f96b0', g2: '#86c0cc', t: '#c3bdf0', td: '#8a83c8', ro: '#c26c96', tr: '#4a7a9c' };
          seam(x, w * K, function () {
            g.translate(0, Y(el)); g.scale(s, s); g.lineJoin = 'round';
            g.fillStyle = C.r2; g.beginPath(); g.moveTo(-50, 0); g.lineTo(-34, 22); g.lineTo(-22, 26); g.lineTo(-10, 56); g.lineTo(2, 42); g.lineTo(12, 62); g.lineTo(24, 26); g.lineTo(38, 18); g.lineTo(50, 0); g.fill(); g.fillStyle = C.r1; g.beginPath(); g.moveTo(4, 0); g.lineTo(2, 42); g.lineTo(12, 62); g.lineTo(24, 26); g.lineTo(38, 18); g.lineTo(50, 0); g.fill();
            g.fillStyle = C.g; g.beginPath(); g.ellipse(0, 0, 51, 9, 0, 0, TAU); g.fill(); g.fillStyle = C.g2; g.beginPath(); g.ellipse(10, -2, 38, 5, 0, 0, TAU); g.fill();
            function tree(x, y, r) { g.fillStyle = C.tr; g.beginPath(); g.arc(x, y - r, r, 0, TAU); g.arc(x - r, y - r * 0.6, r * 0.7, 0, TAU); g.arc(x + r, y - r * 0.6, r * 0.7, 0, TAU); g.fill(); }
            function tower(x, y, b, h, cap) { g.fillStyle = C.td; g.fillRect(x - b / 2, y - h, b, h); g.fillStyle = C.t; g.fillRect(x, y - h, b / 2, h); g.fillStyle = C.td; g.fillRect(x - b * 0.62, y - h - 2, b * 1.24, 3.4); g.fillStyle = C.ro; g.beginPath(); if (cap) { g.moveTo(x - b * 0.72, y - h - 1.5); g.lineTo(x, y - h - b * 1.7); g.lineTo(x + b * 0.72, y - h - 1.5); } else g.arc(x, y - h - 1.5, b * 0.6, Math.PI, 0); g.fill();
              for (var q = 0; q < Math.max(2, h / 11 | 0); q++) { var wy = y - h + 6 + q * 10, wx = x + (q % 2 ? -b * 0.2 : b * 0.18), gl = g.createRadialGradient(wx, wy, 0, wx, wy, 7); gl.addColorStop(0, 'rgba(255,206,110,.75)'); gl.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = gl; g.fillRect(wx - 7, wy - 7, 14, 14); g.fillStyle = '#ffe9a8'; g.fillRect(wx - 1.5, wy - 2.6, 3, 5.2); } }
            tree(-36, 0, 6); tree(33, 1, 7); if (kind === 0) { tower(-14, 0, 13, 34, 1); tower(4, 0, 17, 56, 1); tower(21, 1, 11, 25, 1); } else if (kind === 1) { tower(-4, 0, 24, 20, 0); tower(18, 0, 10, 32, 1); } else if (kind === 2) { tower(-20, 0, 10, 24, 1); tree(-2, 2, 9); tower(20, 1, 13, 40, 0); } else { tree(-14, 0, 9); tree(6, 2, 11); tower(24, 1, 9, 18, 1); } tree(-26, 4, 5);
          });
        }
        isle(-31, 1.6, 6, 1, 0); isle(34, 1.3, 5, 1, 1); isle(74, 2, 6, 1, 2); isle(-78, 1.4, 5, 1, 3); isle(127, 1.8, 6, 1, 0); isle(-140, 1.5, 6, 1, 1); isle(-108, 2.1, 4, 1, 2); isle(-6, 3.6, 3, 1, 3);
        row(0); row(0.06); isle(-52, 0.6, 11, 0, 0); isle(52, 0.2, 10, 0, 2); isle(-14.5, 1.2, 8, 0, 1); isle(98, 0.7, 13, 0, 0); isle(-94, -0.4, 13, 0, 2); isle(157, 0.5, 11, 0, 3); isle(-163, 0.9, 12, 0, 0); isle(-122, -1, 9, 0, 3); row(0.13); row(0.21); isle(27, -3.4, 7, 0, 3); isle(130, -3.6, 8, 0, 1); [0.3, 0.4, 0.51, 0.63, 0.76, 0.9].forEach(row);
        g.globalCompositeOperation = 'source-atop'; var mx = (MOON[0] / TAU * W + W) % W; [mx, mx - W, mx + W].forEach(function (x) { var q = g.createRadialGradient(x, Y(-2), 0, x, Y(-2), 520); q.addColorStop(0, 'rgba(255,250,230,.42)'); q.addColorStop(1, 'rgba(255,240,230,0)'); g.fillStyle = q; g.fillRect(x - 520, 0, 1040, H); });
      })); pano.wrapS = THREE.RepeatWrapping; pano.generateMipmaps = false; pano.minFilter = THREE.LinearFilter; pano.premultiplyAlpha = true; pano.anisotropy = 1;
      var milky = tex(canvas(2048, 512, function (g, W, H) {
        g.scale(2, 2); W = 1024; H = 256; g.fillStyle = '#000'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'lighter';
        for (k = 0; k < 620; k++) { var x = rnd() * W, y = H / 2 + (rnd() + rnd() + rnd() - 1.5) * H * 0.3 + 14 * Math.sin(x / W * TAU * 3), r = rr(10, 48) * (1 - Math.abs(y / H - 0.5) * 1.5), c = ['96,84,190', '150,110,200', '70,110,190', '190,150,190'][k % 4]; for (var o = -W; o <= W; o += W) { var q = g.createRadialGradient(x + o, y, 0, x + o, y, r); q.addColorStop(0, 'rgba(' + c + ',.13)'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.fillRect(x + o - r, y - r, r * 2, r * 2); } }
        for (k = 0; k < 2600; k++) { var u = Math.abs(rnd() + rnd() - 1); g.fillStyle = 'rgba(255,245,255,' + rr(0.08, 0.5) + ')'; g.fillRect(rnd() * W, H / 2 + (k % 2 ? 1 : -1) * u * H * 0.42, 0.5 + 0.5 * (k % 11 === 0), 0.5 + 0.5 * (k % 11 === 0)); }
      })); milky.wrapS = THREE.RepeatWrapping;
      // everything in the sky moves with the camera and lies on the far plane
      var PLACE = 'vec4 q = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.0); gl_Position = q.xyww;', END = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
      skyT = { value: 0 }; var skyH = { value: 400 }, size = new THREE.Vector2();
      var dome = add(new THREE.Mesh(new THREE.SphereGeometry(10, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { t: skyT, pano: { value: pano }, milky: { value: milky } },
        vertexShader: 'varying vec3 d; void main(){ d = position; ' + PLACE + ' }',
        fragmentShader: 'uniform sampler2D pano, milky; uniform float t; varying vec3 d; void main(){ vec3 n = normalize(d); float e = n.y; vec3 c = mix(' + lin('#b98fcc') + ', ' + lin('#6a68c0') + ', smoothstep(-0.02, 0.15, e)); c = mix(c, ' + lin('#353c92') + ', smoothstep(0.08, 0.40, e)); c = mix(c, ' + lin('#1b1f60') + ', smoothstep(0.35, 0.95, e));' +
          // the milky way: a band round a tilted axis, drifting slowly along itself
          ' vec3 m = vec3(n.x * 0.62 + n.z * 0.42 + n.y * 0.66, -n.x * 0.56 - n.z * 0.34 + n.y * 0.755, n.z * 0.84 - n.x * 0.54); float l = m.y / length(m); if (abs(l) < 0.6 && e > 0.0) c += texture2D(milky, vec2(atan(m.x, m.z) / 6.2831853 + t * 0.0006, 0.5 + l * 0.82)).rgb * 0.95 * smoothstep(0.0, 0.3, e) * smoothstep(0.6, 0.45, abs(l));' +
          ' if (e < 0.226) { float el = asin(e) * 57.29578; vec4 p = texture2D(pano, vec2(atan(n.x, -n.z) / 6.2831853, clamp((el + 32.0) / 45.0, 0.004, 0.996))); c = c * (1.0 - p.a) + p.rgb * 0.92; } gl_FragColor = vec4(c, 1.0);' + END }))); dome.renderOrder = 4; dome.frustumCulled = false;
      var N = low ? 420 : 800, p = [], q = []; for (k = 0; k < N; k++) { var a = rnd() * TAU, y = Math.sin(0.17 + 1.38 * rnd() * (0.35 + 0.65 * rnd())), h = Math.sqrt(1 - y * y); p.push(Math.sin(a) * h * 9, y * 9, -Math.cos(a) * h * 9); q.push(rnd(), k % 23 === 0 ? rr(0.024, 0.034) : rr(0.006, 0.013), k % 5 === 0 ? 1 : k % 5 === 1 ? 0.5 : 0); }
      var sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); sg.setAttribute('q3', new THREE.Float32BufferAttribute(q, 3));
      var stars = add(new THREE.Points(sg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: skyT, h: skyH },
        vertexShader: 'attribute vec3 q3; uniform float t, h; varying vec4 c; varying float big; void main(){ big = step(0.02, q3.y); float tw = 0.72 + 0.28 * sin(t * (0.7 + q3.x * 1.9) + q3.x * 40.0); c = vec4(mix(vec3(0.85, 0.9, 1.25), vec3(1.25, 1.05, 0.75), q3.z), tw); ' + PLACE + ' gl_PointSize = max(q3.y * h, 2.0) * mix(1.0, 0.8 + 0.4 * tw, big); }',
        fragmentShader: 'varying vec4 c; varying float big; void main(){ vec2 p = abs(gl_PointCoord - 0.5) * 2.0; float r = length(p), a = mix(smoothstep(1.0, 0.1, r), smoothstep(0.34, 0.0, r) + 0.9 * max(0.0, 1.0 - r) * smoothstep(0.10, 0.0, min(p.x, p.y)), big); gl_FragColor = vec4(c.rgb * a * c.a * 1.3, 1.0);' + END })));
      stars.frustumCulled = false; stars.renderOrder = -3; stars.onBeforeRender = function (R) { skyH.value = R.getDrawingBufferSize(size).y; };
      var mt = tex(canvas(256, 256, function (g) {
        var a = g.createRadialGradient(128, 128, 40, 128, 128, 126); g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); a.addColorStop(0, 'rgba(255,236,200,.75)'); a.addColorStop(0.18, 'rgba(210,190,240,.34)'); a.addColorStop(0.5, 'rgba(150,140,230,.12)'); a.addColorStop(1, 'rgba(120,120,220,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 256);
        g.beginPath(); g.arc(128, 128, 47, 0, TAU); g.fillStyle = '#fff3d2'; g.fill(); g.save(); g.clip(); [[112, 112, 17, 13], [142, 122, 14, 10], [124, 146, 20, 11], [154, 148, 8, 7], [98, 138, 8, 10], [136, 98, 9, 5]].forEach(function (m) { g.fillStyle = 'rgba(190,156,160,.5)'; g.beginPath(); g.ellipse(m[0], m[1], m[2], m[3], 0.4, 0, TAU); g.fill(); });
        for (k = 0; k < 9; k++) { g.strokeStyle = 'rgba(255,255,245,.6)'; g.fillStyle = 'rgba(180,160,170,.3)'; g.lineWidth = 1.2; g.beginPath(); g.arc(rr(90, 166), rr(90, 166), rr(2, 5), 0, TAU); g.fill(); g.stroke(); } g.restore();
      })), md = new THREE.Vector3(Math.sin(MOON[0]) * Math.cos(MOON[1]), Math.sin(MOON[1]), -Math.cos(MOON[0]) * Math.cos(MOON[1])), mg = new THREE.PlaneGeometry(6, 6); mg.lookAt(md.clone().negate()); mg.translate(md.x * 9, md.y * 9, md.z * 9);
      var moon = add(new THREE.Mesh(mg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, uniforms: { map: { value: mt } }, vertexShader: 'varying vec2 u; void main(){ u = uv; ' + PLACE + ' }', fragmentShader: 'uniform sampler2D map; varying vec2 u; void main(){ gl_FragColor = vec4(texture2D(map, u).rgb * vec3(1.0, 0.92, 0.80), smoothstep(0.190, 0.180, length(u - 0.5)));' + END }))); moon.frustumCulled = false; moon.renderOrder = -2;
      return function (t) { skyT.value = t % 6000; };
    }
    function tower() {
      var k, i, a, VY = 5.2, CUT = 3.6, BR = 0xe0a848, BR_D = 0xb07c36, PAINT = 0x3a48a8, X, Z; lampSpots = []; catSpot = [5.2, 0, HZ - 1.25, -2.75];
      // ---- columns all round, clockwise from the north-west corner; the bay in the south is left open for the balloon
      var EX = HX - 0.27, EZ = HZ - 0.27, C = [[-18.5, -EZ], [-11.8, -EZ], [-5.6, -EZ], [5.6, -EZ], [11.8, -EZ], [18.5, -EZ], [EX, -14.62]]; [-10, -5, 0, 5, 10, 14.62].forEach(function (z) { C.push([EX, z]); }); [18.5, 12.72, 8.2, 3.6, -3.6, -8.25, -12.75, -18.5].forEach(function (x) { C.push([x, EZ]); }); [14.62, 10, 5, 0, -5, -10, -14.62].forEach(function (z) { C.push([-EX, z]); });
      var CAP = starG(8, 0.3, 0.13, 0.09), NC = C.length;
      function bit(w, h, d, c) { return !FINE ? new THREE.BoxGeometry(w, h, d) : cbox(w, h, d, c); }
      function bar(b, col, p, r, w, h) { var d = Math.hypot(r[0] - p[0], r[1] - p[1], r[2] - p[2]); b.add(bit(w, h, d + w * 0.3, 0.03), col, mat4((p[0] + r[0]) / 2, (p[1] + r[1]) / 2, (p[2] + r[2]) / 2, -Math.asin((r[1] - p[1]) / d), Math.atan2(r[0] - p[0], r[2] - p[2]))); }
      C.forEach(function (c) {
        var x = c[0], z = c[1]; stone.add(bit(0.52, 0.34, 0.52, 0.05), STONE_D, mat4(x, 0.17, z)); stone.add(lathe([[0.25, 0.34], [0.26, 0.42], [0.19, 0.5], [0.17, 0.6], [0.145, VY - 0.7], [0.16, VY - 0.6], [0.3, VY - 0.2]], !FINE ? 10 : 12), STONE_L, mat4(x, 0, z)); stone.add(bit(0.66, 0.16, 0.66, 0.04), STONE, mat4(x, VY - 0.1, z));
        [0.62, VY - 0.72].forEach(function (y) { metal.add(!FINE ? cyl(0.2, 0.2, 0.05, 8, true) : torus(0.18, 0.026, 4, 9), GOLD, mat4(x, y, z, !FINE ? 0 : Math.PI / 2)); }); a = Math.atan2(-x / HX, -z / HZ); metal.add(CAP, GOLD, mat4(x + Math.sin(a) * 0.27, VY - 0.42, z + Math.cos(a) * 0.27, 0, a));
      });
      // ---- the dome: a rib from every column to the ring in the middle, and three hoops
      function at(c, u) { a = Math.atan2(c[0], c[1]); var ox = Math.sin(a) * 2.1, oz = Math.cos(a) * 2.1; return [ox + (c[0] - ox) * u, VY + (HY - VY - 0.15) * Math.sqrt(1 - u * u), oz + (c[1] - oz) * u]; }
      C.forEach(function (c, n) {
        var p = []; for (k = 0; k <= 9; k++) p.push(at(c, Math.cos(k / 9 * Math.PI / 2))); metal.add(tube(p, n % 2 ? 0.055 : 0.085, !FINE ? 9 : 24, !FINE ? (n % 2 ? 3 : 4) : 6), n % 2 ? BR_D : BR);
        var d = C[(n + 1) % NC], bay = c[0] === 3.6 && d[0] === -3.6; bar(stone, STONE, [c[0], VY + 0.06, c[1]], [d[0], VY + 0.06, d[1]], 0.3, 0.2); bar(metal, BR, [c[0], VY + 0.2, c[1]], [d[0], VY + 0.2, d[1]], 0.16, 0.07);
        [0.9, 0.66, 0.36].forEach(function (u, h) { var A = at(c, u), B = at(d, u); if (!bay || h) bar(metal, h === 1 ? BR : BR_D, A, B, 0.07, 0.07); metal.add(new THREE.OctahedronGeometry(h ? 0.11 : 0.15, 0), GOLD, mat4(A[0], A[1], A[2])); });
      });
      metal.add(torus(2.1, 0.12, 6, 28), BR, mat4(0, HY - 0.15, 0, Math.PI / 2)); metal.add(torus(1.2, 0.05, 4, 20), GOLD, mat4(0, HY - 0.15, 0, Math.PI / 2)); for (k = 0; k < 8; k++) { a = k / 8 * TAU; metal.add(bit(0.06, 0.06, 2.1, 0.01), BR_D, mat4(Math.sin(a) * 1.05, HY - 0.15, Math.cos(a) * 1.05, 0, a)); }
      // the great star lamp under the ring
      metal.add(cyl(0.02, 0.02, HY - 8.3, 4), BR_D, mat4(0, (HY + 8.3) / 2 - 0.1, 0)); (function () { var ic = new THREE.IcosahedronGeometry(0.3, 0), P = ic.attributes.position, v = new THREE.Vector3(), w = new THREE.Vector3(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), S1 = new THREE.Vector3(1, 1, 1); for (k = 0; k < P.count; k += 3) { v.set(0, 0, 0); for (i = 0; i < 3; i++) v.add(w.fromBufferAttribute(P, k + i)); v.divideScalar(3); Q.setFromUnitVectors(up, w.copy(v).normalize()); M.compose(v.add(w.multiplyScalar(0.28)).add(new THREE.Vector3(0, 7.6, 0)), Q, S1); lampB.add(new THREE.ConeGeometry(0.17, 0.62, 3), k % 2 ? 0xffc261 : 0xffa94a, M); } })(); glows.push([0, 7.6, 0, 1]); warm(0, 7, 0, 14, 10);
      // ---- the parapet
      function wallTo(p, r, plain) { // from p to r, the hall on the left hand
        var L = Math.hypot(r[0] - p[0], r[1] - p[1]), F = mat4((p[0] + r[0]) / 2, 0, (p[1] + r[1]) / 2, 0, Math.atan2(p[1] - r[1], r[0] - p[0])), n = Math.round(L / 2.2), PH = 0.98;
        var g = new THREE.PlaneGeometry(L, PH, Math.max(1, Math.round(L / 2)), 2), P = g.attributes.position, c = []; for (var k = 0; k < P.count; k++) { var s = 0.72 + 0.28 * smooth(-0.5, 0.1, P.getY(k)); c.push(s, s, s); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); wall.add(g, 0xffffff, F.clone().multiply(mat4(0, PH / 2, 0)));
        for (k = 0; k < n; k++) { var x = -L / 2 + (k + 0.5) * L / n; stone.add(slab(L / n - 0.02, 0.26, 0.16, 0.04), STONE_D, F.clone().multiply(mat4(x, 0.13, 0.04)), 0.06); stone.add(bit(L / n - 0.012, 0.13, plain ? 0.36 : 0.5, 0.04), STONE_L, F.clone().multiply(mat4(x, PH + 0.04, plain ? -0.19 : -0.1)), 0.04); if (!plain) metal.add(starG(8, 0.2, 0.09, 0.04), BR, F.clone().multiply(mat4(x, 0.6, 0.01))); }
      }
      var A = HX - CUT, B = HZ - CUT; wallTo([-A, -HZ], [A, -HZ]); wallTo([A, HZ], [-A, HZ]); wallTo([HX, -B], [HX, B], 1); wallTo([-HX, B], [-HX, -B], 1); wallTo([A, -HZ], [HX, -B]); wallTo([HX, B], [A, HZ]); wallTo([-A, HZ], [-HX, B]); wallTo([-HX, -B], [-A, -HZ]);
      [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (s) { [[20.6, 14.72], [19.35, 15.85], [18.45, 16.95]].forEach(function (c) { colliders.push({ minX: s[0] > 0 ? c[0] : -HX - 2, maxX: s[0] > 0 ? HX + 2 : -c[0], minZ: s[1] > 0 ? c[1] : -HZ - 2, maxZ: s[1] > 0 ? HZ + 2 : -c[1] }); }); });
      C.forEach(function (c) { if (Math.abs(c[1]) === EZ && Math.abs(c[0]) < 18) solid(c[0], c[1] + (c[1] > 0 ? 0.4 : -0.4), 0.52, 1.3); });
      for (k = 0; k < NS - 1; k++) [-1, 1].forEach(function (s) { solid(s * (HX + 0.3), (SHELF_Z[k] + SHELF_Z[k + 1]) / 2, 2.6, 1.7); });
      // ---- rails across the corners: star charts in the north, strings of little stars in the south
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (s, n) {
        var p = [s[0] * 18.5, 3.3, s[1] * EZ], r = [s[0] * EX, 3.3, s[1] * 14.62], yaw = Math.atan2(-s[0], -s[1]), F = mat4((p[0] + r[0]) / 2, 0, (p[2] + r[2]) / 2, 0, yaw); bar(metal, BR, p, r, 0.05, 0.05);
        if (s[1] < 0) { var c = new THREE.PlaneGeometry(1.7, 1.75, 8, 3), P = c.attributes.position; for (k = 0; k < P.count; k++) P.setZ(k, 0.05 * Math.sin(P.getX(k) * 4 + n)); c.computeVertexNormals(); cloth.add(c, n ? 0x34468f : 0x5a3a8c, F.clone().multiply(mat4(0, 2.38, 0.02))); [3.24, 1.5].forEach(function (y) { metal.add(cyl(0.035, 0.035, 1.86, 6), GOLD, F.clone().multiply(mat4(0, y, 0.03, 0, 0, Math.PI / 2))); });
          for (k = 0; k < 3; k++) cloth.add(new THREE.RingGeometry(0.62 - k * 0.2, 0.635 - k * 0.2, 24), 0xf0c870, F.clone().multiply(mat4(0, 2.4, 0.085))); for (k = 0; k < 13; k++) cloth.add(starG(4, k % 4 ? 0.05 : 0.1, k % 4 ? 0.018 : 0.036, 0.01), 0xffe6a8, F.clone().multiply(mat4(Math.sin(k * 2.4) * (0.12 + k * 0.05), 2.4 + Math.cos(k * 2.4) * (0.12 + k * 0.05), 0.09))); }
        else for (k = 0; k < 7; k++) { var l = 0.3 + 0.22 * (k * 5 % 4), x = (k - 3) * 0.5; metal.add(cyl(0.006, 0.006, l, 3), BR_D, F.clone().multiply(mat4(x, 3.3 - l / 2, 0))); [0, Math.PI].forEach(function (o) { metal.add(starG(5, 0.12, 0.05, 0.035), GOLD, F.clone().multiply(mat4(x, 3.2 - l, 0, 0, o))); }); }
      });
      // ---- brackets for the 24 sleeping stars: a spot is the middle of a star, its hook is 0.46 higher. Each six is one open line, for the threads of light
      function hook(x, z, X, Z, y) { var h = y + 0.46, dx = X - x, dz = Z - z; metal.add(tube([[x, h - 0.12, z], [x + dx * 0.3, h + 0.16, z + dz * 0.3], [x + dx * 0.8, h + 0.17, z + dz * 0.8], [X, h, Z]], 0.022, !FINE ? 6 : 10, 4), BR); lampSpots.push([X, y, Z]); }
      [-14.62, -10, -5, 0, 5, 10].forEach(function (z, n) { hook(-EX, z, 1 - HX + 0.05, n ? z : z - 0.3, n % 2 ? 1.95 : 2.15); }); // along the western shelves
      [-10, -5, 0, 5, 10, 14.62].forEach(function (z, n) { hook(EX, z, HX - 1.05, n < 5 ? z : z + 0.3, n % 2 ? 1.95 : 2.15); }); // and the eastern ones
      for (k = 0; k < 6; k++) { a = (k + 0.5) * TAU / 6; X = Math.sin(a) * 4.75; Z = Math.cos(a) * 4.75; metal.add(lathe([[0.15, 0], [0.13, 0.05], [0.04, 0.12], [0.028, 0.2], [0.028, 1.9]], 8), BR, mat4(X, 0, Z)); metal.add(ball(0.055, 6, 5), GOLD, mat4(X, 1.93, Z)); hook(X, Z, X * 4.2 / 4.75, Z * 4.2 / 4.75, 1.42); solid(X, Z, 0.26, 0.26); } // round the orrery
      [[-12.75, 0.74, 2.2], [-8.25, 0.6, 2.1], [-3.6, 0.74, 2.2], [3.6, 0.66, 2.1], [8.2, 0.76, 2.2], [12.72, 0.68, 2.12]].forEach(function (c) { var p = at([c[0], EZ], c[1]); metal.add(cyl(0.011, 0.011, p[1] - c[2] - 0.46, 3), BR_D, mat4(p[0], (p[1] + c[2] + 0.46) / 2, p[2])); lampSpots.push([p[0], c[2], p[2]]); }); // a garland over the way to the chests, hung from the ribs
      // ---- Morgó's place: a low round dais, a heap of star-patterned cushions, and a great star dial behind him
      var DZ = -HZ + 1.3; [[4.25, 0.2, STONE_D], [3.85, 0.19, STONE_L]].forEach(function (d, n) { var g = cyl(d[0], d[0], d[1], 36), P = g.attributes.position; for (k = 0; k < P.count; k++) P.setZ(k, Math.max(P.getZ(k), -1.28)); stone.add(g, d[2], mat4(0, n * 0.2 + d[1] / 2, DZ)); });
      for (k = 0; k < 13; k++) { a = (k / 12 - 0.5) * 2.7; metal.add(starG(4, 0.09, 0.04, 0.03), GOLD, mat4(Math.sin(a) * 4.255, 0.1, DZ + Math.cos(a) * 4.255, 0, a)); }
      colliders.push({ minX: -4.4, maxX: 4.4, minZ: -HZ - 2, maxZ: DZ + 1.2 }, { minX: -3.6, maxX: 3.6, minZ: -HZ - 2, maxZ: DZ + 2.6 }, { minX: -2.4, maxX: 2.4, minZ: -HZ - 2, maxZ: DZ + 3.75 });
      function pillow(x, y, z, yaw, tilt, w, d, h, col, st) {
        var g = new THREE.SphereGeometry(1, !FINE ? 14 : 24, !FINE ? 7 : 11), P = g.attributes.position, c = []; for (var k = 0; k < P.count; k++) { var px = P.getX(k), pz = P.getZ(k), f = Math.hypot(px, pz) || 1e-5, an = Math.atan2(pz, px), e = Math.pow(f, 0.6) / f / Math.pow(Math.pow(Math.abs(Math.cos(an)), 3.4) + Math.pow(Math.abs(Math.sin(an)), 3.4), 1 / 3.4); P.setXYZ(k, px * e, Math.sign(P.getY(k)) * Math.pow(Math.abs(P.getY(k)), 0.8), pz * e); var s = 0.82 + 0.18 * P.getY(k); c.push(s, s, s); }
        g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); var F = mat4(x, y, z, tilt, yaw); cloth.add(g, col, F.clone().multiply(mat4(0, 0, 0, 0, 0, 0, w, h, d)));
        [[0, 0, 1], [0.55, 0.5, 0.5], [-0.55, -0.48, 0.5], [0.52, -0.52, 0.36], [-0.5, 0.52, 0.36]].forEach(function (t) { cloth.add(starG(5, 0.24 * t[2], 0.1 * t[2], 0.012), st, F.clone().multiply(mat4(t[0] * w, h * (1 - 0.22 * (t[0] * t[0] + t[1] * t[1])) + 0.008, t[1] * d, -Math.PI / 2 + t[1] * 0.16, t[0]))); }); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (t) { metal.add(ball(0.045, 5, 4), GOLD, F.clone().multiply(mat4(t[0] * w * 0.86, 0, t[1] * d * 0.86))); });
      }
      var PC = [0x5a3f9c, 0xd9a24a, 0x2f7f8c, 0xb8557e, 0x3a56b0, 0x8a5ab8], z0 = -HZ + 2;
      [[-2.9, 0.55, 0.55, 0.5, 0.1], [-1.5, 0.53, 1.35, 0.15, 0.2], [0.1, 0.52, 1.55, -0.1, 0.22], [1.65, 0.53, 1.3, -0.3, 0.18], [3, 0.55, 0.5, -0.6, 0.1], [-2.6, 0.6, -0.7, 1.2, 0], [2.6, 0.6, -0.7, -1.1, 0], [-3.35, 0.82, -0.25, 0.9, 0.2], [3.3, 0.8, -0.3, -0.7, 0.2]].forEach(function (p, n) { pillow(p[0], p[1], z0 + p[2], p[3], p[4], 0.78, 0.62, 0.2, PC[n % 6], n % 6 === 1 ? 0x5a3f9c : 0xffe2a0); });
      var DY = 3.35, D = -HZ + 0.32; metal.add(torus(2.95, 0.085, !FINE ? 4 : 6, 44), BR, mat4(0, DY, D)); metal.add(torus(2.5, 0.035, 3, 36), GOLD, mat4(0, DY, D)); metal.add(torus(1.55, 0.03, 3, 28), BR, mat4(0.35, DY + 0.4, D)); for (k = 0; k < 24; k++) { a = k / 24 * TAU; metal.add(bit(k % 2 ? 0.035 : 0.06, k % 2 ? 0.2 : 0.4, 0.04, 0.01), BR, mat4(Math.sin(a) * 2.72, DY + Math.cos(a) * 2.72, D, 0, 0, -a)); }
      for (k = 0; k < 8; k++) { a = k / 8 * TAU; metal.add(starG(4, k % 2 ? 0.2 : 0.34, 0.09, 0.07), GOLD, mat4(Math.sin(a) * 2.97, DY + Math.cos(a) * 2.97, D + 0.07, 0, 0, -a)); } [-1, 1].forEach(function (s) { bar(metal, BR_D, [s * 2.3, DY - 1.85, D], [s * 2.9, 0.1, D], 0.1, 0.1); }); warm(0, 3.6, -HZ + 4, 7, 6);
      // ---- the orrery
      solid(0, 0, 5, 2.6); solid(0, 0, 2.6, 5); solid(0, 0, 4.1, 4.1); var OS = !FINE ? 24 : 40;
      stone.add(cyl(2.42, 2.48, 0.16, OS), STONE_D, mat4(0, 0.08, 0)); stone.add(cyl(2.08, 2.12, 0.18, OS), STONE, mat4(0, 0.25, 0)); stone.add(cyl(0.46, 0.62, 0.42, 8), STONE_L, mat4(0, 0.55, 0)); stone.add(cyl(0.64, 0.5, 0.14, 8), STONE, mat4(0, 0.83, 0));
      metal.add(torus(2.42, 0.035, 4, OS), GOLD, mat4(0, 0.16, 0, Math.PI / 2)); [0.8, 1.42].forEach(function (r) { metal.add(new THREE.RingGeometry(r, r + 0.05, OS), GOLD, mat4(0, 0.346, 0, -Math.PI / 2)); }); for (k = 0; k < 16; k++) { a = (k + 0.5) / 16 * TAU; metal.add(starG(4, k % 2 ? 0.1 : 0.2, 0.05, 0.03), GOLD, mat4(Math.sin(a) * 1.13, 0.343, Math.cos(a) * 1.13, -Math.PI / 2, a + Math.PI)); }
      metal.add(lathe([[0.52, 0.9], [0.56, 0.94], [0.5, 0.99], [0.12, 1.02], [0.06, 1.1], [0.05, 1.42]], 16), BR); metal.add(cyl(0.36, 0.36, 0.03, 16), GOLD, mat4(0, 1.0, 0)); [1.98, 1.86].forEach(function (r) { metal.add(torus(r, 0.028, 3, OS), BR, mat4(0, 0.98, 0, Math.PI / 2)); });
      metal.add(new THREE.RingGeometry(1.86, 1.98, OS), BR_D, mat4(0, 0.985, 0, -Math.PI / 2)); for (k = 0; k < 12; k++) { a = k / 12 * TAU; metal.add(starG(4, 0.085, 0.03, 0.02), GOLD, mat4(Math.sin(a) * 1.92, 0.99, Math.cos(a) * 1.92, -Math.PI / 2, a)); if (k % 2) continue; metal.add(cyl(0.022, 0.03, 0.64, 6), BR, mat4(Math.sin(a) * 1.92, 0.66, Math.cos(a) * 1.92)); [0.38, 0.66].forEach(function (y) { metal.add(ball(0.05, 6, 4), GOLD, mat4(Math.sin(a) * 1.92, y, Math.cos(a) * 1.92)); }); }
      lampB.add(ball(0.3, 14, 10), 0xff9428, mat4(0, 1.62, 0)); warm(0, 1.9, 0, 5, 5);
      var mOr = std({ vertexColors: true, roughness: 0.34, metalness: 0.45 }), turn = []; [[0.66, 1.42, 0.095, 0xd8c4e8, 0.5, 0.4], [0.94, 1.28, 0.15, 0xf6b24a, 0.34, 2.2], [1.24, 1.38, 0.17, 0x3f9ae0, 0.25, 4.0], [1.52, 1.24, 0.13, 0xe85a3c, 0.18, 5.4], [1.7, 1.42, 0.23, 0xe89ac0, 0.11, 1.2]].forEach(function (p, n) {
        var b = new Batch('grain'), h = 1.02 + n * 0.012; b.add(cbox(p[0], 0.022, 0.05, 0.008), BR, mat4(p[0] / 2, h, 0)); b.add(cyl(0.014, 0.014, p[1] - h, 5), GOLD, mat4(p[0], (p[1] + h) / 2, 0)); b.add(ball(p[2], 14, 10), p[3], mat4(p[0], p[1] + p[2] * 0.8, 0)); b.add(ball(0.05, 6, 4), BR_D, mat4(-0.16, h, 0));
        if (n === 4) b.add(new THREE.RingGeometry(0.27, 0.38, 26), 0xf4dca0, mat4(p[0], p[1] + 0.17, 0, -Math.PI / 2 + 0.35)).add(new THREE.RingGeometry(0.27, 0.38, 26), 0xf4dca0, mat4(p[0], p[1] + 0.169, 0, Math.PI / 2 + 0.35)); if (n === 2) b.add(ball(0.04, 8, 6), 0xf6f0dc, mat4(p[0] + 0.2, p[1] + 0.2, 0.06)).add(cyl(0.006, 0.006, 0.2, 3), GOLD, mat4(p[0] + 0.1, p[1] + 0.1, 0.03, 0, 0, 0.95));
        if (!n) b.add(torus(0.56, 0.018, 4, 30), BR, mat4(0, 1.62, 0, 1.15)).add(torus(0.5, 0.014, 4, 30), GOLD, mat4(0, 1.62, 0, 0.25)); var m = b.mesh(mOr, !n); m.rotation.y = p[5]; add(m); turn.push([m, p[4]]);
      });
      // ---- the inlaid star map
      rugC2 = canvas(1024, 1024, function (g) { starMap(g, null, 1); }); mosaicT = tex(rugC2); rug = 1; var mg = new THREE.RingGeometry(0.6, 6.3, 48, 4).rotateX(-Math.PI / 2).translate(0, 0.008, 0), mu = mg.attributes.uv; bake(mg); for (k = 0; k < mu.count; k++) mu.setXY(k, 0.5 + (mu.getX(k) - 0.5) * 0.998, 0.5 + (mu.getY(k) - 0.5) * 0.998);
      later.map = [mg, mosaicT]; // baked once all lights are known
      // ---- the great telescope, looking at the moon; star dust trickles out of its eyepiece into a bowl
      var TX = 9.4, TZ = -15.35, TY = 2.75, T = mat4(TX, TY, TZ, 0.56, -0.12), Q = new THREE.Vector3(); function tubeOn(b, g, c) { b.add(g.rotateX(-Math.PI / 2), c, T); }
      tubeOn(metal, lathe([[0.28, -1.5], [0.33, 0.35], [0.41, 0.45], [0.44, 2.15]], 20), PAINT); tubeOn(metal, lathe([[0.001, -2.3], [0.13, -2.3], [0.15, -2.24], [0.1, -2.18], [0.1, -1.95], [0.17, -1.92], [0.17, -1.66], [0.31, -1.56], [0.31, -1.44], [0.29, -1.42]], 16), BR); [[-0.55, 0.31], [0.4, 0.42], [1.2, 0.44]].forEach(function (r) { tubeOn(metal, new THREE.CylinderGeometry(r[1], r[1], 0.12, 20, 1, true).translate(0, r[0], 0), GOLD); }); tubeOn(metal, lathe([[0.45, 2.1], [0.53, 2.16], [0.55, 2.5], [0.5, 2.5], [0.47, 2.2], [0.001, 2.2]], 20), BR); tubeOn(metal, starG(8, 0.3, 0.12, 0.05).rotateX(-Math.PI / 2).translate(0, -1.0, 0), GOLD);
      metal.add(cyl(0.035, 0.045, 1.5, 7), BR, T.clone().multiply(mat4(0.02, 0.44, 0.75, Math.PI / 2))); [0.2, 1.25].forEach(function (z) { metal.add(bit(0.04, 0.18, 0.05, 0.01), BR_D, T.clone().multiply(mat4(0.02, 0.36, z))); }); // the finder
      stone.add(cyl(1.0, 1.08, 0.24, 8), STONE_D, mat4(TX, 0.12, TZ, 0, 0.39)); stone.add(cyl(0.78, 0.84, 0.2, 8), STONE_L, mat4(TX, 0.34, TZ, 0, 0.39)); metal.add(lathe([[0.5, 0.44], [0.46, 0.56], [0.24, 0.7], [0.19, 1.5], [0.26, 1.66], [0.34, 1.72], [0.34, 1.84]], 14), BR, mat4(TX, 0, TZ)); metal.add(bit(1.14, 0.16, 0.34, 0.04), BR_D, mat4(TX, 1.9, TZ, 0, -0.12));
      [-1, 1].forEach(function (s) { var F = mat4(TX, 0, TZ, 0, -0.12); metal.add(bit(0.12, 1.15, 0.28, 0.03), BR, F.clone().multiply(mat4(s * 0.53, 2.42, 0))); metal.add(cyl(0.2, 0.2, 0.1, 12), GOLD, F.clone().multiply(mat4(s * 0.62, TY, 0, 0, 0, Math.PI / 2))); }); var W = mat4(TX, 0, TZ, 0, -0.12).multiply(mat4(-0.72, TY, 0, 0, Math.PI / 2)); metal.add(torus(0.44, 0.04, 5, 24), GOLD, W); for (k = 0; k < 6; k++) metal.add(bit(0.03, 0.84, 0.03, 0.005), BR_D, W.clone().multiply(mat4(0, 0, 0, 0, 0, k * Math.PI / 6)));
      Q.set(0, 0, 2.28).applyMatrix4(T); var bx = Q.x, bz = Q.z + 0.12; metal.add(lathe([[0.26, 0], [0.24, 0.05], [0.07, 0.12], [0.05, 0.5], [0.09, 0.56], [0.06, 0.62], [0.2, 0.7], [0.38, 0.86], [0.4, 0.92], [0.37, 0.92], [0.3, 0.84]], 18), GOLD, mat4(bx, 0, bz)); lampB.add(ball(1, 14, 5), 0x5a9cff, mat4(bx, 0.83, bz, 0, 0, 0, 0.34, 0.13, 0.34)); for (k = 0; k < 7; k++) lampB.add(new THREE.OctahedronGeometry(0.045, 0), k % 2 ? 0xd8f4ff : 0xffe6a0, mat4(bx + Math.sin(k * 2.4) * 0.2, 0.93 + 0.02 * (k % 3), bz + Math.cos(k * 2.4) * 0.2, k, k));
      sourceBox = new THREE.Box3(new THREE.Vector3(bx - 0.5, 0.4, bz - 0.45), new THREE.Vector3(bx + 0.5, 1.55, bz + 0.5)); LB.push([bx, 1.3, bz + 0.3, 0.5, 0.7, 1.6, 16]); solid(TX, TZ, 2, 2); solid(bx, (bz + TZ) / 2 + 0.2, 0.9, Math.abs(bz - TZ) + 0.5);
      // ---- globes, books, charts
      function globe(x, y, z, r, col) { cloth.add(ball(r, !FINE ? 16 : 22, !FINE ? 10 : 14), col, mat4(x, y, z, 0.41)); for (var k = 0; k < 44; k++) { var u = 1 - (k + 0.5) / 22, h = Math.sqrt(1 - u * u), a = k * 2.4; cloth.add(starG(k % 4 ? 4 : 5, r * (k % 4 ? 0.07 : 0.13), r * (k % 4 ? 0.026 : 0.055), 0.005), 0xffe2a0, mat4(x + Math.sin(a) * h * r * 1.006, y + u * r * 1.006, z + Math.cos(a) * h * r * 1.006, -Math.asin(u), a)); } metal.add(torus(r * 1.12, r * 0.035, !FINE ? 3 : 4, !FINE ? 22 : 30), GOLD, mat4(x, y, z, 0, 0.5)); metal.add(torus(r * 1.2, r * 0.05, !FINE ? 3 : 4, !FINE ? 22 : 30), BR, mat4(x, y, z, Math.PI / 2)); metal.add(cyl(r * 0.03, r * 0.03, r * 2.5, 5), BR, mat4(x, y, z, 0, 0.5, 0.41)); }
      function books(x, y, z, n, yaw) { for (var k = 0; k < n; k++) { var h = 0.07 + 0.03 * (k * 7 % 3), w = 0.46 - 0.05 * (k * 5 % 3), F = mat4(x + 0.03 * (k % 3 - 1), y + h / 2, z, 0, yaw + 0.5 * Math.sin(k * 2.7)); wood.add(slab(w, 0.32, h, 0.012).rotateX(-Math.PI / 2), [0x9c3f5e, 0x2f6f8c, 0xc89040, 0x5a4aa8, 0x3f8068][(k * 3 + n) % 5], F); wood.add(slab(w - 0.03, h - 0.03, 0.335, 0.004), 0xf6e8c8, F.clone().multiply(mat4(0.02, 0, 0))); y += h; } return y; }
      function charts(x, z, n, r) { wood.add(lathe([[0.001, 0.02], [r * 0.82, 0], [r, 0.5], [r * 1.06, 0.52], [r * 0.94, 0.5], [r * 0.8, 0.1]], 12), 0xb08850, mat4(x, 0, z)); [0.14, 0.4].forEach(function (y) { metal.add(torus(r * (0.86 + y * 0.3), 0.018, 4, 14), BR, mat4(x, y, z, Math.PI / 2)); }); for (var k = 0; k < n; k++) { var a = k * 2.4, d = r * 0.6 * Math.sqrt(k / n), l = 0.95 + 0.12 * (k * 3 % 4), F = mat4(x + Math.sin(a) * d, 0.12 + l / 2, z + Math.cos(a) * d, 0.22 * Math.cos(a), 0, -0.22 * Math.sin(a)); cloth.add(cyl(0.05, 0.05, l, 8), [0xf6ead0, 0xe6d3a8, 0xdfe4f6][k % 3], F); cloth.add(cyl(0.054, 0.054, 0.05, 8), [0xb8455e, 0x3f6fb8, 0xd9a24a][k % 3], F.clone().multiply(mat4(0, 0.1, 0))); } }
      X = -9.3; Z = -15.7; stone.add(cyl(0.62, 0.7, 0.2, 8), STONE_D, mat4(X, 0.1, Z)); wood.add(lathe([[0.42, 0.2], [0.36, 0.28], [0.1, 0.36], [0.09, 0.5], [0.16, 0.58]], 12), 0x4a3f8c, mat4(X, 0, Z)); for (k = 0; k < 4; k++) metal.add(tube([[0.1, 0.5, 0], [0.7, 0.66, 0], [1.02, 1.0, 0], [1.0, 1.42, 0]], 0.035, 8, 5), BR, mat4(X, 0, Z, 0, k * Math.PI / 2 + 0.4)); globe(X, 1.42, Z, 0.82, 0x5268cc); solid(X, Z, 2, 2);
      charts(-7.35, -17.05, 7, 0.27); solid(-7.35, -17.05, 0.6, 0.7); books(12.9, 0, -17.2, 6, 0.3); books(13.5, 0, -17.35, 3, -0.4); solid(13.2, -17.4, 1.3, 0.9); candleGroup(13.5, 0.25, -17.3, 2, 0.9); globe(15.1, 0.62, -17.1, 0.36, 0x7a3f78); metal.add(lathe([[0.24, 0], [0.2, 0.05], [0.05, 0.12], [0.05, 0.2]], 10), BR, mat4(15.1, 0, -17.1)); solid(15.1, -17.2, 0.9, 1);
      wood.add(cbox(1.25, 0.62, 0.8, 0.05), 0x4a3f8c, mat4(-14.6, 0.33, -17.25, 0, 0.08)); [-0.4, 0.4].forEach(function (x) { metal.add(bit(0.09, 0.66, 0.84, 0.02), BR, mat4(-14.6 + x, 0.34, -17.25 - x * 0.08, 0, 0.08)); }); candleGroup(-14.95, books(-14.95, 0.65, -17.25, 2, 0.2), -17.25, 1, 0.9); books(-14.3, 0.65, -17.25, 4, -0.3); solid(-14.6, -17.3, 1.5, 1); charts(-13.35, -17.3, 5, 0.24); solid(-13.35, -17.35, 0.56, 0.7);
      charts(-19.7, 16.1, 8, 0.32); books(-20.45, 0, 15.5, 6, 0.8); books(-19.1, 0, 16.75, 4, 0.1); wood.add(cbox(1.1, 0.6, 0.75, 0.05), 0x4a3f8c, mat4(19.75, 0.32, 16.1, 0, -0.79)); metal.add(bit(1.14, 0.08, 0.79, 0.02), BR, mat4(19.75, 0.5, 16.1, 0, -0.79)); globe(19.75, 1.06, 16.1, 0.36, 0x2f7f8c); metal.add(cyl(0.16, 0.2, 0.08, 8), BR, mat4(19.75, 0.65, 16.1)); [-1, 1].forEach(function (s) { colliders.push({ minX: s > 0 ? 18.75 : -HX - 2, maxX: s > 0 ? HX + 2 : -18.75, minZ: 15.15, maxZ: HZ + 2 }); });
      // ---- lanterns over the aisles hang from the middle hoop
      [[-1, -10], [-1, 0], [-1, 10], [1, -10], [1, 0], [1, 10]].map(function (p) { return at([p[0] * EX, p[1]], 0.66); }).concat([at([-5.6, -EZ], 0.66), at([5.6, -EZ], 0.66), at([-8.25, EZ], 0.66), at([8.2, EZ], 0.66)]).forEach(function (p) { lantern(p[0], 4.75, p[2], p[1], 8); });
      // ---- moonbeams (computers only), fireflies and star dust
      [[-13, -6], [-3, -9], [9, -4], [14, 6], [-8, 7]].forEach(function (p) { shaftFrom(mat4(p[0], 0, p[1], 0, -0.9, 0), 10, 2.6, 2.4, 5, 9.99, 0xa9b4ff); });
      var MN = !FINE ? 70 : 150, mp = [], mq = []; for (k = 0; k < MN; k++) { mp.push(rr(-20, 20), rr(0.5, k % 3 ? 5 : 2.4), rr(-16, 16)); mq.push(rnd(), k % 3 ? 0.05 : 0.09, k % 3 ? 0.7 : 1.3, k % 3 ? 1 : 0); }
      for (k = 0; k < 12; k++) { mp.push(bx + rr(-0.05, 0.05), Q.y - 0.05, bz - 0.1 + rr(-0.05, 0.05)); mq.push(k / 12, 0.075, 0, 2); } mp.push(bx, 1.02, bz, 0, 7.6, 0, 0, 1.62, 0); mq.push(0, 1.7, 0, 3, 0, 3.4, 0, 4, 0, 1.25, 0, 4);
      var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(mp, 3)); pg.setAttribute('q4', new THREE.Float32BufferAttribute(mq, 4)); var sky = nightSky(), ph = { value: 400 }, sz = new THREE.Vector2();
      var motes = add(new THREE.Points(pg, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: false, blending: THREE.AdditiveBlending, uniforms: { t: skyT, h: ph, map: { value: glowT } },
        vertexShader: 'attribute vec4 q4; uniform float t, h; varying vec3 c; void main(){ float s = q4.x * 40.0, k = q4.w; vec3 p = position + q4.z * vec3(sin(t * 0.23 + s), 0.5 * sin(t * 0.41 + s * 1.7), cos(t * 0.19 + s * 1.3)); float f = fract(t * 0.42 + q4.x), a = 0.55 + 0.45 * sin(t * (0.9 + q4.x) + s); c = vec3(1.0, 0.72, 0.26) * a * 1.3; if (k > 0.5) c = vec3(0.62, 0.74, 1.2) * a * 0.8; if (k > 1.5) { p.y -= f * 0.62; c = vec3(0.6, 0.95, 1.5) * (1.0 - f * 0.5) * 1.3; } if (k > 2.5) c = vec3(0.20, 0.32, 0.8) * (0.8 + 0.12 * sin(t * 1.7)); if (k > 3.5) c = vec3(0.75, 0.42, 0.13) * (0.62 + 0.04 * sin(t * 2.3)); vec4 m = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * m; gl_PointSize = min(q4.y * h * projectionMatrix[1][1] * 0.5 / max(-m.z, 0.1), 400.0); }',
        fragmentShader: 'uniform sampler2D map; varying vec3 c; void main(){ gl_FragColor = vec4(c * texture2D(map, gl_PointCoord).a, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }))); motes.frustumCulled = false; motes.renderOrder = 6; motes.onBeforeRender = function (R) { ph.value = R.getDrawingBufferSize(sz).y; };
      alive = function (dt, t) { sky(t); for (var k = 0; k < turn.length; k++) turn[k][0].rotation.y = (turn[k][0].rotation.y + dt * turn[k][1]) % TAU; };
    }
    function mosaic(g, pal) { // rings of small tiles around a sun
      var W = g.canvas.width, c = W / 2, n = 0; g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, W, W);
      for (var r = c - 6; r > c * 0.2; r -= W / 44) { var m = Math.floor(TAU * r / (W / 44)), ringI = Math.floor((c - r) / (W / 44)), band = ringI < 2 ? 3 : ringI < 3 ? 1 : ringI > 13 ? 3 : -1; for (var k = 0; k < m; k++) { var a = k / m * TAU, wave = Math.sin(a * 12) * 3 + 8; g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = band >= 0 ? pal[band] : Math.abs(ringI - wave) < 1.6 ? pal[4] : ringI < wave ? pal[0] : (n++ % 5 ? '#efe6d0' : pal[2]); g.globalAlpha = 0.82 + 0.18 * ((k * 7 + ringI * 3) % 5) / 4; g.fillRect(r - W / 48, -W / 96, W / 52, W / 52); g.restore(); } }
    }

    /* ---- windows: one atlas (left = rose, right = lancet) */
    var winT = tex(AQ ? AQ.panes() : canvas(768, 512, function (g) {
      if (GO) return GO.windows(g);
      function sky(x, y, w, h) { var a = g.createLinearGradient(0, y, 0, y + h); (PT ? [[0, '#8a6fc8'], [0.3, '#e58aa0'], [0.6, '#ffab5a'], [1, '#ffd98a']] : [[0, '#2f5fb0'], [0.6, '#5b9ad8'], [1, '#9fd4ee']]).forEach(function (s) { a.addColorStop(s[0], s[1]); }); g.fillStyle = a; g.fillRect(x, y, w, h); }
      sky(0, 0, 768, 512); g.save(); g.translate(256, 256);
      var cols = PT ? ['#ffb347', '#f0793c', '#2fb3a8', '#7a68d0'] : ['#f0a63c', '#d8573a', '#3f9c98', '#4d79c8'];
      for (var k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); g.fillStyle = cols[k % 4]; g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(74, -150, 48, -238, 0, -238); g.bezierCurveTo(-48, -238, -74, -150, 0, -92); g.fill(); g.lineWidth = 9; g.strokeStyle = '#101a24'; g.stroke(); g.restore(); }
      g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(0, 0, 86, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = '#101a24'; g.stroke();
      g.fillStyle = '#e2703a'; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(14, -26, 46, -14, 34, 26); g.bezierCurveTo(26, 56, -26, 56, -34, 26); g.bezierCurveTo(-40, 4, -20, 0, -18, -20); g.bezierCurveTo(-8, -14, 0, -30, 0, -62); g.fill();
      g.fillStyle = '#ffd050'; g.beginPath(); g.moveTo(2, -14); g.bezierCurveTo(12, 8, 22, 14, 14, 32); g.bezierCurveTo(8, 44, -12, 44, -16, 28); g.bezierCurveTo(-18, 12, 0, 8, 2, -14); g.fill();
      g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.lineWidth = 18; g.stroke(); g.restore();
      g.save(); g.beginPath(); g.rect(512, 0, 256, 512); g.clip(); 
      if (PT) { for (k = 0; k < 90; k++) PT.dab(g, 512 + rnd() * 256, rnd() * 512, rr(60, 150), rr(10, 26), rr(-0.15, 0.05), rr(14, 46), 90, rr(62, 82), 0.35); var low0 = g.createRadialGradient(640, 330, 20, 640, 330, 170); low0.addColorStop(0, '#fffbe0'); low0.addColorStop(0.3, 'rgba(255,236,160,.9)'); low0.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = low0; g.fillRect(512, 0, 256, 512); } // the low sun
      else { g.fillStyle = '#fdf3c8'; g.beginPath(); g.arc(668, 130, 34, 0, TAU); g.fill(); }
      for (k = 0; k < (PT ? 0 : 26); k++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(512 + rnd() * 256, rnd() * 330, 4, 4); }
      g.strokeStyle = PT ? '#5a3358' : '#101a24'; g.lineWidth = PT ? 6 : 7; for (k = -8; k < 14; k++) { g.beginPath(); g.moveTo(512 + k * 64, 0); g.lineTo(512 + k * 64 + 340, 512); g.moveTo(512 + k * 64, 0); g.lineTo(512 + k * 64 - 340, 512); g.stroke(); }
      g.fillStyle = 'rgba(240,166,60,.75)'; g.fillRect(512, 470, 256, 42); g.lineWidth = 14; g.strokeRect(512, 0, 256, 512); g.restore();
    }));
    var win = new Batch('keep'), shaft = new Batch('keep'), sg = new THREE.CircleGeometry(1.25, 36), su = sg.attributes.uv;
    for (i = 0; i < su.count; i++) su.setX(i, su.getX(i) * 2 / 3);
    function lancet() {
      var s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.5, 1.15); s.quadraticCurveTo(0.48, 1.6, 0, 1.95); s.quadraticCurveTo(-0.48, 1.6, -0.5, 1.15);
      var g = new THREE.ShapeGeometry(s, 8), p = g.attributes.position, u = g.attributes.uv; for (var k = 0; k < p.count; k++) u.setXY(k, 0.67 + (p.getX(k) + 0.5) * 0.325, p.getY(k) / 1.95); return g;
    }
    var lg = lancet(), shaftDir = new THREE.Vector3();
    var beamsL = [];
    function shaftFrom(F, y, w, h, reach, drop, tint) { // soft crossed light sheets, plus a pool on the floor
      if (GO) { var p0 = new THREE.Vector3(0, y, 0.6).applyMatrix4(F); LB.push([p0.x, p0.y, p0.z, 1.6, 1.25, 0.6, 9]); return; } // it has its own sheets, see below
      [[-0.32, 1], [0, 1.25], [0.32, 1]].forEach(function (o) {
        var g = new THREE.BufferGeometry(), x = o[0] * w, hw = w * 0.42;
        g.setAttribute('position', new THREE.Float32BufferAttribute([x - hw, y + h / 2, 0.1, x + hw, y + h / 2, 0.1, x * 1.5 - hw * 1.5, y - drop, reach, x * 1.5 + hw * 1.5, y - drop, reach], 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); shaft.add(g, PT ? 0xffa45c : tint || 0x8fc0ff, F);
      });
      var a = new THREE.Vector3(0, y, 0.2).applyMatrix4(F), b = new THREE.Vector3(0, y - drop, reach).applyMatrix4(F); beamsL.push([a, b, w]);
      if (PT) return; LB.push(tint ? [b.x, 0.9, b.z - 0.8, 1.5, 1.2, 0.8, 9] : [b.x, 0.9, b.z, 0.55, 1.15, 2.1, 9]); LB.push([a.x, a.y, a.z + (F.elements[10] > 0.5 ? 0.3 : 0), 0.6, 1.1, 1.9, 9]);
    }
    function windowAt(x, z, ry, y) {
      var F = mat4(x, y, z, 0, ry, 0, 1.3), F0 = mat4(x, 0, z, 0, ry, 0); y = 0; win.add(lg, 0xffffff, F.clone().multiply(mat4(0, y, 0.03)));
      [-1, 1].forEach(function (s) { for (var k = 0; k < 3; k++) stone.add(slab(0.24, 0.4, 0.26, 0.04), STONE, F.clone().multiply(mat4(s * 0.6, y + 0.18 + k * 0.41, 0.06)), 0.12); for (k = 0; k < 4; k++) { var a = 0.2 + k * 0.28; stone.add(slab(0.24, 0.36, 0.26, 0.04), k === 3 ? STONE_L : STONE, F.clone().multiply(mat4(s * (0.62 - k * k * 0.05 - 0.03 * k), y + 1.38 + k * 0.23, 0.06, 0, 0, s * a)), 0.12); } });
      stone.add(cbox(1.5, 0.16, 0.36, 0.04), STONE_L, F.clone().multiply(mat4(0, y - 0.08, 0.1))); return F0;
    }
    if (!P2) {
    SHELF_Z.forEach(function (z) { var W1 = windowAt(-HX, z, Math.PI / 2, 4.75); windowAt(HX, z, -Math.PI / 2, 4.75); shaftFrom(W1, 6.0, 1.3, 2.2, 7.2, 5.99); });
    var N = mat4(0, 0, -HZ), RY = 5.85;
    win.add(sg, 0xffffff, mat4(0, RY, -HZ + 0.04, 0, 0, 0, 1.12)); [-3.7, 3.7].forEach(function (x) { shaftFrom(windowAt(x, -HZ, 0, 4.65), 5.9, 1.3, 2.2, 6.4, 5.89); }); [-13.7, 13.7].forEach(function (x) { windowAt(x, -HZ, 0, 4.65); }); // clear of the arches
    for (i = 0; i < 22; i++) { var an = i / 22 * TAU; stone.add(slab(0.42, 0.3, 0.28, 0.04), i % 11 === 5 ? STONE_L : STONE, mat4(Math.cos(an) * 1.55, RY + Math.sin(an) * 1.55, -HZ + 0.07, 0, 0, an + Math.PI / 2), 0.12); }
    shaftFrom(N, RY, 2.4, 2.4, 7.5, RY - 0.01, 0xffe2b0);
    add(new THREE.Mesh(win.geo(), new THREE.MeshBasicMaterial({ map: winT, color: new THREE.Color().fromArray(TONE.pane), vertexColors: true, fog: false, toneMapped: !AQ })));
    if (GO) SHELF_Z.forEach(function (z) { // the low sun through the west windows: an upright and a lying sheet of light for each, and the warm floor it hits
      function P(s, y, w) { return [-HX + 0.1 + s, Math.max(0.03, y - s * GO.SX), z + w - s * GO.SZ]; }
      function sheet(a, b, y0, y1, w) { var g = new THREE.BufferGeometry(), S = 5, p = [], n = [], u = [], ix = []; for (var k = 0; k <= S; k++) { var s0 = k / S * y0 / GO.SX, s1 = k / S * y1 / GO.SX; p.push.apply(p, P(s0, y0, -w).concat(P(s1, y1, w))); n.push(a, b, 0.0001, a, b, 0.0001); u.push(0, 1 - k / S, 1, 1 - k / S); if (k) ix.push(2 * k - 2, 2 * k - 1, 2 * k, 2 * k, 2 * k - 1, 2 * k + 1); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.computeVertexNormals(); shaft.add(g, 0xffd27a); }
      sheet(0, 1, 4.8, 7.3, 0); sheet(0, 1, 6.05, 6.05, 1);
      beamsL.push([new THREE.Vector3(-14, 5.4, z - 0.4), new THREE.Vector3(1, 0.5, z - 3.4), 1.1]); [[-1.2, 3], [2.4, 3.8]].forEach(function (q) { LB.push([q[0], 0.7, z - q[1], 0.7, 0.48, 0.2, 14]); });
    });
    } else if (HID) { // the light of its lamps stays on the furniture
      seed = low ? 599323677 : 1957145975;
      [[0, 7, 0, 8.4, 4.2, 1.428, 100], [0, 3.6, -14, 4.2, 2.1, 0.714, 36], [0, 1.9, 0, 3, 1.5, 0.51, 25], [9.169, 1.3, -13.012, 0.5, 0.7, 1.6, 16], [13.5, 0.655, -17.3, 1.32, 0.66, 0.224, 11.56], [-14.95, 1.225, -17.25, 1.32, 0.66, 0.224, 11.56]].forEach(function (l) { LB.push(l); });
      [[-14.99, -6.898], [-15.056, 0], [-14.99, 6.898], [14.99, -6.898], [15.056, 0], [14.99, 6.898], [-3.911, -12.383], [3.911, -12.383], [-5.746, 12.349], [5.712, 12.35]].forEach(function (l) { LB.push([l[0], 4.35, l[1], 4.8, 2.4, 0.816, 64]); });
      [[-13, -6], [-3, -9], [9, -4], [14, 6], [-8, 7]].forEach(function (l) { LB.push([l[0] - 3.917, 0.9, l[1] + 2.308, 1.5, 1.2, 0.8, 9], [l[0] - 0.157, 10, l[1] + 0.424, 0.6, 1.1, 1.9, 9]); });
    } else if (P3) tower(); else garden();
    // the balloon's landing stage, the same as in the far halls (src/world.js), taken apart into this hall's own materials
    if (H.balloon && window.PART.n < 4 && window.BalloonPad) (function () {
      var root = new THREE.Group(), put = function (geo, m, x, y, z, ry, p) { var o = new THREE.Mesh(geo, m); o.position.set(x || 0, y || 0, z || 0); o.rotation.y = ry || 0; (p || root).add(o); return o; }, F = low ? 0.7 : 1, paint = function (c, o) { return { color: c, metal: !!(o && o.metalness) }; };
      window.BalloonPad({ root: root, put: put, mat: paint, glow: function (c) { return { color: c, glow: true }; }, ball: function (r, m, x, y, z, p) { return put(ball(r, 7, 5), m, x, y, z, 0, p); },
        cyl: function (a, b, h, m, x, y, z, n, p) { return put(new THREE.CylinderGeometry(a, b, h, Math.max(8, Math.round(n * F))), m, x, y, z, 0, p); } }, [H.balloon[0], 0.012, H.balloon[1]], H.balloonPad || 0);
      root.updateMatrixWorld(true); root.traverse(function (o) { if (!o.isMesh) return; var q = o.material; (q.glow ? lampB : q.metal ? metal : wood).add(o.geometry, q.color, o.matrixWorld); });
    })();
    // light shafts: soft-edged sheets that fade when seen edge-on, with slow dusty streaks
    var mShaft = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, power: { value: P3 ? 0.06 : G2 ? 0.045 : low ? 0.075 : 0.08 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 color; varying vec2 u; varying vec3 c; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ u = uv; c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; w = position; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float t; uniform float power; varying vec2 u; varying vec3 c; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ float a = pow(sin(3.14159 * clamp(u.x, 0.0, 1.0)), 2.0) * smoothstep(0.0, 0.22, u.y) * mix(0.35, 1.0, u.y) * smoothstep(1.0, 0.93, u.y);' +
        ' float s = 0.72 + 0.2 * sin(u.x * 21.0 + w.z * 3.0 + t * 0.21) + 0.16 * sin(u.x * 47.0 - t * 0.33 + w.x) + 0.1 * sin(u.y * 9.0 + u.x * 13.0 - t * 0.5); a *= s * smoothstep(0.0, 0.35, abs(dot(normalize(n), normalize(v)))) * smoothstep(0.4, 2.5, length(v)); gl_FragColor = vec4(c * a * power, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    if (GO) { mShaft.uniforms.power.value = 0.2; mShaft.fragmentShader = 'uniform float t; uniform float power; varying vec2 u; varying vec3 c; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ float e = u.x * (1.0 - u.x) * 4.0; e *= e; float s = 0.8 + 0.2 * sin(u.x * 17.0 + w.z * 2.0 + t * 0.2) + 0.12 * sin(u.x * 41.0 - t * 0.3); gl_FragColor = vec4(vec3(1.0, 0.77, 0.4) * e * s * power * smoothstep(0.0, 0.2, u.y) * (0.62 + 0.38 * u.y) * smoothstep(0.1, 0.6, abs(dot(normalize(n), normalize(v)))) * smoothstep(0.8, 5.0, length(v)), 1.0); }'; }
    var shaftM = add(new THREE.Mesh(shaft.geo(), mShaft)); shaftM.renderOrder = 5; shaftM.userData.heavy = !GO; shaftM.userData.sheet = !GO;
    if (AQ) { add(AQ.beams(THREE)); add(AQ.sheet(THREE)); }
    if (PT) (function () { // the light of the sunset, two soft sheets for each west window
      var p = [], c = [], ix = [], X = [4.9, 5.5, 6.15, 6.8, 7.4], A = [0, 0.8, 1, 0.8, 0], n = 5, hot = new THREE.Color(0xff9a48), v = new THREE.Vector3();
      SHELF_Z.forEach(function (z0) { [-0.3, 0.3].forEach(function (o) { for (var a = 0; a <= n; a++) for (var b = 0; b < 5; b++) { var t = a / n * (X[b] / PT.DY), k = A[b] * 0.06 * Math.pow(1 - a / n, 0.8) * (a ? 1 : 0.7); v.set(-HX + 0.1 + t, X[b] - t * PT.DY, z0 + o - t * PT.DZ); p.push(v.x, v.y, v.z); c.push(hot.r * k, hot.g * k, hot.b * k); if (a < n && b < 4) { var q = p.length / 3 - 1; ix.push(q, q + 5, q + 1, q + 1, q + 5, q + 6); } } }); });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(ix);
      var m = add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false }))); m.renderOrder = 5;
    })();

    /* ---- torches, banners, tapestry */
    function torch(x, y, z, ry) {
      var F = mat4(x, y, z, 0, ry, 0).multiply(mat4(0, 0, 0.1)); function A(b, g, c, m) { b.add(g, c, F.clone().multiply(m)); }
      A(metal, cbox(0.16, 0.42, 0.05, 0.02), IRON, mat4(0, -0.1, 0.03)); A(metal, tube([[0, -0.2, 0.05], [0, -0.26, 0.18], [0, -0.06, 0.24]], 0.024, 5, 4), IRON, mat4(0, 0, 0));
      A(metal, lathe([[0.03, -0.12], [0.07, -0.02], [0.13, 0.08], [0.15, 0.1], [0.12, 0.1], [0.1, 0.06]], 9), 0xc98a3a, mat4(0, 0, 0.24)); A(wood, cyl(0.075, 0.05, 0.12, 7), 0x3a2016, mat4(0, 0.1, 0.24));
      _v.set(0, 0.13, 0.24).applyMatrix4(F); flames.push([_v.x, _v.y, _v.z, 1]); glows.push([_v.x, _v.y + 0.18, _v.z, 1]); warm(_v.x, _v.y + 0.25, _v.z, 9, 6.5);
    }
    if (!P2) {
    [-6.75, -2.25, 2.25, 6.75].forEach(function (z) { torch(-HX + 0.02, 2.5, z, Math.PI / 2); torch(HX - 0.02, 2.5, z, -Math.PI / 2); });
    [-5.3, 5.3, -12.6, 12.6].forEach(function (x) { torch(x, 2.6, -HZ + 0.02, 0); }); [-2.25, 2.25, -6.6, 6.6].forEach(function (x) { torch(x, 2.3, HZ - 0.02, Math.PI); });
    } else if (G2) [-2.3, 2.3].forEach(function (x) { torch(x, 2.9, HZ - 0.02, Math.PI); });
    var fields = [new Batch('keep'), new Batch('keep')]; // recolourable banner cloth, two alternating colours
    function banner(x, z, ry, w, h, top, set, emblem) {
      var F = mat4(x, 0, z, 0, ry, 0);
      function strip(batch, col, x0, x1, nx, lift) {
        var g = new THREE.PlaneGeometry(1, h, nx, 10), p = g.attributes.position, c = [];
        for (var k = 0; k < p.count; k++) {
          var X = x0 + (p.getX(k) + 0.5) * (x1 - x0), v = 0.5 - p.getY(k) / h, u = X / w; p.setXYZ(k, X, p.getY(k) - (v > 0.95 ? (0.5 - Math.abs(u)) * 0.42 * w : 0), 0.24 + lift + 0.035 * Math.sin(u * 17) * (0.3 + v));
          var q = 0.86 + 0.14 * Math.sin(u * 17); if (GO) { q = (0.72 + 0.34 * Math.sin(u * 17)) * (1.12 - 0.42 * smooth(0.35, 1, v)); c.push(q, q * q, q * q); } else c.push(q, q, q);
        }
        g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); batch.add(g, col, F.clone().multiply(mat4(0, top - h / 2, 0)));
      }
      strip(fields[set], 0xffffff, -w / 2, w / 2, 8, 0); strip(cloth, 0xe0a03c, -w / 2, -w * 0.43, 1, 0.012); strip(cloth, 0xe0a03c, w * 0.43, w / 2, 1, 0.012);
      metal.add(cyl(0.035, 0.035, w + 0.3, 8), GOLD, F.clone().multiply(mat4(0, top + 0.01, 0.24, 0, 0, Math.PI / 2))); [-1, 1].forEach(function (s) { metal.add(ball(0.07, 7, 4), GOLD, F.clone().multiply(mat4(s * (w / 2 + 0.17), top + 0.01, 0.24))); });
      if (emblem) { // a curled dragon-ember emblem, cut from cloth
        var s = new THREE.Shape(); s.moveTo(0, 0.42); s.bezierCurveTo(0.08, 0.18, 0.34, 0.1, 0.27, -0.16); s.bezierCurveTo(0.2, -0.4, -0.2, -0.4, -0.27, -0.16); s.bezierCurveTo(-0.3, 0.02, -0.14, 0.05, -0.13, 0.2); s.bezierCurveTo(-0.05, 0.16, 0, 0.26, 0, 0.42);
        var h2 = new THREE.Path(); h2.absellipse(0, -0.14, 0.1, 0.13, 0, TAU); s.holes.push(h2);
        cloth.add(new THREE.ShapeGeometry(s, 7), 0xf5bb4f, F.clone().multiply(mat4(0, top - h * 0.42, 0.31, 0, 0, 0, w * 0.95)));
      }
    }
    if (!P2) {
    [-6.7, 6.7].forEach(function (x) { banner(x, -HZ, 0, 1.6, 3.9, 6.5, 0, true); }); [-10.8, 10.8].forEach(function (x) { banner(x, -HZ, 0, 1.6, 3.6, 6.5, 1, true); }); [-6.7, 6.7].forEach(function (x) { banner(x, HZ, Math.PI, 1.2, 2.3, 6.9, 1, true); }); [-13.8, 13.8].forEach(function (x) { banner(x, HZ, Math.PI, 1.5, 3.2, 6.6, 0, true); });
    }
    var fieldMeshes = [], FLAGS = [TONE.flags, [0x1f5fae, 0x2a93a8], [0xc98f1c, 0x9c4a1c]], fieldM = fields.map(function (b, k) { var m = std({ vertexColors: true, color: FLAGS[0][k], roughness: 0.95, side: THREE.DoubleSide }); if (GO || PT) m.map = stoneT; baked(m); fieldMeshes.push(add(b.mesh(m, false))); return m; });
    function setBanners(i) { var f = FLAGS[clamp(i | 0, 0, 2)]; fieldM[0].color.set(f[0]); fieldM[1].color.set(f[1]); }
    // plum velvet behind the dais, so that Morgó stands out from across the hall
    var curtains = [];
    if (!P2) {
    (function () {
      [-1, 1].forEach(function (half) {
      var g = new THREE.PlaneGeometry(4.2, 3.75, 28, 6).translate(half * 2.1, 0, 0), p = g.attributes.position, c = [];
      for (var k = 0; k < p.count; k++) { var x = p.getX(k), v = 0.5 - p.getY(k) / 3.75, f = Math.sin(x * 7.5); p.setZ(k, 0.05 * f * (0.5 + v)); if (v > 0.99) p.setY(k, p.getY(k) + 0.06 * Math.cos(x * 3.7)); var q = 0.72 + 0.28 * f, e = v > 0.93 ? 1 : 0; _col.set(e ? 0xd99a3a : TONE.curtain).multiplyScalar(GO ? (0.55 + 0.5 * f) * (0.6 + 0.4 * smooth(0, 0.35, v)) + 0.12 : q); if (PT && !e) _col.lerp(_col2.set(0x3a2f8a), 0.55 - 0.55 * f); c.push(_col.r, _col.g, _col.b); }
      g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); var b = new Batch('keep'); b.add(g, 0xffffff, mat4(0, 2.12, -HZ + 0.23)); curtains.push([b.mesh(mCloth, false), half]);
      });
      metal.add(cyl(0.05, 0.05, 8.8, 8), GOLD, mat4(0, 4.0, -HZ + 0.2, 0, 0, Math.PI / 2)); [-4.45, 4.45].forEach(function (x) { metal.add(ball(0.13, 10, 8), GOLD, mat4(x, 4.0, -HZ + 0.2)); });
    })();
    }
    /* ---- dais */
    solid(0, -HZ + 2, 8.1, 3.3); var daisCol = colliders[colliders.length - 1], DC = TONE.dais || [STONE_D, STONE, STONE_L], dais = [[8, 3.2, 0.2, 0, DC[0], 10], [7.5, 2.95, 0.2, 0.2, DC[1], 9], [7.0, 2.75, 0.17, 0.4, DC[2], 8]];
    function steps(zc, back) { dais.forEach(function (d) { for (var i = 0; i < d[5]; i++) stone.add(cbox(d[0] / d[5] - 0.015, d[2], d[1], 0.04), d[4], mat4(-d[0] / 2 + (i + 0.5) * d[0] / d[5], d[3] + d[2] / 2, zc + back * (3.2 - d[1]) / 2), 0.1); }); stone.add(cbox(3.2, DOOR.y, 0.6, 0.03), STONE_L, mat4(0, DOOR.y / 2, zc + back * 1.85), 0.1); }
    if (P3) colliders.pop();
    else if (P2) {
      colliders.pop(); steps(HZ - 2, 1); solid(0, -HZ + 2, 8.1, 3.5); later.off.push(colliders[colliders.length - 1]);
      later.on.push({ minX: -4.7, maxX: 4.7, minZ: -HZ - 2, maxZ: -HZ + 4.25 }); // Morgó and his hillock, back to the wall
      for (i = 0; i < NS - 1; i++) [-1, 1].forEach(function (s) { later.on.push({ minX: s > 0 ? HX - 0.8 : -HX - 2, maxX: s > 0 ? HX + 2 : -HX + 0.8, minZ: SHELF_Z[i] + 1.7, maxZ: SHELF_Z[i + 1] - 1.7 }); }); // the beds between the shelves
      [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { later.on.push({ minX: s > 0 ? POT[0] - 0.42 : -HX - 2, maxX: s > 0 ? HX + 2 : -POT[0] + 0.42, minZ: q > 0 ? POT[1] - 0.42 : -HZ - 2, maxZ: q > 0 ? HZ + 2 : -POT[1] + 0.42 }); }); }); // the pots in the corners
    }
    else {
    steps(-HZ + 2, -1);
    [-1, 1].forEach(function (s) { for (var k = 0; k < 4; k++) metal.add(new THREE.OctahedronGeometry(0.075, 0), GOLD, mat4(s * (0.9 + k * 0.85), 0.1, -8.39, 0, 0, 0, 1.3, 0.8, 0.5)); });

    }
    /* ---- candles: wax in stone batch-free cloth material, flames instanced */
    function candle(x, y, z, h, r) { cloth.add(lathe([[0.001, h], [r * 0.7, h], [r, h - 0.015], [r, 0.02], [r * 1.35, 0]], 6), 0xfff0cc, mat4(x, y, z, 0, rnd() * 6)); flames.push([x, y + h, z, 0.34]); }
    function candleGroup(x, y, z, n, s) { for (var k = 0; k < n; k++) { var a = k / n * TAU + rnd(), d = n === 1 ? 0 : rr(0.09, 0.15) * s; candle(x + Math.cos(a) * d, y, z + Math.sin(a) * d, rr(0.12, 0.36) * s, rr(0.04, 0.055) * s); } glows.push([x, y + 0.35 * s, z, 0.6]); if (n) warm(x, y + 0.45 * s, z, 2.2, 3.4); }
    if (!P2) {
    [-1, 1].forEach(function (s) {
      candleGroup(s * 3.25, 0.57, -8.98, 4, 1); candleGroup(s * 3.6, 0.4, -8.75, 2, 0.8); candleGroup(s * 3.8, 0.2, -8.55, 2, 0.8); candleGroup(s * 3.35, 0.57, -11.2, 3, 1.2);
      // tall floor candelabra beside the dais
      var x = s * 4.75, z = -11.2; metal.add(lathe([[0.26, 0], [0.24, 0.05], [0.06, 0.1], [0.035, 0.2], [0.035, 1.2], [0.07, 1.25], [0.03, 1.3], [0.03, 1.45]], 10), 0xd99a3f, mat4(x, 0, z));
      metal.add(tube([[-0.36, 1.5, 0], [-0.3, 1.28, 0], [0, 1.2, 0], [0.3, 1.28, 0], [0.36, 1.5, 0]], 0.024, 18, 6), 0xd99a3f, mat4(x, 0, z)); [-0.36, 0, 0.36].forEach(function (d) { metal.add(cyl(0.08, 0.05, 0.04, 8), 0xd99a3f, mat4(x + d, 1.5, z)); candle(x + d, 1.52, z, 0.24, 0.045); }); glows.push([x, 1.85, z, 0.8]); warm(x, 2.0, z, 5, 5); solid(x, z, 0.6, 0.6);
    });

    /* ---- chandelier over the middle of the hall */
    [-3, 3].forEach(function (CZ) { var CY = 5.9;
    metal.add(torus(1.15, 0.05, 5, 28), IRON, mat4(0, CY, CZ, Math.PI / 2)); metal.add(torus(0.55, 0.035, 4, 20), GOLD, mat4(0, CY + 0.3, CZ, Math.PI / 2)); metal.add(ball(0.14, 10, 8), GOLD, mat4(0, CY - 0.05, CZ)); metal.add(cyl(0.025, 0.025, 2.4, 6), IRON, mat4(0, CY + 1.2, CZ));
    for (i = 0; i < 4; i++) { an = i * TAU / 4; metal.add(tube([[0, 5.6, 0], [0.5, 4.9, 0], [1.15, 4.55, 0]], 0.018, 8, 5), IRON, mat4(0, CY - 4.55, CZ, 0, an)); metal.add(tube([[0, 4.5, 0], [0.6, 4.42, 0], [1.15, 4.55, 0]], 0.022, 8, 5), IRON, mat4(0, CY - 4.55, CZ, 0, an)); }
    for (i = 0; i < 10; i++) { an = i * TAU / 10; var hx = Math.cos(an) * 1.15, hz = CZ + Math.sin(an) * 1.15; metal.add(cyl(0.09, 0.05, 0.05, 8), 0xd99a3f, mat4(hx, CY + 0.07, hz)); candle(hx, CY + 0.09, hz, 0.2, 0.045); if (i % 2 === 0) glows.push([hx, CY + 0.4, hz, 0.75]); }
    });
    }
    /* ---- small props in the corners: the tidying kit nobody has used for 300 years */
    function barrel(x, z, s) { wood.add(lathe([[0.001, 0], [0.27, 0], [0.34, 0.25], [0.36, 0.42], [0.34, 0.6], [0.27, 0.84], [0.24, 0.84], [0.24, 0.8], [0.001, 0.8]], 12), OAK, mat4(x, 0, z, 0, rnd(), 0, s), 0.1); [0.14, 0.7].forEach(function (y) { metal.add(torus(0.317 * s, 0.022, 5, 18), IRON, mat4(x, y * s, z, Math.PI / 2)); }); }
    function crate(x, y, z, s, ry) { wood.add(cbox(s * 0.94, s * 0.94, s * 0.94, 0.02), OAK_D, mat4(x, y + s / 2, z, 0, ry)); var F = mat4(x, y + s / 2, z, 0, ry); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { wood.add(cbox(s * 0.14, s, s * 0.14, 0.02), OAK, F.clone().multiply(mat4(a * s * 0.44, 0, b * s * 0.44))); wood.add(cbox(s, s * 0.13, s * 0.13, 0.02), OAK, F.clone().multiply(mat4(0, a * s * 0.44, b * s * 0.445))); wood.add(cbox(s * 0.13, s * 0.13, s, 0.02), OAK, F.clone().multiply(mat4(b * s * 0.445, a * s * 0.44, 0))); }); }); }
    function sack(x, z, s) { cloth.add(lathe([[0.001, 0], [0.3, 0.02], [0.36, 0.18], [0.28, 0.42], [0.11, 0.55], [0.17, 0.66], [0.13, 0.67], [0.001, 0.6]], 10), 0xc9a26a, mat4(x, 0, z, 0, rnd() * 6, rr(-0.08, 0.08), s)); metal.add(torus(0.12 * s, 0.022, 5, 12), 0xa8683a, mat4(x, 0.55 * s, z, Math.PI / 2)); }
    if (!P2) {
    crate(-14.9, 0, 11.4, 0.85, 0.08); crate(-14.95, 0.85, 11.45, 0.55, 0.4); barrel(-13.95, 11.45, 1); solid(-14.4, 11.42, 1.9, 1.0);
    barrel(15.1, 11.4, 1.05); barrel(14.3, 11.5, 0.85); solid(14.75, 11.43, 1.65, 0.95);
    sack(15.0, -11.35, 1); sack(14.3, -11.5, 0.85); solid(14.7, -11.42, 1.5, 0.95);
    // bucket + broom + mop leaning on the wall
    wood.add(lathe([[0.001, 0.02], [0.19, 0], [0.25, 0.38], [0.22, 0.38], [0.18, 0.1], [0.001, 0.1]], 11), OAK, mat4(-14.95, 0, -11.35)); metal.add(torus(0.235, 0.016, 5, 16), IRON, mat4(-14.95, 0.28, -11.35, Math.PI / 2)); metal.add(torus(0.24, 0.012, 5, 14, Math.PI), IRON, mat4(-14.95, 0.36, -11.35, 0.5, 0.4));
    wood.add(cyl(0.025, 0.025, 1.7, 7), OAK, mat4(-14.17, 1.12, -11.72, -0.17)); cloth.add(cyl(0.07, 0.21, 0.42, 9), 0xe2b95c, mat4(-14.17, 0.22, -11.56, -0.17)); metal.add(cyl(0.085, 0.085, 0.07, 9), 0x9c2a33, mat4(-14.17, 0.44, -11.6, -0.17)); solid(-14.6, -11.5, 1.35, 0.9);

    /* ---- cobwebs */
    blank = HID;
    var webT = tex(canvas(256, 256, function (g) {
      g.strokeStyle = 'rgba(240,248,255,.85)'; g.lineWidth = 1.6; var A = [0, 0.2, 0.42, 0.66, 0.9, 1.15, 1.38, Math.PI / 2];
      A.forEach(function (a) { g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a) * 250, Math.sin(a) * 250); g.stroke(); });
      for (var r = 26; r < 240; r += 24) { g.beginPath(); A.forEach(function (a, k) { var x = Math.cos(a) * r, y = Math.sin(a) * r; if (!k) g.moveTo(x, y); else { var m = (a + A[k - 1]) / 2; g.quadraticCurveTo(Math.cos(m) * r * 0.86, Math.sin(m) * r * 0.86, x, y); } }); g.stroke(); }
    }));
    var web = new Batch('keep'); // canvas origin (top-left) sits in the corner
    [[-15.95, -11.9], [15.95, -11.9], [15.95, 11.9], [-15.95, 11.9]].forEach(function (c) {
      [[1, 0], [1, Math.PI / 2]].forEach(function (q, k) { var sx = c[0] < 0 ? 1 : -1, sz = c[1] < 0 ? 1 : -1, g = new THREE.PlaneGeometry(1.7, 1.7); if (k === 0) web.add(g, 0xffffff, mat4(c[0] + sx * 0.85, HY - 0.6 - 0.85, c[1] + sz * 0.3, 0, 0, 0, sx, 1, 1)); else { var m = new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, sz), new THREE.Vector3(0, 1, 0), new THREE.Vector3(1, 0, 0)).setPosition(c[0] + sx * 0.3, HY - 0.6 - 0.85, c[1] + sz * 0.85); web.add(g, 0xffffff, m); } });
    });
    PX.forEach(function (x) { PZ.forEach(function (z) { var s = x < 0 ? 1 : -1; web.add(new THREE.PlaneGeometry(0.8, 0.8), 0xffffff, mat4(x + s * 0.88, 4.85, z, 0, 0, 0, s, 1, 1)); }); });
    add(new THREE.Mesh(web.geo(), new THREE.MeshBasicMaterial({ map: webT, color: 0x9fb8b8, transparent: true, opacity: 0.38, depthWrite: false, side: THREE.DoubleSide })));
    }
    blank = false;
    /* ================================================================ SHELVES */
    var sw = new Batch('grain'), sm = new Batch('grain'), slamp = new Batch('keep');
    if (TONE.shelf) sw.add = function (geo, c, m, j) { return Batch.prototype.add.call(this, geo, TONE.shelf[c] || c, m, j); }; else
    if (P3) { var S3 = {}; S3[OAK] = 0x6a68c4; S3[OAK_D] = 0x3f3d8e; S3[0xa8824d] = 0xf0d6a0; S3[0x745532] = 0x5552a8; S3[0x54402c] = 0xb7b2ee; S3[0x75593b] = 0xe0dcff; sw.add = function (geo, c, m, j) { return Batch.prototype.add.call(this, geo, S3[c] || c, m, j); }; }
    else if (P2) { var SW = {}; SW[OAK] = 0x7fb09a; SW[OAK_D] = 0x3f7466; SW[0xa8824d] = 0xf0e4c8; SW[0x745532] = 0x6a9d88; SW[0x54402c] = 0xb9cdb8; SW[0x75593b] = 0xe6ecd6; sw.add = function (geo, c, m, j) { return Batch.prototype.add.call(this, geo, SW[c] || c, m, j); }; }
    // the hall's sign, a curled flame, as a flat piece of paint or gold
    function ember(b, col, m) {
      var s = new THREE.Shape(); s.moveTo(0, 0.42); s.bezierCurveTo(0.08, 0.18, 0.34, 0.1, 0.27, -0.16); s.bezierCurveTo(0.2, -0.4, -0.2, -0.4, -0.27, -0.16); s.bezierCurveTo(-0.3, 0.02, -0.14, 0.05, -0.13, 0.2); s.bezierCurveTo(-0.05, 0.16, 0, 0.26, 0, 0.42);
      var h = new THREE.Path(); h.absellipse(0, -0.14, 0.1, 0.13, 0, TAU); s.holes.push(h); b.add(new THREE.ShapeGeometry(s, FINE ? 9 : 4), col, m);
    }
    (function () {
      var D = 0.8;
      sw.add(cbox(3.4, 0.14, D, 0.03), OAK_D, mat4(0, 0.07, 0)); sw.add(cbox(3.24, 0.52, D - 0.1, 0.02), 0x745532, mat4(0, 0.38, -0.02));           // cupboard base
      sw.add(cbox(3.4, 0.09, D, 0.02), 0xa8824d, mat4(0, 0.705, 0)); sw.add(cbox(3.3, 0.09, D - 0.06, 0.02), 0xa8824d, mat4(0, 1.805, 0));          // boards: tops .75 / 1.85
      sw.add(cbox(3.24, 2.25, 0.06, 0.01), OAK_D, mat4(0, 1.8, -0.36)); for (var k = 0; k < 8; k++) sw.add(slab(0.375, 2.1, 0.03, 0.012), 0x75593b, mat4(-1.36 + k * 0.39, 1.8, -0.325), 0.13);
      [-1, 1].forEach(function (s) {
        sw.add(cbox(0.1, 2.2, D - 0.08, 0.02), OAK, mat4(s * 1.64, 1.83, -0.03));
        sw.add(lathe([[0.075, 0], [0.085, 0.06], [0.05, 0.12], [0.065, 0.5], [0.045, 0.92], [0.085, 0.98], [0.085, 1.06], [0.045, 1.12], [0.065, 1.55], [0.05, 1.96], [0.085, 2.02], [0.075, 2.1]], 8), 0xa8824d, mat4(s * 1.6, 0.75, 0.32)); // turned columns
        sw.add(cbox(0.05, 1.0, D - 0.14, 0.012), OAK, mat4(s * 0.525, 1.25, -0.03)); sw.add(cbox(0.05, 1.0, D - 0.14, 0.012), OAK, mat4(s * 0.525, 2.35, -0.03));
      });
      for (k = -1; k <= 1; k++) { // carved cupboard doors
        sw.add(cbox(0.92, 0.4, 0.05, 0.02), OAK, mat4(k * 1.07, 0.4, 0.33)); sw.add(cbox(0.7, 0.22, 0.05, 0.03), 0xa8824d, mat4(k * 1.07, 0.4, 0.36)); sm.add(new THREE.OctahedronGeometry(0.055, 0), GOLD, mat4(k * 1.07, 0.4, 0.4, 0, 0, 0, 1.5, 1, 0.5));
        [0.756, 1.856].forEach(function (y) { sm.add(new THREE.RingGeometry(0.2, 0.222, 18), 0xffcf70, mat4(k * 1.05, y, 0.02, -Math.PI / 2)); });                                                                 // slot markers
      }
      sw.add(cbox(3.5, 0.1, D + 0.02, 0.03), OAK, mat4(0, 2.91, 0)); // cornice
      sw.add(cbox(3.1, 0.62, 0.1, 0.03), OAK_D, mat4(0, 3.13, 0.4)); sw.add(cbox(3.0, 0.4, 0.5, 0.03), OAK_D, mat4(0, 3.1, 0.12));
      [-1, 1].forEach(function (s) {
        sw.add(cbox(0.2, 0.7, 0.2, 0.04), OAK, mat4(s * 1.58, 3.16, 0.36)); sm.add(ball(0.09, 8, 5), GOLD, mat4(s * 1.58, 3.6, 0.36));
        sm.add(tube([[s * 1.68, 2.62, 0.38], [s * 1.68, 2.72, 0.5], [s * 1.68, 2.62, 0.56]], 0.014, 4, 4), IRON); sm.add(cyl(0.03, 0.085, 0.06, 6), GOLD, mat4(s * 1.68, 2.58, 0.56)); sm.add(cyl(0.085, 0.06, 0.04, 6), GOLD, mat4(s * 1.68, 2.35, 0.56));
        slamp.add(cyl(0.07, 0.055, 0.18, 6), 0xffffff, mat4(s * 1.68, 2.46, 0.56));
      });
      // the ends: raised panels, seen from the side
      [-1, 1].forEach(function (s) { var E = mat4(0, 0, 0, 0, s * Math.PI / 2); [[1.29, 0.86], [2.36, 0.86]].forEach(function (q) { sw.add(slab(0.5, q[1], 0.03, 0.014), 0x75593b, E.clone().multiply(mat4(s * 0.05, q[0], 1.7))); sw.add(slab(0.34, q[1] - 0.18, 0.03, 0.014), 0x745532, E.clone().multiply(mat4(s * 0.05, q[0], 1.718))); }); sw.add(slab(0.5, 0.3, 0.03, 0.014), OAK, E.clone().multiply(mat4(0, 0.4, 1.63))); });
      if (HID) (function () { // halls 4 to 8: they stand free, so the back is joinery too: boards in a frame, struts, nails, a painted flame on the back of the sign
        var B = mat4(0, 0, 0, 0, Math.PI), k; function b(w, h, col, x, y, z, a, j) { sw.add(slab(w, h, 0.05, 0.015), col, B.clone().multiply(mat4(x, y, z, 0, 0, a || 0)), j); }
        for (k = 0; k < 8; k++) b(0.375, 2.1, 0x75593b, -1.36 + k * 0.39, 1.8, 0.385, 0, 0.13);
        [-1, 1].forEach(function (s) { b(0.17, 2.1, OAK, s * 1.555, 1.8, 0.425); [1.3, 2.32].forEach(function (y, n) { b(1.66, 0.1, 0x745532, s * 0.735, y, 0.415, (n ? -1 : 1) * s * 0.485); }); b(1.36, 0.34, OAK, s * 0.79, 0.4, 0.36); b(1.16, 0.18, 0xa8824d, s * 0.79, 0.4, 0.378); });
        [2.76, 1.81, 0.85].forEach(function (y) { b(2.96, 0.17, OAK, 0, y, 0.43); });
        for (k = 0; k < 15; k++) sm.add(new THREE.OctahedronGeometry(0.026, 0), IRON, B.clone().multiply(mat4([-1.555, -0.79, 0, 0.79, 1.555][k % 5], [2.76, 1.81, 0.85][k / 5 | 0], 0.458, 0, 0, 0, 1, 1, 0.5)));
        sw.add(cbox(2.96, 0.44, 0.26, 0.03), OAK_D, mat4(0, 3.14, -0.24)); b(2.8, 0.36, OAK, 0, 3.15, 0.365); b(2.62, 0.24, 0x54402c, 0, 3.15, 0.383); ember(sm, GOLD, B.clone().multiply(mat4(0, 3.15, 0.413, 0, 0, 0, 0.3))); [-1, 1].forEach(function (s) { [0.32, 0.62, 0.92].forEach(function (x, n) { sm.add(new THREE.OctahedronGeometry(0.05 - n * 0.011, 0), GOLD, B.clone().multiply(mat4(s * x, 3.15, 0.41, 0, 0, 0, 1.3, 1, 0.3))); }); });
      })();
      sw.add(lathe([[0.17, 0], [0.16, 0.05], [0.07, 0.1], [0.001, 0.12]], 8), OAK, mat4(0, 3.42, 0.36)); sm.add(new THREE.OctahedronGeometry(0.1, 0), GOLD, mat4(0, 3.6, 0.36, 0, 0, 0, 0.8, 1.2, 0.8));
    })();
    (function () { var p = sw.p, c = sw.c; for (var k = 0; k < p.length; k += 3) { if (AQ && c[k] < 0.12) continue; var z = p[k + 2], y = p[k + 1], a = y > 0.76 && y < 2.88 ? 0.68 + 0.32 * smooth(-0.4, 0.25, z) : 1; if (y > 0.76 && y < 2.88 && z < 0.2) { var b = y < 1.85 ? 1.81 - y : 2.86 - y; a *= 0.7 + 0.3 * smooth(0, 0.4, b); } a *= 0.75 + 0.25 * smooth(0, 0.3, y); if (AQ) { a = 1 - (1 - a) * 0.75; c[k] *= Math.pow(a, 0.75); c[k + 1] *= a * Math.pow(a, 0.1); c[k + 2] *= a; continue; } c[k] *= a; c[k + 1] *= a; c[k + 2] *= a; } })(); // shade inside the compartments
    var swG = sw.geo(), smG = sm.geo(), slG = slamp.geo(), shelves = [], sst = [], signG = new THREE.PlaneGeometry(2.96, 0.52), haloG = (function () { var b = new Batch('keep'), g = new THREE.PlaneGeometry(3.14, 2.05), u = g.attributes.uv; for (var k = 0; k < 4; k++) u.setX(k, u.getX(k) * 0.74); b.add(g, 0xffffff, mat4(0, 1.83, -0.29)); [-1, 1].forEach(function (s) { var g = new THREE.PlaneGeometry(1.0, 1.0), u = g.attributes.uv; for (var k = 0; k < 4; k++) u.setX(k, 0.76 + u.getX(k) * 0.24); b.add(g, 0xffffff, mat4(s * 1.68, 2.46, 0.58)); }); return b.geo(); })(),
      haloT = tex(canvas(256, 128, function (g, W, H) {
        var im = g.createImageData(W, H), d = im.data; for (var y = 0; y < H; y++) for (var x = 0; x < W; x++) { var k = (y * W + x) * 4, u = x / 189, v = y / H, a;
          if (u <= 1) { var A = Math.hypot((u - 0.02) * 3.14, (v + 0.02) * 2.05), B = Math.hypot((u - 0.98) * 3.14, (v + 0.02) * 2.05), w = 1 + 0.16 * Math.sin(u * 9 + v * 4) * Math.sin(v * 7 - u * 5 + 1); a = 0.72 * w * (Math.exp(-A * A * 0.75) + Math.exp(-B * B * 0.75)) * smooth(0, 0.03, v) * smooth(1, 0.8, v); }
          else { var p = (x - 194.5) / 61.5 * 2 - 1, q = v * 2 - 1, r = Math.hypot(p, q); a = 0.4 * Math.exp(-r * r * 6) * smooth(1, 0.6, r); }
          d[k] = d[k + 1] = d[k + 2] = 255; d[k + 3] = 255 * Math.min(1, a); }
        g.putImageData(im, 0, 0); }));
    CATS.forEach(function (name, i) {
      var g = new THREE.Group(), west = i < NS, z = SHELF_Z[i % NS]; g.name = 'shelf' + i; g.position.set((west ? -1 : 1) * (HX - 0.45), 0, z); g.rotation.y = west ? Math.PI / 2 : -Math.PI / 2; room.add(g); shelves.push(g); solid(g.position.x, z, 0.92, 3.5);
      var mw = mWood.clone(); mw.emissive.set(0xff8026); mw.emissiveIntensity = 0; var a = new THREE.Mesh(swG, mw), b = new THREE.Mesh(smG, mMetal); a.castShadow = b.castShadow = a.receiveShadow = true;
      var SG = TONE.sign, st = tex(signCanvas(1024, 180, SG[0], SG[1], SG[2], SG[4], function (c, x, y, s) { icon(c, H.icon + i, x, y, s, SG[3], SG[4]); }, name));
      var ms = std({ map: st, roughness: 0.8, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.5 }), sign = new THREE.Mesh(signG, ms); sign.position.set(0, 3.13, 0.456);
      var ml = new THREE.MeshBasicMaterial({ color: 0x7a4a24 }), lamp = new THREE.Mesh(slG, ml), mh = new THREE.MeshBasicMaterial({ map: haloT, color: 0xff9a3c, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), halo = new THREE.Mesh(haloG, mh);
      halo.visible = false; halo.renderOrder = 6; g.add(a, b, sign, lamp, halo); sst.push({ wood: mw, sign: ms, lamp: ml, haloM: mh, halo: halo, on: false, v: 0 });
    });
    var lampOff = new THREE.Color(0x5a3a20), lampOn = LAMP(2.1, 1.35, 0.6);

    /* ================================================================= CHESTS */
    var CX = H.chestX, CHZ = HZ - 0.9, CH = [{ x: CX[0], n: 'ARANY', trim: 0xffbe2e, coin: 0xffc933, fg: '#ffd95e', bg: '#4a2a10', cloth: 0xb8791c }, { x: CX[1], n: 'EZÜST', trim: 0xdfe9f2, coin: 0xe6eef5, fg: '#f4f9ff', bg: '#27323f', cloth: 0x6f8ba3 }, { x: CX[2], n: 'RÉZ', trim: 0xe3713a, coin: 0xe8794a, fg: '#ff9d6b', bg: '#40190f', cloth: 0x9c4326 }];
    if (AQ) CH.forEach(function (c, i) { c.bg = '#f6ebcf'; c.fg = ['#a8690f', '#5c6f74', '#a8472a'][i]; c.trim = [0xf0b23a, 0xdfe4e0, 0xdc7446][i]; c.coin = AQ.COINS[i]; c.cloth = [0xc4693f, 0x9cad86, 0xc4693f][i]; });
    if (PT) CH.forEach(function (c, i) { c.bg = '#2f2560'; c.cloth = [0xb8864e, 0x7480b8, 0xa8605c][i]; });
    var chests = CH.map(function (c, ci) {
      var g = new THREE.Group(); g.position.set(c.x, 0, CHZ); g.rotation.y = Math.PI; g.name = 'chest' + ci; room.add(g); solid(c.x, CHZ, 1.95, 1.2);
      var box = new THREE.Group(); g.add(box);
      var w = new Batch('grain'), m = new Batch('grain'), lw = new Batch('grain'), lm = new Batch('grain'), k, W2 = 1.8, D2 = 1.1, H2 = 0.78, T = 0.09;
      [0, 1, 2].forEach(function (r) { var y = 0.13 + r * 0.235; [-1, 1].forEach(function (s) { w.add(cbox(W2 - 0.06, 0.225, T, 0.025), OAK, mat4(0, y + 0.03, s * (D2 / 2 - T / 2)), 0.12); w.add(cbox(T, 0.225, D2 - 0.06, 0.025), OAK, mat4(s * (W2 / 2 - T / 2), y + 0.03, 0), 0.12); }); });
      w.add(cbox(W2 - 0.1, 0.08, D2 - 0.1, 0.02), OAK_D, mat4(0, 0.07, 0));
      [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { m.add(cbox(0.17, H2 + 0.04, 0.17, 0.035), c.trim, mat4(s * (W2 / 2 - 0.05), H2 / 2, q * (D2 / 2 - 0.05))); m.add(ball(0.095, 8, 6), c.trim, mat4(s * (W2 / 2 - 0.08), 0.05, q * (D2 / 2 - 0.06))); }); m.add(cbox(W2, 0.075, 0.13, 0.02), c.trim, mat4(0, H2 - 0.01, s * (D2 / 2 - 0.05))); m.add(cbox(W2, 0.075, 0.13, 0.02), c.trim, mat4(0, 0.09, s * (D2 / 2 - 0.05))); m.add(cbox(0.13, 0.075, D2, 0.02), c.trim, mat4(s * (W2 / 2 - 0.05), H2 - 0.01, 0)); m.add(torus(0.11, 0.022, 6, 14), c.trim, mat4(s * (W2 / 2 + 0.03), 0.42, 0, 0, Math.PI / 2)); m.add(cbox(0.13, H2, 0.05, 0.02), c.trim, mat4(s * 0.45, H2 / 2, D2 / 2 + 0.005)); });
      m.add(cbox(0.36, 0.34, 0.07, 0.05), c.trim, mat4(0, 0.6, D2 / 2 + 0.03)); m.add(cyl(0.035, 0.035, 0.03, 10), 0x241510, mat4(0, 0.63, D2 / 2 + 0.065, Math.PI / 2)); m.add(cbox(0.03, 0.09, 0.03, 0.005), 0x241510, mat4(0, 0.57, D2 / 2 + 0.06));
      // behind: straps, two hinges and a plank frame
      [-0.45, 0.45].forEach(function (x) { m.add(slab(0.13, H2, 0.05, 0.02), c.trim, mat4(x, H2 / 2, -D2 / 2 - 0.02, 0, Math.PI)); m.add(cyl(0.035, 0.035, 0.2, 8), c.trim, mat4(x, H2 + 0.035, -D2 / 2 - 0.02, 0, 0, Math.PI / 2)); });
      // lid: hinge on the back edge; local shape closed over the box, then thrown open. A bent piece from x0 to x1 and from angle a0 to a1, t thick
      var R = D2 / 2, n = 7;
      function stave(b, col, x0, x1, a0, a1, up, t, seg, j) {
        var p = [], N = [], ix = [], u = [], k, Y = R * 0.45 + up, Z = R + up; function q(A, B, C, D) { var o = p.length / 3; [A, B, C, D].forEach(function (v) { p.push(v[0], v[1], v[2]); N.push(v[3], v[4], v[5]); u.push(0, 0); }); ix.push(o, o + 1, o + 2, o, o + 2, o + 3); }
        function P(x, a, d, f) { var s = Math.sin(a), c = Math.cos(a), l = Math.hypot(s / Y, c / Z), ny = s / Y / l, nz = c / Z / l; return [x, s * Y - ny * d, R + c * Z - nz * d].concat(f || (d ? [0, -ny, -nz] : [0, ny, nz])); }
        for (k = 0; k < seg; k++) { var a = a0 + (a1 - a0) * k / seg, e = a0 + (a1 - a0) * (k + 1) / seg; q(P(x0, a, 0), P(x1, a, 0), P(x1, e, 0), P(x0, e, 0)); q(P(x1, a, t), P(x0, a, t), P(x0, e, t), P(x1, e, t)); q(P(x1, a, 0, [1, 0, 0]), P(x1, a, t, [1, 0, 0]), P(x1, e, t, [1, 0, 0]), P(x1, e, 0, [1, 0, 0])); q(P(x0, a, t, [-1, 0, 0]), P(x0, a, 0, [-1, 0, 0]), P(x0, e, 0, [-1, 0, 0]), P(x0, e, t, [-1, 0, 0])); }
        [[a0, -1], [a1, 1]].forEach(function (g) { var s = Math.sin(g[0]), c = Math.cos(g[0]), f = [0, c * g[1], -s * g[1]], A = P(x0, g[0], 0, f), B = P(x1, g[0], 0, f), C = P(x1, g[0], t, f), D = P(x0, g[0], t, f); g[1] < 0 ? q(D, C, B, A) : q(A, B, C, D); });
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setIndex(ix); g.userData.round = true; b.add(g, col, null, j);
      }
      stave(lw, OAK_D, -W2 / 2 + 0.06, W2 / 2 - 0.06, 0.03, Math.PI - 0.03, -0.035, 0.015, FINE ? 14 : 8);
      for (k = 0; k < n; k++) stave(lw, k % 2 ? OAK : 0xb87442, -W2 / 2 + 0.05, W2 / 2 - 0.05, Math.PI * k / n + 0.01, Math.PI * (k + 1) / n - 0.01, -0.01, 0.05, FINE ? 4 : 2, 0.08);
      [-1, 1].forEach(function (s) { var sh = new THREE.Shape(); sh.absellipse(0, 0, R - 0.04, R * 0.45 - 0.04, 0, Math.PI); lw.add(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: FINE ? 22 : 10 }), OAK_D, mat4(s * (W2 / 2 - 0.09) - 0.035, 0, R, 0, Math.PI / 2)); });
      [-0.84, -0.45, 0.45, 0.84].forEach(function (x) { var h = Math.abs(x) > 0.8 ? 0.075 : 0.055; stave(lm, c.trim, x - h, x + h, 0.02, Math.PI - 0.02, 0.025, 0.045, FINE ? 28 : 12); });
      lm.add(cbox(W2, 0.07, 0.09, 0.02), c.trim, mat4(0, 0.01, D2 - 0.03)); lm.add(cbox(W2, 0.07, 0.09, 0.02), c.trim, mat4(0, 0.01, 0.03));
      box.add(w.mesh(mWood, true), m.mesh(mMetal, true)); var lid = new THREE.Group(); lid.position.set(0, H2 + 0.03, -D2 / 2 + 0.02); lid.add(lw.mesh(mWood, true), lm.mesh(mMetal, true)); box.add(lid);
      // coin contents: a mound studded with coins, unit height, lifted by fill
      var cb = new Batch('grain'), hx = W2 / 2 - 0.1, hz = D2 / 2 - 0.1, mg = new THREE.PlaneGeometry(hx * 2, hz * 2, 12, 8), mp = mg.attributes.position; mg.rotateX(-Math.PI / 2);
      function top(x, z) { return 0.26 * Math.cos(x / hx * 1.45) * Math.cos(z / hz * 1.4); }
      for (k = 0; k < mp.count; k++) mp.setY(k, top(mp.getX(k), mp.getZ(k)) - 0.01); mg.computeVertexNormals(); cb.add(mg, new THREE.Color(c.coin).multiplyScalar(0.55).getHex());
      var coin = cyl(0.085, 0.085, 0.024, 9); for (k = 0; k < (!FINE ? 36 : 54); k++) { var x = rr(-hx + 0.09, hx - 0.09), z = rr(-hz + 0.09, hz - 0.09); cb.add(coin, c.coin, mat4(x, top(x, z) + 0.008, z, rr(-0.5, 0.5), rnd() * 6, rr(-0.45, 0.45)), 0.14); }
      var heap = cb.mesh(mMetal, false); box.add(heap);
      // sign on two posts behind the chest
      var sp = new Batch('grain'), sy = 2.62; [-1, 1].forEach(function (s) { sp.add(cyl(0.056, 0.064, 2.95, 9), OAK_D, mat4(s * 0.98, 1.475, -0.79)); }); sp.add(cbox(2.14, 0.76, 0.08, 0.04), OAK_D, mat4(0, sy, -0.72)); for (k = 0; k < 3; k++) sp.add(slab(1.76, 0.2, 0.04, 0.015), k === 1 ? 0xb87442 : OAK, mat4(0, sy + (k - 1) * 0.205, -0.775, 0, Math.PI), 0.08); g.add(sp.mesh(mWood, true));
      var fr = new Batch('grain'); [-1, 1].forEach(function (s) { fr.add(cbox(2.16, 0.07, 0.1, 0.02), c.trim, mat4(0, sy + s * 0.37, -0.69)); fr.add(cbox(0.07, 0.8, 0.1, 0.02), c.trim, mat4(s * 1.06, sy, -0.69)); fr.add(ball(0.08, 9, 7), c.trim, mat4(s * 0.98, 3.0, -0.79)); fr.add(slab(1.84, 0.055, 0.05, 0.015), c.trim, mat4(0, sy + s * 0.325, -0.785, 0, Math.PI)); }); fr.add(cyl(0.21, 0.21, 0.03, 20), c.trim, mat4(0, sy, -0.8, Math.PI / 2)); ember(fr, c.bg, mat4(0, sy - 0.005, -0.819, 0, Math.PI, 0, 0.4)); [-1, 1].forEach(function (s) { fr.add(new THREE.OctahedronGeometry(0.05, 0), c.trim, mat4(s * 0.5, sy, -0.797, 0, 0, 0, 1.6, 1, 0.3)); }); g.add(fr.mesh(mMetal, false));
      var t = tex(signCanvas(768, 256, c.bg, c.fg, c.fg, c.bg, function (q, x, y, s) { q.fillStyle = c.fg; q.beginPath(); q.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); q.fill(); q.strokeStyle = c.bg; q.lineWidth = s * 0.05; q.beginPath(); q.arc(x + s / 2, y + s / 2, s * 0.39, 0, TAU); q.stroke(); q.fillStyle = c.bg; q.beginPath(); var X = x + s / 2, Y = y + s / 2; q.moveTo(X, Y - s * 0.27); q.bezierCurveTo(X + s * 0.05, Y - s * 0.08, X + s * 0.25, Y, X + s * 0.17, Y + s * 0.14); q.bezierCurveTo(X + s * 0.1, Y + s * 0.3, X - s * 0.1, Y + s * 0.3, X - s * 0.17, Y + s * 0.14); q.bezierCurveTo(X - s * 0.2, Y, X - s * 0.02, Y - s * 0.02, X, Y - s * 0.27); q.fill(); }, c.n));
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 0.687), std({ map: t, roughness: 0.75, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55 })); sign.position.set(0, sy, -0.672); g.add(sign);
      // coloured drape in a wall niche
      var F = mat4(c.x, 0, HZ - 0.06, 0, Math.PI, 0); // the garden wall is only 4.2 high: there the arch is lower and flatter, so that it ends below the moulding
      var AY = P2 ? 2.6 : 3, AQ = P2 ? 0.8 : 1, A0 = P2 ? 0.37 : 0.42, AN = P2 ? 5 : 6, AH = (AY - A0) / AN; voussoirs(F, 0, AY, 1.42, 13, 0.3, 0.26, STONE, AQ); [-1, 1].forEach(function (s) { for (k = 0; k < AN; k++) stone.add(slab(0.3, AH - 0.012, 0.26, 0.04), STONE, F.clone().multiply(mat4(s * 1.42, A0 + (k + 0.5) * AH, 0)), 0.12); });
      (function () {
        var g = new THREE.PlaneGeometry(2.6, 1, FINE ? 52 : 26, 14), p = g.attributes.position, q = []; for (var e = 0; e < p.count; e++) { var X = p.getX(e), t = p.getY(e) + 0.5, h = AY + 1.3 * AQ * Math.sqrt(Math.max(0, 1 - X * X / 1.69)), Y = h * t, f = Math.sin(X * 11 + 0.35 * Math.sin(X * 3)), v = (0.86 + 0.2 * f) * (1 - 0.5 * smooth(0.9, 0, h - Y)) * (1 - 0.4 * smooth(0.55, 0, 1.3 - Math.abs(X))) * (0.72 + 0.28 * smooth(0, 1.1, Y)); p.setXYZ(e, X, Y, 0.014 * f); q.push(v, v, v); }
        g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(q, 3)); cloth.add(g, c.cloth, F.clone().multiply(mat4(0, 0, -0.03))); })();
      var s = { fill: 0, shown: -1, b: 1, box: box, lid: lid, heap: heap };
      return { group: g, setFill: function (f) { s.fill = clamp(+f || 0, 0, 1); }, bounce: function () { s.b = 0; }, _s: s };
    });

    /* ================================================================= DRAGON */
    var dragon = buildDragon(low); dragon.group.position.set(0, 1.14, -HZ + 1.97); dragon.group.scale.setScalar(1.25); room.add(dragon.group);

    /* ================================================== STALL, BOGYÓ, TUDÁSFA */
    var softM = std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    function buildStall() {
      var g = new THREE.Group(); g.name = 'merchant'; var SX = H.stallX, SZ = HZ - 1.1; g.position.set(SX, 0, SZ); g.rotation.y = Math.PI; room.add(g); solid(SX, SZ, 4.2, 1.75); // local +z = towards the hall
      var w = new Batch('grain'), c = new Batch('keep'), m = new Batch('grain'), paper = new Batch('keep'), k, a, X;
      /* counter */
      w.add(cbox(4.0, 0.1, 0.72, 0.03), 0xa8824d, mat4(0, 0.95, 0.42)); w.add(cbox(3.7, 0.12, 0.56, 0.02), OAK_D, mat4(0, 0.06, 0.42));
      for (k = 0; k < 9; k++) w.add(cbox(0.4, 0.8, 0.07, 0.02), k % 2 ? OAK : 0x9c7446, mat4(-1.64 + k * 0.41, 0.5, 0.66), 0.08);
      for (k = 0; k < 3; k++) { X = -1.23 + k * 1.23; w.add(cbox(0.9, 0.5, 0.05, 0.03), TONE.shopPanel, mat4(X, 0.52, 0.7)); m.add(torus(0.13, 0.022, 4, 16), GOLD, mat4(X, 0.52, 0.735)); m.add(ball(0.055, 8, 6), 0xd94f6a, mat4(X, 0.52, 0.735)); }
      [-1, 1].forEach(function (s) { w.add(cbox(0.07, 0.8, 0.6, 0.02), OAK, mat4(s * 1.87, 0.5, 0.4)); [[0.68, 3.1], [-0.68, 3.5]].forEach(function (q) { w.add(cyl(0.062, 0.072, q[1], 10), OAK, mat4(s * 1.92, q[1] / 2, q[0])); w.add(cbox(0.19, 0.12, 0.19, 0.03), OAK_D, mat4(s * 1.92, 0.06, q[0])); });
        w.add(slab(0.46, 0.6, 0.04, 0.015), 0x9c7446, mat4(s * 1.92, 0.5, 0.38, 0, s * Math.PI / 2)); w.add(slab(0.3, 0.44, 0.04, 0.015), TONE.shopPanel, mat4(s * 1.94, 0.5, 0.38, 0, s * Math.PI / 2)); });
      w.add(cbox(3.7, 0.05, 0.46, 0.015), 0xa8824d, mat4(0, 0.52, 0.39)); // a shelf under the counter
      if (HID) (function () { // halls 4 to 8: one can walk round it. Boards below, the drape hangs from a rail on rings, and Bogyó's berry is painted on the back
        var B = mat4(0, 0, 0, 0, Math.PI); function b(W, h, col, x, y, z, j) { w.add(slab(W, h, 0.05, 0.015), col, B.clone().multiply(mat4(x, y, z)), j); }
        for (var k = 0; k < 9; k++) b(0.408, 0.92, k % 2 ? OAK : 0x9c7446, -1.652 + k * 0.413, 0.5, 0.765, 0.08); [0.1, 0.92].forEach(function (y) { b(3.76, 0.11, OAK_D, 0, y, 0.8); }); b(1.3, 0.56, TONE.shopPanel, 0, 0.51, 0.8); [-1, 1].forEach(function (s) { b(0.8, 0.4, TONE.shopPanel, s * 1.2, 0.51, 0.8); m.add(torus(0.1, 0.016, 4, 14), GOLD, B.clone().multiply(mat4(s * 1.2, 0.51, 0.83))); });
        m.add(torus(0.2, 0.022, 4, 18), GOLD, B.clone().multiply(mat4(0, 0.51, 0.83))); [[-0.065, -0.05], [0.07, -0.03]].forEach(function (q) { m.add(ball(1, 9, 6), 0xd94f6a, B.clone().multiply(mat4(q[0], 0.51 + q[1], 0.832, 0, 0, 0, 0.062, 0.062, 0.03))); }); m.add(tube([[-0.06, 0.01, 0], [-0.02, 0.09, 0], [0.05, 0.13, 0], [0.075, 0.03, 0]], 0.008, 6, 4), 0x6f9a4a, B.clone().multiply(mat4(0, 0.51, 0.84)));
        w.add(cyl(0.035, 0.035, 3.84, 8), 0xa8824d, mat4(0, 3.36, -0.7, 0, 0, Math.PI / 2)); for (k = 0; k < 9; k++) m.add(torus(0.055, 0.01, 4, 10), GOLD, mat4(-1.75 + k * 0.4375, 3.345, -0.7, 0, Math.PI / 2));
        b(2.5, 0.4, OAK, 0, 3.55, -0.8);
      })();
      w.add(cyl(0.055, 0.055, 3.9, 8), 0xa8824d, mat4(0, 2.96, 0.05, 0, 0, Math.PI / 2)); [-1, 1].forEach(function (s) { w.add(cbox(0.1, 0.1, 1.45, 0.02), OAK, mat4(s * 1.92, 2.96, 0)); });
      /* striped awning with a scalloped edge */
      for (k = 0; k < 12; k++) {
        X = -2.07 + (k + 0.5) * 4.14 / 12; var col = k % 2 ? 0xf3e4c4 : TONE.awning, W = 4.14 / 12;
        var ag = new THREE.PlaneGeometry(W, 1.74, 1, 5), ap = ag.attributes.position; for (a = 0; a < ap.count; a++) { var v = 0.5 - ap.getY(a) / 1.74; ap.setXYZ(a, ap.getX(a), 3.58 - v * 0.48 - 0.12 * Math.sin(v * Math.PI), P3 && !HID ? -0.62 + v * 1.54 : -0.78 + v * 1.7); } ag.computeVertexNormals();
        c.add(ag, col, mat4(X, 0, 0)); c.add(new THREE.CircleGeometry(W / 2, 8, Math.PI, Math.PI), col, mat4(X, 3.0, 0.925)); c.add(new THREE.PlaneGeometry(W, 0.1), col, mat4(X, 3.05, 0.925));
      }
      /* back drape; where one can walk round, with a golden hem just above the boards */
      var dg = new THREE.PlaneGeometry(3.75, 3.2, FINE ? 90 : 40, 1), dp = dg.attributes.position, dc = []; for (k = 0; k < dp.count; k++) { var f = Math.sin(dp.getX(k) * 9); dp.setZ(k, 0.05 * f); _col.set(TONE.shopCloth).multiplyScalar((HID ? 0.95 + 0.3 * f : 0.72 + 0.2 * f) * (dp.getY(k) > 0 ? 0.8 : 1)); dc.push(_col.r, _col.g, _col.b); } dg.computeVertexNormals(); dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3)); c.add(dg, 0xffffff, mat4(0, 1.75, P3 && !HID ? -0.54 : -0.7)); // in the tower a column stands right behind it
      if (HID) [-1, 1].forEach(function (s) { [[1.17, 0.13], [1.3, 0.035]].forEach(function (q) { var h = new THREE.PlaneGeometry(3.75, q[1], FINE ? 90 : 40, 1), p = h.attributes.position, u = []; for (var e = 0; e < p.count; e++) { var f = Math.sin(p.getX(e) * 9); p.setZ(e, 0.05 * f + s * 0.008); u.push(0.8 + 0.25 * f, 0.8 + 0.25 * f, 0.8 + 0.25 * f); } h.computeVertexNormals(); h.setAttribute('color', new THREE.Float32BufferAttribute(u, 3)); c.add(h, 0xe0a83f, mat4(0, q[0], -0.7)); }); });
      /* wares: carpets, a basket of berries, scales weighing dragon scales, a party hat, a bell */
      [0x9c2a33, 0x1f7a80, 0x6a3f9c, 0xd09a30].forEach(function (q, k) { var F = mat4(1.32 + (k % 2) * 0.3, 1.1 + (k > 1 ? 0.19 : 0), 0.4 + (k > 1 ? 0.03 : 0), Math.PI / 2, 0, 0); c.add(cyl(0.115, 0.115, 0.56, 12), q, F); c.add(torus(0.075, 0.014, 4, 14), 0xf6e2b8, F.clone().multiply(mat4(0, 0.282, 0, Math.PI / 2))); c.add(torus(0.03, 0.012, 4, 10), 0xf6e2b8, F.clone().multiply(mat4(0, 0.282, 0, Math.PI / 2))); m.add(torus(0.117, 0.012, 4, 14), GOLD, F.clone().multiply(mat4(0, 0.12, 0, Math.PI / 2))); });
      w.add(lathe([[0.001, 0.02], [0.17, 0], [0.25, 0.2], [0.27, 0.21], [0.24, 0.14], [0.001, 0.14]], 12), 0xb08850, mat4(-1.55, 1.0, 0.42)); w.add(tube([[-0.24, 0.2, 0], [-0.17, 0.42, 0], [0, 0.5, 0], [0.17, 0.42, 0], [0.24, 0.2, 0]], 0.016, 12, 5), 0xb08850, mat4(-1.55, 1.0, 0.42));
      for (k = 0; k < 16; k++) { a = k * 2.4; var R = 0.055 * Math.sqrt(k); c.add(ball(0.058, 7, 5), [0xc22f4d, 0x7a2f7a, 0xe0556a][k % 3], mat4(-1.55 + Math.cos(a) * R, 1.21 + 0.07 * (1 - R / 0.23), 0.42 + Math.sin(a) * R)); }
      m.add(lathe([[0.13, 0], [0.12, 0.03], [0.03, 0.05], [0.02, 0.45], [0.035, 0.48], [0.001, 0.52]], 10), GOLD, mat4(-0.86, 1.0, 0.45)); m.add(cbox(0.56, 0.025, 0.03, 0.005), GOLD, mat4(-0.86, 1.44, 0.45, 0, 0, 0.1));
      [-1, 1].forEach(function (s) { var x = -0.86 + s * 0.27, y = 1.44 + s * 0.027; m.add(lathe([[0.001, 0], [0.08, 0.012], [0.125, 0.045], [0.118, 0.045], [0.001, 0.02]], 12), GOLD, mat4(x, y - 0.29, 0.45)); [0, 2.1, 4.2].forEach(function (q) { m.add(tube([[0, 0, 0], [Math.cos(q) * 0.06, -0.13, Math.sin(q) * 0.06], [Math.cos(q) * 0.118, -0.25, Math.sin(q) * 0.118]], 0.004, 2, 3), GOLD, mat4(x, y, 0.45)); }); });
      for (k = 0; k < 7; k++) m.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 6), k % 2 ? 0x37c0b0 : 0x5b8fe0, mat4(-1.13 + 0.05 * Math.cos(k * 2.4), 1.16 + 0.012 * k, 0.45 + 0.045 * Math.sin(k * 2.4), 0.2 * Math.sin(k), 0, 0.2)); // pikkely
      m.add(ball(0.05, 8, 6), 0x9a9aa8, mat4(-0.59, 1.235, 0.45));
      m.add(lathe([[0.001, 0.115], [0.04, 0.11], [0.065, 0.05], [0.085, 0.02], [0.085, 0]], 12), GOLD, mat4(0.62, 1.0, 0.56)); m.add(ball(0.016, 6, 5), GOLD, mat4(0.62, 1.125, 0.56));
      w.add(cyl(0.02, 0.09, 0.2, 8), OAK_D, mat4(0.98, 1.1, 0.42)); for (k = 0; k < 5; k++) c.add(cyl(0.022 + 0.022 * (4 - k), 0.022 + 0.022 * (5 - k), 0.07, 12, true), [0xf0486a, 0xffd447, 0x35b6b0][k % 3], mat4(0.98, 1.24 + k * 0.07, 0.42)); c.add(ball(0.035, 7, 5), 0xfff4dc, mat4(0.98, 1.59, 0.42));
      /* two paper-warm lanterns under the awning */
      [-1, 1].forEach(function (s) { X = s * 1.5; m.add(cyl(0.006, 0.006, 0.42, 4), IRON, mat4(X, 2.76, 0.5)); m.add(cyl(0.03, 0.08, 0.05, 8), GOLD, mat4(X, 2.56, 0.5)); m.add(cyl(0.08, 0.05, 0.04, 8), GOLD, mat4(X, 2.27, 0.5)); (function () { var pl = [[0.05, 0], [0.095, 0.03], [0.12, 0.075], [0.13, 0.13], [0.12, 0.185], [0.095, 0.23], [0.05, 0.26]], g = lathe(pl, 12), c = []; for (var e = 0; e < g.attributes.position.count; e++) { var y = g.attributes.position.getY(e) / 0.26 * 2 - 1, v = 1 - 0.42 * y * y; c.push(v, v * v, v * v * v); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); (HID ? paper : lampB).add(g, 0xffc873, HID ? mat4(X, 2.28, 0.5) : mat4(SX - X, 2.28, SZ - 0.5)); })(); glows.push([SX - X, 2.42, SZ - 0.55, 1]); });
      w.add(cbox(2.7, 0.62, 0.09, 0.05), OAK_D, mat4(0, 3.55, 0.86)); w.add(cbox(0.08, 0.5, 0.08, 0.01), OAK, mat4(-1, 3.3, 0.78)); w.add(cbox(0.08, 0.5, 0.08, 0.01), OAK, mat4(1, 3.3, 0.78));
      g.add(w.mesh(mWood, true), m.mesh(mMetal, true), c.mesh(mCloth, true)); if (HID) g.add(new THREE.Mesh(paper.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: lampC })));
      var t = tex(signCanvas(1024, 210, TONE.shopSign[0], TONE.shopSign[1], TONE.shopSign[2], '#3a1f42', function (q, x, y, s) { // a berry sprig
        q.save(); q.translate(x, y); q.scale(s / 100, s / 100); q.strokeStyle = '#8fc46a'; q.lineWidth = 6; q.beginPath(); q.moveTo(28, 52); q.quadraticCurveTo(34, 16, 62, 6); q.quadraticCurveTo(70, 26, 72, 48); q.stroke(); q.fillStyle = '#8fc46a'; q.beginPath(); q.ellipse(84, 14, 20, 9, 0.3, 0, TAU); q.fill();
        [[28, 68], [74, 64]].forEach(function (b) { q.fillStyle = '#e8506e'; q.beginPath(); q.arc(b[0], b[1], 23, 0, TAU); q.fill(); q.fillStyle = '#ffd0d8'; q.beginPath(); q.arc(b[0] - 8, b[1] - 8, 6, 0, TAU); q.fill(); }); q.restore();
      }, 'Bogyó boltja'));
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.533), std({ map: t, roughness: 0.8, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.6 })); sign.position.set(0, 3.55, 0.912); g.add(sign);
      return g;
    }

    /* Bogyó, a plump fruit bat. Modelled standing up, then hung from the beam by the feet. */
    function buildBat(stall) {
      var FUR = new THREE.Color(0x8a4a26), DARK = new THREE.Color(0x4a2618), GOLDEN = new THREE.Color(0xf09a35), PALE = new THREE.Color(0xf8d6a0), VEST = new THREE.Color(0x2c8a63), SKIN = 0x5a3040, PINK = new THREE.Color(0xe88a80);
      var hang = new THREE.Group(); hang.position.set(0, 2.96, 0.05); hang.name = 'bat'; stall.add(hang);
      var bodyM = softM.clone(); bodyM.userData = Object.assign({}, softM.userData, { figure: true }); // he sits in the shade of his stall all day: the lanterns keep his face bright
      function mesh(b, mat, parent) { var o = new THREE.Mesh(b.geo ? b.geo() : b, mat === softM ? bodyM : mat); o.castShadow = true; o.receiveShadow = false; parent.add(o); return o; }
      /* body in a waistcoat */
      var belly = new THREE.Group(); belly.position.y = 0.55; hang.add(belly);
      var bs = sdfOf([prim(0, 0, 0, 0.355, 0.37, 0.315, 0.1), prim(0, 0.27, -0.01, 0.275, 0.2, 0.235, 0.12), prim(-0.13, -0.32, 0.03, 0.12, 0.13, 0.12, 0.08), prim(0.13, -0.32, 0.03, 0.12, 0.13, 0.12, 0.08)]);
      function open(y) { return clamp(0.05 + (y + 0.06) * 0.42, 0.0, 0.2); } // half-width of the V neck
      var bg = clay(bs, function (x, y, z, nx, ny, nz, c) {
        if (y > 0.24 + 0.02 * Math.sin(Math.atan2(x, z) * 9)) c.copy(GOLDEN).lerp(PALE, 0.35 * smooth(0.1, 0.3, z)); // the ruff
        else if (y < -0.23) c.copy(FUR).lerp(DARK, smooth(-0.25, -0.4, y) * 0.5);
        else c.copy(VEST);
      }, [-0.48, -0.55, -0.42], [0.48, 0.56, 0.42], !FINE ? 0.055 : 0.045);
      var bb = new Batch('keep'); bb.add(bg, 0xffffff);
      function on(x, y, lift) { var z = 0.6; while (bs(x, y, z) > 0 && z > -0.1) z -= 0.004; return new THREE.Vector3(x, y, z + (lift || 0)); }
      var bib = new THREE.PlaneGeometry(1, 1, 6, 8), bp = bib.attributes.position; // cream shirt front, cut exactly along the lapels
      for (var i = 0; i < bp.count; i++) { var by = -0.065 + (bp.getY(i) + 0.5) * 0.36, q = on(bp.getX(i) * 2 * open(by), by, 0.007); bp.setXYZ(i, q.x, q.y, q.z); } bib.computeVertexNormals(); bb.add(bib, 0xfbe6bd);
      for (i = 0; i < 20; i++) { var fa = i / 20 * TAU, fr = 0.42, fy = 0.235; while (bs(Math.sin(fa) * fr, fy, Math.cos(fa) * fr) > 0 && fr > 0.1) fr -= 0.004; bb.add(ball(1, 7, 5), [0xf09a35, 0xf5aa4c, 0xe88f30][i % 3], mat4(Math.sin(fa) * (fr - 0.012), fy + 0.02 * (i % 2), Math.cos(fa) * (fr - 0.012), 0, fa, 0.35 * (i % 2 ? 1 : -1), 0.05, 0.085, 0.032)); } // fluffy ruff
      [-1, 1].forEach(function (s) { var p = []; for (var k = 0; k <= 8; k++) { var y = -0.06 + k * 0.04; p.push(on(s * open(y), y, 0.008)); } bb.add(tube(p, 0.017, 12, 5), 0xf2b441); });
      var hem = []; for (var k = 0; k < 28; k++) { var a = k / 28 * TAU, r = 0.42; while (bs(Math.sin(a) * r, -0.235, Math.cos(a) * r) > 0 && r > 0.1) r -= 0.004; hem.push(new THREE.Vector3(Math.sin(a) * r, -0.235, Math.cos(a) * r)); }
      bb.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hem, true), 40, 0.015, 5, true), 0xf2b441);
      [-0.09, -0.165].forEach(function (y) { var q = on(0.0, y, 0.01); bb.add(ball(0.026, 8, 6), 0xffcf55, mat4(q.x, q.y, q.z, 0, 0, 0, 1, 1, 0.6)); });
      var ch = []; for (k = 0; k <= 8; k++) { var u = k / 8; ch.push(on(0.03 + u * 0.17, -0.1 + 0.0 * u + 0.05 * Math.sin(u * Math.PI), 0.012)); } bb.add(tube(ch, 0.007, 16, 4), 0xffe08a); // watch chain (it dangles towards the head: gravity is on his side)
      mesh(bb, softM, belly);
      /* feet gripping the beam */
      var fb = new Batch('keep'); [-1, 1].forEach(function (s) { fb.add(tube([[s * 0.13, 0.22, 0.03], [s * 0.12, 0.1, 0.0], [s * 0.115, 0.05, -0.02]], 0.03, 6, 6), SKIN); [-0.045, 0, 0.045].forEach(function (d) { fb.add(tube([[s * 0.115 + d * 0.4, 0.07, -0.02], [s * 0.115 + d, 0.068, 0.045], [s * 0.115 + d, 0.01, 0.075], [s * 0.115 + d, -0.05, 0.05]], 0.017, 8, 5), SKIN); fb.add(new THREE.ConeGeometry(0.014, 0.05, 5), 0xf4e4c8, mat4(s * 0.115 + d, -0.065, 0.03, 2.4)); }); }); mesh(fb, softM, hang);
      /* wings folded like a cloak */
      var wb = new Batch('keep'), sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.14, 0.13, 0.33, 0.1); sh.quadraticCurveTo(0.42, -0.2, 0.4, -0.56); sh.quadraticCurveTo(0.31, -0.46, 0.26, -0.68); sh.quadraticCurveTo(0.19, -0.54, 0.1, -0.7); sh.quadraticCurveTo(0.07, -0.55, 0, -0.56); sh.lineTo(0, 0);
      function bow(x) { return 0.1 * Math.sin(x * 6.5) - 0.02; }
      var wg = new THREE.ShapeGeometry(sh, 6), wp = wg.attributes.position; for (k = 0; k < wp.count; k++) wp.setZ(k, bow(wp.getX(k))); wg.computeVertexNormals(); wb.add(wg, 0x8c4a58);
      [[[0, 0], [0.15, 0.1], [0.33, 0.1]], [[0.33, 0.1], [0.415, -0.2], [0.4, -0.56]], [[0.33, 0.1], [0.32, -0.3], [0.26, -0.68]], [[0.33, 0.1], [0.2, -0.3], [0.1, -0.7]]].forEach(function (b, q) { wb.add(tube(b.map(function (v) { return [v[0], v[1], bow(v[0]) + 0.005]; }), q ? 0.013 : 0.03, 9, 5), SKIN); });
      wb.add(ball(0.036, 8, 6), SKIN, mat4(0.33, 0.1, bow(0.33))); wb.add(tube([[0.33, 0.1, bow(0.33)], [0.35, 0.18, 0.09], [0.32, 0.22, 0.13]], 0.016, 6, 5), SKIN); wb.add(new THREE.ConeGeometry(0.015, 0.055, 5), 0xf4e4c8, mat4(0.31, 0.235, 0.145, 0.7, 0, 0.5));
      var wG = wb.geo(), wings = [-1, 1].map(function (s) { var g = new THREE.Group(); g.position.set(s * 0.25, 0.86, 0.06); hang.add(g); var o = mesh(wG, softM, g); o.scale.x = s; return g; });
      /* head */
      var head = new THREE.Group(); head.position.set(0, 1.2, 0.05); hang.add(head);
      var H = [prim(0, 0.02, -0.02, 0.33, 0.305, 0.29, 0.1), prim(-0.17, -0.09, 0.08, 0.17, 0.15, 0.17, 0.1), prim(0.17, -0.09, 0.08, 0.17, 0.15, 0.17, 0.1), prim(0, -0.045, 0.27, 0.125, 0.095, 0.19, 0.1), prim(0, 0.2, 0.1, 0.12, 0.1, 0.1, 0.12)], hs = sdfOf(H);
      var hg = clay(hs, function (x, y, z, nx, ny, nz, c) {
        var ax = Math.abs(x); c.copy(FUR).lerp(GOLDEN, 0.75 * smooth(-0.02, -0.18, y) * smooth(0.12, 0.24, ax)); c.lerp(PALE, 0.95 * smooth(0.2, 0.3, z) * smooth(0.17, 0.1, ax)); c.lerp(PALE, 0.8 * smooth(0.0, -0.1, y) * smooth(0.02, 0.14, z) * smooth(0.2, 0.1, ax));
        c.lerp(PINK, 0.55 * smooth(0.085, 0.03, Math.hypot(ax - 0.23, y + 0.07, z - 0.2))); c.lerp(DARK, 0.45 * smooth(0.18, 0.32, y) * smooth(0.12, 0, ax));
      }, [-0.42, -0.34, -0.38], [0.42, 0.4, 0.54], !FINE ? 0.046 : 0.038);
      var hb = new Batch('keep'); hb.add(hg, 0xffffff);
      hb.add(ball(1, 10, 8), 0x3a1a20, mat4(0, 0.005, 0.452, 0, 0, 0, 0.052, 0.038, 0.036)); hb.add(ball(0.012, 6, 5), 0xffffff, mat4(0.016, 0.022, 0.48));
      var mo = []; for (k = -8; k <= 8; k++) { var mx = k / 8 * 0.118, my = -0.078 - 0.03 * Math.sin(Math.abs(k / 8) * Math.PI * 0.86) + 0.03 * Math.pow(Math.abs(k / 8), 4), z = 0.6; while (hs(mx, my, z) > 0 && z > 0) z -= 0.004; mo.push([mx, my, z]); } hb.add(tube(mo, 0.0075, 28, 5), 0x3a1a20); [-1, 1].forEach(function (s) { hb.add(new THREE.ConeGeometry(0.014, 0.042, 6), 0xffffff, mat4(s * 0.05, -0.122, mo[8 + s * 3][2] - 0.012, Math.PI)); });
      [-1, 1].forEach(function (s) { // big soft ears and cheek tufts
        var F = mat4(s * 0.2, 0.2, -0.03, -0.12, s * 0.25, -s * 0.5); hb.add(ball(1, 12, 9), 0x6a3620, F.clone().multiply(mat4(0, 0.17, 0, 0, 0, 0, 0.125, 0.23, 0.055))); hb.add(ball(1, 12, 9), 0xe89a86, F.clone().multiply(mat4(0, 0.165, 0.028, 0, 0, 0, 0.088, 0.18, 0.04)));
        [0, 1, 2].forEach(function (q) { hb.add(new THREE.ConeGeometry(0.04, 0.13, 6), 0xf09a35, mat4(s * (0.31 - q * 0.01), -0.05 - q * 0.06, 0.05, 0, 0, -s * (1.75 + q * 0.3))); });
      });
      [-0.05, 0, 0.05].forEach(function (d) { hb.add(new THREE.ConeGeometry(0.03, 0.14, 6), 0x6a3620, mat4(d, 0.35, 0.05, 0.4, 0, -d * 9)); }); // tousled fringe
      // bow tie
      [-1, 1].forEach(function (s) { hb.add(new THREE.ConeGeometry(0.075, 0.15, 7), 0xd9445c, mat4(s * 0.075, -0.31, 0.19, 0, 0, s * Math.PI / 2, 1, 1, 0.55)); }); hb.add(ball(0.035, 8, 6), 0xf06a7c, mat4(0, -0.31, 0.205));
      mesh(hb, softM, head);
      var jaw = new THREE.Group(); jaw.position.set(0, -0.085, 0.14); head.add(jaw); var jb = new Batch('keep'); jb.add(ball(1, 12, 8), 0xf0c890, mat4(0, -0.03, 0.12, 0, 0, 0, 0.088, 0.04, 0.145)); jb.add(ball(1, 10, 6), 0x5a1418, mat4(0, -0.012, 0.125, 0, 0, 0, 0.078, 0.028, 0.13)); jb.add(ball(1, 8, 6), 0xe8636a, mat4(0, 0.004, 0.15, 0, 0, 0, 0.045, 0.016, 0.08)); mesh(jb, softM, jaw);
      var et = tex(canvas(256, 128, function (g) { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 256, 128); function el(r, f, x, y) { g.fillStyle = f; g.beginPath(); g.arc(64 + x, 64 + y, r, 0, TAU); g.fill(); } el(33, '#5a2a10', 0, 0); el(31, '#b8641c', 0, 0); el(24, '#e8963a', 0, 7); el(22, '#1e0f12', 0, 0); el(8.5, '#fff', 9, -10 * HL); el(4, '#fff', -9, 9 * HL); }));
      var em = std({ map: et, roughness: 0.15, emissiveMap: et, emissive: 0xffffff, emissiveIntensity: 0.2 }), ER = 0.098, eg = new THREE.SphereGeometry(ER, 18, 12), lb = new Batch('keep'), lash = [];
      lb.add(new THREE.SphereGeometry(ER * 1.1, 18, 7, 0, TAU, 0, Math.PI / 2), 0x9c5a30); for (k = 0; k <= 12; k++) { a = Math.PI * k / 12; lash.push([Math.cos(a) * ER * 1.1, 0, Math.sin(a) * ER * 1.1]); } lb.add(tube(lash, 0.009, 16, 5), 0x3a1a20); var lg2 = lb.geo();
      var lids = [-1, 1].map(function (s) { var e = new THREE.Group(); e.position.set(s * 0.138, 0.075, 0.205); e.rotation.y = s * 0.24; head.add(e); var b = new THREE.Mesh(eg, em); b.rotation.y = -s * 0.2; e.add(b); return mesh(lg2, softM, e); });
      /* spectacles */
      var gb = new Batch('keep'); [-1, 1].forEach(function (s) { gb.add(torus(0.128, 0.0125, 6, 26), 0xffc83c, mat4(s * 0.148, 0.062, 0.325, 0, s * 0.2, 0)); gb.add(tube([[s * 0.272, 0.075, 0.3], [s * 0.325, 0.085, 0.16], [s * 0.33, 0.1, -0.02]], 0.009, 8, 4), 0xffc83c); }); gb.add(tube([[-0.024, 0.075, 0.345], [0, 0.098, 0.355], [0.024, 0.075, 0.345]], 0.011, 6, 5), 0xffc83c); mesh(gb, mMetal, head);
      hang.rotation.z = Math.PI;
      /* idle */
      var talkOn = false, amt = 0;
      return {
        group: stall, face: head, talk: function (on) { talkOn = !!on; },
        update: function (dt, t) {
          amt += ((talkOn ? 1 : 0) - amt) * Math.min(1, dt * 9);
          var chat = amt * (0.3 + 0.7 * Math.abs(Math.sin(t * 9.1) * Math.sin(t * 3.7 + 1) + 0.3 * Math.sin(t * 15.1))), br = Math.sin(t * 1.9);
          hang.rotation.set(0.03 * Math.sin(t * 0.9), 0.1 * Math.sin(t * 0.37), Math.PI + 0.045 * Math.sin(t * 1.15) + amt * 0.03 * Math.sin(t * 3.3));
          belly.scale.set(1 + 0.012 * br, 1, 1 + 0.025 * br);
          head.rotation.set(TILT + 0.04 * Math.sin(t * 0.8) + chat * 0.07, 0.13 * Math.sin(t * 0.53), 0.1 * Math.sin(t * 0.71) + amt * 0.05 * Math.sin(t * 2.3));
          jaw.rotation.x = 0.02 + chat * 0.5;
          var bl = (t * 0.31 + 0.2) % 1; bl = bl > 0.95 ? Math.sin((bl - 0.95) / 0.05 * Math.PI) : 0; lids[0].rotation.x = lids[1].rotation.x = -0.72 + bl * 1.15;
          wings[0].rotation.set(0, -0.35 + 0.05 * br, 0.06 + 0.03 * br + amt * (0.35 + 0.22 * Math.sin(t * 2.9))); // one wing gestures
          wings[1].rotation.set(0, 0.35 - 0.05 * br, -0.06 - 0.03 * br - amt * 0.12 * Math.max(0, Math.sin(t * 1.7)));
        }
      };
    }

    /* The tudásfa: more leaves, blossoms and light with every point learned. */
    function buildTree() {
      var g = new THREE.Group(); g.name = 'tree'; var TX = H.treeX, TZ = HZ - 1.2; g.position.set(TX, 0, TZ); g.rotation.y = Math.PI; room.add(g); solid(TX, TZ, 1.75, 1.75);
      var st = new Batch('grain'), bark = 0x8a6248, k, a;
      st.add(cbox(1.5, 0.14, 1.5, 0.05), STONE_D, mat4(0, 0.07, 0)); st.add(lathe([[0.5, 0.14], [0.52, 0.2], [0.46, 0.26], [0.62, 0.55], [0.74, 0.68], [0.8, 0.7], [0.8, 0.8], [0.72, 0.82], [0.66, 0.74], [0.001, 0.74]], 16), STONE_L, mat4(0, 0, 0));
      for (k = 0; k < 8; k++) { a = (k + 0.5) / 8 * TAU; st.add(cbox(0.1, 0.36, 0.08, 0.02), STONE, mat4(Math.sin(a) * 0.58, 0.44, Math.cos(a) * 0.58, 0.42, a, 0)); }
      st.add(ball(1, 14, 6), 0x5a8a46, mat4(0, 0.74, 0, 0, 0, 0, 0.66, 0.1, 0.66)); for (k = 0; k < 7; k++) { a = k * 2.3; st.add(new THREE.IcosahedronGeometry(0.06 + 0.02 * (k % 3), 0), k % 2 ? STONE_L : 0x79a860, mat4(Math.sin(a) * 0.45, 0.8, Math.cos(a) * 0.45, k, k, 0)); }
      function limb(p, r0, r1, seg) { // tapering branch
        var path = new THREE.CatmullRomCurve3(p.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); })), q = new THREE.TubeGeometry(path, seg, 1, 7), P = q.attributes.position, v = new THREE.Vector3();
        for (var i = 0; i < P.count; i++) { var u = Math.floor(i / 8) / seg, r = r0 + (r1 - r0) * Math.pow(u, 0.7); path.getPointAt(u, v); P.setXYZ(i, v.x + (P.getX(i) - v.x) * r, v.y + (P.getY(i) - v.y) * r, v.z + (P.getZ(i) - v.z) * r); } q.computeVertexNormals(); st.add(q, bark);
      }
      limb([[0.1, 0.72, 0.02], [0.2, 1.0, 0.06], [-0.02, 1.25, 0.02], [-0.14, 1.5, -0.03], [0.02, 1.78, 0], [0.06, 2.1, 0]], 0.17, 0.05, 14);
      limb([[0.14, 1.08, 0.04], [0.4, 1.2, 0.1], [0.68, 1.42, 0.12]], 0.085, 0.03, 7); limb([[-0.12, 1.42, 0], [-0.4, 1.46, 0.08], [-0.68, 1.7, 0.08]], 0.08, 0.03, 7); limb([[-0.02, 1.7, 0], [0.25, 1.78, -0.1], [0.48, 1.98, -0.12]], 0.06, 0.025, 6); limb([[-0.04, 1.28, 0.03], [-0.1, 1.42, 0.3], [-0.14, 1.52, 0.5]], 0.06, 0.025, 6);
      for (k = 0; k < 5; k++) { a = k * TAU / 5 + 0.3; limb([[0.1, 0.86, 0.02], [0.1 + Math.sin(a) * 0.18, 0.8, Math.cos(a) * 0.18], [0.1 + Math.sin(a) * 0.36, 0.76, Math.cos(a) * 0.36]], 0.07, 0.02, 4); }
      g.add(st.mesh(mStone, true));
      var crown = new THREE.Group(); g.add(crown);
      var PADS = [[0.72, 1.5, 0.12, 0.36, 0.23], [-0.72, 1.78, 0.08, 0.38, 0.25], [0.5, 2.06, -0.12, 0.33, 0.22], [-0.14, 1.6, 0.52, 0.29, 0.2], [0.04, 2.3, 0, 0.44, 0.29], [-0.38, 2.08, -0.16, 0.3, 0.21]];
      var pm = std({ color: TONE.pad[0], emissive: TONE.pad[1], emissiveIntensity: 0.25, roughness: 0.9 }), pads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, FINE ? 4 : 2), pm, PADS.length); pads.castShadow = true;
      var NL = !FINE ? 260 : 520, NB = !FINE ? 30 : 54, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.4, 0.55, 0.12, 0, 1.25, 0, -0.4, 0.55, 0.12], 3)); lg.setIndex([0, 1, 2, 0, 2, 3]); lg.computeVertexNormals();
      var lm = std({ color: 0xffffff, emissive: TONE.leafGlow, emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide }), leaves = new THREE.InstancedMesh(lg, lm, NL);
      var bs = new THREE.Shape(); for (k = 0; k <= 20; k++) { a = k / 20 * TAU; var R = 0.45 + 0.55 * Math.abs(Math.sin(a * 2.5)); k ? bs.lineTo(Math.sin(a) * R, Math.cos(a) * R) : bs.moveTo(0, R); }
      var fb = new Batch('keep'); fb.add(new THREE.ShapeGeometry(bs), 0xffffff); fb.add(new THREE.CircleGeometry(0.28, 6), 0xffc040, mat4(0, 0, 0.06)); var blooms = new THREE.InstancedMesh(fb.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), NB);
      var N = NL + NB, pos = new Float32Array(N * 3), quat = new Float32Array(N * 4), size = new Float32Array(N), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZZ = new THREE.Vector3(0, 0, 1), cA = new THREE.Color(TONE.leaves[0]), cB = new THREE.Color(TONE.leaves[1]), cC = new THREE.Color(TONE.leaves[2]);
      for (k = 0; k < N; k++) {
        var p = PADS[k % 6 === 5 ? 4 : k % 6], leaf = k < NL; a = rnd() * TAU; var h = leaf ? rr(-0.55, 1) : rr(-0.1, 0.95), q = Math.sqrt(1 - h * h); n.set(Math.cos(a) * q, h, Math.sin(a) * q); if (!leaf && n.z < 0 && rnd() < 0.7) n.z = -n.z; if (k % 6 === 5) p = PADS[5];
        pos[k * 3] = p[0] + n.x * p[3] * 1.02; pos[k * 3 + 1] = p[1] + n.y * p[4] * 1.05; pos[k * 3 + 2] = p[2] + n.z * p[3] * 1.02;
        if (leaf) { n.x += rr(-0.8, 0.8); n.y = n.y * 0.4 + rr(-0.75, 0.35); n.z += rr(-0.8, 0.8); Q.setFromUnitVectors(UP, n.normalize()); Q2.setFromAxisAngle(UP, rnd() * TAU); Q.multiply(Q2); size[k] = rr(0.09, 0.14); _col.copy(cC).lerp(cA, rnd()).lerp(cB, h > 0.3 ? rnd() * 0.8 : 0); leaves.setColorAt(k, _col); }
        else { n.y += 0.25; Q.setFromUnitVectors(ZZ, n.normalize()); for (var e = 0; e < 3; e++) pos[k * 3 + e] += [n.x, n.y, n.z][e] * 0.06; size[k] = rr(0.07, 0.1); _col.set([0xff9fcb, 0xffe48a, 0xff6fae][k % 3]); blooms.setColorAt(k - NL, _col); }
        quat[k * 4] = Q.x; quat[k * 4 + 1] = Q.y; quat[k * 4 + 2] = Q.z; quat[k * 4 + 3] = Q.w;
      }
      crown.add(pads, leaves, blooms);
      // gems around the pot, a halo behind the crown and fireflies
      var gemM = new THREE.MeshBasicMaterial({ color: 0x1f6a60 }), gb = new Batch('keep'); for (k = 0; k < 8; k++) { a = k / 8 * TAU; gb.add(new THREE.OctahedronGeometry(0.075, 0), 0xffffff, mat4(Math.sin(a) * 0.605, 0.47, Math.cos(a) * 0.605, 0.42, a, 0, 0.8, 1.4, 0.5)); } g.add(new THREE.Mesh(gb.geo(), gemM));
      function pts(list, size, color) { var q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(list, 3)); var o = new THREE.Points(q, new THREE.PointsMaterial({ size: size, map: glowT, color: color, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.renderOrder = 6; o.frustumCulled = false; g.add(o); return o; }
      var halo = new THREE.Mesh(new THREE.PlaneGeometry(5.2, 4.8), new THREE.MeshBasicMaterial({ map: glowT, color: TONE.treeHalo, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.set(0, 1.9, -0.85); halo.renderOrder = 6; g.add(halo); var fl = []; for (k = 0; k < 26; k++) fl.push(rr(-1.2, 1.2), rr(0.9, 2.8), rr(-0.5, 1)); var fly = pts(fl, 0.13, 0xfff0a0);
      var pt = tex(signCanvas(512, 120, TONE.treeSign[0], TONE.treeSign[1], TONE.treeSign[2], '#2a1a14', function (c, x, y, s) { c.save(); c.translate(x + s / 2, y + s / 2); c.strokeStyle = '#d99a3f'; c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(0, s * 0.48); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#5fd8b0'; [[0, -0.22], [-0.25, 0.02], [0.25, 0.02]].forEach(function (q) { c.beginPath(); c.arc(q[0] * s, q[1] * s, s * 0.23, 0, TAU); c.fill(); }); c.restore(); }, 'Tudásfa'));
      var plaque = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.234), std({ map: pt, roughness: 0.8, emissiveMap: pt, emissive: 0xffffff, emissiveIntensity: 0.55 })); plaque.position.set(0, 0.27, 0.8); plaque.rotation.x = -0.3; g.add(plaque);
      var pb = new THREE.Mesh(cbox(1.08, 0.3, 0.05, 0.015), mWoodPlain); pb.position.set(0, 0.262, 0.772); pb.rotation.x = -0.3; pb.castShadow = true; g.add(pb);
      var goal = 0, shown = -1, M = new THREE.Matrix4(), V = new THREE.Vector3(), S = new THREE.Vector3(), g0 = new THREE.Color(0x1f6a60), g1 = new THREE.Color(0x9dffe0);
      function lay() {
        for (var k = 0; k < PADS.length; k++) { var p = PADS[k], f = 0.4 + 0.55 * shown; V.set(p[0], p[1], p[2]); Q.identity(); S.set(p[3] * f, p[4] * f, p[3] * f); M.compose(V, Q, S); pads.setMatrixAt(k, M); }
        for (k = 0; k < N; k++) {
          var leaf = k < NL, at = leaf ? k / NL * 0.94 - 0.2 : 0.12 + (k - NL) / NB * 0.82, s = size[k] * smooth(at, at + 0.06, shown + 0.001), pi = k % 6, c = PADS[pi], sq = 0.52 + 0.48 * shown;
          V.set(c[0] + (pos[k * 3] - c[0]) * sq, c[1] + (pos[k * 3 + 1] - c[1]) * sq, c[2] + (pos[k * 3 + 2] - c[2]) * sq); Q.set(quat[k * 4], quat[k * 4 + 1], quat[k * 4 + 2], quat[k * 4 + 3]); S.set(s, s, s); M.compose(V, Q, S); if (leaf) leaves.setMatrixAt(k, M); else blooms.setMatrixAt(k - NL, M);
        }
        pads.instanceMatrix.needsUpdate = leaves.instanceMatrix.needsUpdate = blooms.instanceMatrix.needsUpdate = true;
        lm.emissiveIntensity = 0.12 + 0.65 * shown * shown; pm.emissiveIntensity = 0.15 + 0.9 * shown; gemM.color.copy(g0).lerp(g1, 0.15 + 0.85 * shown);
      }
      return {
        group: g, setGrowth: function (v) { goal = clamp(+v || 0, 0, 1); },
        update: function (dt, t) {
          if (shown !== goal) { shown = shown < 0 ? goal : shown + clamp(goal - shown, -dt * 0.35, dt * 0.35); lay(); }
          crown.rotation.z = 0.012 * Math.sin(t * 0.8); crown.rotation.x = 0.01 * Math.sin(t * 0.63 + 1);
          halo.material.opacity = (0.14 + 0.66 * shown) * (1 + 0.1 * Math.sin(t * 1.4)); fly.material.opacity = (0.25 + 0.7 * shown) * (0.75 + 0.25 * Math.sin(t * 2.1)); fly.position.set(0.12 * Math.sin(t * 0.5), 0.12 * Math.sin(t * 0.37), 0.1 * Math.cos(t * 0.44));
        }
      };
    }
    var HL = -1, TILT = 0; // his eye highlights are painted upside down, because he is
    var mWoodPlain = std({ color: OAK_D, roughness: 0.75, flatShading: true });
    var merchant = buildBat(buildStall()), tree = buildTree();
    

    /* ---- lanterns on chains in the side aisles */
    if (!P3) [-3, 3].forEach(function (z) { warm(0, 6.35, z, 9, 7); warm(0, 5.2, z, 5, 6.5); });
    function lantern(x, y, z, HT, reach) {
      var k; if (!FINE) metal.add(cyl(0.012, 0.012, HT - y, 4), IRON, mat4(x, (HT + y) / 2, z));
      else for (k = 0; k < (P3 ? Math.round((HT - y) / 0.205) : P2 ? 22 : 13); k++) metal.add(torus(0.08, 0.016, 3, 6), IRON, mat4(x, y + 0.08 + k * 0.205, z, 0, k % 2 ? Math.PI / 2 : 0, 0, 0.75, 1.45, 0.75));
      metal.add(new THREE.ConeGeometry(0.25, 0.2, 6), 0xb9802f, mat4(x, y - 0.06, z)); metal.add(cyl(0.2, 0.15, 0.07, 6), 0xb9802f, mat4(x, y - 0.56, z)); metal.add(ball(0.045, 6, 4), GOLD, mat4(x, y - 0.62, z)); lampB.add(cyl(0.15, 0.125, 0.36, 6), 0xffb45a, mat4(x, y - 0.35, z));
      for (k = 0; k < 6; k++) { var a = (k + 0.5) / 6 * TAU; metal.add(!FINE ? new THREE.BoxGeometry(0.022, 0.4, 0.022) : cbox(0.022, 0.4, 0.022, 0.004), IRON, mat4(x + Math.sin(a) * 0.165, y - 0.35, z + Math.cos(a) * 0.165)); }
      glows.push([x, y - 0.35, z, 1]); warm(x, y - 0.4, z, 8, reach);
    }
    if (!P3) (P2 ? [-14.05, 14.05] : [-12.2, 12.2]).forEach(function (x) { (P2 ? [-11.92, -3.98, 3.98, 11.92] : [-9, -3, 3, 9]).forEach(function (z) { lantern(x, 4.75, z, P2 ? 9.3 : HY - 0.5, 7); }); }); // in the garden: where a rib crosses a bar
    (P3 ? [[H.stallX - 1.5, 2.42, HZ - 1.65], [H.stallX + 1.5, 2.42, HZ - 1.65]] : P2 ? [[-12.5, 2.42, 14.35], [-9.5, 2.42, 14.35]] : [[8.7, 2.42, 10.35], [11.7, 2.42, 10.35]]).forEach(function (q) { warm(q[0], q[1], q[2], 4, 4); }); LB.push(P3 ? [H.treeX, 1.9, HZ - 1.8, 0.7, 3, 2.2, 14] : P2 ? [-18.5, 1.9, 14.2, 0.7, 3, 2.2, 14] : [-10.2, 1.9, 10.2, 0.7, 3, 2.2, 14]);

    /* ---- ivy: vines in the wood batch, leaves as one instanced mesh */
    (function () {
      var L = [], C = [], k;
      function vine(pts, nrm, dens, spread) {
        var cv = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), len = cv.getLength(), n = Math.round(len * dens * (!FINE ? 0.45 : 1)), q = new THREE.Vector3();
        wood.add(new THREE.TubeGeometry(cv, Math.max(4, Math.round(len * (!FINE ? 1.6 : 3.5))), 0.018, !FINE ? 3 : 6), 0x4a3a20);
        for (var k = 0; k < n; k++) { var u = (k + rnd()) / n; cv.getPointAt(u, q); var nn = typeof nrm === 'function' ? nrm(q) : nrm, sx = nn[2], sz = -nn[0], o = rr(-spread, spread) * (1 - 0.6 * u), s = rr(0.1, 0.2) * (1.1 - 0.45 * u); L.push(mat4(q.x + sx * o + nn[0] * rr(0.02, 0.1), q.y + rr(-spread, spread) * 0.7, q.z + sz * o + nn[2] * rr(0.02, 0.1), rr(-0.75, 0.1), Math.atan2(nn[0], nn[2]) + rr(-0.6, 0.6), Math.PI + rr(-0.8, 0.8), s)); C.push(rnd()); }
      }
      if (!P2) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c, i) { // the four corners, climbing both walls
        var X = c[0] * (HX - 0.05), Z = c[1] * (HZ - 0.05), h = [6.4, 4.8, 5.6, 7][i];
        vine([[X, 0.02, Z - c[1] * 0.62], [X, h * 0.4, Z - c[1] * 0.45], [X, h * 0.7, Z - c[1] * 0.95], [X, h, Z - c[1] * 0.6]], [-c[0], 0, 0], 20, 0.3);
        vine([[X - c[0] * 0.42, 0.02, Z], [X - c[0] * 0.75, h * 0.35, Z], [X - c[0] * 0.4, h * 0.6, Z], [X - c[0] * 1.0, h * 0.85, Z]], [0, 0, -c[1]], 18, 0.26);
      });
      if (!P2) [[-1, -9, 0.6], [-1, 4.5, -0.6], [-1, 0, 0.55], [1, -4.5, 0.6], [1, 9, -0.55], [1, 0, -0.6]].forEach(function (w) { var X = w[0] * (HX - 0.32), s = w[2] > 0 ? 1 : -1, z = w[1]; vine([[X, 4.72, z - s * 0.5], [X, 4.76, z + w[2] * 0.7], [X - w[0] * 0.06, 4.45, z + w[2] * 1.35], [X - w[0] * 0.02, 3.95, z + w[2] * 1.55], [X + w[0] * 0.02, 3.62, z + w[2] * 1.3]], [-w[0], 0, 0], 26, 0.16); }); // spilling over sills
      if (!P2) [[-8.5, 6, 1, 4.6], [8.5, -6, -1, 4.9], [8.5, 0, 1, 2.6]].forEach(function (p) { var q = [], r = PT ? 0.51 : 0.43; for (var k = 0; k <= 9; k++) { var a = k * 0.85 * p[2], y = 0.45 + k / 9 * (p[3] - 0.45); q.push([p[0] + Math.sin(a) * r, y, p[1] + Math.cos(a) * r]); } vine(q, function (v) { var x = v.x - p[0], z = v.z - p[1], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }, 15, 0.12); });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.5, 0.35, 0.1, 0.22, 0.62, 0.05, 0, 1.1, 0, -0.22, 0.62, 0.05, -0.5, 0.35, 0.1, 0, 0.45, -0.06], 3)); g.setIndex([6, 0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0]); g.computeVertexNormals(); // folded ivy leaf
      var im = add(new THREE.InstancedMesh(g, std({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide }), Math.max(1, L.length))), c1 = new THREE.Color(0x2f6a34), c2 = new THREE.Color(0x7fa83c); im.receiveShadow = true; im.visible = !P2;
      for (k = 0; k < L.length; k++) { im.setMatrixAt(k, L[k]); im.setColorAt(k, _col.copy(c1).lerp(c2, C[k] * C[k])); }
      for (k = 0; k < (low || P3 ? 0 : 44); k++) { var a = k % 4, u = rr(-1, 1), side = a < 2; stone.add(ball(1, 9, 6), k % 3 ? 0x5a7a3a : 0x46683a, side ? mat4((a ? 1 : -1) * (HX - 0.16), 0.02, u * 11.6, 0, k, 0, 0.16, rr(0.05, 0.12), rr(0.15, 0.4)) : mat4(u * 15.4, 0.02, (a === 2 ? 1 : -1) * (HZ - 0.16), 0, 0, 0, rr(0.15, 0.4), rr(0.05, 0.12), 0.16)); } // moss cushions
    })();

    /* ---- the great tapestry over the chests: Morgó, young and slim, over a sea of hills */
    if (!P2) {
    (function () {
      var t = tex(canvas(1024, 320, function (g, w, h) {
        var TP = TONE.tapestry, a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, TP.sky[0]); a.addColorStop(0.55, TP.sky[1]); a.addColorStop(1, TP.sky[2]); g.fillStyle = a; g.fillRect(0, 0, w, h);
        g.fillStyle = TP.moon; g.beginPath(); g.arc(790, 92, 46, 0, TAU); g.fill(); if (AQ) { g.strokeStyle = AQ.INK; g.lineWidth = 3; g.stroke(); } else { g.fillStyle = TP.moonShade; g.beginPath(); g.arc(808, 82, 40, 0, TAU); g.fill(); }
        g.fillStyle = TP.stars; for (var k = 0; k < 40; k++) { var x = rr(60, 964), y = rr(36, 150), s = rr(1.5, 4); g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s * 0.6, y); g.lineTo(x, y + s * 2); g.lineTo(x - s * 0.6, y); g.fill(); }
        TP.hills.forEach(function (c, i) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w; x += 16) g.lineTo(x, 214 + i * 26 - 26 * Math.sin(x * 0.0075 + i * 2.1) - 12 * Math.sin(x * 0.021 + i)); g.lineTo(w, h); g.fill(); if (AQ) { g.strokeStyle = AQ.INK; g.lineWidth = 2.5; g.stroke(); } });
        g.save(); g.translate(430, 150); g.lineJoin = g.lineCap = 'round'; // dragon in flight
        g.fillStyle = '#a8402a'; g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(-60, -110, -150, -112); g.quadraticCurveTo(-112, -78, -128, -40); g.quadraticCurveTo(-90, -48, -78, -8); g.quadraticCurveTo(-50, -26, -22, 14); g.fill();
        g.strokeStyle = '#d8603a'; g.lineWidth = 34; g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(10, 44, 70, 6); g.stroke(); g.lineWidth = 20; g.beginPath(); g.moveTo(66, 8); g.quadraticCurveTo(110, -26, 142, -20); g.stroke();
        g.lineWidth = 15; g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(-140, 12, -176, 48); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-172, 46); g.quadraticCurveTo(-206, 74, -240, 50); g.stroke(); g.fillStyle = '#f0a93c'; g.beginPath(); g.moveTo(-236, 52); g.lineTo(-268, 30); g.lineTo(-262, 66); g.fill();
        g.fillStyle = '#d8603a'; g.beginPath(); g.ellipse(160, -18, 31, 21, 0.15, 0, TAU); g.fill(); g.beginPath(); g.ellipse(186, -10, 21, 13, 0.1, 0, TAU); g.fill(); g.strokeStyle = '#ffe6b8'; g.lineWidth = 7; g.beginPath(); g.moveTo(146, -34); g.lineTo(122, -56); g.stroke(); g.fillStyle = '#1c0f10'; g.beginPath(); g.arc(166, -24, 5, 0, TAU); g.fill();
        g.fillStyle = '#c04c30'; g.beginPath(); g.moveTo(18, 2); g.quadraticCurveTo(10, -92, 84, -132); g.quadraticCurveTo(70, -92, 98, -70); g.quadraticCurveTo(66, -64, 68, -28); g.quadraticCurveTo(48, -30, 38, 12); g.fill();
        g.fillStyle = '#f0a93c'; for (k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-54 + k * 18, 12 + 5 * Math.sin(k)); g.lineTo(-46 + k * 18, -8); g.lineTo(-38 + k * 18, 14); g.fill(); } g.restore();
        g.strokeStyle = TP.frame; g.lineWidth = 44; g.strokeRect(0, 0, w, h); if (AQ) AQ.wash(g, w, h, 1.5, 1); g.strokeStyle = '#dca548'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#dca548'; for (k = 0; k < 33; k++) [11, h - 11].forEach(function (y) { g.beginPath(); g.arc(16 + k * 31, y, 5, 0, TAU); g.fill(); });
        for (k = 0; k < h; k += 3) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, k, w, 1.4); } for (k = 0; k < w; k += 4) { g.fillStyle = 'rgba(255,240,210,.04)'; g.fillRect(k, 0, 1.5, h); }
      }));
      var g = new THREE.PlaneGeometry(7.6, 2.35, !FINE ? 20 : 40, !FINE ? 3 : 8), p = g.attributes.position; for (var k = 0; k < p.count; k++) { var v = 0.5 - p.getY(k) / 2.35; p.setZ(k, 0.05 * Math.sin(p.getX(k) * 3.6) * (0.25 + v)); } g.computeVertexNormals(); g.applyMatrix4(mat4(0, 6.1, HZ - 0.26, 0, Math.PI, 0));
      LB.push([-2.6, 5.2, 10.3, 5, 2.9, 1.4, 22], [2.6, 5.2, 10.3, 5, 2.9, 1.4, 22]); var m = new THREE.Mesh(bake(g), baked(std({ map: t, roughness: 0.95, side: THREE.DoubleSide }))); m.receiveShadow = true; add(m);
      metal.add(cyl(0.045, 0.045, 8.1, 8), GOLD, mat4(0, 7.3, HZ - 0.26, 0, 0, Math.PI / 2)); [-4.1, 4.1].forEach(function (x) { metal.add(ball(0.11, 8, 6), GOLD, mat4(x, 7.3, HZ - 0.26)); });
    })();
    }
    /* ---- floor map: contact shadows under everything solid, worn walkways, old stains */
    blank = HID; FLOORMAP.value = tex(canvas(low ? 512 : 1024, Math.round((low ? 512 : 1024) * HZ / HX), function (g, W, H) { // same shape as the floor, or the shadows slide away from their objects
      var u = W / (HX * 2), k; function X(x) { return (x + HX) * u; } function Z(z) { return (z + HZ) * u; }
      g.fillStyle = AQ ? 'rgb(255,0,128)' : 'rgb(255,70,128)'; g.fillRect(0, 0, W, H);
      function blob(x, z, rx, rz, c, a) { g.save(); g.translate(X(x), Z(z)); g.scale(rx * u, rz * u); var q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(' + c + ',' + a + ')'); q.addColorStop(0.5, 'rgba(' + c + ',' + a * 0.55 + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
      for (k = 0; k < 90; k++) blob(rr(-HX, HX), rr(-HZ, HZ), rr(0.8, 3.4), rr(0.8, 3), AQ ? k % 2 ? '255,0,235' : '255,0,20' : k % 2 ? '255,110,235' : '255,40,20', AQ ? 0.26 : 0.17);
      if (AQ) AQ.sunFloor(g, X, Z, u);
      g.globalCompositeOperation = 'lighter'; // polish where three centuries of feet (well, paws) have passed
      if (!AQ) [[0, 0, 4.4, 12], [0, 8, 9, 3.4], [-12, 0, 2.6, 11], [12, 0, 2.6, 11], [0, -7, 7, 2.4], [-6, 0, 5, 3], [6, 0, 5, 3], [10, 8.6, 3, 1.8], [-10, 8.6, 3, 1.8]].forEach(function (p) { blob(p[0], p[1], p[2], p[3], '0,150,0', 0.85); });
      g.globalCompositeOperation = 'multiply';
      function soft(x0, z0, x1, z1, spread, a) { for (var k = 0; k < 9; k++) { var e = spread * Math.pow(1 - k / 9, 1.6), c = 255 - 255 * a / 9 * 1.6 | 0; g.fillStyle = 'rgb(' + c + ',255,255)'; rrect(g, X(x0 - e), Z(z0 - e), (x1 - x0 + 2 * e) * u, (z1 - z0 + 2 * e) * u, Math.max(1, e * u)); g.fill(); } }
      if (GO) { // long shadows away from the windows; green channel: the pools of sun
        colliders.forEach(function (c) { soft(c.minX + 0.1, c.minZ - 0.25, c.maxX + 0.75, c.maxZ - 0.05, 0.7, 0.5); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.55, 0.6); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.16, 0.6); });
        soft(-HX - 1, -HZ - 1, -HX, HZ + 1, 1.6, 0.7); soft(HX, -HZ - 1, HX + 1, HZ + 1, 1.3, 0.55); soft(-HX - 1, -HZ - 1, HX + 1, -HZ, 1.5, 0.6); soft(-HX - 1, HZ, HX + 1, HZ + 1, 1.5, 0.6);
        g.globalCompositeOperation = 'source-over'; var im = g.getImageData(0, 0, W, H), D = im.data; for (var j = 0; j < H; j++) for (var i = 0; i < W; i++) { var wx = (i + 0.5) / u - HX, wz = (j + 0.5) / u - HZ, wob = 0.05 * Math.sin(wx * 5.1 + wz * 2.3) + 0.04 * Math.sin(wz * 9.7 - wx * 3.1); D[(j * W + i) * 4 + 1] = 255 * GO.sun(wx + wob, 0, wz + wob); } g.putImageData(im, 0, 0); return;
      }
      if (P2) { colliders.forEach(function (c) { if (later.off.indexOf(c) < 0) { soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.8, 0.26); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.22, 0.14); } }); if (!P3) [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { soft(c[0] * POT[0] - 0.36, c[1] * POT[1] - 0.36, c[0] * POT[0] + 0.36, c[1] * POT[1] + 0.36, 0.35, 0.3); }); soft(-HX - 1, -HZ - 1, -HX, HZ + 1, 1, 0.24); soft(HX, -HZ - 1, HX + 1, HZ + 1, 1, 0.24); soft(-HX - 1, -HZ - 1, HX + 1, -HZ, 1, 0.24); soft(-HX - 1, HZ, HX + 1, HZ + 1, 1, 0.24); return; } // daylight reaches everywhere
      if (AQ) { AQ.castFloor(g, X, Z, PX, PZ); colliders.forEach(function (c) { soft(c.minX, c.minZ, c.maxX, c.maxZ, 1.5, 0.6); }); }
      colliders.forEach(function (c) { soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.75, 0.85); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.2, 0.5); });
      soft(-HX - 1, -HZ - 1, -HX, HZ + 1, 1.3, 0.8); soft(HX, -HZ - 1, HX + 1, HZ + 1, 1.3, 0.8); soft(-HX - 1, -HZ - 1, HX + 1, -HZ, 1.3, 0.8); soft(-HX - 1, HZ, HX + 1, HZ + 1, 1.3, 0.8); if (AQ) [-1.62, 1.62].forEach(function (x) { soft(x - 0.05, -8.3, x + 0.05, 9.1, 0.14, 0.7); }); else soft(-1.55, -8.3, 1.55, 9.1, 0.12, 0.4);
      if (PT) { g.globalCompositeOperation = 'source-over'; PT.floorSun(g, W, H, HX, HZ); }
    }), false, true);
    blank = false; bake(fg); if (rugG) bake(rugG); if (P3 && !HID) add(new THREE.Mesh(bake(later.map[0]), baked(std({ map: later.map[1], roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))).receiveShadow = true; curtains.forEach(function (c) { bake(c[0].geometry); add(c[0]); });

    if (PT) [stone, wood, metal].forEach(function (b) { for (var k = 0; k < b.p.length; k += 3) { var a = smooth(-0.08, 0.42, b.p[k + 1]); b.c[k] *= 0.52 + 0.48 * a; b.c[k + 1] *= 0.48 + 0.52 * a; b.c[k + 2] *= 0.58 + 0.42 * a; } }); // everything grows out of the shade on the floor
    if (AQ) { // ink contours of the big things, all in one mesh of boxes and turned pillars
      var HB = new Batch('keep'), corner = new THREE.BoxGeometry(1, 1, 1), cn = corner.attributes.normal, cq = corner.attributes.position; for (i = 0; i < cn.count; i++) { _v.set(cq.getX(i), cq.getY(i), cq.getZ(i)).normalize(); cn.setXYZ(i, _v.x, _v.y, _v.z); } // whole corners, or the line would tear there
      corner.userData.round = true; var hull = function (F, w, h, d, x, y, z) { HB.add(corner, 0xffffff, F.clone().multiply(mat4(x, y, z, 0, 0, 0, w, h, d))); }, I4 = new THREE.Matrix4();
      PX.forEach(function (x) { PZ.forEach(function (z) { hull(I4, 1.12, 0.28, 1.12, x, 0.14, z); hull(I4, 0.98, 0.18, 0.98, x, 0.37, z); hull(I4, 1.16, 0.22, 1.16, x, 5.36, z); HB.add(lathe([[0.48, 0.46], [0.51, 0.55], [0.48, 0.64], [0.41, 0.71], [0.375, 4.6], [0.42, 4.67], [0.41, 4.83], [0.7, 5.27]], 12), 0xffffff, mat4(x, 0, z)); }); });
      shelves.forEach(function (g) { g.updateMatrix(); [[3.4, 0.75, 0.8, 0, 0.375, 0], [0.12, 2.2, 0.72, -1.64, 1.83, -0.03], [0.12, 2.2, 0.72, 1.64, 1.83, -0.03], [3.5, 0.1, 0.82, 0, 2.91, 0], [3.1, 0.62, 0.1, 0, 3.13, 0.4], [0.2, 0.7, 0.2, -1.58, 3.16, 0.36], [0.2, 0.7, 0.2, 1.58, 3.16, 0.36]].forEach(function (b) { hull.apply(null, [g.matrix].concat(b)); }); });
      chests.forEach(function (c) { c.group.updateMatrix(); hull(c.group.matrix, 1.86, 0.84, 1.16, 0, 0.42, 0); hull(c.group.matrix, 2.18, 0.8, 0.12, 0, 2.62, -0.71); });
      dais.forEach(function (d) { hull(I4, d[0], d[2], d[1], 0, d[3] + d[2] / 2, -HZ + 2 - (3.2 - d[1]) / 2); });
      add(HB.mesh(AQ.hullMat(THREE), false));
    }
    /* ---- emit the merged room meshes */
    (function () {
      var L = [[stone, mStone, 1], [arch, mStone], [wall, mWall], [wood, mWood, 1], [beams, mWood], [metal, mMetal], [cloth, mCloth]].concat(G2 ? [[leafy, mLeaf]] : []).map(function (b) { return [b[0].mesh(b[1], b[2]), b]; });
      var A = window.AO && !HID, I4 = new THREE.Matrix4(), hue = A && AO.hue(AQ ? [1, 0.82, 0.66] : P3 ? [0.62, 0.52, 0.9] : P2 ? [0.7, 0.72, 0.6] : [0.6, 0.6, 0.8]), G;
      if (A) { // how open every corner lies (ao.js); long edges are cut where the shade changes
        G = AO.grid([-HX - 3, -0.6, -HZ - 3], [HX + 3, HY + 3, HZ + 3]); L.forEach(function (q) { if (q[1][0] !== leafy) G.mesh(q[0].geometry); }); G.box([0, -0.02, 0], HX * 2 + 1, 0.02, HZ * 2 + 1);
        shelves.forEach(function (g) { G.box([g.position.x, 0, g.position.z, g.rotation.y], 3.4, 3.1, 0.8); }); chests.forEach(function (c) { G.box([c.group.position.x, 0, c.group.position.z], 1.8, 1, 1.1); }); G.done();
        var list = L.filter(function (q) { return q[1][0] !== leafy; }).map(function (q) { return [q[0].geometry, I4, q[0]]; }), n = list.reduce(function (s, q) { return s + q[0].index.count / 3; }, 0); AO.cut(G, list, Math.round(n * (FINE ? 0.12 : 0.08)), FINE ? 0.5 : 0.9, 5); list.forEach(function (q) { q[2].geometry = q[0]; });
      }
      L.forEach(function (q) { var g = q[0].geometry; bake(g); if (A) AO.paint(G, g, I4, hue, LK ? 0.5 : P2 ? 0.85 : 0.55, q[1][1].map ? 0.6 : 0); add(q[0]); });
    })();
    if (window.AO) { chests.forEach(function (c) { c._s.lid.rotation.x = -1.63; AO.furnish(c.group, [0.9, 0.78, 0.86], 0.5, 0.11, function (o) { return o === c._s.heap; }); }); AO.furnish(merchant.group, [0.86, 0.78, 0.95], 0.5, 0.12, function (o) { return o.name === 'bat'; }); }
    add(new THREE.Mesh(lampB.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: lampC })));
    fieldMeshes.forEach(function (m) { bake(m.geometry); });

    /* ---- flames, glows, dust */
    // each flame is one camera-facing card with an animated three-layer flame painted by the shader
    var fgeo = new THREE.InstancedBufferGeometry(), FN = flames.length, fa = new Float32Array(FN * 4);
    fgeo.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3)); fgeo.setIndex([0, 1, 2, 0, 2, 3]); flames.forEach(function (f, k) { fa.set(f, k * 4); }); fgeo.setAttribute('at', new THREE.InstancedBufferAttribute(fa, 4));
    var mFlame = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: 'attribute vec4 at; varying vec2 u; varying float s; varying float big; void main(){ big = step(0.6, at.w); s = at.x * 7.31 + at.z * 3.17; u = vec2(position.x, position.y); float w = mix(0.24, 0.36, big) * at.w, h = mix(0.66, 0.78, big) * at.w; vec4 p = viewMatrix * vec4(at.xyz, 1.0); vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz; p.xyz += up * (position.y * h - 0.05 * at.w) + vec3(position.x * w, 0.0, 0.02); gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float t; varying vec2 u; varying float s; varying float big; float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); } float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h2(i), h2(i + vec2(1.0, 0.0)), f.x), mix(h2(i + vec2(0.0, 1.0)), h2(i + vec2(1.0, 1.0)), f.x), f.y); }' +
        'float body(vec2 p, float k){ float w = k * sqrt(clamp(p.y * 5.0, 0.0, 1.0)) * pow(clamp(1.0 - p.y / (0.55 + k * 0.6), 0.0, 1.0), 0.75); return smoothstep(0.0, 0.16 + 0.12 * p.y, w - abs(p.x)); }' +
        'void main(){ vec2 p = u; float a = mix(0.16, 0.42, big), n = ns(vec2(p.x * 1.6 + s, p.y * 2.4 - t * 3.1)) - 0.5, m = ns(vec2(p.x * 3.4 - s, p.y * 5.0 - t * 5.2)) - 0.5; p.x += (n * 1.5 + m * 0.7) * a * p.y * 1.7 + 0.12 * sin(t * 2.3 + s) * p.y; p.y *= 1.0 + 0.14 * sin(t * 9.0 + s * 3.0) * a * 2.0 + m * a * 0.5;' +
        ' float o = body(p, 0.62), i = body(p + vec2(0.0, 0.015), 0.4), c = body(p + vec2(0.0, 0.0), 0.22); vec3 col = vec3(1.9, 0.42, 0.05) * o + vec3(1.0, 0.75, 0.1) * i + vec3(0.5, 1.0, 0.75) * c; col += vec3(0.03, 0.12, 0.5) * o * smoothstep(0.16, 0.02, u.y); gl_FragColor = vec4(col, o * 0.75);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    var flameM = add(new THREE.Mesh(fgeo, mFlame)); flameM.frustumCulled = false; flameM.renderOrder = 7;
    function points(n, size, color, op, fill) { var g = new THREE.BufferGeometry(), p = new Float32Array(n * 3); for (var k = 0; k < n; k++) fill(p, k); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); var o = new THREE.Points(g, new THREE.PointsMaterial({ size: size, map: glowT, color: color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); o.renderOrder = 6; o.frustumCulled = false; return add(o); }
    var glowP = points(glows.length, TONE.glow[0], TONE.glow[1], 0.34, function (p, k) { p[k * 3] = glows[k][0]; p[k * 3 + 1] = glows[k][1]; p[k * 3 + 2] = glows[k][2]; });
    function mote(p, k) { // most of the dust hangs in the light shafts
      if (P3 && k % 2) { p[k * 3] = rr(-20, 20); p[k * 3 + 1] = rr(0.5, 7); p[k * 3 + 2] = rr(-16, 16); return; }
      var b = beamsL[k % beamsL.length], u = Math.pow(rnd(), 0.8), s = 0.35 + 0.6 * u; if (k % 5 === 0) { p[k * 3] = rr(-14, 14); p[k * 3 + 1] = rr(0.6, 6); p[k * 3 + 2] = rr(-10, 11); return; }
      p[k * 3] = b[0].x + (b[1].x - b[0].x) * u + rr(-s, s) * b[2] * 0.7; p[k * 3 + 1] = b[0].y + (b[1].y - b[0].y) * u * 0.92 + rr(-0.4, 0.4); p[k * 3 + 2] = b[0].z + (b[1].z - b[0].z) * u + rr(-s, s) * b[2] * 0.7;
    }
    if (GO) points(260, 0.06, 0xffe0a0, 0.95, mote);
    var dust = low || HID ? null : points(330, 0.055, 0xcfe2ff, 0.6, mote), dust2 = low || HID ? null : points(220, 0.038, 0xffe6bc, 0.6, mote);

    /* ================================================================= LIGHTS */
    scene.fog = new THREE.FogExp2(0xffffff, TONE.fog[1]); if (TONE.fog[0].length) scene.fog.color.fromArray(TONE.fog[0]); else scene.fog.color.set(TONE.fog[0]); scene.background = new THREE.Color(TONE.back);
    var hemi = new THREE.HemisphereLight(TONE.hemi[0], TONE.hemi[1], TONE.hemi[2] || (low ? 1.25 : 1.05)); scene.add(hemi);
    var sun = new THREE.DirectionalLight(TONE.sun[0], TONE.sun[1]); if (P3) sun.position.set(8, 16.5, 4.5); else if (P2 || !(GO || AQ || PT)) sun.position.set(-5.5, 16, 9.5); else sun.position.set(-13, 15, PT ? 5 : AQ ? 3 : 4); sun.target.position.set(0, 0, -0.5); /* in the painted treasury the sun comes through the western windows, as on its floor */ scene.add(sun, sun.target); // cool key light that models everything and casts the shadows
    sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); var sc = sun.shadow.camera; sc.left = -HX - 1; sc.right = HX + 1; sc.top = HZ + 1; sc.bottom = -HZ - 1; sc.near = 2; sc.far = 40; if (P3) { sc.left = sc.bottom = -24; sc.right = sc.top = 24; sc.far = 48; } sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; // room is static: one render, refreshed only on wake
    var pts = (P2 ? [] : low ? [[-10.6, 4.2, 0, 74], [10.6, 4.2, 0, 74]] : [[-10.8, 4.2, -4.5, 54], [10.8, 4.2, -4.5, 54], [-9.5, 4.2, 6.2, 52], [9.5, 4.2, 6.2, 52]]).map(function (p) { var l = new THREE.PointLight(0xff9d4c, p[3], 24, 1.7); l.position.set(p[0], p[1], p[2]); l.userData.base = p[3]; scene.add(l); return l; });
    var spot = new THREE.SpotLight(0xffcf96, P2 ? 48 : 30, 16, 0.62, 0.75, 1.7); spot.position.set(1.5, 7.4, -HZ + 8.4); spot.target.position.set(0, 1.4, -HZ + 2); scene.add(spot, spot.target); // the pool of light on the dais

    /* ================================================================= THE DOOR
       Hidden behind the curtain until the hall is tidy; behind it a short flight of stairs leads to the other hall. */
    var SIGN = P2 ? 1 : -1, WZ = SIGN * HZ, gateG = new THREE.Group(), leaves = [], passage = new THREE.Group(), gs = { drawn: 0, want: 0, open: 0, wantOpen: 0, side: 0, wantSide: 0 }; room.add(gateG); gateG.add(passage);
    var RISE = 0.17, TREAD = 0.42, NSTEP = P2 ? 0 : 7; // on the far side the stairs have already been climbed
    if (!P3) (function () {
      var s = new Batch('grain'), w = new Batch('grain'), k, D0 = DOOR.w / 2, y0 = DOOR.y, F = mat4(0, 0, WZ, 0, P2 ? Math.PI : 0, 0); // local +z = into this hall
      function on(b, g, c, m, j) { b.add(g, c, F.clone().multiply(m), j); }
      [-1, 1].forEach(function (q) { for (k = 0; k < 8; k++) on(s, slab(k % 2 ? 0.42 : 0.34, 0.415, 0.3, 0.05), k % 2 ? STONE_L : STONE, mat4(q * (D0 + 0.17), y0 + 0.21 + k * 0.425, 0.08), 0.1); });
      for (k = 0; k < 7; k++) on(s, slab(0.44, k === 3 ? 0.56 : 0.44, k === 3 ? 0.42 : 0.32, 0.05), k === 3 ? GOLD : STONE_L, mat4((k - 3) * 0.46, DOOR.top + 0.2, 0.1), 0.08);
      var frame = s.mesh(mStone, false); bake(frame.geometry); gateG.add(frame);
      // the leaves, opening away from the hall
      [-1, 1].forEach(function (q) {
        var b = new Batch('grain'), m = new Batch('grain'), H = DOOR.top - y0, L = D0, leaf = new THREE.Group();
        for (k = 0; k < 4; k++) b.add(cbox(L / 4 - 0.012, H - 0.02, 0.09, 0.015), k % 2 ? 0x2f6f62 : 0x3b8272, mat4(-q * (k + 0.5) * L / 4, H / 2, 0), 0.08);
        [0.35, H / 2, H - 0.35].forEach(function (y) { m.add(cbox(L - 0.08, 0.13, 0.13, 0.02), 0xd9a03a, mat4(-q * L / 2, y, 0)); for (k = 0; k < 4; k++) m.add(ball(0.035, 7, 5), GOLD, mat4(-q * (k + 0.5) * L / 4, y, 0.075)); });
        m.add(torus(0.13, 0.024, 6, 18), GOLD, mat4(-q * (L - 0.24), H * 0.42, 0.09)); m.add(ball(0.05, 8, 6), GOLD, mat4(-q * (L - 0.24), H * 0.42 + 0.13, 0.09));
        // half of a sun with leaves on each side: the sign of the garden
        for (k = 0; k < 4; k++) { var a = 0.2 + k * 0.36; m.add(cbox(0.05, 0.34, 0.04, 0.01), GOLD, mat4(-q * (L - Math.cos(a) * 0.52 - 0.02), H * 0.72 + Math.sin(a) * 0.5 - 0.25, 0.07, 0, 0, q * -(Math.PI / 2 - a))); }
        leaf.add(b.mesh(mWood, false), m.mesh(mMetal, false)); leaf.position.set(q * D0, y0, WZ - (P2 ? -0.06 : 0.06)); if (P2) leaf.rotation.y = Math.PI; leaf.children.forEach(function (o) { bake(o.geometry); }); gateG.add(leaf); leaves.push([leaf, q * (P2 ? -1 : 1)]);
        if (P2) leaf.position.x = -q * D0;
      });
      // the passage: stairs, side walls, vault, and the light of the other hall at its end
      LB.push(P2 ? [0, 2.8, WZ + 2.4, 6, 3, 1, 40] : [0, 4.6, WZ - 4.6, 5, 5, 3.6, 46]); s = new Batch('grain'); var len = 5.2, up = NSTEP * RISE;
      for (k = 0; k < NSTEP; k++) on(s, cbox(DOOR.w + 0.3, 0.3 + k * RISE, TREAD + 0.02, 0.03), k % 2 ? STONE : STONE_L, mat4(0, y0 - 0.3 + (0.3 + (k + 1) * RISE) / 2 + 0.06, -0.55 - (k + 0.5) * TREAD), 0.1);
      on(s, cbox(DOOR.w + 0.3, 0.2, len, 0.02), STONE_D, mat4(0, y0 - 0.108, -len / 2)); if (NSTEP) on(s, cbox(DOOR.w + 0.3, 0.3, len - 0.5 - NSTEP * TREAD, 0.02), STONE_L, mat4(0, y0 + up - 0.12, -(len + 0.5 + NSTEP * TREAD) / 2));
      [-1, 1].forEach(function (q) { for (var a = 0; a < 6; a++) for (var b = 0; b < 7; b++) on(s, slab(len / 6 - 0.02, 0.76, 0.2, 0.04), (a + b) % 3 ? STONE : STONE_D, mat4(q * (D0 + 0.1), y0 + 0.38 + b * 0.78, -(a + 0.5) * len / 6, 0, -q * Math.PI / 2), 0.14); });
      on(s, cbox(DOOR.w + 0.4, 0.2, len, 0.02), STONE_D, mat4(0, y0 + up + 3.6, -len / 2));
      var pm = s.mesh(mStone, false); bake(pm.geometry); passage.add(pm); LB.pop();
      var t = tex(canvas(128, 192, function (g, W, H) {
        var a = g.createLinearGradient(0, 0, 0, H);
        if (P2) { // the first hall by torchlight: end wall with a window, beams, two rows of pillars with their torches, the carpet
          a.addColorStop(0, '#15242c'); a.addColorStop(0.62, '#3c4a4a'); a.addColorStop(1, '#4a3626'); g.fillStyle = a; g.fillRect(0, 0, W, H);
          g.fillStyle = '#35505a'; g.fillRect(36, 44, 56, 78); g.fillStyle = '#7fb6d8'; g.beginPath(); g.moveTo(56, 88); g.lineTo(56, 66); g.quadraticCurveTo(57, 56, 64, 52); g.quadraticCurveTo(71, 56, 72, 66); g.lineTo(72, 88); g.fill();
          g.fillStyle = '#4b3a2a'; g.beginPath(); g.moveTo(0, H); g.lineTo(0, 168); g.lineTo(36, 122); g.lineTo(92, 122); g.lineTo(W, 168); g.lineTo(W, H); g.fill(); g.fillStyle = '#8e2430'; g.beginPath(); g.moveTo(58, 122); g.lineTo(70, 122); g.lineTo(98, H); g.lineTo(30, H); g.fill(); g.strokeStyle = '#d99a3a'; g.lineWidth = 2; g.stroke();
          [[6, 26, 178, 20], [30, 40, 138, 10]].forEach(function (p) { [0, 1].forEach(function (m) { var w = p[3], x = m ? W - p[0] - w / 2 : p[0] + w / 2, ty = (p[1] + p[2]) / 2 - 6, r = w * 2.4, q = g.createRadialGradient(x, ty, 1, x, ty, r); g.fillStyle = '#2b4450'; g.fillRect(x - w / 2, p[1] - 12, w, p[2] - p[1] + 12); g.fillStyle = '#4d7480'; g.fillRect(x - w / 2 - 2, p[1] - 6, w + 4, w * 0.4); g.fillRect(x - w / 2 - 2, p[2] - w * 0.4, w + 4, w * 0.4); q.addColorStop(0, 'rgba(255,170,70,.75)'); q.addColorStop(1, 'rgba(255,120,40,0)'); g.fillStyle = q; g.fillRect(x - r, ty - r, r * 2, r * 2); g.fillStyle = '#ffd873'; g.beginPath(); g.moveTo(x, ty - w * 0.62); g.quadraticCurveTo(x + w * 0.36, ty, x, ty + w * 0.2); g.quadraticCurveTo(x - w * 0.36, ty, x, ty - w * 0.62); g.fill(); g.fillStyle = '#7a4a24'; g.fillRect(x - 1.5, ty + w * 0.18, 3, w * 0.4); }); });
          g.fillStyle = '#3a2a1c'; [8, 26, 38].forEach(function (y, n) { g.fillRect(n * 14, y, W - n * 28, 8 - n * 2); });
        }
        else { a.addColorStop(0, '#bfeaff'); a.addColorStop(0.55, '#fffbe6'); a.addColorStop(0.75, '#b8e08a'); a.addColorStop(1, '#6fae5a'); g.fillStyle = a; g.fillRect(0, 0, W, H); for (var k = 0; k < 60; k++) { g.fillStyle = ['#5f9a48', '#86c060', '#ff9fc0', '#ffe27a'][k % 4]; g.beginPath(); g.ellipse(rnd() * W, 125 + rnd() * 70, 6, 3.5, rnd() * 3, 0, TAU); g.fill(); } }
      }));
      var end = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, 3.6), new THREE.MeshBasicMaterial({ map: t, color: P2 ? 0xffffff : new THREE.Color(0.92, 0.92, 0.86), fog: false })); end.applyMatrix4(F.clone().multiply(mat4(0, y0 + up + 1.8, -len + 0.02))); passage.add(end); passage.visible = false;
    })();
    // the ground for the feet: the dais is a flight of steps, and so is the passage behind the door
    function stepAt(x, z) {
      if (P3) return 0;
      var d = WZ - z; d = P2 ? d : -d; // how far in front of the wall
      var ax = Math.abs(x); if (d < 0) { var k = Math.floor((-d - 0.55) / TREAD) + 1; return DOOR.y + clamp(k, 0, NSTEP) * RISE; }
      if (!P2 && !gs.want || d > 3.6 || ax > 4) return 0; if (d < 0.6) return ax < 1.6 ? DOOR.y : 0;
      return d < 3.15 && ax < 3.5 ? 0.57 : d < 3.35 && ax < 3.75 ? 0.4 : 0.2;
    }
    var home = dragon.group.position.clone(), asideAt = new THREE.Vector3(-8.4, 0.56, -9.7), lifted = false;
    function gatePose() {
      var e = smooth(0, 1, gs.drawn); curtains.forEach(function (c) { c[0].scale.x = 1 - 0.62 * e; c[0].position.x = c[1] * 4.2 * 0.62 * e; });
      var o = smooth(0, 1, gs.open); leaves.forEach(function (l) { l[0].rotation.y = (P2 ? Math.PI : 0) + l[1] * (P2 ? 1.62 : -1.62) * o; }); passage.visible = gs.open > 0;
      if (!P2) { var q = gs.side, u = smooth(0, 1, q), hop = Math.abs(Math.sin(q * Math.PI * 5)) * 0.16 * (q < 1 ? 1 : 0); dragon.group.position.lerpVectors(home, asideAt, u); dragon.group.position.y += hop; dragon.group.position.z += Math.sin(u * Math.PI) * 1.2; dragon.group.rotation.y = 0.42 * u; }
    }
    function gateUpdate(dt) {
      var was = gs.drawn + gs.open + gs.side; gs.side = clamp(gs.side + (gs.wantSide ? dt : -dt) / 3.4, 0, 1); if (gs.side > 0.6 || !gs.wantSide) gs.drawn = clamp(gs.drawn + (gs.want ? dt : -dt) / 1.8, 0, 1); gs.open = clamp(gs.open + (gs.wantOpen ? dt : -dt) / 1.7, 0, 1);
      if (was !== gs.drawn + gs.open + gs.side) { gatePose(); if (gs.side === 1 && gs.drawn === 1) shadowAt = 0.05; }
    }
    function aside(on, now) { // Morgó gives way, the curtain is drawn: the dais turns into steps
      if (P2) return; gs.want = gs.wantSide = on ? 1 : 0; var i = colliders.indexOf(daisCol); if (on && i >= 0) { colliders.splice(i, 1); colliders.push({ minX: -11.6, maxX: -5.1, minZ: -HZ - 2, maxZ: -7.75 }); lifted = colliders[colliders.length - 1]; } else if (!on && i < 0) { colliders.splice(colliders.indexOf(lifted), 1); colliders.push(daisCol); }
      if (now) { gs.side = gs.drawn = on ? 1 : 0; gatePose(); }
    }
    var gate = { get shown() { return P2 || gs.want > 0; }, get ready() { return P2 || gs.drawn > 0.7; }, get isOpen() { return gs.wantOpen > 0; }, open: function (on, now) { gs.wantOpen = on ? 1 : 0; if (now) { gs.open = gs.wantOpen; gatePose(); } }, half: DOOR.w / 2 - 0.3, end: P2 ? HZ + 2.2 : -HZ - 4.4, z: WZ, asideAt: asideAt };
    if (P3) gate = { shown: false, ready: false, isOpen: false, open: function () { }, half: 0, end: HZ, z: HZ, asideAt: asideAt }; // the tower has no door: one comes and goes by balloon
    else if (P2) gate.open(true, true); else gatePose();
    /* ================================================================= THE BALLOON
       It links the garden and the tower. One patched picture for silk, wicker and all the plain parts: one draw call, plus lantern and flame. */
    function buildBalloon() {
      var keepSeed = seed; seed = 4242; var g = new THREE.Group(), b = new Batch('keep'), BX = H.balloon[0], BZ = H.balloon[1], STAY = P3 || !P2, SIZE = H.balloonSize || 1, FLOOR = window.PART.n < 4 ? 0.12 : 0, k, a, i; g.name = 'balloon'; g.position.set(BX, FLOOR, BZ); g.visible = STAY; g.scale.setScalar(SIZE);
      var t = tex(canvas(512, 512, function (c) {
        var COL = ['#d95a4c', '#f3b544', '#3f929a', '#8260bc', '#f5e6c6', '#ea9050', '#5a82cc', '#d9779a'], GW = 512 / 12, GH = 256 / 6;
        for (var y = 0; y < 6; y++) for (var x = 0; x < 12; x++) {
          var X = x * GW, Y = y * GH, col = COL[(x * 3 + y * 5 + (x * y) % 3) % 8], pt = (x * 5 + y * 3) % 7; c.save(); c.beginPath(); c.rect(X, Y, GW, GH); c.clip(); c.fillStyle = col; c.fillRect(X, Y, GW, GH); c.fillStyle = 'rgba(255,250,230,.38)'; c.strokeStyle = 'rgba(255,250,230,.38)'; c.lineWidth = 4;
          if (pt === 0) for (k = 0; k < 9; k++) { c.beginPath(); c.arc(X + 8 + k % 3 * 13, Y + 8 + (k / 3 | 0) * 13, 3.2, 0, TAU); c.fill(); } else if (pt === 2) for (k = 0; k < 4; k++) c.fillRect(X + 4 + k * 11, Y, 5, GH); else if (pt === 4) for (k = -3; k < 5; k++) { c.beginPath(); c.moveTo(X + k * 13, Y); c.lineTo(X + k * 13 + GH, Y + GH); c.stroke(); } else if (pt === 5) { c.beginPath(); for (k = 0; k < 10; k++) { a = k * Math.PI / 5; var r = k % 2 ? 6 : 14; c.lineTo(X + GW / 2 + Math.sin(a) * r, Y + GH / 2 - Math.cos(a) * r); } c.fill(); }
          c.restore();
        }
        c.setLineDash([5, 4]); c.lineWidth = 2; c.strokeStyle = 'rgba(70,40,50,.6)'; for (y = 0; y <= 6; y++) { c.beginPath(); c.moveTo(0, y * GH); c.lineTo(512, y * GH); c.stroke(); } for (x = 0; x <= 12; x++) { c.beginPath(); c.moveTo(x * GW, 0); c.lineTo(x * GW, 256); c.stroke(); } c.setLineDash([]);
        c.fillStyle = '#8a5a30'; c.fillRect(0, 256, 256, 256); for (y = 0; y < 16; y++) for (x = 0; x < 8; x++) { var o = y % 2 * 16, q = c.createLinearGradient(0, 256 + y * 16, 0, 272 + y * 16); q.addColorStop(0, '#e2b476'); q.addColorStop(1, '#a8743e'); c.fillStyle = q; rrect(c, x * 32 + o - 16 + 1, 257 + y * 16, 30, 14, 6); c.fill(); }
        c.fillStyle = '#fff'; c.fillRect(256, 256, 256, 256);
      })); t.anisotropy = 4;
      function uv(geo, f) { var P = geo.attributes.position, U = geo.attributes.uv, n = P.count, u = new Float32Array(n * 2); for (var k = 0; k < n; k++) { var r = f ? f(U.getX(k), U.getY(k)) : [0.75, 0.25]; u[k * 2] = r[0]; u[k * 2 + 1] = r[1]; } geo.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return geo; }
      function plain(geo, col, m) { b.add(uv(geo), col, m); }
      // the silk: 12 puffed gores
      var pr = [[0.5, 3.12], [0.62, 3.3], [1.0, 3.75], [1.5, 4.35], [1.9, 5.0], [2.12, 5.7], [2.1, 6.4], [1.85, 7.05], [1.4, 7.6], [0.8, 7.98], [0.25, 8.13], [0.001, 8.15]], e = new THREE.LatheGeometry(pr.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 24), P = e.attributes.position, n = e.attributes.normal; for (k = 0; k < P.count; k++) { var gore = Math.floor(k / pr.length) % 2 ? 1.035 : 0.985; P.setX(k, P.getX(k) * gore); P.setZ(k, P.getZ(k) * gore); } e.computeVertexNormals();
      for (k = 0; k < pr.length; k++) { var l = 24 * pr.length + k, nx = n.getX(k) + n.getX(l), ny = n.getY(k) + n.getY(l), nz = n.getZ(k) + n.getZ(l), h = Math.hypot(nx, ny, nz) || 1; n.setXYZ(k, nx / h, ny / h, nz / h); n.setXYZ(l, nx / h, ny / h, nz / h); } b.add(uv(e, function (u, v) { return [u * 0.999, 0.503 + v * 0.494]; }), 0xffffff);
      plain(torus(0.52, 0.035, 5, 20), 0xc98a3a, mat4(0, 3.12, 0, Math.PI / 2)); plain(ball(0.1, 8, 6), 0xffc348, mat4(0, 8.2, 0)); for (k = 0; k < 12; k++) { a = (k + 0.5) / 12 * TAU; plain(starG(5, 0.13, 0.055, 0.03), 0xffd98a, mat4(Math.sin(a) * 0.98, 3.68, Math.cos(a) * 0.98, 0.72, a)); }
      // the basket
      var S = 0.65, RH = 1.0; for (k = 0; k < 4; k++) { var F = mat4(0, 0, 0, 0, k * Math.PI / 2); b.add(uv(new THREE.PlaneGeometry(S * 2, RH - 0.1), function (u, v) { return [0.004 + u * 0.49, 0.004 + v * 0.36]; }), 0xffffff, F.clone().multiply(mat4(0, RH / 2 + 0.03, S))); plain(cyl(0.065, 0.065, S * 2, 7), 0xa8483c, F.clone().multiply(mat4(0, RH, S, 0, 0, Math.PI / 2))); plain(cbox(S * 2 + 0.12, 0.12, 0.12, 0.03), 0x7a4e2a, F.clone().multiply(mat4(0, 0.08, S))); [0.3, 0.72].forEach(function (y) { plain(cbox(S * 2 + 0.03, 0.05, 0.04, 0.01), 0x9c5a34, F.clone().multiply(mat4(0, y, S))); });
        plain(ball(0.1, 7, 5), 0xa8483c, F.clone().multiply(mat4(S, RH, S))); plain(cyl(0.03, 0.03, 1.35, 5), 0xe2b476, F.clone().multiply(mat4(S - 0.03, RH + 0.66, S - 0.03))); plain(tube([[S - 0.03, 2.3, S - 0.03], [0.5, 2.7, 0.5], [0.36, 3.14, 0.36]], 0.016, 5, 4), 0xf0dcb0, F); plain(cbox(S * 2, 0.05, 0.06, 0.01), 0xc98a3a, F.clone().multiply(mat4(0, 2.32, S - 0.03)));
        [-0.36, 0.36].forEach(function (x, q) { if (k === 3 && !q) return; plain(lathe([[0.001, 0], [0.1, 0.02], [0.125, 0.12], [0.09, 0.24], [0.035, 0.29], [0.055, 0.34]], 8), [0xd9c49a, 0xc9a26a][(k + q) % 2], F.clone().multiply(mat4(x, 0.42, S + 0.13))); plain(tube([[0, 1.03, S - 0.03], [0, 1.035, S + 0.05], [0, 0.95, S + 0.085], [0, 0.74, S + 0.13]], 0.011, 5, 4), 0xf0dcb0, F.clone().multiply(mat4(x, 0, 0))); }); }
      plain(new THREE.PlaneGeometry(S * 2, S * 2).rotateX(-Math.PI / 2), 0x8a5a34, mat4(0, 0.09, 0)); plain(cbox(S * 2, 0.05, 0.08, 0.01), 0xc98a3a, mat4(0, 2.32, 0)); plain(lathe([[0.12, 0], [0.16, 0.05], [0.1, 0.2], [0.14, 0.3], [0.11, 0.3]], 10), 0xd9a24a, mat4(0, 2.34, 0)); plain(cbox(0.34, 0.24, 0.26, 0.03), 0x5a82cc, mat4(-0.36, 0.22, -0.32, 0, 0.4)); // a small suitcase
      plain(tube([[S, 1.75, S], [S + 0.16, 1.86, S + 0.16], [S + 0.22, 1.74, S + 0.22]], 0.012, 5, 4), 0xc98a3a); plain(new THREE.ConeGeometry(0.1, 0.09, 6), 0xc98a3a, mat4(S + 0.22, 1.69, S + 0.22)); plain(cyl(0.085, 0.07, 0.03, 6), 0xc98a3a, mat4(S + 0.22, 1.45, S + 0.22));
      var body = b.mesh(std({ map: t, vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }), true); g.add(body); g.add(new THREE.Mesh(cyl(0.07, 0.058, 0.18, 6).translate(S + 0.22, 1.55, S + 0.22), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.7, 0.8) })));
      // the burner's flame, fading towards its tip
      var fg = new THREE.ConeGeometry(0.17, 0.95, 10, 3, true).translate(0, 0.475, 0), fc = [], fp = fg.attributes.position; for (k = 0; k < fp.count; k++) { var v = fp.getY(k) / 0.95; fc.push(1.8 * (1 - v), 0.85 * (1 - v) * (1 - v * 0.6), 0.35 * (1 - v) * (1 - v)); } fg.setAttribute('color', new THREE.Float32BufferAttribute(fc, 3));
      var flame = new THREE.Mesh(fg, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, fog: false })); flame.position.y = 2.6; flame.visible = false; flame.renderOrder = 7; g.add(flame);
      // in the garden a round hatch opens in the roof: while it is open, it hides the ribs and the balloon above it
      var hatch = null; if (!STAY) { var hg = new Batch('keep'), hc = new THREE.CircleGeometry(1, 32), HU = hc.attributes.position, cc = []; for (k = 0; k < HU.count; k++) { _col.set(k ? 0xbfe4f4 : 0xfff6dc); cc.push(_col.r * 1.15, _col.g * 1.15, _col.b * 1.15); } hc.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3)); hg.add(hc, 0xffffff); hg.add(torus(1, 0.045, 5, 32), 0xe0a848); hatch = new THREE.Mesh(hg.geo().rotateX(Math.PI / 2), new THREE.MeshBasicMaterial({ vertexColors: true })); hatch.position.set(BX, 10.25, BZ); hatch.visible = false; room.add(hatch); }
      add(g); seed = keepSeed;
      var st = { shown: STAY, k: STAY ? 1 : 0, up: false }, HALF = 0.74 * SIZE, wall = { minX: BX - HALF, maxX: BX + HALF, minZ: BZ - HALF, maxZ: BZ + HALF }, T = 4.2, TOP = 10.4;
      function stand(on) { var i = colliders.indexOf(wall); if (on && i < 0) colliders.push(wall); else if (!on && i >= 0) colliders.splice(i, 1); }
      function burn(t) { flame.scale.set(1 + 0.12 * Math.sin(t * 31), 0.9 + 0.2 * Math.sin(t * 23) + 0.1 * Math.sin(t * 41), 1 + 0.12 * Math.sin(t * 27)); }
      if (P3) stand(true);
      return {
        box: new THREE.Box3(new THREE.Vector3(BX - 0.72, 0, BZ - 0.72), new THREE.Vector3(BX + 0.72, 1.4, BZ + 0.72)), settle: function () { // the mast of the wind sock, and in hall 1 the basket: the game asks for them once coins and relics lie where they always lay
          var a = Math.PI * 0.75, t = H.balloonPad || 0, x = Math.sin(a) * 1.62, z = -Math.abs(Math.cos(a) * 1.62), X = BX + x * Math.cos(t) + z * Math.sin(t), Z = BZ - x * Math.sin(t) + z * Math.cos(t); colliders.push({ x: X, z: Z, r: 0.1, minX: X - 0.1, maxX: X + 0.1, minZ: Z - 0.1, maxZ: Z + 0.1 }); if (STAY) stand(true); }, group: g,
        get shown() { return st.shown; }, get ready() { return st.shown && st.k >= 1 && !st.up; },
        show: function (on, now) { on = on !== false; if (on === st.shown && !now) return; st.shown = g.visible = on; st.up = false; st.k = on && now ? 1 : 0; stand(on && !!now); flame.visible = false; if (hatch) hatch.visible = false; g.position.y = on && !now ? TOP : FLOOR; g.rotation.set(0, 0, 0); shadowAt = 0.05; },
        lift: function () { // the game stands still while one travels: the balloon draws its own last pictures, with the traveller in the basket
          if (st.up) return; st.up = true; flame.visible = true; var G = window.Game, cam = G && G.camera, from = cam && cam.position.clone(), t0 = performance.now(), to = g.getWorldPosition(new THREE.Vector3()); to.y += 1.72 * SIZE;
          (function tick() { var e = (performance.now() - t0) / 1000, y = 2.9 * Math.pow(Math.max(0, e - 0.25) / 1.05, 1.9), w = smooth(0, 0.45, e); g.position.y = FLOOR + y; burn(e); if (cam) { cam.position.lerpVectors(from, to, w); cam.position.y += y; G.draw(); } if (e < 1.9 && st.up) requestAnimationFrame(tick); })();
        },
        update: function (dt, t) {
          if (!st.shown || st.up) return;
          if (st.k < 1) { // down through the hatch: brisk at first, then gently, with short bursts of flame
            st.k = Math.min(1, st.k + dt / T); var u = st.k, d = clamp((u - 0.1) / 0.9, 0, 1), s = 2.6 * smooth(0, 0.12, u) * (1 - smooth(0.72, 0.84, u)); hatch.visible = s > 0.01; hatch.scale.set(s, 1, s); g.position.y = FLOOR + TOP * Math.pow(1 - d, 2.1); flame.visible = u > 0.35 && Math.sin(u * 34) > -0.1 && u < 0.97; burn(t); g.rotation.y = 0.5 * (1 - d) * (1 - d);
            if (st.k >= 1) { flame.visible = hatch.visible = false; g.position.y = FLOOR; stand(true); shadowAt = 0.05; }
          }
          g.rotation.z = 0.006 * Math.sin(t * 0.8); g.rotation.x = 0.005 * Math.sin(t * 0.63 + 1);
        }
      };
    }
    /* ================================================================= UPDATE */
    var shadowAt = -1, balloon = P2 || H.balloon ? buildBalloon() : null;
    function update(dt, t) {
      var k, s, e; dt = Math.min(dt || 0, 0.1); t = t || 0;
      if (later.due) { later.due = false; later.off.forEach(function (c) { colliders.splice(colliders.indexOf(c), 1); }); later.on.forEach(function (c) { colliders.push(c); }); }
      mFlame.uniforms.t.value = mShaft.uniforms.t.value = t % 1000; uFlick.value = Math.PI * (1 + 0.05 * Math.sin(t * 7.9) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 13.3)); glowP.material.opacity = TONE.glow[2] + 0.03 * Math.sin(t * 7.1) + 0.02 * Math.sin(t * 12.7);
      for (k = 0; k < pts.length; k++) pts[k].intensity = pts[k].userData.base * (1 + 0.045 * Math.sin(t * 8.3 + k * 2) + 0.03 * Math.sin(t * 13.9 + k * 5));
      if (dust) { dust2.position.y = 0.3 * Math.sin(t * 0.09 + 2); dust2.position.x = 0.35 * Math.sin(t * 0.11 + 1); dust2.position.z = 0.4 * Math.sin(t * 0.06); dust.position.y = 0.25 * Math.sin(t * 0.13); dust.position.x = 0.5 * Math.sin(t * 0.07); }
      for (k = 0; k < sst.length; k++) {
        s = sst[k]; if (!s.on && s.v === 0) continue; s.v = clamp(s.v + (s.on ? dt : -dt) * 0.9, 0, 1); var q = smooth(0, 1, s.v), pop = Math.sin(s.v * Math.PI);
        s.lamp.color.copy(lampOff).lerp(lampOn, q); s.sign.emissiveIntensity = 0.5 + 0.75 * q + pop * 0.6; s.halo.visible = s.v > 0; s.wood.emissiveIntensity = 0.035 * q + 0.1 * pop; s.haloM.opacity = q * 0.75 + pop * 0.5 + q * 0.02 * Math.sin(t * 6 + k);
      }
      for (k = 0; k < 3; k++) {
        s = chests[k]._s;
        if (s.shown !== s.fill) { if (s.shown < 0) s.shown = s.fill; s.shown += (s.fill - s.shown) * Math.min(1, dt * 7); if (Math.abs(s.fill - s.shown) < 0.002) s.shown = s.fill; s.heap.visible = s.shown > 0.001; s.heap.position.y = 0.13 + 0.55 * s.shown; s.heap.scale.y = 0.35 + 0.8 * s.shown; }
        if (s.b < 1) { s.b = Math.min(1, s.b + dt * 2.2); var d = 1 - s.b, o = Math.sin(s.b * 16) * d * d; s.box.scale.set(1 + o * 0.05, 1 - o * 0.1, 1 + o * 0.05); s.lid.rotation.x = -1.63 + o * 0.2; }
      }
      if (!P3) gateUpdate(dt); if (alive) alive(dt, t); if (balloon) balloon.update(dt, t); dragon.update(dt, t); merchant.update(dt, t); tree.update(dt, t);
      if (shadowAt >= 0) { shadowAt -= dt; if (shadowAt < 0) sun.shadow.needsUpdate = true; }
    }
    // cheaper far versions of the detailed pieces
    shelves.forEach(function (g) { farAll(g, 0.1, !FINE ? 7 : 14, 200); }); chests.forEach(function (c) { farAll(c.group, 0.055, !FINE ? 7 : 14, 150); }); farAll(merchant.group, 0.045, 14, 700); farAll(tree.group, 0.11, 9, 300); farAll(dragon.group, 0.1, 13, 2500); farAll(dragon.group, 0.07, 19.5, 700);
    // non-metals take only a little from the env map, so the hall's own lights shape the scene
    room.traverse(function (o) { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = o.material.userData.env || (o.material.metalness > 0.3 ? 0.9 : 0.3); });
    chests.forEach(function (c) { c._s.lid.rotation.x = -1.63; }); update(0, 0); later.due = P2;
    function waterLook(i) { // the fountain's water: 0 as it was, 1 rosy, 2 moonlit violet, 3 golden
      i = clamp(i | 0, 0, 3); waterM[0].color.set([0x6fd0e6, 0xf58fb4, 0x9a86f2, 0xffc64a][i]); waterM[1].color.set([0xe8fbff, 0xffd3e2, 0xd9d0ff, 0xffeaa6][i]);
      waterM[0].emissive.set([0x000000, 0x3a0a1c, 0x1a1050, 0x3a2200][i]);
    }
    return {
      relabel: function () { signs.forEach(function (s) { s.redraw(); }); }, colliders: colliders, shelves: shelves, chests: chests, group: room,
      setShelfDone: function (i, on) { if (sst[i]) sst[i].on = on !== false; },
      dragon: {
        group: dragon.group, wake: function () { dragon.setMode('awake'); shadowAt = 1.5; }, sleep: function () { dragon.setMode('sleep'); shadowAt = 2.1; },
        setMode: function (m) { dragon.setMode(m); shadowAt = 2.1; }, talk: dragon.talk, setHat: function (n) { dragon.setHat(n); shadowAt = 0.05; }, hat: dragon.hat, parts: dragon.parts, also: dragon.also
      },
      gate: gate, stepAt: stepAt, aside: aside, balloon: balloon, sourceBox: sourceBox, lampSpots: lampSpots, waterMat: waterM, waterLook: waterM ? waterLook : null, catSpot: catSpot, skyR: 42,
      merchant: { group: merchant.group, talk: merchant.talk }, tree: { group: tree.group, setGrowth: tree.setGrowth }, setCarpet: setCarpet, setBanners: setBanners,
      lights: { hemi: hemi, key: sun, points: pts, spot: spot }, refreshShadows: function () { sun.shadow.needsUpdate = true; }, update: update
    };
  }

  window.Room = { build: build };
})();
