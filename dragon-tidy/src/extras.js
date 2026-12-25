// Sárkányrend – cobwebs to wipe away and a thieving magpie that drops in now and then.
(() => {
'use strict';
const mesh = (g, c, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };

// ---------- cobwebs: 48 of them on shelves, pillars and walls ----------
// Each one is given by the corner it is spun out of: its place, the direction it faces, the side it spreads to (1 = to the right), its size,
// and how much it bends round a pillar. The order must stay: what has been wiped away is saved by number.
const spots = [], web = (x, y, z, face, side, size = 1, bend = 0) => { const h = .475 * size; spots.push([x + Math.cos(face) * side * h, y - h, z - Math.sin(face) * side * h, face, side, size, bend]); };
const P3 = PART.n === 3, P2 = PART.n === 2 || P3, HX = HALL.hx, W = -Math.PI / 2;
// two in every shelf, high in the outer corners of the upper compartments, where no relic reaches
if (HALL.shelfZ) for (const s of [-1, 1]) for (const z of HALL.shelfZ) for (const e of [-1, 1]) web(s * (HX - .65), 2.86, z + e * 1.585, s * W, -e * s, (e > 0) === (z > 0) ? .62 : .5);
if (P3) {
  for (const s of [-1, 1]) for (const [k, z] of [-10, -5, 0, 5, 10].entries()) { const e = k % 2 ? 1 : -1; web(s * 21.62, 2.85, z + e * .8, s * W, -e * s, .62); if (s < 0 && !z) web(-21.62, 2.85, z - e * .8, -W, -e, .62); } // from the side of a shelf to the column beside it
  for (const [x, e] of [[-13.43, 1], [-12.07, -1], [-8.93, 1], [-7.57, -1], [-4.43, 1]]) web(x, 2.6, 17.78, Math.PI, -e, .54); // from the arches behind the chests to the columns
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) for (const e of [-1, 1]) { const f = Math.atan2(-sx, -sz), mx = sx * 20.115, mz = sz * 16.175, c = Math.cos(f), n = Math.sin(f); web(mx + e * c * 2.1, 3.27, mz - e * n * 2.1, f, -e, .9); } // under the rails across the corners
} else if (P2) {
  for (const s of [-1, 1]) for (const [k, z] of [-10, -5, 0, 5, 10].entries()) { const e = k % 2 ? 1 : -1; web(s * 23.96, 2.85, z + e * .8, s * W, -e * s); } // between shelf and wall
  for (const [x, e] of [[-9, 1], [-13.4, -1], [9, -1], [13.4, 1], [-22, 1], [-17.8, -1], [22, -1], [17.8, 1]]) web(x - e * .475, 3.94, -15.95, 0, e); // under the moulding of the north wall, between the windows
  for (const [x, e] of [[10.25, 1], [14.75, -1], [-15.3, 1], [-6, -1], [5.75, 1], [20.6, -1]]) web(x - e * .475, 3.94, 15.95, Math.PI, -e); // and of the south wall
} else {
  for (const s of [-1, 1]) for (const [k, z] of [-6.75, -2.25, 2.25, 6.75].entries()) { const e = k % 2 ? 1 : -1; web(s * 15.86, 2.12, z + e * .56, s * W, -e * s, .62); } // from the side of a shelf to the pilaster
  for (const s of [-1, 1]) for (const z of [-6, 0, 6]) { web(s * (8.5 - .42), 2.3, z + s * .29, s * W, 1, .62, .53); web(s * 8.5 + .29, 3.56, z + .42, 0, -1, .62, .53); } // round the pillars, the second under the upper ring
  web(-12.84, 3.3, -11.92, 0, -1); web(-15.95, 2.85, 10.76, -W, -1, .62); web(5.54, 2.2, -11.92, 0, 1); web(12.84, 3.3, -11.92, 0, 1); // none where Morgó lies, before or after the end
  web(-12.8, 3, 11.92, Math.PI, 1, .9); web(-7.15, 3.6, 11.92, Math.PI, 1); web(7.15, 3.6, 11.92, Math.PI, -1); web(12.8, 3, 11.92, Math.PI, -1, .9);
}
function webTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.strokeStyle = 'rgba(235,240,245,.95)'; g.lineCap = 'round';
  const A = []; for (let k = 0; k < 7; k++) A.push(k / 6 * Math.PI / 2 + (k % 6 ? Math.sin(k * 5) * .05 : 0)); // spun out of the top left corner
  for (const a of A) { g.lineWidth = 2; g.beginPath(); g.moveTo(2, 2); g.lineTo(2 + Math.cos(a) * 122, 2 + Math.sin(a) * 122); g.stroke(); }
  for (let r = 18; r < 118; r += 15) { g.lineWidth = 1.6; g.beginPath(); A.forEach((a, k) => { const x = 2 + Math.cos(a) * r, y = 2 + Math.sin(a) * r; if (!k) g.moveTo(x, y); else { const m = (a + A[k - 1]) / 2, q = r * .86; g.quadraticCurveTo(2 + Math.cos(m) * q, 2 + Math.sin(m) * q, x, y); } }); g.stroke(); }
  g.fillStyle = '#2b2430'; g.beginPath(); g.arc(62, 48, 6, 0, 7); g.fill(); g.beginPath(); g.arc(70, 53, 4, 0, 7); g.fill(); g.strokeStyle = '#2b2430'; g.lineWidth = 2;
  for (let k = 0; k < 4; k++) for (const s of [-1, 1]) { g.beginPath(); g.moveTo(63, 48); g.lineTo(63 + (k - 1.5) * 6 + s * 2, 48 + s * 12); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
function webs(scene) {
  if (HALL.floors) return { count: 0, at: [], gone: [], load() { }, wipe() { }, update() { } }; // no cobwebs out here
  const g = new THREE.PlaneGeometry(.95, .95, P2 ? 1 : 4, 1), m = new THREE.InstancedMesh(g, new THREE.MeshBasicMaterial({ map: webTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .9 }), spots.length);
  if (!P2) { g.setAttribute('bend', new THREE.InstancedBufferAttribute(new Float32Array(spots.map(s => s[6])), 1)); m.material.onBeforeCompile = sh => { sh.vertexShader = 'attribute float bend;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.z -= bend * position.x * position.x;'); }; }
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  const O = new THREE.Object3D(), gone = spots.map(() => 0), going = new Map(), at = spots.map(s => new THREE.Vector3(s[0], s[1], s[2]));
  const draw = (i, k) => { const s = spots[i]; O.position.copy(at[i]); O.position.y -= (1 - k) * .5; O.rotation.set(0, s[3], (1 - k) * 1.5); O.scale.set(s[4] * s[5] * k + (k ? 0 : 1e-5), s[5] * k || 1e-5, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
  return {
    count: spots.length, at, gone,
    load(taken) { spots.forEach((_, i) => { gone[i] = taken[i] ? 1 : 0; draw(i, gone[i] ? 0 : 1); }); going.clear(); },
    wipe(i) { gone[i] = 1; going.set(i, 1); },
    update(dt) { for (const [i, k] of going) { const n = Math.max(0, k - dt * 3.5); draw(i, n); if (n) going.set(i, n); else going.delete(i); } }
  };
}

// ---------- the magpie ----------
function magpie(scene) {
  const g = new THREE.Group(), ball = new THREE.SphereGeometry(1, 12, 9), cone = new THREE.ConeGeometry(1, 1, 7), black = 0x1b2230, white = 0xf6f3ea, blue = 0x2f6fd0;
  g.add(mesh(ball, black, 0, .24, 0, .13, .12, .2), mesh(ball, white, 0, .2, .05, .118, .1, .14), mesh(ball, black, 0, .4, .15, .085, .085, .09));
  const beak = mesh(cone, 0x39404d, 0, .39, .265, .026, .1, .026); beak.rotation.x = Math.PI / 2; g.add(beak);
  for (const s of [-1, 1]) g.add(mesh(ball, 0xffffff, s * .055, .425, .195, .025, .025, .02), mesh(ball, 0x111111, s * .06, .425, .212, .013, .013, .01), mesh(ball, 0xd98a3a, s * .05, .06, .02, .012, .07, .012));
  const tail = mesh(ball, blue, 0, .24, -.3, .045, .018, .2); tail.rotation.x = .25; g.add(tail);
  const loot = mesh(new THREE.CylinderGeometry(1, 1, .2, 12), 0xffc02e, 0, .37, .34, .07, .07, .07); loot.rotation.x = 1.2; g.add(loot);
  const wings = [-1, 1].map(s => { const w = new THREE.Group(); w.position.set(s * .1, .3, 0); w.add(mesh(ball, blue, s * .14, 0, -.02, .16, .016, .1), mesh(ball, white, s * .27, 0, -.02, .07, .012, .07)); g.add(w); return [w, s]; });
  g.visible = false; g.scale.setScalar(1.35); scene.add(g);
  let state = '', t = 0; const from = new THREE.Vector3(), to = new THREE.Vector3(), hop = { a: 0 };
  return {
    g, get here() { return state === 'sit'; }, get busy() { return !!state; }, center: new THREE.Vector3(),
    come(x, y, z) { to.set(x, y, z); from.set(x > 0 ? 9 : -9, 6.5, -9); g.position.copy(from); g.visible = true; loot.visible = true; state = 'in'; t = 0; },
    leave(dropped) { if (state === 'out' || !state) return; from.copy(g.position); to.set(from.x > 0 ? 9 : -9, 7, from.z > 0 ? 9 : -9); loot.visible = !dropped; state = 'out'; t = 0; },
    update(dt, time) {
      if (!state) return ''; t += dt; let news = '';
      if (state === 'sit') {
        hop.a = Math.max(0, hop.a - dt * 3); if (Math.random() < dt * .9) hop.a = 1;
        g.position.y = to.y + Math.sin(hop.a * Math.PI) * .12; g.rotation.set(Math.sin(time * 5) > .7 ? .5 : 0, g.rotation.y + (hop.a > .5 ? dt * 2.5 : 0), 0);
        wings.forEach(([w, s]) => { w.rotation.set(0, s * 1.25, s * -.35); });
        if (t > 16) { this.leave(false); news = 'gone'; }
      } else {
        const T = state === 'in' ? 2.4 : 1.9, k = Math.min(1, t / T), e = state === 'in' ? 1 - (1 - k) ** 2 : k * k;
        g.position.lerpVectors(from, to, e); g.position.y += Math.sin(k * Math.PI) * .5; g.rotation.set(state === 'in' ? .1 : -.25, Math.atan2(to.x - from.x, to.z - from.z), 0);
        wings.forEach(([w, s]) => { w.rotation.set(0, 0, s * Math.sin(time * 26) * .9); });
        if (k === 1) { if (state === 'in') { state = 'sit'; t = 0; news = 'landed'; } else { state = ''; g.visible = false; } }
      }
      this.center.copy(g.position); this.center.y += .35; return news;
    }
  };
}
window.Extras = { webs, magpie };
})();
