// Sárkányrend – soap-bubble power-ups and Morgó's little helper, a baby dragon. Load after items.js (toolbox) and extras.js.
(() => {
'use strict';
const { S, box, cyl, cone, ball, oct, ring, lathe, tube, horn, ext, star } = window.RelicKit, PI = Math.PI, both = fn => { fn(-1); fn(1); };
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };

// Collects coloured parts into one geometry. paint(c, nx, ny, nz, x, y, z) may change the colour of a corner.
class Clay {
  constructor() { this.p = []; this.n = []; this.c = []; }
  add(color, g, p = [0, 0, 0], r = [0, 0, 0], s = 1, paint) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(...p), new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)), typeof s === 'number' ? new THREE.Vector3(s, s, s) : new THREE.Vector3(...s));
    const smooth = g.userData.smooth; if (g.index) g = g.toNonIndexed(); if (!smooth) g.computeVertexNormals(); g.applyMatrix4(m);
    const P = g.attributes.position, N = g.attributes.normal, c = new THREE.Color();
    for (let i = 0; i < P.count; i++) {
      c.set(color); if (paint) paint(c, N.getX(i), N.getY(i), N.getZ(i), P.getX(i), P.getY(i), P.getZ(i));
      this.p.push(P.getX(i), P.getY(i), P.getZ(i)); this.n.push(N.getX(i), N.getY(i), N.getZ(i)); this.c.push(c.r, c.g, c.b);
    }
    return this;
  }
  fill(g = new THREE.BufferGeometry()) { g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); return g; }
}

