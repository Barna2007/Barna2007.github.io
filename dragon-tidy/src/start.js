// Sárkányrend – the first minutes: one thing at a time, with an arrow to the place where it is done. Only in a brand-new game, in the first hall; over as soon as everything has been done once.
(() => {
'use strict';
const T3 = window.THREE, $ = id => document.getElementById(id), t = (...a) => window.L ? L.t(...a) : a[0];
let G, S, I, step = '', at = null, wait = 0, since = 0, walked = 0, turned = 0, px = null, pz = 0, py = 0, arrow = null, was = {}, best = null, feast = 0, out = false, tongue = '';
const on = () => !!G && !!S.flags.kezdo && G.PART === 1 && !S.won, sum = a => a[0] + a[1] + a[2], early = () => step === 'gather' || step === 'pour';
const V = (x, y, z) => new T3.Vector3(x, y, z), mid = b => b.getCenter(V());
// brand new: the player stands before a heap, with a chest behind it
function signs() { const c = $('gct'); c.innerHTML = I.touch ? '<div class="gh a"><i></i><span></span></div><div class="gh b"><svg viewBox="0 0 150 50" aria-hidden="true"><path d="M26 8 6 25l20 17M6 25h138M124 8l20 17-20 17" fill="none" stroke="#fff1d2" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg><i></i><span></span></div>' : '<div><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> <span></span></div><div><kbd>🖱</kbd> <span></span></div>'; const l = c.querySelectorAll('span'); l[0].textContent = t('séta'); l[1].textContent = I.touch ? t('húzd az ujjad: körülnézés') : t('körülnézés'); }
function begin() {
  if (S.time >= 1 || S.round || G.PART !== 1 || S.flags.kezdo || S.skills.length || S.won) return false;
  S.flags.kezdo = 1; I.stand(0, 4.2, Math.atan2(3.4, -1.75), -.3); step = ''; since = 0; return true;
}
function end() {
  delete S.flags.kezdo; step = ''; draw(); document.body.classList.remove('guided', 'guide1'); if (arrow) arrow.visible = false; { const [a, b] = Tasks.settle(); G.toast(t('Mostantól szabad a pálya!'), b ? t('Jutalmad az ügyes kezdésért: {0} pikkely és {1} tudáspont.', a, b) : t('Új feladataid bal oldalt látod. Jó rendrakást!'), 4600); } window.Sfx && Sfx.levelUp(); G.refresh(); G.save();
}
function next() { // what is to be done now: read from the state of the game, so any order of doing things is right
  const b = sum(S.bag), cap = G.capacity(), acting = I.acting();
  if (!S.skills.length) {
    if (G.points() > 0) return 'learn'; if (S.held.length) return 'shelf';
    if (!G.placedCount()) { if (G.given() && !b) return 'relic'; if (b >= cap || b >= 6 && !acting || step === 'pour' && b) return 'pour'; return G.given() >= 6 ? 'relic' : 'gather'; }
    return b >= cap || step === 'pour' && b ? 'pour' : 'more';
  }
  if (!G.own('bag1')) { if (S.scales >= I.price('bag1')) return 'buy'; return S.held.length ? 'shelf' : 'earn'; }
  if (S.held.length) return 'shelf';
  return S.flags.morgo_ismer || S.flags.kezdo === 2 ? 'end' : 'meet';
}
const shelfAt = i => { const c = mid(I.shelf[i]); return V(c.x - Math.sign(c.x) * .6, 1.7, c.z); };
function relic() { // the one that is quickest brought home; once chosen it stays
  if (best && best.where === 'floor' && I.bare(best)) return best; let r0 = null, d0 = 1e9; for (const r of G.relics) { if (r.where !== 'floor' || r.pos.y > 1.1 || !I.bare(r)) continue; const s = shelfAt(r.data.cat), d = Math.hypot(r.pos.x - G.player.x, r.pos.z - G.player.z) + .6 * Math.hypot(r.pos.x - s.x, r.pos.z - s.z) + 1.5 * Math.abs(off(r.pos)); if (d < d0) { d0 = d; r0 = r; } } best = r0; return r0;
}
const off = p => { const a = Math.atan2(-(p.x - G.player.x), -(p.z - G.player.z)) - I.yaw(); return Math.atan2(Math.sin(a), Math.cos(a)); }; // how far one must turn to see it
function where() { // the place the arrow stands over
  if (step === 'pour') { let k = -1, d = 1e9; S.bag.forEach((n, i) => { const c = mid(I.chest[i]), x = c.x - G.player.x, z = c.z - G.player.z, f = Math.atan2(-x, -z) - I.yaw(), q = Math.hypot(x, z) + 4 * Math.abs(Math.atan2(Math.sin(f), Math.cos(f))); if (n && q < d) { d = q; k = i; } }); if (k < 0) return null; const c = mid(I.chest[k]); return V(c.x, 1.5, c.z); }
  if (step === 'shelf') return shelfAt(S.held[0].data.cat);
  if (step === 'relic' || step === 'earn') { const r = relic(); return r ? V(r.pos.x, r.pos.y + .75, r.pos.z) : null; }
  if (step === 'gather' || step === 'more') return I.pile();
  const n = { learn: 'tree', buy: 'bogyo', meet: 'morgo' }[step]; if (!n) return null; const c = mid(I.npc.find(q => q[0] === n)[1]); return V(c.x, 1.7, c.z);
}
function words() {
  const b = sum(S.bag), T = I.touch;
  if (step === 'gather') return [t('Gyűjts érméket!'), T ? t('Tartsd nyomva a sárga gombot') : t('Tartsd nyomva a bal egérgombot'), Math.min(1, b / 6)];
  if (step === 'pour') return [t('Öntsd a ládákba!'), out ? t('Fordulj a nyíl felé!') : T ? t('Koppints az egyik ládára') : t('Kattints az egyik ládára')];
  if (step === 'relic') return [t('Vedd fel a kincset!'), out ? t('Fordulj a nyíl felé!') : best ? L.relic(best.data).name : ''];
  if (step === 'shelf') return [t('Vidd a polcára: {0}', t(G.CATS[S.held[0].data.cat])), t('Kövesd a nyilat')];
  if (step === 'learn') return [t('Fejlődtél! Tanulj valamit!'), T ? t('Koppints ide') : t('Nyomd meg a T gombot')];
  if (step === 'more') return [t('Gyűjts még egy kicsit!'), t('Mindjárt fejlődsz')];
  if (step === 'earn') return [t('Vigyél a polcára még egy kincset!'), t('Nagyobb zsákra gyűjtesz: {0}/{1} pikkely', S.scales, I.price('bag1')), Math.min(1, S.scales / I.price('bag1'))];
  if (step === 'buy') return [t('Vegyél nagyobb zsákot!'), t('Bogyó boltjában, pikkelyért')];
  if (step === 'meet') return [t('Köszönj be Morgónak!'), t('A sárkány a terem másik végén alszik')];
  return ['', ''];
}
function draw() {
  if (tongue !== L.lang) { tongue = L.lang; signs(); }
  const g = $('guide'), live = on() && !!step && feast <= 0 && G.mode === 'play'; g.hidden = !live; document.body.classList.toggle('guided', on()); document.body.classList.toggle('guide1', on() && early() && !G.given()); if (!live) { $('gar').hidden = true; $('gct').hidden = true; if (arrow) arrow.visible = false; return; }
  const [a, b, v] = words(); if ($('gdt').textContent !== a) { $('gdt').textContent = a; g.classList.remove('new'); void g.offsetWidth; g.classList.add('new'); } if ($('gds').textContent !== b) $('gds').textContent = b;
  $('gdb').hidden = v === undefined; if (v !== undefined) $('gdb').firstChild.style.width = v * 100 + '%'; g.classList.toggle('press', step === 'learn');
  $('gct').hidden = I.touch ? !(step !== 'gather' && !(walked > 4 && turned > 2.4) && !G.placedCount()) : !(!G.placedCount() && !(walked > 5 && turned > 1.5 && G.given()));
  if (I.touch) $('tA').classList.toggle('pulse', step === 'gather' && since > .5 && !I.acting() || !!G.target && step === { chest: 'pour', relic: 'relic', shelf: 'shelf', npc: { buy: 'buy', meet: 'meet' }[step] }[G.target.kind] && !(G.target.kind === 'shelf' && !S.held.some(q => q.data.cat === G.target.i)));
}
function point(time) { // the golden arrow over the place, and a small one at the edge of the view when the place is out of sight
  if (!arrow) { arrow = new T3.Group(); const m = new T3.MeshBasicMaterial({ color: 0xffd23f, depthTest: false, transparent: true, toneMapped: false }), k = new T3.MeshBasicMaterial({ color: 0x5b2d0a, depthTest: false, transparent: true, toneMapped: false });
    for (const [mat, s, o] of [[k, 1.18, 90], [m, 1, 91]]) { const c = new T3.Mesh(new T3.ConeGeometry(.26 * s, .42 * s, 4), mat), q = new T3.Mesh(new T3.BoxGeometry(.2 * s, .32 * s, .2 * s), mat); c.rotation.x = Math.PI; q.position.y = .34; q.rotation.y = c.rotation.y = Math.PI / 4; c.renderOrder = q.renderOrder = o; arrow.add(c, q); } G.scene.add(arrow); }
  const edge = $('gar'); if (!at || feast > 0) { arrow.visible = false; edge.hidden = true; return; }
  const cam = G.camera, d = Math.max(1, cam.position.distanceTo(at)); arrow.visible = true; arrow.scale.setScalar(Math.min(2, .2 + d * .16)); arrow.position.copy(at); arrow.position.y += .35 * arrow.scale.x + Math.abs(Math.sin(time * 3.4)) * .28; arrow.rotation.y = time * 1.6;
  const p = at.clone().applyMatrix4(cam.matrixWorldInverse), q = at.clone().project(cam), back = p.z > -.1, low = innerHeight < 480, side = !$('quest').hidden || on(); out = back || Math.abs(q.x) > .84 || q.y > (low ? Math.abs(q.x) < .42 ? .3 : .72 : .5) || q.y < -.8 || side && q.x < (low ? -.5 : -.62) && q.y > (low ? .1 : .45); edge.hidden = !out; if (!out) return; // behind the signs on the screen counts as out of sight, too
  const near = Math.hypot(p.x, p.z), a0 = back ? Math.atan2(p.x, Math.min(-p.z, -.01)) : Math.atan2(q.x * innerWidth, q.y * innerHeight), a = back && Math.abs(a0) > 1.57 ? Math.sign(a0) * 1.57 : a0, // behind: it shows which way to turn
     w = innerWidth, h = innerHeight, r = Math.min(w * .3, h * .3, 190); edge.style.transform = `translate(${(w / 2 + Math.sin(a) * r).toFixed(0)}px,${(h / 2 - Math.cos(a) * r * .75).toFixed(0)}px) rotate(${a.toFixed(3)}rad)`; const far = Math.max(1, Math.round(near)) + ' m', l = edge.lastElementChild; if (l.textContent !== far) l.textContent = far; l.style.transform = `rotate(${(-a).toFixed(3)}rad)`;
}
let lone = false;
function tick(dt, time) {
  if (!on()) { // until ten relics are in place: an arrow to the shelf, to the chests when the bag is full, or to the first relic that is asked for
    at = null; if (G.PART === 1 && !S.round && !S.won && G.placedCount() < 10 && !(window.Stars && Stars.run)) { feast = 0; if (S.held.length) at = shelfAt(S.held[S.held.length - 1].data.cat); else if (sum(S.bag) >= G.capacity()) { const s0 = step; step = 'pour'; at = where(); step = s0; } else { const q = G.relics.find(r => r.data.id === 'orias_csesze'); if (S.quests.csesze === 'on' && q && q.where === 'floor') at = V(q.pos.x, Math.max(q.pos.y, I.top(q.pos.x, q.pos.z)) + .6, q.pos.z); } }
    if (at) { point(time); lone = true; } else if (lone) { lone = false; point(time); } return;
  }
  const s = next(); if (s === 'end') return end(); if (s !== step) { step = s; since = 0; at = where(); wait = .3; }
  since += dt; const p = G.player, yaw = I.yaw(); if (px !== null) { walked += Math.min(1, Math.hypot(p.x - px, p.z - pz)); turned += Math.min(.3, Math.abs(yaw - py)); } px = p.x; pz = p.z; py = yaw;
  if ((wait -= dt) < 0) { wait = .3; at = where(); }
  const g = G.given(), n = G.placedCount(), k = S.skills.length, b = +G.own('bag1'); // small feasts
  if (was.g === 0 && g) { G.toast(t('Az első kincsed a helyén!'), t('+{0} pikkely: ebből vásárolhatsz', S.scales), 2600); window.FX && FX.pulse('gold', 1.2); window.Sfx && Sfx.shelfDone(); }
  if (was.n === 0 && n) { G.toast(t('Pontosan oda való!'), t('Minden kincsért pikkely és tapasztalat jár.'), 2600); window.FX && FX.pulse('gold', 1.2); }
  if (was.k === 0 && k) { G.earn(10); G.refresh(); G.toast(t('Ügyesebb lettél!'), t('+{0} pikkely', 10), 2200); }
  if (was.b === 0 && b) G.toast(t('Nagyobb a zsákod!'), t('Most már {0} érme fér bele', G.capacity()), 2600);
  if (was.g === 0 && g || was.n === 0 && n || was.k === 0 && k || was.b === 0 && b) feast = 2.4; else if (feast > 0) feast -= dt;
  document.body.classList.toggle('feast', feast > 0); was = { g, n, k, b }; draw(); point(time);
}
function init(game, inner) { G = game; S = G.S; I = inner; signs(); $('guide').onclick = () => { if (step === 'learn' && G.mode === 'play') UI.openTree(); }; }
const rest = () => { if (arrow) arrow.visible = false; };
window.Guide = { rest, init, begin, tick, draw, get on() { return on(); }, get step() { return on() ? step : ''; }, get relic() { return best; }, get calm() { return on() && early(); } }; // calm: only coins and chests for now, no relic picked up by mistake
})();
