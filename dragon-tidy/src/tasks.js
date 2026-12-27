// Sárkányrend – the side quests of the hall one is in: a short list under the errand on the screen, the whole list in the pause menu, a line for the world map.
(() => {
'use strict';
const t = (...a) => window.L ? L.t(...a) : a[0], el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
// what a quest is waiting for: relics on their shelf, a full shelf, or a number to be reached
const RELIC = { csesze: ['orias_csesze'], koszive: ['morgo_koszive'], kanna: ['alvo_kanna'], flotta: ['kacsa_kapitany', 'papirhajo'], parna: ['sarkany_parna'], torta: ['szuletesnapi_torta'], level: ['elveszett_level'],
  papagaj: ['kapitany_papagaj'], palack: ['elso_palackposta'], vakond: ['vezer_vakond'], ostojas: ['oskori_tojas'], bagoly: ['alvo_bagoly'], tekercs: ['befejezetlen_tekercs'], suni: ['suni_ur'], tunder: ['tunder_palota'], pingvin: ['legkisebb_pingvin'], csucs: ['csillagdisz'],
  nyakorv: ['berta_nyakorve'], homokora: ['elso_homokora'], fesu: ['kornel_fesuje'], holdgyongy: ['holdgyongy'], borond: ['pihe_borondje'], vonatjegy: ['arany_vonatjegy'], kisszellem: ['legkisebb_szellem'], portre: ['csaladi_portre'], habvero: ['karamella_habveroje'], mezessziv: ['sziv_mezeskalacs'], kisocs: ['rugo_kisocsese'], kirakos: ['elveszett_kirakos'] };
const SHELF = { konyvek: 2, tojasok: 4 }, CHORES = /^(locsol|csillagok|teendo\d+)$/, NUMBER = { erme: [G => Math.floor(G.given() / G.TOTAL * 100), 40, '%'], takaro: [G => G.placedCount(), 25, ''], szarka: [G => G.S.birds, 2, ''], bolt: [G => +(G.S.spent > 0), 1, ''], disz: [G => +G.DECOR.some(i => G.S.decor[i.id]), 1, ''] };
const FETCH = [, , 'Előbb merítsd meg a kannát a szökőkútnál.', 'Előbb hozz csillagport a nagy távcsőtől.', 'Előbb hozz parazsat a tábortűztől.', 'Előbb hozz fényvizet a tótól.', 'Előbb meríts tintát az óriás tintatartóból.', 'Előbb kérj mézet a méhkasnál.', 'Előbb hozz sálat a kandalló melletti kosárból.',
  'Előbb hozz vizes homokot az oázis partjáról.', 'Előbb meríts homokszemeket a nagy tálból.', 'Előbb meríts festéket a szivárvány lábánál.', 'Előbb melegítsd fel a vasalót az üstnél.', 'Előbb tépj celofánt a nagy tekercsről.', 'Előbb vegyél ki kulcsokat a kulcsos dobozból.'];
const quests = () => window.DIALOG.quests, offers = n => (window.DIALOG.offers || [])[n] || [];
const of = id => (quests()[id] || {}).part || 1;
// → { n, m, unit, step }: how far a quest is, and what to do next
function look(id) {
  const G = window.Game, S = G.S;
  if (RELIC[id]) {
    const R = RELIC[id].map(q => G.relics.find(r => r.data.id === q)).filter(Boolean), n = R.filter(r => r.where === 'shelf').length, r = R.find(r => r.where === 'hand') || R.find(r => r.where !== 'shelf'); if (!r) return { n, m: RELIC[id].length, step: '' };
    const name = L.relic(r.data).name, up = r.where === 'floor' ? r.pos.y - G.player.y : 0;
    return { n, m: RELIC[id].length, step: r.where === 'floor' ? t('Keresd a kupacokban: {0}', name) + (up > 1.6 ? ' ' + t('(feljebb)') : up < -1.6 ? ' ' + t('(lejjebb)') : '') : t('Nálad van! Vidd a polcára: {0}', t(G.CATS[r.data.cat])) };
  }
  if (SHELF[id] !== undefined) return { n: G.relics.filter(r => r.data.cat === SHELF[id] && r.where === 'shelf').length, m: 6, step: t('Töltsd meg ezt a polcot: {0}', t(G.CATS[SHELF[id]])) };
  if (CHORES.test(id)) return { n: Math.min(12, G.tended()), m: 12, step: chore() };
  if (NUMBER[id]) { const [f, m, unit] = NUMBER[id]; return { n: Math.min(m, f(G)), m, unit, step: quests()[id].hint }; }
  return { n: 0, m: 1, step: quests()[id].hint };
}
const chore = () => { const G = window.Game, C = G.CHORE; return !C ? '' : G.S.can > 0 ? t(C.tag, G.S.can) + '. ' + t('Keress egyet a pályán!') : t(FETCH[G.PART]); };
const mine = () => { const S = window.Game.S; return Object.keys(S.quests).filter(q => S.quests[q] === 'on' && quests()[q] && of(q) === window.Game.PART); };
const choresLeft = () => { const c = window.Game.chores; return c && c.count && window.Game.tended() < c.count ? c.count : 0; };
// the rows for the screen: [title, step]
function rows() {
  const G = window.Game, out = [], on = mine().filter(q => !quests()[q].done(UI.ctx)), all = choresLeft(), asked = on.find(q => CHORES.test(q));
  if (all) { const n = G.tended(), m = asked ? 12 : all; out.push([`${t(G.CHORE.name)}: ${n}/${m}`, chore()]); }
  for (const id of on) if (id !== asked) { const q = look(id); out.push([quests()[id].title + (q.m > 1 ? `: ${q.n}/${q.m}${q.unit || ''}` : ''), q.step]); }
  return out;
}
let sig = '', shown = true;
function hud(box, busy) { // busy: a message and an errand stand above it already
  const G = window.Game, S = G.S, early = G.PART === 1 && !S.round && (!G.given() || !G.placedCount()), list = shown && !early ? rows() : [], most = G.PART === 1 && !S.round && G.level() < 5 ? 1 : innerHeight < 480 ? busy ? 1 : 2 : innerWidth < 520 ? 2 : 3, s = JSON.stringify([list, most, L.lang]);
  if (s !== sig) { sig = s; box.replaceChildren(...list.slice(0, most).map(([a, b]) => { const d = el('div', 'tk'); d.append(el('b', '', a), el('span', '', b)); return d; }), ...(list.length > most ? [el('div', 'tkm', t('Még {0} feladat: lásd a Szünet menüben', list.length - most))] : [])); }
  return list.length > 0;
}
const asks = () => { const S = window.Game.S; return !mine().length && offers(window.Game.PART).some(id => !S.quests[id]); };
// Quests start by themselves and pay the moment they are fulfilled: nobody has to walk to the dragon for them. (takaro is part of his story and stays with him.)
let calm = 0, old = false;
function pay(ids, title) {
  const G = window.Game, S = G.S, sum = ids.reduce((a, id) => a + (window.DIALOG.reward[id] || 0), 0); for (const id of ids) S.quests[id] = 'done';
  G.earn(sum); S.extra += ids.length; if (window.Sfx) Sfx.shelfDone(); if (window.FX) FX.pulse('gold', 1); G.toast(title, t('Jutalmad: {0} pikkely és {1} tudáspont.', sum, ids.length), 3600); G.refresh(); calm = Date.now() + 3800;
}
function auto() {
  const G = window.Game, S = G.S; if (Date.now() < calm || !window.DIALOG) return;
  if (!old) { old = true; const late = []; for (const n in S.rooms) { const r = S.rooms[n]; if (+n === G.PART || !r || !r.won) continue; for (const id of offers(+n)) if (S.quests[id] !== 'done' && id !== 'disz' && id !== 'szarka' && (!CHORES.test(id) || Object.keys(r.chores || {}).length >= 12)) late.push(id); } if (late.length) return pay(late, t('Régi feladataid is készen vannak')); } // halls tidied before this rule
  if (G.PART > 1 || S.round || G.given() && G.placedCount()) for (const id of offers(G.PART)) if (!S.quests[id]) S.quests[id] = 'on';
  const id = Object.keys(S.quests).find(q => S.quests[q] === 'on' && q !== 'takaro' && quests()[q] && quests()[q].done(UI.ctx)); if (id) pay([id], t('Feladat kész: {0}', quests()[id].title));
}
// the page in the pause menu
function page(box, head) {
  const G = window.Game, S = G.S, item = (title, state, n, m, text, unit = '') => {
    const d = el('div', 'td ' + state), top = el('div', 'tdt'); top.append(el('b', '', title), el('i', '', state === 'done' ? t('Kész') : state === 'ready' ? t('Szólj Morgónak!') : state === 'wait' ? '' : `${n}/${m}${unit}`)); d.append(top);
    if (state === 'on' && m > 1) { const bar = el('div', 'tdb'), f = el('u'); f.style.width = Math.min(100, n / m * 100) + '%'; bar.append(f); d.append(bar); } if (text) d.append(el('span', '', text)); return d; };
  const ids = [...offers(G.PART), ...mine().filter(id => !offers(G.PART).includes(id))], list = [], c = G.chores;
  if (c && c.count) { const n = G.tended(); list.push(item(t('Apró munka: {0}', t(G.CHORE.name)), n >= c.count ? 'done' : 'on', n, c.count, n >= c.count ? t(G.CHORE.all) : chore() + ' ' + t('Minden hatodik után tudáspont jár.'))); }
  for (const id of ids) { const st = S.quests[id], q = quests()[id]; if (st === 'done') list.push(item(q.title, 'done')); else if (st !== 'on') list.push(item(t('Még ismeretlen feladat'), 'wait', 0, 0, t('Morgó tud róla. Kérdezd meg, miben segíthetsz.'))); else if (q.done(UI.ctx)) list.push(item(q.title, 'ready')); else { const l = look(id); list.push(item(q.title, 'on', l.n, l.m, q.hint + (RELIC[id] && l.step ? ' ' + l.step : ''), l.unit)); } }
  if (G.PART > 1 && !S.flags[['', '', 'kert_ismer', 'torony_ismer'][G.PART] || 'ismer' + G.PART]) list.push(item(t('Nem kötelező: köszönj be Morgónak'), 'wait', 0, 0, t('Ő meséli el a hely történetét, és pikkelyt is ad érte.')));
  head.textContent = t('Feladatok itt: {0}', t(window.HALLS[G.PART].name)); box.replaceChildren(...list);
}
// for the world map: what is done of a hall, from its save
function far(n, r) { const S = window.Game.S, ids = offers(n), q = ids.filter(id => S.quests[id] === 'done').length, c = n === window.Game.PART ? window.Game.tended() : Object.keys((r || {}).chores || {}).length; return t('Feladatok: {0}/{1}', q, ids.length) + (n > 1 ? ' · ' + t('Apró munka: {0}/{1}', c, 24) : ''); }
function settle() { // the first quests start; what is done already is paid without a word → [scales, points]
  const G = window.Game, S = G.S, out = [0, 0]; for (const id of offers(G.PART)) if (!S.quests[id]) { S.quests[id] = 'on'; if (id !== 'takaro' && quests()[id] && quests()[id].done(UI.ctx)) { S.quests[id] = 'done'; out[0] += window.DIALOG.reward[id] || 0; out[1]++; } } G.earn(out[0]); S.extra += out[1]; return out;
}
window.Tasks = { settle, auto, hud, page, far, rows, asks, show(v) { shown = v; } };
})();
