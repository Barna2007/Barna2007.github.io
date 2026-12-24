/* Sárkányrend – room.js : the treasure hall, its shelves, chests, lights and Morgó the dragon.
   Exposes window.Room = { build(scene, {lowPower}) }. Needs global THREE (r160). */
(function () {
  'use strict';

  var P2 = !!(window.PART && window.PART.n === 2); // the glass garden behind the door
  var CATS = P2 ? ['Maszkok', 'Kulcsok', 'Lámpások', 'Kagylók', 'Tojások', 'Teáskannák', 'Műszerek', 'Játékok', 'Növények', 'Gombák', 'Hajók', 'Csengők'] : ['Koronák', 'Kelyhek', 'Könyvek', 'Fegyverek', 'Drágakövek', 'Bájitalok', 'Hangszerek', 'Órák', 'Lábbelik', 'Szobrok'];
  var SHELF_Z = P2 ? [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5] : [-9, -4.5, 0, 4.5, 9], NS = SHELF_Z.length, HX = P2 ? 24 : 16, HZ = P2 ? 16 : 12, HY = P2 ? 10 : 8; // hall half-width, half-length, height
  var TAU = Math.PI * 2;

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
  var _v = new THREE.Vector3(), _nm = new THREE.Matrix3(), _col = new THREE.Color();
  Batch.prototype.add = function (geo, color, m, jitter) {
    var P = geo.attributes.position, N = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color;
    var base = this.p.length / 3, k, x, y, z;
    m = m || new THREE.Matrix4();
    _nm.getNormalMatrix(m);
    _col.set(color === undefined ? 0xffffff : color);
    var j = 1 + (jitter ? rr(-jitter, jitter) : 0), r = _col.r * j, g = _col.g * j, b = _col.b * j;
    if (!geo.boundingBox) geo.computeBoundingBox();
    var bb = geo.boundingBox, dx = bb.max.x - bb.min.x, dy = bb.max.y - bb.min.y, dz = bb.max.z - bb.min.z;
    var ax = dy >= dx && dy >= dz ? 1 : dx >= dz ? 0 : 2, ou = rnd(), ov = rnd();
    for (k = 0; k < P.count; k++) {
      x = P.getX(k); y = P.getY(k); z = P.getZ(k);
      if (this.uvMode === 'grain') {
        // grain runs along the piece's longest side
        var l = ax === 1 ? y : ax === 0 ? x : z, a = ax === 1 ? x + z : ax === 0 ? y + z : x + y;
        this.u.push(a * 0.9 + ou, l * 0.45 + ov);
      } else if (this.uvMode === 'keep') this.u.push(U.getX(k), U.getY(k));
      _v.set(x, y, z).applyMatrix4(m);
      this.p.push(_v.x, _v.y, _v.z);
      var wx = _v.x, wy = _v.y, wz = _v.z;
      _v.set(N.getX(k), N.getY(k), N.getZ(k)).applyMatrix3(_nm).normalize();
      this.n.push(_v.x, _v.y, _v.z);
      if (this.uvMode === 'world') {
        var nx = Math.abs(_v.x), ny = Math.abs(_v.y), nz = Math.abs(_v.z);
        if (ny > nx && ny > nz) this.u.push(wx / 4, wz / 4);
        else if (nx > nz) this.u.push(wz / 4, wy / 4); else this.u.push(wx / 4, wy / 4);
      }
      if (C) this.c.push(C.getX(k) * r, C.getY(k) * g, C.getZ(k) * b); else this.c.push(r, g, b);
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

  /* Box with chamfered edges, centred on the origin. */
  function cbox(w, h, d, c) {
    c = Math.min(c === undefined ? 0.03 : c, w * 0.45, h * 0.45, d * 0.45);
    var H = [w / 2, h / 2, d / 2], pos = [], idx = [], nor = [], id = {};
    function v(sx, sy, sz, ax) { // corner vertex belonging to the face of axis ax
      var s = [sx, sy, sz], q = [];
      for (var k = 0; k < 3; k++) q.push(s[k] * (k === ax ? H[k] : H[k] - c));
      return q;
    }
    function poly(pts) {
      var a = pts[0], b = pts[1], e = pts[2];
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = e[0] - a[0], wy = e[1] - a[1], wz = e[2] - a[2];
      var nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, l = Math.hypot(nx, ny, nz) || 1;
      var out = nx * (a[0] + e[0]) + ny * (a[1] + e[1]) + nz * (a[2] + e[2]) >= 0 ? 1 : -1;
      var s = pos.length / 3;
      pts.forEach(function (p) { pos.push(p[0], p[1], p[2]); nor.push(out * nx / l, out * ny / l, out * nz / l); });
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
      poly([mk(-1, a), mk(1, a), mk(1, b), mk(-1, b)]);
    }); });
    S.forEach(function (x) { S.forEach(function (y) { S.forEach(function (z) { poly([v(x, y, z, 0), v(x, y, z, 1), v(x, y, z, 2)]); }); }); });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setIndex(idx);
    return g;
  }
  /* Cheaper wall-hugging block: chamfered front, no hidden back (18 triangles). */
  function slab(w, h, d, c) {
    var g = new THREE.BufferGeometry(), a = w / 2, b = h / 2, f = d / 2, A = a - c, B = b - c, p = [], n = [], ix = [];
    function q(v, nx, ny, nz) { var s = p.length / 3; v.forEach(function (e) { p.push(e[0], e[1], e[2]); n.push(nx, ny, nz); }); ix.push(s, s + 1, s + 2, s, s + 2, s + 3); }
    var m = f - c, k = Math.SQRT1_2;
    q([[-A, -B, f], [A, -B, f], [A, B, f], [-A, B, f]], 0, 0, 1);
    q([[A, -B, f], [a, -b, m], [a, b, m], [A, B, f]], k, 0, k); q([[-a, -b, m], [-A, -B, f], [-A, B, f], [-a, b, m]], -k, 0, k);
    q([[-A, B, f], [A, B, f], [a, b, m], [-a, b, m]], 0, k, k); q([[-a, -b, m], [a, -b, m], [A, -B, f], [-A, -B, f]], 0, -k, k);
    q([[a, -b, m], [a, -b, -f], [a, b, -f], [a, b, m]], 1, 0, 0); q([[-a, -b, -f], [-a, -b, m], [-a, b, m], [-a, b, -f]], -1, 0, 0);
    q([[-a, b, m], [a, b, m], [a, b, -f], [-a, b, -f]], 0, 1, 0); q([[-a, -b, -f], [a, -b, -f], [a, -b, m], [-a, -b, m]], 0, -1, 0);
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setIndex(ix); return g;
  }
  function cyl(r1, r2, h, n, open) { return new THREE.CylinderGeometry(r1, r2, h, n || 10, 1, !!open); }
  function ball(r, a, b) { return new THREE.SphereGeometry(r, a || 10, b || 7); }
  function lathe(pts, n) { return new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), n || 10); }
  function tube(pts, r, seg, rad) {
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(function (p) { return p.isVector3 ? p : new THREE.Vector3(p[0], p[1], p[2]); })), seg || 16, r, rad || 6);
  }

  /* ----------------------------------------------------------------- textures */
  function canvas(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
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
  function glowCanvas() {
    return canvas(64, 64, function (g) {
      var a = g.createRadialGradient(32, 32, 0, 32, 32, 32);
      a.addColorStop(0, 'rgba(255,255,255,1)'); a.addColorStop(0.22, 'rgba(255,255,255,.5)'); a.addColorStop(0.58, 'rgba(255,255,255,.15)'); a.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = a; g.fillRect(0, 0, 64, 64);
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
    } else {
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
    g.restore();
  }
  var FONT = 'Georgia, "Palatino Linotype", "Noto Serif", "DejaVu Serif", serif';
  var signs = [];
  function signCanvas(w, h, bg, edge, fg, dark, drawIcon, key) {
    var draw = function (g) {
      var text = window.L ? L.t(key) : key; g.textAlign = 'left'; g.lineCap = 'butt';
      g.fillStyle = bg; g.fillRect(0, 0, w, h);
      for (var k = 0; k < 40; k++) { g.fillStyle = k % 2 ? 'rgba(255,220,170,.035)' : 'rgba(0,0,0,.09)'; g.fillRect(0, rnd() * h, w, rr(1, 6)); }
      g.strokeStyle = edge; g.lineWidth = h * 0.045; rrect(g, h * 0.07, h * 0.07, w - h * 0.14, h * 0.86, h * 0.14); g.stroke();
      var is = h * 0.62, size = h * 0.6, avail = w - is - h * 0.75;
      g.font = 'bold ' + size + 'px ' + FONT;
      var tw = g.measureText(text).width; if (tw > avail) { size *= avail / tw; g.font = 'bold ' + size + 'px ' + FONT; tw = g.measureText(text).width; }
      var x = (w - (is + h * 0.22 + tw)) / 2;
      drawIcon(g, x, h * 0.19, is);
      g.textBaseline = 'alphabetic'; g.fillStyle = 'rgba(0,0,0,.7)'; g.fillText(text, x + is + h * 0.22 + h * 0.018, h * 0.5 + size * 0.34 + h * 0.025);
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
    var scales = tex(canvas(128, 128, function (g) {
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
    if (scaleN) { skin.normalMap = scaleN; skin.normalScale.set(0.55, 0.55); }
    var plain = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.5, metalness: 0, side: THREE.DoubleSide }), 0xffc890, 0.18);
    var cloth = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, side: THREE.DoubleSide });
    function mesh(g, m, parent, cast) { var o = new THREE.Mesh(g, m); o.castShadow = cast !== false; o.receiveShadow = true; (parent || root).add(o); return o; }

    /* bed: an enormous, well-loved cushion */
    var bed = new Batch('keep'), cg = new THREE.SphereGeometry(1, 42, 14), cp = cg.attributes.position, cc = [], i;
    for (i = 0; i < cp.count; i++) {
      var x = cp.getX(i), y = cp.getY(i), z = cp.getZ(i), f = Math.hypot(x, z) || 1e-5, q = Math.pow(f, 0.55) / f, an = Math.atan2(z, x);
      var se = 1 / Math.pow(Math.pow(Math.abs(Math.cos(an)), 3.2) + Math.pow(Math.abs(Math.sin(an)), 3.2), 1 / 3.2);
      var puff = 1 + 0.05 * Math.sin(an * 14) * smooth(0.5, 1, f);
      cp.setXYZ(i, x * q * se * 2.42, Math.sign(y) * Math.pow(Math.abs(y), 0.75) * 0.27 * puff, z * q * se * 1.27);
      var st = Math.sin(an * 14) > 0 ? 1 : 0.8; cc.push(st, st, st);
    }
    cg.computeVertexNormals(); cg.setAttribute('color', new THREE.Float32BufferAttribute(cc, 3));
    bed.add(cg, 0x2c5c9c, mat4(0, -0.2, 0));
    var cord = [];
    for (i = 0; i < 40; i++) { an = i / 40 * TAU; se = 1 / Math.pow(Math.pow(Math.abs(Math.cos(an)), 3.2) + Math.pow(Math.abs(Math.sin(an)), 3.2), 1 / 3.2); cord.push(new THREE.Vector3(Math.cos(an) * se * 2.44, -0.2, Math.sin(an) * se * 1.29)); }
    bed.add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cord, true), 60, 0.045, 5, true), 0xf2b441);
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
      c.multiplyScalar(0.62 + 0.38 * smooth(-0.05, 0.45, y));
    }, [-2.05, -0.12, -1.4], [1.75, 1.72, 1.3], low ? 0.115 : 0.088);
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
    var JAW = prim(0, -0.19, 0.4, 0.3, 0.185, 0.33, 0.12), PEACH = P2 ? new THREE.Color(2.15, 1.1, 0.56) : new THREE.Color(1.9, 1.2, 0.85), // over-bright on purpose: the chin only ever gets the dim light from the floor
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
    var headGeo = clay(upper, function (x, y, z, nx, ny, nz, c) { face(x, y, z, nx, ny, nz, c); c.lerp(MAW, smooth(0.004, -0.02, y - lipY(x)) * smooth(0.35, 0.31, Math.abs(x)) * smooth(0.3, 0.4, z)); }, [-0.72, -0.5, -0.62], [0.72, 0.68, 1.0], low ? 0.058 : 0.049);
    var headM = rim(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }), 0xffa060, 0.28); if (scaleN) { headM.normalMap = scaleN.clone(); headM.normalMap.repeat.set(1.7, 1.7); headM.normalScale.set(0.22, 0.22); }
    mesh(headGeo, headM, head);
    // lower jaw: its own piece, hinged below the ears, so Morgó can talk
    var jaw = new THREE.Group(), JY = -0.13, JZ = 0.08; jaw.position.set(0, JY, JZ); head.add(jaw);
    var jawB = new Batch('keep'), jawGeo = clay(lower, function (x, y, z, nx, ny, nz, c) { slope(_v.set(x, y, z), _v); face(x, y, z, _v.x, _v.y, _v.z, c); c.lerp(MAW, smooth(0.45, 0.8, ny) * smooth(-0.03, -0.012, y - lipY(x)) * smooth(0.34, 0.29, Math.abs(x))); }, [-0.5, -0.46, -0.06], [0.5, 0.04, 0.92], low ? 0.054 : 0.048), jp = jawGeo.attributes.position, jn = jawGeo.attributes.normal;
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
    jawB.add(jawGeo, 0xffffff, mat4(0, -JY, -JZ));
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
      hb.add(ball(0.076, 8, 6), 0xf2b45c, mat4(s * 0.56, 0.8, -0.53)); hb.add(new THREE.TorusGeometry(0.082, 0.02, 6, 12), 0xf2b45c, mat4(s * 0.43, 0.63, -0.22, 0.9, s * 0.35, 0));
      // frilled ear
      var es = new THREE.Shape(); es.moveTo(0, 0.11); es.quadraticCurveTo(0.24, 0.24, 0.5, 0.12); es.quadraticCurveTo(0.34, 0.08, 0.36, -0.04); es.quadraticCurveTo(0.22, 0, 0.2, -0.13); es.quadraticCurveTo(0.1, -0.06, 0, -0.1);
      var eg = new THREE.ShapeGeometry(es, 6), ep = eg.attributes.position; for (var k = 0; k < ep.count; k++) ep.setZ(k, 0.1 * Math.sin(ep.getX(k) * 5)); eg.computeVertexNormals();
      hb.add(eg, 0xffa04e, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, s > 0 ? -0.25 : -0.25));
      hb.add(tube([[0, 0.1, 0], [0.24, 0.19, 0.09], [0.5, 0.12, 0.06]], 0.028, 8, 6), 0xb23a2a, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, -0.25));
      sown = seed; hb.add(ball(0.031, 7, 5), 0xb23a2a, mat4(s * 0.47, 0.14, -0.08, 0, s > 0 ? 0.35 : Math.PI - 0.35, -0.25).multiply(mat4(0.5, 0.12, 0.06))); seed = sown;
    });
    mesh(jawB.geo(), plain, jaw);
    mesh(hb.geo(), plain, head);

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
      var stripe = Math.floor(uu * 9) % 2 ? 1 : 0; _col.set(stripe ? 0xf6ecd2 : 0x2d6d8f); tcol.push(_col.r, _col.g, _col.b);
    }
    tg.computeVertexNormals(); tg.setAttribute('color', new THREE.Float32BufferAttribute(tcol, 3)); cb.add(tg, 0xffffff);
    cb.add(new THREE.TorusGeometry(0.335, 0.075, 8, 24), 0xfff4dc, mat4(0, 0.02, 0, Math.PI / 2)); cb.add(new THREE.IcosahedronGeometry(0.12, 2), 0xfff4dc, mat4(-0.59, 0.03, 0.17));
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
        b.add(new THREE.TorusGeometry(0.335, 0.05, 6, 26), 0x3f7a3c, mat4(0, 0.01, 0, Math.PI / 2));
        var cols = [0xffd9e6, 0xf27fa5, 0xfff3d0, 0x9c7be0, 0xffb84a];
        for (var k = 0; k < 11; k++) {
          var a = k / 11 * TAU + 0.12, F = mat4(Math.sin(a) * 0.36, 0.05 + 0.03 * (k % 2), Math.cos(a) * 0.36, -0.45, a, 0, 1 + 0.25 * (k % 3 === 0)), c = cols[(k * 3) % 5];
          for (var q = 0; q < 5; q++) { var h = q / 5 * TAU; b.add(ball(1, 7, 5), c, F.clone().multiply(mat4(Math.sin(h) * 0.062, Math.cos(h) * 0.062, 0.03, 0, 0, -h, 0.042, 0.058, 0.02))); }
          b.add(ball(0.036, 8, 6), c === 0xffb84a ? 0x8a4a1c : 0xffc22e, F.clone().multiply(mat4(0, 0, 0.045)));
          b.add(ball(1, 6, 4), k % 2 ? 0x5fa04a : 0x3f7a3c, F.clone().multiply(mat4(0.1, -0.075, 0, 0, 0, 0.9, 0.035, 0.085, 0.014)));
        }
      },
      wizard: function (b) {
        b.add(lathe([[0.001, 0], [0.3, 0], [0.5, -0.05], [0.64, -0.02], [0.645, 0.005], [0.5, -0.02], [0.33, 0.045], [0.31, 0.05]], 26), 0x43358f);
        var path = new THREE.CatmullRomCurve3([new THREE.Vector3(0, 0.02, 0), new THREE.Vector3(0, 0.32, -0.02), new THREE.Vector3(0.05, 0.6, -0.06), new THREE.Vector3(0.2, 0.8, -0.06), new THREE.Vector3(0.4, 0.8, 0)]);
        var g = new THREE.TubeGeometry(path, 16, 1, 16), p = g.attributes.position, v = new THREE.Vector3();
        for (var k = 0; k < p.count; k++) { var u = Math.floor(k / 17) / 16, w = 0.33 * Math.pow(1 - u, 0.8) + 0.012 + 0.016 * Math.sin(u * 40) * (1 - u); path.getPointAt(u, v); p.setXYZ(k, v.x + (p.getX(k) - v.x) * w, v.y + (p.getY(k) - v.y) * w, v.z + (p.getZ(k) - v.z) * w); }
        g.computeVertexNormals(); b.add(g, 0x4d3da6); b.add(new THREE.TorusGeometry(0.315, 0.035, 6, 24), 0xf2b441, mat4(0, 0.075, 0, Math.PI / 2, 0, 0, 1, 1, 1.4));
        var st = new THREE.Shape(); for (k = 0; k < 10; k++) { var a = k / 10 * TAU, R = k % 2 ? 0.45 : 1; k ? st.lineTo(Math.sin(a) * R, Math.cos(a) * R) : st.moveTo(0, 1); }
        var sg = new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false });
        [[0.02, 0.24, 0.075, 0], [-0.55, 0.36, 0.05, 0.3], [0.75, 0.33, 0.055, 0.5], [0.15, 0.47, 0.045, 0.6], [-1.5, 0.22, 0.06, 0.2], [1.7, 0.2, 0.065, 0.1]].forEach(function (q) { var h = 0.335 * Math.pow(1 - q[1] / 1.08, 0.8) + 0.012; b.add(sg, 0xffd24a, mat4(Math.sin(q[0]) * h, q[1], Math.cos(q[0]) * h - 0.015, -0.3, q[0], q[3], q[2])); });
        b.add(ball(0.05, 9, 7), 0xffd24a, mat4(0.43, 0.78, 0.01));
      },
      stars: function (b) { // a ring of golden stars for supporters
        b.add(new THREE.TorusGeometry(0.325, 0.03, 8, 30), 0xffc02e, mat4(0, 0.01, 0, Math.PI / 2));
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
      }
    };
    var hatMetal = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.3, metalness: 0.6, side: THREE.DoubleSide, envMapIntensity: 0.9 });
    function setHat(n) {
      if (n !== 'nightcap' && !HATS[n]) n = 'nightcap';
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
    var target = 0, eyeTarget = 0, awake = 0, eyes = 0, push = 0, talkOn = false, talkAmt = 0, k;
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
      cap.rotation.z = 0.2 + 0.02 * br + over * 1.6;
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
    return { group: root, update: update, setMode: function (m) { var q = MODES[m] || MODES.sleep; target = q[0]; eyeTarget = q[1]; }, talk: function (on) { talkOn = !!on; }, setHat: setHat, hat: function () { return hatName; } };
  }

  /* ===================================================================== ROOM */
  function build(scene, opts) {
    var low = !!(opts && opts.lowPower); seed = 7;
    var room = new THREE.Group(); room.name = 'room'; scene.add(room);
    var colliders = [];
    function solid(x, z, w, d) { colliders.push({ minX: x - w / 2, maxX: x + w / 2, minZ: z - d / 2, maxZ: z + d / 2 }); }
    var later = { off: [], on: [], due: false }, POT = [23.36, 15.34]; // garden: the coins are laid out around the colliders in `off`; on the first step those in `on` take their place

    /* ---- materials */
    var stoneT = tex(grainCanvas(false), true), woodT = tex(grainCanvas(true), true), glowT = tex(glowCanvas());
    var WS = low ? 512 : 1024, wallC = P2 ? masonry(WS, 8, 0.2, 0.36, 42, 24, 70, 3) : masonry(WS, 8, 0.14, 0.27, 194, 27, 35, 4), floorC = P2 ? masonry(WS, 4, 0.24, 0.26, 38, 26, 62, 4, true) : masonry(WS, 4, 0.2, 0.36, 205, 12, 27, 4.5, true);
    var wallT = tex(wallC.color, true), floorT = tex(floorC.color, true);
    function std(o) { return new THREE.MeshStandardMaterial(o); }
    /* Baked light: every static vertex carries the glow of nearby torches, candles and lanterns, so the hall can be
       full of warm pools without extra real-time lights. uFlick lets that glow breathe with the flames. */
    var LB = [], uFlick = { value: 1 }, FLOORMAP = { value: null };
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
        B[i] = Math.min(r, 14); B[i + 1] = Math.min(g, 9); B[i + 2] = Math.min(b, 9);
      }
      geo.setAttribute('bake', new THREE.BufferAttribute(B, 3)); return geo;
    }
    function warm(x, y, z, p, reach) { p *= 0.6; LB.push([x, y, z, p, p * 0.5, p * 0.17, reach * reach]); }
    var mStone = baked(std({ vertexColors: true, map: stoneT, roughness: 0.86, flatShading: true }));
    var mWood = baked(std({ vertexColors: true, map: woodT, roughness: 0.62, flatShading: true }));
    var mMetal = baked(std({ vertexColors: true, roughness: 0.32, metalness: 0.7 }));
    var mCloth = baked(std({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }));
    var mWall = baked(std({ vertexColors: true, map: wallT, roughness: 0.9 })), mFloor = baked(std({ map: floorT, roughness: 0.8 }), true); mFloor.userData.env = 0.75; mWall.userData.wall = true;
    if (!low) {
      var wr = relief(wallC.height, 5.5, 9), frl = relief(floorC.height, 3.6, 5, [0.5, 0.85]);
      mWall.normalMap = wr.normal; mWall.normalScale.set(0.85, 0.85); mFloor.normalMap = frl.normal; mFloor.normalScale.set(0.7, 0.7); mFloor.roughnessMap = frl.rough; mFloor.roughness = 1;
      mStone.normalMap = relief(canvas(256, 256, function (g) { g.fillStyle = '#888'; g.fillRect(0, 0, 256, 256); for (var k = 0; k < 520; k++) { g.fillStyle = k % 2 ? 'rgba(255,255,255,.13)' : 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(rnd() * 256, rnd() * 256, rr(1, 9), rr(1, 3.5), 0.8 + rr(-0.4, 0.4), 0, TAU); g.fill(); } }), 3, 14).normal; mStone.normalScale.set(0.6, 0.6);
      mWood.normalMap = relief(woodT.image, 4, 5).normal; mWood.normalScale.set(0.5, 0.5);
    } else { mWall.bumpMap = wallT; mWall.bumpScale = 2.5; }

    var stone = new Batch('grain'), wood = new Batch('grain'), beams = new Batch('grain'), metal = new Batch('grain'), cloth = new Batch('keep'), wall = new Batch('world'), arch = new Batch('grain');
    var STONE = 0x5c8ea0, STONE_D = 0x406b7c, STONE_L = 0x8aacb0, OAK = 0x8f6b40, OAK_D = 0x5e4529, IRON = 0x4d4a50, GOLD = 0xffc348;
    if (P2) { STONE = 0xd9cfba; STONE_D = 0xb3a78c; STONE_L = 0xf4ecdb; IRON = 0x2f6f62; }
    var flames = [], glows = []; // [x,y,z,size]
    function add(m, parent) { (parent || room).add(m); return m; }

    /* ---- floor, carpet */
    var fg = new THREE.PlaneGeometry(HX * 2, HZ * 2, low ? HX * 2 : 64, low ? HZ * 2 : 48).rotateX(-Math.PI / 2), fu = fg.attributes.uv; for (var i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * HX * 2 / 4.4, fu.getY(i) * HZ * 2 / 4.4);
    var floor = add(new THREE.Mesh(fg, mFloor)); floor.receiveShadow = true;
    // carpet and banner colours can be changed from the shop
    var RUGS = [['#8e2430', '#5b1826', '#9c2a33', '#d99a3a', '#e8b04a'], ['#14555c', '#0c353f', '#1a6a70', '#e0b050', '#f0cf80'], ['#4a2a6e', '#2c1848', '#5c3688', '#d9a4d8', '#f0c8e6'], ['#a86f1c', '#5e3510', '#c48a2a', '#7a1f28', '#8e2430']];
    function drawRug(g, w, h, pal) {
      var k;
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
    var rugC = canvas(256, 1536, function (g, w, h) { drawRug(g, w, h, RUGS[0]); }), carpetT = tex(rugC), rug = 0;
    function setCarpet(i) { i = clamp(i | 0, 0, 3); if (P2) { i = i || 1; if (i !== rug && mosaicT) { rug = i; mosaic(rugC2.getContext('2d'), RUGS[i]); mosaicT.needsUpdate = true; } return; } if (i === rug) return; rug = i; drawRug(rugC.getContext('2d'), rugC.width, rugC.height, RUGS[i]); carpetT.needsUpdate = true; }
    var mRug = baked(std({ map: carpetT, color: 0xc4b6b0, roughness: 0.98, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    if (!low) { // basket weave
      mRug.normalMap = relief(canvas(64, 64, function (g) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { var o = (x + y) & 1, a = o ? g.createLinearGradient(x * 16, 0, x * 16 + 16, 0) : g.createLinearGradient(0, y * 16, 0, y * 16 + 16); a.addColorStop(0, '#333'); a.addColorStop(0.5, '#eee'); a.addColorStop(1, '#333'); g.fillStyle = a; g.fillRect(x * 16, y * 16, 16, 16); } }), 1.6, 18).normal;
      mRug.normalMap.repeat.set(22, 124); mRug.normalScale.set(0.8, 0.8);
    }
    var rugG = null, carpet;
    if (!P2) {
    rugG = new THREE.PlaneGeometry(3.1, 17.4, 4, 24).rotateX(-Math.PI / 2).translate(0, 0.006, 0.4); carpet = add(new THREE.Mesh(rugG, mRug)); carpet.receiveShadow = true;
    (function () { // knotted fringe at both ends
      var g = new THREE.BufferGeometry(), p = [], n = [], u = [], ix = [], N = low ? 40 : 74;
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
      var ww = q[1] - q[0], g = new THREE.PlaneGeometry(ww, q[3] - q[2], Math.max(1, Math.round(low ? ww / 2 : ww * 2)), low ? 6 : 18).translate((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, 0), p = g.attributes.position, c = [];
      for (var k = 0; k < p.count; k++) {
        var X = p.getX(k), y = (p.getY(k) + HY / 2) / HY, s = 0.6 + 0.4 * smooth(0, 0.22, y) - 0.32 * smooth(0.6, 1, y); s *= 0.72 + 0.28 * smooth(0, 1.6, w[3] / 2 - Math.abs(X));
        var ms = smooth(0.35, 0.95, 0.5 + 0.5 * Math.sin(X * 1.7 + w[2] * 3) * Math.sin(X * 0.61 + 2)) * smooth(0.3, 0.02, y) + 0.5 * smooth(0.62, 0.95, Math.sin(X * 1.13 + 1)) * smooth(0.62, 0.52, y) * smooth(0.3, 0.5, y); // damp and moss
        c.push(s * (1 - 0.42 * ms), s * (1 + 0.02 * ms), s * (1 - 0.62 * ms));
      }
      g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); wall.add(g, 0xffffff, mat4(w[0], HY / 2, w[1], 0, w[2], 0)); });
      var len = w[3], F = mat4(w[0], 0, w[1], 0, w[2], 0);
      function on(geo, col, x, y, z, j) { stone.add(geo, col, F.clone().multiply(mat4(x, y, z)), j); }
      var n = Math.round(len / 1.5), CORN = w[1] === HZ ? 3.72 : 4.3, b = slab(len / n - 0.03, 0.42, 0.2, 0.05), b2 = slab(len / n - 0.02, 0.2, 0.26, 0.05);
      for (k = 0; k < n; k++) { on(b, STONE_D, -len / 2 + (k + 0.5) * len / n, 0.21, 0.06, 0.12); if (w[1] !== HZ || Math.abs(-len / 2 + (k + 0.5) * len / n) > 6.4) on(b2, STONE, -len / 2 + (k + 0.5) * len / n, CORN, 0.06, 0.1); }
      for (k = 0; k < 24; k++) { // proud stones, kept clear of windows, shelves and niches
        var px = rr(-len / 2 + 0.6, len / 2 - 0.6), py = rr(0.7, 7.3), ap = Math.abs(px), busy = w[1] === HZ ? ap < 6.8 || (ap < 12.6 && py < 4) : w[1] === -HZ ? ap < 9.8 && py > 3.9 || ap < 4.6 : py < 4.6 || Math.abs((ap + 2.25) % 4.5 - 2.25) < 1.2;
        if (!busy) on(slab(rr(0.4, 0.75), rr(0.3, 0.44), 0.12, 0.04), 0x47768a, px, py, 0.015, 0.16);
      }
      // moulded top course; under the cornice a row of small carved teeth
      n = Math.round(len / (low ? 4 : 2)); b = slab(len / n - 0.015, 0.3, 0.34, 0.08); for (k = 0; k < n; k++) on(b, STONE, -len / 2 + (k + 0.5) * len / n, 7.62, 0.06, 0.1);
      if (!low) { n = Math.round(len / 0.62); b = slab(0.24, 0.17, 0.2, 0.05); for (k = 0; k < n; k++) { px = -len / 2 + (k + 0.5) * len / n; if (w[1] !== HZ || Math.abs(px) > 6.6) on(b, STONE_D, px, CORN - 0.18, 0.05, 0.12); } }
      // pilasters behind the torches
      (w[1] === -HZ ? [-5.3, 5.3, -12.6, 12.6] : w[1] === HZ ? [-12.55, 12.55] : [-6.75, -2.25, 2.25, 6.75]).forEach(function (x) {
        on(slab(0.62, 0.5, 0.26, 0.05), STONE_D, x, 0.25, 0.1); on(slab(0.46, CORN - 0.95, 0.14, 0.05), STONE, x, 0.5 + (CORN - 0.95) / 2, 0.05, 0.05); on(slab(0.58, 0.14, 0.24, 0.04), STONE_L, x, CORN - 0.42, 0.08); on(slab(0.68, 0.16, 0.32, 0.05), STONE_L, x, CORN - 0.28, 0.1);
        if (low) return;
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
    beams.add(new THREE.PlaneGeometry(HX * 2, HZ * 2), 0x54402c, mat4(0, HY, 0, Math.PI / 2));
    for (i = 0; i < 13; i++) beams.add(cbox(0.26, 0.28, HZ * 2, 0.04), OAK_D, mat4(-14.4 + i * 2.4, HY - 0.13, 0), 0.12);
    [-9, -3, 3, 9].forEach(function (z) { beams.add(cbox(HX * 2, 0.36, 0.38, 0.05), 0x745532, mat4(0, HY - 0.36, z), 0.08); });

    /* ---- pillars and arcades */
    PX.forEach(function (x) { PZ.forEach(function (z) {
      solid(x, z, 1.1, 1.1);
      stone.add(cbox(1.12, 0.28, 1.12, 0.05), STONE_D, mat4(x, 0.14, z)); stone.add(cbox(0.98, 0.18, 0.98, 0.05), STONE, mat4(x, 0.37, z));
      stone.add(lathe([[0.48, 0.46], [0.51, 0.55], [0.48, 0.64], [0.41, 0.71], [0.39, 2.6], [0.375, 4.6], [0.42, 4.67], [0.42, 4.78], [0.38, 4.83]], 12), STONE, mat4(x, 0, z));
      stone.add(cyl(0.7, 0.41, 0.44, 8), STONE_L, mat4(x, 5.05, z, 0, Math.PI / 8)); stone.add(cbox(1.16, 0.22, 1.16, 0.05), STONE, mat4(x, 5.36, z));
      [3.6, 1.2].forEach(function (y) { metal.add(new THREE.TorusGeometry(0.402, 0.034, low ? 3 : 4, low ? 9 : 12), GOLD, mat4(x, y, z, Math.PI / 2)); });
    }); });
    function arcade(len, spans, m) {
      var sh = new THREE.Shape(); sh.moveTo(-len / 2, HY); sh.lineTo(-len / 2, 5.47);
      spans.forEach(function (s) { sh.lineTo(s[0], 5.47); sh.absellipse((s[0] + s[1]) / 2, 5.47, (s[1] - s[0]) / 2, s[2], Math.PI, 0, true); });
      sh.lineTo(len / 2, 5.47); sh.lineTo(len / 2, HY);
      arch.add(new THREE.ExtrudeGeometry(sh, { depth: 0.6, bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.05, bevelSegments: 1, curveSegments: 9 }), 0x518296, m.clone().multiply(mat4(0, 0, -0.3)));
    }
    PZ.forEach(function (z) { arcade(HX * 2, [[-15.6, -8.98, 1.7], [-8.02, 8.02, 2.15], [8.98, 15.6, 1.7]], mat4(0, 0, z)); });
    PX.forEach(function (x) { arcade(HZ * 2, [[-11.6, -6.48, 1.6], [-5.52, -0.48, 1.6], [0.48, 5.52, 1.6], [6.48, 11.6, 1.6]], mat4(x, 0, 0, 0, Math.PI / 2)); });
    }
    /* ================================================================= THE GLASS GARDEN
       Marble, copper gone green, palms, water and afternoon sun: everything the first hall is not. */
    var alive = null, rugC2 = null, leafy = new Batch('keep'), mLeaf = null;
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
      function rib(z, r) { var p = []; for (k = 0; k <= 12; k++) { a = k / 12 * Math.PI; p.push([Math.cos(a) * (HX - 0.1), VY + Math.sin(a) * (VH - 0.1), z]); } metal.add(tube(p, r, low ? 22 : 40, low ? 4 : 6), COP); }
      for (i = 0; i <= 8; i++) rib(-HZ + 0.1 + i * (HZ * 2 - 0.2) / 8, i % 2 ? 0.07 : 0.13);
      for (i = 1; i < 10; i++) { a = i / 10 * Math.PI; metal.add(cbox(0.1, 0.1, HZ * 2, 0.02), i === 5 ? COP : COP_D, mat4(Math.cos(a) * (HX - 0.1), VY + Math.sin(a) * (VH - 0.1), 0, 0, 0, a)); }
      [-1, 1].forEach(function (s) { for (i = 1; i < 12; i++) { a = i / 12 * Math.PI; var l = Math.hypot(Math.cos(a) * HX, Math.sin(a) * VH), t = Math.atan2(Math.sin(a) * VH, Math.cos(a) * HX); metal.add(cbox(l - 2, 0.08, 0.08, 0.01), COP_D, mat4(Math.cos(t) * (l / 2 + 1), VY + Math.sin(t) * (l / 2 + 1), s * (HZ - 0.08), 0, 0, t)); } var p = []; for (k = 0; k <= 10; k++) { a = k / 10 * Math.PI; p.push([Math.cos(a) * 2, VY + Math.sin(a) * 2, s * (HZ - 0.08)]); } metal.add(tube(p, 0.08, 16, 5), GOLD); });
      // ---- low marble walls with panels and a moulded top
      [[0, -HZ, 0, HX * 2], [0, HZ, Math.PI, HX * 2], [-HX, 0, Math.PI / 2, HZ * 2], [HX, 0, -Math.PI / 2, HZ * 2]].forEach(function (w) {
        var F = mat4(w[0], 0, w[1], 0, w[2], 0), L = w[3], D0 = DOOR.w / 2; function on(g, c, x, y, z, j) { stone.add(g, c, F.clone().multiply(mat4(x, y, z)), j); }
        (w[1] === HZ ? [[-L / 2, -D0, 0, VY], [D0, L / 2, 0, VY], [-D0, D0, DOOR.top, VY]] : [[-L / 2, L / 2, 0, VY]]).forEach(function (q) { var W = q[1] - q[0], g = new THREE.PlaneGeometry(W, q[3] - q[2], Math.max(1, Math.round(W / (low ? 2 : 1))), 4).translate((q[0] + q[1]) / 2, (q[2] + q[3]) / 2, 0), P = g.attributes.position, c = []; for (k = 0; k < P.count; k++) { var y = P.getY(k) / VY, s = 0.74 + 0.26 * smooth(0, 0.3, y); c.push(s, s, s * 0.98); } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); wall.add(g, 0xffffff, F); });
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
        for (q = 0; q < seg; q++) { var u = q / seg, nx = x + Math.sin(dir) * lean * u * u, nz = z + Math.cos(dir) * lean * u * u; wood.add(cyl(0.2 - u * 0.07, 0.15 - u * 0.05, h / seg + 0.05, 7), q % 2 ? 0xc29a6c : 0xa8804f, mat4(nx, 0.75 + (q + 0.5) * h / seg, nz, 0, q)); X = nx; Z = nz; }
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
      for (k = 0; k < (low ? 14 : 24); k++) { a = rr(0.12, 0.42) * Math.PI; if (k % 2) a = Math.PI - a; var vx = Math.cos(a) * (HX - 0.12), vy = VY + Math.sin(a) * (VH - 0.12), vz = -HZ + 0.1 + (1 + k % 7) * (HZ * 2 - 0.2) / 8, nl = 2 + k * 3 % 4; for (var q = 0; q < nl; q++) for (i = 0; i < 2; i++) card(4, vx, vy - (q + 1) * 0.62, vz, k + i * Math.PI / 2, 0, 0.46 * (1 - q * 0.13), 0.64, TINT[(q + k) % 4], 0, 0.6); }
      // Morgó's sunny hillock: grass and flowers round the edge, where the cushion leaves room
      (function () {
        var hg = ball(1, 26, 9), P = hg.attributes.position, c = []; for (k = 0; k < P.count; k++) { var s = 0.86 + 0.1 * Math.sin(P.getX(k) * 9 + P.getZ(k) * 5) + 0.12 * P.getY(k); c.push(s, s, s * 0.9); } hg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); cloth.add(hg, 0x6fae50, mat4(0, 0, -HZ + 2, 0, 0, 0, 4.2, 0.62, 1.75));
        for (k = 0; k < 46; k++) { a = (k * 0.618 % 1 - 0.5) * 4.4; var hr = 0.83 + 0.15 * (k * 0.37 % 1), y = 0.62 * Math.sqrt(1 - hr * hr), x = Math.sin(a) * 4.2 * hr, z = -HZ + 2 + Math.cos(a) * 1.75 * hr, w = Math.atan2(Math.sin(a) / 4.2, Math.cos(a) / 1.75); card(3, x, y - 0.03, z, w + rr(-0.4, 0.4), 0.18, rr(0.3, 0.44), rr(0.15, 0.26), TINT[k % 4], 0, 1.6); if (k % 2) bloom(k * 5 % 8, x + 0.1, y + 0.1 + 0.05 * (k % 3), z + Math.cos(w) * 0.05, w, -0.45, rr(0.12, 0.16)); }
      })();
      // ---- the fountain in the middle, on a round mosaic
      solid(0, 0, 5, 2.6); solid(0, 0, 2.6, 5); solid(0, 0, 4.1, 4.1);
      stone.add(lathe([[2.3, 0], [2.5, 0.06], [2.5, 0.16], [2.36, 0.22], [2.36, 0.5], [2.52, 0.56], [2.52, 0.68], [2.2, 0.68], [2.16, 0.2], [0.001, 0.2]], low ? 20 : 32), STONE_L, mat4(0, 0, 0)); stone.add(lathe([[0.5, 0.2], [0.34, 0.4], [0.24, 0.9], [0.3, 1.25], [1.1, 1.5], [1.18, 1.62], [1.04, 1.62], [0.2, 1.42], [0.15, 1.9], [0.22, 2.1], [0.5, 2.22], [0.54, 2.3], [0.001, 2.2]], low ? 14 : 22), STONE, mat4(0, 0, 0));
      for (k = 0; k < 12; k++) { a = k / 12 * TAU; metal.add(ball(0.09, 7, 5), GOLD, mat4(Math.sin(a) * 2.37, 0.36, Math.cos(a) * 2.37)); } metal.add(ball(0.17, 9, 7), GOLD, mat4(0, 2.42, 0));
      rugC2 = canvas(low ? 512 : 1024, low ? 512 : 1024, function (g) { mosaic(g, RUGS[1]); }); var mt = tex(rugC2, true), mg = new THREE.CircleGeometry(5.4, 48).rotateX(-Math.PI / 2).translate(0, 0.008, 0); mosaicT = mt; bake(mg);
      add(new THREE.Mesh(mg, baked(std({ map: mt, roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })))).receiveShadow = true;
      var wm = std({ color: 0x6fd0e6, roughness: 0.12, metalness: 0.1, transparent: true, opacity: 0.78 }), water = add(new THREE.Mesh(new THREE.CircleGeometry(2.2, 28).rotateX(-Math.PI / 2), wm)), water2 = add(new THREE.Mesh(new THREE.CircleGeometry(1.06, 18).rotateX(-Math.PI / 2).translate(0, 1.57, 0), wm)); water.position.y = 0.56;
      var ND = low ? 90 : 220, dp = new Float32Array(ND * 3), dg = new THREE.BufferGeometry(); dg.setAttribute('position', new THREE.BufferAttribute(dp, 3)); var drops = add(new THREE.Points(dg, new THREE.PointsMaterial({ size: 0.13, map: glowT, color: 0xe8fbff, transparent: true, opacity: 0.85, depthWrite: false }))); drops.frustumCulled = false;
      // ---- butterflies
      var NB = low ? 10 : 18, wing = new Batch('keep'), O = new THREE.Object3D(), W = new THREE.Object3D(), wc = CELL[5], wq = new THREE.BufferGeometry(), bd = new THREE.ConeGeometry(0.0085, 0.05, 4).rotateX(Math.PI / 2).translate(0, 0, 0.032), bt = new THREE.ConeGeometry(0.007, 0.075, 4).rotateX(-Math.PI / 2).translate(0, 0, -0.03);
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
    function mosaic(g, pal) { // rings of small tiles around a sun
      var W = g.canvas.width, c = W / 2, n = 0; g.fillStyle = '#e9dcc0'; g.fillRect(0, 0, W, W);
      for (var r = c - 6; r > c * 0.2; r -= W / 44) { var m = Math.floor(TAU * r / (W / 44)), ringI = Math.floor((c - r) / (W / 44)), band = ringI < 2 ? 3 : ringI < 3 ? 1 : ringI > 13 ? 3 : -1; for (var k = 0; k < m; k++) { var a = k / m * TAU, wave = Math.sin(a * 12) * 3 + 8; g.save(); g.translate(c, c); g.rotate(a); g.fillStyle = band >= 0 ? pal[band] : Math.abs(ringI - wave) < 1.6 ? pal[4] : ringI < wave ? pal[0] : (n++ % 5 ? '#efe6d0' : pal[2]); g.globalAlpha = 0.82 + 0.18 * ((k * 7 + ringI * 3) % 5) / 4; g.fillRect(r - W / 48, -W / 96, W / 52, W / 52); g.restore(); } }
    }

    /* ---- windows: one atlas (left = rose, right = lancet) */
    var winT = tex(canvas(768, 512, function (g) {
      function sky(x, y, w, h) { var a = g.createLinearGradient(0, y, 0, y + h); a.addColorStop(0, '#2f5fb0'); a.addColorStop(0.6, '#5b9ad8'); a.addColorStop(1, '#9fd4ee'); g.fillStyle = a; g.fillRect(x, y, w, h); }
      sky(0, 0, 768, 512); g.save(); g.translate(256, 256);
      var cols = ['#f0a63c', '#d8573a', '#3f9c98', '#4d79c8'];
      for (var k = 0; k < 12; k++) { g.save(); g.rotate(k * TAU / 12); g.fillStyle = cols[k % 4]; g.beginPath(); g.moveTo(0, -92); g.bezierCurveTo(74, -150, 48, -238, 0, -238); g.bezierCurveTo(-48, -238, -74, -150, 0, -92); g.fill(); g.lineWidth = 9; g.strokeStyle = '#101a24'; g.stroke(); g.restore(); }
      g.fillStyle = '#ffe3a0'; g.beginPath(); g.arc(0, 0, 86, 0, TAU); g.fill(); g.lineWidth = 12; g.strokeStyle = '#101a24'; g.stroke();
      g.fillStyle = '#e2703a'; g.beginPath(); g.moveTo(0, -62); g.bezierCurveTo(14, -26, 46, -14, 34, 26); g.bezierCurveTo(26, 56, -26, 56, -34, 26); g.bezierCurveTo(-40, 4, -20, 0, -18, -20); g.bezierCurveTo(-8, -14, 0, -30, 0, -62); g.fill();
      g.fillStyle = '#ffd050'; g.beginPath(); g.moveTo(2, -14); g.bezierCurveTo(12, 8, 22, 14, 14, 32); g.bezierCurveTo(8, 44, -12, 44, -16, 28); g.bezierCurveTo(-18, 12, 0, 8, 2, -14); g.fill();
      g.beginPath(); g.arc(0, 0, 246, 0, TAU); g.lineWidth = 18; g.stroke(); g.restore();
      g.save(); g.beginPath(); g.rect(512, 0, 256, 512); g.clip(); g.fillStyle = '#fdf3c8'; g.beginPath(); g.arc(668, 130, 34, 0, TAU); g.fill();
      for (k = 0; k < 26; k++) { g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(512 + rnd() * 256, rnd() * 330, 4, 4); }
      g.strokeStyle = '#101a24'; g.lineWidth = 7; for (k = -8; k < 14; k++) { g.beginPath(); g.moveTo(512 + k * 64, 0); g.lineTo(512 + k * 64 + 340, 512); g.moveTo(512 + k * 64, 0); g.lineTo(512 + k * 64 - 340, 512); g.stroke(); }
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
      [[-0.32, 1], [0, 1.25], [0.32, 1]].forEach(function (o) {
        var g = new THREE.BufferGeometry(), x = o[0] * w, hw = w * 0.42;
        g.setAttribute('position', new THREE.Float32BufferAttribute([x - hw, y + h / 2, 0.1, x + hw, y + h / 2, 0.1, x * 1.5 - hw * 1.5, y - drop, reach, x * 1.5 + hw * 1.5, y - drop, reach], 3));
        g.setAttribute('normal', new THREE.Float32BufferAttribute([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1], 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 1, 1, 1, 0, 0, 1, 0], 2)); g.setIndex([0, 2, 1, 1, 2, 3]); g.computeVertexNormals(); shaft.add(g, tint || 0x8fc0ff, F);
      });
      var a = new THREE.Vector3(0, y, 0.2).applyMatrix4(F), b = new THREE.Vector3(0, y - drop, reach).applyMatrix4(F); beamsL.push([a, b, w]);
      LB.push(tint ? [b.x, 0.9, b.z - 0.8, 1.5, 1.2, 0.8, 9] : [b.x, 0.9, b.z, 0.55, 1.15, 2.1, 9]); LB.push([a.x, a.y, a.z + (F.elements[10] > 0.5 ? 0.3 : 0), 0.6, 1.1, 1.9, 9]);
    }
    function windowAt(x, z, ry, y) {
      var F = mat4(x, y, z, 0, ry, 0, 1.3), F0 = mat4(x, 0, z, 0, ry, 0); y = 0; win.add(lg, 0xffffff, F.clone().multiply(mat4(0, y, 0.03)));
      [-1, 1].forEach(function (s) { for (var k = 0; k < 3; k++) stone.add(slab(0.24, 0.4, 0.26, 0.04), STONE, F.clone().multiply(mat4(s * 0.6, y + 0.18 + k * 0.41, 0.06)), 0.12); for (k = 0; k < 4; k++) { var a = 0.2 + k * 0.28; stone.add(slab(0.24, 0.36, 0.26, 0.04), k === 3 ? STONE_L : STONE, F.clone().multiply(mat4(s * (0.62 - k * k * 0.05 - 0.03 * k), y + 1.38 + k * 0.23, 0.06, 0, 0, s * a)), 0.12); } });
      stone.add(cbox(1.5, 0.16, 0.36, 0.04), STONE_L, F.clone().multiply(mat4(0, y - 0.08, 0.1))); return F0;
    }
    if (!P2) {
    SHELF_Z.forEach(function (z) { var W1 = windowAt(-HX, z, Math.PI / 2, 4.75); windowAt(HX, z, -Math.PI / 2, 4.75); shaftFrom(W1, 6.0, 1.3, 2.2, 7.2, 5.99); });
    var N = mat4(0, 0, -HZ), RY = 5.85;
    win.add(sg, 0xffffff, mat4(0, RY, -HZ + 0.04, 0, 0, 0, 1.12)); [-3.7, 3.7].forEach(function (x) { shaftFrom(windowAt(x, -HZ, 0, 4.65), 5.9, 1.3, 2.2, 6.4, 5.89); }); [-8.4, 8.4].forEach(function (x) { windowAt(x, -HZ, 0, 4.65); });
    for (i = 0; i < 22; i++) { var an = i / 22 * TAU; stone.add(slab(0.42, 0.3, 0.28, 0.04), i % 11 === 5 ? STONE_L : STONE, mat4(Math.cos(an) * 1.55, RY + Math.sin(an) * 1.55, -HZ + 0.07, 0, 0, an + Math.PI / 2), 0.12); }
    shaftFrom(N, RY, 2.4, 2.4, 7.5, RY - 0.01, 0xffe2b0);
    add(new THREE.Mesh(win.geo(), new THREE.MeshBasicMaterial({ map: winT, color: new THREE.Color(1.25, 1.3, 1.45), vertexColors: true, fog: false })));
    } else garden();
    // light shafts: soft-edged sheets that fade when seen edge-on, with slow dusty streaks
    var mShaft = new THREE.ShaderMaterial({
      uniforms: { t: { value: 0 }, power: { value: low ? 0.085 : 0.12 } }, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute vec3 color; varying vec2 u; varying vec3 c; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ u = uv; c = color; vec4 p = modelViewMatrix * vec4(position, 1.0); n = normalMatrix * normal; v = -p.xyz; w = position; gl_Position = projectionMatrix * p; }',
      fragmentShader: 'uniform float t; uniform float power; varying vec2 u; varying vec3 c; varying vec3 n; varying vec3 v; varying vec3 w; void main(){ float a = pow(sin(3.14159 * clamp(u.x, 0.0, 1.0)), 2.0) * smoothstep(0.0, 0.22, u.y) * mix(0.35, 1.0, u.y) * smoothstep(1.0, 0.93, u.y);' +
        ' float s = 0.72 + 0.2 * sin(u.x * 21.0 + w.z * 3.0 + t * 0.21) + 0.16 * sin(u.x * 47.0 - t * 0.33 + w.x) + 0.1 * sin(u.y * 9.0 + u.x * 13.0 - t * 0.5); a *= s * smoothstep(0.0, 0.35, abs(dot(normalize(n), normalize(v)))) * smoothstep(0.4, 2.5, length(v)); gl_FragColor = vec4(c * a * power, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}'
    });
    var shaftM = add(new THREE.Mesh(shaft.geo(), mShaft)); shaftM.renderOrder = 5; shaftM.userData.heavy = true;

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
    } else [-2.3, 2.3].forEach(function (x) { torch(x, 2.9, HZ - 0.02, Math.PI); });
    var fields = [new Batch('keep'), new Batch('keep')]; // recolourable banner cloth, two alternating colours
    function banner(x, z, ry, w, h, top, set, emblem) {
      var F = mat4(x, 0, z, 0, ry, 0);
      function strip(batch, col, x0, x1, nx, lift) {
        var g = new THREE.PlaneGeometry(1, h, nx, 10), p = g.attributes.position, c = [];
        for (var k = 0; k < p.count; k++) {
          var X = x0 + (p.getX(k) + 0.5) * (x1 - x0), v = 0.5 - p.getY(k) / h, u = X / w; p.setXYZ(k, X, p.getY(k) - (v > 0.95 ? (0.5 - Math.abs(u)) * 0.42 * w : 0), 0.24 + lift + 0.035 * Math.sin(u * 17) * (0.3 + v));
          var q = 0.86 + 0.14 * Math.sin(u * 17); c.push(q, q, q);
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
    var fieldMeshes = [], FLAGS = [[0x9c2a33, 0x1f6b70], [0x5c3688, 0x2c5c9c], [0xb06a18, 0x2f6b3a]], fieldM = fields.map(function (b, k) { var m = std({ vertexColors: true, color: FLAGS[0][k], roughness: 0.95, side: THREE.DoubleSide }); baked(m); fieldMeshes.push(add(b.mesh(m, false))); return m; });
    function setBanners(i) { var f = FLAGS[clamp(i | 0, 0, 2)]; fieldM[0].color.set(f[0]); fieldM[1].color.set(f[1]); }
    // plum velvet behind the dais, so that Morgó stands out from across the hall
    var curtains = [];
    if (!P2) {
    (function () {
      [-1, 1].forEach(function (half) {
      var g = new THREE.PlaneGeometry(4.2, 3.75, 28, 6).translate(half * 2.1, 0, 0), p = g.attributes.position, c = [];
      for (var k = 0; k < p.count; k++) { var x = p.getX(k), v = 0.5 - p.getY(k) / 3.75, f = Math.sin(x * 7.5); p.setZ(k, 0.05 * f * (0.5 + v)); if (v > 0.99) p.setY(k, p.getY(k) + 0.06 * Math.cos(x * 3.7)); var q = 0.72 + 0.28 * f, e = v > 0.93 ? 1 : 0; _col.set(e ? 0xd99a3a : 0x5b2a55).multiplyScalar(q); c.push(_col.r, _col.g, _col.b); }
      g.computeVertexNormals(); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); var b = new Batch('keep'); b.add(g, 0xffffff, mat4(0, 2.12, -HZ + 0.23)); curtains.push([b.mesh(mCloth, false), half]);
      });
      metal.add(cyl(0.05, 0.05, 8.8, 8), GOLD, mat4(0, 4.0, -HZ + 0.2, 0, 0, Math.PI / 2)); [-4.45, 4.45].forEach(function (x) { metal.add(ball(0.13, 10, 8), GOLD, mat4(x, 4.0, -HZ + 0.2)); });
    })();
    }
    /* ---- dais */
    solid(0, -HZ + 2, 8.1, 3.3); var daisCol = colliders[colliders.length - 1], dais = [[8, 3.2, 0.2, 0, STONE_D, 10], [7.5, 2.95, 0.2, 0.2, STONE, 9], [7.0, 2.75, 0.17, 0.4, STONE_L, 8]];
    function steps(zc, back) { dais.forEach(function (d) { for (var i = 0; i < d[5]; i++) stone.add(cbox(d[0] / d[5] - 0.015, d[2], d[1], 0.04), d[4], mat4(-d[0] / 2 + (i + 0.5) * d[0] / d[5], d[3] + d[2] / 2, zc + back * (3.2 - d[1]) / 2), 0.1); }); stone.add(cbox(3.2, DOOR.y, 0.6, 0.03), STONE_L, mat4(0, DOOR.y / 2, zc + back * 1.85), 0.1); }
    if (P2) {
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
    metal.add(new THREE.TorusGeometry(1.15, 0.05, 5, 28), IRON, mat4(0, CY, CZ, Math.PI / 2)); metal.add(new THREE.TorusGeometry(0.55, 0.035, 4, 20), GOLD, mat4(0, CY + 0.3, CZ, Math.PI / 2)); metal.add(ball(0.14, 10, 8), GOLD, mat4(0, CY - 0.05, CZ)); metal.add(cyl(0.025, 0.025, 2.4, 6), IRON, mat4(0, CY + 1.2, CZ));
    for (i = 0; i < 4; i++) { an = i * TAU / 4; metal.add(tube([[0, 5.6, 0], [0.5, 4.9, 0], [1.15, 4.55, 0]], 0.018, 8, 5), IRON, mat4(0, CY - 4.55, CZ, 0, an)); metal.add(tube([[0, 4.5, 0], [0.6, 4.42, 0], [1.15, 4.55, 0]], 0.022, 8, 5), IRON, mat4(0, CY - 4.55, CZ, 0, an)); }
    for (i = 0; i < 10; i++) { an = i * TAU / 10; var hx = Math.cos(an) * 1.15, hz = CZ + Math.sin(an) * 1.15; metal.add(cyl(0.09, 0.05, 0.05, 8), 0xd99a3f, mat4(hx, CY + 0.07, hz)); candle(hx, CY + 0.09, hz, 0.2, 0.045); if (i % 2 === 0) glows.push([hx, CY + 0.4, hz, 0.75]); }
    });
    }
    /* ---- small props in the corners: the tidying kit nobody has used for 300 years */
    function barrel(x, z, s) { wood.add(lathe([[0.001, 0], [0.27, 0], [0.34, 0.25], [0.36, 0.42], [0.34, 0.6], [0.27, 0.84], [0.24, 0.84], [0.24, 0.8], [0.001, 0.8]], 12), OAK, mat4(x, 0, z, 0, rnd(), 0, s), 0.1); [0.14, 0.7].forEach(function (y) { metal.add(new THREE.TorusGeometry(0.317 * s, 0.022, 5, 18), IRON, mat4(x, y * s, z, Math.PI / 2)); }); }
    function crate(x, y, z, s, ry) { wood.add(cbox(s * 0.94, s * 0.94, s * 0.94, 0.02), OAK_D, mat4(x, y + s / 2, z, 0, ry)); var F = mat4(x, y + s / 2, z, 0, ry); [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { wood.add(cbox(s * 0.14, s, s * 0.14, 0.02), OAK, F.clone().multiply(mat4(a * s * 0.44, 0, b * s * 0.44))); wood.add(cbox(s, s * 0.13, s * 0.13, 0.02), OAK, F.clone().multiply(mat4(0, a * s * 0.44, b * s * 0.445))); wood.add(cbox(s * 0.13, s * 0.13, s, 0.02), OAK, F.clone().multiply(mat4(b * s * 0.445, a * s * 0.44, 0))); }); }); }
    function sack(x, z, s) { cloth.add(lathe([[0.001, 0], [0.3, 0.02], [0.36, 0.18], [0.28, 0.42], [0.11, 0.55], [0.17, 0.66], [0.13, 0.67], [0.001, 0.6]], 10), 0xc9a26a, mat4(x, 0, z, 0, rnd() * 6, rr(-0.08, 0.08), s)); metal.add(new THREE.TorusGeometry(0.12 * s, 0.022, 5, 12), 0xa8683a, mat4(x, 0.55 * s, z, Math.PI / 2)); }
    if (!P2) {
    crate(-14.9, 0, 11.4, 0.85, 0.08); crate(-14.95, 0.85, 11.45, 0.55, 0.4); barrel(-13.95, 11.45, 1); solid(-14.4, 11.42, 1.9, 1.0);
    barrel(15.1, 11.4, 1.05); barrel(14.3, 11.5, 0.85); solid(14.75, 11.43, 1.65, 0.95);
    sack(15.0, -11.35, 1); sack(14.3, -11.5, 0.85); solid(14.7, -11.42, 1.5, 0.95);
    // bucket + broom + mop leaning on the wall
    wood.add(lathe([[0.001, 0.02], [0.19, 0], [0.25, 0.38], [0.22, 0.38], [0.18, 0.1], [0.001, 0.1]], 11), OAK, mat4(-14.95, 0, -11.35)); metal.add(new THREE.TorusGeometry(0.235, 0.016, 5, 16), IRON, mat4(-14.95, 0.28, -11.35, Math.PI / 2)); metal.add(new THREE.TorusGeometry(0.24, 0.012, 5, 14, Math.PI), IRON, mat4(-14.95, 0.36, -11.35, 0.5, 0.4));
    wood.add(cyl(0.025, 0.025, 1.7, 7), OAK, mat4(-14.17, 1.12, -11.72, -0.17)); cloth.add(cyl(0.07, 0.21, 0.42, 9), 0xe2b95c, mat4(-14.17, 0.22, -11.56, -0.17)); metal.add(cyl(0.085, 0.085, 0.07, 9), 0x9c2a33, mat4(-14.17, 0.44, -11.6, -0.17)); solid(-14.6, -11.5, 1.35, 0.9);

    /* ---- cobwebs */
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
    /* ================================================================ SHELVES */
    var sw = new Batch('grain'), sm = new Batch('grain'), slamp = new Batch('keep');
    if (P2) { var SW = {}; SW[OAK] = 0x7fb09a; SW[OAK_D] = 0x3f7466; SW[0xa8824d] = 0xf0e4c8; SW[0x745532] = 0x6a9d88; SW[0x54402c] = 0xb9cdb8; SW[0x75593b] = 0xe6ecd6; sw.add = function (geo, c, m, j) { return Batch.prototype.add.call(this, geo, SW[c] || c, m, j); }; }
    (function () {
      var D = 0.8;
      sw.add(cbox(3.4, 0.14, D, 0.03), OAK_D, mat4(0, 0.07, 0)); sw.add(cbox(3.24, 0.52, D - 0.1, 0.02), 0x745532, mat4(0, 0.38, -0.02));           // cupboard base
      sw.add(cbox(3.4, 0.09, D, 0.02), 0xa8824d, mat4(0, 0.705, 0)); sw.add(cbox(3.3, 0.09, D - 0.04, 0.02), 0xa8824d, mat4(0, 1.805, -0.01));          // boards: tops .75 / 1.85
      sw.add(cbox(3.24, 2.25, 0.06, 0.01), 0x54402c, mat4(0, 1.8, -0.36)); for (var k = 0; k < 8; k++) sw.add(slab(0.375, 2.1, 0.03, 0.012), 0x75593b, mat4(-1.36 + k * 0.39, 1.8, -0.325), 0.13);
      [-1, 1].forEach(function (s) {
        sw.add(cbox(0.1, 2.2, D - 0.08, 0.02), OAK, mat4(s * 1.64, 1.83, -0.03));
        sw.add(lathe([[0.075, 0], [0.085, 0.06], [0.05, 0.12], [0.065, 0.5], [0.045, 0.92], [0.085, 0.98], [0.085, 1.06], [0.045, 1.12], [0.065, 1.55], [0.05, 1.96], [0.085, 2.02], [0.075, 2.1]], 6), 0xa8824d, mat4(s * 1.6, 0.75, 0.32)); // turned columns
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
      sw.add(lathe([[0.17, 0], [0.16, 0.05], [0.07, 0.1], [0.001, 0.12]], 8), OAK, mat4(0, 3.42, 0.36)); sm.add(new THREE.OctahedronGeometry(0.1, 0), GOLD, mat4(0, 3.6, 0.36, 0, 0, 0, 0.8, 1.2, 0.8));
    })();
    (function () { var p = sw.p, c = sw.c; for (var k = 0; k < p.length; k += 3) { var z = p[k + 2], y = p[k + 1], a = y > 0.76 && y < 2.88 ? 0.68 + 0.32 * smooth(-0.4, 0.25, z) : 1; if (y > 0.76 && y < 2.88 && z < 0.2) { var b = y < 1.85 ? 1.81 - y : 2.86 - y; a *= 0.7 + 0.3 * smooth(0, 0.4, b); } a *= 0.75 + 0.25 * smooth(0, 0.3, y); c[k] *= a; c[k + 1] *= a; c[k + 2] *= a; } })(); // shade inside the compartments
    var swG = sw.geo(), smG = sm.geo(), slG = slamp.geo(), shelves = [], sst = [], signG = new THREE.PlaneGeometry(2.96, 0.52), haloG = new THREE.PlaneGeometry(6.4, 6.2);
    CATS.forEach(function (name, i) {
      var g = new THREE.Group(), west = i < NS, z = SHELF_Z[i % NS]; g.name = 'shelf' + i; g.position.set((west ? -1 : 1) * (HX - 0.45), 0, z); g.rotation.y = west ? Math.PI / 2 : -Math.PI / 2; room.add(g); shelves.push(g); solid(g.position.x, z, 0.92, 3.5);
      var mw = mWood.clone(); mw.emissive.set(0xff8026); mw.emissiveIntensity = 0; var a = new THREE.Mesh(swG, mw), b = new THREE.Mesh(smG, mMetal); a.castShadow = b.castShadow = a.receiveShadow = true;
      var st = tex(signCanvas(1024, 180, P2 ? '#17453d' : '#2a1a14', '#d99a3f', '#ffe2a0', P2 ? '#17453d' : '#2a1a14', function (c, x, y, s) { icon(c, P2 ? i + 20 : i, x, y, s, '#ffc557', P2 ? '#17453d' : '#2a1a14'); }, name));
      var ms = std({ map: st, roughness: 0.8, emissiveMap: st, emissive: 0xffffff, emissiveIntensity: 0.5 }), sign = new THREE.Mesh(signG, ms); sign.position.set(0, 3.13, 0.456);
      var ml = new THREE.MeshBasicMaterial({ color: 0x7a4a24 }), lamp = new THREE.Mesh(slG, ml), mh = new THREE.MeshBasicMaterial({ map: glowT, color: 0xffa640, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }), halo = new THREE.Mesh(haloG, mh);
      halo.position.set(0, 2.5, -0.2); halo.visible = false; halo.renderOrder = 6; g.add(a, b, sign, lamp, halo); sst.push({ wood: mw, sign: ms, lamp: ml, haloM: mh, halo: halo, on: false, v: 0 });
    });
    var lampOff = new THREE.Color(0x5a3a20), lampOn = new THREE.Color(2.6, 1.9, 0.95);

    /* ================================================================= CHESTS */
    var CX = P2 ? [8, 12.5, 17] : [-4.5, 0, 4.5], CHZ = HZ - 0.9, CH = [{ x: CX[0], n: 'ARANY', trim: 0xffbe2e, coin: 0xffc933, fg: '#ffd95e', bg: '#4a2a10', cloth: 0xb8791c }, { x: CX[1], n: 'EZÜST', trim: 0xdfe9f2, coin: 0xe6eef5, fg: '#f4f9ff', bg: '#27323f', cloth: 0x6f8ba3 }, { x: CX[2], n: 'RÉZ', trim: 0xe3713a, coin: 0xe8794a, fg: '#ff9d6b', bg: '#40190f', cloth: 0x9c4326 }];
    var chests = CH.map(function (c, ci) {
      var g = new THREE.Group(); g.position.set(c.x, 0, CHZ); g.rotation.y = Math.PI; g.name = 'chest' + ci; room.add(g); solid(c.x, CHZ, 1.95, 1.2);
      var box = new THREE.Group(); g.add(box);
      var w = new Batch('grain'), m = new Batch('grain'), lw = new Batch('grain'), lm = new Batch('grain'), k, W2 = 1.8, D2 = 1.1, H2 = 0.78, T = 0.09;
      [0, 1, 2].forEach(function (r) { var y = 0.13 + r * 0.235; [-1, 1].forEach(function (s) { w.add(cbox(W2 - 0.06, 0.225, T, 0.025), OAK, mat4(0, y + 0.03, s * (D2 / 2 - T / 2)), 0.12); w.add(cbox(T, 0.225, D2 - 0.06, 0.025), OAK, mat4(s * (W2 / 2 - T / 2), y + 0.03, 0), 0.12); }); });
      w.add(cbox(W2 - 0.1, 0.08, D2 - 0.1, 0.02), OAK_D, mat4(0, 0.07, 0));
      [-1, 1].forEach(function (s) { [-1, 1].forEach(function (q) { m.add(cbox(0.17, H2 + 0.04, 0.17, 0.035), c.trim, mat4(s * (W2 / 2 - 0.05), H2 / 2, q * (D2 / 2 - 0.05))); m.add(ball(0.095, 8, 6), c.trim, mat4(s * (W2 / 2 - 0.08), 0.05, q * (D2 / 2 - 0.06))); }); m.add(cbox(W2, 0.075, 0.13, 0.02), c.trim, mat4(0, H2 - 0.01, s * (D2 / 2 - 0.05))); m.add(cbox(W2, 0.075, 0.13, 0.02), c.trim, mat4(0, 0.09, s * (D2 / 2 - 0.05))); m.add(cbox(0.13, 0.075, D2, 0.02), c.trim, mat4(s * (W2 / 2 - 0.05), H2 - 0.01, 0)); m.add(new THREE.TorusGeometry(0.11, 0.022, 6, 14), c.trim, mat4(s * (W2 / 2 + 0.03), 0.42, 0, 0, Math.PI / 2)); m.add(cbox(0.13, H2, 0.05, 0.02), c.trim, mat4(s * 0.45, H2 / 2, D2 / 2 + 0.005)); });
      m.add(cbox(0.36, 0.34, 0.07, 0.05), c.trim, mat4(0, 0.6, D2 / 2 + 0.03)); m.add(cyl(0.035, 0.035, 0.03, 10), 0x241510, mat4(0, 0.63, D2 / 2 + 0.065, Math.PI / 2)); m.add(cbox(0.03, 0.09, 0.03, 0.005), 0x241510, mat4(0, 0.57, D2 / 2 + 0.06));
      // lid: hinge on the back edge; local shape closed over the box, then thrown open
      var R = D2 / 2, n = 7;
      for (k = 0; k < n; k++) { var a = Math.PI * (k + 0.5) / n; lw.add(cbox(W2 - 0.1, 0.06, Math.PI * R / n * 0.98, 0.015), k % 2 ? OAK : 0xb87442, mat4(0, Math.sin(a) * R * 0.45, R + Math.cos(a) * (R - 0.03), Math.atan2(Math.cos(a) * 1, Math.sin(a) * 1) * 0.8), 0.08); }
      [-1, 1].forEach(function (s) { var sh = new THREE.Shape(); sh.absellipse(0, 0, R - 0.03, R * 0.45, 0, Math.PI); lw.add(new THREE.ExtrudeGeometry(sh, { depth: 0.07, bevelEnabled: false, curveSegments: 8 }), OAK_D, mat4(s * (W2 / 2 - 0.09) - 0.035, 0, R, 0, Math.PI / 2)); });
      [-0.835, -0.45, 0.45, 0.835].forEach(function (x) { var p = []; for (k = 0; k <= 8; k++) { a = Math.PI * k / 8; p.push([x, Math.sin(a) * R * 0.5 + 0.01, R + Math.cos(a) * R * 1.0]); } lm.add(tube(p, Math.abs(x) > 0.8 ? 0.075 : 0.05, 12, 6), c.trim); });
      lm.add(cbox(W2, 0.07, 0.09, 0.02), c.trim, mat4(0, 0.01, D2 - 0.03)); lm.add(cbox(W2, 0.07, 0.09, 0.02), c.trim, mat4(0, 0.01, 0.03));
      box.add(w.mesh(mWood, true), m.mesh(mMetal, true)); var lid = new THREE.Group(); lid.position.set(0, H2 + 0.03, -D2 / 2 + 0.02); lid.add(lw.mesh(mWood, true), lm.mesh(mMetal, true)); box.add(lid);
      // coin contents: a mound studded with coins, unit height, lifted by fill
      var cb = new Batch('grain'), hx = W2 / 2 - 0.1, hz = D2 / 2 - 0.1, mg = new THREE.PlaneGeometry(hx * 2, hz * 2, 12, 8), mp = mg.attributes.position; mg.rotateX(-Math.PI / 2);
      function top(x, z) { return 0.26 * Math.cos(x / hx * 1.45) * Math.cos(z / hz * 1.4); }
      for (k = 0; k < mp.count; k++) mp.setY(k, top(mp.getX(k), mp.getZ(k)) - 0.01); mg.computeVertexNormals(); cb.add(mg, new THREE.Color(c.coin).multiplyScalar(0.55).getHex());
      var coin = cyl(0.085, 0.085, 0.024, low ? 7 : 8); for (k = 0; k < (low ? 36 : 54); k++) { var x = rr(-hx + 0.09, hx - 0.09), z = rr(-hz + 0.09, hz - 0.09); cb.add(coin, c.coin, mat4(x, top(x, z) + 0.008, z, rr(-0.5, 0.5), rnd() * 6, rr(-0.45, 0.45)), 0.14); }
      var heap = cb.mesh(mMetal, false); box.add(heap);
      // sign on two posts behind the chest
      var sp = new Batch('grain'), sy = 2.62; [-1, 1].forEach(function (s) { sp.add(cbox(0.11, 2.95, 0.09, 0.02), OAK_D, mat4(s * 0.98, 1.47, -0.78)); }); sp.add(cbox(2.14, 0.76, 0.08, 0.04), OAK_D, mat4(0, sy, -0.72)); g.add(sp.mesh(mWood, true));
      var fr = new Batch('grain'); [-1, 1].forEach(function (s) { fr.add(cbox(2.16, 0.07, 0.1, 0.02), c.trim, mat4(0, sy + s * 0.37, -0.69)); fr.add(cbox(0.07, 0.8, 0.1, 0.02), c.trim, mat4(s * 1.06, sy, -0.69)); fr.add(ball(0.08, 9, 7), c.trim, mat4(s * 0.98, 3.0, -0.78)); }); g.add(fr.mesh(mMetal, false));
      var t = tex(signCanvas(768, 256, c.bg, c.fg, c.fg, c.bg, function (q, x, y, s) { q.fillStyle = c.fg; q.beginPath(); q.arc(x + s / 2, y + s / 2, s / 2, 0, TAU); q.fill(); q.strokeStyle = c.bg; q.lineWidth = s * 0.05; q.beginPath(); q.arc(x + s / 2, y + s / 2, s * 0.39, 0, TAU); q.stroke(); q.fillStyle = c.bg; q.beginPath(); var X = x + s / 2, Y = y + s / 2; q.moveTo(X, Y - s * 0.27); q.bezierCurveTo(X + s * 0.05, Y - s * 0.08, X + s * 0.25, Y, X + s * 0.17, Y + s * 0.14); q.bezierCurveTo(X + s * 0.1, Y + s * 0.3, X - s * 0.1, Y + s * 0.3, X - s * 0.17, Y + s * 0.14); q.bezierCurveTo(X - s * 0.2, Y, X - s * 0.02, Y - s * 0.02, X, Y - s * 0.27); q.fill(); }, c.n));
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.06, 0.687), std({ map: t, roughness: 0.75, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.55 })); sign.position.set(0, sy, -0.672); g.add(sign);
      // coloured drape in a wall niche
      var F = mat4(c.x, 0, HZ - 0.06, 0, Math.PI, 0); // the garden wall is only 4.2 high: there the arch is lower and flatter, so that it ends below the moulding
      var AY = P2 ? 2.6 : 3, AQ = P2 ? 0.8 : 1, A0 = P2 ? 0.37 : 0.42, AN = P2 ? 5 : 6, AH = (AY - A0) / AN; voussoirs(F, 0, AY, 1.42, 13, 0.3, 0.26, STONE, AQ); [-1, 1].forEach(function (s) { for (k = 0; k < AN; k++) stone.add(slab(0.3, AH - 0.012, 0.26, 0.04), STONE, F.clone().multiply(mat4(s * 1.42, A0 + (k + 0.5) * AH, 0)), 0.12); });
      cloth.add(new THREE.CircleGeometry(1.3, 24, 0, Math.PI), c.cloth, F.clone().multiply(mat4(0, AY, -0.035, 0, 0, 0, 1, AQ, 1))); cloth.add(new THREE.PlaneGeometry(2.6, AY), c.cloth, F.clone().multiply(mat4(0, AY / 2, -0.035)));
      var s = { fill: 0, shown: -1, b: 1, box: box, lid: lid, heap: heap };
      return { group: g, setFill: function (f) { s.fill = clamp(+f || 0, 0, 1); }, bounce: function () { s.b = 0; }, _s: s };
    });

    /* ================================================================= DRAGON */
    var dragon = buildDragon(low); dragon.group.position.set(0, 1.14, -HZ + 1.97); dragon.group.scale.setScalar(1.25); room.add(dragon.group);

    /* ================================================== STALL, BOGYÓ, TUDÁSFA */
    var softM = std({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide });
    function buildStall() {
      var g = new THREE.Group(); g.name = 'merchant'; var SX = P2 ? -11 : 10.2, SZ = HZ - 1.1; g.position.set(SX, 0, SZ); g.rotation.y = Math.PI; room.add(g); solid(SX, SZ, 4.2, 1.75); // local +z = towards the hall
      var w = new Batch('grain'), c = new Batch('keep'), m = new Batch('grain'), k, a, X;
      /* counter */
      w.add(cbox(4.0, 0.1, 0.72, 0.03), 0xa8824d, mat4(0, 0.95, 0.42)); w.add(cbox(3.7, 0.12, 0.56, 0.02), OAK_D, mat4(0, 0.06, 0.42));
      for (k = 0; k < 9; k++) w.add(cbox(0.4, 0.8, 0.07, 0.02), k % 2 ? OAK : 0x9c7446, mat4(-1.64 + k * 0.41, 0.5, 0.66), 0.08);
      for (k = 0; k < 3; k++) { X = -1.23 + k * 1.23; w.add(cbox(0.9, 0.5, 0.05, 0.03), 0x5b2f63, mat4(X, 0.52, 0.7)); m.add(new THREE.TorusGeometry(0.13, 0.022, 4, 16), GOLD, mat4(X, 0.52, 0.735)); m.add(ball(0.055, 8, 6), 0xd94f6a, mat4(X, 0.52, 0.735)); }
      [-1, 1].forEach(function (s) { w.add(cbox(0.07, 0.8, 0.6, 0.02), OAK, mat4(s * 1.87, 0.5, 0.4)); [[0.68, 3.1], [-0.68, 3.5]].forEach(function (q) { w.add(cbox(0.13, q[1], 0.13, 0.03), OAK, mat4(s * 1.92, q[1] / 2, q[0])); }); });
      w.add(cyl(0.055, 0.055, 3.9, 8), 0xa8824d, mat4(0, 2.96, 0.05, 0, 0, Math.PI / 2)); [-1, 1].forEach(function (s) { w.add(cbox(0.1, 0.1, 1.45, 0.02), OAK, mat4(s * 1.92, 2.96, 0)); });
      /* striped awning with a scalloped edge */
      for (k = 0; k < 12; k++) {
        X = -2.07 + (k + 0.5) * 4.14 / 12; var col = k % 2 ? 0xf3e4c4 : 0x7a4596, W = 4.14 / 12;
        var ag = new THREE.PlaneGeometry(W, 1.74, 1, 5), ap = ag.attributes.position; for (a = 0; a < ap.count; a++) { var v = 0.5 - ap.getY(a) / 1.74; ap.setXYZ(a, ap.getX(a), 3.58 - v * 0.48 - 0.12 * Math.sin(v * Math.PI), -0.78 + v * 1.7); } ag.computeVertexNormals();
        c.add(ag, col, mat4(X, 0, 0)); c.add(new THREE.CircleGeometry(W / 2, 8, Math.PI, Math.PI), col, mat4(X, 3.0, 0.925)); c.add(new THREE.PlaneGeometry(W, 0.1), col, mat4(X, 3.05, 0.925));
      }
      /* back drape */
      var dg = new THREE.PlaneGeometry(3.75, 3.2, 30, 1), dp = dg.attributes.position, dc = []; for (k = 0; k < dp.count; k++) { var f = Math.sin(dp.getX(k) * 9); dp.setZ(k, 0.05 * f); _col.set(0x3d6f98).multiplyScalar(0.72 + 0.2 * f); dc.push(_col.r, _col.g, _col.b); } dg.computeVertexNormals(); dg.setAttribute('color', new THREE.Float32BufferAttribute(dc, 3)); c.add(dg, 0xffffff, mat4(0, 1.75, -0.7));
      /* wares: carpets, a basket of berries, scales weighing dragon scales, a party hat, a bell */
      [0x9c2a33, 0x1f7a80, 0x6a3f9c, 0xd09a30].forEach(function (q, k) { var F = mat4(1.32 + (k % 2) * 0.3, 1.1 + (k > 1 ? 0.19 : 0), 0.4 + (k > 1 ? 0.03 : 0), Math.PI / 2, 0, 0); c.add(cyl(0.115, 0.115, 0.56, 12), q, F); c.add(new THREE.TorusGeometry(0.075, 0.014, 4, 14), 0xf6e2b8, F.clone().multiply(mat4(0, 0.282, 0, Math.PI / 2))); c.add(new THREE.TorusGeometry(0.03, 0.012, 4, 10), 0xf6e2b8, F.clone().multiply(mat4(0, 0.282, 0, Math.PI / 2))); m.add(new THREE.TorusGeometry(0.117, 0.012, 4, 14), GOLD, F.clone().multiply(mat4(0, 0.12, 0, Math.PI / 2))); });
      w.add(lathe([[0.001, 0.02], [0.17, 0], [0.25, 0.2], [0.27, 0.21], [0.24, 0.14], [0.001, 0.14]], 12), 0xb08850, mat4(-1.55, 1.0, 0.42)); w.add(tube([[-0.24, 0.2, 0], [-0.17, 0.42, 0], [0, 0.5, 0], [0.17, 0.42, 0], [0.24, 0.2, 0]], 0.016, 12, 5), 0xb08850, mat4(-1.55, 1.0, 0.42));
      for (k = 0; k < 16; k++) { a = k * 2.4; var R = 0.055 * Math.sqrt(k); c.add(ball(0.058, 7, 5), [0xc22f4d, 0x7a2f7a, 0xe0556a][k % 3], mat4(-1.55 + Math.cos(a) * R, 1.21 + 0.07 * (1 - R / 0.23), 0.42 + Math.sin(a) * R)); }
      m.add(lathe([[0.13, 0], [0.12, 0.03], [0.03, 0.05], [0.02, 0.45], [0.035, 0.48], [0.001, 0.52]], 10), GOLD, mat4(-0.86, 1.0, 0.45)); m.add(cbox(0.56, 0.025, 0.03, 0.005), GOLD, mat4(-0.86, 1.44, 0.45, 0, 0, 0.1));
      [-1, 1].forEach(function (s) { var x = -0.86 + s * 0.27, y = 1.44 + s * 0.027; m.add(lathe([[0.001, 0], [0.08, 0.012], [0.125, 0.045], [0.118, 0.045], [0.001, 0.02]], 12), GOLD, mat4(x, y - 0.29, 0.45)); [0, 2.1, 4.2].forEach(function (q) { m.add(tube([[0, 0, 0], [Math.cos(q) * 0.06, -0.13, Math.sin(q) * 0.06], [Math.cos(q) * 0.118, -0.25, Math.sin(q) * 0.118]], 0.004, 2, 3), GOLD, mat4(x, y, 0.45)); }); });
      for (k = 0; k < 7; k++) m.add(new THREE.CylinderGeometry(0.045, 0.045, 0.012, 6), k % 2 ? 0x37c0b0 : 0x5b8fe0, mat4(-1.13 + 0.05 * Math.cos(k * 2.4), 1.16 + 0.012 * k, 0.45 + 0.045 * Math.sin(k * 2.4), 0.2 * Math.sin(k), 0, 0.2)); // pikkely
      m.add(ball(0.05, 8, 6), 0x9a9aa8, mat4(-0.59, 1.235, 0.45));
      m.add(lathe([[0.001, 0.115], [0.04, 0.11], [0.065, 0.05], [0.085, 0.02], [0.085, 0]], 12), GOLD, mat4(0.62, 1.0, 0.56)); m.add(ball(0.016, 6, 5), GOLD, mat4(0.62, 1.125, 0.56));
      w.add(cyl(0.02, 0.09, 0.2, 8), OAK_D, mat4(0.98, 1.1, 0.42)); for (k = 0; k < 5; k++) c.add(cyl(0.022 + 0.022 * (4 - k), 0.022 + 0.022 * (5 - k), 0.07, 12, true), [0xf0486a, 0xffd447, 0x35b6b0][k % 3], mat4(0.98, 1.24 + k * 0.07, 0.42)); c.add(ball(0.035, 7, 5), 0xfff4dc, mat4(0.98, 1.59, 0.42));
      /* two paper-warm lanterns under the awning */
      [-1, 1].forEach(function (s) { X = s * 1.5; m.add(cyl(0.006, 0.006, 0.42, 4), IRON, mat4(X, 2.76, 0.5)); m.add(cyl(0.03, 0.08, 0.05, 8), GOLD, mat4(X, 2.56, 0.5)); m.add(cyl(0.08, 0.05, 0.04, 8), GOLD, mat4(X, 2.27, 0.5)); lampB.add(lathe([[0.06, 0], [0.12, 0.07], [0.13, 0.13], [0.12, 0.19], [0.06, 0.26]], 10), 0xffc873, mat4(SX - X, 2.28, SZ - 0.5)); glows.push([SX - X, 2.42, SZ - 0.55, 1]); });
      w.add(cbox(2.7, 0.62, 0.09, 0.05), OAK_D, mat4(0, 3.55, 0.86)); w.add(cbox(0.08, 0.5, 0.08, 0.01), OAK, mat4(-1, 3.3, 0.78)); w.add(cbox(0.08, 0.5, 0.08, 0.01), OAK, mat4(1, 3.3, 0.78));
      g.add(w.mesh(mWood, true), m.mesh(mMetal, true), c.mesh(mCloth, true));
      var t = tex(signCanvas(1024, 210, '#3a1f42', '#e0a83f', '#ffe9b8', '#3a1f42', function (q, x, y, s) { // a berry sprig
        q.save(); q.translate(x, y); q.scale(s / 100, s / 100); q.strokeStyle = '#8fc46a'; q.lineWidth = 6; q.beginPath(); q.moveTo(28, 52); q.quadraticCurveTo(34, 16, 62, 6); q.quadraticCurveTo(70, 26, 72, 48); q.stroke(); q.fillStyle = '#8fc46a'; q.beginPath(); q.ellipse(84, 14, 20, 9, 0.3, 0, TAU); q.fill();
        [[28, 68], [74, 64]].forEach(function (b) { q.fillStyle = '#e8506e'; q.beginPath(); q.arc(b[0], b[1], 23, 0, TAU); q.fill(); q.fillStyle = '#ffd0d8'; q.beginPath(); q.arc(b[0] - 8, b[1] - 8, 6, 0, TAU); q.fill(); }); q.restore();
      }, 'Bogyó boltja'));
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.533), std({ map: t, roughness: 0.8, emissiveMap: t, emissive: 0xffffff, emissiveIntensity: 0.6 })); sign.position.set(0, 3.55, 0.912); g.add(sign);
      return g;
    }

    /* Bogyó, a plump fruit bat. Modelled standing up, then hung from the beam by the feet. */
    function buildBat(stall) {
      var FUR = new THREE.Color(0x8a4a26), DARK = new THREE.Color(0x4a2618), GOLDEN = new THREE.Color(0xf09a35), PALE = new THREE.Color(0xf8d6a0), VEST = new THREE.Color(0x2c8a63), SKIN = 0x5a3040, PINK = new THREE.Color(0xe88a80);
      var hang = new THREE.Group(); hang.position.set(0, 2.96, 0.05); stall.add(hang);
      function mesh(b, mat, parent) { var o = new THREE.Mesh(b.geo ? b.geo() : b, mat); o.castShadow = o.receiveShadow = true; parent.add(o); return o; }
      /* body in a waistcoat */
      var belly = new THREE.Group(); belly.position.y = 0.55; hang.add(belly);
      var bs = sdfOf([prim(0, 0, 0, 0.355, 0.37, 0.315, 0.1), prim(0, 0.27, -0.01, 0.275, 0.2, 0.235, 0.12), prim(-0.13, -0.32, 0.03, 0.12, 0.13, 0.12, 0.08), prim(0.13, -0.32, 0.03, 0.12, 0.13, 0.12, 0.08)]);
      function open(y) { return clamp(0.05 + (y + 0.06) * 0.42, 0.0, 0.2); } // half-width of the V neck
      var bg = clay(bs, function (x, y, z, nx, ny, nz, c) {
        if (y > 0.24 + 0.02 * Math.sin(Math.atan2(x, z) * 9)) c.copy(GOLDEN).lerp(PALE, 0.35 * smooth(0.1, 0.3, z)); // the ruff
        else if (y < -0.23) c.copy(FUR).lerp(DARK, smooth(-0.25, -0.4, y) * 0.5);
        else c.copy(VEST);
      }, [-0.48, -0.55, -0.42], [0.48, 0.56, 0.42], low ? 0.055 : 0.045);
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
      }, [-0.42, -0.34, -0.38], [0.42, 0.4, 0.54], low ? 0.046 : 0.038);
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
      var gb = new Batch('keep'); [-1, 1].forEach(function (s) { gb.add(new THREE.TorusGeometry(0.128, 0.0125, 6, 26), 0xffc83c, mat4(s * 0.148, 0.062, 0.325, 0, s * 0.2, 0)); gb.add(tube([[s * 0.272, 0.075, 0.3], [s * 0.325, 0.085, 0.16], [s * 0.33, 0.1, -0.02]], 0.009, 8, 4), 0xffc83c); }); gb.add(tube([[-0.024, 0.075, 0.345], [0, 0.098, 0.355], [0.024, 0.075, 0.345]], 0.011, 6, 5), 0xffc83c); mesh(gb, mMetal, head);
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
      var g = new THREE.Group(); g.name = 'tree'; var TX = P2 ? -18.5 : -10.2, TZ = HZ - 1.2; g.position.set(TX, 0, TZ); g.rotation.y = Math.PI; room.add(g); solid(TX, TZ, 1.75, 1.75);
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
      var pm = std({ color: 0x1c6a5c, emissive: 0x0f6a58, emissiveIntensity: 0.25, roughness: 0.9, flatShading: true }), pads = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), pm, PADS.length); pads.castShadow = true;
      var NL = low ? 260 : 520, NB = low ? 30 : 54, lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.4, 0.55, 0.12, 0, 1.25, 0, -0.4, 0.55, 0.12], 3)); lg.setIndex([0, 1, 2, 0, 2, 3]); lg.computeVertexNormals();
      var lm = std({ color: 0xffffff, emissive: 0x18b48c, emissiveIntensity: 0.3, roughness: 0.6, side: THREE.DoubleSide }), leaves = new THREE.InstancedMesh(lg, lm, NL);
      var bs = new THREE.Shape(); for (k = 0; k <= 20; k++) { a = k / 20 * TAU; var R = 0.45 + 0.55 * Math.abs(Math.sin(a * 2.5)); k ? bs.lineTo(Math.sin(a) * R, Math.cos(a) * R) : bs.moveTo(0, R); }
      var fb = new Batch('keep'); fb.add(new THREE.ShapeGeometry(bs), 0xffffff); fb.add(new THREE.CircleGeometry(0.28, 6), 0xffc040, mat4(0, 0, 0.06)); var blooms = new THREE.InstancedMesh(fb.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), NB);
      var N = NL + NB, pos = new Float32Array(N * 3), quat = new Float32Array(N * 4), size = new Float32Array(N), Q = new THREE.Quaternion(), Q2 = new THREE.Quaternion(), n = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), ZZ = new THREE.Vector3(0, 0, 1), cA = new THREE.Color(0x1f9f78), cB = new THREE.Color(0x9fd848), cC = new THREE.Color(0x0f6a68);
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
      var halo = new THREE.Mesh(new THREE.PlaneGeometry(6, 5.4), new THREE.MeshBasicMaterial({ map: glowT, color: 0x3fe0b4, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); halo.position.set(0, 1.9, -0.85); halo.renderOrder = 6; g.add(halo); var fl = []; for (k = 0; k < 26; k++) fl.push(rr(-1.2, 1.2), rr(0.9, 2.8), rr(-0.5, 1)); var fly = pts(fl, 0.13, 0xfff0a0);
      var pt = tex(signCanvas(512, 120, '#2a1a14', '#d99a3f', '#ffe9b0', '#2a1a14', function (c, x, y, s) { c.save(); c.translate(x + s / 2, y + s / 2); c.strokeStyle = '#d99a3f'; c.lineWidth = s * 0.1; c.beginPath(); c.moveTo(0, s * 0.48); c.lineTo(0, 0); c.stroke(); c.fillStyle = '#5fd8b0'; [[0, -0.22], [-0.25, 0.02], [0.25, 0.02]].forEach(function (q) { c.beginPath(); c.arc(q[0] * s, q[1] * s, s * 0.23, 0, TAU); c.fill(); }); c.restore(); }, 'Tudásfa'));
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
    var mWoodPlain = std({ color: OAK_D, roughness: 0.75, flatShading: true }), lampB = new Batch('keep');
    var merchant = buildBat(buildStall()), tree = buildTree();
    

    /* ---- lanterns on chains in the side aisles */
    [-3, 3].forEach(function (z) { warm(0, 6.35, z, 9, 7); warm(0, 5.2, z, 5, 6.5); });
    (P2 ? [-14.05, 14.05] : [-12.2, 12.2]).forEach(function (x) { (P2 ? [-11.92, -3.98, 3.98, 11.92] : [-9, -3, 3, 9]).forEach(function (z) { // in the garden: where a rib crosses a bar
      var y = 4.75, k, HT = P2 ? 9.3 : HY - 0.5; if (low) metal.add(cyl(0.012, 0.012, HT - y, 4), IRON, mat4(x, (HT + y) / 2, z));
      else for (k = 0; k < (P2 ? 22 : 13); k++) metal.add(new THREE.TorusGeometry(0.08, 0.016, 3, 6), IRON, mat4(x, y + 0.08 + k * 0.205, z, 0, k % 2 ? Math.PI / 2 : 0, 0, 0.75, 1.45, 0.75));
      metal.add(new THREE.ConeGeometry(0.25, 0.2, 6), 0xb9802f, mat4(x, y - 0.06, z)); metal.add(cyl(0.2, 0.15, 0.07, 6), 0xb9802f, mat4(x, y - 0.56, z)); metal.add(ball(0.045, 6, 4), GOLD, mat4(x, y - 0.62, z)); lampB.add(cyl(0.15, 0.125, 0.36, 6), 0xffb45a, mat4(x, y - 0.35, z));
      if (!low) for (k = 0; k < 6; k++) { var a = (k + 0.5) / 6 * TAU; metal.add(cbox(0.022, 0.4, 0.022, 0.004), IRON, mat4(x + Math.sin(a) * 0.165, y - 0.35, z + Math.cos(a) * 0.165)); }
      glows.push([x, y - 0.35, z, 1]); warm(x, y - 0.4, z, 8, 7);
    }); });
    (P2 ? [[-12.5, 2.42, 14.35], [-9.5, 2.42, 14.35]] : [[8.7, 2.42, 10.35], [11.7, 2.42, 10.35]]).forEach(function (q) { warm(q[0], q[1], q[2], 4, 4); }); LB.push(P2 ? [-18.5, 1.9, 14.2, 0.7, 3, 2.2, 14] : [-10.2, 1.9, 10.2, 0.7, 3, 2.2, 14]);

    /* ---- ivy: vines in the wood batch, leaves as one instanced mesh */
    (function () {
      var L = [], C = [], k;
      function vine(pts, nrm, dens, spread) {
        var cv = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), len = cv.getLength(), n = Math.round(len * dens * (low ? 0.3 : 1)), q = new THREE.Vector3();
        wood.add(new THREE.TubeGeometry(cv, Math.max(4, Math.round(len * (low ? 1.2 : 2.5))), 0.018, low ? 3 : 4), 0x4a3a20);
        for (var k = 0; k < n; k++) { var u = (k + rnd()) / n; cv.getPointAt(u, q); var nn = typeof nrm === 'function' ? nrm(q) : nrm, sx = nn[2], sz = -nn[0], o = rr(-spread, spread) * (1 - 0.6 * u), s = rr(0.1, 0.2) * (1.1 - 0.45 * u); L.push(mat4(q.x + sx * o + nn[0] * rr(0.02, 0.1), q.y + rr(-spread, spread) * 0.7, q.z + sz * o + nn[2] * rr(0.02, 0.1), rr(-0.75, 0.1), Math.atan2(nn[0], nn[2]) + rr(-0.6, 0.6), Math.PI + rr(-0.8, 0.8), s)); C.push(rnd()); }
      }
      if (!P2) [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c, i) { // the four corners, climbing both walls
        var X = c[0] * (HX - 0.05), Z = c[1] * (HZ - 0.05), h = [6.4, 4.8, 5.6, 7][i];
        vine([[X, 0.3, Z - c[1] * 0.7], [X, h * 0.4, Z - c[1] * 0.45], [X, h * 0.7, Z - c[1] * 0.95], [X, h, Z - c[1] * 0.6]], [-c[0], 0, 0], 20, 0.3);
        vine([[X - c[0] * 0.5, 0.3, Z], [X - c[0] * 0.75, h * 0.35, Z], [X - c[0] * 0.4, h * 0.6, Z], [X - c[0] * 1.0, h * 0.85, Z]], [0, 0, -c[1]], 18, 0.26);
      });
      if (!P2) [[-1, -9, 0.6], [-1, 4.5, -0.6], [-1, 0, 0.55], [1, -4.5, 0.6], [1, 9, -0.55], [1, 0, -0.6]].forEach(function (w) { var X = w[0] * (HX - 0.32), s = w[2] > 0 ? 1 : -1, z = w[1]; vine([[X, 4.72, z - s * 0.5], [X + w[0] * 0.02, 4.74, z + w[2] * 0.6], [X + w[0] * 0.12, 4.3, z + w[2] * 1.7], [X + w[0] * 0.2, 3.85, z + s * 1.25]], [-w[0], 0, 0], 26, 0.16); }); // spilling over sills
      if (!P2) [[-8.5, 6, 1, 4.6], [8.5, -6, -1, 4.9], [8.5, 0, 1, 2.6]].forEach(function (p) { var q = []; for (var k = 0; k <= 9; k++) { var a = k * 0.85 * p[2], y = 0.45 + k / 9 * (p[3] - 0.45); q.push([p[0] + Math.sin(a) * 0.43, y, p[1] + Math.cos(a) * 0.43]); } vine(q, function (v) { var x = v.x - p[0], z = v.z - p[1], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; }, 15, 0.12); });
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 0.5, 0.35, 0.1, 0.22, 0.62, 0.05, 0, 1.1, 0, -0.22, 0.62, 0.05, -0.5, 0.35, 0.1, 0, 0.45, -0.06], 3)); g.setIndex([6, 0, 1, 6, 1, 2, 6, 2, 3, 6, 3, 4, 6, 4, 5, 6, 5, 0]); g.computeVertexNormals(); // folded ivy leaf
      var im = add(new THREE.InstancedMesh(g, std({ color: 0xffffff, roughness: 0.55, side: THREE.DoubleSide }), Math.max(1, L.length))), c1 = new THREE.Color(0x2f6a34), c2 = new THREE.Color(0x7fa83c); im.receiveShadow = true; im.visible = !P2;
      for (k = 0; k < L.length; k++) { im.setMatrixAt(k, L[k]); im.setColorAt(k, _col.copy(c1).lerp(c2, C[k] * C[k])); }
      for (k = 0; k < (low ? 0 : 44); k++) { var a = k % 4, u = rr(-1, 1), side = a < 2; stone.add(new THREE.IcosahedronGeometry(1, 0), k % 3 ? 0x5a7a3a : 0x46683a, side ? mat4((a ? 1 : -1) * (HX - 0.16), 0.02, u * 11.6, 0, k, 0, 0.16, rr(0.05, 0.12), rr(0.15, 0.4)) : mat4(u * 15.4, 0.02, (a === 2 ? 1 : -1) * (HZ - 0.16), 0, 0, 0, rr(0.15, 0.4), rr(0.05, 0.12), 0.16)); } // moss cushions
    })();

    /* ---- the great tapestry over the chests: Morgó, young and slim, over a sea of hills */
    if (!P2) {
    (function () {
      var t = tex(canvas(1024, 320, function (g, w, h) {
        var a = g.createLinearGradient(0, 0, 0, h); a.addColorStop(0, '#1b2f4e'); a.addColorStop(0.55, '#31607a'); a.addColorStop(1, '#c98a4a'); g.fillStyle = a; g.fillRect(0, 0, w, h);
        g.fillStyle = '#f6e3a8'; g.beginPath(); g.arc(790, 92, 46, 0, TAU); g.fill(); g.fillStyle = '#234763'; g.beginPath(); g.arc(808, 82, 40, 0, TAU); g.fill();
        g.fillStyle = '#f2d488'; for (var k = 0; k < 40; k++) { var x = rr(60, 964), y = rr(36, 150), s = rr(1.5, 4); g.beginPath(); g.moveTo(x, y - s * 2); g.lineTo(x + s * 0.6, y); g.lineTo(x, y + s * 2); g.lineTo(x - s * 0.6, y); g.fill(); }
        ['#2c5a5c', '#234a42', '#1a3a30'].forEach(function (c, i) { g.fillStyle = c; g.beginPath(); g.moveTo(0, h); for (var x = 0; x <= w; x += 16) g.lineTo(x, 214 + i * 26 - 26 * Math.sin(x * 0.0075 + i * 2.1) - 12 * Math.sin(x * 0.021 + i)); g.lineTo(w, h); g.fill(); });
        g.save(); g.translate(430, 150); g.lineJoin = g.lineCap = 'round'; // dragon in flight
        g.fillStyle = '#a8402a'; g.beginPath(); g.moveTo(-10, -6); g.quadraticCurveTo(-60, -110, -150, -112); g.quadraticCurveTo(-112, -78, -128, -40); g.quadraticCurveTo(-90, -48, -78, -8); g.quadraticCurveTo(-50, -26, -22, 14); g.fill();
        g.strokeStyle = '#d8603a'; g.lineWidth = 34; g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(10, 44, 70, 6); g.stroke(); g.lineWidth = 20; g.beginPath(); g.moveTo(66, 8); g.quadraticCurveTo(110, -26, 142, -20); g.stroke();
        g.lineWidth = 15; g.beginPath(); g.moveTo(-60, 26); g.quadraticCurveTo(-140, 12, -176, 48); g.stroke(); g.lineWidth = 8; g.beginPath(); g.moveTo(-172, 46); g.quadraticCurveTo(-206, 74, -240, 50); g.stroke(); g.fillStyle = '#f0a93c'; g.beginPath(); g.moveTo(-236, 52); g.lineTo(-268, 30); g.lineTo(-262, 66); g.fill();
        g.fillStyle = '#d8603a'; g.beginPath(); g.ellipse(160, -18, 31, 21, 0.15, 0, TAU); g.fill(); g.beginPath(); g.ellipse(186, -10, 21, 13, 0.1, 0, TAU); g.fill(); g.strokeStyle = '#ffe6b8'; g.lineWidth = 7; g.beginPath(); g.moveTo(146, -34); g.lineTo(122, -56); g.stroke(); g.fillStyle = '#1c0f10'; g.beginPath(); g.arc(166, -24, 5, 0, TAU); g.fill();
        g.fillStyle = '#c04c30'; g.beginPath(); g.moveTo(18, 2); g.quadraticCurveTo(10, -92, 84, -132); g.quadraticCurveTo(70, -92, 98, -70); g.quadraticCurveTo(66, -64, 68, -28); g.quadraticCurveTo(48, -30, 38, 12); g.fill();
        g.fillStyle = '#f0a93c'; for (k = 0; k < 7; k++) { g.beginPath(); g.moveTo(-54 + k * 18, 12 + 5 * Math.sin(k)); g.lineTo(-46 + k * 18, -8); g.lineTo(-38 + k * 18, 14); g.fill(); } g.restore();
        g.strokeStyle = '#7a2430'; g.lineWidth = 44; g.strokeRect(0, 0, w, h); g.strokeStyle = '#dca548'; g.lineWidth = 5; g.strokeRect(24, 24, w - 48, h - 48); g.fillStyle = '#dca548'; for (k = 0; k < 33; k++) [11, h - 11].forEach(function (y) { g.beginPath(); g.arc(16 + k * 31, y, 5, 0, TAU); g.fill(); });
        for (k = 0; k < h; k += 3) { g.fillStyle = 'rgba(0,0,0,.1)'; g.fillRect(0, k, w, 1.4); } for (k = 0; k < w; k += 4) { g.fillStyle = 'rgba(255,240,210,.04)'; g.fillRect(k, 0, 1.5, h); }
      }));
      var g = new THREE.PlaneGeometry(7.6, 2.35, low ? 20 : 40, low ? 3 : 8), p = g.attributes.position; for (var k = 0; k < p.count; k++) { var v = 0.5 - p.getY(k) / 2.35; p.setZ(k, 0.05 * Math.sin(p.getX(k) * 3.6) * (0.25 + v)); } g.computeVertexNormals(); g.applyMatrix4(mat4(0, 6.1, HZ - 0.26, 0, Math.PI, 0));
      LB.push([-2.6, 5.2, 10.3, 5, 2.9, 1.4, 22], [2.6, 5.2, 10.3, 5, 2.9, 1.4, 22]); var m = new THREE.Mesh(bake(g), baked(std({ map: t, roughness: 0.95, side: THREE.DoubleSide }))); m.receiveShadow = true; add(m);
      metal.add(cyl(0.045, 0.045, 8.1, 8), GOLD, mat4(0, 7.3, HZ - 0.26, 0, 0, Math.PI / 2)); [-4.1, 4.1].forEach(function (x) { metal.add(ball(0.11, 8, 6), GOLD, mat4(x, 7.3, HZ - 0.26)); });
    })();
    }
    /* ---- floor map: contact shadows under everything solid, worn walkways, old stains */
    FLOORMAP.value = tex(canvas(low ? 512 : 1024, Math.round((low ? 512 : 1024) * HZ / HX), function (g, W, H) { // same shape as the floor, or the shadows slide away from their objects
      var u = W / (HX * 2), k; function X(x) { return (x + HX) * u; } function Z(z) { return (z + HZ) * u; }
      g.fillStyle = 'rgb(255,70,128)'; g.fillRect(0, 0, W, H);
      function blob(x, z, rx, rz, c, a) { g.save(); g.translate(X(x), Z(z)); g.scale(rx * u, rz * u); var q = g.createRadialGradient(0, 0, 0, 0, 0, 1); q.addColorStop(0, 'rgba(' + c + ',' + a + ')'); q.addColorStop(0.5, 'rgba(' + c + ',' + a * 0.55 + ')'); q.addColorStop(1, 'rgba(' + c + ',0)'); g.fillStyle = q; g.beginPath(); g.arc(0, 0, 1, 0, TAU); g.fill(); g.restore(); }
      for (k = 0; k < 90; k++) blob(rr(-HX, HX), rr(-HZ, HZ), rr(0.8, 3.4), rr(0.8, 3), k % 2 ? '255,110,235' : '255,40,20', 0.17);
      g.globalCompositeOperation = 'lighter'; // polish where three centuries of feet (well, paws) have passed
      [[0, 0, 4.4, 12], [0, 8, 9, 3.4], [-12, 0, 2.6, 11], [12, 0, 2.6, 11], [0, -7, 7, 2.4], [-6, 0, 5, 3], [6, 0, 5, 3], [10, 8.6, 3, 1.8], [-10, 8.6, 3, 1.8]].forEach(function (p) { blob(p[0], p[1], p[2], p[3], '0,150,0', 0.85); });
      g.globalCompositeOperation = 'multiply';
      function soft(x0, z0, x1, z1, spread, a) { for (var k = 0; k < 9; k++) { var e = spread * Math.pow(1 - k / 9, 1.6), c = 255 - 255 * a / 9 * 1.6 | 0; g.fillStyle = 'rgb(' + c + ',255,255)'; rrect(g, X(x0 - e), Z(z0 - e), (x1 - x0 + 2 * e) * u, (z1 - z0 + 2 * e) * u, Math.max(1, e * u)); g.fill(); } }
      if (P2) { colliders.forEach(function (c) { if (later.off.indexOf(c) < 0) { soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.8, 0.26); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.22, 0.14); } }); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (c) { soft(c[0] * POT[0] - 0.36, c[1] * POT[1] - 0.36, c[0] * POT[0] + 0.36, c[1] * POT[1] + 0.36, 0.35, 0.3); }); soft(-HX - 1, -HZ - 1, -HX, HZ + 1, 1, 0.24); soft(HX, -HZ - 1, HX + 1, HZ + 1, 1, 0.24); soft(-HX - 1, -HZ - 1, HX + 1, -HZ, 1, 0.24); soft(-HX - 1, HZ, HX + 1, HZ + 1, 1, 0.24); return; } // daylight reaches everywhere
      colliders.forEach(function (c) { soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.75, 0.85); soft(c.minX, c.minZ, c.maxX, c.maxZ, 0.2, 0.5); });
      soft(-HX - 1, -HZ - 1, -HX, HZ + 1, 1.3, 0.8); soft(HX, -HZ - 1, HX + 1, HZ + 1, 1.3, 0.8); soft(-HX - 1, -HZ - 1, HX + 1, -HZ, 1.3, 0.8); soft(-HX - 1, HZ, HX + 1, HZ + 1, 1.3, 0.8); soft(-1.55, -8.3, 1.55, 9.1, 0.12, 0.4);
    }), false, true);
    bake(fg); if (rugG) bake(rugG); curtains.forEach(function (c) { bake(c[0].geometry); add(c[0]); });

    /* ---- emit the merged room meshes */
    [[stone, mStone, 1], [arch, mStone], [wall, mWall], [wood, mWood, 1], [beams, mWood], [metal, mMetal], [cloth, mCloth]].concat(P2 ? [[leafy, mLeaf]] : []).forEach(function (b) { var m = b[0].mesh(b[1], b[2]); bake(m.geometry); add(m); });
    add(new THREE.Mesh(lampB.geo(), new THREE.MeshBasicMaterial({ vertexColors: true, color: new THREE.Color(2.3, 2.1, 1.8) })));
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
    var glowP = points(glows.length, P2 ? 0.8 : 2.1, 0xff8a2c, 0.34, function (p, k) { p[k * 3] = glows[k][0]; p[k * 3 + 1] = glows[k][1]; p[k * 3 + 2] = glows[k][2]; });
    function mote(p, k) { // most of the dust hangs in the light shafts
      var b = beamsL[k % beamsL.length], u = Math.pow(rnd(), 0.8), s = 0.35 + 0.6 * u; if (k % 5 === 0) { p[k * 3] = rr(-14, 14); p[k * 3 + 1] = rr(0.6, 6); p[k * 3 + 2] = rr(-10, 11); return; }
      p[k * 3] = b[0].x + (b[1].x - b[0].x) * u + rr(-s, s) * b[2] * 0.7; p[k * 3 + 1] = b[0].y + (b[1].y - b[0].y) * u * 0.92 + rr(-0.4, 0.4); p[k * 3 + 2] = b[0].z + (b[1].z - b[0].z) * u + rr(-s, s) * b[2] * 0.7;
    }
    var dust = low ? null : points(330, 0.055, 0xcfe2ff, 0.6, mote), dust2 = low ? null : points(220, 0.038, 0xffe6bc, 0.6, mote);

    /* ================================================================= LIGHTS */
    scene.fog = P2 ? new THREE.FogExp2(0xcfe6ea, 0.006) : new THREE.FogExp2(0x1a3040, 0.008); scene.background = new THREE.Color(P2 ? 0xa9d6ea : 0x12272a);
    var hemi = P2 ? new THREE.HemisphereLight(0xcfe8ff, 0x8a8a5c, 1.35) : new THREE.HemisphereLight(0xa9c4e6, 0x6a5a48, low ? 1.25 : 1.05); scene.add(hemi);
    var sun = new THREE.DirectionalLight(P2 ? 0xffe2b0 : 0xc4d6ff, P2 ? 2.7 : 1.9); sun.position.set(-5.5, 16, 9.5); sun.target.position.set(0, 0, -0.5); scene.add(sun, sun.target); // cool key light that models everything and casts the shadows
    sun.castShadow = true; sun.shadow.mapSize.set(low ? 1024 : 2048, low ? 1024 : 2048); var sc = sun.shadow.camera; sc.left = -HX - 1; sc.right = HX + 1; sc.top = HZ + 1; sc.bottom = -HZ - 1; sc.near = 2; sc.far = 40; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.05; sun.shadow.radius = 3;
    sun.shadow.autoUpdate = false; sun.shadow.needsUpdate = true; // room is static: one render, refreshed only on wake
    var pts = (P2 ? [] : low ? [[-10.6, 4.2, 0, 74], [10.6, 4.2, 0, 74]] : [[-10.8, 4.2, -4.5, 54], [10.8, 4.2, -4.5, 54], [-9.5, 4.2, 6.2, 52], [9.5, 4.2, 6.2, 52]]).map(function (p) { var l = new THREE.PointLight(0xff9d4c, p[3], 24, 1.7); l.position.set(p[0], p[1], p[2]); l.userData.base = p[3]; scene.add(l); return l; });
    var spot = new THREE.SpotLight(0xffcf96, 48, 16, 0.62, 0.75, 1.7); spot.position.set(1.5, 7.4, -HZ + 8.4); spot.target.position.set(0, 1.4, -HZ + 2); scene.add(spot, spot.target); // the pool of light on the dais

    /* ================================================================= THE DOOR
       Hidden behind the curtain until the hall is tidy; behind it a short flight of stairs leads to the other hall. */
    var SIGN = P2 ? 1 : -1, WZ = SIGN * HZ, gateG = new THREE.Group(), leaves = [], passage = new THREE.Group(), gs = { drawn: 0, want: 0, open: 0, wantOpen: 0, side: 0, wantSide: 0 }; room.add(gateG); gateG.add(passage);
    var RISE = 0.17, TREAD = 0.42, NSTEP = P2 ? 0 : 7; // on the far side the stairs have already been climbed
    (function () {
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
        m.add(new THREE.TorusGeometry(0.13, 0.024, 6, 18), GOLD, mat4(-q * (L - 0.24), H * 0.42, 0.09)); m.add(ball(0.05, 8, 6), GOLD, mat4(-q * (L - 0.24), H * 0.42 + 0.13, 0.09));
        // half of a sun with leaves on each side: the sign of the garden
        for (k = 0; k < 4; k++) { var a = 0.2 + k * 0.36; m.add(cbox(0.05, 0.34, 0.04, 0.01), GOLD, mat4(-q * (L - Math.cos(a) * 0.52 - 0.02), H * 0.72 + Math.sin(a) * 0.5 - 0.25, 0.07, 0, 0, q * -(Math.PI / 2 - a))); }
        leaf.add(b.mesh(mWood, false), m.mesh(mMetal, false)); leaf.position.set(q * D0, y0, WZ - (P2 ? -0.06 : 0.06)); if (P2) leaf.rotation.y = Math.PI; leaf.children.forEach(function (o) { bake(o.geometry); }); gateG.add(leaf); leaves.push([leaf, q * (P2 ? -1 : 1)]);
        if (P2) leaf.position.x = -q * D0;
      });
      // the passage: stairs, side walls, vault, and the light of the other hall at its end
      LB.push(P2 ? [0, 2.8, WZ + 2.4, 6, 3, 1, 40] : [0, 4.6, WZ - 4.6, 5, 5, 3.6, 46]); s = new Batch('grain'); var len = 5.2, up = NSTEP * RISE;
      for (k = 0; k < NSTEP; k++) on(s, cbox(DOOR.w, 0.3 + k * RISE, TREAD + 0.02, 0.03), k % 2 ? STONE : STONE_L, mat4(0, y0 - 0.3 + (0.3 + (k + 1) * RISE) / 2 + 0.06, -0.55 - (k + 0.5) * TREAD), 0.1);
      on(s, cbox(DOOR.w, 0.2, len, 0.02), STONE_D, mat4(0, y0 - 0.1, -len / 2)); if (NSTEP) on(s, cbox(DOOR.w, 0.3, len - 0.5 - NSTEP * TREAD, 0.02), STONE_L, mat4(0, y0 + up - 0.12, -(len + 0.5 + NSTEP * TREAD) / 2));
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
      var end = new THREE.Mesh(new THREE.PlaneGeometry(DOOR.w, 3.6), new THREE.MeshBasicMaterial({ map: t, color: P2 ? 0xffffff : new THREE.Color(1.5, 1.5, 1.4), fog: false })); end.applyMatrix4(F.clone().multiply(mat4(0, y0 + up + 1.8, -len + 0.02))); passage.add(end); passage.visible = false;
    })();
    // the ground for the feet: the dais is a flight of steps, and so is the passage behind the door
    function stepAt(x, z) {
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
    if (P2) gate.open(true, true); else gatePose();
    /* ================================================================= UPDATE */
    var shadowAt = -1;
    function update(dt, t) {
      var k, s, e; dt = Math.min(dt || 0, 0.1); t = t || 0;
      if (later.due) { later.due = false; later.off.forEach(function (c) { colliders.splice(colliders.indexOf(c), 1); }); later.on.forEach(function (c) { colliders.push(c); }); }
      mFlame.uniforms.t.value = mShaft.uniforms.t.value = t % 1000; uFlick.value = Math.PI * (1 + 0.05 * Math.sin(t * 7.9) * Math.sin(t * 3.1) + 0.03 * Math.sin(t * 13.3)); glowP.material.opacity = (P2 ? 0.16 : 0.33) + 0.03 * Math.sin(t * 7.1) + 0.02 * Math.sin(t * 12.7);
      for (k = 0; k < pts.length; k++) pts[k].intensity = pts[k].userData.base * (1 + 0.045 * Math.sin(t * 8.3 + k * 2) + 0.03 * Math.sin(t * 13.9 + k * 5));
      if (dust) { dust2.position.y = 0.3 * Math.sin(t * 0.09 + 2); dust2.position.x = 0.35 * Math.sin(t * 0.11 + 1); dust2.position.z = 0.4 * Math.sin(t * 0.06); dust.position.y = 0.25 * Math.sin(t * 0.13); dust.position.x = 0.5 * Math.sin(t * 0.07); }
      for (k = 0; k < sst.length; k++) {
        s = sst[k]; if (!s.on && s.v === 0) continue; s.v = clamp(s.v + (s.on ? dt : -dt) * 0.9, 0, 1); var q = smooth(0, 1, s.v), pop = Math.sin(s.v * Math.PI);
        s.lamp.color.copy(lampOff).lerp(lampOn, q); s.sign.emissiveIntensity = 0.5 + 0.75 * q + pop * 0.6; s.halo.visible = s.v > 0; s.wood.emissiveIntensity = 0.1 * q + 0.12 * pop; s.haloM.opacity = q * 0.75 + pop * 0.5 + q * 0.02 * Math.sin(t * 6 + k);
      }
      for (k = 0; k < 3; k++) {
        s = chests[k]._s;
        if (s.shown !== s.fill) { if (s.shown < 0) s.shown = s.fill; s.shown += (s.fill - s.shown) * Math.min(1, dt * 7); if (Math.abs(s.fill - s.shown) < 0.002) s.shown = s.fill; s.heap.visible = s.shown > 0.001; s.heap.position.y = 0.13 + 0.55 * s.shown; s.heap.scale.y = 0.35 + 0.8 * s.shown; }
        if (s.b < 1) { s.b = Math.min(1, s.b + dt * 2.2); var d = 1 - s.b, o = Math.sin(s.b * 16) * d * d; s.box.scale.set(1 + o * 0.05, 1 - o * 0.1, 1 + o * 0.05); s.lid.rotation.x = -1.63 + o * 0.2; }
      }
      gateUpdate(dt); if (alive) alive(dt, t); dragon.update(dt, t); merchant.update(dt, t); tree.update(dt, t);
      if (shadowAt >= 0) { shadowAt -= dt; if (shadowAt < 0) sun.shadow.needsUpdate = true; }
    }
    // cheaper far versions of the detailed pieces
    shelves.forEach(function (g) { farAll(g, 0.1, low ? 7 : 10, 200); }); chests.forEach(function (c) { farAll(c.group, 0.055, low ? 7 : 10, 150); }); farAll(merchant.group, 0.045, 14, 700); farAll(tree.group, 0.11, 9, 300); farAll(dragon.group, 0.1, 13, 2500); farAll(dragon.group, 0.07, 19.5, 700);
    // non-metals take only a little from the env map, so the hall's own lights shape the scene
    room.traverse(function (o) { if (o.material && o.material.isMeshStandardMaterial) o.material.envMapIntensity = o.material.userData.env || (o.material.metalness > 0.3 ? 0.9 : 0.3); });
    chests.forEach(function (c) { c._s.lid.rotation.x = -1.63; }); update(0, 0); later.due = P2;
    return {
      relabel: function () { signs.forEach(function (s) { s.redraw(); }); }, colliders: colliders, shelves: shelves, chests: chests, group: room,
      setShelfDone: function (i, on) { if (sst[i]) sst[i].on = on !== false; },
      dragon: {
        group: dragon.group, wake: function () { dragon.setMode('awake'); shadowAt = 1.5; }, sleep: function () { dragon.setMode('sleep'); shadowAt = 2.1; },
        setMode: function (m) { dragon.setMode(m); shadowAt = 2.1; }, talk: dragon.talk, setHat: function (n) { dragon.setHat(n); shadowAt = 0.05; }
      },
      gate: gate, stepAt: stepAt, aside: aside,
      merchant: { group: merchant.group, talk: merchant.talk }, tree: { group: tree.group, setGrowth: tree.setGrowth }, setCarpet: setCarpet, setBanners: setBanners,
      lights: { hemi: hemi, key: sun, points: pts, spot: spot }, refreshShadows: function () { sun.shadow.needsUpdate = true; }, update: update
    };
  }

  window.Room = { build: build };
})();
