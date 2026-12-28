// Sárkányrend – ambient occlusion that costs nothing while playing: how open every point of the scenery lies is worked out once at the start
// and painted into the colours of its corners. Used by world.js (halls 4 to 14) and room.js (halls 1 to 3, shelves, chests, stall).
(() => {
'use strict';
let scratch = new Float64Array(3e4);
const T = THREE, I4 = new T.Matrix4(), info = { ms: 0, points: 0, added: 0 };
// 26 directions (18 on phones), the same for every point: a direction counts the more the straighter it leaves the surface, so nothing jumps where a surface bends.
const DX = new Float64Array(26), DY = new Float64Array(26), DZ = new Float64Array(26); { let i = 0; for (let n = 1; n < 4; n++) for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (Math.abs(x) + Math.abs(y) + Math.abs(z) === n) { const l = Math.sqrt(n); DX[i] = x / l; DY[i] = y / l; DZ[i++] = z / l; } }
// The looks along one direction, in cells: how far, in which grid (every next one is twice as coarse) and how much it weighs.
const FAR = [1.2, 2.4, 4.4, 7.4, 12.6], WEIGHT = [1, .95, .72, .42, .2], OFF = 1.2;

// A grid of cells of S metres between two corners. Every cell knows how much of it is covered (0 to 255): a wall fills it, a thin rail only partly.
function grid(lo, hi, S = .25, quick = false) {
  const Q = 1 / S, X0 = Math.floor(lo[0] * Q), Y0 = Math.floor(lo[1] * Q), Z0 = Math.floor(lo[2] * Q), size = e => Math.ceil((hi[e] - lo[e]) * Q / 4) * 4 + 4, N = [[size(0), size(1), size(2)]];
  const L = [new Uint8Array(N[0][0] * N[0][1] * N[0][2])], [NX, NY, NZ] = N[0], full = L[0];
  const put = (x, y, z, v) => { const a = Math.floor(x * Q) - X0, b = Math.floor(y * Q) - Y0, c = Math.floor(z * Q) - Z0; if (a < 0 || b < 0 || c < 0 || a >= NX || b >= NY || c >= NZ) return; const i = (a * NY + b) * NZ + c; v += full[i]; full[i] = v > 255 ? 255 : v; };
  const lim2 = 1.96 * S * S, per = 255 / (S * S);
  const small = (ax, ay, az, bx, by, bz, cx, cy, cz, area, deep) => { // halved until it fits into a cell
    const p = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, q = (bx - cx) ** 2 + (by - cy) ** 2 + (bz - cz) ** 2, r = (cx - ax) ** 2 + (cy - ay) ** 2 + (cz - az) ** 2, m = Math.max(p, q, r);
    if (m < lim2 || deep > 11) return put((ax + bx + cx) / 3, (ay + by + cy) / 3, (az + bz + cz) / 3, area * per);
    if (m > p) return m === q ? small(bx, by, bz, cx, cy, cz, ax, ay, az, area, deep) : small(cx, cy, cz, ax, ay, az, bx, by, bz, area, deep);
    const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; small(ax, ay, az, x, y, z, cx, cy, cz, area / 2, deep + 1); small(x, y, z, bx, by, bz, cx, cy, cz, area / 2, deep + 1);
  };
  const P = new Float64Array(9);
  function tri(A, B, C) { // three points in the world
    const ux = B.x - A.x, uy = B.y - A.y, uz = B.z - A.z, vx = C.x - A.x, vy = C.y - A.y, vz = C.z - A.z, nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, twice = Math.sqrt(nx * nx + ny * ny + nz * nz); if (!twice) return;
    const wx = ux - vx, wy = uy - vy, wz = uz - vz, p = ux * ux + uy * uy + uz * uz, q = vx * vx + vy * vy + vz * vz, r = wx * wx + wy * wy + wz * wz, m = p > q ? p > r ? p : r : q > r ? q : r;
    if (m < lim2) return put((A.x + B.x + C.x) / 3, (A.y + B.y + C.y) / 3, (A.z + B.z + C.z) / 3, twice * per / 2); // most of them are tiny
    if (Math.max(A.x, B.x, C.x) < X0 * S || Math.max(A.y, B.y, C.y) < Y0 * S || Math.max(A.z, B.z, C.z) < Z0 * S || Math.min(A.x, B.x, C.x) > (X0 + NX) * S || Math.min(A.y, B.y, C.y) > (Y0 + NY) * S || Math.min(A.z, B.z, C.z) > (Z0 + NZ) * S) return;
    if (twice * twice < m * 9 * S * S) return small(A.x, A.y, A.z, B.x, B.y, B.z, C.x, C.y, C.z, twice / 2, 0);
    // a big one: looked at along its main direction, one cell after the other
    const ax = Math.abs(nx), ay = Math.abs(ny), az = Math.abs(nz), e = ay >= ax && ay >= az ? 1 : ax >= az ? 0 : 2, f = (e + 1) % 3, g = (e + 2) % 3; P[0] = A.x; P[1] = A.y; P[2] = A.z; P[3] = B.x; P[4] = B.y; P[5] = B.z; P[6] = C.x; P[7] = C.y; P[8] = C.z;
    const o = [X0, Y0, Z0], n = N[0], s = [NY * NZ, NZ, 1], a0 = P[f], a1 = P[g], b0 = P[3 + f] - a0, b1 = P[3 + g] - a1, c0 = P[6 + f] - a0, c1 = P[6 + g] - a1, D = b0 * c1 - b1 * c0, h = P[e], hb = P[3 + e] - h, hc = P[6 + e] - h;
    const f0 = Math.max(0, Math.floor(Math.min(a0, a0 + b0, a0 + c0) * Q) - o[f]), f1 = Math.min(n[f] - 1, Math.floor(Math.max(a0, a0 + b0, a0 + c0) * Q) - o[f]);
    for (let i = f0; i <= f1; i++) { const p = (i + o[f] + .5) * S - a0; // the part of this row that lies inside
      let lo = -1e9, hi = 1e9; for (let k = 0; k < 3; k++) { const m = k === 0 ? -c0 / D : k === 1 ? b0 / D : (c0 - b0) / D, q = k === 0 ? p * c1 / D : k === 1 ? -p * b1 / D : 1 - p * (c1 - b1) / D; if (Math.abs(m) < 1e-9) { if (q < 0) hi = -1e9; } else if (m > 0) lo = Math.max(lo, -q / m); else hi = Math.min(hi, -q / m); }
      const g0 = Math.max(0, Math.ceil((lo + a1) * Q - .5) - o[g]), g1 = Math.min(n[g] - 1, Math.floor((hi + a1) * Q - .5) - o[g]);
      for (let j = g0; j <= g1; j++) { const r = (j + o[g] + .5) * S - a1, u = (p * c1 - r * c0) / D, v = (r * b0 - p * b1) / D, d = Math.floor((h + hb * u + hc * v) * Q) - o[e]; if (d >= 0 && d < n[e]) full[i * s[f] + j * s[g] + d * s[e]] = 255; } }
  }
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  const crumb = (b, c) => { const x = b.max.x - b.min.x, y = b.max.y - b.min.y, z = b.max.z - b.min.z; if (Math.max(x, y, z) > 1.3 * S) return false; put(c.x, c.y, c.z, (x * y + y * z + z * x) * .8 * per); return true; }; // something smaller than a cell goes in as a whole
  function mesh(g, mw) { const p = g.attributes.position.array, ix = g.index && g.index.array, n = ix ? ix.length : p.length / 3, e = (mw || I4).elements, X = scratch = roomy(scratch, p.length);
    for (let i = 0; i < p.length; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; X[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i < n; i += 3) { const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3; A.x = X[a]; A.y = X[a + 1]; A.z = X[a + 2]; B.x = X[b]; B.y = X[b + 1]; B.z = X[b + 2]; C.x = X[c]; C.y = X[c + 1]; C.z = X[c + 2]; tri(A, B, C); } }
  const unit = new T.BoxGeometry(1, 1, 1), M = new T.Matrix4(), box = (p, w, h, d, up = 0) => { M.makeRotationY(p[3] || 0).setPosition(p[0], p[1] + up + h / 2, p[2]).scale(A.set(w, h, d)); mesh(unit, M); }; // something of this size that stands at p = [x, y, z, turn]
  function done() { // the coarser grids: a plane through a big cell shuts it although it fills only half of the small ones
    for (let l = 1; l < 3; l++) { const [a, b, c] = N[l - 1], F = L[l - 1], n = [a >> 1, b >> 1, c >> 1], G = new Uint8Array(n[0] * n[1] * n[2]); N.push(n); L.push(G);
      let o = 0; for (let x = 0; x < n[0]; x++) for (let y = 0; y < n[1]; y++) for (let z = 0; z < n[2]; z++, o++) { const i = (x * 2 * b + y * 2) * c + z * 2, j = i + c, k = i + b * c, m = k + c, s = F[i] + F[i + 1] + F[j] + F[j + 1] + F[k] + F[k + 1] + F[m] + F[m + 1]; if (s) G[o] = s > 1020 ? 255 : s >> 2; } }
  }
  // how much of a place is covered in grid l, blended between the eight cells around it
  const look = l => { const [nx, ny, nz] = N[l], F = L[l], q = Q / (1 << l), ox = X0 / (1 << l) + .5, oy = Y0 / (1 << l) + .5, oz = Z0 / (1 << l) + .5, X = nx - 1, Y = ny - 1, Z = nz - 1, row = ny * nz;
    return (x, y, z) => { const u = x * q - ox, v = y * q - oy, w = z * q - oz; if (!(u >= 0 && v >= 0 && w >= 0 && u < X && v < Y && w < Z)) return 0;
      const a = u | 0, b = v | 0, c = w | 0, i = (a * ny + b) * nz + c, j = i + nz, m = i + row, o = m + nz, p = w - c, r = v - b;
      const e0 = F[i], e1 = F[i + 1], f0 = F[j], f1 = F[j + 1], g0 = F[m], g1 = F[m + 1], h0 = F[o], h1 = F[o + 1]; if (!(e0 | e1 | f0 | f1 | g0 | g1 | h0 | h1)) return 0;
      const e = e0 + (e1 - e0) * p, f = f0 + (f1 - f0) * p, g = g0 + (g1 - g0) * p, h = h0 + (h1 - h0) * p, d = e + (f - e) * r; return d + (g + (h - g) * r - d) * (u - a); }; };
  let l0, l1, l2; const R = FAR.map(t => t * S), W1 = WEIGHT[1], W2 = WEIGHT[2], W3 = WEIGHT[3], W4 = WEIGHT[4], [R0, R1, R2, R3, R4] = R;
  // 0 = open … 1 = shut in, for a point with normal n
  const dirs = quick ? 18 : 26, SIZE = 1 << 17, K1 = new Int32Array(SIZE).fill(-1), K2 = new Int32Array(SIZE), KV = new Float32Array(SIZE), fine = (quick ? 2 : 3) / S;
  function shut(x, y, z, nx, ny, nz) {
    if (!l0) { l0 = look(0); l1 = look(1); l2 = look(2); }
    // neighbours by a hand's breadth that look the same way share one answer
    const k1 = (Math.round(x * fine) & 1023) * 1048576 + (Math.round(y * fine) & 1023) * 1024 + (Math.round(z * fine) & 1023), k2 = (Math.round(nx * 6) + 8) * 256 + (Math.round(ny * 6) + 8) * 16 + Math.round(nz * 6) + 8, h = (Math.imul(k1, 73856093) ^ Math.imul(k2, 83492791)) >>> 15; if (K1[h] === k1 && K2[h] === k2) return KV[h];
    const ox = x + nx * OFF * S, oy = y + ny * OFF * S, oz = z + nz * OFF * S; let sum = 0, all = 0; info.points++;
    for (let d = 0; d < dirs; d++) { const w = nx * DX[d] + ny * DY[d] + nz * DZ[d] - .3; if (w <= 0) continue; all += w; let free, o;
      const X = DX[d], Y = DY[d], Z = DZ[d]; let a = l0(ox + X * R0, oy + Y * R0, oz + Z * R0) / 255; o = a; free = 1 - a;
      if (free > .04) { a = free * l0(ox + X * R1, oy + Y * R1, oz + Z * R1) / 255; o += a * W1; free -= a;
        if (free > .04) { a = free * l1(ox + X * R2, oy + Y * R2, oz + Z * R2) / 255; o += a * W2; free -= a;
          if (free > .04) { a = free * l1(ox + X * R3, oy + Y * R3, oz + Z * R3) / 255; o += a * W3; free -= a;
            if (free > .04) o += free * l2(ox + X * R4, oy + Y * R4, oz + Z * R4) / 255 * W4; } } }
      sum += o * w; }
    const v = all ? sum / all : 0; K1[h] = k1; K2[h] = k2; KV[h] = v; return v;
  }
  const bx = (X0 + 2.5 / S) * S, bz = (Z0 + 2.5 / S) * S, ex = (X0 + NX - 2.5 / S) * S, ez = (Z0 + NZ - 2.5 / S) * S, near = (X, i, j) => { const x = (X[i] + X[j]) / 2, z = (X[i + 2] + X[j + 2]) / 2; return x > bx && z > bz && x < ex && z < ez; }; // not in the scenery outside
  return { near, crumb, tri, mesh, box, done, shut, S };
}

// The colour of the shade. shut 0…1 → factors for r, g, b: what is brightly coloured throws its own light back into its corners (so they get deeper, not greyer), and the shade takes on the hue of the hall.
const curve = s => { s = Math.min(1, Math.max(0, s - .03) * 1.32); return 1 - .66 * s * (1.35 - .35 * s); };
const bounce = (k, a) => { a = a < 0 ? 0 : a > .9 ? .9 : a; const v = ((k * (2.0404 * a - .3324) - 4.7951 * a + .6417) * k + 2.7552 * a + .6903) * k; return v > k ? k + (v - k) * .45 : k; };
const hue = low => { const m = Math.max(...low); return low.map(v => .55 + .45 * v / m); };
function tone(out, s, r, g, b, tint, force = 1) { const k = 1 - (1 - curve(s)) * force, d = 1 - k; out[0] = bounce(k, r) * (1 - d * (1 - tint[0])); out[1] = bounce(k, g) * (1 - d * (1 - tint[1])); out[2] = bounce(k, b) * (1 - d * (1 - tint[2])); return out; }

const THIN = .08 * .08, d2 = (X, a, b) => { a *= 3; b *= 3; const x = X[a] - X[b], y = X[a + 1] - X[b + 1], z = X[a + 2] - X[b + 2]; return x * x + y * y + z * z; };
const slim = (X, a, b, c, m) => { a *= 3; b *= 3; c *= 3; const x = X[b] - X[a], y = X[b + 1] - X[a + 1], z = X[b + 2] - X[a + 2], u = X[c] - X[a], v = X[c + 1] - X[a + 1], w = X[c + 2] - X[a + 2]; return (y * w - z * v) ** 2 + (z * u - x * w) ** 2 + (x * v - y * u) ** 2 < m * THIN; };
const roomy = (A, n) => { if (n <= A.length) return A; const B = new Float64Array(n * 2); B.set(A); return B; };
// One piece of scenery that has long edges: only the triangles with such an edge are looked at, the rest stays as it is.
class Work {
  constructor(job, L2) { const [g, mw] = job, pa = g.attributes.position, p = pa.array, q = g.attributes.normal.array, e = mw.elements, n = pa.count, X = new Float64Array(n * 3), ix = g.index && g.index.array, cnt = ix ? ix.length : n, long = [], rest = [];
    for (let i = 0; i < n * 3; i += 3) { const x = p[i], y = p[i + 1], z = p[i + 2]; X[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; X[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; X[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; }
    for (let i = 0; i < cnt; i += 3) { const a = ix ? ix[i] : i, b = ix ? ix[i + 1] : i + 1, c = ix ? ix[i + 2] : i + 2; (d2(X, a, b) >= L2 || d2(X, b, c) >= L2 || d2(X, c, a) >= L2 ? long : rest).push(a, b, c); }
    this.job = job; this.g = g; this.count = n; this.rest = rest; this.I = long; this.n = 0; this.changed = false; this.live = true; if (!long.length) return;
    const local = new Int32Array(n).fill(-1), seen = new Map(), m = new T.Matrix3().getNormalMatrix(mw).elements; this.X = new Float64Array(Math.min(n, long.length) * 4); this.N = new Float64Array(this.X.length); this.S = []; this.ids = []; this.from = []; this.more = []; this.own = new Map(); this.E = new Map(); this.cut = new Set(); this.nid = 0;
    for (let i = 0; i < long.length; i++) { const v = long[i]; let k = local[v]; if (k < 0) { k = local[v] = this.n; const o = v * 3, x = X[o], y = X[o + 1], z = X[o + 2], h = ((Math.round(x * 400) & 65535) * 65536 + (Math.round(y * 400) & 65535)) * 32768 + (Math.round(z * 400) & 32767); let id = seen.get(h); if (id === undefined) seen.set(h, id = this.nid++);
      this.add(x, y, z, m[0] * q[o] + m[3] * q[o + 1] + m[6] * q[o + 2], m[1] * q[o] + m[4] * q[o + 1] + m[7] * q[o + 2], m[2] * q[o] + m[5] * q[o + 1] + m[8] * q[o + 2], id, v); } long[i] = k; } }
  add(x, y, z, a, b, c, id, from) { const i = this.n * 3, l = Math.sqrt(a * a + b * b + c * c) || 1; this.X = roomy(this.X, i + 3); this.N = roomy(this.N, i + 3); this.X[i] = x; this.X[i + 1] = y; this.X[i + 2] = z; this.N[i] = a / l; this.N[i + 1] = b / l; this.N[i + 2] = c / l; this.S.push(-1); this.ids.push(id); this.from.push(from); return this.n++; }
  key(a, b) { a = this.ids[a]; b = this.ids[b]; return a < b ? a * 262144 + b : b * 262144 + a; }
  val(G, i) { let v = this.S[i]; if (v < 0) { const e = i * 3, X = this.X, N = this.N; v = this.S[i] = curve(G.shut(X[e], X[e + 1], X[e + 2], N[e], N[e + 1], N[e + 2])); } return v; }
  // how wrong the straight line between two corners is, there where f says
  off(G, i, j, f, va, vb) { const X = this.X, N = this.N; i *= 3; j *= 3; const x = N[i] + (N[j] - N[i]) * f, y = N[i + 1] + (N[j + 1] - N[i + 1]) * f, z = N[i + 2] + (N[j + 2] - N[i + 2]) * f, n = Math.sqrt(x * x + y * y + z * z) || 1; return Math.abs(curve(G.shut(X[i] + (X[j] - X[i]) * f, X[i + 1] + (X[j + 1] - X[i + 1]) * f, X[i + 2] + (X[j + 2] - X[i + 2]) * f, x / n, y / n, z / n)) - va - (vb - va) * f); }
  gain(G, a, b, l) { if (!G.near(this.X, a * 3, b * 3)) return 0; const va = this.val(G, a), vb = this.val(G, b); let e = this.off(G, a, b, .5, va, vb); if (l > 3) e = Math.max(e, this.off(G, a, b, .2, va, vb), this.off(G, a, b, .8, va, vb)); return e < .05 ? 0 : e * Math.sqrt(Math.min(l, 6)) * (1 + Math.max(0, this.N[a * 3 + 1])); } // floors first: there it shows most
  edge(G, u, v, l, thin, round, cand) { const k = this.key(u, v); let h = this.E.get(k); if (!h) this.E.set(k, h = { w: this, k, s: -1, n: 0, round: -1, in: -1 }); if (h.round !== round) { h.round = round; h.n = 0; } h.n++; if (thin) return; if (h.s < 0) h.s = this.gain(G, u, v, Math.sqrt(l)); if (h.s && h.in !== round) { h.in = round; cand.push(h); this.live = true; } }
  scan(G, L2, round, cand) { const I = this.I, X = this.X; this.cut.clear(); if (!this.live) return; this.live = false;
    for (let i = 0; i < I.length; i += 3) { const a = I[i], b = I[i + 1], c = I[i + 2], p = d2(X, a, b), q = d2(X, b, c), o = d2(X, c, a), m = Math.max(p, q, o); if (m < L2) continue; const thin = slim(X, a, b, c, m); // rails and rims follow their neighbours, but do not ask for a cut
      if (p >= L2) this.edge(G, a, b, p, thin, round, cand); if (q >= L2) this.edge(G, b, c, q, thin, round, cand); if (o >= L2) this.edge(G, c, a, o, thin, round, cand); } }
  half(a, b, mid) { const k = a < b ? a * 1e6 + b : b * 1e6 + a; let m = mid.get(k); if (m !== undefined) return m; const f = this.key(a, b); let id = this.own.get(f); if (id === undefined) this.own.set(f, id = this.nid++); const X = this.X, N = this.N, i = a * 3, j = b * 3;
    const back = N[i] * N[j] + N[i + 1] * N[j + 1] + N[i + 2] * N[j + 2] < -.8 ? 0 : 1; m = this.add((X[i] + X[j]) / 2, (X[i + 1] + X[j + 1]) / 2, (X[i + 2] + X[j + 2]) / 2, N[i] + N[j] * back, N[i + 1] + N[j + 1] * back, N[i + 2] + N[j + 2] * back, id, -1); mid.set(k, m); this.more.push(m, a, b); return m; }
  split() { const I = this.I, J = [], mid = new Map(), cuts = this.cut; this.changed = true;
    for (let i = 0; i < I.length; i += 3) { let a = I[i], b = I[i + 1], c = I[i + 2], x = cuts.has(this.key(a, b)), y = cuts.has(this.key(b, c)), z = cuts.has(this.key(c, a)); const n = x + y + z; if (!n) { J.push(a, b, c); continue; }
      if (n === 3) { const p = this.half(a, b, mid), q = this.half(b, c, mid), r = this.half(c, a, mid); J.push(a, p, r, p, b, q, r, q, c, p, q, r); continue; }
      while (n === 1 ? !x : z) { const o = a, u = x; a = b; b = c; c = o; x = y; y = z; z = u; } // one cut: a–b; two cuts: a–b and b–c
      const p = this.half(a, b, mid); if (n === 1) { J.push(a, p, c, p, b, c); continue; } const q = this.half(b, c, mid); J.push(p, b, q); if (d2(this.X, a, q) < d2(this.X, p, c)) J.push(a, p, q, a, q, c); else J.push(a, p, c, p, q, c); }
    this.I = J; }
  end() { const r = new T.BufferGeometry(), at = this.from, M = this.more; let n = this.count; for (let i = 0; i < at.length; i++) if (at[i] < 0) at[i] = n++;
    for (const k in this.g.attributes) { const A = this.g.attributes[k], s = A.itemSize, o = new Float32Array(n * s); o.set(A.array.subarray(0, this.count * s)); for (let i = 0; i < M.length; i += 3) for (let e = 0; e < s; e++) o[at[M[i]] * s + e] = (o[at[M[i + 1]] * s + e] + o[at[M[i + 2]] * s + e]) / 2; if (k === 'normal') for (let i = 0; i < M.length; i += 3) { const m = at[M[i]] * 3; if (Math.hypot(o[m], o[m + 1], o[m + 2]) < .3) for (let e = 0; e < 3; e++) o[m + e] = o[at[M[i + 1]] * 3 + e]; } // two faces back to back have no mean
      r.setAttribute(k, new T.BufferAttribute(o, s)); }
    const I = this.rest; for (const i of this.I) I.push(at[i]); r.setIndex(I); this.job[0] = r; }
}
function tall(g, L2) { // is there any long face at all, one that is more than a rail
  const p = g.attributes.position.array, ix = g.index && g.index.array, n = ix ? ix.length : p.length / 3, T2 = THIN;
  for (let i = 0; i < n; i += 3) { const a = (ix ? ix[i] : i) * 3, b = (ix ? ix[i + 1] : i + 1) * 3, c = (ix ? ix[i + 2] : i + 2) * 3, x = p[b] - p[a], y = p[b + 1] - p[a + 1], z = p[b + 2] - p[a + 2], u = p[c] - p[a], v = p[c + 1] - p[a + 1], w = p[c + 2] - p[a + 2], k = u - x, l = v - y, m = w - z, q = x * x + y * y + z * z, r = u * u + v * v + w * w, s = k * k + l * l + m * m, big = q > r ? q > s ? q : s : r > s ? r : s;
    if (big >= L2) { const f = y * w - z * v, g = z * u - x * w, h = x * v - y * u; if (f * f + g * g + h * h >= big * T2) return true; } }
  return false;
}
// Cuts long edges where the shade changes along them. list = [[geometry, matrix], …]; geometries may be replaced. All pieces share one budget of new triangles, and the edges that gain most come first.
// Both sides of an edge are always cut together, so nothing tears.
function cut(G, list, budget, least, rounds = 5) { // least: no edge shorter than this is cut
  const works = [], L2 = least * least; let left = budget;
  for (const job of list) { const [g, mw] = job; if (!g.attributes.normal) continue; if (!g.boundingBox) g.computeBoundingBox(); const b = g.boundingBox, m = L2 / mw.getMaxScaleOnAxis() ** 2; if ((b.max.x - b.min.x) ** 2 + (b.max.y - b.min.y) ** 2 + (b.max.z - b.min.z) ** 2 < m || !tall(g, m)) continue; const w = new Work(job, L2); if (w.n) works.push(w); }
  for (let round = 0; round < rounds && left > 20; round++) {
    const cand = []; for (const w of works) w.scan(G, L2, round, cand); if (!cand.length) break; cand.sort((a, b) => b.s - a.s);
    let part = round < rounds - 1 ? left * .5 : left; for (const c of cand) { if (part < c.n) break; part -= c.n; left -= c.n; c.w.cut.add(c.k); }
    for (const w of works) if (w.cut.size) w.split(); }
  for (const w of works) if (w.changed) w.end(); info.added = budget - left;
}
// Furniture (chests, stall, tree): its corners are darkened by the thing itself, in a small grid of its own that also knows the floor it stands on. Colours are changed in place.
// group stands upright, its foot at y = 0 of its own space; the same geometry is never done twice. force: how strong, S: size of a cell, skip(o): parts that move or shine
const finished = new WeakSet();
function furnish(group, tint, force = 1, S = .11, skip = null) {
  const inv = new T.Matrix4(), parts = [], bx = new T.Box3(), all = new T.Box3(); group.updateMatrixWorld(true); inv.copy(group.matrixWorld).invert();
  (function walk(o) { if (skip && skip(o)) return; const m = o.material; if (o.isMesh && !o.isInstancedMesh && m && m.isMeshStandardMaterial && !m.transparent && o.geometry.attributes.normal) { const mw = new T.Matrix4().multiplyMatrices(inv, o.matrixWorld); if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); all.union(bx.copy(o.geometry.boundingBox).applyMatrix4(mw)); parts.push([o, mw]); } o.children.forEach(walk); })(group);
  const todo = parts.filter(([o]) => o.geometry.attributes.color && !finished.has(o.geometry)); if (!todo.length) return;
  const lo = all.min, hi = all.max, G = grid([lo.x - .5, Math.min(0, lo.y) - .3, lo.z - .5], [hi.x + .5, hi.y + .4, hi.z + .5], S); for (const [o, m] of parts) G.mesh(o.geometry, m); G.box([(lo.x + hi.x) / 2, -.01, (lo.z + hi.z) / 2], hi.x - lo.x + 2, .01, hi.z - lo.z + 2); G.done();
  for (const [o, m] of todo) { finished.add(o.geometry); paint(G, o.geometry, m, tint, force, o.material.map ? .5 : 0); }
}
// multiplies the colours of a geometry (and what lamps gave it: 'bake') with its shade; own > 0: how bright its picture is
function paint(G, g, m, tint, force, own) {
  const p = g.attributes.position, q = g.attributes.normal, c = g.attributes.color, B = g.attributes.bake, v = new T.Vector3(), n = new T.Vector3(), nm = new T.Matrix3().getNormalMatrix(m), k = [1, 1, 1];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(m); n.fromBufferAttribute(q, i).applyMatrix3(nm).normalize(); const r = c.getX(i), e = c.getY(i), b = c.getZ(i); tone(k, G.shut(v.x, v.y, v.z, n.x, n.y, n.z), own ? r * own : r, own ? e * own : e, own ? b * own : b, tint, force); c.setXYZ(i, r * k[0], e * k[1], b * k[2]); if (B) B.setXYZ(i, B.getX(i) * (.4 + .6 * k[0]), B.getY(i) * (.4 + .6 * k[1]), B.getZ(i) * (.4 + .6 * k[2])); } c.needsUpdate = true;
}
window.AO = { furnish, paint, grid, tone, cut, hue, info };
})();
