// Sárkányrend – three stars in every hall: one to be found, one of skill, one against the clock. This is the machine; the challenges are in src/stars1.js … stars5.js, what the stars bring in src/starprize.js.
// A challenge: { type: 'find' | 'skill' | 'time', name, text, from: [x, y, z, yaw], make(api) → { tick(dt, t), press(), label, end() } }. See STARBRIEF.md.
(() => {
'use strict';
const T3 = window.THREE, t = (...a) => window.L ? L.t(...a) : a[0], $ = id => document.getElementById(id), el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const defs = {}, NEED = [0, .4, 1]; let G, I, S, N, now = null, hunt = null, touches = [], plats = [], ready = false, told = null, tick1 = 0;
const list = n => defs[n] || [], got = (n, i) => !!((S.stars || {})[n] || [])[i], count = n => n ? list(n).filter((_, i) => got(n, i)).length : Object.keys(S.stars || {}).reduce((a, k) => a + (S.stars[k] || []).filter(Boolean).length, 0);
const open = i => i === 0 ? N > 1 || !!S.round || S.won || G.given() >= 250 || S.skills.length > 2 || got(N, 0) || !!((S.starbits || {})[N] || []).length : S.won || i === 1 && G.given() / G.TOTAL >= NEED[1];

// ---------- what a challenge may use ----------
function kit(def, i, run) {
  const root = new T3.Group(); root.name = 'star'; G.scene.add(root); const mats = {}, geos = [], own = [];
  const api = { THREE: T3, G, S, H: window.HALLS[N], root, def, t,
    // the world
    ground: (x, z, y) => window.HALLS[N].ground && window.HALLS[N].floors ? window.HALLS[N].ground(x, z, y) : G.room.stepAt(x, z), // the bare floor under a point (null: none)
    top: (x, z, y) => { const g = api.ground(x, z, y); return g === null ? null : g + I.heap(x, z, g); }, // … with the coins on it
    free: (x, z, r = .35, y) => !I.blocked(x, z, r, y),
    foot: () => G.player.y + I.air, eye: () => G.camera.position, look: () => G.camera.getWorldDirection(new T3.Vector3()),
    near: (p, r = 1, h = 1.5) => { const x = p.x === undefined ? p[0] : p.x, y = p.y === undefined ? p[1] : p.y, z = p.z === undefined ? p[2] : p.z; return Math.hypot(G.player.x - x, G.player.z - z) < r && Math.abs(api.foot() - y) < h; },
    dist: p => { const x = p.x === undefined ? p[0] : p.x, z = p.z === undefined ? p[2] : p.z; return Math.hypot(G.player.x - x, G.player.z - z); },
    speed: () => I.pace(), moving: () => Math.hypot(I.vel.x, I.vel.z), grounded: () => I.air < .05,
    // things: everything put into the root vanishes at the end
    mat: (color, o = {}) => { const k = color + JSON.stringify(o); return mats[k] || (mats[k] = new T3.MeshStandardMaterial({ color, roughness: .55, ...o })); },
    glow: (color, a = 1) => { const k = 'g' + color + a; return mats[k] || (mats[k] = new T3.MeshBasicMaterial({ color, transparent: a < 1, opacity: a, depthWrite: a >= 1, toneMapped: false })); },
    put: (geo, mat, x = 0, y = 0, z = 0, to = root) => { geos.push(geo); const m = new T3.Mesh(geo, mat); m.position.set(x, y, z); to.add(m); return m; },
    group: (x = 0, y = 0, z = 0, to = root) => { const g = new T3.Group(); g.position.set(x, y, z); to.add(g); return g; },
    beacon: (x, y, z, color = 0xffd24a, h = 3.2, r = .5) => { const g = api.group(x, y, z), c = api.put(new T3.CylinderGeometry(r, r, h, 18, 1, true), new T3.MeshBasicMaterial({ color, transparent: true, opacity: .28, side: 2, depthWrite: false, toneMapped: false }), 0, h / 2, 0, g), o = api.put(new T3.TorusGeometry(r, .05, 6, 28), api.glow(color), 0, .06, 0, g); o.rotation.x = Math.PI / 2; own.push(c.material); g.userData.pillar = c; return g; }, // a pillar of light on the floor
    platform: (x, y, z, r) => { const p = { x, y, z, r }; plats.push(p); return p; }, // something to stand on, halls 4–14 only; move it by changing its fields, `gone: true` lets one fall through
    touch: o => { o.p = o.p.isVector3 ? o.p : new T3.Vector3(...o.p); touches.push(o); return o; }, // { p, r = .5, name, verb, act() }: something to click on; o.off = true hides it
    // the player
    freeze: v => { run.frozen = v; }, slip: v => { run.slip = v; }, pace: v => { run.pace = v; }, // slip: 12 normal … 1.2 ice; pace: factor on the walking speed
    glide: v => { run.glide = v; }, push: (x, y, z) => { I.vel.x += x || 0; I.vel.z += z || 0; if (y) I.launch(y); }, warp: (x, y, z, yaw) => I.warp(x, y, z, yaw), shake: () => { if (window.FX) FX.pulse('red', .6); G.buzz && G.buzz('heavy'); },
    // the state of play
    goal: (n, m, unit = '') => { run.n = n; run.m = m; run.unit = unit; }, limit: (sec, metres = 0) => { run.left = run.all = Math.ceil(sec + metres / Math.max(2.2, I.pace())); }, more: sec => { run.left = Math.min(run.left + sec, 999); run.all = Math.max(run.all, run.left); }, left: () => run.left, bar: (v, color) => { run.bar = v; run.barColor = color; }, // bar: a second, own gauge 0…1
    say: (text, ms = 1800) => { text = t(text); if (run === now || run !== hunt && run.def.type !== 'find') { run.say = text; run.sayFor = ms / 1000; } else G.toast('', text, ms); }, toast: (a, b, ms) => G.toast(t(a), b ? t(b) : '', ms || 2400),
    sfx: (name, a, b) => window.Sfx && Sfx[name] && Sfx[name](a, b), note: (f, d = .35, v = .3, type) => window.Sfx && Sfx.note && Sfx.note(f, d, v, type),
    burst: (x, y, z, color = 0xffd24a, n = 14) => sparks.push(...Array.from({ length: Math.min(n, 60 - sparks.length) }, () => ({ p: new T3.Vector3(x, y, z), v: new T3.Vector3(Math.random() - .5, Math.random() * .9 + .2, Math.random() - .5).multiplyScalar(4), c: color, a: 0 }))),
    found: () => ((S.starbits || (S.starbits = {}))[N] || (S.starbits[N] = [])), keep: v => { const l = api.found(); if (!l.includes(v)) l.push(v); G.save && G.save(); }, // what was found stays found, over visits; for the first star
    rnd: seed => { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let q = Math.imul(a ^ a >>> 15, 1 | a); q = q + Math.imul(q ^ q >>> 7, 61 | q) ^ q; return ((q ^ q >>> 14) >>> 0) / 4294967296; }; },
    win: () => { if (!run.over) finish(run, true); }, fail: why => { if (!run.over) finish(run, false, why); } };
  run.clear = () => { if (window.Lite && Lite.forget) Lite.forget([...Object.values(mats), ...own]); G.scene.remove(root); geos.forEach(g => g.dispose()); own.forEach(m => m.dispose()); Object.values(mats).forEach(m => m.dispose()); };
  return api;
}
const sparks = []; let sparkMesh = null; const O = new T3.Object3D(), C = new T3.Color();
function runSparks(dt) {
  if (!sparks.length) { if (sparkMesh) sparkMesh.visible = false; return; } if (!sparkMesh) { sparkMesh = new T3.InstancedMesh(new T3.OctahedronGeometry(.07), new T3.MeshBasicMaterial({ toneMapped: false }), 60); sparkMesh.frustumCulled = false; G.scene.add(sparkMesh); } sparkMesh.visible = true;
  for (let i = sparks.length; i--;) { const s = sparks[i]; s.a += dt; s.v.y -= 7 * dt; s.p.addScaledVector(s.v, dt); if (s.a > .8) sparks.splice(i, 1); } sparkMesh.count = sparks.length;
  sparks.forEach((s, i) => { O.position.copy(s.p); O.scale.setScalar(Math.max(.01, 1 - s.a / .8)); O.rotation.set(s.a * 9, i, 0); O.updateMatrix(); sparkMesh.setMatrixAt(i, O.matrix); sparkMesh.setColorAt(i, C.set(s.c)); }); if (sparks.length) { sparkMesh.instanceMatrix.needsUpdate = true; sparkMesh.instanceColor.needsUpdate = true; }
}

// ---------- running ----------
function begin(i) {
  const def = list(N)[i]; if (!def) return null; const run = { i, def, n: 0, m: 0, left: 0, all: 0, go: 0, slip: 0, pace: 1 }; run.api = kit(def, i, run); run.touches = touches; run.play = def.make(run.api) || {}; if (window.Lite) Lite.apply(); return run;
}
function drop(run) { if (!run) return; try { run.play.end && run.play.end(); } catch (e) { } run.clear(); }
function start(i) {
  const def = list(N)[i]; if (!def || !open(i)) return false; stop(true); if (hunt) { drop(hunt); hunt = null; } if (def.type === 'find') { hunting(); G.startPlay(); G.toast(t(def.name), t(def.text), 5200); return true; }
  touches = []; plats = []; if (G.mode !== 'play') G.startPlay(); if (def.from) I.warp(...def.from); now = begin(i); now.go = 3.2; I.quiet(true); G.toast(t(def.name), t(def.text), 5200); bar(); return true;
}
function stop(silent) { if (!now) return; drop(now); now = null; touches = []; plats = []; I.quiet(false); hud(); if (!silent) window.Sfx && Sfx.uiTap && Sfx.uiTap(); if (ready) hunting(); }
function again() { if (now) start(now.i); }
function hunting() { // the first star is looked for all the time, beside everything else
  if (hunt || now || !list(N)[0] || got(N, 0) || !open(0)) return; touches = []; plats = []; hunt = begin(0);
}
function finish(run, won, why) {
  run.over = won ? 'won' : 'lost'; if (!won) { run.why = t(why || 'Ez most nem sikerült.'); window.Sfx && Sfx.wrong(); hud(); return; }
  const first = !got(N, run.i), a = S.stars[N] || (S.stars[N] = []); while (a.length < 3) a.push(0); if (first) a[run.i] = 1; const used = run.all ? run.all - run.left : 0; if (used) { const b = S.starbest || (S.starbest = {}), k = N + '-' + run.i; b[k] = Math.min(b[k] || 1e9, Math.round(used * 10) / 10); }
  window.Sfx && Sfx.win && Sfx.win(); window.FX && FX.pulse('gold', 1.2); run.api.burst(G.player.x, run.api.foot() + 1.4, G.player.z, 0xffd24a, 40);
  const was = run === hunt; if (was) { drop(hunt); hunt = null; touches = []; plats = []; } else { const r = run; setTimeout(() => { if (now === r) stop(true); }, 900); }
  G.toast(t('Csillagot szereztél!') + ' ' + '★'.repeat(count(N)) + '☆'.repeat(Math.max(0, list(N).length - count(N))), first && window.StarPrize && StarPrize.news(N, count(N), count()) || t(run.def.name), 5200); G.save(); hud(); badge();
}

// ---------- every frame ----------
function step(dt, time) { // only while playing
  if (!ready) return; if ((tick1 -= dt) < 0) { tick1 = 1; hunting(); badge(); unlocked(); } runSparks(dt); if (window.StarPrize) StarPrize.tick(dt, time);
  if (hunt && !hunt.over) { hunt.play.tick && hunt.play.tick(dt, time); }
  const r = now; if (!r) return; if (r.go > 0) { const a = Math.ceil(r.go); r.go -= dt; if (r.go > 0 && Math.ceil(r.go) !== a && r.go < 3) window.Sfx && Sfx.uiTap && Sfx.uiTap(); if (r.go <= 0) { window.Sfx && Sfx.combo && Sfx.combo(4); } bar(); return; }
  if (r.over) return bar(); if (r.all) { r.left -= dt; if (r.left <= 0) { r.left = 0; return finish(r, false, t('Lejárt az idő.')); } }
  if (r.sayFor > 0 && (r.sayFor -= dt) <= 0) r.say = ''; r.play.tick && r.play.tick(dt, time); if (now === r) bar();
}
function aim(near) { // called from look(): what of the challenge is under the crosshair
  if (!ready || now && (now.go > 0 || now.over)) return; touches.forEach((o, i) => { if (!o.off) near(o.p, (o.r || .5) ** 2, .5, { kind: 'star', i, o }, 1.2); });
}
function use(o) { if (o && !o.off) o.act(); }
function press() { if (now && now.go <= 0 && !now.over && now.play.press) { now.play.press(); return true; } return !!now; }
function floor(h, x, z, y) { for (const p of plats) if (!p.gone && (x - p.x) ** 2 + (z - p.z) ** 2 < p.r * p.r && p.y <= y + .45 && (h === null || p.y > h)) h = p.y; return h; }

// ---------- on the screen ----------
const put = (id, v) => { const e = $(id); if (e && e.textContent !== v) e.textContent = v; };
function bar() {
  const r = now, b = $('starbar'); if (!b) return; if (b.hidden !== !r) b.hidden = !r; document.body.classList.toggle('starrun', !!r); document.body.classList.toggle('staridle', !!r && !r.play.press && !(G.target && G.target.kind === 'star')); if (!r) return;
  put('sbn', '★'.repeat(r.i + 1) + ' ' + t(r.def.name)); put('sbt', r.go > 0 ? t('Készülj!') : r.over === 'lost' ? r.why : r.over === 'won' ? t('Sikerült!') : r.say || (r.m ? `${r.n}/${r.m}${r.unit || ''}` : '')); put('sbc', r.all ? (r.left >= 10 ? Math.ceil(r.left) : r.left.toFixed(1)) + ' s' : '');
  const w = r.all ? r.left / r.all : r.bar !== undefined ? r.bar : r.m ? r.n / r.m : 0; $('sbb').style.width = Math.max(0, Math.min(1, w)) * 100 + '%'; $('sbb').className = r.all && r.left < 10 ? 'hot' : ''; $('sbb').style.background = !r.all && r.bar !== undefined && r.barColor || ''; const g = $('sb2'); g.parentNode.hidden = !(r.all && r.bar !== undefined); if (r.bar !== undefined) { g.style.width = Math.max(0, Math.min(1, r.bar)) * 100 + '%'; g.style.background = r.barColor || ''; }
  put('sbgo', r.go > 0 && r.go < 3 ? String(Math.ceil(r.go)) : ''); b.classList.toggle('lost', r.over === 'lost');
}
function badge() { const b = $('tS'); if (!b) return; const m = list(N).length; b.hidden = !m || !open(0); put('tSn', `${count(N)}/${m}`); }
function hud() { bar(); badge(); }
function unlocked() { const k = [1, 2].filter(i => list(N)[i] && !got(N, i) && open(i)).join(''); if (told === null) { told = k; return; } if (k.length > told.length && !now) { const i = +k.slice(-1); G.toast(t('Új csillagkihívás!'), t(list(N)[i].name) + '. ' + t(I.touch ? 'Koppints a csillagra!' : 'J: csillagok'), 5000); } told = k; }
function openPage() { if (!ready || G.mode !== 'play' || !list(N).length || !open(0)) return; page($('starlist')); G.mode = 'stars'; $('stars').hidden = false; $('stars').scrollTop = 0; $('starclose').focus({ preventScroll: true }); }
function close() { $('stars').hidden = true; G.startPlay(); }
const KIND = { find: 'Felfedező', skill: 'Ügyességi', time: 'Időre menő' };
function page(box, inPause) { // the three cards of this hall
  box.replaceChildren(...list(N).map((d, i) => { const g = got(N, i), o = open(i), c = el('div', 'sc' + (g ? ' got' : '') + (o ? '' : ' shut')), h = el('div', 'sct'); h.append(el('i', 'scs', g ? '★' : '☆'), el('b', '', t(d.name)), el('em', '', t(KIND[d.type]))); c.append(h, el('p', '', t(d.text)));
    const best = (S.starbest || {})[N + '-' + i], n = i === 0 && hunt && hunt.m ? `${hunt.n}/${hunt.m}` : ''; const f = el('div', 'scf'); f.append(el('span', '', g ? best ? t('Megvan! Legjobb időd: {0} s', best) : t('Megvan!') : !o ? t(i === 1 ? 'Akkor nyílik meg, ha az érmék 40%-a a ládákban van.' : 'Akkor nyílik meg, ha rendet raktál.') : n ? t('Eddig megvan: {0}', n) : ''));
    if (o && !(g && d.type === 'find')) { const b = el('button', 'q', t(d.type === 'find' ? 'Keresem!' : g ? 'Újra' : 'Indítás')); b.type = 'button'; b.onclick = () => { $('stars').hidden = true; start(i); }; f.append(b); } c.append(f); return c; })); if (window.StarPrize) StarPrize.page(box, N, count(N), count());
}
function init(game, inner) {
  G = game; I = inner; S = G.S; N = G.PART; for (const k of ['stars', 'starbits', 'starbest', 'starset']) if (!S[k] || typeof S[k] !== 'object') S[k] = {}; const H = window.HALLS[N]; if (H.ground && H.floors) { const g0 = H.ground; H.ground = (x, z, y) => plats.length ? floor(g0(x, z, y), x, z, y === undefined ? 0 : y) : g0(x, z, y); }
  ready = true; if ($('tS')) $('tS').onclick = openPage; if ($('starclose')) $('starclose').onclick = close; if ($('sbagain')) $('sbagain').onclick = again; if ($('sbquit')) $('sbquit').onclick = () => stop(); badge();
}
function key(code) { if (!ready) return false; if (G.mode === 'stars') { if (code === 'Escape' || code === 'KeyJ' || code === 'KeyP') { close(); return true; } return false; } if (G.mode !== 'play') return false; if (now) { if (code === 'KeyR') { again(); return true; } if (code === 'KeyK' || code === 'KeyJ') { stop(); return true; } return /^Key[QFGBHCVXTL]$/.test(code); } if (code === 'KeyJ') { openPage(); return true; } return false; }
window.Stars = { def: (n, l) => { defs[n] = l; }, defs, init, step, aim, use, press, key, start, stop, again, open, openPage, close, page, got, count, total: () => Object.values(defs).reduce((a, l) => a + l.length, 0), of: list,
  get now() { return now; }, get hunt() { return hunt; }, get run() { return !!now; }, get word() { return now && now.play.word || 'Rajta'; }, get frozen() { return !!now && (now.go > 0 || !!now.frozen); }, get slip() { return now && now.slip || 0; }, get pace() { return now ? now.pace : 1; }, get glide() { return !!now && !!now.glide; }, panel(box, head) { if (!list(N).length || !open(0)) { box.replaceChildren(); head.textContent = ''; return; } head.textContent = t('Csillagok: {0}/{1}', count(N), list(N).length); page(box); }, get touches() { return touches; }, get plats() { return plats; } };
})();
