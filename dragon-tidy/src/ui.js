// Sárkányrend – conversations, the shop and the skill tree.
(() => {
'use strict';
const $ = id => document.getElementById(id), G = window.Game, S = G.S;
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const t = L.t, NAME = { morgo: 'Morgó', bogyo: 'Bogyó' };
const actor = who => who === 'morgo' ? G.room.dragon : G.room.merchant;

// ---------- conversations ----------
let who = null, node = null, nodeId = '', full = '', shown = 0, wait = 0, speaking = false, left = false;
const ctx = {
  get part() { return G.PART; }, get pct() { return G.PART > 1 ? 100 : G.given() / G.TOTAL * 100; }, get herePct() { return G.given() / G.TOTAL * 100; }, get relics() { return G.PART > 1 ? 60 : G.placedCount(); }, get shelves() { return G.PART > 1 ? 10 : G.shelfCount(); },
  placed: id => G.PART > 1 || G.relics.some(r => r.data.id === id && r.where === 'shelf'), shelfDone: i => G.PART > 1 || G.shelfFull(i),
  placedHere: id => G.relics.some(r => r.data.id === id && r.where === 'shelf'), shelfHere: i => G.shelfFull(i), get chores() { return G.tended(); }, get birds() { return S.birds; }, get decor() { return G.DECOR.filter(i => S.decor[i.id]).length; }, get flown() { return !!S.rooms[3] || G.PART === 3; }, get tower() { return PART.tower; },
  flag: n => !!S.flags[n], set: n => { S.flags[n] = 1; }, get mood() { return S.mood; },
  addMood(n) { S.mood = Math.max(0, Math.min(10, S.mood + n)); note(n > 0 ? t('Morgónak ez jólesett') : t('Morgó megsértődött egy kicsit')); },
  give(n) { G.earn(n); note(t('+{0} pikkely', n)); Sfx.buy(); }, point(n) { S.extra += n; note(t('+{0} tudáspont', n)); Sfx.levelUp(); },
  quest(id) { if (!S.quests[id]) { S.quests[id] = 'on'; note(t('Új feladat: {0}', DIALOG.quests[id].title)); } },
  active: id => S.quests[id] === 'on', finish: id => { S.quests[id] = 'done'; }, finished: id => S.quests[id] === 'done',
  openShop: () => { left = true; openShop(); }, openTree: () => { left = true; openTree(); },
  get won() { return S.won || G.PART > 1; }, get tidy() { return S.won; }, get full() { return PART.full; }, get exists() { return PART.exists; }, get spent() { return S.spent; }, get mice() { return G.mice.length; }
};
function note(s) { const n = el('span', '', s); $('gain').append(n); setTimeout(() => n.remove(), 3200); }
function talk(w) {
  if (w === 'bogyo' && !S.flags.bogyo_ismer && window.Guide && Guide.step === 'buy') { S.flags.bogyo_ismer = 1; who = null; return openShop(); } // the first time straight to the goods
  if (window.Guide && Guide.step === 'meet') S.flags.kezdo = 2;
  G.mode = 'talk'; who = w; $('hud').hidden = true; $('talk').hidden = false; $('gain').replaceChildren(); $('who').textContent = t(NAME[w]);
  if (w === 'morgo' && !S.won) G.room.dragon.setMode('drowsy');
  go(DIALOG.start(w, ctx));
}
function go(id) {
  nodeId = id; node = DIALOG.nodes[id]; if (!node) return endTalk();
  let line = typeof node.text === 'function' ? node.text(ctx) : node.text; if (Array.isArray(line)) line = line[Math.floor(Math.random() * line.length)];
  full = line; shown = 0; wait = .12; $('say').textContent = ''; $('full').textContent = line; $('opts').replaceChildren(); speaking = true; actor(node.who || who).talk(true);
}
function options() {
  speaking = false; actor(node.who || who).talk(false); $('say').textContent = full;
  const list = node.opts.map((o, i) => ({ o, key: nodeId + i })).filter(({ o, key }) => (!o.if || o.if(ctx)) && !(o.once && S.once[key]));
  $('opts').replaceChildren(...list.map(({ o, key }, n) => {
    const b = el('button', 'opt'); b.append(el('b', '', String(n + 1)), el('span', '', o.t));
    b.onclick = () => { Sfx.uiTap(); if (o.once) S.once[key] = 1; left = false; if (o.do) o.do(ctx); G.refresh(); G.save(); if (left) return; o.to ? go(o.to) : endTalk(); };
    return b;
  }));
  if (!list.length) endTalk(); else if (!G.TOUCH) $('opts').firstChild.focus({ preventScroll: true });
}
function hush() { if (!who) return; G.room.dragon.talk(false); G.room.merchant.talk(false); if (!S.won) G.room.dragon.setMode('sleep'); who = null; speaking = false; $('talk').hidden = true; }
function endTalk() { hush(); back(); }
function back() { close(); $('hud').hidden = false; G.mode = 'play'; document.activeElement?.blur(); G.refresh(); G.progress(); G.lock(); }
function tick(dt) {
  if (G.mode === 'shop' && drawn !== S.scales) drawShop(); if (G.mode === 'tree' && drawnPts !== G.points()) drawTree();
  if (!speaking || G.mode !== 'talk') return;
  wait -= dt; let n = shown;
  while (wait <= 0 && n < full.length) { const c = full[n++]; wait += /[.!?…]/.test(c) ? .11 : /[,:;–]/.test(c) ? .05 : .013; Sfx.voice(node.who || who, c); }
  if (n !== shown) { shown = n; $('say').textContent = full.slice(0, n); }
  if (shown >= full.length) options();
}
$('talk').addEventListener('click', e => { if (speaking && !e.target.closest('button')) options(); });
function questLine() {
  if (window.Guide && Guide.on) return '';
  // the first few minutes: one next step at a time
  if (!G.given() && G.PART === 1 && !S.round) { const n = S.bag[0] + S.bag[1] + S.bag[2]; return n < 12 && n < G.capacity() ? t('Szedj fel érméket ({0}/12)', n) : t('Öntsd az érméket a három ládába, a terem végében mögötted'); }
  if (!ctx.relics && !S.round && !S.held.length) return t('Vegyél fel egy ereklyét');
  if (!ctx.relics && !S.round) return t('Vidd az ereklyét a polcára');
  if (G.PART === 1 && !S.flags.morgo_ismer) return t('Beszélj Morgóval, a sárkánnyal');
  if (!G.has('g1') && G.points()) return t('Tanuld meg a Tudásfánál: {0}', t('Fürge ujjak'));
  const mine = Object.keys(S.quests).filter(q => S.quests[q] === 'on' && DIALOG.quests[q] && ((DIALOG.quests[q].part || 1) === G.PART || DIALOG.quests[q].done(ctx))), id = mine.find(q => q === 'takaro' && DIALOG.quests[q].done(ctx)) ; // the others pay by themselves
   if (!id) return Tasks.asks() ? t('Morgónak van számodra feladata') : '';
  return t('Kész: {0}. Szólj Morgónak!', DIALOG.quests[id].title); // what is still to be done stands in the list below
}

// ---------- shop ----------
const icon = (id, tag = 'i') => { const e = el(tag); e.innerHTML = ICONS[id] || ''; return e; };
const drawing = id => ICONS[id] || ICONS.point || ''; // a drawing that is missing leaves a star, never the word "undefined"
const again = (e, cls) => { e.classList.remove(cls); void e.offsetWidth; e.classList.add(cls); };
const counter = (box, id, n, text) => { box.className = 'count'; box.replaceChildren(icon(id), el('b', '', n), el('span', '', text)); box.firstChild.setAttribute('aria-hidden', 'true'); };
const listed = i => G.lean() && (i.kind === 'use' || i.kind === 'once') ? Math.round(i.price * (i.kind === 'use' ? 1.6 : 1.25) / 5) * 5 : i.price, price = i => Math.round(listed(i) * (S.mood >= 7 ? .9 : 1) * (G.has('m3') ? .9 : 1) * (G.special() === i ? .75 : 1));
const of = (...l) => i => i.kind === 'once' && !i.local && l.some(k => i.id.startsWith(k));
const AISLES = [['Helyi fejlesztések', 'l' + G.PART + 'a', i => i.local, 'Csak itt kaphatók, és minden megvett darab drágítja a következőt. A zsák és a kesztyű innen mindenhová elkísér.'], ['Zsákok és kesztyűk', 'bag1', of('bag', 'grab', 'belt', 'piggy')], ['Szerszámok és lábbelik', 'shovel1', of('shovel', 'boots', 'duster', 'clock', 'can2')], ['Segítők', 'mouse1', i => i.kind === 'more' || of('mouse', 'cart', 'whistle')(i)], ['Főzetek és kellékek', 'bomb', i => i.kind === 'use'],
  ['Kalapok', 'party', i => i.kind === 'hat' && i.id !== 'stars'], ['Díszek', 'carpet1', i => i.kind === 'carpet' || i.kind === 'decor'], ['Zenedoboz', 'tune4', i => i.kind === 'tune']];
if (window.Native && Native.showAd) AISLES.push(['Ajándékok', 'gift_scales', i => i.kind === 'gift' || i.kind === 'real' || i.id === 'stars']);
const QUIPS = ['Nézelődj csak! Fejjel lefelé minden olcsóbbnak látszik.', 'Minden portékám használt, de csak háromszáz éve.', 'A gyertyák nem eladók. Nélkülük meglátnád a port.'];
const SOLD = ['Kiváló választás! Becsomagolnám, de akkor elengedném a gerendát.', 'Eladva! Az árát ne említsd Morgónak.'];
let drawn = -1, stallLang = '', quips = 0, sold = 0;
const say = s => { $('quip').textContent = t(s); };
const gifts = AISLES.findIndex(a => a[0] === 'Ajándékok');
function openShop(n) {
  if (n === 'gifts') n = gifts;
  hush(); $('hud').hidden = true; G.mode = 'shop'; $('shop').hidden = false; drawShop(); $('shop').scrollTop = 0; if (n === undefined && G.PART === 1 && !G.own('bag1')) { $('good-bag1').scrollIntoView({ block: 'center' }); again($('good-bag1'), 'look'); } else if (n > 0 && $('aisle' + n)) $('aisle' + n).scrollIntoView({ block: 'start' }); aisle();
  say(S.scales < 27 ? 'Kevés a pikkely? Morgó érméi nem rendezik el magukat.' : QUIPS[quips++ % QUIPS.length]);
}
// The shelves are built once per language and then only updated, so scroll and focus stay put while wages trickle in.
function buildShop() {
  stallLang = L.lang; if (!$('berry').firstChild) $('berry').innerHTML = ICONS.berry;
  $('tabs').replaceChildren(...AISLES.map(([title, ic], n) => { const b = el('button'); const c = el('i'); c.innerHTML = drawing(ic); b.append(c, el('span', '', t(title))); if (AISLES[n][3]) b.className = 'own'; b.onclick = () => { Sfx.uiTap(); $('aisle' + n).scrollIntoView({ block: 'start', behavior: calm() ? 'auto' : 'smooth' }); }; return b; }));
  const sp = el('button'); sp.id = 'special'; $('goods').replaceChildren(sp, ...AISLES.map(([title, , f, under], n) => {
    const d = el('section', 'shelf'), rows = el('div', 'rows r' + n); d.id = 'aisle' + n; d.append(el('h3', '', t(title)), rows); if (under) { d.classList.add('own'); rows.before(el('p', 'under', t(under))); }
    G.SHOP.filter(f).forEach(i => {
      const row = el('article', 'item'), niche = el('div', 'niche'), line = el('div', 'tagline'), b = el('button'), note = el('p', 'note');
      row.id = 'good-' + i.id; row.tabIndex = -1; const pic = el('i'); pic.innerHTML = drawing(i.id); niche.append(pic, el('span', 'flag')); b.id = 'buy-' + i.id; line.append(b);
      note.append(el('span', '', t(i.text, i.n)), el('em')); row.append(niche, el('b', 'plank', t(i.name)), line, note); rows.append(row);
    });
    const c = el('div', 'deco'); c.setAttribute('aria-hidden', 'true'); c.append(icon('candle')); rows.append(c); return d;
  }));
}
function drawShop() {
  if (stallLang !== L.lang) buildShop(); drawTip();
  drawn = S.scales; const off = S.mood >= 7;
  counter($('purse'), 'scale', S.scales, off ? t('Morgó barátainak tíz százalék engedmény jár.') : t('pikkely')); $('purse').lastChild.className = off ? 'off' : '';
  const sale = G.special(), sp = $('special'); sp.hidden = !sale || G.PART === 1 && !G.own('bag1'); // the slate with the offer of the day
  if (sale) { const p = price(sale); sp.replaceChildren(icon(sale.id), el('b', '', t('Mai akció')), el('span', '', t(sale.name)), el('s', '', listed(sale)), el('strong', '', p)); sp.lastChild.append(icon('scale')); sp.onclick = () => { Sfx.uiTap(); const q = $('good-' + sale.id); q.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' }); again(q, 'look'); }; }
  G.SHOP.forEach(i => {
    const row = $('good-' + i.id), b = $('buy-' + i.id), flag = row.querySelector('.flag'), em = row.querySelector('em');
    const has = G.own(i.id), locked = i.after && !G.own(i.after) && !has, deco = ['hat', 'carpet', 'decor', 'tune'].includes(i.kind), p = price(i), poor = S.scales < p;
    const on = deco && has && (i.kind === 'tune' ? G.tune === i.value : i.kind === 'decor' ? !!S.decor[i.id] : i.kind === 'hat' ? S.hat === i.id : S.carpet === i.value), kept = i.kind === 'once' && has;
    const pop = row.classList.contains('bought');
    row.className = 'item' + (on ? ' on owned' : deco && has ? ' owned' : kept ? ' owned kept' : locked ? ' locked' : (poor ? ' poor' : ' buyable') + (has ? ' stock' : '') + (i === sale ? ' sale' : '')) + (pop ? ' bought' : '');
    const mark = locked ? ICONS.lock : on || kept || (has && i.kind === 'real') ? ICONS.check : has && !deco ? '×' + has : i === sale ? '−25%' : ''; if (flag.dataset.k !== mark) { flag.dataset.k = mark; flag.innerHTML = mark; }
    em.textContent = locked ? t('Előbb: {0}', t(G.SHOP.find(o => o.id === i.after).name)) : on ? t('Használatban') : '';
    let label;
    if (i.kind === 'gift') {
      if (i.n) row.querySelector('p span').textContent = t(i.text, i.n);
      const n = G.giftsLeft(i.id), free = G.news.supporter, ok = n > 0 && (free || G.news.ads);
      row.className = 'item' + (ok ? ' buyable' : ' poor'); label = n <= 0 ? i.id === 'gift_relic' && G.placedCount() + S.held.length >= G.relics.length ? t('Kész!') : t('Holnap újra') : free ? t('Kérem') : ok ? t('Videó') : t('Most nincs videó');
      b.replaceChildren(...(ok && !free ? [icon('play')] : []), el('span', '', label)); b.disabled = !ok; b.onclick = () => { Sfx.uiTap(); G.askGift(i.id); }; b.style.setProperty('--p', '100%');
      em.textContent = n > 0 ? t('Ma még {0} jár', n) : '';
    } else if (i.kind === 'real') {
      row.className = 'item' + (has ? ' owned kept' : ' buyable'); label = has ? t('Megvan') : G.news.price || t('Megnézem');
      b.replaceChildren(el('span', '', label)); b.disabled = !!has; b.onclick = () => { Sfx.uiTap(); Native.buySupporter(); }; b.style.setProperty('--p', '100%'); em.textContent = has ? t('Köszönjük!') : '';
    } else if (deco && has) { label = i.kind === 'tune' ? on ? t('Leállítom') : t('Lejátszom') : on ? t('Leveszem') : t('Felteszem'); b.textContent = label; b.disabled = false; b.onclick = () => { wear(i, !on); drawShop(); }; }
    else if (kept) { label = t('Megvan'); b.textContent = label; b.disabled = true; }
    else {
      label = t('{0} pikkely', p); b.replaceChildren(icon('scale'), el('span', '', p)); if (p !== listed(i) && !locked) b.append(el('s', '', listed(i)));
      b.style.setProperty('--p', Math.min(100, S.scales / p * 100) + '%'); b.disabled = !!locked || poor || (i.id === 'compass' && !G.lost) || (i.id === 'dust' && !G.recharging()); b.onclick = () => buy(i);
    }
    b.setAttribute('aria-label', t(i.name) + ((i.kind === 'use' || i.kind === 'more') && has ? ` (${has})` : '') + ': ' + label);
  });
}
function drawTip() { // beside the purse: scales for a video, for those who are short of them
  const b = $('tipb'), i = G.SHOP.find(q => q.id === 'gift_scales'); b.hidden = !i || G.news.supporter || !G.news.ads || G.giftsLeft('gift_scales') <= 0; if (b.hidden) return;
  b.replaceChildren(icon('play'), el('span', '', t('+{0} pikkely', i.n))); b.setAttribute('aria-label', t('Videó') + ': ' + t('+{0} pikkely', i.n)); b.onclick = () => { Sfx.uiTap(); G.askGift('gift_scales'); };
}
function redrawShop() { if (G.mode === 'shop') drawShop(); }
function gift(id, ok) { // the answer to a video or a purchase; ok is null while a payment is still on its way
  const no = ok === null ? 'A fizetés folyamatban van. Amint megérkezik, minden magától megnyílik.' : 'A Google Play most nem elérhető. Próbáld meg később!';
  if (G.mode === 'deal' && id === 'support' && !ok) $('dnote').textContent = t(no);
  if (G.mode !== 'shop') return; drawShop();
  say(id === 'support' ? ok ? 'Köszönjük! Morgó ajtaja mostantól neked is nyílik.' : no : ok ? 'Tessék, ez a tiéd!' : 'Most nem jött össze. Próbáld meg később!');
  if (ok) { const row = $('good-' + id); again($('purse'), 'pop'); again($('berry'), 'yay'); if (row) { again(row, 'bought'); confetti(row); } }
}
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function aisle() { // the tab of the shelf now in view
  const top = $('shop').getBoundingClientRect().top + innerHeight * .45, end = $('shop').scrollTop + $('shop').clientHeight >= $('shop').scrollHeight - 4; let k = 0;
  AISLES.forEach((a, n) => { if ($('aisle' + n).getBoundingClientRect().top < top) k = n; }); if (end && $('shop').scrollTop > 0) k = AISLES.length - 1;
  [...$('tabs').children].forEach((b, n) => b.setAttribute('aria-current', n === k));
}
$('shop').addEventListener('scroll', aisle, { passive: true });
function wear(i, on) { Sfx.uiTap(); if (i.kind === 'tune') { G.setTune(on ? i.value : 0); if (on && !G.vol.music) G.setVol('music', 70); return; } if (i.kind === 'decor') { if (on && i.group) G.DECOR.forEach(o => { if (o.group === i.group && o !== i && S.decor[o.id]) { delete S.decor[o.id]; G.decor.set(o.id, false); } }); if (on) S.decor[i.id] = 1; else delete S.decor[i.id]; G.decor.set(i.id, on); G.save(); return; } if (i.kind === 'hat') { S.hat = on ? i.id : ''; G.room.dragon.setHat(S.hat || 'nightcap'); } else { S.carpet = on ? i.value : 0; G.room.setCarpet(S.carpet); } G.save(); }
// Paper bits burst out from behind the item. Three bursts at most, however fast the player buys.
const bursts = [], PAPER = ['#ffc64a', '#7dffe0', '#ff7f6e', '#d9a2ff', '#fff0cf', '#8fe6b0'];
const sweep = box => { const n = bursts.indexOf(box); if (n >= 0) bursts.splice(n, 1); box.remove(); };
function confetti(row) {
  if (calm()) return; while (bursts.length > 2) sweep(bursts[0]);
  const box = el('span', 'confetti'), flip = Math.random() * 6 | 0, R = (a, b) => a + Math.random() * (b - a); box.setAttribute('aria-hidden', 'true');
  for (let k = 0; k < 16; k++) {
    const a = Math.PI * (.98 + k / 15 * 1.04) + R(-.09, .09), far = k % 2 ? R(76, 88) : R(56, 66), b = el('b');
    b.style.cssText = `--c:${PAPER[(k + flip) % 6]};--x:${Math.cos(a) * far | 0}px;--y:${Math.sin(a) * far * .76 | 0}px;--r:${R(120, 300) * (k % 2 ? 1 : -1) | 0}deg;--d:${R(0, .05).toFixed(3)}s`; box.append(b);
  }
  row.firstChild.prepend(box); bursts.push(box); setTimeout(sweep, 1000, box);
}
function buy(i) {
  const p = price(i); if (S.scales < p || (i.kind !== 'use' && i.kind !== 'more' && G.own(i.id))) return;
  S.scales -= p; S.spent += p; Sfx.buy();
  if (i.id === 'compass') G.startCompass(); else if (i.now) G.useNow(i.id); else S.items[i.id] = G.own(i.id) + 1;
  if (i.kind === 'hat' || i.kind === 'carpet' || i.kind === 'decor' || i.kind === 'tune') wear(i, true);
  G.syncMice(); G.refresh(); G.save(); drawShop();
  const row = $('good-' + i.id), b = $('buy-' + i.id); (b.disabled ? row : b).focus({ preventScroll: true });
  say(SOLD[sold++ % SOLD.length]); again($('purse'), 'pop'); again($('berry'), 'yay'); again(row, 'bought');
  confetti(row);
}

// ---------- skill tree ----------
let page = 0, chosen = 'g1', opened = 0, grown = '', drawnPts = -1;
const PAGES = [G.TREE, G.TREE2, G.TREE3], T = () => PAGES[page], leafy = k => k.sky || 0; // 0 the Tree of Knowing, 1 the Sky Tree, 2 the Golden Tree
const ajar = n => !n || (n === 2 ? G.goldOpen() : G.skyOpen());
const can = k => !G.has(k.id) && ajar(leafy(k)) && (!k.after || G.has(k.after)) && (!k.need || k.need.every(G.has)), pays = k => can(k) && k.cost <= G.points();
const shut = n => t(n === 2 ? PART.full ? 'Előbb tanulj meg nyolc képességet az Égi fán' : 'Az Aranyfa a teljes játékban nyílik ki' : PART.full ? 'Előbb tanulj meg nyolc képességet a Tudásfán' : 'Az Égi fa a teljes játékban nyílik ki');
const before = k => !ajar(leafy(k)) ? shut(leafy(k)) : t('Előbb: {0}', (k.need || [k.after]).map(id => t(G.SKILL[id].name)).join(', ')); // why a leaf is still shut
const onPage = n => Object.values(G.SKILL).filter(k => leafy(k) === n);
function openTree() { // with points to spend: the first page where they can be spent, else the first where something could be learned
  hush(); $('hud').hidden = true; G.mode = 'tree'; opened = performance.now(); $('tree').hidden = false; drawTree();
  const find = f => [0, 1, 2].find(n => onPage(n).some(f)), n = G.points() ? find(pays) ?? find(can) ?? page : page; if (n !== page || G.points() && !pays(onPage(n).find(s => s.id === chosen))) turnTo(n); reveal();
}
function turnTo(n) { page = n; const l = onPage(n); chosen = (l.find(pays) || l.find(can) || l[0]).id; $('tree').classList.toggle('sky', n === 1); $('tree').classList.toggle('gold', n === 2); drawTree(); reveal(); }
[0, 1, 2].forEach(n => { $('page' + n).onclick = () => { Sfx.uiTap(); turnTo(n); }; });
function reveal() { const v = $('tree'), b = $('leaf-' + chosen).getBoundingClientRect(), low = innerWidth < 700 ? $('detail').offsetHeight + 24 : 0; v.scrollTop += b.top + b.height / 2 - (90 + (innerHeight - 90 - low) * .62); }
// Where everything grows, in pixels, for the room there is. The three branches bend outwards from one trunk.
function plan() {
  const w = $('branches').clientWidth, side = w >= 640, r = side ? w > 800 ? 36 : 29 : 27, pot = side ? 88 : 96, stem = side ? 76 : 50, top = side ? 94 : page ? 84 : 110, lift = side ? 34 : 26;
  const row = side ? Math.max(76, Math.min(146, (innerHeight - 104 - pot - stem - top - lift) / 4)) : 101, n = page ? 5 : 9, h = Math.round(top + row * (n - 1) + (page && side ? 40 : 0) + lift + stem + pot + (side ? 0 : 36)), cx = w / 2, ground = h - pot, fork = ground - stem;
  const X = side ? w > 800 ? [.25, .215, .195, .2, .22, .235, .225, .245] : [.285, .25, .235, .24, .23, .235, .225, .235] : [.19, .165, .16, .165, .175, .165, .17, .19], M = side ? [-.01, .012, -.02, .008, -.012, .014, -.01, .006, 0] : [0, .012, -.012, .012, 0, -.012, .012, 0, 0];
  const low = fork - (side ? 6 : 36), pts = [0, 1, 2].map(b => (b === 1 ? M : X).slice(0, n).map((x, i) => ({ x: b === 1 ? cx + M[i] * w : b ? w - x * w : x * w, y: low - row * i - (b === 1 ? lift : 0) - (i === 8 && !side ? 26 : 0) })));
  return { w, h, r, side, row, cx, ground, fork, pts };
}
// bark still asleep (2), bark awake (2), outline, the sparks towards a leaf that can be learned, leaves asleep, leaves awake, petals (2), pot (3), soil
const TINT = [['#64402b', '#7d5237', '#a8663a', '#d09a63', '#2b1420', '#ffc64a', ['#28544a', '#214840'], ['#58c48f', '#8fe6b0', '#3fa67c'], '#ffd3e2', '#ffc64a', '#7b2f60', '#5a2348', '#95407a', '#3c2116'],
  ['#8a5f28', '#b98a3e', '#dd9a26', '#ffe9a3', '#3b1710', '#fff3cf', ['#93702c', '#7a5a26'], ['#ffd34d', '#ffeb9c', '#f2a928'], '#fff6df', '#ff9a4a', '#2b6470', '#1c4650', '#3a8290', '#4a2414']];
function growTree2D(g) {
  const [dim0, dim1, lit0, lit1, edge, spark, off, green, petal, heart, clay, clay2, clay3, soil] = TINT[page === 2 ? 1 : 0];
  const { cx, ground, fork, pts, w, h, r } = g, f = v => v.toFixed(1), has = (b, i) => G.has(T()[b][1][i][0]);
  let back = '', bark = '', light = '', leaves = '', bloom = ''; let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const blade = (x, y, a, s, c) => `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)}) scale(${f(s)})" d="M0 0C5-9 17-9 25 0 17 9 5 9 0 0zM3 0h14" fill="${c}" stroke="${page === 2 ? edge : '#0b2422'}" stroke-width="1.6"/>`;
  pts.forEach((p, b) => {
    const chain = [{ x: cx + (b - 1) * 7, y: fork + 34 }, ...p]; let core = '';
    for (let i = 0; i < p.length; i++) {
      const on = has(b, i), a = chain[i], c = chain[i + 1], prev = i ? chain[i - 1] : { x: a.x, y: a.y + 70 }, next = chain[i + 2] || { x: c.x, y: c.y - 60 };
      const c1 = i ? { x: a.x + (c.x - prev.x) / 6, y: a.y + (c.y - prev.y) / 6 } : { x: a.x, y: a.y - (g.side ? 26 : 40) }, c2 = i || b === 1 ? { x: c.x - (next.x - a.x) / 6, y: c.y - (next.y - a.y) / 6 } : { x: c.x - (next.x - c.x) * .5, y: c.y + g.row * .45 };
      const d = `M${f(a.x)} ${f(a.y)}C${f(c1.x)} ${f(c1.y)} ${f(c2.x)} ${f(c2.y)} ${f(c.x)} ${f(c.y)}`, k = [26, 22, 18.5, 15.5, 13, 11, 9, 7.5, 6][i];
      back += `<g fill="${on ? 'var(--lf1,#247a68)' : 'var(--lf0,#12383a)'}" opacity="${on ? .62 : .75}">` + [0, 1, 2, 3, 4].map(q => `<circle cx="${f(c.x + (rnd() - .5) * r * 3.200)}" cy="${f(c.y + (rnd() - .4) * r * 2)}" r="${f(r * (.9 + rnd() * .55))}"/>`).join('') + '</g>';
      bark += `<path d="${d}" stroke="${edge}" stroke-width="${k + 6}"/>`; core += `<path d="${d}" stroke="${on ? lit0 : dim0}" stroke-width="${k}"/><path d="${d}" stroke="${on ? lit1 : dim1}" stroke-width="${k * .22}" transform="translate(${f(-k * .22)} 0)"/>`;
      if (on) light += `<path d="${d}" stroke="var(--glow)" stroke-width="${k + 14}" opacity=".16"/><path d="${d}" stroke="var(--glow)" stroke-width="${f(Math.max(3, k * .32))}"/><path d="${d}" stroke="#fff" stroke-width="1.4"/>`;
      else if (can(G.SKILL[T()[b][1][i][0]])) light += `<path d="${d}" stroke="${spark}" stroke-width="3" stroke-dasharray="1 11"/>`;
      for (const [q, s] of [[.3, 1], [.45, -1], [.6, 1], [.74, -1]]) {
        const m = 1 - q, x = m * m * m * a.x + 3 * m * m * q * c1.x + 3 * m * q * q * c2.x + q * q * q * c.x, y = m * m * m * a.y + 3 * m * m * q * c1.y + 3 * m * q * q * c2.y + q * q * q * c.y;
        if (y < fork + 8) leaves += blade(x, y, s > 0 ? -28 - rnd() * 25 : 208 + rnd() * 25, .8 + rnd() * .35, on ? green[Math.floor(rnd() * 3)] : off[Math.floor(rnd() * 2)]);
      }
      if (on) for (const [dx, dy, s] of [[-1.25, -.75, 1], [1.3, -.55, .8], [1.1, .85, .7]]) bloom += `<g transform="translate(${f(c.x + dx * r)} ${f(c.y + dy * r)}) scale(${s})" stroke="#5a2348" stroke-width="1.5">${[0, 72, 144, 216, 288].map(t => `<ellipse cy="-7" rx="5" ry="6.500" fill="${petal}" transform="rotate(${t})"/>`).join('')}<circle r="4" fill="${heart}"/></g>`;
    }
    bark += core;
  });
  if (!page) { const top = pts[1][8], on = G.has('v9'); for (const b of [0, 2]) { const e = pts[b][7], s = b ? 1 : -1, d = `M${f(e.x - s * r * .4)} ${f(e.y - r * 1.5)}C${f(e.x - s * r)} ${f(e.y - g.row * 1.1)} ${f(top.x + s * r * 4)} ${f(top.y + r * .2)} ${f(top.x + s * r * 1.25)} ${f(top.y)}`; light += `<path d="${d}" stroke="${on ? '#7dffe0' : '#ffc64a'}" stroke-width="${on ? 4 : 2.6}" ${on ? '' : 'stroke-dasharray="1 10"'} opacity="${on || has(b, 7) ? 1 : .45}"/>`; } } // all three branches feed the heart
  const any = [0, 1, 2].some(b => has(b, 0)), y = ground;
  const trunk = `<path d="M${cx - 38} ${y + 14}C${cx - 18} ${y - 6} ${cx - 20} ${fork + 30} ${cx - 19} ${fork + 18}h38C${cx + 20} ${fork + 30} ${cx + 18} ${y - 6} ${cx + 38} ${y + 14}z" fill="${any ? lit0 : dim0}" stroke="${edge}" stroke-width="3"/><path d="M${cx - 9} ${y + 6}C${cx - 5} ${y - 14} ${cx - 9} ${fork + 38} ${cx - 8} ${fork + 26}M${cx + 11} ${y + 6}c-4-12 0-24-3-38" stroke="${edge}88" stroke-width="2.500"/>`;
  const pot = `<ellipse cx="${cx}" cy="${h - 9}" rx="124" ry="9" fill="#0007"/><path d="M${cx - 74} ${y + 12}h148l-17 62c-2 8-8 12-16 12h-82c-8 0-14-4-16-12z" fill="${clay}" stroke="${edge}" stroke-width="3"/><path d="M${cx + 40} ${y + 12}h34l-17 62c-2 8-8 12-16 12h-20c12-20 18-46 19-74z" fill="${clay2}"/><path d="M${cx - 84} ${y}c0-6 168-6 168 0v14c0 6-168 6-168 0z" fill="${clay3}" stroke="${edge}" stroke-width="3"/><ellipse cx="${cx}" cy="${y + 1}" rx="76" ry="7" fill="${soil}" stroke="${edge}" stroke-width="2"/>`
    + `<g stroke="#ffc64a" stroke-width="3">${[-44, 0, 44].map(o => `<path d="M${cx + o - 15} ${y + 52}c-3-18 20-24 25-10 4 12-13 16-14 5"/>`).join('')}<path d="M${cx - 56} ${y + 66}q14 7 28 0t28 0 28 0 28 0"/></g><path d="M${cx - 70} ${y + 11}q70 7 130 0" stroke="${page === 2 ? '#8fd0d8' : '#d58abb'}" stroke-width="2.500"/>`;
  const motes = Array.from({ length: page === 2 ? 44 : 16 }, (_, i) => `<circle class="mote" style="animation-delay:-${f(rnd() * 8)}s" cx="${f(rnd() * w)}" cy="${f(rnd() * h * .85)}" r="${f(1.500 + rnd() * 2)}" fill="${i % 2 ? '#ffc64a' : page === 2 ? '#fff0b8' : '#7dffe0'}" opacity=".7"/>`).join('');
  return `<svg viewBox="0 0 ${w} ${h}" aria-hidden="true" focusable="false"><g fill="none" stroke-linecap="round" stroke-linejoin="round">${back}${pot}${trunk}${bark}${light}${leaves}${bloom}${motes}</g></svg>`;
}
function drawTree() {
  const box = $('branches'), g = plan(), pts = G.points(), key = [L.lang, g.w, g.h, page].join(); drawnPts = pts;
  counter($('pts'), 'point', pts, t('{0}. szint, {1} elkölthető tudáspont', G.level(), pts));
  if (key !== grown) {
    const at = document.activeElement && document.activeElement.id; grown = key; box.style.height = g.h + 'px'; box.className = g.side ? 'side' : ''; box.style.setProperty('--r', g.r + 'px');
    box.replaceChildren(el('div'), ...T().flatMap(([name, list], b) => {
      const s = el('h3', 'sign'), end = g.pts[b][page ? 4 : 7]; s.id = 'sign' + b; s.style.left = end.x + (page ? [.2, 0, -.2][b] * g.r : g.side ? [-.3, -4.5, 1.3][b] * g.r : 0) + 'px'; s.style.top = end.y - g.r - (page ? g.side ? 58 : [46, 60, 46][b] : b === 1 && !g.side ? 0 : 53) + 'px'; if (b === 1) s.hidden = !g.side && !page;
      return [s, ...list.map(([id, n], i) => {
        const e = el('button'), p = g.pts[b][i], fr = el('span', 'fruit'); e.id = 'leaf-' + id; e.style.left = p.x + 'px'; e.style.top = p.y + 'px';
        e.style.setProperty('--w', (g.side ? Math.min(250, g.r + (b ? b === 1 ? g.pts[2][Math.min(i, 7)].x - p.x - g.r * 2 - 4 : g.w - p.x : p.x)) : g.w / 3 - 6) + 'px');
        fr.innerHTML = drawing(id); fr.append(el('span', 'pip')); e.append(fr, el('span', 'nm', t(n))); e.onclick = () => { Sfx.uiTap(); pick(id); }; return e;
      })];
    }));
    if (at && at.startsWith('leaf-') && $(at)) $(at).focus({ preventScroll: true }); // on the other page that leaf does not exist
  }
  const old = box.querySelector('svg'), art = el('div'); art.innerHTML = growTree2D(g); if (!old || !old.parentNode.matches('#branches')) box.firstChild.replaceWith(art.firstChild); else old.replaceWith(art.firstChild);
  T().forEach(([name, list], b) => { $('sign' + b).textContent = t(name) + ' ' + list.filter(k => G.has(k[0])).length + '/' + list.length; });
  [0, 1, 2].forEach(n => { const b = $('page' + n); b.classList.toggle('here', n === page); b.setAttribute('aria-pressed', n === page); });
  T().forEach(([, list], b) => list.forEach(([id, n, cost]) => {
    const e = $('leaf-' + id), k = G.SKILL[id], has = G.has(id), ok = can(k), pip = e.querySelector('.pip');
    e.className = `leaf b${b}` + (has ? ' has' : ok ? ' can' + (pts >= cost ? ' pay' : '') : ' no') + (id === chosen ? ' sel' : '') + (e.classList.contains('bloom') ? ' bloom' : '');
    if (has) pip.innerHTML = ICONS.check; else pip.textContent = cost;
    e.setAttribute('aria-pressed', id === chosen); e.setAttribute('aria-label', `${t(n)}, ${has ? t('megtanulva') : t('{0} pont', cost) + (ok ? '' : ', ' + before(k))}`); e.classList.toggle('heart', id === 'v9');
  }));
  const k = G.SKILL[chosen], has = G.has(k.id), meta = $('smeta'), line = (ic, s) => { const e = el('span'); e.append(icon(ic), s); return e; };
  $('sicon').innerHTML = drawing(k.id); $('sname').textContent = t(k.name); $('stext').textContent = !G.TOUCH ? t(k.text) : k.id === 'v1' ? t('Majdnem kétszer olyan gyorsan jársz.') : t(k.text).replace(/^[A-Z]: ?(.)/, (m, c) => c.toUpperCase()); // no keys on a phone
  meta.replaceChildren(has ? line('check', t('megtanulva')) : line('point', t('{0} pont', k.cost)));
  if (!has && !ajar(page)) meta.append(line('lock', shut(page))); else if (!has && (k.after || k.need)) meta.append(line(can(k) ? 'check' : 'lock', before(k)));
  { const e = G.effect(k.id); if (e) meta.append(line('up', e)); }
  const b = $('learn'); b.disabled = !can(k) || pts < k.cost;
  b.textContent = has ? t('Már tudod') : !can(k) ? t('Még zárva') : pts < k.cost ? t('Még {0} pont kell', k.cost - pts) : t('Megtanulom ({0} pont)', k.cost);
}
function pick(id) { chosen = id; drawTree(); $('leaf-' + id).focus({ preventScroll: true }); }
$('learn').onclick = () => {
  const k = G.SKILL[chosen]; if (!can(k) || G.points() < k.cost) return; S.skills.push(k.id); Sfx.skill(); G.growTree(); G.refresh(); G.save();
  const next = Object.values(G.SKILL).find(o => o.after === k.id && !G.has(o.id)); if (next && leafy(next) === page) chosen = next.id; drawTree(); again($('leaf-' + k.id), 'bloom'); again($('pts'), 'pop');
  if ($('learn').disabled) $('leaf-' + chosen).focus({ preventScroll: true });
};
addEventListener('resize', () => { if (G.mode === 'tree') drawTree(); });
function walkTree(e) { // arrow keys climb the branches
  const m = /^leaf-(\w)(\d)$/.exec(document.activeElement ? document.activeElement.id : ''), d = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code]; if (!m || !d) return;
  e.preventDefault(); const q = T().map(b => b[1][0][0][0]).join(''), id = q[q.indexOf(m[1]) + d[0]] + (+m[2] + d[1]); if (G.SKILL[id]) { pick(id); $('leaf-' + id).scrollIntoView({ block: 'nearest' }); }
}

function close() { hush(); $('shop').hidden = $('tree').hidden = $('talk').hidden = true; }
if (HALL.floors) $('shopx').dataset.t = $('treex').dataset.t = 'Vissza a játékba'; // a cove and a forest are no hall
$('shopx').onclick = $('treex').onclick = back; $('totree').onclick = () => { $('panel').hidden = true; openTree(); };
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (G.mode === 'talk') {
    if (e.code === 'Escape') return endTalk();
    if (speaking) { if (!e.repeat && /^(Space|Enter|KeyE|Digit)/.test(e.code)) { e.preventDefault(); options(); } return; }
    const n = /^(Digit|Numpad)([1-9])$/.exec(e.code), bs = [...$('opts').children]; if (n && bs[n[2] - 1]) { e.preventDefault(); bs[n[2] - 1].click(); return; }
    const d = /ArrowDown|KeyS/.test(e.code) ? 1 : /ArrowUp|KeyW/.test(e.code) ? -1 : 0; if (d && bs.length) { e.preventDefault(); bs[(bs.indexOf(document.activeElement) + d + bs.length) % bs.length].focus(); }
  } else if (G.mode === 'deal') { if (e.code === 'Escape') closeDeal(); } else if (G.mode === 'looks') { if (e.code === 'Escape' && !e.repeat) closeLooks(); }
  else if (G.mode === 'tree' && e.code.startsWith('Arrow')) walkTree(e);
  else if ((G.mode === 'shop' || G.mode === 'tree') && !e.repeat && (e.code === 'Escape' || (e.code === 'KeyT' && G.mode === 'tree' && performance.now() - opened > 200))) back();
});
// ---------- the door that belongs to the full game ----------
function openDeal() {
  G.mode = 'deal'; $('hud').hidden = true; $('deal').hidden = false; const N = window.Native, can = N && N.buySupporter && PART.exists;
  $('dtitle').textContent = t('Teljes játék'); $('dtext').textContent = t('Az első termet végigjátszottad. Szép munka! Az ajtó mögött a teljes játék folytatódik:');
  $('dlist').replaceChildren(...['Tizenhárom új helyszín, a napfényes Üvegkerttől a Víz alatti palotán át az Óriás játékboltig', '672 új ereklye, 112 új gyűjtemény', 'Emeletek, csúszdák, repülő szőnyeg, felhővonat, tengeralattjáró és hőlégballon', 'Az Égi fa és az Aranyfa 30 új képességgel és egy kissárkánnyal', '43 új feladat, új díszek, zsákok, kesztyűk, ásók, és annyi segítő egér, amennyit elbírsz', 'Minden pályán saját fejlesztések, és minden ajándék videó nélkül jár'].map(s => el('li', '', t(s))));
  $('dbuy').hidden = !can; $('dbuy').textContent = G.news.price ? t('Megveszem: {0}', G.news.price) : t('Megveszem'); $('dbuy').onclick = () => { Sfx.uiTap(); $('dnote').textContent = ''; N.buySupporter(); };
  $('dnote').textContent = can ? t('Egyszeri vásárlás, előfizetés nincs. A mentésed veled jön.') : t('A teljes játék az androidos alkalmazásban nyílik meg.');
  $('dback').textContent = t(can ? 'Most nem' : 'Rendben'); $('dback').onclick = closeDeal; $('deal').scrollTop = 0;
}
function closeDeal() { $('deal').hidden = true; $('hud').hidden = false; G.mode = 'play'; G.lock(); }
function dealDone() { if (G.mode === 'deal') { closeDeal(); setTimeout(G.knock, 400); } }
// ---------- how the world is painted ----------
const LOOKS = [['old', 'Eredeti', 'Kékes kőcsarnok, fáklyafény.'], ['a', 'Aranyló mesekönyv', 'Mézszínű napfény, puha ecsetvonások.'], ['b', 'Akvarell és tus', 'Könnyed vízfesték, barna tollrajz.'], ['c', 'Naplemente', 'Barackszín fény, levendula árnyék.']];
let looksFrom = '', looksAt = 0, wish = 'old';
const lookName = () => LOOKS.find(l => l[0] === LOOK)[1];
function openLooks() { // from the start menu or the pause panel, and back to the same place there
  if (G.mode !== 'menu' && G.mode !== 'pause') return; looksFrom = G.mode; looksAt = $('panel').scrollTop; G.mode = 'looks'; $('menu').hidden = $('panel').hidden = true; wish = LOOK;
  $('lookl').replaceChildren(...LOOKS.map(([id, name, text]) => { const b = el('button'), i = el('img'); i.src = `img/look-${id}.jpg`; i.alt = ''; i.width = 480; i.height = 270; b.dataset.id = id; b.append(i, el('b', '', t(name)), el('span', '', t(text))); if (id === LOOK) { b.append(icon('check')); b.setAttribute('aria-label', `${t(name)}, ${t('Ez van most')}. ${t(text)}`); } b.onclick = () => { Sfx.uiTap(); wish = id; drawLooks(); }; return b; }));
  $('looks').hidden = false; $('looks').scrollTop = 0; drawLooks(); if (!G.TOUCH) $('lookl').children[LOOKS.findIndex(l => l[0] === LOOK)].focus({ preventScroll: true });
}
function drawLooks() { for (const b of $('lookl').children) b.setAttribute('aria-pressed', b.dataset.id === wish); const now = wish === LOOK; $('lookgo').disabled = now; $('lookgo').textContent = t(now ? 'Ez van most' : 'Ezt választom'); }
function closeLooks() {
  if (G.mode !== 'looks') return; $('looks').hidden = true; G.mode = looksFrom; const pause = looksFrom === 'pause'; $(pause ? 'panel' : 'menu').hidden = false; if (pause) $('panel').scrollTop = looksAt; (pause ? $('tolooks') : $('halls').lastChild).focus({ preventScroll: true });
}
$('tolooks').onclick = () => { Sfx.uiTap(); openLooks(); }; $('lookx').onclick = () => { Sfx.uiTap(); closeLooks(); }; $('lookgo').onclick = () => G.setLook(wish, looksFrom === 'menu');
window.UI = { price, ctx, openLooks, closeLooks, lookName, gift, redrawShop, back, talk, openShop, openTree, close, tick, questLine, focus: () => G.focusOn(who), openDeal, closeDeal, dealDone, options, get speaking() { return speaking; } };
G.boot();
})();
