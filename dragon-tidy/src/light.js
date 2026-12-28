// Sárkányrend – light that is worked out once and then costs next to nothing: the sun's soft shadows for every look and every phone,
// and a small tile of noise for bare surfaces. Used by the light materials (lite.js), the film look (fx.js) and the skies (sky.js).
(() => {
'use strict';
const T = THREE, V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
let R = null, scene = null, sun = null, ready = false, level = 0, noise = null;
const U = { uSunMap: { value: null }, uSunDepth: { value: null }, uSunMat: { value: new T.Matrix4() }, uSunDir: { value: V(0, 1, 0) }, uSunTint: { value: new T.Color(.6, .62, .7) }, uSunR: { value: new T.Vector2(.02, .02) }, uSunSpan: { value: 100 }, uSunTexel: { value: 1 / 1024 }, uSunMode: { value: 0 }, uSunOn: { value: 0 }, uNoise: { value: null } };

// GLSL. sunVis(q): 0 in the shade … 1 in the sun, q = uSunMat * world position (0…1). #define SUN_TAPS says how many looks at the map: 1, 4, 13 or 40.
// 40 means: first look for what stands in the way and how far it is, then blur: sharp at the foot of a thing, softer the farther its shadow falls.
// uSunR: one metre on the map, so that a shadow is equally soft in every hall; uSunSpan: the depth of the map in metres.
const GLSL = `
uniform highp sampler2DShadow uSunMap; uniform highp vec2 uSunR; uniform float uSunTexel, uSunOn;
float sunTap(highp vec3 q, vec2 o) { return texture(uSunMap, vec3(q.xy + o * uSunR, q.z)); }
float sunEdge(highp vec3 q) { vec2 e = min(q.xy, 1. - q.xy); return uSunOn < .5 || q.z > .999 ? 0. : clamp(min(e.x, e.y) * 40. - .1, 0., 1.); }
float sunSoft4(highp vec3 q) { return (sunTap(q, vec2(-.03, -.084)) + sunTap(q, vec2(.084, -.03)) + sunTap(q, vec2(.03, .084)) + sunTap(q, vec2(-.084, .03))) * .25; }
float sunSoft13(highp vec3 q) { float s = sunTap(q, vec2(0.)); for (int i = 0; i < 12; i++) { float a = float(i) * 2.39996, r = .15 * sqrt((float(i) + .8) / 12.); s += sunTap(q, vec2(cos(a), sin(a)) * r); } return s / 13.; }
#if SUN_TAPS > 20
uniform highp sampler2D uSunDepth; uniform float uSunSpan;
float sunSoftFar(highp vec3 q) { // a flat face is no obstacle to itself: k is how its depth changes across the map
  highp vec3 dx = dFdx(q), dy = dFdy(q); highp float det = dx.x * dy.y - dx.y * dy.x; vec2 k = vec2(0.);
  if (abs(det) > 1e-13) k = clamp(vec2(dy.y * dx.z - dx.y * dy.z, dx.x * dy.z - dy.x * dx.z) / det * uSunR * uSunSpan, -2.5, 2.5);
  float n = 0., d = 0.; for (int i = 0; i < 16; i++) { float a = float(i) * 2.39996, r = .24 * sqrt((float(i) + .5) / 16.); vec2 o = vec2(cos(a), sin(a)) * r; highp float g = (q.z - texture(uSunDepth, q.xy + o * uSunR).r) * uSunSpan + dot(k, o); if (g > .05) { n += 1.; d += g; } }
  if (n < .5) return 1.; float w = clamp(.025 + d / n * .024, .04, .2), s = 0.;
  for (int i = 0; i < 24; i++) { float a = float(i) * 2.39996 + 1., r = w * sqrt((float(i) + .5) / 24.); vec2 o = vec2(cos(a), sin(a)) * r; s += sunTap(q + vec3(0., 0., dot(k, o) / uSunSpan), o); } return s / 24.;
}
#endif
float sunVis(highp vec3 q) {
#if SUN_TAPS > 20
  float s = sunSoftFar(q);
#elif SUN_TAPS > 4
  float s = sunSoft13(q);
#elif SUN_TAPS > 1
  float s = sunSoft4(q);
#else
  float s = sunTap(q, vec2(0.));
#endif
  return mix(1., s, sunEdge(q));
}
`;

// The film look has three's own materials. Their sun gets the same shadows: a few lines in three's shader, and the uniforms in every material.
// The number of looks is a uniform there (uSunMode), so that another graphics level does not build all shaders anew.
function patch() {
  const C = T.ShaderChunk, at = 'getDirectionalLightInfo( directionalLight, directLight );'; if (!C.lights_fragment_begin.includes(at) || !C.lights_pars_begin.includes('receiveShadow')) return false;
  const std = u => u === T.ShaderLib.standard.uniforms || u === T.ShaderLib.physical.uniforms, clone = T.UniformsUtils.clone; T.UniformsUtils.clone = u => { const r = clone(u); return std(u) ? Object.assign(r, U) : r; };
  C.lights_pars_begin += `
#ifdef STANDARD
#define SUN_TAPS 40
uniform mat4 uSunMat; uniform vec3 uSunDir, uSunTint; uniform int uSunMode;
${GLSL}
float sunFace = 0., sunHere = 1.;
float sunLit(vec3 n) { // n: the face, in the camera's space
  vec3 w = (vec4(n, 0.) * viewMatrix).xyz; float nd = dot(w, uSunDir); highp vec3 q = (uSunMat * vec4(cameraPosition + (vec4(-vViewPosition, 0.) * viewMatrix).xyz + w * (.03 + .09 * sqrt(max(0., 1. - nd * nd))) + uSunDir * .02, 1.)).xyz;
  sunFace = smoothstep(-.05, .4, nd) * mix(.4, 1., clamp(w.y * 1.4, 0., 1.)); if (uSunMode == 0 || !receiveShadow) return 1.; return sunHere = mix(1., uSunMode > 2 ? sunSoftFar(q) : uSunMode > 1 ? sunSoft13(q) : sunSoft4(q), sunEdge(q));
}
#endif
`;
  C.lights_fragment_begin = C.lights_fragment_begin.replace(at, at + `
#if defined( STANDARD ) && UNROLLED_LOOP_INDEX == 0
directLight.color *= sunLit( nonPerturbedNormal );
#endif`);
  C.lights_fragment_end += `
#ifdef STANDARD
{ vec3 k = mix(vec3(1.), uSunTint, (1. - sunHere) * sunFace); reflectedLight.indirectDiffuse *= k; reflectedLight.indirectSpecular *= k; } // less of the sky reaches a shaded place, and what does has its colour
#endif`;
  return true;
}

// A tile of noise without a seam: r = broad clouds, g = medium blotches, b = fine grain, a = fibres. Mean .5 everywhere.
function noiseTile(S = 256) {
  let s0 = 90210; const rnd = () => (s0 = s0 * 16807 % 2147483647) / 2147483647, lay = (n, sx = 1, sy = 1) => { const w = n * sx, h = n * sy, g = Float32Array.from({ length: w * h }, rnd); return (x, y) => { const u = x / S * w, v = y / S * h, i = Math.floor(u), j = Math.floor(v), f = u - i, k = v - j, a = f * f * (3 - 2 * f), b = k * k * (3 - 2 * k), at = (p, q) => g[(q % h) * w + p % w]; return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b; }; };
  const sum = L => (x, y) => { let v = 0, t = 0; for (const [f, k] of L) { v += f(x, y) * k; t += k; } return v / t; };
  const ch = [sum([[lay(3), 1], [lay(6), .55], [lay(13), .3], [lay(27), .16]]), sum([[lay(11), 1], [lay(23), .6], [lay(47), .35]]), sum([[lay(64), 1], [lay(128), .8]]), sum([[lay(4, 1, 24), 1], [lay(9, 1, 14), .7], [lay(17, 1, 7), .4]])];
  const out = new Uint8Array(S * S * 4), F = new Float32Array(S * S); ch.forEach((f, c) => { let m = 0, d = 0; for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) m += F[i] = f(x, y); m /= S * S; for (const v of F) d += (v - m) ** 2; d = Math.sqrt(d / (S * S)); for (let i = 0; i < F.length; i++) out[i * 4 + c] = Math.max(0, Math.min(255, 127.5 + (F[i] - m) / d * 42)); });
  const t = new T.DataTexture(out, S, S, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true; return t;
}

// Does this device take the shader at all? Asked once, in the small: if not, everything stays as it was without this file.
function takes() {
  const gl = R.getContext(), p = gl.createProgram(), add = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, '#version 300 es\nprecision highp float; precision highp int;\n' + s); gl.compileShader(o); gl.attachShader(p, o); return o; };
  const l = [add(gl.VERTEX_SHADER, 'in vec3 p; out highp vec3 q; void main() { q = p; gl_Position = vec4(p, 1.); }'), add(gl.FRAGMENT_SHADER, '#define SUN_TAPS 40\n' + GLSL + 'in highp vec3 q; out vec4 c; void main() { c = vec4(sunVis(q) + sunSoft13(q) + sunSoft4(q)); }')]; gl.linkProgram(p); const ok = gl.getProgramParameter(p, gl.LINK_STATUS); l.forEach(o => gl.deleteShader(o)); gl.deleteProgram(p); return !!ok || gl.isContextLost();
}
function init(renderer, theScene, sunLight) {
  R = renderer; scene = theScene; sun = sunLight; U.uNoise.value = noise = noiseTile(); if (window.Grain && window.HALL && HALL.floors) Grain.tiles();
  try { if (!R.capabilities.isWebGL2) return; const d = new T.DepthTexture(1, 1, T.UnsignedIntType); d.compareFunction = T.LessEqualCompare; none = U.uSunMap.value = d; ready = takes() && patch();
    // the shade has the colour of the sky
    const h = scene.children.find(o => o.isHemisphereLight), c = h ? h.color : new T.Color(.8, .85, 1), m = Math.max(c.r, c.g, c.b) || 1; U.uSunTint.value.setRGB(1, 1, 1).lerp(new T.Color(c.r / m, c.g / m, c.b / m), .75).multiplyScalar(HALL.floors ? .77 : .95); } catch (e) { ready = false; }
}

