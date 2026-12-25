// Sárkányrend – light rendering for phones. Every lit material gets a stand-in whose lighting is worked out per
// vertex: hall light, moonlight, torch glow and a sheen for metal. A pixel then costs little more than one texture read.
(() => {
'use strict';
const cam = { value: new THREE.Vector3() }, flickOne = { value: Math.PI }, twins = new Map(), glowing = [];
let on = false, sun = null, scene = null;

const P3 = PART.n >= 3, F = HALL.floors ? HALL.lite || {} : null, vec = (a, d) => { a = a || d; return `vec3(${a.map(v => (+v).toFixed(3)).join(', ')})`; }, P2 = PART.n === 2 || P3, W = HALL.hx * 2, D = HALL.hz * 2; // the garden is lit by the afternoon sun, the tower by a bright moon and golden lamps
const HEAD = `
uniform vec3 uCam; uniform float uFlick; uniform float uMetal;
varying vec3 vLit; varying vec3 vGlow;
#ifdef LITE_BAKE
attribute vec3 bake;
#endif
#ifdef LITE_FLOOR
varying vec2 vFl;
#endif
#ifdef LITE_MERGED
attribute vec4 extra;
#endif
vec3 torch(vec3 p, vec3 n, vec3 at) { vec3 d = at - p; float q = dot(d, d); return vec3(1., .34, .073) * 74. * max(dot(n, d) / sqrt(q), 0.) / (q + 1.); }
`;
const BODY = `
vec3 lp = transformed, ln = normal;
#ifdef USE_INSTANCING
lp = (instanceMatrix * vec4(lp, 1.)).xyz; ln = mat3(instanceMatrix) * ln;
#endif
lp = (modelMatrix * vec4(lp, 1.)).xyz; ln = normalize(mat3(modelMatrix) * ln);
vec3 lv = normalize(uCam - lp); if (LITE_TWO && dot(ln, lv) < 0.) ln = -ln;
${F ? `vec3 lit = mix(${vec(F.low, [.46, .40, .42])}, ${vec(F.high, [.66, .72, .92])}, ln.y * .5 + .5) * 1.4;
lit += ${vec(F.sun, [1, .88, .72])} * 1.8 * max(dot(ln, normalize(${vec(F.dir, [-.4, .8, .45])})), 0.);
` : P3 ? `vec3 lit = mix(vec3(.46, .38, .54), vec3(.68, .68, .98), ln.y * .5 + .5) * 1.4;
lit += vec3(.96, .95, 1.14) * 1.7 * max(dot(ln, vec3(.42, .87, .24)), 0.);
` : P2 ? `vec3 lit = mix(vec3(.50, .47, .34), vec3(.66, .80, .96), ln.y * .5 + .5) * 1.35;
lit += vec3(1., .82, .56) * 2.0 * max(dot(ln, vec3(-.28, .81, .51)), 0.);
` : `vec3 lit = mix(vec3(.145, .10, .066), vec3(.40, .56, .80), ln.y * .5 + .5) * 1.75;
lit += vec3(.55, .67, 1.) * 1.45 * max(dot(ln, vec3(-.28, .81, .51)), 0.);
lit += torch(lp, ln, vec3(-10.6, 4.2, 0.)) + torch(lp, ln, vec3(10.6, 4.2, 0.));
`}if (${F ? 'false' : 'true'}) { vec3 d = vec3(1.5, 7.4, ${P3 ? '-9.6' : P2 ? '-7.6' : '-3.6'}) - lp; float q = length(d); lit += vec3(1., .62, .31) * 4.2 * max(dot(ln, d / q), 0.) * smoothstep(.82, .95, dot(-d / q, normalize(vec3(-1.5, -6., -6.4)))); }
#ifdef LITE_BAKE
lit += bake * uFlick;
#else
lit += ${F ? vec(F.add, [.42, .34, .28]) : P3 ? 'vec3(.62, .46, .32)' : P2 ? 'vec3(.34, .32, .24)' : 'vec3(.55, .36, .20)'};
#endif
float metal = uMetal; vec3 glow = vec3(0.);
#ifdef LITE_MERGED
metal = extra.w; glow = extra.xyz;
#endif
lit *= .3183;
if (metal > .25) { // what a polished face would mirror: warm lamps above, dark floor below, bright windows
  vec3 r = reflect(-lv, ln);
  vec3 sky = mix(vec3(.10, .065, .04), vec3(.50, .40, .29), smoothstep(-.35, .8, r.y));
  sky += vec3(1.9, 1.4, .85) * smoothstep(.72, 1., r.y) + vec3(1.5, .75, .28) * smoothstep(.7, .99, abs(r.x)) + vec3(.5, .62, .85) * smoothstep(.82, .99, -r.z);
${P3 ? '  sky = sky * 1.05 + mix(vec3(.10, .07, .12), vec3(.20, .19, .34), smoothstep(-.2, .7, r.y));\n' : P2 ? '  sky = sky * .8 + mix(vec3(.10, .10, .06), vec3(.34, .46, .56), smoothstep(-.2, .7, r.y));\n' : ''}  lit = mix(lit, sky + lit * .22, metal);
}
vLit = lit; vGlow = glow;
#ifdef LITE_FLOOR
lit += ${P3 ? 'vec3(.05, .04, .06) + vec3(.16, .15, .34) * pow(1. - max(lv.y, 0.), 4.)' : P2 ? 'vec3(.05, .04, .02)' : 'vec3(.20, .105, .035) + vec3(.55, .30, .10) * pow(1. - max(lv.y, 0.), 4.)'}; vLit = lit;
vFl = vec2(position.x / ${W}. + .5, .5 - position.z / ${D}.);
#endif
`;

function twin(m, merged) {
  if (twins.has(m)) return twins.get(m);
  const t = new THREE.MeshBasicMaterial({ color: m.color, map: m.map, vertexColors: m.vertexColors, transparent: m.transparent, opacity: m.opacity, side: m.userData.solid ? THREE.FrontSide : m.side, alphaTest: m.alphaTest, depthWrite: m.depthWrite, polygonOffset: m.polygonOffset, polygonOffsetFactor: m.polygonOffsetFactor, polygonOffsetUnits: m.polygonOffsetUnits });
  t.color = m.color; // the same object: later changes show at once
  const floor = m.userData.floor, baked = !!m.userData.flick, emit = { value: new THREE.Color(0, 0, 0) }, two = m.side === THREE.DoubleSide && !m.userData.solid && !m.userData.leaf;
  t.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { uCam: cam, uFlick: m.userData.flick || flickOne, uMetal: { value: m.metalness > .3 ? m.metalness : 0 }, uEmit: emit });
    if (floor) sh.uniforms.floorMap = floor;
    const def = '#define LITE_TWO ' + (two ? 'true' : 'false') + '\n' + (baked ? '#define LITE_BAKE\n' : '') + (floor ? '#define LITE_FLOOR\n' : '') + (merged ? '#define LITE_MERGED\n' : '');
    sh.vertexShader = def + HEAD + sh.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n' + BODY);
    sh.fragmentShader = def + 'uniform vec3 uEmit; varying vec3 vLit; varying vec3 vGlow;\n' + (floor ? 'uniform sampler2D floorMap; varying vec2 vFl;\n' : '') + sh.fragmentShader
      .replace('#include <opaque_fragment>', (floor ? 'vec3 fl = texture2D(floorMap, vFl).rgb; outgoingLight *= fl.r * (0.62 + 0.76 * fl.b) * (0.45 + 0.55 * fl.r);\n' : '')
        + (m.emissiveMap ? 'vec3 em = uEmit * diffuseColor.rgb;\n' : 'vec3 em = uEmit;\n') + 'outgoingLight = outgoingLight * vLit + em + vGlow;\n#include <opaque_fragment>');
  };
  t.customProgramCacheKey = () => 'lite' + [two, baked, !!floor, !!merged, !!m.emissiveMap].map(Number).join('');
  t.userData.of = m; if (m.emissive) glowing.push([m, emit]);
  twins.set(m, t); return t;
}
const usable = m => m && m.isMeshStandardMaterial;
function apply() { // also called now and then, because hats and mice may appear later
  scene.traverse(o => {
    const m = o.material; if (!m || Array.isArray(m)) return;
    if (on && usable(m)) { o.material = twin(m); if (m.userData.floor || m.userData.wall) o.renderOrder = 3; } // big surfaces last: what stands before them hides them
    else if (!on && m.userData.of) { o.material = m.userData.of; if (o.material.userData.floor || o.material.userData.wall) o.renderOrder = 0; }
    if (o.userData.heavy) o.visible = !on;
  });
}
function set(v, theScene, sunLight) { scene = theScene; sun = sunLight; on = v; if (sun) sun.castShadow = !v; apply(); }
function update(camera) {
  if (!on) return; cam.value.setFromMatrixPosition(camera.matrixWorld);
  for (const [m, e] of glowing) e.value.copy(m.emissive).multiplyScalar(m.emissiveIntensity);
}

