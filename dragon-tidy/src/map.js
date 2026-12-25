// Sárkányrend – the world map: eight islands on an old chart and a balloon that flies between them.
// WorldMap.open(list, here, go) · list = [{ n, name, open, percent, won, hint, text? }] · go(n) is called after the flight.
(() => {
'use strict';
const t = (...a) => window.L ? L.t(...a) : a[0], NS = 'http://www.w3.org/2000/svg', INK = '#2b1420';
const P = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, N = 'stroke="none"';
const C = (x, y, r, f, s = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${s}/>`;
const E = (x, y, a, b, f, s = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${f}" ${s}/>`;
const R = (x, y, w, h, r, f, s = '') => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${f}" ${s}/>`;
const at = (x, y, k, body, turn = 0) => `<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
const W = w => `stroke-width="${w}"`, S = (c, w) => `stroke="${c}" stroke-width="${w}"`;
const rope = (d, c, w = 3, o = 3) => P(d, 'none', W(w + o)) + P(d, 'none', S(c, w));
const five = (x, y, r, f = '#ffc64a', s = '') => { let d = ''; for (let k = 0; k < 10; k++) { const a = k / 5 * Math.PI, q = k % 2 ? r * .48 : r; d += (k ? 'L' : 'M') + (x + Math.sin(a) * q).toFixed(1) + ' ' + (y - Math.cos(a) * q).toFixed(1); } return P(d + 'z', f, s); };
const spark = (x, y, r, f = '#fff1d2') => P(`M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}z`, f, N);
const coins = a => a.map(([x, y, r = 3.4]) => C(x, y, r, '#ffc64a', W(1.4)) + C(x, y, r * .45, '#fff1a8', N)).join('');
const cloud = (x, y, k, f = '#fff', s = '#d5e6ee') => at(x, y, k, P('M-20 8c-11 0-12-13-2-15 0-11 16-14 20-5 9-6 19 0 16 9 9 2 7 11-3 11z', f) + P('M-17 4c8 4 22 4 28 1', 'none', S(s, 2.4)));
const palm = (x, y, k, turn = 0) => at(x, y, k, P('M-2 0c1-14 0-24-5-34l5-1c6 11 7 22 6 35z', '#b87345') + P('M-1-9h5M-2-18h5M-4-26h5', 'none', W(1.4)) + P('M-5-35c-7-7-18-6-23 2 8-2 11 0 13 6 3-5 6-7 10-8zM-4-35c3-10 14-14 22-8-7 1-9 4-10 9-4-3-8-3-12-1zM-5-35c-10 1-14 9-11 18 3-6 7-7 12-7zM-4-35c10-1 17 6 16 16-4-5-9-6-14-6z', '#4fae62') + C(-4, -32, 2.6, '#7a4526', W(1.4)), turn);
const pine = (x, y, k, a = '#3f9a7a', snow = true) => at(x, y, k, R(-2, -5, 4, 7, 1, '#7a4526') + P('M0-32l7 11H4l6 9H6l7 9h-26l7-9h-4l6-9h-3z', a) + (snow ? P('M0-32l5 8c-3 2-7 2-10 0zM-9-6l2-3c4 2 9 2 14 0l2 3z', '#fff', N) : '') + P('M0-32l7 11H4l6 9H6l7 9h-26l7-9h-4l6-9h-3z'));
const gem = (x, y, w, h, f, g, turn = 0) => at(x, y, 1, P(`M0 ${-h}l${w} ${h * .24}V0H${-w}V${-h * .76}z`, f) + P(`M0 ${-h}l${w} ${h * .24}V0H${w * .25}V${-h * .66}z`, g, N) + P(`M0 ${-h}l${w} ${h * .24}V0H${-w}V${-h * .76}zM${-w} ${-h * .76}L${w * .25} ${-h * .66} ${w} ${-h * .76}M${w * .25} ${-h * .66}V0`, 'none', W(1.6)), turn);
const morgo = (x, y, k) => at(x, y, k, P('M-8-12c-7-1-9-7-8-13 4 5 10 5 13 9zM8-12c7-1 9-7 8-13-4 5-10 5-13 9z', '#fff1d2') + P('M-14-3c-6-6-11-4-12 1 3 0 3 2 2 5 4-1 6 1 10 2zM14-3c6-6 11-4 12 1-3 0-3 2-2 5-4-1-6 1-10 2z', '#b8392c') + P('M-4-15L0-23l4 8z', '#b8392c')
  + P('M0-16c11 0 16 7 15 15-1 4 2 7 0 11-3 6-9 7-15 7s-12-1-15-7c-2-4 1-7 0-11-1-8 4-15 15-15z', '#f0703a') + E(0, 9, 11.5, 6.5, '#ffd9a0', N) + C(-4, 6, 1.3, INK, N) + C(4, 6, 1.3, INK, N) + P('M-6 10c3 4 9 4 12 0M-10-3c2 3 6 3 7 0M3-3c1 3 5 3 7 0', 'none', W(2)));

// ---------- the eight little pictures, 120 × 104, standing on y = 96 ----------
const ART = [null,
  // the dragon's cave
  P('M7 96C5 76 16 66 21 50 28 27 42 10 60 9c19 0 32 15 40 40 6 16 15 27 13 47z', '#a3806c') + P('M78 14c10 8 16 20 22 35 6 16 15 27 13 47H92c4-30-2-58-14-82z', '#7d5c52', N) + P('M7 96C5 76 16 66 21 50 28 27 42 10 60 9c19 0 32 15 40 40 6 16 15 27 13 47z')
  + P('M35 27c4-9 14-18 25-18 9 0 16 4 22 10-4 6-9 2-12 7-5 5-10-1-15 4-6 4-12 3-20-3z', '#6fb05c') + P('M22 58l8-5M17 74l7 2M96 52l-7-3M103 74l-7 3M88 36l-5 2', 'none', W(1.8))
  + P('M27 96c-3-31 11-51 33-51s36 20 33 51z', '#38161f') + P('M36 96c-2-26 8-42 24-42s26 16 24 42z', '#a8432c', 'stroke="none" opacity=".75"') + P('M43 96c-1-20 5-32 17-32s18 12 17 32z', '#ff9a3c', 'stroke="none" opacity=".7"')
  + P('M20 97c6-10 15-12 22-12 6-8 30-8 36 0 8 0 17 3 22 12z', '#ffc64a') + coins([[31, 92, 4], [46, 91, 4], [75, 92, 4], [89, 93, 4], [60, 93, 4.4]]) + morgo(60, 75, .84)
  + [[26, 64], [94, 64]].map(([x, y]) => P(`M${x - 7} ${y + 12}h14l-3 5h-8z`, '#7a4526', W(1.6)) + R(x - 3, y, 6, 12, 1.5, '#fff1d2', W(1.6)) + P(`M${x} ${y - 11}c5 5 4 9 0 9s-5-4 0-9z`, '#ffb02e', W(1.4)) + C(x, y - 5, 9, '#ffd24a', 'stroke="none" opacity=".25"')).join('')
  + P('M78 47h7l-7 8h7M89 36h5l-5 6h5', 'none', S('#fff1d2', 2.6)),
  // the glasshouse
  P('M8 95V66c0-13 10-20 24-20v49zM112 95V66c0-13-10-20-24-20v49z', '#a8ecdf') + P('M29 95V48c0-20 14-32 31-32s31 12 31 32v47z', '#c6f7ec')
  + P('M12 94c0-9 5-14 9-9 2-8 9-8 10 0v9zM108 94c0-9-5-14-9-9-2-8-9-8-10 0v9z', '#3f9a5e', N) + at(42, 94, .84, P('M0 0C-1-14 1-24 0-34', 'none', S('#2f7a48', 3)) + P('M0-30c-10-8-14-2-14 5 5-2 10-1 14 2 4-4 8-5 13-3 0-8-6-11-13-4zM0-16c-8-6-12-2-13 3 5 0 9 1 13 4 4-4 8-4 12-3-1-6-6-9-12-4z', '#4fae62', W(1.6))) + at(79, 94, .8, P('M0 0v-24', 'none', S('#2f7a48', 3)) + P('M0-8c8-8 12-3 13 1-5 0-9 1-13 5zM0-14c-8-8-12-3-13 1 5 0 9 1 13 5z', '#4fae62', W(1.6)) + [0, 72, 144, 216, 288].map(a => `<ellipse cx="0" cy="-6" rx="4.400" ry="5.600" fill="#ff8fae" stroke-width="1.5" transform="translate(0 -28) rotate(${a})"/>`).join('') + C(0, -28, 3.4, '#ffc64a', W(1.4)))
  + P('M29 52h62M29 74h62M44 21v74M76 21v74M8 70h21M91 70h21M18 50v45M102 50v45', 'none', S('#fff', 3)) + P('M60 16C48 22 44 34 44 52M60 16c12 6 16 18 16 36', 'none', S('#fff', 3)) + P('M35 44c1-8 5-13 10-17M13 68c0-5 2-8 5-10', 'none', 'stroke="#fff" stroke-width="4" opacity=".85"')
  + P('M8 95V66c0-13 10-20 24-20h-3M112 95V66c0-13-10-20-24-20h3M29 95V48c0-20 14-32 31-32s31 12 31 32v47') + P('M50 95V74c0-13 20-13 20 0v21z', '#2f9d8c') + P('M54 91V75c0-7 12-7 12 0v16z', '#ffe9a0', W(1.6)) + P('M60 70v21', 'none', W(1.6)) + P('M4 92h112v5H4z', '#e8d3a4')
  + P('M55 16c0-3 2-5 5-5s5 2 5 5z', '#ffc64a') + P('M60 11V4', 'none', W(3)) + C(60, 5, 3.4, '#ffc64a') + P('M4 92c1-6 7-8 10-3 4-4 9-1 8 3zM98 92c0-5 5-7 8-3 4-4 10-2 10 3z', '#6cc06e') + C(11, 89, 2, '#ff8fae', W(1.2)) + C(109, 89, 2, '#ffc64a', W(1.2)),
  // the star tower
  P('M37 5a10 10 0 100 17 12 12 0 010-17z', '#ffe9a0', W(1.7)) + five(98, 20, 6, '#ffe9a0', W(1.6)) + five(13, 48, 4.4, '#ffe9a0', W(1.5)) + spark(104, 44, 6) + spark(46, 9, 4)
  + P('M46 94l4-50h22l4 50z', '#8f79d6') + P('M63 44h9l4 50H64z', '#6a55b4', N) + P('M46 94l4-50h22l4 50z') + P('M49 60h24M47 76h27', 'none', S('#c9b8ff', 2)) + P('M42 44h38l-5 8H47z', '#ffc64a') + P('M43 44V32h36v12z', '#fff1d2') + P('M48 44v-6c0-5 7-5 7 0v6zM67 44v-6c0-5 7-5 7 0v6zM57.500 44v-6c0-5 7-5 7 0v6z', '#4a3a94', W(1.5))
  + P('M38 33C50 26 56 16 61 5c5 11 11 21 23 28z', '#4a5bc4') + P('M61 5c5 11 11 21 23 28H67c0-10-2-20-6-28z', '#35429c', N) + P('M38 33C50 26 56 16 61 5c5 11 11 21 23 28z') + spark(57, 25, 4, '#ffe9a0') + spark(68, 29, 3, '#ffe9a0') + five(61, 5, 6.5)
  + P('M56 73c0-8 10-8 10 0v7H56z', '#ffd978') + P('M61 67v13M56 74h10', 'none', W(1.4)) + `<g transform="rotate(-32 86 52)">${P('M76 48h16v9H76z', '#d99a34')}${P('M92 46h11v13H92z', '#ffc64a')}</g>` + P('M83 58l-5 8M85 58l4 9', 'none', W(2.6))
  + cloud(32, 87, 1.15) + cloud(88, 88, 1.2) + cloud(60, 93, 1.05, '#f3f0ff', '#cdc4ee') + cloud(103, 70, .5),
  // the pirate bay
  P('M80 96c0-9 6-14 15-14s18 5 19 14z', '#a98a90') + P('M89 84l3-46h13l3 46z', '#fff8ea') + P('M90 72l1-12h15l1 12zM91.500 49l.600-9h12l.600 9z', '#e4463c', N) + P('M89 84l3-46h13l3 46z') + R(88, 34, 21, 5, 2, '#7a4526') + P('M93 34V24h11v10z', '#ffe27a') + P('M90 24l8.500-9 8.500 9z', '#e4463c') + P('M87 28L72 22v12zM110 28l9-4v8z', '#ffe27a', 'stroke="none" opacity=".7"')
  + palm(15, 93, .95, -8) + P('M44 72V8M68 74V20', 'none', W(5.5)) + P('M44 72V8M68 74V20', 'none', S('#a8663a', 2.4)) + P('M44 7c7-4 10 3 17-1v9c-7 4-10-3-17 1z', INK, W(1.4)) + C(52, 10, 2, '#fff', N)
  + P('M28 21c9 3 21 3 31 0 4 10 4 20 0 30-10-4-22-4-31 0 4-10 4-20 0-30z', '#fff8ea') + P('M36 23c3 9 3 17 0 26M52 23c3 9 3 17 0 26', 'none', S('#2fa89c', 5)) + P('M28 21c9 3 21 3 31 0 4 10 4 20 0 30-10-4-22-4-31 0 4-10 4-20 0-30z') + P('M58 30c6 2 13 2 19 0 3 8 3 17 0 25-6-3-13-3-19 0 3-8 3-17 0-25z', '#fff8ea') + P('M67 32c2 7 2 14 0 21', 'none', S('#f0803c', 5)) + P('M58 30c6 2 13 2 19 0 3 8 3 17 0 25-6-3-13-3-19 0 3-8 3-17 0-25z')
  + P('M17 58l12 9h44l6-14 9 2c0 15-6 27-14 33H34C24 83 18 72 17 58z', '#b8693a') + P('M73 67l6-14 9 2c0 15-6 27-14 33H62c8-5 11-12 11-21z', '#8a4a2a', N) + P('M17 58l12 9h44l6-14 9 2c0 15-6 27-14 33H34C24 83 18 72 17 58z') + P('M21 70c12 6 46 7 63 0', 'none', S('#ffc64a', 2.6)) + [36, 48, 60].map(x => C(x, 80, 2.8, '#ffd978', W(1.6))).join('') + P('M18 58L6 51', 'none', W(4)) + P('M72 84l2-9', 'none', W(1.4))
  + P('M2 91c7-7 12 2 19-2s12 2 19-2 12 2 19-2 12 2 19-2 12 2 19-2 12 0 19 0v9H4z', '#5fd0cc', W(1.8)) + P('M12 94c5-2 9 1 13-1M46 94c5-2 9 1 13-1M82 94c5-2 9 1 13-1', 'none', S('#d8fff8', 1.8)),
  // the crystal mine
  P('M4 96L25 48l10 6L58 12l17 25 9-6 32 65z', '#8a68d8') + P('M58 12l17 25 9-6 32 65H78l4-28-14-15z', '#6546b0', N) + P('M58 12l-9 17 8 4 5 9 5-12 2-1z', '#d9c6ff', N) + P('M4 96L25 48l10 6L58 12l17 25 9-6 32 65z') + P('M24 62l-6 12M36 54l3 10M88 46l6 14', 'none', W(1.7))
  + gem(20, 78, 6.5, 32, '#ff8fd0', '#e4569a', -14) + gem(31, 72, 4.5, 20, '#ffc0e4', '#f07ab8', 10) + gem(96, 78, 7, 38, '#7deaff', '#38b0dc', 12) + gem(84, 60, 4.5, 20, '#c8f8ff', '#6cd0ea', -8) + gem(107, 88, 4.5, 20, '#ffe27a', '#f0a52a', 22)
  + P('M35 96V68c0-24 46-24 46 0v28z', '#2a1650') + C(58, 74, 15, '#ffb84a', 'stroke="none" opacity=".28"') + P('M31 96l4-36h8l-2 36zM85 96l-4-36h-8l2 36z', '#b8743f') + P('M28 52h60v9H28z', '#d08d50') + P('M34 56h9M70 57h11', 'none', W(1.4)) + P('M58 61v5', 'none', W(2)) + P('M53 66h10l-1 9h-8z', '#ffe27a', W(1.7))
  + P('M43 98l8-13M73 98l-8-13M46 93h24', 'none', S('#d8dfe8', 2.4)) + coins([[49, 78, 4], [57, 76, 4.6], [66, 78, 4]]) + P('M41 79h34l-4 14H45z', '#3f8fd8') + P('M64 79h11l-4 14h-8z', '#2a66a8', N) + P('M41 79h34l-4 14H45z') + P('M39 79h38', 'none', W(5)) + P('M39 79h38', 'none', S('#ffc64a', 2)) + C(50, 95, 4, '#8d97a5') + C(66, 95, 4, '#8d97a5')
  + gem(12, 97, 5, 20, '#c79aff', '#9660e0', -16) + gem(105, 98, 4, 13, '#ff8fd0', '#e4569a', 6) + spark(20, 38, 6) + spark(101, 32, 6) + spark(74, 16, 4),
  // the giants' library
  P('M16 82h88v14H16z', '#a8343c') + P('M20 85.500h84v7H20z', '#fff1d2', W(1.6)) + P('M24 89h78', 'none', S('#d9b98a', 1.4)) + P('M10 70h90v12H10z', '#2f8a6a') + P('M10 73.500h85v5.500H10z', '#fff1d2', W(1.6)) + P('M14 76h78', 'none', S('#d9b98a', 1.4))
  + P('M60 67C46 56 27 55 8 59V20c19-5 38-3 52 8 14-11 33-13 52-8v39c-19-4-38-3-52 8z', '#c8803a') + P('M60 62C47 52 30 50 13 53V15c17-4 34-1 47 9 13-10 30-13 47-9v38c-17-3-34-1-47 9z', '#fff6dc') + P('M60 24c13-10 30-13 47-9v38c-17-3-34-1-47 9 3-12 3-26 0-38z', '#f5e0b0', N) + P('M60 62C47 52 30 50 13 53V15c17-4 34-1 47 9 13-10 30-13 47-9v38c-17-3-34-1-47 9zM60 24v38')
  + C(36, 32, 7.5, '#ffb02e', W(1.7)) + P('M36 19.500v-2M36 46.500v-2M23.500 32h-2M50.500 33h-2M27 23l-1.500-1.500M45 24l1.500-1.500M27 41l-1.500 1.500M45 42l1.500 1.500', 'none', S('#e4673c', 2.4)) + P('M69 28c9-5 19-7 30-6M69 36c9-5 19-7 30-6M69 44c9-5 14-6 20-6.500', 'none', S('#b08a5c', 2.2))
  + P('M51 96V82c0-11 18-11 18 0v14z', '#7a3d24') + P('M55 93V83c0-6 10-6 10 0v10z', '#ffd978', W(1.5)) + P('M80 96l10-42M91 98l10-42', 'none', W(5)) + P('M80 96l10-42M91 98l10-42', 'none', S('#d99a5a', 2.2)) + P('M83 87l10 2M85 78l10 2M87.500 69l10 2M89.500 60l10 2', 'none', S('#d99a5a', 2.4))
  + P('M28 82V68h7v14z', '#8a4bb0', W(1.6)) + P('M35 82V65h6v17z', '#ffc64a', W(1.6)) + P('M42 82l3-16 6 1-3 15z', '#e4566a', W(1.6)) + at(22, 6, 1, P('M-7-4l11-2 4 9-11 3z', '#fff6dc', W(1.6)) + P('M-3-1l6-1M-2 2l6-1', 'none', S('#b08a5c', 1.4))) + at(95, 6, 1, P('M-7 2l9-7 5 8-9 6z', '#fff6dc', W(1.6)) + P('M-3 2l5-4M-1 5l5-4', 'none', S('#b08a5c', 1.4)))
  + P('M60 22C58 12 64 3 75 1c1 9-3 17-13 19z', '#7de0c8') + P('M60 25c1-9 6-16 12-21', 'none', W(1.7)),
  // the mushroom wood
  P('M3 94c-3-16 0-28 6-34 0-10 12-14 17-6 6 4 7 14 5 40zM83 94c-1-20 1-32 8-36 4-9 17-7 18 3 7 6 9 17 7 33z', '#2f7a5c')
  + P('M88 96c3-14 2-26-1-38h13c-2 12-2 26 2 38z', '#ffeecb') + P('M97 58h3c-2 12-2 26 2 38h-7c3-13 3-26 2-38z', '#e2c795', N) + P('M88 96c3-14 2-26-1-38h13c-2 12-2 26 2 38z') + P('M70 60c0-15 11-24 24-24s22 9 22 24c-10 4-36 4-46 0z', '#a86ad8') + P('M106 40c7 4 10 11 10 20-4 2-10 3-16 3 6-6 8-14 6-23z', '#7d44b0', N) + P('M70 60c0-15 11-24 24-24s22 9 22 24c-10 4-36 4-46 0z') + C(84, 50, 4, '#f5e0ff', N) + C(98, 45, 4.6, '#f5e0ff', N) + C(106, 55, 3, '#f5e0ff', N)
  + P('M30 96c5-16 5-30 2-44h30c-3 14-2 28 4 44z', '#fff1d2') + P('M54 52h8c-3 14-2 28 4 44H54c4-14 3-30 0-44z', '#e8cf9c', N) + P('M30 96c5-16 5-30 2-44h30c-3 14-2 28 4 44z') + P('M4 54C5 28 24 10 47 10s42 18 43 44c-20 7-66 7-86 0z', '#e8453d') + P('M72 20c11 8 18 20 18 34-6 2-14 4-23 4 9-12 11-26 5-38z', '#b52a38', N) + P('M4 54C5 28 24 10 47 10s42 18 43 44c-20 7-66 7-86 0z') + P('M15 52c18 5 46 5 64 0', 'none', S('#ff9a7a', 2.4))
  + [[27, 32, 6.5], [49, 21, 6], [68, 34, 6.5], [46, 42, 5.5], [16, 46, 4], [80, 48, 3.6]].map(([x, y, r]) => E(x, y, r, r * .8, '#fff8ea', W(1.7))).join('')
  + P('M41 96V80c0-9 14-9 14 0v16z', '#8a5230') + C(51.500, 87, 1.4, '#ffc64a', N) + C(48, 66, 5, '#ffe27a', W(1.8)) + P('M48 61v10M43 66h10', 'none', W(1.4)) + rope('M64 80c8 6 16 6 25-1', '#c98a55', 2.6, 2.8) + P('M69 82v-6M76 84v-6M83 82v-6', 'none', W(1.8)) + P('M65 75c7 4 15 4 24-2', 'none', W(1.6))
  + at(16, 94, 1, P('M-3 2c1-5 0-8-1-11h8c-1 4-1 7 0 11z', '#fff1d2', W(1.7)) + P('M-9-8c1-15 19-15 20 0-6 2-14 2-20 0z', '#ffb02e', W(1.8)) + C(-2, -13, 1.8, '#fff8ea', N) + C(5, -12, 1.8, '#fff8ea', N)) + P('M2 97c3-7 7-7 9-1 3-6 7-6 9 0h52c3-6 6-6 8 0 3-7 7-6 9 0 5-6 9-6 11 0h16v2H2z', '#5fb85c', W(1.8)) + spark(10, 22, 5, '#ffe27a') + spark(74, 12, 4, '#ffe27a') + spark(113, 30, 4, '#ffe27a'),
  // the ice palace
  P('M2 46C16 6 34 40 54 14S96 34 119 8C104 44 76 22 58 34S16 26 2 46z', '#8ff0c4', 'stroke="none" opacity=".8"') + P('M1 36C18 0 36 32 54 6S94 22 118 0C102 32 74 12 56 24S18 18 1 36z', '#c9a2ff', 'stroke="none" opacity=".65"')
  + P('M44 90V34h32v56z', '#e6f2ff') + P('M64 34h12v56H64z', '#b4cdf5', N) + P('M44 90V34h32v56z') + P('M40 35L60 6l20 29z', '#7a8ff0') + P('M60 6l20 29H66z', '#5566c8', N) + P('M40 35L60 6l20 29z') + P('M42 34c4 6 7 1 10 5 3-3 6 3 9-1 3 4 5-2 8 1 4 1 6-2 9-5z', '#fff', W(1.6)) + P('M60 7V1', 'none', W(2.4)) + P('M60 0l9 3-9 4z', '#ffc64a', W(1.6)) + P('M55 57v-7c0-7 10-7 10 0v7z', '#ffd978', W(1.8))
  + P('M14 92V52h20v40zM86 92V52h20v40z', '#dcebff') + P('M26 52h8v40h-8zM98 52h8v40h-8z', '#a9c4f0', N) + P('M14 92V52h20v40zM86 92V52h20v40z') + P('M10 53l14-23 14 23zM82 53l14-23 14 23z', '#c08af0') + P('M24 30l14 23h-9zM96 30l14 23h-9z', '#9560cc', N) + P('M10 53l14-23 14 23zM82 53l14-23 14 23z') + P('M11 52c3 5 5 1 8 4 3-3 5 3 8 0 3 2 6 1 10-4zM83 52c3 5 5 1 8 4 3-3 5 3 8 0 3 2 6 1 10-4z', '#fff', W(1.6)) + P('M20 71v-5c0-5 8-5 8 0v5zM92 71v-5c0-5 8-5 8 0v5z', '#ffd978', W(1.6))
  + P('M34 92V72h7v-5h7v5h7v-5h10v5h7v-5h7v5h7v20z', '#f3f9ff') + P('M53 92V84c0-10 14-10 14 0v8z', '#6a7fd8') + P('M56.500 92v-7M60 92V78M63.500 92v-7', 'none', S('#dff4ff', 1.6))
  + P('M106 62c10 4 9 14-4 17-24 5-60 2-66 13-1 3 2 5 6 5h12c0-9 30-7 50-10 17-3 20-20 7-27z', '#8fe4ff') + P('M108 66c5 5 1 11-8 13-24 5-54 3-59 13', 'none', S('#fff', 2.6)) + P('M106 62c10 4 9 14-4 17-24 5-60 2-66 13-1 3 2 5 6 5h12c0-9 30-7 50-10 17-3 20-20 7-27z')
  + pine(8, 95, .86) + pine(112, 97, .66) + P('M2 96c8-6 16-2 24-3 12-2 60 4 92-1v6H2z', '#fff', W(1.7)) + spark(38, 48, 4, '#fff') + spark(82, 20, 4, '#fff') + spark(10, 18, 4, '#fff'),
];
const LAND = [null, ['#c9a878', '#a98860'], ['#8fce78', '#6bb05e'], ['#cfc4ee', '#aa9ad8'], ['#f7dc98', '#e0b868'], ['#b79ae0', '#8f70c4'], ['#e0b070', '#c08a4c'], ['#7cc46a', '#58a052'], ['#f4faff', '#bcd4f2']];
const TEXT = [null, 'Morgó régi barlangja. Itt kezdődött minden, főleg a rendetlenség.', 'Üvegtető, virágok és egy teáskanna, amelyből palánta nő.', 'Olyan magas, hogy a felhők csak a földszintig érnek.', 'A hajó partra futott, a legénység megszökött, a kacat itt maradt.', 'Csillogó barlangok, és egy csille, amely nem ismer féket.',
  'Az óriások mindent elolvastak, de semmit sem tettek vissza.', 'Akkora gombák, hogy a tetejükön is van mit elpakolni.', 'Két csúszda, egy befagyott tó és rengeteg fél pár kesztyű.'];
const pic = (body, box) => `<svg viewBox="${box}" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
const BALLOON = pic(P('M15 40l5 12h12l5-12', 'none', W(1.8)) + P('M26 3c14 0 22 10 22 21S36 41 32 44H20C16 41 4 35 4 24S12 3 26 3z', '#e4463c') + P('M26 3c-8 0-13 10-13 21s6 17 9 20h8c3-3 9-9 9-20S34 3 26 3z', '#fff1d2') + P('M26 3c-4 0-6 10-6 21s3 17 4 20h4c1-3 4-9 4-20S30 3 26 3z', '#e4463c') + P('M26 3c14 0 22 10 22 21S36 41 32 44H20C16 41 4 35 4 24S12 3 26 3z') + P('M10 21c0-6 3-9 6-11', 'none', 'stroke="#fff" stroke-width="3" opacity=".8"') + P('M18 51h16l-2 11H20z', '#a8663a') + P('M17 51h18', 'none', S('#ffc64a', 3)) + P('M20 56h12', 'none', W(1.4)), '0 0 52 66');
const LOCK = pic(P('M20 30V20c0-16 24-16 24 0v10', 'none', W(10)) + P('M20 30V20c0-16 24-16 24 0v10', 'none', S('#dfe8ee', 5)) + R(11, 28, 42, 31, 7, '#ffc64a', W(3)) + P('M15 50h34', 'none', S('#e09525', 4)) + C(32, 41, 4, INK, N) + P('M32 42v8', 'none', W(5)), '0 0 64 64');
const STAR = pic(five(32, 34, 28, '#ffc64a', W(4)) + P('M32 12l5 14 14 1', 'none', 'stroke="#fff6cf" stroke-width="4"'), '0 0 64 64');

// ---------- ornaments of the sea, about 100 wide, middle at 0 0 ----------
const DECO = [
  at(0, 5, .82, P('M0-44L9-9 44 0 9 9 0 44-9 9-44 0-9-9z', '#fff1d2') + P('M0-44L9-9 0 0zM44 0L9 9 0 0zM0 44L-9 9 0 0zM-44 0l35-9L0 0z', '#d9534a', W(1.5)) + P('M0-44L9-9 44 0 9 9 0 44-9 9-44 0-9-9z') + `<g transform="rotate(45) scale(.62)">${P('M0-38L7-7 38 0 7 7 0 38-7 7-38 0-7-7z', '#ffc64a', 'style="mix-blend-mode:normal" opacity=".95"')}</g>` + C(0, 0, 5, '#fff1d2') + P('M-5-49v-11l10 11v-11', 'none', W(3.6))),
  // the friendly sea serpent
  P('M-46 14c0-22 24-22 24 0h-8c0-10-8-10-8 0zM-14 14c0-28 30-28 30 0H6c0-14-10-14-10 0z', '#8a5bc8') + P('M24 14V-14c0-22 26-20 26-4 0 8-8 9-15 8v24z', '#8a5bc8') + P('M27 12v-6M27 2v-6', 'none', S('#ffc64a', 3)) + P('M27-28l3-9 5 7zM37-30l6-7 2 9z', '#ffc64a', W(1.6)) + C(37, -20, 3, '#fff', W(1.4)) + C(38, -20, 1.4, INK, N) + P('M41-13c3 1 6 0 7-2', 'none', W(1.7)) + P('M-52 16c6-5 10 2 16-1s10 2 16-1 10 2 16-1 10 2 16-1 10 2 16-1 10 2 16-1', 'none', S('#e8fffa', 3)),
  // whale
  P('M-40 6c0-24 22-30 40-26 14 3 20 14 30 12 3-8 0-14-4-18 8-1 12 3 14 8 4-4 9-5 14-2-6 3-10 10-12 18C38 16 20 20-6 20c-20 0-34-2-34-14z', '#4a86c8') + P('M-39 8c12 6 26 6 40 0-2 8-8 12-16 12-14 0-23-3-24-12z', '#e8f4ff', W(1.6)) + C(-24, 0, 2.4, INK, N) + P('M-18-26c-2-8-8-10-13-7M-18-26c1-9 7-12 13-9', 'none', S('#e8fffa', 3.4)) + P('M-50 22c8-5 14 2 22-1s14 2 22-1 14 2 22-1', 'none', S('#e8fffa', 3)),
  // paper boat
  P('M-30 6H30L16 24h-32z', '#fff6dc') + P('M-14 6L0-24 14 6z', '#ffe2a0') + P('M0-24V6', 'none', W(1.6)) + P('M0-24l14-5-3 9z', '#e4463c', W(1.6)) + P('M-38 26c8-5 13 2 20-1s13 2 20-1 13 2 20-1 9 1 14 0', 'none', S('#e8fffa', 3)),
  cloud(-4, 0, 1.7), 
  // a chest that drifts, a bottle with a letter
  `<g transform="rotate(-16)">${P('M-24 8C-26-4-22-9-10-9H8v-4h16V6H8V2c0 4-4 7-10 7z', '#7fd0a8')}${R(24, -13, 8, 19, 2, '#c98a55')}${P('M-14-3H6v7h-20z', '#fff1d2', W(1.5))}</g>` + P('M-34 16c8-5 13 2 20-1s13 2 20-1 13 2 20-1', 'none', S('#e8fffa', 3)),
  P('M-30-6c8-10 18-8 22 2 4-10 14-12 22-2M6 16c5-7 12-6 15 1 3-7 10-8 15-1', 'none', S('#fff6dc', 5)) + P('M-30-6c8-10 18-8 22 2 4-10 14-12 22-2M6 16c5-7 12-6 15 1 3-7 10-8 15-1', 'none', W(1.8)),
  P('M-30 14c4-12 14-16 20-12 4-10 18-12 24-2 8-2 16 4 18 14z', '#f7dc98') + palm(-4, 6, .8, -6) + P('M-40 17c8-5 13 2 20-1s13 2 20-1 13 2 20-1 13 2 20-1', 'none', S('#e8fffa', 3)),
];

// ---------- laying out ----------
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const smooth = (p, closed) => { // Catmull-Rom as Bézier pieces
  const n = p.length, q = i => closed ? p[(i + n) % n] : p[Math.max(0, Math.min(n - 1, i))], out = [];
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)], f = v => v.toFixed(1); out.push([b, `C${f(b[0] + (c[0] - a[0]) / 6)} ${f(b[1] + (c[1] - a[1]) / 6)} ${f(c[0] - (d[0] - b[0]) / 6)} ${f(c[1] - (d[1] - b[1]) / 6)} ${f(c[0])} ${f(c[1])}`]); }
  return out;
};
const closed = p => 'M' + p[0].map(v => v.toFixed(1)).join(' ') + smooth(p, true).map(s => s[1]).join('') + 'z';
const blob = (x, y, a, b, r, n = 11) => Array.from({ length: n }, (_, i) => { const w = i / n * Math.PI * 2, k = .88 + r() * .26; return [x + Math.cos(w) * a * k, y + Math.sin(w) * b * k]; });
const edge = (w, h, inset, wob, r) => { const p = [], put = (x, y) => p.push([x + (r() - .5) * wob, y + (r() - .5) * wob]), nx = Math.max(4, Math.round(w / 46)), ny = Math.max(4, Math.round(h / 46)); // a hand-cut rectangle
  for (let i = 0; i < nx; i++) put(inset + (w - 2 * inset) * i / nx, inset); for (let i = 0; i < ny; i++) put(w - inset, inset + (h - 2 * inset) * i / ny);
  for (let i = 0; i < nx; i++) put(w - inset - (w - 2 * inset) * i / nx, h - inset); for (let i = 0; i < ny; i++) put(inset, h - inset - (h - 2 * inset) * i / ny); return closed(p); };