// ---------- the map ----------
// Three pictures of depth: `still` holds what stands still and is drawn once; `map` is a copy of it with the heaps and whatever moves on top; `rough`, small and
// readable as plain numbers, is there for the softest shadows only.
let still = null, map = null, rough = null, none = null, cam = null, stage = null, all = true, again = true, wait = 0, scanIn = 0, tick = 0, before = 0;
function target(S, compare) {
  const t = new T.WebGLRenderTarget(S, S, { format: T.RedFormat, depthBuffer: true, stencilBuffer: false, generateMipmaps: false, minFilter: T.NearestFilter, magFilter: T.NearestFilter }), d = t.depthTexture = new T.DepthTexture(S, S, T.UnsignedIntType);
  if (compare) d.compareFunction = T.LessEqualCompare; d.minFilter = d.magFilter = compare ? T.LinearFilter : T.NearestFilter; return t;
}
const drop = t => { if (t) { t.depthTexture.dispose(); t.dispose(); } return null; };
// q: 0 = no shadows, 1 = phones, 2 = computers, 3 = computers, sharp at the foot and soft far away
function set(q) {
  level = ready ? q : 0; U.uSunOn.value = 0; U.uSunMode.value = 0; if (!level) { still = drop(still); map = drop(map); rough = drop(rough); U.uSunMap.value = none; U.uSunDepth.value = null; return; }
  const S = level > 1 ? 2048 : 1024; if (!map || map.width !== S) { drop(still); drop(map); still = target(S); map = target(S, true); U.uSunMap.value = map.depthTexture; U.uSunTexel.value = 1 / S; }
  if (level > 2) { rough = rough || target(1024); U.uSunDepth.value = rough.depthTexture; } else { rough = drop(rough); U.uSunDepth.value = null; } all = true;
}