// A relic is up to five meshes in as many materials. For the light mode they become one mesh and one draw call.
let mergedMat = null;
function merge(group) {
  const parts = []; group.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(group.matrixWorld).invert(), M = new THREE.Matrix4(), NM = new THREE.Matrix3(), v = new THREE.Vector3(), c = new THREE.Color();
  group.traverse(o => { if (o.isMesh && o.visible) parts.push(o); });
  if (parts.some(o => o.isInstancedMesh || !o.material.isMeshStandardMaterial || o.material.map)) return null;
  const P = [], N = [], C = [], E = [];
  for (const o of parts) {
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = g.attributes.normal, k = g.attributes.color, m = o.material, w = m.metalness > .3 ? m.metalness : 0, glass = m.transparent ? 1.15 : 1;
    M.multiplyMatrices(inv, o.matrixWorld); NM.getNormalMatrix(M);
    const flip = M.determinant() < 0, a = new THREE.Vector3(), b = new THREE.Vector3(), d = new THREE.Vector3(), face = new THREE.Vector3();
    for (let i = 0; i < p.count; i += 3) {
      if (m.flatShading) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1).sub(a); d.fromBufferAttribute(p, i + 2).sub(a); face.crossVectors(b, d).applyMatrix3(NM).normalize(); }
      for (const j of flip ? [i, i + 2, i + 1] : [i, i + 1, i + 2]) {
        v.fromBufferAttribute(p, j).applyMatrix4(M); P.push(v.x, v.y, v.z);
        if (m.flatShading) v.copy(face); else v.fromBufferAttribute(n, j).applyMatrix3(NM).normalize(); N.push(v.x, v.y, v.z);
        c.copy(m.color); if (m.vertexColors && k) { c.r *= k.getX(j); c.g *= k.getY(j); c.b *= k.getZ(j); } C.push(c.r * glass, c.g * glass, c.b * glass);
        E.push(m.emissive.r * m.emissiveIntensity, m.emissive.g * m.emissiveIntensity, m.emissive.b * m.emissiveIntensity, w);
      }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('extra', new THREE.Float32BufferAttribute(E, 4));
  mergedMat = mergedMat || twin(new THREE.MeshStandardMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
  const mesh = new THREE.Mesh(g, mergedMat); mesh.userData.lite = true; group.add(mesh); return { mesh, parts };
}
// Coins for the light mode: a disc and its edge, nothing underneath. 6 sides are 16 triangles instead of 42.
function coin(sides) {
  const P = [], N = [], U = [], I = [], R = .165, h = .025, put = (x, y, z, nx, ny, nz) => { P.push(x, y, z); N.push(nx, ny, nz); U.push(x / .34 + .5, z / .34 + .5); };
  for (let k = 0; k < sides; k++) { const a = k / sides * Math.PI * 2; put(Math.sin(a) * R, h, Math.cos(a) * R, Math.sin(a) * .12, .99, Math.cos(a) * .12); }
  for (let k = 1; k < sides - 1; k++) I.push(0, k, k + 1);
  for (let k = 0; k < sides; k++) { const o = P.length / 3; for (const j of [k, k + 1]) { const a = j / sides * Math.PI * 2, x = Math.sin(a), z = Math.cos(a); put(x * R, h, z * R, x, 0, z); put(x * R, -h, z * R, x, 0, z); } I.push(o, o + 1, o + 2, o + 2, o + 1, o + 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
window.Lite = { coin, set, apply, update, merge, get on() { return on; } };
})();
