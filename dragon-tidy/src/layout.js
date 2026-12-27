// Sárkányrend – the touch buttons can be dragged anywhere and resized; upright and sideways each keep their own arrangement.
(() => {
'use strict';
const $ = id => document.getElementById(id), t = L.t, KEY = 'sarkanyrend-v1-buttons', IDS = ['tA', 'tJ', 'tX', 'tQ', 'tR', 'tF', 'tH', 'tG', 'tC', 'tV', 'tB', 'tU', 'tI', 'tP'], MIN = .6, MAX = 1.8;
let all = {}; try { all = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { } if (typeof all !== 'object') all = {};
const way = () => innerWidth > innerHeight ? 'wide' : 'tall', lim = (v, a, b) => Math.max(a, Math.min(Math.max(a, b), v));
const NAME = { tJ: 'Ugrás', tX: 'Leejt', tQ: 'Látás', tR: 'Idézés', tF: 'Örvény', tH: 'Hazatalálás', tG: 'Kincsbomba', tC: 'Aranycsúszda', tV: 'Ugrópont', tB: 'Sárkánytűz', tU: 'Csillaglasszó', tI: 'Csillagdeszka', tP: 'Szünet', tA: 'Gyűjt' };
let edit = null; // { way, map: id -> {x, y, s, d}, sel, drag, changed }

function place(map) { // x and y: the centre as a share of the screen, s: size, d: the usual width in pixels
  for (const id of IDS) {
    const e = $(id).style, m = map && map[id];
    if (!m) { e.position = e.left = e.top = e.right = e.bottom = e.margin = e.transform = e.width = e.height = ''; continue; }
    const r = m.d * m.s / 2 + 4, x = lim(m.x * innerWidth, r, innerWidth - r), y = lim(m.y * innerHeight, r, innerHeight - r);
    e.position = 'fixed'; e.width = e.height = m.d + 'px'; e.right = e.bottom = 'auto'; e.margin = 0; e.left = x - m.d / 2 + 'px'; e.top = y - m.d / 2 + 'px'; e.transform = `scale(${m.s})`;
  }
}
const good = map => map && IDS.every(id => map[id] && ['x', 'y', 's', 'd'].every(k => Number.isFinite(map[id][k]) && map[id][k] >= 0) && map[id].d > 10 && map[id].s >= MIN - .01 && map[id].s <= MAX + .01) ? map : null;
// A button that is newer than the saved arrangement gets the first free place, looked for from the right edge inwards.
for (const w in all) { const m = all[w]; if (m && typeof m === 'object' && m.tR) for (const id of IDS) if (!m[id]) fresh(m, w, id); }
function fresh(m, w, id) {
  const a = Math.min(innerWidth, innerHeight), b = Math.max(innerWidth, innerHeight), W = w === 'wide' ? b : a, H = w === 'wide' ? a : b, d = m.tR.d, s = m.tR.s, r = d * s / 2 + 4;
  for (let x = W - r - 8; x > W / 2; x -= 12) for (let y = r + 60; y < H - r; y += 12) if (IDS.every(id => !m[id] || Math.hypot(m[id].x * W - x, m[id].y * H - y) > m[id].d * m[id].s / 2 + r)) { m[id] = { x: x / W, y: y / H, s, d }; return; }
  m[id] = { ...m.tR };
}
const apply = () => place(edit ? edit.map : good(all[way()]));
function measure() { const map = {}; for (const id of IDS) { const b = $(id).getBoundingClientRect(); map[id] = { x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight, s: 1, d: b.width }; } return map; }
function spread(map) { // after growing all of them together: nudge apart the ones that touch
  const p = IDS.map(id => ({ m: map[id], x: map[id].x * innerWidth, y: map[id].y * innerHeight, r: map[id].d * map[id].s / 2 + 3 }));
  for (let n = 0; n < 500; n++) {
    for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) {
      const a = p[i], b = p[j]; let dx = b.x - a.x, dy = b.y - a.y; const l = Math.hypot(dx, dy) || 1, gap = a.r + b.r - l; if (gap <= 0) continue;
      dx /= l; dy /= l; a.x -= dx * gap / 2; a.y -= dy * gap / 2; b.x += dx * gap / 2; b.y += dy * gap / 2;
    }
    for (const a of p) { a.x = lim(a.x, a.r, innerWidth - a.r); a.y = lim(a.y, a.r, innerHeight - a.r); }
  }
  for (const a of p) { a.m.x = a.x / innerWidth; a.m.y = a.y / innerHeight; }
}
const copy = m => JSON.parse(JSON.stringify(m));
function show() {
  const s = edit.sel; for (const id of IDS) $(id).classList.toggle('sel', !s || s === id);
  $('arrw').textContent = s ? t('Méret: {0}', t(NAME[s])) : t('Méret: minden gomb'); $('arrall').disabled = !s;
  const v = s ? edit.map[s].s : edit.size; $('arrs').value = v; $('arrp').textContent = Math.round(v * 100) + '%';
}
function start() {
  const w = way(); place(null); const usual = measure(), map = good(all[w]) ? copy(all[w]) : usual; for (const id of IDS) map[id].d = usual[id].d;
  window.Game && Game.draw(); // the hall behind the buttons
  edit = { way: w, map, home: copy(map), size: 1, sel: '', changed: false }; apply(); show();
}
function open() {
  $('panel').hidden = true; $('hud').hidden = false; $('arr').hidden = false; $('arr').style.transform = ''; $('gainc').classList.remove('go'); document.body.classList.add('arrange');
  for (const [id, s] of [['arrh', 'Húzd a gombokat oda, ahol kényelmes. Koppints egyre, ha csak azt méreteznéd át.'], ['arrall', 'Mind egyszerre'], ['arrok', 'Kész'], ['arr0', 'Alaphelyzet'], ['arrx', 'Mégse']]) $(id).textContent = t(s);
  start();
}
function keep() { if (edit.changed) { if (edit.changed === 'usual') delete all[edit.way]; else all[edit.way] = edit.map; try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { } } }
function close(save) { if (!edit) return false; if (save) keep(); edit = null; $('arr').hidden = true; document.body.classList.remove('arrange'); IDS.forEach(id => $(id).classList.remove('sel')); apply(); Layout.done(); return true; }

const box = document.createElement('section'); box.id = 'arr'; box.hidden = true;
box.innerHTML = '<p id="arrh"></p><label><b id="arrw"></b><b id="arrp"></b><input type="range" id="arrs" min="' + MIN + '" max="' + MAX + '" step="0.05"></label><div class="row"><button id="arrok"></button><button id="arrall" class="q"></button><button id="arr0" class="q"></button><button id="arrx" class="q"></button></div>';
$('touch').before(box);
// The click after a drag can go missing in Chrome when it lands close to where the finger was lifted: the lifted finger then does the job.
function press(id, f) {
  const b = $(id); let wait = 0; b.onclick = () => { clearTimeout(wait); wait = 0; f(); };
  b.addEventListener('pointerup', e => { const q = b.getBoundingClientRect(); if (b.disabled || e.clientX < q.left || e.clientX > q.right || e.clientY < q.top || e.clientY > q.bottom) return; clearTimeout(wait); wait = setTimeout(() => { if (edit) f(); }, 150); });
}
$('arrs').oninput = e => {
  const v = +e.target.value, s = edit.sel; edit.changed = true;
  if (s) { edit.map[s].s = v; edit.home = copy(edit.map); edit.size = 1; }
  else { edit.size = v; edit.map = copy(edit.home); for (const id of IDS) edit.map[id].s = lim(edit.home[id].s * v, MIN, MAX); if (v > 1) spread(edit.map); }
  apply(); show();
};
press('arrall', () => { edit.sel = ''; edit.home = copy(edit.map); edit.size = 1; show(); });
press('arrok', () => close(true)); press('arrx', () => close(false));
press('arr0', () => { place(null); edit.map = measure(); edit.home = copy(edit.map); edit.size = 1; edit.sel = ''; edit.changed = 'usual'; apply(); show(); });

// While arranging, the buttons are only things to drag.
let hold = null;
const T = $('touch'), on = (type, f) => T.addEventListener(type, e => { if (!edit) return; const b = e.target.closest('button'); if (box.contains(e.target) || !hold && !(b && IDS.includes(b.id))) return; e.stopPropagation(); e.preventDefault(); f(e, b); }, true);
on('pointerdown', (e, b) => {
  if (hold) return; const m = edit.map[b.id], r = b.getBoundingClientRect(); b.setPointerCapture(e.pointerId); m.x = (r.left + r.width / 2) / innerWidth; m.y = (r.top + r.height / 2) / innerHeight;
  hold = { id: b.id, p: e.pointerId, dx: m.x * innerWidth - e.clientX, dy: m.y * innerHeight - e.clientY }; edit.sel = b.id; box.classList.add('dim'); show();
});
on('pointermove', e => {
  if (!hold || e.pointerId !== hold.p) return; const m = edit.map[hold.id], r = m.d * m.s / 2 + 4;
  m.x = lim(e.clientX + hold.dx, r, innerWidth - r) / innerWidth; m.y = lim(e.clientY + hold.dy, r, innerHeight - r) / innerHeight; edit.changed = true; apply();
});
const drop = e => { if (!hold || e.pointerId !== hold.p) return; hold = null; box.classList.remove('dim'); edit.home = copy(edit.map); edit.size = 1; };
on('pointerup', drop); on('pointercancel', drop); on('click', () => { });
// The little window itself moves out of the way by its text.
let bx = 0, by = 0, grip = null; const h = $('arrh');
h.addEventListener('pointerdown', e => { h.setPointerCapture(e.pointerId); const m = new DOMMatrix(getComputedStyle(box).transform), r = box.getBoundingClientRect(); grip = { x: e.clientX, y: e.clientY, l: r.left, t: r.top, w: r.width, h: r.height, mx: m.e, my: m.f }; });
h.addEventListener('pointermove', e => { if (!grip) return; bx = lim(grip.l + e.clientX - grip.x, 0, innerWidth - grip.w) - grip.l + grip.mx; by = lim(grip.t + e.clientY - grip.y, 0, innerHeight - grip.h) - grip.t + grip.my; box.style.transform = `translate(${bx}px,${by}px)`; });
h.addEventListener('pointerup', () => { grip = null; }); h.addEventListener('pointercancel', () => { grip = null; });

addEventListener('resize', () => { hold = null; box.classList.remove('dim'); if (edit) { if (edit.way !== way()) { keep(); box.style.transform = ''; edit = null; start(); } } apply(); });
window.Layout = { open, close, apply, done() { }, get on() { return !!edit; } };
apply();
})();