// Who casts a shadow. Things of the halls say so themselves (castShadow); small solid things that do not are asked for here, everywhere the same.
const box = new T.Box3(), siz = V(); let recs = new Map(), statics = [], movers = [];
const shadeMat = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, fog: false, toneMapped: false }), leafMats = new Map();
function solid(o, live) {
  let m = Array.isArray(o.material) ? o.material[0] : o.material; if (!m || !o.geometry || !o.geometry.attributes.position || o.userData.nocast) return false; m = m.userData.of || m;
  if (!m.isMeshStandardMaterial || m.userData.coin || m.side === T.BackSide || m.blending !== T.NormalBlending || m.opacity < .9 || m.transparent && !m.alphaTest) return false;
  if (o.castShadow) return true; if (m.emissiveIntensity * Math.max(m.emissive.r, m.emissive.g, m.emissive.b) > .8) return false;
  if (o.isInstancedMesh) return live; const g = o.geometry; if (!g.boundingBox) g.computeBoundingBox(); box.copy(g.boundingBox).applyMatrix4(o.matrixWorld).getSize(siz); return Math.max(siz.x, siz.y, siz.z) < 9;
}
const skin = o => { const m = o.material.userData && o.material.userData.of || o.material; if (!m.alphaTest || !m.map) return shadeMat; let q = leafMats.get(m); if (!q) leafMats.set(m, q = new T.MeshBasicMaterial({ colorWrite: false, side: T.DoubleSide, fog: false, toneMapped: false, map: m.map, alphaTest: m.alphaTest })); return q; };
// A double for the map: it shares everything with the thing itself, but wears the plain material and has no children.
const twin = o => { const p = Object.create(o, { children: { value: [] }, material: { value: skin(o), writable: true }, layers: { value: new T.Layers() }, visible: { value: true, writable: true }, frustumCulled: { value: false }, castShadow: { value: false }, renderOrder: { value: 0 }, onBeforeRender: { value() { } }, onAfterRender: { value() { } }, modelViewMatrix: { value: new T.Matrix4() }, normalMatrix: { value: new T.Matrix3() } }); return p; };
const relicOf = new Set();
const shown = r => { for (const p of r.chain) if (!p.visible) return false; let p = r.o; while (p.parent) { p = p.parent; if (p.isCamera) return false; } return p === scene; }, inPlace = r => { const e = r.o.matrixWorld.elements; return !r.o.isInstancedMesh && Math.hypot(e[12] - r.at[0], e[13] - r.at[1], e[14] - r.at[2]) < .15; };
function scan(first) { // first: everything counts as standing still until it moves
  const seen = new Map(), kit = window.Game && Game.room && Game.room.kit, live0 = kit && kit.live;
  const walk = (o, chain, live, free) => { // free: a step of detail; which one is shown depends on the eye, not on the sun
    if (o.isCamera || o.name === 'bubbles') return; if (o === live0) live = true; const c = free || relicOf.has(o) ? [] : chain.concat(o); if (free) c.push(...chain);
    if (o.isMesh && solid(o, live)) { let r = recs.get(o); if (!r || first) r = { o, p: twin(o), m: o.matrixWorld.elements.slice(), at: o.matrixWorld.elements.slice(12, 15), g: o.geometry, v: o.isInstancedMesh ? o.instanceMatrix.version : 0, n: o.isInstancedMesh ? o.count : 0, still: 9, mover: !first, on: false, tris: (o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1) }; if (r.chain) r.chain = c; else { r.chain = c; r.on = first && shown(r); } seen.set(o, r); }
    if (o.isLOD) { const l = o.levels, k = l[Math.min(level > 1 ? 0 : 1, l.length - 1)]; if (k) walk(k.object, c, live, true); return; }
    for (const k of o.children) walk(k, c, live);
  };
  scene.updateMatrixWorld(); for (const k of scene.children) walk(k, [], false);
  for (const [o, r] of recs) if (!seen.has(o)) { if (!r.mover) all = all || true; else again = true; } for (const o of seen.keys()) if (!recs.has(o) && !first) again = true;
  recs = seen; sort();
}
const sort = () => { statics = []; movers = []; for (const r of recs.values()) (r.mover ? movers : statics).push(r); };
// Has it moved since the last look? What moves leaves the still picture for good.
function watch(l, dt) {
  let left = false; for (const r of l) {
    const e = r.o.matrixWorld.elements, on = shown(r), v = r.o.isInstancedMesh ? r.o.instanceMatrix.version : 0, n = r.o.isInstancedMesh ? r.o.count : 0; let d = on !== r.on || v !== r.v || n !== r.n || r.g !== r.o.geometry;
    if (!d && on) for (let i = 0; i < 16; i++) if (Math.abs(e[i] - r.m[i]) > .002) { d = true; break; }
    if (!d) { if (r.still < 1) { r.still += dt; if (r.still >= .3) { r.still = 9; again = true; } } continue; } // it has come to rest
    if (!r.mover) { if (on === r.on && r.tris > 45000) { r.v = v; r.m = e.slice(); continue; } r.mover = left = true; if (r.on) all = true; } // a whole forest that sways keeps the shadow it has
    r.on = on; r.v = v; r.n = n; r.g = r.o.geometry; r.m = e.slice(); r.still = 0; if (level > 1 ? on || r.drawn : r.drawn && !inPlace(r)) again = true;
  } if (left) sort();
}
// The sun's camera looks at the floors only, turned so that the hall fills the map.
const B = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
let ground = null;
function places() { // the outer points of everything one can stand on, and a room's height above
  const H = HALL, P = [], add = (x, y, z) => { for (const h of [0, 1]) P.push(V(x, y + (h ? 3.6 : -.2), z)); };
  if (!H.floors) for (const x of [-H.hx, H.hx]) for (const z of [-H.hz, H.hz]) add(x, 0, z);
  else for (const f of H.floors) for (let x = -H.hx; x <= H.hx; x += 1) { let a = null, b = null; for (let z = -H.hz; z <= H.hz; z += .5) if (f.y(x, z) !== null) { if (a === null) a = z; b = z; } if (a !== null) { add(x, f.y(x, a), a - .6); add(x, f.y(x, b), b + .6); } }
  return P;
}
function aim() {
  ground = ground || places(); cam = cam || new T.OrthographicCamera(); const L = V().subVectors(sun.position, sun.target.position).normalize(), X = V(), Y = V(), P = ground; let best = 1e9, F = null;
  const a = V(0, 1, 0).cross(L).normalize(), b = V().crossVectors(L, a);
  for (let k = 0; k < 30; k++) { const w = k / 30 * Math.PI / 2; X.copy(a).multiplyScalar(Math.cos(w)).addScaledVector(b, Math.sin(w)); Y.crossVectors(L, X); let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, z0 = 1e9; for (const p of P) { const x = p.dot(X), y = p.dot(Y), z = p.dot(L); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); z0 = Math.min(z0, z); } const s = Math.max(x1 - x0, y1 - y0) ** 2 + (x1 - x0) * (y1 - y0); if (s < best) { best = s; F = [x0, x1, y0, y1, z0, X.clone(), Y.clone()]; } }
  const [x0, x1, y0, y1, z0, X1, Y1] = F, w = (x1 - x0) / 2 * 1.06, h = (y1 - y0) / 2 * 1.06, far = 90; cam.left = -w; cam.right = w; cam.top = h; cam.bottom = -h; cam.near = 0; cam.far = far; cam.updateProjectionMatrix();
  cam.position.copy(X1).multiplyScalar((x0 + x1) / 2).addScaledVector(Y1, (y0 + y1) / 2).addScaledVector(L, z0 - 4 + far); cam.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(X1, Y1, L)); cam.updateMatrixWorld(true);
  U.uSunMat.value.copy(B).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); U.uSunDir.value.copy(L); U.uSunR.value.set(.5 / w, .5 / h); U.uSunSpan.value = far;
}