function places(w, tall, room) { // → { h, s, at: [[x, y] …] }: the middle of every picture
  if (tall) {
    const s = Math.min(w * .42, 230), label = 60, h = Math.max(room, s * .87 + label + 40 + 7 * Math.max(s * .98, 136) + 26), top = 22 + s * .435, step = (h - top - s * .435 - label - 26) / 7;
    return { h, s, label, lw: w * .47, at: Array.from({ length: 8 }, (_, i) => [w * (i % 2 ? .722 - (i % 4 === 3 ? 0 : .022) : .278 + (i % 4 ? .022 : 0)), top + step * i]) };
  }
  const col = (w - 24) / 4, h = room, label = h < 460 ? 42 : 64, s = Math.min(col * .84, (h / 2 - label - 13) / .87, 230), block = s * .87 + label, slack = Math.max(0, h - 26 - 2 * block), side = Math.max(0, col - s) * .5;
  const up = (c, k, m = 0) => [12 + col * (c + .5) + side * m, 13 + slack * k + s * .435], down = (c, k, m = 0) => [12 + col * (c + .5) + side * m, h - 13 - slack * k - block + s * .435];
  return { h, s, label, lw: col - (h < 460 ? 4 : 16), at: [down(0, .18, .1), up(0, .42, 0), up(1, .06, -.1), down(1, .34, -.3), down(2, .02, .1), up(2, .46, -.2), up(3, .04, .1), down(3, .3, -.1)] };
}
function draw(w, h, G) {
  const r = rnd(77), pts = G.at.map(([x, y]) => [x, y + G.s * .3]), reach = Math.max(0, ...list.filter(p => p.open).map(p => p.n - 1));
  const bends = pts.flatMap((a, i) => { const b = pts[i + 1]; if (!b) return [a]; const k = (i % 2 ? -1 : 1) * (Math.abs(b[1] - a[1]) > Math.abs(b[0] - a[0]) ? .13 : .1); return [a, [(a[0] + b[0]) / 2 + (b[1] - a[1]) * k, (a[1] + b[1]) / 2 - (b[0] - a[0]) * k]]; }), bits = smooth(bends);
  G.hops = pts.slice(1).map((_, i) => 'M' + pts[i].map(v => v.toFixed(1)).join(' ') + bits[2 * i][1] + bits[2 * i + 1][1]);
  let o = `<defs><radialGradient id="wmsea" cx=".5" cy=".42" r=".8"><stop offset="0" stop-color="#7fd6cb"/><stop offset=".6" stop-color="#57b3b3"/><stop offset="1" stop-color="#3c8f9a"/></radialGradient><linearGradient id="wmpaper" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f9e8c0"/><stop offset=".5" stop-color="#eed29a"/><stop offset="1" stop-color="#d9b476"/></linearGradient></defs>`
    + P(edge(w, h, 5, 7, r), 'url(#wmpaper)', `${S('#6b4022', 2.5)}`) + P(edge(w, h, 15, 6, r), 'url(#wmsea)', S('#8a5a30', 2.5)) + P(edge(w, h, 20, 5, r), 'none', 'stroke="#d8fff2" stroke-width="1.6" opacity=".55"');
  // charted lines, then short waves
  for (let i = 1; i < w / 120; i++) o += P(`M${i * 120} 18V${h - 18}`, 'none', 'stroke="#e8fffa" stroke-width="1" opacity=".16"');
  for (let i = 1; i < h / 120; i++) o += P(`M18 ${i * 120}H${w - 18}`, 'none', 'stroke="#e8fffa" stroke-width="1" opacity=".16"');
  let waves = ''; for (let i = 0; i < w * h / 5200; i++) { const x = 34 + r() * (w - 84), y = 34 + r() * (h - 64); waves += `M${x.toFixed(0)} ${y.toFixed(0)}q4-5 8 0t8 0`; } o += P(waves, 'none', 'stroke="#e8fffa" stroke-width="2" opacity=".42"');
  // the islands
  const isles = G.at.map(([x, y], i) => blob(x, y + G.s * .36, G.s * .54, G.s * .225, rnd(31 + i * 17))), low = isles.map(p => p.map(([x, y]) => [x, y + G.s * .045]));
  o += isles.map((p, i) => P(closed(p), '#c4f7ea', `stroke="#c4f7ea" stroke-width="${G.s * .13}" opacity=".5" class="wm-shoal" data-n="${i + 1}"`)).join('') + isles.map(p => P(closed(p), 'none', `stroke="#e8fffa" stroke-width="${G.s * .06}" opacity=".6"`)).join('');
  o += isles.map((p, i) => { const on = list.find(q => q.n === i + 1), c = on && on.open ? LAND[i + 1] : ['#e6cf9e', '#bf9f6a']; return P(closed(low[i]), c[1]) + P(closed(p), c[0]); }).join('');
  // ornaments go wherever there is room
  const boxes = G.at.map(([x, y]) => [x - G.s * .56, y - G.s * .5, x + G.s * .56, y + G.s * .435 + G.label]), way = []; { const tmp = document.createElementNS(NS, 'path'); for (const d of G.hops) { tmp.setAttribute('d', d); const n = tmp.getTotalLength(); for (let i = 0; i <= 12; i++) { const q = tmp.getPointAtLength(n * i / 12); way.push([q.x, q.y]); } } }
  const deco = [], free = (x, y) => Math.min(x - 24, w - 24 - x, y - 24, h - 24 - y, ...boxes.map(b => Math.hypot(Math.max(b[0] - x, 0, x - b[2]), Math.max(b[1] - y, 0, y - b[3]))), ...way.map(q => Math.hypot(q[0] - x, q[1] - y) - 5), ...deco.map(q => Math.hypot(q[0] - x, q[1] - y) - q[2] * 1.5));
  for (let k = 0; k < DECO.length; k++) { let best = [0, 0, 0]; for (let y = 30; y < h - 24; y += 9) for (let x = 30; x < w - 24; x += 9) { const f = Math.min(free(x, y), 62); if (f > best[2] + .01) best = [x, y, f]; } if (best[2] < 21) break; deco.push(best); }
  o += deco.map(([x, y, f], i) => `<g class="wm-deco" style="--d:${-i * 1.3}s">${at(x.toFixed(1), y.toFixed(1), (f / 47).toFixed(3), DECO[i])}</g>`).join('');
  // the balloon's route
  const tight = G.at[1][1] > G.at[0][1], arts = G.at.map(([x, y]) => tight ? [x - G.s * .38, y - G.s * .3, x + G.s * .38, y + G.s * .43 + 14] : [x - G.s * .47, y - G.s * .4, x + G.s * .47, y + G.s * .43 + 26]), ruler = document.createElementNS(NS, 'path');
  G.hops.forEach((d, i) => { ruler.setAttribute('d', d); const n = ruler.getTotalLength(), on = i < reach, m = Math.round(n / 13.5); for (let k = 0; k <= m; k++) { const q = ruler.getPointAtLength(n * k / m); if (!arts.some(b => q.x > b[0] && q.x < b[2] && q.y > b[1] && q.y < b[3])) o += on ? C(q.x.toFixed(1), q.y.toFixed(1), 3.5, '#ffc64a', W(1.8)) : C(q.x.toFixed(1), q.y.toFixed(1), 2.7, '#e8fffa', 'stroke="#1f5a64" stroke-width="1.5" opacity=".75"'); } });
  return `<svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" aria-hidden="true" focusable="false"><g stroke="${INK}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${o}</g></svg>`;
}

