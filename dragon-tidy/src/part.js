// Sárkányrend – which hall is being played. The first is free; the glass garden behind the door belongs to the full game.
(() => {
  'use strict';
  const KEY = 'sarkanyrend-v2', N = window.Native, OWN = ['stacks', 'total', 'placed', 'bag', 'time', 'won', 'pos', 'webs', 'job', 'chores', 'can', 'haul'];
  let d = null, news = {}, look = null; // look: after a new game the save holds nothing else
  if (N) { try { const x = JSON.parse(N.load()); if (x && x.v) d = x; else if (x && x.look) look = x.look; } catch (e) { } try { news = JSON.parse(N.status()); } catch (e) { } }
  if (!d) try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v) d = x; else if (x && x.look && !look) look = x.look; } catch (e) { }
  // what a put-away hall was worth, worked out from its save alone
  const worth = (d, n0) => { const L = P.relics(n0) || [], put = Array.isArray(d.placed) ? d.placed : [], left = [...(typeof d.stacks === 'string' ? d.stacks : '')].reduce((a, c) => a + (parseInt(c, 36) || 0), 0) + (Array.isArray(d.bag) ? d.bag : []).reduce((a, b) => a + b, 0), n = {};
    for (const r of L) if (!put.includes(r.id)) n[r.cat] = 1;
    return d.stacks ? [Math.max(0, d.total - left) + put.length * 40, new Set(L.map(r => r.cat)).size - Object.keys(n).length] : [0, 0]; };
  const P = window.PART = { n: 1, relics: n => [null, window.RELICS, window.RELICS2, window.RELICS3][n] || (window.RELICSN || {})[n], has: n => !!P.relics(n) && (n < 4 || !!window.HALLS_BUILT && window.HALLS_BUILT.includes(n)), exists: !!window.RELICS2, tower: !!window.RELICS3, full: !!news.supporter || !!window.WEB_FULL, // the browser version may be opened by its page
    // The save as it would be after walking through the door: this hall is put away, the other one taken out.
    swap(d, here, to, xp, shelves) {
      const q = { ...d, rooms: { ...(d.rooms || {}) } }, away = { xp, shelves }; for (const k of OWN) { away[k] = d[k]; delete q[k]; }
      const back = q.rooms[to]; q.rooms[here] = away; delete q.rooms[to]; q.part = to;
      if (back) for (const k of OWN) q[k] = back[k]; else Object.assign(q, { stacks: '', total: 0, placed: [], bag: [0, 0, 0], time: 0, won: false, pos: {}, webs: {}, job: {}, chores: {}, can: 0 });
      return q;
    } };
  // how the world is painted: old = as it always was, a = storybook, b = watercolour and ink, c = sunset. Chosen in the settings.
  { const ok = l => ['a', 'b', 'c'].includes(l) ? l : 'old', q = /[?&]look=(\w+)/.exec(location.search), h = document.documentElement; P.look = ok(d ? d.look : look); window.LOOK = q ? ok(q[1]) : P.look; if (LOOK === 'old') h.removeAttribute('data-look'); else h.dataset.look = LOOK; } // the panels take their colours from data-look (src/looks.css)
  if (d && d.part > 1) {
    if (P.full && P.has(d.part)) P.n = d.part;
    else { d = P.swap(d, d.part, 1, ...worth(d, d.part)); const j = JSON.stringify(d); if (N) N.save(j); try { localStorage.setItem(KEY, j); } catch (e) { } } // the purchase was taken back
  }
  // Hall 1 has a landing place too, but only once another hall has been visited: for new players nothing gives the secret away.
  P.pad1 = P.n === 1 && P.full && !!(d && d.rooms && Object.keys(d.rooms).some(n => n > 1));
})();