// The heaps of coins: not the coins themselves, there are far too many, but one cloth laid over them, a little below their tops.
let heap = null, cloth = null;
function heaps(h) { heap = h; h.next = 0; for (const r of h.relics) relicOf.add(r.outer); }
function weave() {
  const { NX, NZ, CELL, STEP, X0, Z0, stacks, base } = heap;
  if (!cloth) {
    const g = new T.BufferGeometry(), P = new Float32Array(NX * NZ * 3); for (let j = 0, c = 0; j < NZ; j++) for (let i = 0; i < NX; i++, c++) { P[c * 3] = X0 + (i + .5) * CELL; P[c * 3 + 2] = Z0 + (j + .5) * CELL; }
    g.setAttribute('position', new T.BufferAttribute(P, 3)); let n = 0; for (const s of stacks) if (s.length) n++; g.setIndex(new T.BufferAttribute(new Uint32Array(Math.min(NX * NZ, n * 4 + 400) * 6), 1)); cloth = new T.Mesh(g, shadeMat); cloth.frustumCulled = false; cloth.matrixAutoUpdate = false;
  }
  const g = cloth.geometry, p = g.attributes.position, P = p.array, I = g.index.array; let n = 0;
  for (let c = 0; c < stacks.length; c++) { const l = stacks[c].length; P[c * 3 + 1] = l ? base[c] + Math.max(-.02, l * STEP - .13) : -1e4; }
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const c = j * NX + i, q = [c, c + 1, c + NX, c + NX + 1]; let y = 1e9, top = -1e9, k = 0; for (const e of q) if (stacks[e].length) { k++; y = Math.min(y, base[e]); top = Math.max(top, base[e]); } if (!k || top - y > .5 || n + 6 > I.length) continue;
    for (const e of q) if (!stacks[e].length && (P[e * 3 + 1] < -9e3 || P[e * 3 + 1] > y - .1)) P[e * 3 + 1] = y - .1; // it is tucked into the floor around
    I[n++] = q[0]; I[n++] = q[2]; I[n++] = q[1]; I[n++] = q[1]; I[n++] = q[2]; I[n++] = q[3];
  }
  p.needsUpdate = true; g.index.needsUpdate = true; g.setDrawRange(0, n);
}