// ---------- the overlay ----------
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
let root = null, list = [], here = 1, go = null, sel = 1, G = null, busy = 0, flights = 0, before = null, seen = null, size = '', ui = {};
const find = n => list.find(p => p.n === n), nameOf = p => t(p.name), pctOf = p => Math.max(0, Math.min(100, Math.floor(p.percent || 0)));
function frame() {
  root = el('section', 'over'); root.id = 'wmap'; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'wmtitle');
  const top = el('div', 'wm-top'); ui.title = el('h2', '', t('Világtérkép')); ui.title.id = 'wmtitle'; ui.back = el('button', 'q', t(window.HALL && HALL.floors ? 'Vissza a játékba' : 'Vissza a terembe')); ui.back.type = 'button'; ui.back.onclick = () => { if (!busy) { tap(); close(); } }; top.append(ui.title, ui.back);
  ui.scroll = el('div', 'wm-scroll'); ui.map = el('div', 'wm-map'); ui.scroll.append(ui.map);
  ui.card = el('div', 'wm-card'); ui.name = el('h3'); ui.art = el('i', 'wm-big'); ui.state = el('p', 'wm-state'); ui.text = el('p', 'wm-text'); ui.fly = el('button', 'wm-go'); ui.fly.type = 'button'; ui.fly.onclick = () => fly(sel);
  const words = el('div', 'wm-words'); words.setAttribute('aria-live', 'polite'); words.append(ui.name, ui.state, ui.text); ui.card.append(ui.art, words, ui.fly); root.append(top, ui.scroll, ui.card);
  root.addEventListener('keydown', key); for (const e of ['keyup', 'pointerdown', 'pointerup', 'click', 'wheel', 'touchstart', 'touchmove']) root.addEventListener(e, v => v.stopPropagation(), { passive: true });
  document.body.append(root); seen = new ResizeObserver(() => { if (root && !busy) lay(); }); seen.observe(ui.scroll);
}
const tap = () => { try { if (window.Sfx && Sfx.uiTap) Sfx.uiTap(); } catch (e) { } };
function lay(force) {
  const wide = innerWidth > innerHeight, w = Math.round(ui.scroll.clientWidth), room = Math.round(ui.scroll.clientHeight), k = [w, wide ? room : Math.max(0, room - 900), wide].join(); if (!w || (k === size && !force)) return; size = k;
  root.classList.toggle('tall', !wide); G = places(w, !wide, room); const focus = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.n : 0;
  ui.map.style.height = G.h + 'px'; ui.map.style.setProperty('--s', G.s.toFixed(1) + 'px'); ui.map.style.setProperty('--lw', G.lw.toFixed(1) + 'px'); ui.map.innerHTML = draw(w, G.h, G); ui.spots = [];
  for (const p of [...list].sort((a, b) => a.n - b.n)) {
    const [x, y] = G.at[p.n - 1] || [0, 0], b = el('button', 'wm-place' + (p.open ? '' : ' shut') + (p.won ? ' won' : '')); if (!G.at[p.n - 1]) continue;
    b.type = 'button'; b.dataset.n = p.n; b.style.left = x + 'px'; b.style.top = y - G.s * .435 + 'px'; const art = el('i', 'wm-art'); art.innerHTML = pic(ART[p.n], '0 0 120 104'); b.append(art);
    if (p.open) { const m = el('span', 'wm-ring'); m.style.setProperty('--p', pctOf(p) + '%'); if (p.won) m.innerHTML = STAR; else m.append(el('b', '', pctOf(p) + '%')); b.append(m); } else { const m = el('i', 'wm-lock'); m.innerHTML = LOCK; b.append(m); }
    const l = el('span', 'wm-label'); l.append(el('b', '', nameOf(p))); if (!p.open && p.hint) l.append(el('small', '', t(p.hint))); b.append(l);
    b.setAttribute('aria-label', [nameOf(p), p.open ? (p.won ? t('Ragyog a rend!') : t('{0}% rendben', pctOf(p))) : t('Még zárva'), !p.open && p.hint ? t(p.hint) : '', p.n === here ? t('Itt vagy most') : ''].filter(Boolean).join('. '));
    b.onclick = () => { if (busy) return; tap(); pick(p.n); }; ui.map.append(b); ui.spots.push(b);
  }
  const span = document.createRange(), wrap = ui.spots.map(b => { const l = b.querySelector('.wm-label'); return [l, Math.max(...[...l.children].map(c => { span.selectNodeContents(c); return c.offsetHeight && span.getBoundingClientRect().width; }))]; }); // a label no wider than its longest line
  for (const [l, n] of wrap) l.style.width = Math.ceil(n) + 1 + 'px';
  ui.balloon = el('div', 'wm-balloon'); ui.balloon.innerHTML = `<i>${BALLOON}</i>`; ui.balloon.setAttribute('aria-hidden', 'true'); ui.map.append(ui.balloon); park(here); pick(sel, true);
  if (focus) { const b = ui.spots.find(q => q.dataset.n === focus); if (b) b.focus({ preventScroll: true }); }
}
const put = (x, y) => { ui.balloon.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; };
const spot = n => { const [x, y] = G.at[n - 1] || G.at[0]; return [x + G.s * .4, y - G.s * .27]; };
const park = n => put(...spot(n));
function pick(n, quiet) {
  const p = find(n) || find(here) || list[0]; if (!p) return; sel = p.n;
  for (const b of ui.spots) { const on = +b.dataset.n === sel; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }
  for (const s of ui.map.querySelectorAll('.wm-shoal')) s.classList.toggle('sel', +s.dataset.n === sel);
  ui.name.textContent = nameOf(p); ui.art.innerHTML = pic(ART[p.n] || '', '0 0 120 104'); ui.art.classList.toggle('shut', !p.open); ui.state.className = 'wm-state' + (p.won ? ' won' : p.open ? '' : ' shut'); ui.state.style.setProperty('--p', pctOf(p) + '%'); ui.state.replaceChildren();
  const i = el('i'); if (!p.open) i.innerHTML = LOCK; else if (p.won) i.innerHTML = STAR; else i.className = 'pie'; ui.state.append(i, el('span', '', !p.open ? t('Még zárva') : p.won ? t('Ragyog a rend!') : t('{0}% rendben', pctOf(p))));
  ui.text.textContent = !p.open && p.hint ? t(p.hint) : t(p.text || TEXT[p.n] || ''); ui.fly.hidden = !p.open; ui.fly.disabled = p.n === here; ui.fly.textContent = p.n === here ? t('Itt vagy most') : t('Odautazom');
  if (!quiet && root.classList.contains('tall')) show(p.n, true);
}
function show(n, soft) { const y = G.at[n - 1][1] + G.label * .5 - ui.scroll.clientHeight / 2; ui.scroll.scrollTo({ top: Math.max(0, y), behavior: soft && !calm() ? 'smooth' : 'auto' }); }
function fly(n) {
  const p = find(n), run = go; if (busy || !p || !p.open || n === here) return; tap(); const id = busy = ++flights; root.classList.add('flying');
  const end = () => { if (busy !== id) return; busy = 0; if (root) root.classList.remove('flying'); if (run) run(n); };
  if (calm()) { park(n); return end(); }
  const step = Math.sign(n - here), legs = []; for (let i = here; i !== n; i += step) { const q = document.createElementNS(NS, 'path'); q.setAttribute('d', G.hops[Math.min(i, i + step) - 1]); legs.push([q, q.getTotalLength()]); }
  const sum = legs.reduce((a, l) => a + l[1], 0), a = spot(here), z = spot(n), A = G.at[here - 1], Z = G.at[n - 1], t0 = performance.now(), T = 600;
  const oa = [a[0] - A[0], a[1] - A[1] - G.s * .3], oz = [z[0] - Z[0], z[1] - Z[1] - G.s * .3];
  const tick = now => {
    if (busy !== id || !root) return; const u = Math.min(1, Math.max(0, (now - t0) / T)), e = u < .5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u); let d = e * sum, k = 0; while (k < legs.length - 1 && d > legs[k][1]) d -= legs[k++][1];
    const [q, m] = legs[k], o = q.getPointAtLength(step > 0 ? Math.min(d, m) : Math.max(0, m - d)); put(o.x + oa[0] + (oz[0] - oa[0]) * e, o.y + oa[1] + (oz[1] - oa[1]) * e - Math.sin(u * Math.PI) * 14); if (u < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick); setTimeout(end, T + 20); // the timer decides, frames may be rare
}
function key(e) {
  e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (!busy) close(); return; }
  if (e.key !== 'Tab') return; const f = [...root.querySelectorAll('button')].filter(b => !b.disabled && !b.hidden), a = f[0], z = f[f.length - 1];
  if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); } else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
}
const stray = e => { if (root && !(e.target instanceof Node && root.contains(e.target))) { if (e.key === 'Escape') { e.preventDefault(); if (!busy) close(); } e.stopImmediatePropagation(); } }; // keys pressed while nothing in the map has the focus
function open(places, at, travel) {
  if (root) close(); list = places || []; here = at; go = travel; sel = at; busy = 0; size = ''; before = document.activeElement; frame(); addEventListener('keydown', stray, true); lay(true);
  if (root.classList.contains('tall') && G.at[here - 1]) show(here); const b = ui.spots.find(q => +q.dataset.n === here); (b || ui.back).focus({ preventScroll: true });
}
function close() { if (!root) return; busy = 0; seen.disconnect(); removeEventListener('keydown', stray, true); root.remove(); root = null; const b = before; before = null; if (b && b.isConnected && b !== document.body) b.focus({ preventScroll: true }); const f = WorldMap.onclose; if (f) f(); }
window.WorldMap = { open, close, onclose: null, get isOpen() { return !!root; } };
})();
