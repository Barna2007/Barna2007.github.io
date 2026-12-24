// Sárkányrend – cobwebs to wipe away and a thieving magpie that drops in now and then.
(() => {
'use strict';
const mesh = (g, c, x, y, z, sx, sy, sz) => { const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: c, roughness: .6 })); m.position.set(x, y, z); m.scale.set(sx, sy, sz); return m; };

// ---------- cobwebs: 48 of them on shelves, pillars and walls ----------
const spots = [];
if (window.PART && PART.n === 2) {
  for (const s of [-1, 1]) for (const z of [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5]) for (const e of [-1, 1]) spots.push([s * 23.08, 2.62, z + e * 1.38, -s * Math.PI / 2, e * s]);
  for (const s of [-1, 1]) for (const z of [-10, -5, 0, 5, 10]) spots.push([s * 23.8, 2.5, z, -s * Math.PI / 2, 1]);
  for (const s of [-1, 1]) for (const z of [-7.5, 6.5]) { spots.push([s * 9.5, 1.9, z + .3, 0, 1]); }
  for (const s of [-1, 1]) for (const z of [-10.5, 0, 9]) spots.push([s * 16.8, 1.9, z + .3, 0, s]);
  for (const x of [-21.5, -6, 5, 21]) spots.push([x, 2, 15.72, Math.PI, 1]);
} else {
for (const s of [-1, 1]) for (const z of [-9, -4.5, 0, 4.5, 9]) for (const e of [-1, 1]) spots.push([s * 15.08, 2.62, z + e * 1.38, -s * Math.PI / 2, e * s]);
for (const s of [-1, 1]) for (const z of [-6.75, -2.25, 2.25, 6.75]) spots.push([s * 15.8, 1.8, z, -s * Math.PI / 2, 1]);
for (const s of [-1, 1]) for (const z of [-6, 0, 6]) { spots.push([s * (8.5 - .62), 1.45, z, -s * Math.PI / 2, 1]); spots.push([s * 8.5, 2.1, z + .62, 0, -1]); }
for (const x of [-12, -7, 7, 12]) spots.push([x, 1.9, -11.72, 0, 1]);
for (const x of [-14.2, -7.2, 7.2, 14.2]) spots.push([x, 1.9, 11.72, Math.PI, 1]);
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
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(.95, .95), new THREE.MeshBasicMaterial({ map: webTexture(), transparent: true, depthWrite: false, side: THREE.DoubleSide, opacity: .9 }), spots.length);
  m.frustumCulled = false; m.renderOrder = 2; scene.add(m);
  const O = new THREE.Object3D(), gone = spots.map(() => 0), going = new Map(), at = spots.map(s => new THREE.Vector3(s[0], s[1], s[2]));
  const draw = (i, k) => { const s = spots[i]; O.position.copy(at[i]); O.position.y -= (1 - k) * .5; O.rotation.set(0, s[3], (1 - k) * 1.5); O.scale.set((s[4] < 0 ? -1 : 1) * k + (k ? 0 : 1e-5), k || 1e-5, 1); O.updateMatrix(); m.setMatrixAt(i, O.matrix); m.instanceMatrix.needsUpdate = true; };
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
