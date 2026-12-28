// Sárkányrend – skies made by code: worked out once at the start into a cube (one texture read a pixel, as before), sun and moon brighter than white.
// Sky.dome(n) → the sky of hall n as a mesh, or null: then the hall keeps its old painted one. Sky.env(renderer, n) → what metal mirrors there. Sky.mirror(n) → the same as four colours for lite.js.
(() => {
'use strict';
const T = THREE, C = h => new T.Color(h), LK = () => window.LOOK || 'old';
// stops: colour by height, 0 = overhead, .5 = horizon (as the painted skies had them) · sun: { c colour, r size in degrees, g wide glow, h near glow, e height if not that of the light, moon } ·
// mz: what metal mirrors from above, where the sky's own violet would make gold look like copper ·
// cum: heaps of clouds [how many, height above the horizon, how high they rise, size] with lit, shade, rim · cir: thin high clouds [amount, colour] · stars: [amount, down to which height] · way: a band of star dust
const P = {
  4: { stops: [[0, '#6a4699'], [.2, '#a45a9c'], [.33, '#e0708e'], [.42, '#ff9c78'], [.475, '#ffc98a'], [.5, '#ffe3a8'], [1, '#f7b89a']], sun: { c: '#fff0c0', gc: '#ffd090', r: 2.8, g: .6, h: .9 }, cum: { n: 0.6, lit: '#ffe2c0', shade: '#c0649a', rim: '#fff4d0', lay: [[.16, .2, 9, 54], [.4, .22, 7, 44], [.74, .13, 7, 50]] }, cir: [.8, '#ffc6b8'], stars: [.25, .22], ground: '#59b9b4', mz: '#ffc9a0' },
  7: { stops: [[0, '#14275a'], [.28, '#1f5b80'], [.42, '#3fa39f'], [.49, '#8fdcc0'], [.55, '#3f9a98'], [1, '#3f9a98']], sun: { moon: 1, c: '#fff3c8', gc: '#7fd6e0', r: 5, g: .3, h: .3 }, cum: { n: 0.45, lit: '#8fd8cc', shade: '#235a86', rim: '#fff0c0', lay: [[.6, .12, 7, 60]] }, cir: [.2, '#4fa6b4'], stars: [1.5, .42], way: .5, ground: '#2f7d5a' },
  8: { stops: [[0, '#5a5cd2'], [.22, '#8080ea'], [.34, '#b99bf0'], [.42, '#f0a3d6'], [.475, '#ffbcb4'], [.505, '#ffdcae'], [.55, '#ffd9d6'], [1, '#e8dcff']], sun: { c: '#fff2d6', gc: '#ffdcb4', r: 2.8, g: .55, h: .8 }, cum: { n: 0.55, lit: '#fff0ee', shade: '#a78ce8', rim: '#fffaf0', lay: [[.08, .09, 13, 84], [.16, .17, 7, 54], [.44, .11, 8, 66]] }, cir: [.45, '#ffe2f4'], stars: [.7, .3], ground: '#dfe4ff', mz: '#b4d6ff' },
  9: { stops: [[0, '#2a78c4'], [.2, '#53afd8'], [.33, '#9fd6d2'], [.41, '#ffe0a8'], [.47, '#ffc07a'], [.5, '#ff9f70'], [.54, '#f7a872'], [1, '#f0a060']], sun: { c: '#fff6d2', gc: '#ffe9a8', r: 2.8, g: .5, h: .9 }, cum: { n: 0.5, lit: '#fff3e0', shade: '#f0948e', rim: '#fffbe6', lay: [[.1, .09, 13, 80], [.2, .16, 6, 54], [.46, .13, 7, 60]] }, cir: [.5, '#fff0d8'], ground: '#f9bd7d' },
  11: { stops: [[0, '#1a66d8'], [.25, '#3b97f2'], [.38, '#7cc8fa'], [.45, '#c3e8fb'], [.49, '#ffe9cf'], [.53, '#ffd6d0'], [.62, '#e3cdf8'], [1, '#d0bdf6']], sun: { c: '#fff9e0', r: 2.8, g: .5, h: 1 }, cum: { n: 0.62, lit: '#ffffff', shade: '#a9b4f4', rim: '#fffbe8', lay: [[.08, .12, 12, 74], [.14, .3, 6, 40], [.5, .15, 8, 54]] }, cir: [.32, '#ffffff'], ground: '#e6d6fa' },
  12: { stops: [[0, '#282088'], [.2, '#4038bc'], [.33, '#6d49d2'], [.42, '#b468d2'], [.48, '#f08cc0'], [.515, '#ffb59a'], [1, '#7a5ac0']], sun: { moon: 2, at: [-9.5, 22, -45], c: '#fff0c0', gc: '#e8a0e8', r: 0, g: .35, h: 0 }, cum: { n: 0.55, lit: '#f2a8dc', shade: '#5a3fb4', rim: '#ffdca8', lay: [[.07, .1, 13, 80], [.14, .21, 6, 46], [.45, .13, 8, 60]] }, cir: [.28, '#a07cec'], stars: [1.1, .4], way: .7, ground: '#3f98a4', mz: '#a4b8ff' },
  13: { stops: [[0, '#3fb0dc'], [.22, '#6fcfe6'], [.36, '#a9e8e4'], [.44, '#f7e3c8'], [.5, '#ffc3cf'], [.55, '#ffd0d6'], [1, '#ffdfe4']], sun: { c: '#fff8e4', r: 2.6, g: .4, h: .8 }, cum: { n: .8, lit: '#ffe6ec', shade: '#ff8fc0', rim: '#fffaf4', lay: [[.24, .15, 11, 60], [.34, .24, 6, 40], [.62, .13, 7, 50]] }, cir: [.28, '#fff2f2'], ground: '#8fe2c4' }
};
// what stands in for the sky in the halls that have none of their own or keep the painted one: overhead, horizon, ground, sun
const Q = { 5: ['#c2d0ff', '#d79ae0', '#6a4a9a', '#ffe9c8'], 6: ['#ffe9c0', '#d9a066', '#6a3f22', '#ffe3b0'], 10: ['#c8f6ff', '#4fbbe6', '#8a6a84', '#f2fdff'], 14: ['#fff0dc', '#ffcf9e', '#a8764e', '#fff2d8'] };
const dirOf = (n, p = P[n]) => { const a = p && p.sun.at || (HALLS[n].sun || {}).at || [-8, 20, 12]; return new T.Vector3(...a).normalize(); };

const VERT = 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }';
const FRAG = `precision highp float; precision highp int;
varying vec2 q; uniform mat3 uFace; uniform highp sampler2D uT;
uniform vec4 uStop[8]; uniform vec4 uSunC, uGlowC, uGlow, uSunD; uniform vec4 uLay[3]; uniform vec3 uLit, uShade, uRim, uCirC; uniform vec4 uMix; uniform float uStyle, uWay, uSeed;
float n3(vec3 x) { x += uSeed; vec3 p = floor(x), f = x - p; f = f * f * (3. - 2. * f); vec2 r = textureLod(uT, (p.xy + vec2(37., 239.) * p.z + f.xy + .5) / 256., 0.).yx; return mix(r.x, r.y, f.z); }
vec3 lin(vec3 c) { return mix(c / 12.92, pow((c + .055) / 1.055, vec3(2.4)), step(.04045, c)); }
vec3 ramp(float v) { vec3 c = uStop[0].rgb; for (int i = 1; i < 8; i++) c = mix(c, uStop[i].rgb, clamp((v - uStop[i - 1].w) / max(uStop[i].w - uStop[i - 1].w, 1e-4), 0., 1.)); return lin(c); }
vec4 rn(vec2 c) { return texelFetch(uT, ivec2(mod(c, 256.)), 0); }
// every layer has L.z places for a cloud round the horizon; x = 0...1 round. Back: how high the cloud rises there, how high its foot is
vec2 heap(float x, vec4 L) { x *= L.z; float i = floor(x), row = floor(L.x * 90. + uSeed * 7.); vec4 r = rn(vec2(i, row)), s = rn(vec2(i, row + 50.)); if (r.x > uMix.x) return vec2(0.); float w = mix(.26, .47, r.y), f = (x - i - .5 - (r.z - .5) * (.94 - 2. * w)) / w; if (abs(f) >= 1.) return vec2(0.);
  float t = f - (s.y - .5) * .9 * (1. - f * f); return vec2(L.y * (.45 + .55 * r.y) * (.75 + .5 * r.w) * (1. - t * t) * (.8 + .2 * sin(t * 5. + s.x * 6.)), L.x + (s.z - .5) * L.y * .9); }
// heaped clouds are made of balls: g = place in cells (N of them round the horizon), H = how far the foremost ball bulges out, n = where it looks
void balls(vec2 g, float N, vec4 L, float fat, inout float H, inout vec3 n) { vec2 c0 = floor(g);
  for (int k = 0; k < 9; k++) { vec2 c = c0 + vec2(float(k % 3) - 1., float(k / 3) - 1.), cw = vec2(mod(c.x, N), c.y); vec4 r = rn(cw + vec2(floor(L.x * 37.), 101. + N)); vec2 m = c + .5 + (r.xy - .5) * .85; vec2 q = heap(m.x / N, L); float y = m.y / N * 6.28318 - q.y, in_ = q.x - y; if (y < -.3 / N || in_ < .25 / N || q.x < .26 * L.y) continue;
    float R = fat * mix(.55, 1.05, min(in_ / L.y * 2.2, 1.) * .7 + .3 * r.z); vec2 o = (g - m) / R; float z = 1. - dot(o, o); if (z <= -.2) continue; z = z > 0. ? sqrt(z) : z; float h = z * R + (r.w - .5) * .25; float w = smoothstep(-.2, .2, h - H); H = max(H, h) + .09 * (1. - abs(2. * w - 1.)); n = mix(n, vec3(o, max(z, 0.)), w); } }
vec3 look(vec3 d, vec3 b) { // b: where this spot takes its colour from (a painted look: the middle of its dab of the brush)
  float e = asin(clamp(d.y, -1., 1.)), v = .5 - e / 3.14159265; vec3 S = uSunD.xyz; float c = dot(b, S), near = max(c, 0.);
  vec3 col = ramp(v), glow = uGlowC.rgb, sunC = uSunC.rgb;
  // the light of the sun in the air: wide and warm, close and white
  col = mix(col, glow, uGlow.x * pow(near, 6.) * .55); col += glow * uGlow.y * (.35 * pow(near, 60.) + .5 * pow(near, 700.));
  if (e < -.02) return col;
  float up = smoothstep(.02, .22, e);
  // star dust and stars
  if (uMix.z > 0. && v < uMix.w + .1) { float w = 0.; if (uWay > 0.) { float b = dot(d, normalize(vec3(.55, .35, -.75))); w = exp(-b * b * 16.) * (.35 + .9 * n3(d * 4.) * n3(d * 9. + 3.)) * uWay; w *= up; col += vec3(.36, .30, .62) * w * .55; }
    vec3 g = b * 70., i = floor(g); vec3 rnd = fract(sin(vec3(dot(i, vec3(127.1, 311.7, 74.7)), dot(i, vec3(269.5, 183.3, 246.1)), dot(i, vec3(113.5, 271.9, 124.6)))) * 43758.5453); vec3 at = normalize(i + .25 + .5 * rnd); float r = length(b - at) * 512.;
    float on = step(1. - .05 * uMix.z * (1. + 2.5 * w), rnd.x); float big = pow(rnd.y, 5.); col += mix(vec3(.8, .88, 1.), vec3(1., .82, .5), step(.75, rnd.z)) * on * exp(-r * r / (.6 + 1.5 * big)) * (.5 + 1.8 * big) * smoothstep(uMix.w, uMix.w - .16, v); }
  // sun or moon
  if (uSunD.w > 0.) { float a = acos(min(c, 1.)) / uSunD.w; float disc = smoothstep(1.06, .94, a); if (uGlow.w > .5) { float m = n3((b - S) * 5. / uSunD.w + 7.) * .5 + n3((b - S) * 2. / uSunD.w + 2.) * .5; col = mix(col, sunC * (1.5 - .5 * smoothstep(.45, .62, m)) * (1. - .16 * a * a), disc); } else col = mix(col, sunC * uGlow.z, disc); }
  // thin high clouds, drawn out by the wind
  if (uMix.y > 0. && e > .02) { vec2 p = d.xz / (d.y + .22); p = mat2(.8, .6, -.6, .8) * p; float w = n3(vec3(p * .8, 2.)); vec3 z = vec3(p.x * .9 + w * 1.2, p.y * 2.5 + w * 2.6, 1.); float f = n3(z) * .5 + n3(z * vec3(1.6, 2.3, 1.) + 4.) * .28 + n3(z * vec3(3., 5.2, 1.) + 9.) * .16 + n3(z * vec3(6., 11., 1.) + 1.) * .08;
    float k = smoothstep(.5, .85, f + .28 * (w - .5)) * uMix.y * up; col = mix(col, uCirC * (1. + .5 * pow(near, 8.)), k); }
  // heaped clouds, the far ones first
  vec3 h = normalize(vec3(d.x, 1e-5, d.z)); vec3 sh = normalize(vec3(S.x, 1e-5, S.z)); vec3 east = vec3(-h.z, 0., h.x); vec2 to = normalize(vec2(dot(S, east), S.y - d.y * c) + vec2(0., .35));
  float az = atan(d.z, d.x) / 6.28318 + .5; vec3 fl = vec3(0.); bool ask = true;
  for (int i = 0; i < 3; i++) { vec4 L = uLay[i]; if (L.y <= 0. || e < L.x - L.y * .5 - .03 || e > L.x + L.y * 1.75) continue; if (heap(az, L).x + heap(az + 1.3 / L.w, L).x + heap(az - 1.3 / L.w, L).x <= 0.) continue; // no cloud near
    if (ask) { ask = false; fl = vec3(n3(d * 21.), n3(d * 21. + 9.), n3(d * 47.)) - .5; }
    vec2 me = heap(az + fl.x * .004, L); float y0 = e + fl.y * .02 - me.y, H = me.x > 0. ? min(clamp((me.x * .86 - y0) / L.y * 2.4, 0., .55), clamp(y0 / L.y * 5. + .1, 0., .55)) * smoothstep(.3, .62, me.x / L.y) : 0., N = L.w; vec3 n = normalize(vec3(0., .5, .6)); vec2 g = vec2(az, e / 6.28318) * N + fl.xy * .3 + fl.z * .1; balls(g, N, L, .95, H, n); float H1 = H; float N2 = floor(N * 2.3); vec3 n2 = n; H *= 2.3; g = vec2(az, e / 6.28318) * N2 + fl.yx * .5 + fl.z * .3; balls(g, N2, L, .85, H, n2); H /= 2.3; n = normalize(mix(n, n2, .55));
    float foot = heap(az, L).y; if (foot == 0.) foot = heap(az + .006, L).y; if (foot == 0.) foot = heap(az - .006, L).y; if (foot == 0.) foot = L.x; float flat_ = (e - foot) * N / 6.28318 + .16 + fl.x * .1; float a = smoothstep(.02, .26, H) * smoothstep(0., .3, flat_); if (a <= 0.) continue;
    float up1 = clamp((e - foot) / L.y, 0., 1.), lit = dot(n, normalize(vec3(to * .9, .55))); float t = .22 + .46 * lit + .36 * up1 + fl.z * .14;
    vec3 k = mix(uShade, uLit, smoothstep(.12, .85, t)); k = mix(k, uRim, smoothstep(.75, 1.05, t));
    k += uRim * (1. - smoothstep(.05, .45, H)) * pow(near, 7.) * .6; k = mix(k, col, .10 + .5 * smoothstep(.4, .0, up1)); k = mix(k, glow, .2 * pow(near, 5.)); col = mix(col, k, a); }
  return col;
}
// the nearest of the loose points of a lattice: the middle of a dab; w = its own chance
vec4 dab(vec3 d, vec3 k) { vec3 p = d * k, i0 = floor(p); vec4 m = vec4(9.); float o = 0.; for (int j = 0; j < 27; j++) { vec3 i = i0 + vec3(float(j % 3), float(j / 3 % 3), float(j / 9)) - 1.; vec4 r = rn(i.xy + vec2(37., 71.) * i.z); vec3 c = i + .5 + (r.xyz - .5) * .8; float q = dot(c - p, c - p); if (q < m.w) { m = vec4(c, q); o = r.w; } } return vec4(normalize(m.xyz / k), o); }
void main() { vec3 d = normalize(uFace * vec3(q, 1.)); vec3 c;
  if (uStyle < .5 || d.y < -.2) c = look(d, d);
  else if (uStyle < 1.5) { vec3 w = d + (vec3(n3(d * 26.), n3(d * 26. + 5.), n3(d * 26. + 11.)) - .5) * .035; vec4 a = dab(w, vec3(15., 34., 15.)), f = dab(w.zyx + .3, vec3(34., 70., 34.)); c = look(normalize(mix(d, a.xyz, .46)), d) * (.955 + .09 * a.w) * (.975 + .05 * f.w); } // gouache: short flat strokes
  else if (uStyle < 2.5) { vec3 w = vec3(n3(d * 13.), n3(d * 13. + 5.), n3(d * 13. + 11.)) - .5 + .5 * (vec3(n3(d * 41.), n3(d * 41. + 5.), n3(d * 41. + 11.)) - .5); c = look(normalize(d + w * .045), d); float y = n3(d * 5.) * .6 + n3(d * 11. + 2.) * .4; c *= mix(vec3(.93, .95, .97), vec3(1.05, 1.03, 1.), smoothstep(.3, .7, y)); c *= .955 + .09 * n3(d * 150.) * smoothstep(.2, .9, n3(d * 90. + 4.)) + .03; } // watercolour: washes that run, grains of pigment
  else { vec3 w = d + (vec3(n3(d * 9.), n3(d * 9. + 5.), n3(d * 9. + 11.)) - .5) * .09; vec4 a = dab(w, vec3(13., 32., 13.)); vec3 m = normalize(mix(d, a.xyz, .42)); c = look(m, d) * (.96 + .08 * a.w); c *= .965 + .07 * n3(vec3(w.xz * 30., w.y * 160.)); } // oil: long soft strokes, the hairs of the brush
  float g = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715)))) - .5; gl_FragColor = vec4(max(c + g * .004 * (.2 + sqrt(max(c, 0.))), 0.), 1.); }`;

// The colours a polished face mirrors. Half of them is candle light everywhere, so that gold stays gold, silver silver and copper copper; the other half is the hall's own.
function mirror(n) {
  const p = P[n], at = v => { let i = 1; while (i < p.stops.length - 1 && p.stops[i][0] < v) i++; const a = p.stops[i - 1], b = p.stops[i]; return C(a[1]).lerp(C(b[1]), Math.min(1, Math.max(0, (v - a[0]) / (b[0] - a[0])))); }; if (!p && !Q[n]) return null;
  const tone = (c, warm, k, l) => { c = c.clone().lerp(C(warm), k); return c.multiplyScalar(l / (.2126 * c.r + .7152 * c.g + .0722 * c.b)).toArray(); }, q = Q[n] && Q[n].map(C);
  const z = p ? p.mz ? C(p.mz) : at(.2) : q[0], h = p ? at(.45) : q[1], g = p ? C(p.ground) : q[2];
  return { high: tone(z, '#ffdcae', .55, .40), lamp: tone(z, '#ffd9a0', .55, 1.4), pane: tone(z, '#ffffff', .1, .62), low: tone(g, '#a8703c', .55, .07), wall: tone(h, '#806a50', .4, .05), hor: tone(h, '#ffc987', .45, 1.2), sun: tone(p ? C(p.sun.c) : q[3], '#ffdca8', .25, 1), dir: dirOf(n).toArray() };
}
// GLSL for lite.js: vec3 r in, vec3 sky out. Lamps left and right as in the first halls (a coin needs light and dark to shine), and a small hard sun
function mirrorGLSL(n) { const m = mirror(n); if (!m) return ''; const v = a => `vec3(${a.map(x => x.toFixed(3)).join(', ')})`;
  return `vec3 sky = mix(${v(m.low)}, ${v(m.high)}, smoothstep(-.35, .8, r.y)) + ${v(m.lamp)} * smoothstep(.72, 1., r.y) + vec3(1.5, .75, .28) * smoothstep(.7, .99, abs(r.x)) + ${v(m.pane)} * smoothstep(.82, .99, -r.z); { float s = dot(r, ${v(m.dir)}); sky += ${v(m.sun)} * (.7 * smoothstep(.75, 1., s) + 2.6 * smoothstep(.95, .995, s)); }`; }
function env(R, n) { // the same as a room for the real mirrors (three's PMREM), once
  const m = mirror(n); if (!m) return null; const s = new T.Scene(), put = (g, c, k, x = 0, y = 0, z = 0) => { const o = new T.Mesh(g, new T.MeshBasicMaterial({ color: new T.Color(...c).multiplyScalar(k), side: T.DoubleSide })); o.position.set(x, y, z); s.add(o); }, box = (...a) => new T.BoxGeometry(...a), warm = C('#ffa04a').toArray(), d = m.dir;
  put(box(20, 12, 20), m.wall, 1); put(box(9, .2, 9), m.lamp, 1.15, 0, 5.8); for (const [x, z] of [[-9.5, 0], [9.5, 2]]) put(box(.2, 4, 5), warm, 4, x, 1, z);
  put(box(5, 5, .2), m.pane, 1.7, 0, 2, -9.5); put(box(6, 3, .2), m.hor, 1, 2, 1, 9.5); put(box(20, .2, 20), m.low, 1, 0, -5.8); put(new T.SphereGeometry(.42, 12, 8), m.sun, 70, d[0] * 5, d[1] * 5, d[2] * 5);
  const g = new T.PMREMGenerator(R), t = g.fromScene(s, .012).texture; g.dispose(); s.children.forEach(o => { o.geometry.dispose(); o.material.dispose(); }); return t;
}

let tile = null; const made = {};
function noise() { // white noise; red is green moved by (37, 239), so one read gives two layers of a solid noise
  if (tile) return tile; let s = 4711; const N = 256, a = new Uint8Array(N * N), o = new Uint8Array(N * N * 4); for (let i = 0; i < a.length; i++) { s = s * 16807 % 2147483647; a[i] = s >> 11 & 255; }
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; o[i + 1] = a[y * N + x]; o[i] = a[((y + 239) % N) * N + (x + 37) % N]; o[i + 2] = a[(y * N + x) * 7 % 65521]; o[i + 3] = a[(y * N + x) * 31 % 65519]; }
  tile = new T.DataTexture(o, N, N, T.RGBAFormat); tile.wrapS = tile.wrapT = T.RepeatWrapping; tile.magFilter = tile.minFilter = T.LinearFilter; tile.needsUpdate = true; return tile;
}
const FACES = [[[0, 0, -1], [0, -1, 0], [1, 0, 0]], [[0, 0, 1], [0, -1, 0], [-1, 0, 0]], [[1, 0, 0], [0, 0, 1], [0, 1, 0]], [[1, 0, 0], [0, 0, -1], [0, -1, 0]], [[1, 0, 0], [0, -1, 0], [0, 0, 1]], [[-1, 0, 0], [0, -1, 0], [0, 0, -1]]]; // right, down and forward of a cube's faces
function paint(R, n, side, again) {
  if (made[n] && !again) return made[n]; const p = P[n], t0 = performance.now(), srgb = h => { const c = C(h).convertLinearToSRGB(); return [c.r, c.g, c.b]; }, lin = (h, k = 1) => { const c = C(h); return new T.Vector4(c.r * k, c.g * k, c.b * k, 0); }, v3 = h => { const c = C(h); return new T.Vector3(c.r, c.g, c.b); };
  const st = p.stops.map(q => new T.Vector4(...srgb(q[1]), q[0])); while (st.length < 8) st.push(st[st.length - 1].clone().setW(st[st.length - 1].w + .01)); const S = dirOf(n), lay = (p.cum ? p.cum.lay : []).map(l => new T.Vector4(l[0], l[1], l[2], l[3] || 40)); while (lay.length < 3) lay.push(new T.Vector4()); const cu = p.cum || { n: 0, lit: '#fff', shade: '#fff', rim: '#fff' };
  const m = new T.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, depthTest: false, depthWrite: false, toneMapped: false, uniforms: { uFace: { value: new T.Matrix3() }, uT: { value: noise() }, uStop: { value: st }, uSunC: { value: lin(p.sun.c) }, uGlowC: { value: lin(p.sun.gc || p.sun.c) }, uGlow: { value: new T.Vector4(p.sun.g, p.sun.h, 1.5, p.sun.moon ? 1 : 0) }, uSunD: { value: new T.Vector4(S.x, S.y, S.z, p.sun.r * Math.PI / 180) }, uLay: { value: lay }, uLit: { value: v3(cu.lit) }, uShade: { value: v3(cu.shade) }, uRim: { value: v3(cu.rim) }, uCirC: { value: v3((p.cir || [0, '#fff'])[1]) }, uMix: { value: new T.Vector4(cu.n, (p.cir || [0])[0], (p.stars || [0])[0], (p.stars || [0, 0])[1]) }, uStyle: { value: { a: 1, b: 2, c: 3 }[LK()] || 0 }, uWay: { value: p.way || 0 }, uSeed: { value: n * 3.17 } } });
  const rt = made[n] || new T.WebGLCubeRenderTarget(side, { type: T.UnsignedByteType, colorSpace: T.SRGBColorSpace, generateMipmaps: false, minFilter: T.LinearFilter, depthBuffer: false }), sc = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), old = R.getRenderTarget(), auto = R.autoClear; sc.add(new T.Mesh(new T.PlaneGeometry(2, 2), m)); sc.children[0].frustumCulled = false; R.autoClear = false;
  FACES.forEach(([r, d, f], i) => { if (i === 3) { const c = C(p.stops[p.stops.length - 1][1]), was = R.getClearColor(new T.Color()), al = R.getClearAlpha(); R.setRenderTarget(rt, i); R.setClearColor(c, 1); R.clear(true, false, false); R.setClearColor(was, al); return; } // straight down there is nothing to see
    m.uniforms.uFace.value.set(r[0], d[0], f[0], r[1], d[1], f[1], r[2], d[2], f[2]); R.setRenderTarget(rt, i); R.render(sc, cam); }); R.setRenderTarget(old); R.autoClear = auto; const g = R.properties.get(m).currentProgram, bad = !g || g.diagnostics && !g.diagnostics.runnable; m.dispose(); sc.children[0].geometry.dispose();
  if (bad) { rt.dispose(); throw new Error('no sky on this machine'); } // the old painted one takes its place
  api.ms = Math.round(performance.now() - t0); return made[n] = rt;
}
const DOME = `varying vec3 d; uniform highp samplerCube uSky; uniform vec4 uSun; uniform vec3 uSunC; uniform float uFilm;
const mat3 IB = mat3(0.64304, 0.05927, 0.00596, 0.31119, 0.93144, 0.06393, 0.04578, 0.00929, 0.93012); // undoes the film curve, so that the sky stays as it was mixed
const mat3 IA = mat3(1.76474, -0.14703, -0.03634, -0.67578, 1.16025, -0.16244, -0.08896, -0.01322, 1.19877);
void main() { vec3 c = textureCube(uSky, d).rgb;
  if (uFilm > .5) { float l = min(c.r, min(c.g, c.b)); c = clamp(IB * min(c, vec3(.96)), 0., .97); vec3 a = 1. - .983729 * c, b = .0245786 - .432951 * c, e = -.000090537 - .238081 * c; c = (-b + sqrt(max(b * b - 4. * a * e, 0.))) / (2. * a); c = max(IA * c * .6 / 1.1, 0.); if (uSun.w > 0.) { float a = acos(min(dot(normalize(d), uSun.xyz), 1.)) / uSun.w; c += uSunC * smoothstep(1.05, .6, a) * smoothstep(.55, .95, l); } }
  gl_FragColor = vec4(c, 1.);
  #include <colorspace_fragment>
}`;
let theR = null, size = 512;
function dome(n, R = theR) {
  if (!P[n] || !R) return null;
  try { const rt = paint(R, n, size); const m = new T.ShaderMaterial({ side: T.DoubleSide, depthWrite: false, toneMapped: false, fog: false, uniforms: { uSky: { value: rt.texture }, uSun: { value: new T.Vector4(...dirOf(n).toArray(), P[n].sun.r * Math.PI / 180) }, uSunC: { value: C(P[n].sun.c).multiplyScalar(P[n].sun.moon ? 1.2 : 7) }, uFilm: { value: 0 } }, vertexShader: 'varying vec3 d; void main(){ vec4 w = modelMatrix * vec4(position, 1.); d = w.xyz - cameraPosition; gl_Position = projectionMatrix * viewMatrix * w; gl_Position.z = gl_Position.w * .99999; }', fragmentShader: DOME });
    const o = new T.Mesh(new T.BoxGeometry(80, 80, 80), m); o.frustumCulled = false; o.renderOrder = 4; o.userData.sky = true; o.onBeforeRender = () => { m.uniforms.uFilm.value = window.Lite && Lite.on ? 0 : 1; }; return o;
  } catch (e) { console.warn('sky', e); return null; }
}
const api = window.Sky = { P, dome, env, mirror, mirrorGLSL, dirOf, ms: 0, init(R, S = 512) { theR = R; size = S; }, again() { for (const n in made) paint(theR, +n, 0, true); } };
})();