const stat = { tris: 0, ms: 0, draws: 0, again: 0 };
function shoot(t, list, clear) { stage.children = list; R.setRenderTarget(t); if (clear) R.clear(true, true, false); R.render(stage, cam); stat.tris = R.info.render.triangles; }
function copy(from, to) { const gl = R.getContext(), fb = t => R.properties.get(t).__webglFramebuffer; R.setRenderTarget(to); R.state.bindFramebuffer(gl.READ_FRAMEBUFFER, fb(from)); R.state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, fb(to)); gl.blitFramebuffer(0, 0, from.width, from.height, 0, 0, to.width, to.height, gl.DEPTH_BUFFER_BIT, gl.NEAREST); R.state.bindFramebuffer(gl.READ_FRAMEBUFFER, null); }
function draw() {
  if (!stage) { stage = new T.Scene(); stage.matrixWorldAutoUpdate = false; } const t0 = R.getRenderTarget(), a = R.autoClear, sh = R.shadowMap.autoUpdate, was = now(); R.autoClear = false; R.shadowMap.autoUpdate = false;
  try {
    if (all) { aim(); scan(!recs.size || all === 'new'); for (const r of recs.values()) { r.on = shown(r); r.m = r.o.matrixWorld.elements.slice(); } shoot(still, statics.filter(r => r.on).map(r => r.p), true); stat.still = stat.tris; stat.draws++; }
    if (R.properties.get(map).__webglFramebuffer === undefined) R.setRenderTarget(map); if (rough && R.properties.get(rough).__webglFramebuffer === undefined) R.setRenderTarget(rough);
    copy(still, map); const l = movers.filter(r => r.drawn = r.on && r.tris < 45000 && (level > 1 || r.still > .3 || inPlace(r))).map(r => r.p); if (heap) { if (!cloth || heap.dirty && was > heap.next) { weave(); heap.dirty = false; heap.next = was + (level > 1 ? 250 : 1400); } l.push(cloth); }
    shoot(map, l, false); if (rough) copy(map, rough); stat.again++; U.uSunOn.value = 1; U.uSunMode.value = level;
    if (stat.again === 1) { const gl = R.getContext(); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE && !gl.isContextLost()) throw new Error('no depth map'); }
  } catch (e) { console.warn('Light:', e.message); ready = false; set(0);
  } finally { stage.children = []; R.setRenderTarget(t0); R.autoClear = a; R.shadowMap.autoUpdate = sh; } all = again = false; wait = level > 1 ? 0 : 1.5; stat.ms = now() - was;
}
const now = () => performance.now();
function update() { // before every frame
  if (!level) return; const t = now(), dt = Math.min(.1, (t - before) / 1000); before = t; tick++; wait -= dt; if (sun.shadow.needsUpdate) { sun.shadow.needsUpdate = false; scanIn = Math.min(scanIn, .1); }
  if ((scanIn -= dt) < 0) { scanIn = 2; scan(!recs.size); watch(statics, 0); } if (level > 1 || tick % 8 === 0) watch(movers, level > 1 ? dt : dt * 8); if (heap && heap.dirty && t > heap.next) again = true;
  if (all || again && wait <= 0 && (level > 2 || tick % 2 === 0)) draw();
}
// refresh(): something was put somewhere else or is new · refresh(true): everything anew, for example after the graphics memory was lost
window.Light = { init, set, U, GLSL, noiseTile, heaps, stat, refresh(everything) { scanIn = 0; if (everything) all = 'new'; }, touched() { if (heap) heap.dirty = true; }, update, get on() { return level; }, get ready() { return ready; }, get map() { return map; }, get sun() { return sun; }, get dir() { return V().subVectors(sun.position, sun.target.position).normalize(); }, get casters() { return { statics, movers, cloth }; } };
})();
