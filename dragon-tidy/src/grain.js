// Sárkányrend – the grain of things: what halls 4 to 14 are made of. bake() (world.js) asks here for every piece of scenery which kind of stuff it is,
// and writes that into one small attribute per corner; two small tiles of noise and the shader below then draw stone, wood, sand, snow, cloth, leaves …
// The pattern hangs on the baked place of a corner, so it never swims. Used by the light materials (lite.js) and by the film look (Grain.film).
(() => {
'use strict';
const T = THREE, TAU = Math.PI * 2;
// ---------- the kinds ----------
// a: clouds, blotches, cracks, ripples (the broad tile, 5.3 m) · b: grain, fibres, weave, glitter (the fine tile, 1.7 m; glitter below 0 = gloss) · c: how much finer the fine tile lies, worn upper rims
const KINDS = {
  none:    { a: [0, 0, 0, 0],         b: [0, 0, 0, 0],       c: [1, 0] },
  stone:   { a: [.26, .22, .55, 0],   b: [.20, 0, 0, 0],     c: [1, 1] },
  rock:    { a: [.28, .22, .26, 0],   b: [.11, 0, 0, 0],     c: [.8, .7] },
  plaster: { a: [.20, .12, 0, 0],     b: [.09, 0, 0, 0],     c: [1, .7] },
  wood:    { a: [.16, .06, 0, 0],     b: [0, .46, 0, 0],     c: [1, .8] },
  sand:    { a: [.16, .08, 0, .20],   b: [.22, 0, 0, 0],     c: [1.6, .5] },
  snow:    { a: [.10, .10, 0, 0],     b: [.07, 0, 0, 1],     c: [1, 0] },
  cloth:   { a: [.10, .10, 0, 0],     b: [0, 0, .24, 0],     c: [3, 0] },
  leaf:    { a: [.30, .30, 0, 0],     b: [.16, .10, 0, 0],   c: [1.5, 0] },
  sweet:   { a: [.04, 0, 0, 0],       b: [0, 0, 0, -1],      c: [1, 0] },
  glaze:   { a: [.08, .07, 0, 0],     b: [.03, 0, 0, -.6],   c: [1, 0] },
  metal:   { a: [.10, .05, 0, 0],     b: [.03, .09, 0, 0],   c: [1.5, 0] },
  soft:    { a: [.12, .05, 0, 0],     b: [0, 0, 0, 0],       c: [1, 0] },
  paper:   { a: [.10, .07, 0, 0],     b: [.08, .10, 0, 0],   c: [1.5, 0] },
  biscuit: { a: [.16, .12, 0, 0],     b: [.34, 0, 0, 0],     c: [1.1, .5] }
};
const PAD = 'a9683a d79a58 e6b272'; // the balloon's landing place
const NAME = Object.keys(KINDS), ID = Object.fromEntries(NAME.map((n, i) => [n, i]));
// What the halls are made of. is: anything that nothing else fits · dyed: what has its colour painted on, corner by corner (leaves and, where there is any, sand are told apart by hue)
// · dull: the same with roughness 1, mostly far away · hues: false = no guessing by colour · round: what cloth is where a thing is turned on a lathe (pots, domes) · and single colours by name.
const HALLS = {
  4: { is: 'plaster', dyed: 'rock', sandy: true, cloth: 'e2c083 6a5a4a' },
  5: { is: 'rock', dyed: 'rock', sweet: '2fe0ff ff48bc ffab2a 46f596 b07bff', plaster: 'ffe0a8 4fc98c 7fe0a0 ff5f86 f05c7c ffc94a', stone: '35c8e8' },
  6: { is: 'cloth', dyed: 'cloth', paper: 'f3dfb2 f0dcb0 f6e2b4', cloth: 'c9a56a e0952e e06a34 4a8f52', glaze: 'ffb82e d8432f Cylinder1c9a98', wood: 'f0c078 b8662c f0b24e' },
  7: { is: 'plaster', dyed: 'plaster', stone: 'a9bcb4 9fb3ac', wood: 'd8a45c f0d49a 8a6470 8a5650 9a5f3c c99a5c', leaf: '2e9a94' },
  8: { is: 'plaster', dyed: 'sweet', dull: 'soft', hues: false, wood: PAD + ' 7a4526 b5512f 8a5231', snow: 'f1f4ff dfe4ff d5dcff', sweet: '9d7df4 62dfc0 55b4fa 6cc4ff 8fd0ff', leaf: '2b9a86 37b096 1f8f78 279d83 2fae90 3abf9c', cloth: 'd9262c b01c2a e4463c', stone: 'c9dcff d9a487 ffe9d6 f7c6ae fff3e6' },
  9: { is: 'sand', dyed: 'sand', sand: 'f9bd7d ffcb8c ffc584', soft: 'ffab78 f596a0 ffc286', cloth: 'dc1f78 18b0aa 2350b0 ffa21c 18b8b0 ffa51f e0237f', plaster: 'fff0d8 16aeac 6fdcd2 7a3b52' },
  10: { is: 'plaster', dyed: 'rock', hues: false, wood: PAD, leaf: '57d68a 2fbf8a 1f9f94' },
  11: { is: 'plaster', dyed: 'plaster', dull: 'soft', hues: false, wood: PAD + ' d9a070 b98352 b5672f c97f3e 9c4a3a', leaf: '45d3aa 6fd455 35b36a 3aa646', sweet: 'ff4f5e ff9a2e ffdb3d 4fd07a 3fb2ff 9a6cf5 ffc648 ffbf2e' },
  12: { is: 'plaster', dyed: 'leaf', soft: '9468e0 4a96b8', wood: '7a3a94 7a3fa4 8a70e0 6a55d8 9250bc', cloth: 'e03488 27b3a9', leaf: '3f98a4 dc68bc 3cc2ba 5c80ea', sweet: 'ff8a24 ff9d30 ff7a1c' },
  13: { is: 'sweet', dyed: 'sweet', hues: false, wood: PAD, biscuit: 'eda95e', soft: '8fe2c4 ffabcb d2b8ff aae4ff ffc8ae' },
  14: { is: 'sweet', dyed: 'sweet', hues: false, wood: PAD + ' c98a5a f3cf98', cloth: 'e0a468', round: 'cloth' }
};
const U = { uGrA: { value: null }, uGrB: { value: null }, uGrK: { value: [] } }, tune = () => { U.uGrK.value = []; for (const n of NAME) { const k = KINDS[n]; U.uGrK.value.push(new T.Vector4(...k.a), new T.Vector4(...k.b), new T.Vector4(...k.c, 0, 0)); } }; tune();
const hall = HALLS[window.PART ? PART.n : 0] || { is: 'plaster', dyed: 'plaster' }, own = {}; for (const n in hall) if (ID[n] !== undefined) for (const c of hall[n].split(' ')) own[c] = n;

const q = {}, cc = new T.Color(), hue = (r, g, b) => { cc.setRGB(r, g, b).getHSL(q, T.SRGBColorSpace); return q.h * 360; };
function byHue(r, g, b) { if (hall.hues === false) return hall.is; const h = hue(r, g, b); return q.s > .25 && h > 13 && h < 42 && q.l < .69 ? 'wood' : q.s > .18 && h > 72 && h < 172 ? 'leaf' : hall.is; }
function byDye(r, g, b) { const h = hue(r, g, b); return q.s > .18 && h > 65 && h < 172 && hall.hues !== false ? 'leaf' : hall.sandy && h > 16 && h < 56 && q.l > .5 ? 'sand' : hall.dyed; }
const known = new Map(); function kindOf(m, dyed, type) { const k = m.uuid + type + dyed; let n = known.get(k); if (n === undefined) known.set(k, n = findKind(m, dyed, type)); return n; }
function findKind(m, dyed, type) { const d = m.userData.grain; if (d) return d; if (dyed && m.roughness >= 1 && hall.dull) return hall.dull; const h = m.color.getHexString(), n = own[type.slice(0, -8) + h] || own[h]; if (n) return n === 'cloth' && /Sph|Lat|Tor|Con/.test(type) ? hall.round || 'glaze' : n; return m.metalness > .3 ? 'metal' : m.roughness <= .4 ? 'sweet' : null; }

// ---------- one piece of scenery → four numbers for every corner ----------
// x = kind * 16 + a number of the piece (0 to 15); + 2048: several kinds melt into each other here; + 1024: then y, z are the place on the unrolled skin of a round thing (1/1000 m), otherwise the direction of its fibres (yaw, pitch);
// w = how far below the flat top of the piece (1/1000 m), 65535 = no such top
let nth = 0;
function piece(o, g, mw, tint, box) {
  const m = o.material, G = o.geometry, P = G.parameters || {}, e = mw.elements, S = [0, 4, 8].map(i => Math.hypot(e[i], e[i + 1], e[i + 2])), uv = g.attributes.uv, dye = g.attributes.color, has = g.attributes.grain, no = nth++ % 16, F = 65535;
  if (has) return (out, i) => out.push(has.getX(i), has.getY(i), has.getZ(i), has.getW(i)); // the hall has asked already
  const c = m.color, sure = kindOf(m, !!dye, G.type), r = c.r * (tint ? tint.r : 1), gg = c.g * (tint ? tint.g : 1), b = c.b * (tint ? tint.b : 1), base = sure || (dye ? null : byHue(r, gg, b));
  // round and long: the skin is unrolled, nothing to see of a seam but one line at the back
  const s = (S[0] + S[1] + S[2]) / 3, off = no * .61 + 20; let roll = null;
  if (uv && G.type === 'TubeGeometry') { const L = P.path.getLength() * s, C = TAU * P.radius * s; roll = i => [uv.getY(i) * C, uv.getX(i) * L]; }
  else if (uv && G.type === 'TorusGeometry') { const L = P.arc * P.radius * s, C = TAU * P.tube * s; roll = i => [uv.getY(i) * C, uv.getX(i) * L]; }
  else if (uv && (G.type === 'CylinderGeometry' || G.type === 'ConeGeometry') && P.height * S[1] > .5 * Math.max(P.radiusTop || 0, P.radiusBottom || P.radius || 0) * S[0]) { const C = TAU * Math.max(P.radiusTop || 0, P.radiusBottom || P.radius || 0) * S[0], L = P.height * S[1], p = g.attributes.position, n = g.attributes.normal; roll = i => Math.abs(n.getY(i)) > .98 ? [p.getX(i) * S[0], p.getZ(i) * S[2]] : [uv.getX(i) * C, uv.getY(i) * L]; }
  else if (uv && G.type === 'LatheGeometry') { let R = 0, lo = 1e9, hi = -1e9; for (const a of P.points) { R = Math.max(R, a.x); lo = Math.min(lo, a.y); hi = Math.max(hi, a.y); } if ((hi - lo) * S[1] > 1.6 * R * S[0]) { const p = g.attributes.position; roll = i => [uv.getX(i) * TAU * R * S[0], p.getY(i) * S[1]]; } }
  // which way the fibres run: along the longest side
  let yaw = 0, pit = 0; if (!roll) { const bb = G.boundingBox || (G.computeBoundingBox(), G.boundingBox), d = [bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z].map((v, i) => v * S[i]), a = d[0] > d[1] && d[0] > d[2] ? 0 : d[1] > d[2] ? 1 : 2, x = e[a * 4] / S[a], y = e[a * 4 + 1] / S[a], z = e[a * 4 + 2] / S[a]; yaw = Math.round(((Math.atan2(x, z) / TAU + 1) % 1) * 65534); pit = Math.round((Math.asin(Math.max(-1, Math.min(1, y))) / Math.PI + .5) * 65534); }
  // has it a flat top?
  const top = box.max.y, high = top - box.min.y; let flat = false; if (high > .16 && !/Sph|Tub|Tor|Lat|hed/.test(G.type)) { const p = g.attributes.position; let n = 0; for (let i = 0; i < p.count; i++) if (e[1] * p.getX(i) + e[5] * p.getY(i) + e[9] * p.getZ(i) + e[13] > top - .004 && ++n > 2 && n > p.count * .24) { flat = true; break; } }
  const code = ID[base] * 16 + no;
  return (out, i, v, n, R, V, B) => {
    const k = base ? code : ID[byDye(r * dye.getX(i), gg * dye.getY(i), b * dye.getZ(i))] * 16 + no; let y = yaw, z = pit; if (roll) { const a = roll(i); y = Math.max(0, Math.min(F, Math.round((a[0] + off) * 1000))); z = Math.max(0, Math.min(F, Math.round((a[1] + off) * 1000))); }
    out.push(k + (roll ? 1024 : 0) + (base ? 0 : 2048), y, z, flat && Math.abs(n.y) < .5 ? Math.max(0, Math.min(F - 1, Math.round((top - v.y) * 1000))) : F);
  };
}
const attr = L => new T.Uint16BufferAttribute(L, 4);

// ---------- the two tiles ----------
// Mean .5 everywhere. Light falls onto them from the upper left, that is where a sun stands for most walls and floors: a feeling of relief for nothing.
function tiles(S = 256) {
  let s0 = 4242; const rnd = () => (s0 = s0 * 16807 % 2147483647) / 2147483647, N = S * S, M = S - 1;
  const lay = (nx, ny = nx) => { // seamless soft noise with nx * ny knots, about -1 … 1
    const g = Float32Array.from({ length: nx * ny }, () => rnd() * 2 - 1), F = new Float32Array(N), X = new Int32Array(S), X1 = new Int32Array(S), W = new Float32Array(S); for (let x = 0; x < S; x++) { const u = x / S * nx, i = Math.floor(u), f = u - i; X[x] = i; X1[x] = (i + 1) % nx; W[x] = f * f * (3 - 2 * f); }
    for (let y = 0, o = 0; y < S; y++) { const v = y / S * ny, j = Math.floor(v), k = v - j, w = k * k * (3 - 2 * k), a = j * nx, b = (j + 1) % ny * nx; for (let x = 0; x < S; x++, o++) { const i = X[x], l = X1[x], t = W[x], p = g[a + i] + (g[a + l] - g[a + i]) * t, r = g[b + i] + (g[b + l] - g[b + i]) * t; F[o] = p + (r - p) * w; } } return F; };
  const sum = (...L) => { const F = new Float32Array(N); for (const [f, k] of L) for (let i = 0; i < N; i++) F[i] += f[i] * k; return F; };
  const relief = (h, k, d = 1) => { const F = new Float32Array(N); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) F[y * S + x] = h[y * S + x] * (1 - k) + k * 3 * (h[y * S + x] - h[(y + d & M) * S + (x - d & M)]); return F; }; // a rise is bright towards the upper left (v grows upwards)
  const even = (F, sd, at = null) => { let m = 0, d = 0; for (const v of F) m += v; m = at === null ? m / N : at; for (const v of F) d += (v - m) ** 2; d = Math.sqrt(d / N) || 1; const k = sd / d; for (let i = 0; i < N; i++) F[i] = 127.5 + (F[i] - m) * k; return F; };
  const pack = L => { const out = new Uint8Array(N * 4); L.forEach((F, c) => { for (let i = 0; i < N; i++) out[i * 4 + c] = Math.max(0, Math.min(255, F[i])); }); const t = new T.DataTexture(out, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t; };
  const l3 = lay(3), l6 = lay(6), l13 = lay(13), l11 = lay(11), l23 = lay(23), l47 = lay(47), l128 = lay(128);
  const clouds = sum([l3, 1], [l6, .6], [l13, .35]), blot = sum([l11, 1], [l23, .55], [l47, .25]); for (let i = 0; i < N; i++) { const v = blot[i]; blot[i] = Math.tanh(v * 2.6) + v * .4; } // patches with an edge, as laid on with a brush
  // cracks: some borders between the cells of a crooked net
  const crack = new Float32Array(N), nc = 4, cx = [], cy = [], cr = []; for (let i = 0; i < nc * nc; i++) { cx.push(rnd()); cy.push(rnd()); cr.push(rnd()); }
  for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o++) {
    if (l6[o] < -.25) continue; const u = x / S * nc + l13[o] * .16 + l47[o] * .05, v = y / S * nc + l11[o] * .16 + l23[o] * .06, I = Math.floor(u), J = Math.floor(v); let a = 99, b = 99, ka = 0, kb = 0;
    for (let j = J - 1; j <= J + 1; j++) for (let i = I - 1; i <= I + 1; i++) { const k = (j + nc) % nc * nc + (i + nc) % nc, X = i + cx[k] - u, Y = j + cy[k] - v, d = X * X + Y * Y; if (d < a) { b = a; kb = ka; a = d; ka = k; } else if (d < b) { b = d; kb = k; } }
    if (cr[ka] + cr[kb] > 1.1) crack[o] = Math.max(0, 1 - (Math.sqrt(b) - Math.sqrt(a)) / (.036 + .014 * l23[o])) * Math.min(1, (l6[o] + .25) * 4);
  }
  const cut = new Float32Array(N); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) cut[y * S + x] = -crack[y * S + x] + .45 * crack[(y + 1 & M) * S + (x - 1 & M)];
  const ripple = new Float32Array(N); for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o++) { const t = y / S * 17 + l3[o] * 1.1 + l6[o] * .7 + l13[o] * .12, f = t - Math.floor(t); ripple[o] = (f < .72 ? f / .72 : (1 - f) / .28) * (1 + .5 * l6[o]) - .5; }
  U.uGrA.value = pack([even(clouds, 44), even(blot, 42), even(cut, 24, 0), even(ripple, 42)]);
  // the fine tile
  const speck = sum([l47, .5], [lay(90), .8], [l128, 1]), fib = sum([lay(10, 2), .8], [lay(26, 3), 1], [lay(58, 4), .9], [lay(120, 6), .6]), warp = lay(5, 3), wood = new Float32Array(N); // fibres run upwards (v) and sway a little
  for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o++) { const X = x + warp[o] * 9 + S, i = Math.floor(X), f = X - i, h = fib[y * S + (i & M)] * (1 - f) + fib[y * S + (i + 1 & M)] * f; wood[o] = h > .1 ? h : h * 1.5 - (h < -.9 ? .5 : 0); }
  const weave = new Float32Array(N), nt = 32, w = S / nt; for (let y = 0, o = 0; y < S; y++) for (let x = 0; x < S; x++, o++) { const i = Math.floor(x / w), j = Math.floor(y / w), fx = (x % w + .5) / w, fy = (y % w + .5) / w, up = (i + j) % 2; weave[o] = (up ? Math.sin(fx * Math.PI) * (.55 + .45 * Math.sin(fy * Math.PI)) : Math.sin(fy * Math.PI) * (.55 + .45 * Math.sin(fx * Math.PI)) * .82) + l47[o] * .14; }
  const spark = new Float32Array(N).fill(20); for (let k = 0; k < 420; k++) spark[Math.floor(rnd() * N)] = 110 + rnd() * 145;
  U.uGrB.value = pack([even(relief(speck, .5), 40), even(relief(wood, .35), 42), even(weave, 44), spark]);
}