// ================================================================== bubbles
const KINDS = ['wing', 'hand', 'gold', 'magnet', 'lamp', 'clock'], TINT = [0x4fc0ff, 0xff9a3a, 0xffd23a, 0xff5a6a, 0xb07aff, 0x5ff0b8];
function symbols() { // six lists of corners, each about .4 m big
  let kind = 0; const all = KINDS.map(() => new Clay()), dark = new THREE.Color();
  const light = (c, x, y, z) => { const q = .8 + .24 * y + .1 * Math.abs(z) - .08 * Math.abs(x); dark.copy(c).multiplyScalar(.62); c.lerp(dark, clamp(1.08 - q, 0, 1) * .95); if (y > .55) c.lerp(dark.set(0xffffff), (y - .55) * .5); };
  const add = (c, g, p, r, s) => all[kind].add(c, g, p, r, s, light);
  // wing: a pair, spread for take-off
  const wing = (q, d) => { const h = new THREE.Shape(); h.moveTo(0, -.1); h.quadraticCurveTo(.0, .1, .1, .13); h.quadraticCurveTo(.18, .15, .235, .225); [[.262, .13, .215, .1], [.225, .035, .17, .02], [.165, -.045, .11, -.05], [.085, -.115, 0, -.1]].forEach(w => h.quadraticCurveTo(w[0] + .012, w[1], w[2], w[3])); const g = ext(h, d, .008, 4); g.scale(q, q, 1); return g; };
  both(s => { const r = [0, s > 0 ? 0 : PI, 0]; add(0x2f9ef5, wing(.86, .045), [s * .01, -.03, 0], r); add(0xe8f7ff, wing(.5, .075), [s * .018, -.012, 0], r); });
  // hand: an enormous glove
  kind = 1;
  const o = 0xff8a1e; add(o, ball(1, 12, 9), [0, -.02, 0], undefined, [.135, .125, .075]);
  [[-.098, .07, .3, .115], [-.036, .095, .1, .14], [.034, .095, -.1, .14], [.098, .065, -.32, .11]].forEach(q => { add(o, S(cyl(.04, .038, q[3], 8)), [q[0] - Math.sin(q[2]) * q[3] / 2, q[1] + q[3] / 2, 0], [0, 0, q[2]]); add(0xffb35a, ball(.043, 8, 6), [q[0] - Math.sin(q[2]) * q[3], q[1] + q[3], 0]); });
  add(o, horn([[-.09, -.06, .01], [-.17, -.02, .03], [-.205, .05, .03]], .048, .04, 5, 8)); add(0xffb35a, ball(.045, 8, 6), [-.208, .062, .03]);
  add(0xffffff, S(cyl(.105, .115, .07, 12)), [0, -.165, 0], undefined, [1, 1, .7]); add(0xff5a3a, S(cyl(.112, .114, .022, 12)), [0, -.165, 0], undefined, [1, 1, .72]);
  // gold: a star with a crown
  kind = 2;
  { const P = star(5, .205, .1), g = new THREE.BufferGeometry(), v = []; P.forEach((a, i) => { const b = P[(i + 1) % 10]; for (const s of [1, -1]) { const x = [[...a, s * .022], [...b, s * .022], [0, 0, s * .075]]; if (s < 0) x.reverse(); v.push(...x.flat()); } v.push(...a, .022, ...a, -.022, ...b, .022, ...b, .022, ...a, -.022, ...b, -.022); }); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); add(0xffca1a, g, [0, -.055, 0]); }
  add(0xff9d14, cyl(.082, .074, .045, 12), [0, .14, 0]); for (let i = 0; i < 6; i++) { const a = i * PI / 3 + PI / 6, x = Math.sin(a), z = Math.cos(a); add(0xffb52a, cone(.036, .085, 4), [x * .066, .195, z * .066]); add(i % 2 ? 0xff3a5a : 0x3fc8ff, ball(.017, 6, 4), [x * .066, .242, z * .066]); }
  // magnet: poles up
  kind = 3;
  add(0xf0283c, S(new THREE.TorusGeometry(.115, .052, 8, 12, PI)), [0, -.04, 0], [0, 0, PI]); both(s => { add(0xf0283c, S(cyl(.052, .052, .11, 9)), [s * .115, .015, 0]); add(0xeaf4ff, S(cyl(.053, .053, .065, 9)), [s * .115, .1, 0]); add(0xeaf4ff, cyl(.053, .053, .004, 9), [s * .115, .133, 0]); const z = [[0, .085], [.03, .02], [.008, .02], [.025, -.05], [-.028, .018], [-.004, .018]]; add(0xffe23a, ext(z.map(q => [q[0] * 1.1, q[1] * 1.1]), .03), [s * .125, .205, 0], [0, 0, s * -.35]); });
  // lamp: a lantern
  kind = 4;
  const v = 0x8a3ff0; add(0xffe98a, S(lathe([[.075, -.12], [.105, -.05], [.105, .03], [.07, .09]], 12))); add(0xffffff, oct(1), [0, -.02, .0], undefined, [.09, .075, .112]);
  add(v, S(cyl(.09, .115, .045, 12)), [0, -.14, 0]); add(0x6a2ad0, cyl(.118, .12, .022, 12), [0, -.17, 0]); add(v, S(lathe([[.12, .075], [.115, .095], [.05, .135], [.03, .165], [0, .17]], 12))); for (let i = 0; i < 4; i++) { const a = i * PI / 2 + PI / 4, x = Math.sin(a), z = Math.cos(a); add(v, tube([[x * .085, -.125, z * .085], [x * .115, -.01, z * .115], [x * .085, .085, z * .085]], .012, 5, 5)); }
  add(0xc89aff, ring(.05, .013, 12, 5), [0, .215, 0]);
  // clock: with two bells
  kind = 5;
  add(0x22c890, S(cyl(.165, .165, .075, 20)), [0, -.02, 0], [PI / 2, 0, 0]); both(s => { add(0x22c890, ring(.155, .024, 18, 5), [0, -.02, s * .036]); add(0xfffbe8, cyl(.14, .14, .01, 18), [0, -.02, s * .037], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) add(0x14805f, box(.016, .034, .008), [Math.sin(i * PI / 2) * .112, -.02 + Math.cos(i * PI / 2) * .112, s * .044], [0, 0, i * -PI / 2]); add(0x1a3a5a, box(.022, .1, .01), [0, .02, s * .047]); add(0xff5a5a, box(.018, .08, .01), [s * .03, -.032, s * .049], [0, 0, s * 1.25]); add(0x1a3a5a, ball(.018, 7, 5), [0, -.02, s * .047]); add(0x7af0c8, S(new THREE.SphereGeometry(.062, 10, 5, 0, 2 * PI, 0, PI / 2)), [s * .105, .13, 0], [0, 0, s * -.65]); add(0x14a070, horn([[s * .09, -.15, 0], [s * .13, -.21, 0]], .022, .015, 2, 6)); });
  add(0xffd23a, ball(.026, 7, 5), [0, .185, 0]); add(0xffd23a, cyl(.01, .01, .05, 6), [0, .155, 0]);
  return all.map(k => ({ n: k.p.length / 3, p: new Float32Array(k.p), c: new Float32Array(k.c) }));
}
function pictures() { // 2 x 2: soft glow, soap film, four-pointed sparkle, (empty)
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), rad = (x, y, r, stops) => { const a = g.createRadialGradient(x, y, 0, x, y, r); stops.forEach(q => a.addColorStop(q[0], `rgba(255,255,255,${q[1]})`)); g.fillStyle = a; };
  rad(128, 128, 126, [[0, .85], [.3, .5], [.62, .16], [1, 0]]); g.fillRect(0, 0, 256, 256);
  const film = g.getImageData(256, 0, 256, 256), px = film.data; // the film: nearly clear in the middle, rainbow at the rim
  for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = (x - 127.5) / 118, dy = (y - 127.5) / 118, d = Math.hypot(dx, dy), o = (y * 256 + x) * 4, h = Math.atan2(dy, dx) * 2 + d * 5 + .6 * Math.sin(dx * 3 - dy * 4); for (let i = 0; i < 3; i++) px[o + i] = 255 * (.79 + .21 * Math.cos(h - i * 2.094)); px[o + 3] = 255 * clamp((1 - d) * 59, 0, 1) * (.05 + .12 * d * d + .7 * Math.pow(Math.min(d, 1), 9)); }
  g.putImageData(film, 256, 0);
  g.save(); g.translate(384, 128); g.lineCap = 'round'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 13; g.beginPath(); g.arc(0, 0, 86, -2.55, -1.95); g.stroke(); g.lineWidth = 11; g.beginPath(); g.arc(0, 0, 86, -1.72, -1.66); g.stroke(); g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 92, .5, 1.05); g.stroke(); g.restore();
  g.fillStyle = '#fff'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4, r = i % 2 ? 22 : 118; g.lineTo(128 + Math.sin(a) * r, 384 + Math.cos(a) * r); } g.fill(); rad(128, 384, 70, [[0, .8], [1, 0]]); g.fillRect(58, 314, 140, 140);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function bubbles(scene) {
  const N = 6, SPARKS = 10, Q = N * (2 + SPARKS), UP = 1.2, dyn = (n, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); return a; };
  // the things inside: one mesh whose buffers are filled anew whenever a bubble comes or goes
  const forms = symbols(), room = Math.max(...forms.map(f => f.n)) * N, sg = new THREE.BufferGeometry(), sp = new THREE.BufferAttribute(new Float32Array(room * 3), 3), sc = new THREE.BufferAttribute(new Float32Array(room * 3), 3), ss = new THREE.BufferAttribute(new Float32Array(room), 1);
  sg.setAttribute('position', sp); sg.setAttribute('color', sc); sg.setAttribute('slot', ss); sg.setDrawRange(0, 0);
  const places = { value: Array.from({ length: N }, () => new THREE.Vector4()) }, turns = { value: new Float32Array(N) };
  const sm = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false, fog: false });
  sm.onBeforeCompile = sh => { sh.uniforms.places = places; sh.uniforms.turns = turns; sh.vertexShader = 'attribute float slot; uniform vec4 places[6]; uniform float turns[6];\n' + sh.vertexShader.replace('#include <project_vertex>', `
    int si = int(slot + .5); vec4 at = places[si]; float yaw = turns[si] + atan(cameraPosition.x - at.x, cameraPosition.z - at.z), cy = cos(yaw), sy = sin(yaw); vec3 q = transformed * at.w;
    vec4 mvPosition = viewMatrix * vec4(at.xyz + vec3(q.x * cy + q.z * sy, q.y, q.z * cy - q.x * sy), 1.); gl_Position = projectionMatrix * mvPosition;`); };
  sm.customProgramCacheKey = () => 'bubble-symbol';
  const things = new THREE.Mesh(sg, sm);
  const refill = () => { let o = 0; for (let i = 0; i < N; i++) if (state[i]) { const f = forms[kinds[i]]; sp.array.set(f.p, o * 3); sc.array.set(f.c, o * 3); ss.array.fill(i, o, o + f.n); o += f.n; } sg.setDrawRange(0, o); sp.needsUpdate = sc.needsUpdate = ss.needsUpdate = true; };
  // glow, soap film and sparkles: one draw call of small pictures that always face the camera
  const quad = new THREE.PlaneGeometry(1, 1), fg = new THREE.InstancedBufferGeometry(); fg.index = quad.index; fg.attributes.position = quad.attributes.position; fg.attributes.uv = quad.attributes.uv;
  const fPos = dyn(Q, 4), fTint = dyn(Q, 4), fLook = dyn(Q, 4); fg.setAttribute('iPos', fPos); fg.setAttribute('iTint', fTint); fg.setAttribute('iLook', fLook); fg.instanceCount = 0; // look: picture, towards the camera, turn, how much it only adds light
  const fm = new THREE.MeshBasicMaterial({ map: pictures(), transparent: true, premultipliedAlpha: true, depthWrite: false, toneMapped: false, fog: false });
  fm.onBeforeCompile = sh => {
    sh.vertexShader = 'attribute vec4 iPos; attribute vec4 iTint; attribute vec4 iLook; varying vec4 vTint; varying float vAdd;\n' + sh.vertexShader
      .replace('#include <uv_vertex>', '#include <uv_vertex>\n vMapUv = uv * .5 + vec2(mod(iLook.x, 2.) * .5, iLook.x < 2. ? .5 : 0.); vTint = iTint; vAdd = iLook.w;')
      .replace('#include <project_vertex>', 'float cr = cos(iLook.z), sr = sin(iLook.z); vec4 mvPosition = viewMatrix * vec4(iPos.xyz, 1.); mvPosition.xyz *= 1. - iLook.y / max(length(mvPosition.xyz), 1.); mvPosition.xy += mat2(cr, sr, -sr, cr) * transformed.xy * iPos.w * (1. - iLook.y / max(length(mvPosition.xyz), 1.)); gl_Position = projectionMatrix * mvPosition;');
    sh.fragmentShader = 'varying vec4 vTint; varying float vAdd;\n' + sh.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n diffuseColor *= vTint;').replace('#include <premultiplied_alpha_fragment>', '#include <premultiplied_alpha_fragment>\n gl_FragColor.a *= 1. - vAdd;');
  };
  fm.customProgramCacheKey = () => 'bubble-film';
  const film = new THREE.Mesh(fg, fm); film.renderOrder = 6;
  const group = new THREE.Group(); group.name = 'bubbles'; group.add(things, film); group.visible = false; group.children.forEach(m => { m.frustumCulled = false; m.castShadow = m.receiveShadow = false; }); scene.add(group);

  const state = new Uint8Array(N), kinds = new Uint8Array(N), clock = new Float32Array(N), base = new Float32Array(N), at = Array.from({ length: N }, () => new THREE.Vector3()), tint = TINT.map(c => new THREE.Color(c)), film0 = new THREE.Color(0xffffff); // state: 0 away, 1 there, 2 bursting, 3 leaving
  const dir = new Float32Array(SPARKS * 3); for (let i = 0; i < SPARKS; i++) { const y = 1 - (i + .5) / SPARKS * 2, r = Math.sqrt(1 - y * y), a = i * 2.4; dir.set([Math.cos(a) * r, y, Math.sin(a) * r], i * 3); }
  let n = 0;
  const pic = (x, y, z, size, c, alpha, look, near, turn, add) => { let o = n++ * 4; const p = fPos.array, t = fTint.array, l = fLook.array; p[o] = x; p[o + 1] = y; p[o + 2] = z; p[o + 3] = size; t[o] = c.r; t[o + 1] = c.g; t[o + 2] = c.b; t[o + 3] = alpha; l[o] = look; l[o + 1] = near; l[o + 2] = turn; l[o + 3] = add; };
  return {
    at, group,
    live(i) { return state[i] === 1; },
    show(i, kind, x, y, z) { state[i] = 1; kinds[i] = typeof kind === 'string' ? Math.max(0, KINDS.indexOf(kind)) : kind; clock[i] = 0; base[i] = y + UP; at[i].set(x, y + UP, z); group.visible = true; refill(); },
    hide(i) { if (state[i] === 1) { state[i] = 3; clock[i] = 0; } },
    pop(i) { if (state[i] === 1) { state[i] = 2; clock[i] = 0; } },
    update(dt, t) {
      if (!group.visible) return; let gone = false; n = 0;
      for (let i = 0; i < N; i++) {
        const s = state[i]; if (!s) continue; const k = clock[i] += dt, p = at[i], c = tint[kinds[i]];
        if (s === 2 && k >= .5 || s === 3 && k >= .25) { state[i] = 0; gone = true; continue; }
        if (s !== 2) p.y = base[i] + Math.sin(t * 1.7 + i * 1.9) * .07;
        const grow = s === 1 ? (k < .45 ? 1 + 2.2 * Math.pow(k / .45 - 1, 3) + 1.2 * Math.pow(k / .45 - 1, 2) : 1) : s === 3 ? 1 - k * 4 : 1, q = s === 2 ? k * 2 : 0; // with a little overshoot
        const w = 1 + Math.sin(t * 2.6 + i) * .025, th = t * 1.15 + i * 1.3, size = Math.max(0, s === 2 ? (q < .3 ? 1 + q * 1.4 : Math.max(0, 1.42 * (1 - (q - .3) / .5))) : grow);
        places.value[i].set(p.x, p.y, p.z, size * 1.16); turns.value[i] = th - .42 * Math.sin(2 * th) + q * 5; // lingers where it is easy to read
        pic(p.x, p.y, p.z, 1.75 * grow * (1 + q * .6), c, (.62 + .1 * Math.sin(t * 2.2 + i * 2)) * (1 - q), 0, -.36, 0, .72);
        if (s !== 2) pic(p.x, p.y, p.z, .76 * grow * w, film0, 1, 1, .34, Math.sin(t * .5 + i) * .35, .25);
        else if (q < .4) pic(p.x, p.y, p.z, .76 * (1 + q * 1.3), film0, 1 - q * 2.5, 1, .34, q, .25);
        if (s === 2) for (let j = 0; j < SPARKS; j++) { const d = (.22 + .62 * (1 - (1 - q) * (1 - q))) * (j % 3 ? 1 : .7), o = j * 3; pic(p.x + dir[o] * d, p.y + dir[o + 1] * d - q * q * .15, p.z + dir[o + 2] * d, (.2 + j % 3 * .07) * Math.sin(Math.min(1, q * 1.1 + .18) * PI), j % 2 ? film0 : c, 1, 2, .1, j + q * 3, .5); }
      }
      if (gone) refill(); fg.instanceCount = n; fPos.needsUpdate = fTint.needsUpdate = fLook.needsUpdate = true; if (!n) group.visible = false;
    }
  };
}

