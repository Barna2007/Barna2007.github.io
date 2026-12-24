// Sárkányrend – which hall is being played. The first is free; the glass garden behind the door belongs to the full game.
(() => {
  'use strict';
  const KEY = 'sarkanyrend-v2', N = window.Native, OWN = ['stacks', 'total', 'placed', 'bag', 'time', 'won', 'pos', 'webs', 'job'];
  let d = null, news = {};
  if (N) { try { const x = JSON.parse(N.load()); if (x && x.v) d = x; } catch (e) { } try { news = JSON.parse(N.status()); } catch (e) { } }
  if (!d) try { const x = JSON.parse(localStorage.getItem(KEY)); if (x && x.v) d = x; } catch (e) { }
  // what a put-away hall was worth, worked out from its save alone
  const worth = d => { const L = window.RELICS2 || [], put = d.placed || [], left = [...(d.stacks || '')].reduce((a, c) => a + (parseInt(c, 36) || 0), 0) + (d.bag || []).reduce((a, b) => a + b, 0), n = {};
    for (const r of L) if (!put.includes(r.id)) n[r.cat] = 1;
    return d.stacks ? [Math.max(0, d.total - left) + put.length * 40, new Set(L.map(r => r.cat)).size - Object.keys(n).length] : [0, 0]; };
  const P = window.PART = { n: 1, exists: !!window.RELICS2, full: !!news.supporter || !!window.WEB_FULL, // the browser version may be opened by its page
    // The save as it would be after walking through the door: this hall is put away, the other one taken out.
    swap(d, here, xp, shelves) {
      const to = here === 2 ? 1 : 2, q = { ...d, rooms: { ...(d.rooms || {}) } }, away = { xp, shelves }; for (const k of OWN) { away[k] = d[k]; delete q[k]; }
      const back = q.rooms[to]; q.rooms[here] = away; delete q.rooms[to]; q.part = to;
      if (back) for (const k of OWN) q[k] = back[k]; else Object.assign(q, { stacks: '', total: 0, placed: [], bag: [0, 0, 0], time: 0, won: false, pos: {}, webs: {}, job: {} });
      return q;
    } };
  if (d && d.part === 2) {
    if (P.exists && P.full) P.n = 2;
    else { const x = d.rooms && d.rooms[1]; const q = P.swap(d, 2, ...worth(d)); if (x) { d = q; const j = JSON.stringify(d); if (N) N.save(j); try { localStorage.setItem(KEY, j); } catch (e) { } } } // the purchase was taken back
  }
})();