// ---------- the shader ----------
// VERT: before main; PUT: in main, needs position and normal of the baked mesh. FRAG: before main. GRAIN_TAPS: 1 = the fine tile alone (painted looks), 2 = phones, 4 = computers (soft change between the axes).
const VERT = `
attribute vec4 grain; uniform vec4 uGrK[${NAME.length * 3}]; varying vec4 vGp; varying vec4 vGn; varying vec4 vGb;
#if GRAIN_TAPS > 1
varying vec4 vGa;
#endif
void grainPut(vec3 p, vec3 n) {
  float mixed = step(2047.5, grain.x), k = grain.x - mixed * 2048., roll = step(1023.5, k); k -= roll * 1024.; int i = int(floor(k / 16.)) * 3; float no = mod(k, 16.);
#if GRAIN_TAPS > 1
  vGa = uGrK[i];
#endif
  vGb = uGrK[i + 1]; vec4 c = uGrK[i + 2]; if (mixed > .5) c.x = 1.25; // one scale, or the pattern would be torn between them
  if (roll > .5) { p = vec3(grain.yz * .001, 0.); n = vec3(0., 0., 1.); }
  else if (vGb.y > .05 && mixed < .5) { float a = grain.y * ${(TAU / 65534).toFixed(10)}, b = (grain.z / 65534. - .5) * 3.14159265; vec3 f = vec3(sin(a) * cos(b), sin(b), cos(a) * cos(b)), s = normalize(abs(f.y) > .7 ? cross(vec3(0., 0., 1.), f) : cross(vec3(0., 1., 0.), f)), t = cross(s, f); p = vec3(dot(p, s), dot(p, f), dot(p, t)) + no * vec3(.37, .53, .71); n = vec3(dot(n, s), dot(n, f), dot(n, t)); }
  vGp = vec4(p, grain.w > 65534.5 ? 9. : grain.w * .001 / max(c.y, .01)); vGn = vec4(n, c.x);
}
`, FRAG = `
varying vec4 vGp; varying vec4 vGn; varying vec4 vGb;
#if GRAIN_TAPS > 1
varying vec4 vGa; uniform sampler2D uGrA;
#endif
 uniform sampler2D uGrB;
#define GR_BUMP .02
float grH = 0.; // how high this point stands out
vec2 grUv(vec3 a) { return a.y > .5 ? vGp.xz : a.x > .5 ? vGp.zy : vGp.xy; }
vec3 grainOf(vec3 eye) {
  vec3 n = abs(vGn.xyz) * vec3(1., 1.04, .97), one = n.y >= max(n.x, n.z) ? vec3(0., 1., 0.) : n.x >= n.z ? vec3(1., 0., 0.) : vec3(0., 0., 1.); vec2 q = grUv(one); float s = vGn.w * .588;
  vec3 rest = n * (1. - one); float n1 = dot(n, one), n2 = max(rest.x, max(rest.y, rest.z)), w = clamp((n1 - n2) / (n1 + 1e-3) * 2.2, 0., 1.);
#if GRAIN_TAPS > 1
  vec4 A = texture2D(uGrA, q * .188) - .5;
#else
  vec4 A = vec4(0.);
#endif
  vec4 B = texture2D(uGrB, q * s + .31);
#if GRAIN_TAPS > 2
  vec3 two = rest.y >= max(rest.x, rest.z) ? vec3(0., 1., 0.) : rest.x >= rest.z ? vec3(1., 0., 0.) : vec3(0., 0., 1.); vec2 r = grUv(two); float m = .5 + .5 * w;
  A = mix(texture2D(uGrA, r * .188) - .5, A, m); B = mix(texture2D(uGrB, r * s + .31), B, m); w = 1.;
#else
  w = .4 + .6 * w;
#endif
  float glit = B.a; B -= .5; vec3 c = vec3(1.);
#if GRAIN_TAPS > 1
  float big = sin(vGp.x * .53 + vGp.y * .37 + 1.2 * sin(vGp.z * .41 - vGp.y * .29)); // several metres wide: no wall is one colour, no crack comes back everywhere
  A.b *= clamp(big * 1.5 + .4, 0., 1.);
  float v = (dot(A, vGa) + vGa.x * .16 * big) * w, u = dot(B.rgb, vGb.rgb) * w; grH = (A.g * vGa.y * .5 + A.b * vGa.z + A.a * vGa.w) + u - B.r * vGb.r * .55;
  c *= 1. + v + u; float hue = (A.r * .7 - A.g * .5 + .18 * big) * (vGa.x + vGa.y) * .55 * w; c *= vec3(1. + hue, 1. + hue * .15, 1. - hue);
#else
  float u = dot(B.rgb, vGb.rgb * vec3(.35, 1., 1.)) * w; grH = u * .5; c *= 1. + u;
#endif
  c += .26 * (1. - smoothstep(0., max(.02, .05 + .08 * (B.r + A.g)), vGp.w)); // worn upper rims
  if (vGb.w > .1 && glit > .3) { // a few grains of snow throw the light back, others with every step
    vec2 cell = floor((q * s + .31) * 128.); float ph = fract(sin(dot(cell, vec2(12.98, 78.23))) * 437.58) * 6.283; vec3 e = normalize(eye - vGp.xyz);
    c += vGb.w * .9 * smoothstep(.3, .55, glit) * smoothstep(.55, 1., sin(ph + dot(e, vec3(23., 9., 19.)))) * vec3(.9, 1., 1.15);
  }
  return max(c, vec3(.3));
}
`;
// The same for three's own materials (computers, and phones with everything switched on): colour, roughness, a real bump, a gloss on sweets.
function film(m, low, then) {
  m.userData.grained = true; m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); if (then) then(sh); const def = `#define GRAIN_TAPS ${low ? 2 : 4}\n`;
    sh.vertexShader = def + VERT + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\ngrainPut(position, normal);');
    sh.fragmentShader = def + FRAG + sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb *= grainOf(cameraPosition);')
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + min(vGb.w, 0.) * .42 - grH * .5, .12, 1.);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
{ vec3 px = dFdx(vViewPosition), py = dFdy(vViewPosition), r1 = cross(py, normal), r2 = cross(normal, px); float det = dot(px, r1) * faceDirection, near = 1. - smoothstep(4., 11., length(vViewPosition));
  vec3 gr = sign(det) * (dFdx(grH) * r1 + dFdy(grH) * r2) * GR_BUMP * near; normal = normalize(abs(det) * normal + gr); }`);
  };
  const id = 'grain' + (low ? 2 : 4) + (then ? 'w' : ''); m.customProgramCacheKey = () => id; return m;
}
window.Grain = { film, KINDS, ID, NAME, U, VERT, FRAG, piece, attr, tiles, tune, hall, byHue };
})();