// ================================================================== the baby dragon (built 1 m high, facing +z, shown at .45 m)
function pet(scene) {
  const MINT = 0x5fdcae, DEEP = new THREE.Color(0x1f9c86), CREAM = new THREE.Color(0xfff0c4), BLUSH = new THREE.Color(0xff9c9a), AMBER = 0xffb63c, WHITE = 0xffffff, INK = 0x1c2430, SCARF = 0xe8453c;
  const skin = (c, x, y, z) => c.lerp(DEEP, .75 * ease(.25, 1, y - z * .35)); // darker along the back
  const bodyK = new Clay(), headK = new Clay(), wingK = new Clay(), sackK = new Clay();
  // body: origin at the chest
  bodyK.add(MINT, ball(1, 14, 10), [0, -.08, 0], undefined, [.215, .255, .2], (c, nx, ny, nz, x, y) => { skin(c, nx, ny, nz); c.lerp(CREAM, ease(.17, .13, Math.hypot(x, (y + .1) * .75)) * ease(0, .3, nz) * (Math.sin(y * 62) > -.72 ? 1 : .8)); });
  bodyK.add(MINT, horn([[0, -.2, -.08], [0, -.32, -.2], [0, -.36, -.36], [0, -.27, -.5], [0, -.13, -.54]], .13, .03, 9, 8), undefined, undefined, 1, (c, nx, ny, nz) => { c.lerp(DEEP, .6 * ease(.2, 1, ny - nz * .3)); });
  bodyK.add(AMBER, ext((() => { const s = new THREE.Shape(); s.moveTo(0, -.03); s.bezierCurveTo(-.13, .02, -.1, .13, 0, .21); s.bezierCurveTo(.1, .13, .13, .02, 0, -.03); return s; })(), .022, .014, 5), [0, -.13, -.54], [-.1, 0, 0]);
  both(s => {
    bodyK.add(MINT, ball(1, 8, 6), [s * .13, -.28, .06], [.3, 0, s * .15], [.082, .105, .1], skin); bodyK.add(MINT, ball(1, 7, 5), [s * .14, -.38, .12], [.5, 0, 0], [.062, .042, .09], (c, x, y, z) => c.lerp(CREAM, ease(.2, .9, z) * .8)); // legs dangle
    bodyK.add(MINT, horn([[s * .16, .02, .06], [s * .235, -.06, .12], [s * .19, -.1, .21]], .055, .042, 4, 6), undefined, undefined, 1, skin); bodyK.add(MINT, ball(.05, 7, 5), [s * .185, -.1, .225], undefined, 1, c => c.lerp(CREAM, .35));
  });
  [[.05, -.2, .8, .9], [-.07, -.225, 1.25, 1], [-.19, -.2, 1.75, .9], [-.3, -.27, 1, .75], [-.29, -.41, .2, .6]].forEach(q => bodyK.add(AMBER, cone(.045 * q[3], .12 * q[3], 6), [0, q[0], q[1]], [-q[2], 0, 0]));
  bodyK.add(SCARF, ring(.135, .05, 14, 5), [0, .15, .0], [PI / 2 + .1, 0, 0]); bodyK.add(SCARF, ext([[-.05, 0], [.05, 0], [.062, -.2], [.03, -.19], [0, -.215], [-.03, -.19], [-.062, -.2]], .025, .006), [.09, .12, .185], [.12, .35, .3]); bodyK.add(CREAM.getHex(), box(.108, .028, .042), [.133, -.012, .175], [.12, .35, .3]); bodyK.add(SCARF, ball(.05, 8, 6), [.075, .135, .18]);
  // head: origin at the neck
  const face = (c, nx, ny, nz, x, y, z) => { c.lerp(DEEP, .75 * ease(.3, 1, ny - nz * .4)); c.lerp(CREAM, .8 * ease(.1, .02, y) * ease(.1, .25, z)); c.lerp(BLUSH, .85 * ease(.085, .04, Math.hypot(Math.abs(x) - .2, y - .1, (z - .2) * .7))); };
  headK.add(MINT, ball(1, 14, 11), [0, .2, 0], undefined, [.265, .235, .235], face); headK.add(MINT, ball(1, 12, 8), [0, .1, .15], undefined, [.185, .11, .145], face); both(s => headK.add(MINT, ball(1, 7, 5), [s * .068, .155, .255], undefined, [.045, .036, .04], face));
  both(s => {
    headK.add(WHITE, ball(1, 11, 8), [s * .118, .255, .155], [-.08, s * .3, s * .08], [.088, .105, .075]); headK.add(0x2b7a5f, ball(1, 9, 6), [s * .112, .25, .2], [-.05, s * .24, 0], [.06, .075, .036]); headK.add(INK, ball(1, 9, 6), [s * .109, .25, .213], [-.05, s * .22, 0], [.043, .058, .03]);
    headK.add(WHITE, ball(.02, 6, 5), [s * .109 + .018, .28, .236]); headK.add(WHITE, ball(.01, 5, 4), [s * .109 - .016, .225, .241]);
    headK.add(DEEP.getHex(), horn([[s * .045, .375, .175], [s * .11, .4, .165], [s * .175, .378, .125]], .016, .01, 4, 5));
    headK.add(INK, ball(.011, 5, 4), [s * .068, .165, .293]);
    headK.add(0xffe6b8, horn([[s * .11, .39, -.03], [s * .15, .48, -.07], [s * .165, .55, -.15]], .042, .008, 5, 6));
    const e = ext([[0, .06], [.13, .115], [.24, .1], [.175, .04], [.185, -.02], [.1, -.03], [0, -.06]], .014, .008); headK.add(0xffa04e, e, [s * .235, .22, -.05], [0, s > 0 ? .45 : PI - .45, .12]); headK.add(DEEP.getHex(), tube([[0, .06, 0], [.13, .118, 0], [.245, .102, 0]], .017, 5, 5), [s * .235, .22, -.05], [0, s > 0 ? .45 : PI - .45, .12]);
  });
  headK.add(0x3a2030, tube([[-.085, .092, .262], [-.045, .066, .285], [0, .06, .293], [.045, .066, .285], [.085, .092, .262]], .009, 8, 4)); headK.add(WHITE, cone(.017, .04, 5), [.052, .058, .288], [PI, 0, 0]);
  [[.445, .02, .3], [.42, -.12, -.35], [.33, -.215, -.95]].forEach((q, i) => headK.add(AMBER, cone(.05 - i * .004, .13 - i * .015, 6), [0, q[0] + .02, q[1]], [q[2], 0, 0]));
  // wing: root at the origin, reaches to +x; turned by half a turn it is the other one
  { const s = new THREE.Shape(); s.moveTo(0, .07); s.quadraticCurveTo(.16, .17, .4, .1); s.quadraticCurveTo(.33, .02, .34, -.08); s.quadraticCurveTo(.26, -.05, .21, -.14); s.quadraticCurveTo(.13, -.07, 0, -.09); wingK.add(0xffa850, ext(s, .008, .006, 3), undefined, [-PI / 2, 0, 0], 1, (c, nx, ny, nz, x) => c.lerp(BLUSH, ease(.38, .05, x) * .35)); const up = q => [q[0], 0, -q[1]], bone = (a, r, r1) => wingK.add(DEEP.getHex(), horn(a.map(up), r, r1, 4, 4)); bone([[0, .06], [.16, .135], [.4, .1]], .03, .014); bone([[.1, .1], [.24, .06], [.34, -.075]], .016, .009); bone([[.05, .07], [.13, .0], [.21, -.13]], .016, .009); }
  // sack, hanging from the paws
  sackK.add(0xc98a4a, S(lathe([[0, -.33], [.12, -.31], [.17, -.2], [.13, -.09], [.05, -.03]], 10)), undefined, undefined, 1, (c, x, y) => c.multiplyScalar(.82 + .22 * y)); sackK.add(0xe0a868, S(lathe([[.045, -.035], [.095, .03], [.06, .02], [0, -.01]], 10))); sackK.add(SCARF, ring(.052, .018, 10, 5), [0, -.035, 0], [PI / 2, 0, 0]); sackK.add(0xffd23a, ext(star(5, .06, .027), .014), [0, -.2, .163], [-.05, 0, 0]);
  const M = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: 0, emissive: 0x0c2a20 }), hide = M(), mk = k => { const m = new THREE.Mesh(k.fill(), hide); m.castShadow = false; return m; };
  const group = new THREE.Group(), tilt = new THREE.Group(), body = mk(bodyK), head = mk(headK), sack = mk(sackK), wings = new THREE.InstancedMesh(wingK.fill(), hide, 2);
  group.name = 'pet'; head.position.set(0, .16, .02); sack.position.set(0, -.1, .25); wings.frustumCulled = false; wings.instanceMatrix.setUsage(THREE.DynamicDrawUsage); tilt.add(body, head, sack, wings); tilt.scale.setScalar(.45); group.add(tilt); group.visible = false; sack.visible = false; scene.add(group);

  const to = new THREE.Vector3(), aim = new THREE.Vector3(), v = new THREE.Vector3(), mt = new THREE.Matrix4(), ro = new THREE.Matrix4(); let on = false, size = 0, placed = false, how = '', yaw = 0, lean = 0, flap = 0;
  return {
    group,
    show(b) { on = !!b; if (on) { group.visible = true; if (size < .02) placed = false; } },
    goto(x, y, z) { to.set(x, y, z); if (!placed) { group.position.copy(to); group.position.y += .6; v.set(0, 0, 0); placed = true; } },
    mood(m) { how = m || ''; sack.visible = how === 'carry'; },
    update(dt, t) {
      if (!group.visible) return; dt = Math.min(dt, .05); size = clamp(size + (on ? dt * 3 : -dt * 4), 0, 1); if (!size && !on) { group.visible = false; return; }
      const point = how === 'point', carry = how === 'carry', p = group.position;
      aim.copy(to); if (point) { aim.x += Math.sin(t * 2.7) * .42; aim.z += Math.cos(t * 2.7) * .42; aim.y += .45 + Math.abs(Math.sin(t * 5.4)) * .14; } else aim.y += Math.sin(t * 2.1) * (carry ? .035 : .06);
      // a soft spring with a top speed: starts gently, brakes before the goal
      const stiff = point ? 60 : 9, damp = point ? 13 : 5.6; v.x += ((aim.x - p.x) * stiff - v.x * damp) * dt; v.y += ((aim.y - p.y) * stiff - v.y * damp) * dt; v.z += ((aim.z - p.z) * stiff - v.z * damp) * dt;
      const top = carry ? 3.6 : 5, sp = v.length(); if (sp > top) v.multiplyScalar(top / sp); p.addScaledVector(v, dt);
      const flat = Math.hypot(v.x, v.z); let d = 0; if (flat > .25) { d = Math.atan2(v.x, v.z) - yaw; d = Math.atan2(Math.sin(d), Math.cos(d)); yaw += d * (1 - Math.exp(-dt * (point ? 9 : 6))); } // turns to where it flies, keeps looking there when it stops
      lean += (Math.min(1, flat / 4) - lean) * (1 - Math.exp(-dt * 5)); flap += dt * (point ? 27 : carry ? 24 : 15 + lean * 11);
      const beat = Math.sin(flap); group.rotation.y = yaw; tilt.rotation.set(lean * .55 + (point ? .12 : 0), 0, clamp(-d * .5, -.35, .35) + Math.sin(t * 1.6) * .05 * (1 - lean)); tilt.position.y = -beat * .012; tilt.scale.setScalar(.45 * size * (2 - size));
      head.rotation.set(-lean * .45 + (point ? .45 : carry ? .12 : Math.sin(t * .9) * .06), point ? Math.sin(t * 5.4) * .18 : Math.sin(t * .7) * .28 * (1 - lean), Math.sin(t * 1.3) * .07); sack.rotation.set(-lean * .7 + Math.sin(t * 2.4) * .06, 0, Math.sin(t * 1.9) * .1); // the sack swings behind
      for (let i = 0; i < 2; i++) { const a = .28 + beat * .75; mt.makeRotationZ(i ? PI - a : a); ro.makeRotationX(.35); mt.premultiply(ro).setPosition(i ? -.1 : .1, .06, -.14); wings.setMatrixAt(i, mt); } wings.instanceMatrix.needsUpdate = true;
    }
  };
}
Object.assign(window.Extras = window.Extras || {}, { bubbles, pet });
})();
