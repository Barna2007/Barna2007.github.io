// Stand-ins until the relics of halls 4–8 are ready.
window.RELICSN = window.RELICSN || {}; for (let n = 4; n < 9; n++) if (!window.RELICSN[n]) window.RELICSN[n] = window.RELICS3.slice(0, 48).map((r, i) => Object.assign({}, r, { id: r.id + '_h' + n, cat: Math.floor(i / 6) }));
