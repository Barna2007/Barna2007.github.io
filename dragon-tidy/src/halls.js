// Sárkányrend – the measures of the three halls, shared by the room, the rules and the small extras. Loaded after part.js.
(() => {
  'use strict';
  const six = [-12.5, -7.5, -2.5, 2.5, 7.5, 12.5];
  window.HALLS = [null, {
    name: 'A kincstár', cats: ['Koronák', 'Kelyhek', 'Könyvek', 'Fegyverek', 'Drágakövek', 'Bájitalok', 'Hangszerek', 'Órák', 'Lábbelik', 'Szobrok'], icon: 0,
    shelfZ: [-9, -4.5, 0, 4.5, 9], hx: 16, hz: 12, hy: 8, chestX: [-4.5, 0, 4.5], stallX: 10.2, treeX: -10.2, startZ: 8, startPitch: -.06, nx: 108, nz: 82, deep: 44, high: 14, kept: () => false,
    piles: [[-4.3, -5.4, 2.2, 1.7], [4.4, -5.2, 2.2, 1.75], [-4.1, 0, 2, 1.4], [4.2, .3, 2, 1.45], [-4.4, 5.2, 1.9, 1.25], [4.3, 5.1, 1.9, 1.2],
      [-11.6, -8.6, 2.2, 1.7], [11.6, -8.7, 2.2, 1.7], [-12, -3.6, 2, 1.55], [12, -3.4, 2.1, 1.5], [-11.8, 1.9, 2.1, 1.5], [11.9, 1.8, 2, 1.6],
      [-12, 6.2, 1.8, 1.3], [12.1, 6.1, 1.8, 1.25], [-8.1, 3, 1.6, 1.1], [8.2, 3.2, 1.6, 1.15], [-6.6, -9.4, 1.5, 1.2], [6.7, -9.3, 1.5, 1.2], [-8, -2.4, 1.5, 1], [8, -2.6, 1.5, 1.05]]
  }, {
    name: 'Az Üvegkert', cats: ['Maszkok', 'Kulcsok', 'Lámpások', 'Kagylók', 'Tojások', 'Teáskannák', 'Műszerek', 'Játékok', 'Növények', 'Gombák', 'Hajók', 'Csengők'], icon: 20,
    shelfZ: six, hx: 24, hz: 16, hy: 10, chestX: [8, 12.5, 17], stallX: -11, treeX: -18.5, startZ: 13.7, startPitch: -.1, nx: 160, nz: 108, deep: 54, high: 18, kept: (x, z) => Math.abs(x) < 4.7 && z > 11.9, // nothing lies on the steps
    balloon: [0, 8.6], // where the balloon comes down once the garden is tidy
    piles: [[-5.4, -8.6, 2.6, 1.7], [5.3, -8.8, 2.6, 1.7], [-6.2, -2.8, 2.2, 1.5], [6.3, -2.6, 2.2, 1.45], [-6, 3.6, 2.3, 1.4], [6.1, 3.4, 2.3, 1.45], [-6.6, 10.2, 2, 1.15], [6.8, 9.8, 2, 1.1],
  [-13.1, -12, 2.2, 1.6], [13.1, -12.1, 2.2, 1.6], [-13.2, -5, 2.7, 1.85], [13.2, -5.1, 2.7, 1.8], [-13, 3.4, 2.6, 1.7], [13.1, 3.6, 2.6, 1.75], [-12.6, 10.3, 2.2, 1.35], [12.9, 9.6, 2.2, 1.3],
  [-19.6, -11.2, 2, 1.55], [19.7, -11, 2, 1.55], [-20, -5.2, 2.3, 1.75], [20, -5, 2.3, 1.7], [-20, .6, 1.9, 1.5], [20.1, .4, 1.9, 1.5], [-19.8, 5.3, 2.2, 1.6], [19.9, 5.5, 2.2, 1.65], [-20, 11, 1.9, 1.3], [20.2, 10.8, 1.9, 1.25],
  [-2.2, -6.2, 1.5, 1], [2.4, -5.9, 1.5, 1], [-3.4, 6.9, 1.4, .9], [3.6, 6.7, 1.4, .9]]
  }, {
    name: 'A Csillagtorony', cats: ['Bolygók', 'Rakéták', 'Sapkák', 'Esernyők', 'Párnák', 'Sütemények', 'Robotok', 'Perselyek', 'Szemüvegek', 'Varázspálcák', 'Hógömbök', 'Postaládák'], icon: 40,
    shelfZ: six, hx: 22, hz: 18, hy: 12, chestX: [-15, -10.5, -6], stallX: 9, treeX: 15.5, startZ: 13, startPitch: -.02, nx: 148, nz: 120, deep: 54, high: 18, kept: (x, z) => Math.abs(x) < 2.6 && z > 11.6 || Math.abs(x - 5.2) < .9 && z > 15.8, // the landing place, and the cat's
    balloon: [0, 15.4],
    piles: [[-6, -10.4, 2.3, 1.6], [6.1, -10.2, 2.3, 1.6], [-7.4, -4.6, 2.5, 1.75], [7.3, -4.8, 2.5, 1.7], [-7.8, 1.4, 2.4, 1.6], [7.7, 1.2, 2.4, 1.65], [-6, 6.8, 2.2, 1.35], [6.2, 6.6, 2.2, 1.35],
      [-12.8, -12.6, 2.3, 1.6], [12.9, -12.5, 2.3, 1.6], [-13.4, -7.2, 2.3, 1.7], [13.3, -7, 2.3, 1.75], [-13.6, -1.6, 2.4, 1.75], [13.6, -1.4, 2.4, 1.7], [-13.2, 4.2, 2.3, 1.6], [13.4, 4.4, 2.3, 1.55], [-11.6, 9.4, 2, 1.25], [11.4, 9.6, 2, 1.25],
      [-18.2, -9.8, 1.9, 1.5], [18.1, -9.9, 1.9, 1.5], [-18.4, -4.8, 1.9, 1.55], [18.3, -4.7, 1.9, 1.55], [-18.3, .2, 1.9, 1.5], [18.4, .3, 1.9, 1.5], [-18.2, 5.2, 1.9, 1.45], [18.2, 5.3, 1.9, 1.45], [-17.8, 10.2, 1.8, 1.25], [17.9, 10, 1.8, 1.2],
      [-2.6, -7.6, 1.6, 1.1], [2.7, -7.4, 1.6, 1.1], [-3, 9.8, 1.4, .9], [3.4, 9.6, 1.4, .9]]
  }];
  for (const k in window.HALLSN || {}) { const H = window.HALLS[k] = window.HALLSN[k]; Object.assign(H, { icon: 100 * k, nx: Math.ceil(H.hx * 2 / .3), nz: Math.ceil(H.hz * 2 / .3), hy: 14 }, H); } // from src/hall4.js … hall8.js
  if (window.PART.pad1) Object.assign(window.HALLS[1], { balloon: [-7.4, 8.4], balloonSize: .72, balloonPad: .6 }); // a small balloon fits under the vault
  window.HALL = window.HALLS[window.PART.n];
})();
