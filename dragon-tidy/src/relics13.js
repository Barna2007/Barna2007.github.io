/* Sárkányrend – the 48 relics of the candy factory (hall 13). Defines window.RELICSN[13] and window.SIGNS[13]; load after items4.js. */
(function () {
  'use strict';
  const K = window.RelicKit, { add: put, S, box, cyl, cone, oct, lathe, ext, star, heart, surf, around, stand } = K;
  const { GOLD, STEEL, BRASS, IRON, WOOD, DARKWOOD, INK } = K.C, WHITE = 0xffffff, RED = 0xe8283f, PINK = 0xff7fb8, ROSE = 0xffb6d4, MINT = 0x5fd8b0, YEL = 0xffd02e, ORANGE = 0xff8a22, LILA = 0x9a5fe0, SKY = 0x3fb0f0, LEAF = 0x46b04a, CREAM = 0xfff0d8, CHOC = 0x7a4222, DARK = 0x4e2814, MILK = 0xb06f3c, GINGER = 0xc8803c, BAKED = 0x9a5a28, SYRUP = 0xe08a1e, COPPER = 0xe07a45;
  const PI = Math.PI, TAU = PI * 2, cos = Math.cos, sin = Math.sin, both = fn => [-1, 1].forEach(fn), flat = [PI / 2, 0, 0];
  const less = (n, q, min) => Math.max(Math.min(n, min), Math.floor(n * q));
  const ball = (r, w = 10, h = 7) => K.ball(r, less(w, w > 9 ? .78 : .7, 5), less(h, h > 7 ? .72 : .62, 3)), ring = (R, r, n = 14, m = 4) => K.ring(R, r, less(n, .9, 9), Math.min(m, 4));
  const tube = (p, r, n = 10, m = 4) => K.tube(p, r, less(n, .65, 3), less(m, .7, 3)), horn = (p, a, b, n = 10, m = 6) => K.horn(p, a, b, less(n, .65, 3), less(m, .75, 4));
  const R = window.RELICS, first = R.splice(0);
  let cat = 0; const add = (id, name, desc, h, fn) => put(cat, id, name, desc, h, fn);

  // ---------- small parts used by many ----------
  const J = (k, c, g, p, r, s) => k.put(K.mat('sweet', { vertexColors: true, metalness: 0, roughness: .28 }), c, g, p, r, s); // shines like boiled sugar
  const blob = (k, c, p, s, r, w = 12, h = 8) => k.D(c, ball(1, w, h), p, r, s), jblob = (k, c, p, s, r, w = 12, h = 8) => J(k, c, ball(1, w, h), p, r, s);
  const eyes = (k, x, y, z, r = .026, white) => both(s => { if (white) k.D(WHITE, ball(r * 1.7, 8, 5), [s * x, y, z - r * .7]); k.D(INK, ball(r, 6, 4), [s * x, y, z + (white ? r * .6 : 0)]); });
  const arc = (r, t, a = PI) => S(new THREE.TorusGeometry(r, t, 3, 6, a));
  const smile = (k, x, y, z, r = .03, t = .007) => k.D(INK, arc(r, t), [x, y, z], [0, 0, PI]), frown = (k, x, y, z, r = .03, t = .007) => k.D(INK, arc(r, t), [x, y - r * .7, z]);
  const asleep = (k, x, y, z, r = .026) => both(s => smile(k, s * x, y, z, r, r * .27));
  const cheeks = (k, x, y, z, r = .02) => both(s => k.D(0xff8f9c, ball(r, 6, 4), [s * x, y, z], null, [1.2, .8, .5]));
  const brows = (k, x, y, z, a, w = .05, c = INK) => both(s => k.D(c, box(w, .013, .012), [s * x, y, z], [0, 0, s * a]));
  const round = (p, n) => new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(q[0], q[1], 0)), true, 'catmullrom', .4).getPoints(n).slice(0, -1).map(v => [v.x, v.y]);
  const side = (k, fn, a = -.35) => k.at(null, [0, a, 0], 1, fn);
  // a lollipop disc facing z: every colour is one curved slice
  const swirl = (k, R, cols, tw = 1.5, t = .03, nv = 5) => { const n = cols.length, a = (i, u) => (i + u) / n * TAU; cols.forEach((c, i) => { [1, -1].forEach(s => J(k, c, surf((u, v) => [cos(a(i, u) + v * tw) * R * v, sin(a(i, u) + v * tw) * R * v, s * t * (1.45 - .45 * v * v)], 2, nv, false, -s))); J(k, c, surf((u, v) => [cos(a(i, u) + tw) * R, sin(a(i, u) + tw) * R, t * (1 - 2 * v)], 2, 1, false, -1)); }); };
  const two = (a, b, n) => [...Array(n)].map((_, i) => i % 2 ? b : a);
  const plinth = (k, c, r = .14, c2 = WHITE) => { J(k, c, cyl(r, r * 1.12, .05, 14), [0, .025, 0]); k.D(c2, cyl(r * .8, r * .86, .025, 14), [0, .06, 0]); };
  const stick = (k, y0, y1, r = .017, c = WHITE) => k.D(c, cyl(r, r, y1 - y0, 7), [0, (y0 + y1) / 2, 0]);
  const bonbon = (k, p, r, s, c, c2 = WHITE) => k.at(p, r, s, () => { J(k, c, ball(.06, 9, 6), null, null, [1.15, 1, 1]); J(k, c2, cyl(.0615, .0615, .02, 9), null, [0, 0, PI / 2]); both(q => k.D(c, cone(.05, .075, 6), [q * .098, 0, 0], [0, 0, q * PI / 2])); });
  // a skin over a turned body, from the top down to a wavy edge
  const glaze = (k, c, prof, len, nu = 26, nv = 4) => J(k, c, surf((u, v) => { const a = u * TAU, q = prof(v * len(a)); return [sin(a) * q[0], q[1], cos(a) * q[0]]; }, nu, nv, false, -1));
  // a thick thread in many colours: one tube, cut into n coloured pieces of st segments
  const bands = (k, pts, rf, cols, n, m = 6, st = 2) => { const c = K.curve(pts), N = n * st, g = new THREE.TubeGeometry(c, N, 1, m, false), P = g.attributes.position; for (let i = 0; i <= N; i++) { const o = c.getPointAt(i / N), r = rf(i / N); for (let j = 0; j <= m; j++) { const q = i * (m + 1) + j; P.setXYZ(q, o.x + (P.getX(q) - o.x) * r, o.y + (P.getY(q) - o.y) * r, o.z + (P.getZ(q) - o.z) * r); } } const f = g.toNonIndexed(), w = 18 * m * st; for (let i = 0; i < n; i++) { const e = new THREE.BufferGeometry(); ['position', 'normal'].forEach(a => e.setAttribute(a, new THREE.Float32BufferAttribute(f.attributes[a].array.slice(i * w, (i + 1) * w), 3))); J(k, cols[i % cols.length], S(e)); } };
  const sugar = (k, list, r = .012) => list.forEach((p, i) => k.D(WHITE, oct(r), p, [i, i * 2, 0]));

  // ===== 0 lollipops =====
  add('hipnotikus_nyaloka', 'Hipnotikus Nyalóka', 'Csak egyet nyaltál volna. Három óra telt el.', .78, k => {
    plinth(k, YEL, .14); stick(k, .06, .34);
    k.at([0, .56, 0], null, 1, () => { swirl(k, .27, two(0x7a35d0, 0xffd83a, 8), 2.3, .035, 6);
      both(s => { k.D(WHITE, ball(.08, 11, 8), [s * .092, .045, .05], null, [1, 1.1, .45]); [.052, .028].forEach(r => k.D(INK, ring(r, .007, 13, 3), [s * .092, .045, r > .04 ? .077 : .086])); k.D(INK, ball(.012, 6, 4), [s * .092, .045, .087]); });
      k.D(RED, ball(.034, 8, 6), [0, -.11, .046], null, [1.2, 1, .5]).D(INK, ball(.022, 8, 5), [0, -.112, .056], null, [1.2, 1, .5]); });
  });
  add('viragzo_nyaloka', 'Virágzó Nyalóka', 'Öntözni tilos. A múltkor is elolvadt.', .76, k => {
    k.D(0x2fb0b8, lathe([[0, 0], [.105, 0], [.135, .15], [.16, .15], [.16, .2], [.135, .2], [.13, .17], [0, .17]], 14)); k.D(CHOC, cyl(.132, .132, .02, 12), [0, .175, 0]); k.D(WHITE, ext(heart(.04), .02), [0, .08, .118], [-.18, 0, 0]);
    k.D(LEAF, tube([[0, .17, 0], [.025, .27, 0], [0, .42, 0]], .017, 7, 6)); both(s => J(k, LEAF, ball(1, 8, 5), [s * .085, .27 + s * .02, .02], [0, 0, s * .6], [.085, .032, .045]));
    k.at([0, .6, .01], [-.08, 0, 0], 1, () => { [RED, ORANGE, YEL, 0x7ad84a, MINT, SKY, LILA, PINK].forEach((c, i) => { const a = i / 8 * TAU, p = [sin(a) * .165, cos(a) * .165, 0]; J(k, c, ball(.077, 9, 6), p, null, [1, 1, .42]); J(k, WHITE, ring(.036, .009, 9, 3), [p[0], p[1], .028]); }); J(k, 0xffe27a, ball(.115, 12, 8), [0, 0, .015], null, [1, 1, .5]); eyes(k, .042, .02, .066, .016); smile(k, 0, -.018, .07, .036, .008); cheeks(k, .076, -.018, .055, .018); });
  });
  add('unikornis_nyaloka', 'Unikornisszarv Nyalóka', 'Az unikornis csak kölcsönadta. Visszakéri.', .78, k => {
    [[0, .11, 0, .13], [-.13, .08, .01, .085], [.13, .08, .01, .085], [-.07, .075, .09, .078], [.075, .075, .09, .078], [0, .08, -.09, .085]].forEach(q => k.D(0xfff4fa, ball(q[3], 10, 7), [q[0], q[1], q[2]]));
    both(s => k.at([s * .115, .215, 0], [0, 0, s * -.35], 1, () => { k.D(0xfff4fa, cone(.045, .14, 5)); k.D(PINK, cone(.026, .1, 4), [0, -.008, .022]); }));
    asleep(k, .055, .12, .135, .024); cheeks(k, .1, .085, .15, .02); smile(k, 0, .078, .162, .02, .006);
    [PINK, YEL, MINT, 0xb890ff].forEach((c, i) => J(k, c, horn([...Array(12)].map((_, j) => { const t = j / 11, a = i * PI / 2 + t * 8.5, r = .043 * (1 - t) + .003; return [sin(a) * r, .2 + t * .56, cos(a) * r]; }), .046, .008, 26, 5)));
    k.M(GOLD, ring(.082, .017, 16, 4), [0, .225, 0], flat);
  });
  add('sulyemelo_nyaloka', 'Súlyemelő Nyalóka', 'Önmaga is édes teher, mégis ráemel.', .74, k => {
    plinth(k, SKY, .15); stick(k, .06, .26, .022); const c = 0xff5a4a;
    J(k, c, ball(.165, 14, 10), [0, .36, 0]); J(k, WHITE, ring(.152, .021, 18, 4), [0, .435, 0], flat); k.D(WHITE, box(.05, .075, .012), [.13, .4, .09], [0, .9, .5]);
    eyes(k, .058, .385, .148, .022, true); k.D(WHITE, box(.085, .032, .02), [0, .3, .15]); [-.021, 0, .021].forEach(x => k.D(INK, box(.005, .034, .022), [x, .3, .151])); k.D(INK, box(.086, .005, .022), [0, .3, .151]); cheeks(k, .108, .325, .115, .026);
    both(s => { k.D(c, tube([[s * .14, .36, 0], [s * .235, .42, .03], [s * .225, .55, .03], [s * .19, .655, 0]], .023, 9, 6)); k.D(WHITE, ball(.042, 8, 6), [s * .19, .665, 0]); });
    k.D(WHITE, cyl(.015, .015, .52, 7), [0, .67, 0], [0, 0, PI / 2]);
    both(s => { J(k, s < 0 ? YEL : MINT, ball(.1, 12, 8), [s * .32, .67, 0]); [-.045, .045].forEach(x => J(k, s < 0 ? LILA : PINK, ring(.09, .013, 14, 4), [s * .32 + x, .67, 0], [0, PI / 2, 0])); });
  });
  add('nyalokapava', 'Peckes Nyalókapáva', 'Minden tolla más ízű. Végigkóstolták.', .76, k => {
    [-1.35, -.9, -.45, 0, .45, .9, 1.35].forEach((a, i) => { const x = sin(a), y = cos(a), c = [RED, ORANGE, YEL, 0x6fd04a, SKY, LILA, PINK][i]; k.D(WHITE, cyl(.011, .011, .34, 5), [x * .2, .22 + y * .2, -.06], [0, 0, -a]); k.at([x * .4, .22 + y * .4, -.06], null, 1, () => swirl(k, .092, two(c, WHITE, 6), 1.2, .02, 2)); });
    const b = 0x2468d8; J(k, b, ball(1, 11, 8), [0, .19, .03], null, [.12, .13, .13]); J(k, b, horn([[0, .22, .08], [0, .34, .11], [0, .44, .09]], .075, .05, 6, 8)); J(k, b, ball(.07, 10, 7), [0, .46, .1]);
    k.D(YEL, cone(.024, .07, 5), [0, .45, .185], flat); eyes(k, .036, .48, .155, .014, true); [-.4, 0, .4].forEach(a => { k.D(b, cyl(.005, .005, .08, 4), [sin(a) * .08, .53 + cos(a) * .03, .09], [0, 0, -a]); k.D(YEL, ball(.015, 5, 4), [sin(a) * .11, .53 + cos(a) * .07, .09]); });
    both(s => { J(k, 0x1a4fae, ball(1, 7, 5), [s * .11, .2, .04], [.4, 0, s * .2], [.03, .085, .09]); k.D(ORANGE, cyl(.011, .011, .1, 5), [s * .05, .055, .05]); k.D(ORANGE, box(.055, .014, .08), [s * .05, .007, .075]); });
  });
  add('felnottcumi_nyaloka', 'Felnőtteknek Való Cuminyalóka', 'Ülés előtt egy, ülés közben kettő.', .6, k => {
    stand(k, .17, .11); both(s => k.M(BRASS, box(.02, .06, .13), [s * .035 + .0, .12, 0]));
    k.at([0, .33, 0], [0, .5, 0], 1, () => { k.D(0x2f9fe8, ext(round([[-.22, -.06], [-.17, -.13], [0, -.1], [.17, -.13], [.22, -.06], [.22, .06], [.17, .13], [0, .1], [-.17, .13], [-.22, .06]], 26), .03, .012), null, [PI / 2, 0, PI / 2].map((_, i) => [0, PI / 2, PI / 2][i]));
      J(k, RED, S(lathe([[.075, 0], [.06, .04], [.075, .1], [.13, .19], [.12, .28], [.07, .335], [0, .35]], 14)), [-.02, 0, 0], [0, 0, PI / 2]); [[-.2, .128], [-.26, .13], [-.31, .1]].forEach(q => J(k, WHITE, ring(q[1], .009, 14, 3), [q[0], 0, 0], [0, PI / 2, 0]));
      k.D(YEL, cyl(.06, .07, .04, 12), [.03, 0, 0], [0, 0, PI / 2]); J(k, YEL, ring(.125, .024, 18, 5), [.17, -.01, 0]); });
  });

  // ===== 1 gummies =====
  cat = 1;
  add('nyujtozkodo_gumimaci', 'Nyújtózkodó Gumimaci', 'A felső polcot is eléri. Ülve.', .74, k => {
    const c = 0x35b84a, l = 0x8fe07a; jblob(k, c, [0, .2, 0], [.15, .17, .13]); jblob(k, l, [0, .19, .075], [.1, .115, .07]); both(s => { jblob(k, c, [s * .11, .065, .11], [.062, .065, .095]); jblob(k, l, [s * .115, .068, .19], [.04, .042, .02], null, 8, 5); J(k, c, ball(.052, 8, 6), [s * .1, .57, 0]); J(k, l, ball(.03, 7, 5), [s * .1, .57, .032]); });
    J(k, c, ball(.135, 13, 9), [0, .46, .01]); jblob(k, l, [0, .425, .11], [.062, .048, .05]); k.D(INK, ball(.019, 7, 5), [0, .447, .158], null, [1.3, .9, .7]); eyes(k, .052, .49, .125, .017); smile(k, 0, .415, .158, .022, .006);
    J(k, c, horn([[-.11, .28, .03], [-.2, .23, .07], [-.17, .15, .13]], .048, .042, 5, 7)); J(k, c, ball(.045, 7, 5), [-.165, .145, .135]);
    J(k, c, horn([[.11, .28, .02], [.23, .32, .03], [.32, .48, .02], [.28, .68, 0], [.08, .78, -.01], [-.15, .76, 0], [-.31, .62, .02], [-.34, .4, .05], [-.33, .22, .07]], .05, .036, 28, 7)); J(k, c, ball(.052, 8, 6), [-.33, .2, .07]);
    k.D(0xe8f4ff, cyl(.075, .06, .05, 10), [-.33, .025, .07]); J(k, RED, ball(1, 9, 6), [-.33, .09, .07], null, [.062, .072, .062]); k.D(LEAF, cone(.045, .025, 5), [-.33, .155, .07]);
  });
  add('ketvegu_gumikigyo', 'Kétvégű Gumikígyó', 'Az eleje málna. A másik eleje citrom.', .6, k => {
    const P = [[-.34, .3, .1], [-.33, .17, .12], [-.26, .055, .14]]; for (let i = 0; i <= 15; i++) { const a = -.95 + i * .82, q = i / 15; P.push([sin(a) * (.23 - q * .05), .055 + q * .24, cos(a) * (.2 - q * .05)]); } P.push([.14, .4, .1], [.13, .52, .1]);
    bands(k, P, () => .048, [RED, ORANGE, YEL, 0x6fd04a, SKY, LILA], 26, 6);
    [[-.34, .33, .115, RED, -.1], [.125, .56, .115, YEL, .15]].forEach(q => k.at([q[0], q[1], q[2]], [.1, q[4], 0], 1, () => { J(k, q[3], ball(1, 10, 7), null, null, [.075, .06, .09]); eyes(k, .036, .035, .062, .014, true); smile(k, 0, -.014, .088, .024, .006); k.D(0xff4f7f, box(.014, .008, .06), [0, -.032, .1], [.3, 0, 0]); both(s => k.D(0xff4f7f, box(.01, .008, .035), [s * .011, -.044, .137], [.3, s * .5, 0])); }));
  });
  add('savanyu_gumicitrom', 'Savanyú Gumicitrom', 'Rossz a kedve. Pont ez benne a jó.', .56, k => {
    const half = (r, y0 = 0, n = 14) => [...Array(n + 1)].map((_, i) => [cos(i / n * PI) * r, y0 + sin(i / n * PI) * r]);
    k.at([0, .09, 0], [0, 0, 0], 1, () => { J(k, 0xffc412, ext(half(.32), .1, .015)); k.D(0xfffbe0, ext(half(.285, .014), .142)); for (let i = 0; i < 5; i++) { const a = (i + .09) / 5 * PI, b = (i + .91) / 5 * PI, m = (a + b) / 2, o = [cos(m) * .03, .022 + sin(m) * .03]; J(k, 0xffe23a, ext([o, ...[0, .33, .67, 1].map(t => { const w = a + (b - a) * t; return [o[0] + cos(w) * .225, o[1] + sin(w) * .225]; })], .166, .004)); }
      eyes(k, .068, .15, .098, .022, true); brows(k, .07, .205, .11, .42, .075); both(s => k.D(INK, tube([[s * .05, .098, .096], [s * .02, .088, .1], [0, .075, .104]], .006, 4, 3))); k.D(0xff6a6a, ball(.026, 8, 6), [0, .07, .096], null, [1, .8, .7]); cheeks(k, .12, .08, .09, .024); });
    both(s => { k.D(0xffc412, tube([[s * .33, .2, 0], [s * .385, .13, .05], [s * .29, .13, .1]], .018, 7, 5)); k.D(WHITE, ball(.034, 7, 5), [s * .285, .132, .1]); jblob(k, 0x3fae4a, [s * .12, .035, .04], [.065, .036, .09], null, 9, 6); k.D(0xffc412, cyl(.022, .022, .08, 6), [s * .12, .07, 0]); });
    sugar(k, [...Array(15)].map((_, i) => { const a = .1 + i / 14 * 2.94; return [cos(a) * .337, .09 + sin(a) * .337, (i % 3 - 1) * .035]; }), .017);
  });
  add('reszketeg_zselepuding', 'Reszketeg Zselépuding', 'Ha rálépnek, ő kér bocsánatot.', .62, k => {
    k.D(0x4a7fe0, lathe([[0, 0], [.17, 0], [.19, .02], [.32, .045], [.31, .06], [.17, .035], [0, .035]], 18)); const lean = y => .62 * Math.max(0, y - .03) ** 2, body = (u, v) => { const a = u * TAU, r = (.235 - v * .085) * (1 + .055 * cos(a * 8)) * (v < .06 ? .93 : 1), y = .035 + v * .33; return [sin(a) * r + lean(y), y + .018 * sin(a) * v, cos(a) * r]; };
    J(k, 0xff5f9f, surf(body, 32, 5)); const top = (u, v) => { const a = u * TAU, t = v * (.5 + .13 * cos(a * 5 + .6) + .06 * sin(a * 3)), h = Math.min(1, t / .3), d = Math.max(0, t - .3), r = .158 * h + d * .11, y = .375 + .035 * (1 - h * h) - d * .4; return [sin(a) * r * (1 + .05 * cos(a * 8)) + lean(y) + .004, y + .018 * sin(a), cos(a) * r * (1 + .05 * cos(a * 8)) + (h === 1 ? .004 : 0)]; };
    J(k, 0xa8480f, surf(top, 32, 5, false, -1)); const X = .038; k.D(WHITE, S(lathe([[.075, 0], [.08, .025], [.045, .055], [.05, .07], [0, .11]], 10)), [X + .06, .395, 0]); J(k, RED, ball(.042, 9, 6), [X + .066, .515, 0]); k.D(LEAF, tube([[X + .066, .55, 0], [X + .08, .6, 0], [X + .13, .62, 0]], .007, 4, 3));
    eyes(k, .06, .2, .19, .021, true); k.D(INK, tube([[-.045, .13, .212], [-.022, .143, .215], [0, .13, .217], [.022, .143, .215], [.045, .13, .212]], .007, 10, 4)); brows(k, .062, .252, .182, -.4, .045); cheeks(k, .115, .16, .185, .022);
  });
  add('foghijas_gumifogsor', 'Foghíjas Gumifogsor', 'A fogorvos ajándéka. Neki vicces volt.', .56, k => {
    const gum = 0xff6f9a, A = a => [sin(a) * .2, cos(a) * .23], U = (r, y) => [...Array(9)].map((_, i) => { const q = A(-2 + i * .5); return [q[0], y, q[1]]; });
    const jaw = (up, skip) => { J(k, gum, K.horn(U(0, 0), .062, .062, 16, 6)); for (let i = 0; i < 8; i++) { if (i === skip) continue; const a = -1.42 + i * .405, q = A(a); k.D(WHITE, box(.074, .1, .05), [q[0], up * .075, q[1]], [0, Math.atan2(sin(a) * .23, cos(a) * .2), 0]); } };
    k.at([0, .13, 0], null, 1, () => { jaw(1, 5); jblob(k, 0xe8304f, [0, .02, .05], [.11, .045, .17], [-.1, 0, 0]); }); k.at([0, .24, -.13], [-.52, 0, 0], 1, () => k.at([0, .06, .13], null, 1, () => { jaw(-1, -1); jblob(k, gum, [0, .02, .02], [.19, .06, .2]); both(s => { k.D(WHITE, ball(.07, 10, 7), [s * .075, .1, .09]); k.D(INK, ball(.032, 7, 5), [s * .07, .115, .148]); }); })); J(k, 0xd84a7a, K.cyl(.05, .05, .32, 9), [0, .19, -.12], [0, 0, PI / 2]);
    both(s => { jblob(k, SKY, [s * .1, .04, .12], [.07, .042, .12]); });
  });
  add('ragadozo_gumidino', 'Ragadozó Gumidínó', 'Mindenhez hozzáragad. Innen a neve.', .74, k => side(k, () => {
    const C = [RED, ORANGE, YEL, 0x6fd04a, SKY]; bands(k, [[-.42, .07, .04], [-.3, .13, .02], [-.17, .25, 0], [0, .3, 0], [.13, .36, 0], [.2, .5, 0], [.22, .66, 0]], t => t < .45 ? .022 + t * .27 : .143 - (t - .45) * .16, C, 16, 9, 1);
    jblob(k, YEL, [-.01, .24, 0], [.17, .13, .13]); both(s => { [[-.1, 0x6fd04a], [.1, 0x6fd04a]].forEach(q => { J(k, q[1], cyl(.048, .055, .18, 8), [q[0], .09, s * .085]); [-.03, 0, .03].forEach(d => k.D(WHITE, ball(.014, 5, 3), [q[0] + .045, .015, s * .085 + d])); }); });
    J(k, C[2], ball(1, 11, 8), [.27, .7, 0], [0, 0, -.12], [.115, .078, .078]); both(s => { k.D(WHITE, ball(.03, 7, 5), [.25, .735, s * .058]); k.D(INK, ball(.017, 6, 4), [.262, .74, s * .08]); k.D(INK, ball(.008, 4, 3), [.375, .71, s * .025]); k.D(INK, tube([[.37, .665, s * .035], [.31, .655, s * .068], [.24, .67, s * .075]], .006, 5, 3)); });
    [[-.24, .285, .03], [-.14, .37, .038], [-.02, .435, .042], [.08, .49, .042], [.12, .6, .036], [.16, .7, .03], [.2, .775, .026]].forEach((q, i) => J(k, i % 2 ? PINK : LILA, cone(q[2], q[2] * 2.1, 5), [q[0], q[1], 0], [0, 0, i > 3 ? 1.1 : .35]));
  }, -.3));

  // ===== 2 chocolates =====
  cat = 2;
  add('megharapott_csokitabla', 'Megharapott Csokitábla', 'Egy kockát kértek. Ez itt a maradék.', .72, k => {
    k.at([0, .1, 0], null, 1, () => { J(k, CHOC, ext([[-.19, .05], [.19, .05], [.19, .36], [.155, .365], [.13, .4], [.095, .4], [.075, .44], [.08, .475], [.03, .48], [.005, .515], [.01, .57], [-.19, .57]], .05));
      [[-.127, .34], [0, .34], [-.127, .43], [0, .43], [-.127, .52], [.127, .31]].forEach(q => J(k, 0x8a4d28, cyl(.06, .078, .022, 4).rotateY(PI / 4), [q[0], q[1], .034], flat, [1, .78, 1]));
      k.M(0xe4ecf4, ext([[-.2, .1], [.2, .1], [.2, .3], [.16, .27], [.12, .31], [.07, .265], [.02, .305], [-.03, .265], [-.08, .31], [-.13, .27], [-.2, .32]], .066)); k.D(LILA, box(.415, .235, .084), [0, .118, 0]); both(s => k.D(YEL, box(.42, .02, .088), [0, .118 + s * .098, 0])); });
    eyes(k, .07, .245, .05, .02, true); smile(k, 0, .2, .046, .035, .008); cheeks(k, .125, .2, .042, .022); both(s => { k.D(DARK, cyl(.018, .018, .1, 6), [s * .09, .075, 0]); jblob(k, RED, [s * .095, .03, .025], [.05, .032, .078], null, 9, 6); });
    k.D(DARK, tube([[.2, .2, 0], [.29, .22, .02], [.32, .34, .03]], .015, 7, 5)); k.D(DARK, tube([[-.2, .22, 0], [-.29, .18, .02], [-.21, .13, .05]], .015, 7, 5)); both(s => k.D(WHITE, ball(.033, 8, 6), s > 0 ? [.323, .36, .03] : [-.205, .13, .055]));
  });
  add('felfulu_csokinyul', 'Félfülű Csokinyúl', 'Rosszul hall, de a célzásokat érti.', .78, k => {
    const c = MILK; jblob(k, c, [0, .22, 0], [.165, .2, .15], null, 14, 10); J(k, c, ball(.125, 13, 9), [0, .47, .02]); jblob(k, 0xc88a54, [0, .44, .115], [.066, .045, .045]); k.D(PINK, ball(.018, 6, 4), [0, .465, .158], null, [1.3, .8, .7]); eyes(k, .05, .505, .118, .017, true); smile(k, 0, .436, .158, .02, .006); k.D(WHITE, box(.034, .036, .012), [0, .404, .148]);
    J(k, c, S(lathe([[.03, 0], [.05, .09], [.046, .19], [.025, .26], [0, .275]], 9)), [-.06, .56, .0], [0, 0, .18], [1, 1, .55]); jblob(k, 0xe0a878, [-.082, .68, .022], [.026, .085, .014], [0, 0, .18], 7, 5);
    k.at([.06, .56, 0], [0, 0, -.2], 1, () => { J(k, c, S(lathe([[.03, 0], [.05, .09]], 9)), null, null, [1, 1, .55]); J(k, 0xf0c090, cyl(.044, .05, .012, 9), [0, .092, 0], [0, 0, -.35], [1, 1, .55]); });
    both(s => { jblob(k, c, [s * .13, .28, .09], [.042, .09, .045], [-.5, 0, s * .35], 8, 6); jblob(k, c, [s * .1, .035, .12], [.06, .036, .1], null, 9, 6); });
    J(k, 0x3a8fe8, surf((u, v) => { const a = u * TAU, top = .19 + .035 * (Math.round(u * 20) % 2 ? 1 : -1), y = .02 + (top - .02) * v, q = Math.sqrt(Math.max(0, 1 - ((y - .22) / .2) ** 2)); return [sin(a) * (.165 * q + .012), y, cos(a) * (.15 * q + .012)]; }, 20, 3)); k.D(RED, ring(.105, .022, 14, 5), [0, .375, .01], flat); both(s => k.D(RED, cone(.045, .08, 5), [s * .05, .365, .13], [0, 0, s * PI / 2])); k.M(GOLD, ball(.034, 9, 6), [0, .355, .145]);
  });
  add('haromemeletes_csokikut', 'Háromemeletes Csokikút', 'Kikapcsolni még senki sem merte.', .78, k => {
    const M = 0xe4ecf4, bowl = (y, r, h, n) => { k.M(M, lathe([[.03, 0], [r * .7, h * .4], [r, h], [r * .97, h + .012], [r * .9, h]], n), [0, y, 0]); J(k, CHOC, cyl(r * .95, r * .9, .012, n), [0, y + h + .004, 0]); };
    k.M(M, lathe([[0, 0], [.2, 0], [.2, .03], [.12, .05], [.12, .08]], 14)); bowl(.07, .31, .1, 18); k.M(M, cyl(.026, .034, .5, 8), [0, .4, 0]); bowl(.36, .2, .06, 15); bowl(.55, .125, .05, 12);
    const fall = (n, r, y0, y1, off, t) => around(n, (a, i, x, z) => { const y = y1 + (i % 2) * .0; J(k, i % 2 ? CHOC : 0x8f5230, horn([[x * r * .85, y0 + .012, z * r * .85], [x * (r + .012), y0, z * (r + .012)], [x * (r + .022), y0 - .05, z * (r + .022)], [x * (r + .03), y, z * (r + .03)]], t, t * .8, 6, 5)); }, off);
    fall(9, .2, .43, .17, .2, .036); fall(7, .125, .61, .425, .1, .03); J(k, CHOC, S(lathe([[.075, 0], [.07, .05], [.04, .1], [0, .12]], 10)), [0, .6, 0]);
    J(k, RED, S(lathe([[0, 0], [.03, .015], [.058, .065], [.045, .1], [0, .11]], 9)), [0, .7, 0]); k.D(LEAF, cone(.05, .028, 5), [0, .815, 0]);
    [[-.26, .55, WHITE, PINK], [.27, -.55, YEL, ORANGE]].forEach(q => k.at([q[0], .19, .11], [.25, 0, q[1]], 1, () => { k.D(0xe8c890, cyl(.009, .009, .28, 5), [0, .12, 0]); k.D(q[2], cyl(.042, .042, .055, 8), [0, .03, 0]); k.D(q[3], cyl(.042, .042, .055, 8), [0, .09, 0]); }));
  });
  add('kifosztott_bonbondoboz', 'Kifosztott Bonbondoboz', 'A mogyorósok gyanús körülmények között tűntek el.', .62, k => {
    k.at([0, .335, -.14], [-.12, 0, 0], 1, () => { J(k, 0xc81840, ext(heart(.33), .05, .012, 5)); const h = heart(.33).getPoints(5).map(p => [p.x * 1.02, p.y * 1.02, .03]); k.M(GOLD, K.tube([...h.slice(0, -1), h[0]], .011, 24, 3)); [[1, .75], [1, -.75]].forEach(q => k.D(YEL, box(.045, .5, .012), [0, .0, .038], [0, 0, q[1]])); both(s => J(k, YEL, ball(1, 9, 5), [s * .07, .03, .06], [0, 0, s * .45], [.075, .042, .03])); J(k, ORANGE, ball(.03, 7, 5), [0, .015, .075]); });
    k.at([0, .175, .07], [-1.05, 0, 0], 1, () => { J(k, 0xe83058, ext(heart(.32), .08, .01, 5), [0, .03, 0]); k.D(0xffd9e4, ext(heart(.285), .02, 0, 5), [0, .03, .045]);
      const P = [[-.155, .15], [.155, .15], [-.05, .09], [.055, .09], [-.15, .03], [.15, .03], [-.055, -.03], [.055, -.03], [0, -.14]]; P.forEach((p, i) => { const full = [1, 2, 5, 8].includes(i); k.D(full ? 0x9a5fe0 : WHITE, lathe([[.0, 0], [.03, 0], [.047, .032], [.028, .006], [0, .006]], 7), [p[0], p[1] + .03, .056], flat); if (!full) return; J(k, [0, CHOC, DARK, 0, 0, 0xfff0d8, 0, 0, MILK][i], ball(.037, 7, 5), [p[0], p[1] + .03, .085]); J(k, [0, WHITE, PINK, 0, 0, RED, 0, 0, YEL][i], ring(.016, .006, 7, 3), [p[0], p[1] + .03, .12]); }); });
  });
  add('becsapos_csokitaller', 'Becsapós Csokitallér', 'A sárkányok legédesebb csalódása.', .66, k => {
    k.D(DARKWOOD, box(.4, .05, .22), [0, .025, 0]).D(WOOD, box(.32, .04, .17), [0, .07, 0]); both(s => k.M(BRASS, cone(.035, .09, 4), [s * .15, .12, 0]));
    k.at([0, .36, 0], [-.06, 0, 0], 1, () => { const C = (r, a, b, n) => [...Array(n + 1)].map((_, i) => { const w = a + (b - a) * i / n; return [cos(w) * r, sin(w) * r]; });
      J(k, CHOC, ext([...C(.27, 1.3, TAU + .5, 24), [.2, .115], [.16, .125], [.15, .17], [.105, .175], [.1, .22]], .05, .006)); J(k, 0x8a4d28, ring(.215, .012, 22, 3), [0, 0, .03]);
      const cut = [[.265, -.02], [.17, -.02], [.13, .04], [.04, .03], [.01, .1], [-.06, .11], [-.09, .19]]; k.M(GOLD, ext([...C(.283, 2.05, TAU - .05, 20), ...cut], .068, .004)); k.M(0xe89a1a, K.tube(C(.235, 2.35, TAU - .35, 12).map(p => [...p, .042]), .01, 18, 3));
      k.M(0xffd86a, ext([[-.1, -.07], [.1, -.07], [.12, .06], [.055, .0], [0, .085], [-.055, .0], [-.12, .06]], .03, .004), [-.045, -.075, .045]); [-.12, 0, .12].forEach((x, i) => k.M(0xffd86a, ball(.018, 6, 4), [-.045 + x, -.075 + (i === 1 ? .1 : .075), .055]));
      for (let i = 0; i < cut.length - 1; i += 1) { const a = cut[i], b = cut[i + 1]; k.M(0xffd86a, surf((u, v) => { const x = a[0] + (b[0] - a[0]) * u, y = a[1] + (b[1] - a[1]) * u, w = v * 4.4, r = .04; return [x - .75 * r * (1 - cos(w)) * .4 - .0, y - r * sin(w) * .0 - r * (1 - cos(w)) * .9, .036 + r * sin(w) + .004]; }, 1, 7, true)); } });
  });
  add('olvadozo_csokihattyu', 'Olvadozó Csokihattyú', 'Jégszobornak jelentkezett. Félreértés volt.', .78, k => {
    k.D(WHITE, box(.4, .04, .3), [0, .02, 0]).D(0xffc8de, box(.31, .17, .22), [0, .125, 0]).D(WHITE, box(.36, .03, .26), [0, .225, 0]); k.M(GOLD, box(.13, .05, .01), [0, .12, .113]);
    const c = 0x9a5830, l = 0xc88a54; jblob(k, c, [.02, .33, 0], [.21, .11, .12], [0, 0, .12], 13, 9); J(k, c, cone(.07, .16, 6), [.24, .4, 0], [0, 0, -1.0]);
    both(s => { [[.03, .39, .15, .3], [.075, .43, .13, .55], [.12, .46, .105, .8]].forEach((q, i) => jblob(k, i % 2 ? l : c, [q[0], q[1], s * (.095 - i * .012)], [q[2], .055, .03], [0, 0, q[3]], 9, 6)); });
    J(k, c, horn([[-.14, .34, 0], [-.24, .43, 0], [-.21, .56, 0], [-.12, .65, 0], [-.13, .76, 0], [-.22, .775, 0]], .068, .04, 18, 8)); J(k, c, ball(1, 10, 7), [-.22, .775, 0], [0, 0, .15], [.066, .052, .05]); k.D(ORANGE, cone(.028, .1, 5), [-.315, .755, 0], [0, 0, PI / 2 + .2]); both(s => { k.D(WHITE, ball(.021, 7, 5), [-.232, .795, s * .036]); k.D(INK, ball(.012, 5, 4), [-.24, .797, s * .052]); });
    k.M(GOLD, cyl(.036, .028, .035, 6), [-.2, .838, 0], [0, 0, -.1]); around(5, (a, i, x, z) => k.M(GOLD, cone(.014, .04, 4), [-.197 + x * .027, .868, z * .027]));
    [[-.13, .07, .02], [-.05, .15, .024], [.035, .08, .02], [.11, .185, .026]].forEach(q => { J(k, c, horn([[q[0], .27, .08], [q[0], .262, .132], [q[0], .23, .14], [q[0], .262 - q[1], .125]], q[2], q[2] * .85, 7, 6)); J(k, c, ball(q[2] * 1.15, 7, 5), [q[0], .26 - q[1], .126]); });
    J(k, c, horn([[.17, .3, .03], [.195, .25, .05], [.185, .14, .05], [.2, .03, .06]], .028, .032, 7, 6)); [[.2, .015, .13, .1], [.09, .012, .19, .08]].forEach(q => jblob(k, c, [q[0], q[1], q[2]], [q[3], .02, q[3] * .75], null, 11, 5));
  });

  // ===== 3 gingerbread =====
  cat = 3;
  const icing = (k, pts, r = .008, n = 10, c = WHITE) => k.D(c, K.tube(pts, r, n, 3)), dots = (k, c, list, z, r = .014) => list.forEach(p => k.D(c, ball(r, 6, 4), [p[0], p[1], p[2] === undefined ? z : p[2]], null, [1, 1, .6]));
  add('sziv_mezeskalacs', 'Kettétört Mézeskalácsszív', 'Annak szánták, aki Morgót felébreszti. Még vár.', .7, k => {
    k.D(DARKWOOD, box(.36, .045, .24), [0, .022, 0]).D(WOOD, box(.29, .035, .18), [0, .06, 0]); both(s => k.M(BRASS, tube([[s * .1, .07, .07], [s * .12, .15, .055], [s * .115, .1, -.01], [s * .1, .07, -.06]], .011, 7, 4)));
    const s0 = .32, H = heart(s0).getPoints(8).map(p => [p.x, p.y]), m = 16, zz = [[0, .42 * s0], [.035, .085], [-.03, .02], [.04, -.055], [-.03, -.13], [.03, -.21], [0, -s0]], L = [...H.slice(0, m), ...zz.slice(0, -1)], Q = [...H.slice(m, 32), ...zz.slice(1).reverse().slice(0, -1)];
    k.at([0, .4, 0], [-.05, 0, 0], 1, () => { [[L, -1], [Q, 1]].forEach(([P, s]) => k.at([s * .014, 0, 0], [0, 0, s * -.045], 1, () => { k.D(BAKED, ext(P, .06, .01)); J(k, 0xd81c38, ext(P.map(p => [p[0] * .86 + s * .017, p[1] * .86 + .004]), .096));
        const e = (s < 0 ? H.slice(0, m + 1) : H.slice(m, 33)).filter((_, i) => i % 1 === 0); icing(k, e.flatMap((p, i) => { const q = e[i + 1]; const f = (a, w) => [a[0] * w, a[1] * w + .003, .036]; return q ? [f(p, .955), f([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], .885)] : [f(p, .955)]; }), .009, 30);
        const fl = [s * .165, .175]; around(5, (a, i, x, y) => k.D(WHITE, oct(.02), [fl[0] + x * .026, fl[1] + y * .026, .052], null, [1, 1, .6])); k.D(YEL, ball(.018, 6, 4), [...fl, .058]); 
        // the inscription for whoever wakes the dragon: three lines of icing squiggles and the sleeper himself
        if (s > 0) [[.075, .25, .095], [.07, .235, .035], [.065, .185, -.025]].forEach(([a, b, y], n) => icing(k, [...Array(9 - n)].map((_, i) => [a + (b - a) * i / (8 - n), y + (i % 2 ? .017 : -.012) * (1 - (i * 7 + n) % 3 * .25), .051]), .0065, 14 - n));
        else { const D = 0x58d05a, z = .056; k.D(D, ball(1, 9, 6), [-.155, .035, z], null, [.066, .042, .022]); k.D(D, horn([[-.205, .02, z], [-.2, -.03, z], [-.13, -.035, z], [-.085, -.02, z]], .02, .006, 6, 5)); k.D(D, ball(1, 8, 6), [-.1, .035, .066], null, [.036, .029, .022]); k.D(INK, arc(.011, .0035), [-.1, .042, .088], [0, 0, PI]); k.D(YEL, ext([[-.03, 0], [.03, 0], [.012, .05], [-.004, .028], [-.03, .045]], .012), [-.17, .065, z]); [[-.07, .085, .011], [-.055, .115, .008]].forEach(q => k.D(WHITE, ring(q[2], .0035, 7, 3), [q[0], q[1], .053])); }
      }));
      k.D(WHITE, S(K.tube(zz.map((p, i) => [p[0] * .8, p[1] + (i ? 0 : .01), .05]), .016, 16, 4))); k.D(WHITE, S(K.tube(zz.map((p, i) => [p[0] * .8, p[1], -.03]), .014, 8, 3))); [[.06, .35], [-.015, -.3], [-.09, .35], [-.165, -.3]].forEach(q => { k.D(WHITE, box(.13, .02, .018), [0, q[0], .064], [0, 0, q[1]]); both(s => k.D(WHITE, oct(.017), [s * .065 * cos(q[1]), q[0] + s * .065 * sin(q[1]), .064])); }); });
  });
  add('szokott_mezeskalacsember', 'Megszökött Mézeskalácsember', 'A sütő óta fut. Még meleg.', .74, k => {
    k.M(STEEL, box(.52, .014, .3), [0, .007, 0]); [[0, .15, .52, .014], [0, -.15, .52, .014]].forEach(q => k.M(STEEL, box(q[2], .035, q[3]), [q[0], .017, q[1]])); both(s => k.M(STEEL, box(.014, .035, .3), [s * .26, .017, 0]));
    k.at([0, .01, 0], [0, 0, -.1], 1, () => { const G = GINGER; k.D(G, ball(1, 14, 9), [.03, .62, 0], null, [.135, .13, .065]); k.D(G, ball(1, 12, 8), [0, .4, 0], null, [.12, .16, .065]);
      const limb = (a, b, r = .052) => k.at(null, null, [1, 1, .85], () => { k.D(G, horn(a, r, r * .92, 7, 8)); k.D(G, ball(r * .98, 8, 6), a[a.length - 1]); k.D(WHITE, ring(r * 1.0, .008, 10, 3), b[0], b[1]); });
      limb([[.05, .3, .01], [.15, .2, .02], [.1, .06, .02]], [[.115, .095, .02], [PI / 2, .2, 0]]); limb([[-.05, .3, -.01], [-.14, .22, -.02], [-.29, .25, -.02]], [[-.24, .238, -.02], [0, PI / 2 - .1, 0]]); limb([[.08, .47, .03], [.2, .42, .05], [.27, .53, .06]], [[.25, .49, .058], [PI / 2, .5, 0]], .045); limb([[-.08, .48, .02], [-.15, .4, .06], [-.05, .37, .1]], [[-.1, .377, .085], [.0, 1.3, 0]], .042);
      eyes(k, .048, .645, .065, .018); [[.03, 0]].forEach(q => { k.D(WHITE, arc(.05, .009), [.03, .6, .06], [0, 0, PI]); k.D(PINK, ball(.018, 6, 4), [-.055, .605, .05], null, [1, 1, .5]).D(PINK, ball(.018, 6, 4), [.115, .605, .05], null, [1, 1, .5]); }); k.D(WHITE, tube([[-.06, .72, .045], [-.03, .7, .055], [0, .73, .048], [.03, .705, .055], [.06, .735, .048], [.09, .71, .05], [.115, .715, .04]], .009, 14, 4)); dots(k, RED, [[.012, .47], [.004, .33]], .066, .019); dots(k, 0x4ab84a, [[.008, .4]], .07, .019);
      k.D(WOOD, cyl(.011, .011, .5, 6), [-.16, .53, .09], [0, 0, .95]); k.D(RED, ball(.095, 10, 7), [-.36, .66, .09]); [[-.4, .7, .165], [-.33, .63, .178], [-.3, .71, .16], [-.39, .62, .165]].forEach(p => k.D(WHITE, ball(.014, 5, 4), p)); both(s => k.D(RED, cone(.035, .08, 4), [-.36 + s * .045, .765, .09], [0, 0, s * -.6])); });
    [[-.2, .06], [-.13, .1], [.2, -.06], [-.06, .11]].forEach((p, i) => k.D(BAKED, oct(.014), [p[0], .02, p[1]], [i, i, 0]));
  });
  add('nyalka_mezeshuszar', 'Nyalka Mézeskalácshuszár', 'Bátor vitéz, csak a teától fél.', .78, k => side(k, () => {
    k.D(0x5fc060, S(lathe([[0, 0], [.3, 0], [.3, .02], [.27, .035], [0, .035]], 16)), null, null, [1.15, 1, .55]);
    const H = [[-.25, .02], [-.16, .02], [-.13, .15], [-.05, .2], [.07, .19], [.13, .13], [.12, .02], [.21, .02], [.22, .17], [.24, .28], [.29, .38], [.36, .34], [.41, .39], [.36, .48], [.29, .55], [.27, .63], [.21, .56], [.13, .5], [.07, .39], [-.1, .37], [-.22, .36], [-.27, .26], [-.23, .14]]; k.D(GINGER, ext(round(H, 38), .09, .01), [0, .01, 0]);
    k.D(WHITE, horn([[-.24, .34, 0], [-.33, .36, 0], [-.38, .24, 0], [-.35, .1, 0]], .045, .012, 9, 6));
    both(s => { const z = s * .058; icing(k, [[.12, .52, z], [.17, .47, z], [.15, .42, z], [.2, .4, z], [.18, .35, z]], .011, 6); icing(k, [[.31, .5, z], [.33, .42, z], [.28, .4, z]], .007, 5); icing(k, [[.32, .44, z], [.22, .42, z], [.1, .46, s * .07]], .007, 5, RED); k.D(INK, ball(.015, 6, 4), [.3, .48, z]); [[-.21, .06], [.165, .06]].forEach(q => k.D(WHITE, box(.085, .014, .012), [q[0], q[1], z])); k.D(WHITE, ext(heart(.04), .012, 0, 3), [-.16, .27, z]);
      k.D(0x2f5fd0, horn([[0, .42, s * .05], [.07, .33, s * .085], [.05, .24, s * .085]], .05, .036, 6, 7)); k.D(INK, horn([[.052, .25, s * .086], [.045, .13, s * .085]], .04, .034, 3, 7)); k.D(INK, ball(1, 7, 5), [.065, .115, s * .086], null, [.055, .03, .034]); });
    k.D(0xffd23a, box(.2, .03, .125), [-.0, .39, 0]); k.D(RED, S(lathe([[.08, 0], [.095, .06], [.105, .16], [.06, .2], [0, .21]], 10)), [0, .4, 0], null, [1, 1, .8]); [.47, .53].forEach(y => k.D(YEL, ring(.094, .009, 11, 3), [0, y, 0], flat, [1.03, .84, 1]));
    k.D(0xf0b070, ball(.085, 11, 8), [.01, .68, 0]); k.D(CHOC, horn([[.09, .66, 0], [.085, .652, .04], [.05, .67, .085]], .017, .005, 5, 5)).D(CHOC, horn([[.09, .66, 0], [.085, .652, -.04], [.05, .67, -.085]], .017, .005, 5, 5)); both(s => k.D(INK, ball(.012, 5, 4), [.075, .7, s * .04])); k.D(0xf0b070, ball(.02, 6, 4), [.097, .682, 0]);
    k.D(0x2f5fd0, cyl(.085, .078, .13, 12), [0, .795, 0]).D(YEL, cyl(.081, .081, .025, 12), [0, .74, 0]).D(INK, cyl(.092, .092, .014, 12), [.022, .73, 0]); k.D(WHITE, horn([[.05, .84, 0], [.07, .93, 0], [.02, .98, 0]], .022, .034, 5, 6)); k.D(RED, ball(.02, 6, 4), [.085, .8, 0]);
    k.D(RED, horn([[.03, .56, .08], [.12, .55, .11], [.2, .64, .1]], .036, .03, 6, 6)); k.D(0xf0b070, ball(.034, 7, 5), [.205, .66, .1]); bands(k, [[.2, .62, .1], [.24, .76, .1], [.27, .88, .1], [.235, .935, .1], [.19, .9, .1]], () => .015, [RED, WHITE], 10, 4, 1);
  }, -.25));
  add('ropogos_kakukkos_ora', 'Ropogós Kakukkos Óra', 'Pontos, amíg a madár meg nem éhezik.', .78, k => {
    stand(k, .18, .13); k.D(WOOD, box(.05, .62, .035), [0, .38, -.075]);
    k.at([0, .3, 0], null, 1, () => { k.D(GINGER, ext([[-.17, .06], [.17, .06], [.17, .33], [0, .5], [-.17, .33]], .13, .008)); both(s => { k.at([s * .115, .435, 0], [0, 0, s * -.785], 1, () => { k.D(BAKED, box(.31, .035, .2), [0, .0, 0]); k.D(WHITE, box(.32, .02, .21), [0, .024, 0]); for (let i = 0; i < 5; i++) k.D(WHITE, ball(.024, 6, 4), [-.125 + i * .063, .004, .1], null, [1, 1.25, .6]); }); }); J(k, RED, ball(.034, 8, 6), [0, .575, .03]);
      k.D(WHITE, cyl(.105, .105, .02, 18), [0, .185, .078], flat); k.D(RED, ring(.105, .013, 18, 4), [0, .185, .086]); around(12, (a, i, x, y) => i % 3 || k.D(CHOC, box(.012, .026, .01), [x * .078, .185 + y * .078, .09], [0, 0, -a])); k.D(CHOC, box(.012, .07, .01), [.02, .212, .092], [0, 0, -.6]).D(CHOC, box(.013, .05, .01), [-.02, .19, .092], [0, 0, 1.3]).D(RED, ball(.012, 6, 4), [0, .185, .094]);
      k.D(DARK, box(.1, .1, .02), [0, .35, .066]); both(s => k.D(PINK, box(.05, .1, .012), [s * .072, .35, .095], [0, s * -1.1, 0])); k.D(YEL, tube([[0, .335, .06], [0, .32, .11], [0, .345, .15]], .012, 6, 5)); k.D(YEL, ball(1, 9, 7), [0, .365, .165], null, [.042, .044, .055]).D(YEL, ball(.036, 8, 6), [0, .405, .195]).D(ORANGE, cone(.014, .04, 5), [0, .4, .245], flat); eyes(k, .018, .415, .222, .008); both(s => k.D(ORANGE, ball(1, 6, 4), [s * .042, .37, .155], [0, 0, s * .3], [.012, .03, .04])); });
    k.D(CHOC, box(.012, .2, .01), [0, .27, .03]); k.D(GINGER, ext(heart(.052), .025, .004), [0, .17, .035]); k.D(WHITE, ext(heart(.026), .012), [0, .172, .056]); both(s => { k.D(WHITE, cyl(.005, .005, .17, 4), [s * .11, .3, .03]); J(k, s < 0 ? MINT : LILA, S(lathe([[0, 0], [.024, .03], [.032, .07], [.016, .11], [0, .115]], 7)), [s * .11, s < 0 ? .12 : .17, .03]); });
  });
  add('morzsavagany_mozdony', 'Mézeskalács Gőzmozdony', 'Menetrend szerint morzsál.', .64, k => side(k, () => {
    both(s => { k.D(WHITE, box(.76, .025, .028), [0, .042, s * .11]); [-.32, -.19, -.06, .07, .2, .33].forEach((x, i) => s > 0 && k.D(i % 2 ? CHOC : BAKED, box(.06, .03, .34), [x, .015, 0])); });
    k.D(CHOC, box(.62, .045, .17), [-.01, .185, 0]); k.D(GINGER, cyl(.12, .12, .36, 14), [.1, .315, 0], [0, 0, PI / 2]); [-.02, .09, .2].forEach(x => k.D(WHITE, ring(.121, .012, 13, 3), [x, .315, 0], [0, PI / 2, 0])); k.D(BAKED, cyl(.128, .128, .03, 14), [.285, .315, 0], [0, 0, PI / 2]); k.at([.302, .315, 0], [0, PI / 2, 0], 1, () => { eyes(k, .045, .03, .008, .018, true); smile(k, 0, -.018, .008, .04, .008); });
    k.D(GINGER, box(.22, .32, .24), [-.19, .36, 0]); both(s => { k.D(0xffe27a, box(.11, .11, .012), [-.19, .42, s * .121]); k.D(WHITE, box(.13, .014, .018), [-.19, .48, s * .122]).D(WHITE, box(.13, .014, .018), [-.19, .36, s * .122]).D(WHITE, box(.014, .12, .018), [-.25, .42, s * .122]).D(WHITE, box(.014, .12, .018), [-.13, .42, s * .122]); icing(k, [[-.28, .25, s * .124], [-.23, .29, s * .124], [-.19, .25, s * .124], [-.15, .29, s * .124], [-.1, .25, s * .124]], .008, 6); });
    k.D(RED, box(.29, .03, .3), [-.19, .535, 0]); [-.29, -.19, -.09].forEach(x => both(s => k.D(WHITE, ball(.034, 5, 4), [x, .53, s * .15], null, [1.1, 1, .5]))); k.D(CHOC, cyl(.045, .032, .13, 9), [.18, .48, 0]); k.D(RED, cyl(.05, .05, .025, 9), [.18, .54, 0]); [[.17, .6, 0, .06], [.12, .655, .01, .065], [.05, .7, 0, .055]].forEach(q => k.D(0xffd6ea, ball(q[3], 8, 6), [q[0], q[1], q[2]])); J(k, YEL, ball(.04, 8, 6), [.05, .435, 0], null, [1, .9, 1]);
    [[-.2, .1], [.02, .075], [.19, .075]].forEach(q => both(s => k.at([q[0], q[1] + .055, s * .125], null, 1, () => { swirl(k, q[1], two(RED, WHITE, 6), .8, .016, 1); })));
    k.D(MINT, ext([[0, 0], [.09, 0], [0, .1]], .2), [.3, .06, 0]);
  }, -.42));
  add('fahejas_mezessarkany', 'Fahéjas Mézeskalácssárkány', 'Tüzet nem fúj, csak fahéjillatot.', .74, k => {
    const G = GINGER; k.D(G, horn([[.05, .12, -.06], [.22, .07, -.05], [.33, .12, 0], [.35, .24, .03]], .075, .022, 10, 7)); k.D(WHITE, ext(heart(.05), .03, .005), [.35, .28, .03], [0, 0, .2 + PI]);
    both(s => k.at([s * .11, .36, -.07], [0, s * -.25, s * .12], [s, 1, 1], () => { const W = [[0, 0], [.09, .15], [.25, .24], [.27, .12], [.22, .03], [.17, .055], [.13, -.03], [.08, .01], [.04, -.05]]; k.D(BAKED, ext(W, .025, .006)); icing(k, [[.09, .15, .022], [.17, .2, .022], [.25, .24, .022]], .008, 4); icing(k, [[.02, .02, .022], [.12, .12, .022], [.25, .23, .022]], .007, 4); icing(k, [[.02, .0, .022], [.12, .06, .022], [.22, .04, .022]], .007, 4); }));
    k.D(G, ball(1, 11, 8), [0, .22, 0], null, [.15, .19, .12]); k.D(0xffe6c0, ball(1, 10, 7), [0, .2, .05], null, [.1, .14, .09]); [.13, .19, .25].forEach((y, i) => icing(k, [[-.07, y + .01, .115], [0, y - .004, .142], [.07, y + .01, .115]], .007, 5));
    k.at([0, .49, .02], null, 1, () => { k.D(G, ball(.135, 13, 9)); k.D(G, ball(1, 11, 7), [0, -.04, .11], null, [.09, .062, .08]); both(s => { k.D(INK, ball(.01, 5, 4), [s * .03, -.012, .18]); k.D(WHITE, cone(.03, .11, 6), [s * .075, .15, -.02], [0, 0, s * -.35]); k.D(G, cone(.045, .11, 4), [s * .15, .03, -.02], [0, 0, s * -1.2]); }); eyes(k, .055, .04, .118, .02, true); k.D(WHITE, arc(.05, .008), [0, -.05, .18], [.15, 0, PI]); cheeks(k, .1, -.02, .1, .022); [[0, .15, .02], [0, .13, -.07], [0, .05, -.13]].forEach((p, i) => k.D(WHITE, cone(.026, .07, 4), p, [-i * .7, 0, 0])); });
    both(s => { k.D(G, ball(1, 9, 6), [s * .1, .045, .09], null, [.062, .045, .095]); dots(k, WHITE, [[s * .07, .035], [s * .1, .03], [s * .13, .035]], .183, .012); k.D(G, horn([[s * .13, .3, .04], [s * .16, .24, .12], [s * .07, .245, .165]], .042, .034, 6, 7)); });
    k.at([0, .255, .185], [0, 0, 1.25], 1, () => { [-1, 1].forEach(s => k.D(0xa8562a, cyl(.02, .02, .34, 7), [s * .017, 0, 0])); k.D(0xe0a878, cyl(.012, .012, .344, 5), [-.017, 0, 0]).D(0xe0a878, cyl(.012, .012, .344, 5), [.017, 0, 0]); k.D(RED, box(.08, .022, .046), null); });
  });

  // ===== 4 candy machines =====
  cat = 4;
  add('pocakos_golyogep', 'Pocakos Rágógömbgép', 'Egy érme, egy golyó, egy böffentés.', .78, k => {
    k.D(RED, S(lathe([[0, 0], [.2, 0], [.205, .03], [.15, .06], [.145, .1], [.165, .2], [.19, .245], [.12, .26], [0, .26]], 16))); k.M(GOLD, ring(.185, .014, 18, 4), [0, .25, 0], flat);
    eyes(k, .062, .185, .153, .021, true); k.M(STEEL, cyl(.036, .036, .03, 10), [0, .15, .165], flat); k.M(STEEL, box(.014, .062, .02), [0, .15, .185], [0, 0, .5]); k.D(DARK, ball(1, 9, 6), [0, .082, .135], null, [.058, .034, .035]); J(k, YEL, ball(.026, 8, 6), [.012, .078, .165]);
    J(k, 0xffb8d8, ball(.135, 9, 7), [0, .43, 0]); for (let i = 0; i < 24; i++) { const y = .78 - i / 23 * 1.6, a = i * 2.4, q = Math.sqrt(1 - Math.min(1, y * y)); J(k, [RED, YEL, SKY, 0x6fd04a, PINK, ORANGE, LILA][i % 7], ball(.045, 6, 4), [sin(a) * q * .147, .43 + y * .147, cos(a) * q * .147]); }
    k.T(0xdff4ff, ball(.2, 16, 11), [0, .435, 0]); k.D(RED, S(lathe([[.13, 0], [.135, .02], [.08, .06], [0, .075]], 14)), [0, .59, 0]); k.M(GOLD, ball(.028, 8, 6), [0, .685, 0]);
  });
  add('kinalgato_cukorkaagyu', 'Kínálgató Cukorkaágyú', 'Célozni nem tud, csak kínálni.', .62, k => side(k, () => {
    k.at([0, .24, 0], [0, 0, .5], 1, () => { [[-.17, .125, .12], [-.06, .12, .1], [.04, .115, .1], [.14, .11, .1], [.24, .115, .1]].forEach((q, i) => J(k, i % 2 ? WHITE : PINK, cyl(q[1] - .004, q[1], q[2], 14), [q[0], 0, 0], [0, 0, -PI / 2])); J(k, PINK, ball(.122, 11, 7), [-.22, 0, 0]); k.M(GOLD, ball(.04, 8, 6), [-.36, 0, 0]); k.M(GOLD, ring(.118, .026, 16, 5), [.29, 0, 0], [0, PI / 2, 0]); k.D(DARK, cyl(.1, .1, .01, 12), [.292, 0, 0], [0, 0, PI / 2]);
      k.D(CREAM, tube([[-.2, .1, 0], [-.21, .2, 0], [-.27, .2, 0], [-.25, .27, 0]], .009, 8, 4)); k.D(YEL, ext(star(6, .045, .018), .014), [-.25, .29, 0]);
      [[.34, .045, .04, SKY, .4], [.35, -.05, .035, YEL, -.5], [.33, .02, -.055, MINT, 1.2], [.42, .0, .01, RED, .1]].forEach(q => bonbon(k, [q[0], q[1], q[2]], [.3, q[4], q[4]], .85, q[3])); });
    both(s => k.at([-.03, .175, s * .17], null, 1, () => { swirl(k, .175, two(0x7a4222, YEL, 10), .5, .022, 1); k.M(GOLD, ball(.034, 7, 5), [0, 0, s * .025]); })); k.D(CHOC, cyl(.02, .02, .34, 6), [-.03, .175, 0], flat); both(s => k.D(CHOC, box(.42, .05, .035), [-.2, .1, s * .085], [0, 0, .33]));
  }, -.3));
  add('fortyogo_karamellfozo', 'Fortyogó Karamellfőző', 'A nyomás kiváló. A türelem elforrt.', .74, k => {
    k.D(0xc04a3a, cyl(.17, .18, .14, 12), [-.07, .07, 0]); [.035, .075, .115].forEach(y => k.D(0xe8a090, cyl(.178, .178, .008, 12), [-.07, y, 0])); k.D(DARK, box(.13, .085, .02), [-.07, .06, .172]); k.G(0xffa028, .8, cone(.03, .065, 5), [-.09, .055, .184]).G(0xffa028, .8, cone(.024, .05, 5), [-.045, .048, .184]);
    k.M(COPPER, S(lathe([[0, .14], [.14, .145], [.195, .22], [.185, .32], [.12, .39], [.06, .43], [.05, .5]], 16)), [-.07, 0, 0]); k.M(GOLD, ring(.193, .012, 18, 4), [-.07, .26, 0], flat); k.M(COPPER, tube([[-.07, .49, 0], [-.07, .6, 0], [.05, .66, 0], [.19, .6, .02], [.225, .47, .03], [.225, .36, .03]], .034, 18, 7)); k.M(GOLD, ring(.04, .012, 10, 4), [-.07, .5, 0], flat); k.M(GOLD, ring(.04, .012, 10, 4), [.225, .37, .03], flat);
    k.D(WHITE, cyl(.062, .062, .022, 14), [-.07, .32, .18], [PI / 2 - .35, 0, 0]); k.M(GOLD, ring(.062, .011, 14, 4), [-.07, .324, .19], [-.35, 0, 0]); k.D(RED, box(.01, .05, .008), [-.055, .334, .196], [-.35, 0, -.8]);
    J(k, SYRUP, horn([[.225, .37, .03], [.225, .28, .03], [.222, .19, .03]], .026, .018, 4, 6)); k.D(SKY, S(lathe([[0, 0], [.075, 0], [.1, .05], [.105, .15], [.095, .15], [.09, .1]], 12)), [.225, 0, .03]); J(k, SYRUP, S(lathe([[.095, .135], [.05, .165], [0, .19]], 11)), [.225, .0, .03]); J(k, SYRUP, ball(.026, 7, 5), [.265, .125, .115]);
    k.M(IRON, cyl(.014, .014, .09, 6), [-.2, .36, 0], [0, 0, .5]); [[-.235, .42, 0, .034], [-.265, .48, .01, .045], [-.24, .55, 0, .04]].forEach(q => k.D(0xf4f4ff, ball(q[3], 8, 6), [q[0], q[1], q[2]]));
  });
  add('cukorkaoszto_robot', 'Cukorkaosztó Robot', 'Köszönöm helyett csörögni szokott.', .76, k => {
    k.D(IRON, box(.26, .05, .2), [0, .055, 0]); both(s => { k.D(INK, cyl(.055, .055, .05, 12), [s * .145, .055, .05], [0, 0, PI / 2]).D(INK, cyl(.055, .055, .05, 12), [s * .145, .055, -.05], [0, 0, PI / 2]); k.D(YEL, cyl(.025, .025, .056, 8), [s * .145, .055, .05], [0, 0, PI / 2]); });
    k.D(0x38b8b0, box(.27, .24, .2), [0, .2, 0]); k.D(WHITE, cyl(.07, .07, .012, 14), [0, .205, .103], flat); J(k, RED, ext(heart(.04), .02, .004, 4), [0, .205, .11]); [RED, YEL, 0x6fd04a].forEach((c, i) => k.D(c, ball(.014, 6, 4), [.105, .27 - i * .045, .102]));
    k.D(IRON, cyl(.045, .045, .04, 8), [0, .335, 0]); k.D(0x38b8b0, box(.23, .14, .18), [0, .415, 0]); k.D(INK, box(.18, .08, .012), [0, .42, .09]); both(s => { k.D(0x9ff4ff, cyl(.026, .026, .012, 10), [s * .045, .43, .097], flat); k.M(GOLD, cyl(.03, .03, .025, 8), [s * .128, .415, 0], [0, 0, PI / 2]); }); k.D(0x9ff4ff, arc(.022, .006), [0, .408, .097], [0, 0, PI]);
    [[-.05, .51, .03], [.05, .51, .03], [0, .51, -.05], [0, .515, .06], [-.045, .565, -.01], [.045, .565, 0], [0, .575, .035]].forEach((p, i) => J(k, [RED, YEL, SKY, PINK, 0x6fd04a, ORANGE, LILA][i], ball(.038, 6, 5), p)); k.T(0xdff4ff, S(new THREE.SphereGeometry(.125, 14, 6, 0, TAU, 0, PI / 2)), [0, .485, 0]); k.M(GOLD, ring(.122, .012, 16, 4), [0, .488, 0], flat); k.M(GOLD, cyl(.006, .006, .07, 4), [0, .64, 0]); k.D(RED, ball(.022, 7, 5), [0, .68, 0]);
    k.M(STEEL, tube([[.135, .27, 0], [.21, .24, .03], [.22, .24, .13]], .02, 7, 5)); k.M(0xe4ecf4, lathe([[0, 0], [.1, 0], [.125, .02], [.12, .022], [0, .01]], 13), [.19, .25, .18]); [[.15, .2, PINK], [.23, .2, MINT], [.19, .13, YEL]].forEach(q => bonbon(k, [q[0], .295, q[1]], [0, .6, 0], .62, q[2])); k.M(STEEL, tube([[-.135, .27, 0], [-.23, .3, .02], [-.25, .4, .04]], .02, 7, 5)); [-.6, 0, .6].forEach(a => k.M(STEEL, cyl(.01, .012, .06, 5), [-.25 - sin(a) * .025, .43, .04], [0, 0, a]));
  });
  add('buzgo_csomagologep', 'Buzgó Csomagológép', 'Egyszer a macskát is becsomagolta.', .74, k => {
    [[-.15, .1], [.15, .1], [-.15, -.08], [.15, -.08]].forEach(p => k.M(GOLD, cyl(.02, .026, .06, 6), [p[0], .03, p[1]])); k.D(0xffb52e, box(.38, .34, .24), [0, .23, 0]); k.D(LILA, box(.4, .035, .26), [0, .075, 0]).D(LILA, box(.4, .035, .26), [0, .4, 0]);
    k.D(LILA, cyl(.17, .06, .16, 4).rotateY(PI / 4), [-.03, .5, 0], null, [1, 1, .8]); [[-.07, .58, .03, RED], [.03, .585, .02, MINT], [-.02, .6, -.03, YEL], [-.09, .575, -.04, SKY]].forEach(q => J(k, q[3], ball(.045, 7, 5), [q[0], q[1], q[2]]));
    eyes(k, .07, .33, .133, .024, true); brows(k, .072, .382, .137, -.25, .05); k.D(INK, box(.09, .012, .01), [0, .275, .123]);
    bonbon(k, [0, .185, .235], [0, 0, 0], 1.5, PINK); both(s => { k.M(STEEL, tube([[s * .19, .23, .02], [s * .28, .2, .08], [s * .27, .185, .2], [s * .23, .185, .235]], .021, 9, 6)); jblob(k, WHITE, [s * .195, .185, .235], [.038, .05, .045], null, 8, 6); k.D(WHITE, ball(1, 6, 4), [s * .175, .225, .25], [0, 0, s * .5], [.014, .032, .016]); k.D(RED, ring(.034, .012, 9, 4), [s * .232, .186, .235], [0, PI / 2, 0]); }); k.D(0xe8e0f4, box(.3, .02, .15), [0, .09, .19]);
    k.M(IRON, cyl(.014, .014, .1, 6), [.24, .32, -.04], [0, 0, PI / 2]).M(IRON, cyl(.012, .012, .13, 6), [.285, .37, -.04]).D(RED, cyl(.022, .022, .07, 8), [.315, .43, -.04], [0, 0, PI / 2]);
    k.D(DARK, cyl(.012, .012, .1, 5), [.13, .46, 0]); J(k, 0x5fd0f0, cyl(.075, .075, .05, 14), [.13, .52, 0], flat); k.D(WHITE, cyl(.028, .028, .054, 8), [.13, .52, 0], flat);
  });
  add('ugyetlen_markologep', 'Ügyetlen Markológép', 'Harmincadszorra is majdnem megvolt.', .78, k => {
    const B = 0x7a48d0; k.D(B, box(.38, .22, .32), [0, .11, 0]); k.D(YEL, box(.395, .025, .335), [0, .225, 0]); k.D(YEL, box(.395, .02, .335), [0, .01, 0]); both(s => both(q => k.M(GOLD, box(.022, .33, .022), [s * .175, .4, q * .145]))); k.D(RED, box(.41, .06, .35), [0, .585, 0]); k.D(RED, ext([[-.16, 0], [.16, 0], [.12, .09], [0, .125], [-.12, .09]], .05), [0, .615, .1]); J(k, YEL, ext(star(5, .05, .022), .02), [0, .67, .135]); both(s => [.075, .125].forEach(x => J(k, 0xfff0a0, ball(.013, 5, 4), [s * x, .645, .13])));
    [[-.1, .27, .06, 0], [.02, .27, .08, 1], [.11, .27, .04, 2], [-.06, .27, -.06, 3], [.08, .27, -.07, 4], [0, .32, 0, 5]].forEach(q => bonbon(k, [q[0], q[1], q[2]], [0, q[3], .2], .78, [RED, SKY, YEL, 0x6fd04a, PINK, ORANGE][q[3]])); J(k, YEL, ball(1, 9, 6), [-.1, .335, -.01], null, [.05, .038, .042]).D(YEL, ball(.03, 7, 5), [-.075, .38, .01]).D(ORANGE, cone(.013, .03, 4), [-.045, .378, .02], [0, 0, -PI / 2]);
    k.M(IRON, box(.33, .015, .015), [.0, .545, 0]); k.M(IRON, cyl(.007, .007, .09, 5), [.055, .5, 0]); k.M(0xe4ecf4, cyl(.022, .034, .04, 8), [.055, .45, 0]); around(3, (a, i, x, z) => k.M(0xe4ecf4, tube([[.055 + x * .025, .435, z * .025], [.055 + x * .065, .41, z * .065], [.055 + x * .035, .365, z * .035]], .009, 6, 4)), .5);
    k.T(0xdff4ff, box(.345, .315, .29), [0, .395, 0]); k.at([0, .185, .175], [.35, 0, 0], 1, () => { k.D(INK, box(.3, .02, .1), null); k.M(STEEL, cyl(.008, .008, .06, 5), [-.08, .035, .01], [0, 0, .3]); J(k, RED, ball(.027, 8, 6), [-.09, .07, .01]); [[.03, YEL], [.1, 0x6fd04a]].forEach(q => J(k, q[1], cyl(.022, .024, .016, 9), [q[0], .016, .01])); }); k.D(DARK, box(.12, .075, .012), [.09, .085, .158]).D(YEL, box(.14, .012, .02), [.09, .128, .16]);
  });

  // ===== 5 candied fruit =====
  cat = 5;
  add('kukacos_cukoralma', 'Kukacos Cukoralma', 'A kukac kérte, hogy őt is mázazzák be.', .72, k => {
    jblob(k, SYRUP, [0, .014, 0], [.21, .02, .2], null, 14, 5); jblob(k, SYRUP, [.12, .012, .12], [.1, .017, .09], null, 9, 4);
    J(k, 0xe01830, S(lathe([[0, .03], [.08, .012], [.17, .06], [.225, .18], [.215, .3], [.13, .375], [.05, .36], [0, .335]], 16)));
    const Q = [[.02, .372], [.05, .372], [.13, .387], [.2, .33], [.225, .3], [.236, .18]], prof = t => { const q = Math.min(4.999, t * 5), i = Math.floor(q), f = q - i; return [Q[i][0] + (Q[i + 1][0] - Q[i][0]) * f, Q[i][1] + (Q[i + 1][1] - Q[i][1]) * f]; }; glaze(k, SYRUP, prof, a => .8 + .13 * cos(a * 6) + .05 * sin(a * 5), 26, 5);
    k.D(0xe8c890, cyl(.021, .021, .3, 7), [0, .5, 0]); k.D(CREAM, ball(.022, 6, 4), [0, .65, 0]); J(k, LEAF, ball(1, 8, 5), [.08, .42, .01], [0, 0, .45], [.075, .018, .04]);
    eyes(k, .068, .2, .208, .022, true); smile(k, 0, .15, .222, .038, .009); cheeks(k, .125, .15, .185, .026);
    k.D(DARK, ball(.034, 8, 6), [.2, .27, .075], null, [.6, 1, 1]); bands(k, [[.2, .27, .075], [.27, .275, .1], [.31, .33, .11], [.295, .41, .11]], () => .029, [0x8fe03a, 0x5fc030], 8, 6, 1); J(k, 0x8fe03a, ball(.045, 9, 7), [.293, .435, .115]); k.at([.293, .44, .115], [0, .1, 0], 1, () => { eyes(k, .017, .008, .042, .009); smile(k, 0, -.008, .044, .012, .004); both(s => k.D(0x5fc030, ball(.011, 5, 4), [s * .02, .045, 0])); });
  });
  add('gyumolcsos_cukornyars', 'Gyümölcsös Cukornyárs', 'Mindenki az epret kéri. Alul van.', .8, k => {
    stand(k, .16); k.at([-.07, .08, 0], [0, 0, -.16], 1, () => { k.D(0xe8c890, cyl(.012, .012, .9, 6), [0, .43, 0]); k.D(RED, ball(.022, 6, 4), [0, .885, 0]);
      k.at([0, .1, 0], null, 1, () => { J(k, RED, S(lathe([[0, 0], [.035, .015], [.085, .09], [.078, .14], [0, .16]], 11))); k.D(LEAF, cone(.075, .035, 6), [0, .168, 0]); [[-.03, .06, .062], [.03, .06, .062], [0, .1, .087], [-.055, .11, .066], [.055, .11, .066]].forEach(p => k.D(YEL, oct(.009), p)); });
      const slice = (y, r, c, l, t = .045) => { J(k, c, cyl(r, r, t, 16), [0, y, 0], flat); k.D(l, cyl(r * .88, r * .88, t + .008, 16), [0, y, 0], flat); };
      slice(.385, .105, ORANGE, 0xfff0c8); for (let i = 0; i < 7; i++) both(s => J(k, 0xffa02e, ext([[.012, .02], [.036, .078], [0, .086], [-.036, .078], [-.012, .02]], .008), [0, .385, s * .028], [0, 0, i / 7 * TAU]));
      J(k, 0x8a3fc8, ball(.075, 11, 8), [0, .56, 0]); slice(.715, .078, 0x9a6a3a, 0x8fd83a); both(s => { k.D(0xf4ffd8, cyl(.024, .024, .006, 9), [0, .715, s * .028], flat); around(7, (a, i, x, y) => k.D(INK, oct(.008), [x * .04, .715 + y * .04, s * .028])); }); J(k, YEL, box(.11, .07, .09), [0, .833, 0], [0, .4, 0]); });
    J(k, SYRUP, ball(1, 8, 4), [-.02, .1, .02], null, [.09, .02, .07]);
  });
  add('kristalyos_ananasz', 'Kristályos Ananász', 'Kívül-belül szúrós, de édes.', .78, k => {
    k.D(WHITE, cyl(.17, .19, .03, 14), [0, .015, 0]); [[-.13, .05, .1, .05], [.14, .045, .08, .045], [.1, .045, .13, .035], [-.15, .04, -.02, .04], [-.08, .04, .145, .035]].forEach((q, i) => J(k, 0xd8f0ff, oct(q[3]), [q[0], q[1], q[2]], [i, i, 0], [1, 1.5, 1]));
    jblob(k, 0xf0a018, [0, .25, 0], [.165, .225, .16], null, 12, 9); for (let r = 0; r < 5; r++) around(9, (a, i, x, z) => { const y = .1 + r * .078, q = Math.sqrt(1 - ((y - .25) / .225) ** 2); if (z > .55 && (r === 3 || r === 2) || z > .8 && r === 1) return; J(k, r % 2 ? 0xffd23a : 0xffc020, oct(.034), [x * .163 * q, y, z * .158 * q], [0, a, 0], [1, 1, .7]); }, r % 2 * .35);
    k.D(INK, box(.25, .016, .014), [0, .345, .148]); both(s => { J(k, 0xff4fa0, cyl(.054, .054, .02, 12), [s * .066, .32, .155], flat); k.D(INK, cyl(.043, .043, .024, 12), [s * .066, .32, .156], flat); k.D(WHITE, box(.012, .04, .004), [s * .066 - .012, .325, .17], [0, 0, -.6]); }); k.D(WHITE, arc(.045, .012), [.01, .235, .16], [0, 0, PI + .1]);
    [1, 6, 5].forEach((n, L) => around(n, (a, i, x, z) => J(k, L % 2 ? 0x3fae4a : 0x6fd04a, cone(.034, [.24, .22, .16][L], 4), [x * [0, .045, .07][L], [.56, .53, .49][L], z * [0, .045, .07][L]], [z * [0, .38, .85][L], 0, -x * [0, .38, .85][L]]), L * .4));
    both(s => { J(k, 0xf0a018, tube([[s * .15, .24, 0], [s * .24, .2, .03], [s > 0 ? .29 : -.2, s > 0 ? .3 : .12, .08]], .02, 7, 5)); k.D(WHITE, ball(.032, 7, 5), [s > 0 ? .295 : -.19, s > 0 ? .32 : .115, .085]); });
  });
  add('cseresznye_hazaspar', 'Cseresznye Házaspár', 'Száz éve ugyanazon a száron lógnak.', .72, k => {
    const c = 0xd8142e; both(s => { const x = s * .15; J(k, c, ball(.15, 14, 10), [x, .145, 0], [0, 0, 0], [1.03, .97, 1]); J(k, c, ball(.03, 6, 4), [x, .285, 0]); k.D(0x5aa83a, tube([[x, .28, 0], [s * .13, .42, .01], [s * .06, .56, .01], [.01, .66, 0]], .013, 9, 5));
      k.at([x, .15, 0], [0, s * -.28, 0], 1, () => { asleep(k, .045, .035, .138, .022); smile(k, 0, -.01, .15, .024, .007); cheeks(k, .082, -.005, .122, .022); });
      sugar(k, [[x + s * .12, .2, .075], [x + s * .07, .255, .07], [x - s * .03, .255, .095], [x + s * .135, .1, .07]], .014); });
    k.at([-.15, .055, .143], [-.5, -.1, 0], 1, () => { both(s => k.D(INK, cone(.032, .06, 4), [s * .034, 0, 0], [0, 0, s * PI / 2])); k.D(YEL, ball(.014, 6, 4), [0, 0, .012]); }); k.at([-.19, .275, .04], [.15, 0, .28], .5, () => k.D(INK, cyl(.14, .14, .018, 12)).D(INK, cyl(.092, .085, .15, 12), [0, .08, 0]).D(WHITE, cyl(.093, .092, .035, 12), [0, .03, 0]));
    k.at([.15, .265, .05], [.35, 0, -.1], 1, () => { around(5, (a, i, x, z) => k.D(WHITE, ball(.022, 6, 4), [x * .028, .01, z * .028])); k.D(YEL, ball(.018, 6, 4), [0, .022, 0]); });
    J(k, LEAF, ball(1, 10, 6), [.12, .67, 0], [0, .2, .1], [.13, .022, .062]); J(k, LEAF, ball(1, 9, 6), [-.085, .69, 0], [0, 0, -.35], [.09, .02, .048]); k.D(WOOD, cyl(.022, .016, .04, 6), [.01, .675, 0]); k.D(ROSE, ext(heart(.035), .015, .004, 4), [0, .33, .03]); k.D(0x5aa83a, tube([[-.145, .33, .01], [0, .345, .03], [.145, .33, .01]], .006, 6, 3));
  });
  add('vitaminos_narancshajo', 'Vitaminos Narancshajó', 'C-vitamin hajtja, meg egy kis szél.', .74, k => {
    J(k, 0x58c8f0, cyl(.33, .35, .04, 16), [0, .02, 0], null, [1, 1, .62]); [[-.3, 0], [-.2, .15], [-.05, .19], [.11, .18], [.24, .12], [.32, 0]].forEach(p => k.D(WHITE, ball(.045, 7, 5), [p[0], .045, p[1]], null, [1.1, .7, .8]));
    J(k, ORANGE, S(new THREE.SphereGeometry(1, 14, 5, 0, TAU, PI / 2, PI / 2)), [0, .215, 0], null, [.3, .185, .135]); k.D(0xfff0c8, cyl(1, 1, .014, 18), [0, .218, 0], null, [.3, 1, .135]); J(k, 0xffa02e, cyl(1, 1, .01, 16), [0, .226, 0], null, [.265, 1, .108]); [-.14, -.07, 0, .07, .14].forEach(x => k.D(0xfff0c8, box(.008, .006, .19), [x, .233, 0]));
    k.D(0xe8c890, cyl(.012, .014, .56, 6), [.02, .5, 0]); k.at([.02, .52, .02], [0, .15, 0], 1, () => { J(k, ORANGE, cyl(.175, .175, .024, 20), null, flat); k.D(0xfff0c8, cyl(.158, .158, .03, 20), null, flat); for (let i = 0; i < 8; i++) both(s => J(k, 0xffa02e, ext([[.014, .026], [.05, .12], [.026, .142], [-.026, .142], [-.05, .12], [-.014, .026]], .008), [0, 0, s * .014], [0, 0, i / 8 * TAU])); });
    k.D(RED, ext([[0, 0], [.11, -.035], [0, -.07]], .01), [.03, .78, 0]); k.D(RED, ball(.017, 6, 4), [.02, .785, 0]);
    J(k, 0x4a5fd0, ball(.062, 10, 7), [-.17, .285, .03]); k.at([-.17, .29, .03], [0, .1, 0], 1, () => { eyes(k, .022, .008, .055, .011, true); smile(k, 0, -.014, .06, .014, .005); k.D(WHITE, cyl(.05, .045, .03, 10), [0, .06, 0]).D(INK, box(.06, .008, .03), [0, .05, .045]); k.M(GOLD, ball(.009, 5, 3), [0, .066, .048]); }); k.D(LEAF, ext(round([[0, 0], [.07, .03], [.12, .11], [.04, .08]], 8), .012), [.25, .22, 0]);
  });
  add('szmokingos_eper', 'Szmokingos Eper', 'Bálba csak csokiba mártva jár.', .74, k => {
    const P = [[.0, .1], [.07, .11], [.14, .2], [.185, .33], [.18, .44], [.12, .51], [0, .53]], at = t => { const c = P.length - 1, i = Math.min(c - 1, Math.floor(t * c)), f = t * c - i; return [P[i][0] + (P[i + 1][0] - P[i][0]) * f, P[i][1] + (P[i + 1][1] - P[i][1]) * f]; };
    J(k, 0xe81c34, S(lathe(P, 16))); const coat = (c, d, top) => J(k, c, surf((u, v) => { const a = u * TAU, q = at(v * top(a)); return [sin(a) * (q[0] + d), q[1] - (v < .05 ? d : 0), cos(a) * (q[0] + d)]; }, 26, 4)); coat(WHITE, .008, () => .5); coat(DARK, .02, a => { const f = Math.min(a, TAU - a); return f < .5 ? .26 + f * .7 : .62; });
    k.at([0, .292, .188], [.15, 0, 0], 1, () => { both(s => J(k, INK, cone(.034, .07, 4), [s * .037, 0, 0], [0, 0, s * PI / 2])); J(k, INK, ball(.015, 6, 4), [0, 0, .01]); }); [.235, .2].forEach((y, i) => k.D(INK, ball(.009, 5, 3), [0, y, .163 - i * .017])); both(s => k.D(WHITE, ball(1, 6, 4), [.095, .275, .147], [0, .6, s * .7], [.022, .009, .009])); k.D(PINK, ball(.013, 6, 4), [.095, .275, .155]);
    eyes(k, .055, .42, .172, .019, true); smile(k, 0, .37, .186, .024, .007); k.M(GOLD, ring(.042, .006, 13, 3), [.057, .42, .19]); k.M(GOLD, tube([[.098, .41, .175], [.125, .35, .165], [.115, .3, .155]], .004, 5, 3)); [[-.12, .4, .14], [.135, .45, .1], [-.09, .47, .12], [.03, .475, .137], [-.17, .37, .075], [.17, .38, .075]].forEach(p => k.D(YEL, oct(.014), p));
    around(7, (a, i, x, z) => J(k, LEAF, cone(.045, .15, 4), [x * .085, .535, z * .085], [z * 1.25, 0, -x * 1.25])); k.D(0x5aa83a, tube([[0, .52, 0], [.01, .58, 0], [.05, .62, 0]], .014, 5, 5));
    both(s => { k.D(DARK, cyl(.022, .022, .1, 6), [s * .055, .085, 0]); J(k, INK, ball(1, 8, 5), [s * .065, .028, .03], null, [.05, .03, .08]); J(k, DARK, tube([[s * .165, .29, 0], [s * .235, .23, .04], [s > 0 ? .17 : -.27, s > 0 ? .19 : .33, s > 0 ? .12 : .08]], .022, 7, 5)); k.D(WHITE, ball(.03, 7, 5), s > 0 ? [.16, .185, .13] : [-.275, .35, .085]); }); k.D(0xe8c890, cyl(.01, .01, .36, 6), [-.285, .18, .1]).M(GOLD, ball(.02, 6, 4), [-.285, .37, .1]);
  });

  // ===== 6 candy floss =====
  cat = 6;
  const fluff = (k, c, list, w = 7, h = 5) => list.forEach(q => k.D(q[4] || c, K.ball(q[3], w, h), [q[0], q[1], q[2]])), paper = (k, y0, y1, r, c = PINK) => { k.D(WHITE, cyl(r, .014, y1 - y0, 10), [0, (y0 + y1) / 2, 0]); k.D(c, K.tube([...Array(17)].map((_, i) => { const t = i / 16, a = t * 9, q = .016 + (r - .012) * t; return [sin(a) * q, y0 + (y1 - y0) * t, cos(a) * q]; }), .009, 26, 3)); }, foot = (k, c) => { J(k, c, cyl(.1, .12, .035, 13), [0, .018, 0]); k.D(WHITE, S(lathe([[.05, .03], [.04, .08], [.055, .1]], 9))); };
  add('kocos_vattacukor', 'Kócos Vattacukor', 'Egy fésű már bement. Még nem jött ki.', .78, k => {
    foot(k, SKY); paper(k, .04, .36, .075, SKY); const c = 0xff9acb, l = 0xffbfe0; k.D(c, ball(.18, 12, 9), [0, .47, 0]); fluff(k, c, [[-.15, .42, .02, .095], [.15, .42, .02, .095], [0, .36, .03, .1, l], [-.1, .6, -.02, .1, l], [.11, .6, -.01, .1], [0, .64, .0, .105], [-.17, .53, -.03, .09], [.18, .52, -.03, .09, l], [0, .46, -.13, .11]]);
    [[[-.12, .64, 0], [-.2, .73, 0], [-.15, .8, .01], [-.09, .76, .01]], [[.01, .7, 0], [.02, .8, 0], [.09, .83, 0], [.1, .77, 0]], [[-.22, .55, 0], [-.31, .57, 0], [-.31, .65, 0]], [[.23, .5, 0], [.32, .47, 0], [.33, .4, 0]]].forEach((p, i) => k.D(i % 2 ? c : l, horn(p, .04, .012, 8, 6)));
    k.at([.16, .69, .06], [.1, -.1, -.75], 1, () => { J(k, 0x2fb8b0, box(.2, .045, .022), [0, .04, 0]); for (let i = 0; i < 8; i++) J(k, 0x2fb8b0, box(.011, .075, .016), [-.09 + i * .0255, -.01, 0]); });
    eyes(k, .065, .49, .168, .024, true); brows(k, .068, .55, .17, -.35, .05); k.D(INK, tube([[-.035, .42, .175], [-.012, .432, .18], [.012, .42, .18], [.035, .43, .175]], .007, 7, 4)); cheeks(k, .118, .44, .148, .026);
  });
  add('esobiztos_vattabarany', 'Esőbiztos Vattabárány', 'Egyszer megázott. Azóta van ernyője.', .78, k => side(k, () => {
    const c = 0xffc4e2, l = 0xffe0f0; k.D(c, ball(1, 11, 8), [-.03, .27, 0], null, [.19, .14, .14]); fluff(k, c, [[-.17, .3, .06, .085, l], [-.17, .27, -.06, .085], [-.05, .37, .05, .095], [.06, .34, -.05, .09, l], [.08, .28, .07, .085], [-.05, .2, .09, .085, l], [-.23, .26, 0, .05, l], [-.07, .37, -.06, .09, l], [.05, .19, -.06, .08]]);
    [[-.13, .07], [.07, .07], [-.13, -.07], [.07, -.07]].forEach(p => { k.D(CHOC, cyl(.022, .024, .18, 7), [p[0], .09, p[1]]); k.D(DARK, cyl(.028, .032, .035, 7), [p[0], .018, p[1]]); });
    k.at([.19, .37, .02], [0, .6, 0], 1, () => { k.D(CREAM, ball(1, 10, 8), null, [.25, 0, 0], [.07, .085, .08]); both(s => k.D(CREAM, ball(1, 7, 5), [s * .09, .01, -.01], [0, 0, s * -.5], [.05, .02, .028])); fluff(k, l, [[0, .075, -.01, .05], [-.045, .055, -.02, .04], [.045, .055, -.02, .04]]); eyes(k, .032, .012, .068, .012, true); k.D(PINK, ball(.013, 6, 4), [0, -.022, .083]); smile(k, 0, -.035, .08, .014, .005); });
    k.D(0xe8c890, cyl(.011, .011, .42, 6), [-.07, .6, 0], [0, 0, .06]); k.at([-.083, .7, 0], [0, 0, .06], 1, () => { around(8, (a, i) => { const f = (u, v) => { const w = a + (u - .5) * TAU / 8, r = .29 * v; return [sin(w) * r, .15 * (1 - v * v), cos(w) * r]; }; J(k, i % 2 ? WHITE : SKY, surf(f, 1, 4, true)); k.D(RED, ball(.013, 5, 3), [sin(a + TAU / 16) * .29, 0, cos(a + TAU / 16) * .29]); }); k.D(RED, cone(.018, .06, 5), [0, .175, 0]); });
  }, -.3));
  add('fodraszolt_vattauszkar', 'Fodrászolt Vattauszkár', 'Hetente jár fodrászhoz és kóstolóra.', .74, k => side(k, () => {
    const c = 0xb99cf0, l = 0xd8c8fa, s0 = 0xffd8ec; k.D(s0, horn([[-.2, .36, 0], [0, .345, 0], [.14, .4, 0]], .062, .085, 6, 8)); fluff(k, c, [[.12, .41, 0, .13], [.13, .36, .06, .085, l], [.17, .43, -.03, .09, l], [-.2, .37, .055, .075, l], [-.2, .37, -.055, .075]], 8, 6);
    [[-.2, .06], [.12, .06], [-.2, -.06], [.12, -.06]].forEach((p, i) => { k.D(s0, cyl(.022, .02, .3, 6), [p[0], .17, p[1]]); k.D(i % 2 ? c : l, K.ball(.052, 8, 5), [p[0], .1, p[1]]); k.D(s0, ball(1, 6, 4), [p[0] + .015, .018, p[1]], null, [.036, .02, .028]); });
    k.D(s0, horn([[-.24, .4, 0], [-.32, .47, 0], [-.33, .56, 0]], .02, .016, 5, 5)); k.D(c, K.ball(.07, 9, 7), [-.33, .59, 0]); k.D(s0, horn([[.15, .48, 0], [.19, .56, 0], [.21, .62, 0]], .05, .045, 3, 7)); k.D(s0, ball(.075, 9, 7), [.22, .64, 0]); k.D(s0, horn([[.24, .63, 0], [.33, .615, 0], [.39, .6, 0]], .046, .026, 4, 7)); k.D(INK, ball(.022, 7, 5), [.4, .612, 0]);
    fluff(k, c, [[.19, .74, 0, .085], [.14, .7, 0, .06, l], [.24, .72, .035, .055, l]], 8, 6); both(s => { k.D(l, K.ball(.058, 8, 6), [.19, .58, s * .095]); k.D(c, K.ball(.045, 7, 5), [.195, .645, s * .085]); k.at([.268, .665, s * .055], [0, s > 0 ? .5 : PI - .5, 0], 1, () => smile(k, 0, 0, 0, .018, .006)); });
    k.at([.2, .825, .02], [0, .3, 0], 1, () => { both(s => J(k, RED, cone(.034, .07, 5), [s * .034, 0, 0], [0, 0, s * PI / 2])); J(k, YEL, ball(.018, 6, 4), [0, 0, .01]); }); k.D(RED, ring(.056, .013, 11, 4), [.175, .525, 0], [PI / 2, .25, 0]);
  }, -.3));
  add('viharos_vattafelho', 'Viharos Vattafelhő', 'Cukor esik belőle. A hangyák örülnek.', .78, k => {
    foot(k, YEL); paper(k, .04, .4, .07, YEL); const c = 0x6a5fc0, l = 0x8a7fe0; k.D(c, ball(1, 12, 8), [0, .5, 0], null, [.24, .12, .14]); fluff(k, c, [[-.2, .5, 0, .11, l], [.2, .49, .01, .115], [-.1, .6, -.01, .13], [.08, .63, -.01, .145, l], [.0, .43, .03, .1], [-.27, .46, 0, .07], [.29, .45, 0, .075, l], [-.1, .44, .06, .08, l], [.12, .43, .06, .085]], 8, 6);
    eyes(k, .07, .52, .155, .024, true); brows(k, .072, .575, .165, .45, .07); frown(k, 0, .465, .155, .034, .008);
    [[-.18, .42, .03, .1, 1], [.2, .41, .03, -.12, .9]].forEach(q => J(k, YEL, ext([[-.03, .03], [.045, .03], [.018, -.08], [.055, -.08], [-.03, -.25], [-.008, -.12], [-.05, -.12]], .028, .004), [q[0], q[1], q[2]], [0, 0, q[3]], q[4]));
    [[-.13, .69, .08], [.02, .75, .06], [.15, .7, .1], [-.24, .55, .08], [.28, .52, .08], [.06, .68, .13], [-.04, .66, .11]].forEach((p, i) => k.D([PINK, YEL, MINT, WHITE][i % 4], cyl(.009, .009, .045, 5), p, [.8, i, i * 1.3]));
  });
  add('tekintelyes_vattabajusz', 'Tekintélyes Vattabajusz', 'Uraknak. Ebéd után pótolni kell.', .72, k => {
    foot(k, 0x38b060); k.D(WHITE, cyl(.016, .016, .6, 7), [0, .36, -.03]); const c = 0xff8fc4, l = 0xffb4da;
    both(s => { [[.05, .345, .09], [.12, .325, .1], [.2, .315, .092], [.27, .335, .078], [.325, .375, .062], [.355, .425, .048], [.35, .475, .036], [.315, .5, .027], [.285, .485, .02]].forEach((q, i) => k.D(i % 2 ? l : c, K.ball(q[2], 7, 5), [s * q[0], q[1], .02], null, [1, 1, .8])); });
    J(k, 0xffa070, ball(.062, 10, 7), [0, .45, .05]); k.M(GOLD, ring(.072, .011, 16, 4), [.115, .53, .04]); k.T(0xdff4ff, cyl(.068, .068, .006, 14), [.115, .53, .04], flat); k.M(GOLD, tube([[.185, .52, .04], [.24, .47, .04], [.25, .4, .05]], .005, 6, 3)); k.M(GOLD, tube([[.05, .54, .035], [.02, .55, .0], [0, .55, -.03]], .008, 4, 4)); k.D(INK, ball(.024, 7, 5), [.115, .53, .052]); k.D(INK, ball(.024, 7, 5), [-.115, .53, .03]); k.D(WHITE, tube([[-.115, .53, .01], [-.05, .555, -.01], [0, .55, -.03]], .008, 5, 4));
    k.at([0, .63, -.01], [0, 0, .06], 1, () => { k.D(0x3a3448, S(lathe([[0, .0], [.12, 0], [.21, .012], [.225, .035], [.2, .03], [.135, .02], [.135, .08], [.11, .15], [0, .175]], 16))); k.D(RED, cyl(.139, .139, .035, 16), [0, .045, 0]); });
  });
  add('rokoko_vattaparoka', 'Rokokó Vattaparóka', 'Este frizura volt, reggelre desszert.', .8, k => {
    const c = 0xffb0d6, l = 0xffd4ea, f = 0xfff0e4; k.D(0x4a9fe0, S(lathe([[0, 0], [.13, 0], [.13, .03], [.06, .06], [.045, .13]], 13))); k.M(GOLD, ring(.128, .011, 16, 3), [0, .03, 0], flat); k.D(f, cyl(.045, .05, .1, 9), [0, .15, 0]); k.D(f, ball(1, 12, 9), [0, .29, .02], null, [.105, .125, .11]); k.D(0x4a9fe0, ring(.05, .014, 11, 4), [0, .15, 0], flat);
    asleep(k, .043, .3, .118, .02); both(s => k.D(INK, box(.02, .005, .006), [s * .066, .305, .112], [0, 0, s * .5])); k.D(f, ball(.018, 6, 4), [0, .275, .13]); k.D(RED, ball(1, 7, 5), [0, .235, .114], null, [.022, .012, .012]); k.D(INK, ball(.008, 5, 3), [.05, .245, .108]); cheeks(k, .068, .262, .092, .022);
    k.D(c, ball(1, 12, 9), [0, .53, -.02], null, [.155, .2, .135]); fluff(k, c, [[0, .4, .07, .07, l], [-.08, .39, .05, .07], [.08, .39, .05, .07], [-.11, .5, .05, .085, l], [.11, .52, .04, .085], [0, .52, .09, .08], [-.06, .63, .05, .085], [.07, .65, .04, .08, l], [0, .72, 0, .085], [0, .34, -.09, .1]], 7, 5);
    both(s => [[.13, .36, .045], [.135, .28, .038], [.13, .21, .032]].forEach(q => { k.D(l, cyl(q[2], q[2], .1, 9), [s * q[0], q[1], .01], flat); k.D(c, ring(q[2] * .55, .008, 8, 3), [s * q[0], q[1], .063]); }));
    k.at([0, .8, .02], [0, .2, .08], 1, () => { k.D(CHOC, ext([[-.1, .03], [-.07, -.03], [.07, -.03], [.12, .045], [.06, .025], [-.05, .02]], .06, .006)); k.D(WOOD, cyl(.006, .006, .17, 5), [.01, .1, 0]); k.D(WHITE, surf((u, v) => [-.02 + u * .09, .055 + v * .11, .01 + .03 * sin(u * PI)], 3, 2, true)); k.D(RED, ext([[0, 0], [-.05, -.015], [0, -.03]], .006), [.01, .19, 0]); }); k.at([.0, .455, .16], null, 1, () => { both(s => k.D(0x4a9fe0, cone(.035, .075, 5), [s * .036, 0, 0], [0, 0, s * PI / 2])); k.D(YEL, ball(.018, 6, 4), [0, 0, .01]); });
  });

  // ===== 7 whisks =====
  cat = 7;
  // n closed wire loops round the y axis, from the handle at y = 0 up to h
  const wires = (k, h, r, n = 4, c = 0xc8d4e0, t = .008) => { for (let i = 0; i < n; i++) { const a = i / n * PI + .2, q = [[.018, 0], [r * .62, h * .28], [r, h * .62], [r * .72, h * .92], [0, h]]; k.M(c, K.tube([...q, ...q.slice(0, -1).reverse().map(p => [-p[0], p[1]])].map(p => [p[0] * cos(a), p[1], p[0] * sin(a)]), t, 14, 3)); } };
  add('karamella_habveroje', 'Karamella Kedvenc Habverője', 'Hajnal óta keresik. A nyele még meleg.', .8, k => {
    k.D(DARKWOOD, box(.32, .045, .24), [0, .022, 0]).D(WOOD, box(.25, .035, .18), [0, .06, 0]); k.M(BRASS, S(lathe([[.075, 0], [.05, .03], [.045, .06], [.055, .075]], 11)), [0, .075, 0]);
    k.D(0xe04a78, S(lathe([[0, 0], [.03, .005], [.045, .05], [.033, .12], [.043, .2], [.03, .26], [0, .27]], 11)), [0, .1, 0]); [[.16, .041], [.22, .034], [.28, .041]].forEach(q => k.D(CREAM, ring(q[1], .008, 12, 3), [0, q[0], 0], flat)); k.M(GOLD, cyl(.032, .036, .05, 10), [0, .375, 0]);
    k.at([0, .39, 0], null, 1, () => { wires(k, .4, .145, 4, 0xffc84a, .009); J(k, SYRUP, S(lathe([[0, .14], [.05, .15], [.085, .22], [.095, .29], [.06, .36], [0, .39]], 12))); }); [[-.1, .62, .06, .1], [.03, .6, .12, .14], [.11, .64, .03, .09]].forEach(q => { J(k, SYRUP, horn([[q[0] * .7, q[1] + .06, q[2] * .7], [q[0], q[1] + .02, q[2]], [q[0], q[1] - q[3], q[2]]], .024, .016, 6, 6)); J(k, SYRUP, ball(.026, 7, 5), [q[0], q[1] - q[3], q[2]]); }); J(k, SYRUP, S(lathe([[.1, 0], [.09, .035], [.04, .06], [0, .065]], 11)), [0, .745, 0]);
    both(s => J(k, RED, ball(1, 8, 5), [s * .055, .355, .035], [0, 0, s * .35], [.055, .032, .022])); J(k, RED, ball(.02, 6, 4), [0, .35, .045]); k.D(YEL, tube([[0, .345, .045], [.08, .3, .06], [.14, .27, .05]], .006, 6, 3)); k.at([.17, .215, .05], [0, -.1, .2], 1, () => { k.D(CREAM, ext(heart(.065), .016, .004)); k.D(RED, ext(heart(.03), .024, 0, 3)); });
  });
  add('hajtokaros_habvero', 'Hajtókaros Habverő', 'Húsz tekerés: hab. Kétszáz: izom.', .78, k => {
    k.D(0xffe2ee, S(lathe([[0, 0], [.2, 0], [.22, .02], [.13, .06], [0, .075]], 14))); [[-.12, .05, .12], [.13, .05, .1], [0, .06, .15]].forEach(p => k.D(WHITE, S(cone(.05, .07, 7)), p)); both(s => k.at([s * .075, .05, 0], null, 1, () => { [0, 1, 2].forEach(i => { const a = i * PI / 3 + s * .3, q = [[.012, .29], [.07, .22], [.075, .08], [0, .01]]; k.M(0xc8d4e0, K.tube([...q, ...q.slice(0, -1).reverse().map(p => [-p[0], p[1]])].map(p => [p[0] * cos(a), p[1], p[0] * sin(a)]), .008, 12, 3)); }); k.M(0xc8d4e0, cyl(.012, .012, .14, 6), [0, .33, 0]); k.M(GOLD, cyl(.035, .035, .04, 9), [0, .365, 0]); }));
    k.M(STEEL, box(.21, .05, .05), [0, .44, 0]); k.M(STEEL, box(.045, .2, .03), [0, .55, -.015]); k.at([0, .53, .035], null, 1, () => { J(k, RED, cyl(.12, .12, .022, 20), null, flat); around(16, (a, i, x, y) => J(k, RED, box(.026, .026, .022), [x * .126, y * .126, 0], [0, 0, -a])); around(5, (a, i, x, y) => k.D(WHITE, cyl(.024, .024, .026, 8), [x * .068, y * .068, 0], flat), .3); k.M(GOLD, cyl(.022, .022, .06, 8), [0, 0, .01], flat); k.M(STEEL, cyl(.011, .011, .17, 6), [.06, .055, .035], [0, 0, -.83]); J(k, YEL, S(lathe([[0, 0], [.02, .005], [.028, .04], [.02, .075], [0, .08]], 8)), [.122, .11, .035], flat); });
    J(k, 0x2fa8e0, ball(1, 11, 7), [0, .7, -.015], null, [.13, .042, .045]); k.M(GOLD, cyl(.03, .03, .025, 8), [0, .655, -.015]);
  });
  add('habvero_karmester', 'Habverő Karmester', 'Egy intésére kétszáz tojás felel.', .8, k => {
    k.D(DARKWOOD, cyl(.17, .18, .06, 8), [0, .03, 0]).D(RED, cyl(.15, .15, .015, 8), [0, .066, 0]); both(s => { k.D(INK, cyl(.026, .026, .12, 6), [s * .042, .14, 0]); J(k, INK, ball(1, 8, 5), [s * .05, .088, .025], null, [.036, .022, .062]); });
    k.D(0x2f3358, S(lathe([[0, .17], [.075, .18], [.095, .26], [.082, .36], [.04, .41], [0, .42]], 12))); k.D(WHITE, ext([[0, -.1], [.045, .05], [-.045, .05]], .02), [0, .345, .078], [-.1, 0, 0]); both(s => k.D(0x2f3358, ext([[0, 0], [.055, 0], [.03, -.13]], .015), [s * .012, .22, -.085], [.15, s > 0 ? 0 : PI, 0])); k.at([0, .395, .075], null, 1, () => { both(s => J(k, RED, cone(.026, .055, 4), [s * .028, 0, 0], [0, 0, s * PI / 2])); J(k, RED, ball(.012, 6, 4), [0, 0, .008]); });
    k.at([0, .415, 0], null, 1, () => { wires(k, .4, .145, 5, 0xd8e4ee, .008); k.D(0xffe8c8, ball(1, 13, 10), [0, .19, 0], null, [.108, .14, .105]); eyes(k, .04, .215, .095, .016, true); k.D(INK, ball(.022, 7, 5), [0, .148, .1], null, [1, .8, .5]); brows(k, .042, .262, .092, -.35, .035); cheeks(k, .07, .17, .078, .018); });
    k.D(0x2f3358, tube([[.075, .355, 0], [.17, .36, .04], [.22, .47, .06]], .028, 7, 6)); k.D(WHITE, ball(.034, 8, 6), [.225, .49, .062]); k.D(CREAM, cyl(.006, .009, .22, 5), [.27, .575, .07], [0, 0, -.55]); k.D(0x2f3358, tube([[-.075, .355, 0], [-.18, .33, .05], [-.24, .4, .08]], .028, 7, 6)); k.D(WHITE, ball(.034, 8, 6), [-.25, .415, .085]); [-.5, 0, .5].forEach(a => k.D(WHITE, cyl(.009, .01, .05, 5), [-.252 - sin(a) * .03, .45, .088], [0, 0, a]));
  });
  add('habvero_leghajo', 'Habkönnyű Habverőballon', 'Csak keményre vert habbal száll fel.', .8, k => {
    k.D(0xd89a50, S(lathe([[0, 0], [.09, 0], [.105, .13], [.115, .14], [.1, .145], [.085, .1]], 12))); [.035, .075, .115].forEach(y => k.D(0xa8702c, ring(.092 + y * .1, .008, 14, 3), [0, y, 0], flat)); k.D(RED, ring(.108, .016, 14, 4), [0, .142, 0], flat); around(4, (a, i, x, z) => k.D(CREAM, cyl(.005, .005, .2, 4), [x * .068, .235, z * .068], [-z * .36, 0, x * .36]), .78);
    k.D(0x2f9fd8, S(lathe([[0, 0], [.03, .005], [.036, .04], [.026, .1], [.034, .11]], 10)), [0, .29, 0]); k.at([0, .39, 0], null, 1, () => { wires(k, .42, .2, 5, 0xd8e4ee, .009);
      for (let i = 0; i < 10; i++) J(k, i % 2 ? WHITE : PINK, surf((u, v) => { const a = (i + u) / 10 * TAU, t = .02 + v * .98, r = .175 * Math.max(0, Math.sin(PI * t ** 1.25)) ** .72; return [sin(a) * r, .03 + v * .37, cos(a) * r]; }, 2, 7)); });
    k.at([0, .175, .015], null, 1, () => { k.D(0xffe8c8, ball(1, 11, 8), null, null, [.058, .072, .056]); eyes(k, .021, .014, .049, .009); smile(k, 0, -.01, .055, .015, .005); k.D(0x9a5a2c, S(new THREE.SphereGeometry(.062, 9, 4, 0, TAU, 0, PI / 2)), [0, .02, -.004]); both(s => k.D(YEL, ring(.018, .005, 8, 3), [s * .022, .045, .052])); });
    both(s => k.D(0xe8c890, ball(1, 7, 5), [s * .115, .07, .03], null, [.03, .04, .03])); k.D(CREAM, tube([[.09, .14, .05], [.17, .13, .08], [.2, .04, .1], [.23, .01, .1]], .006, 8, 3)); k.M(IRON, ring(.02, .007, 8, 3), [.24, .008, .1], flat);
  });
  add('habba_szorult_habvero', 'Habba Szorult Habverő', 'Azt kérték, kemény hab legyen. Az lett.', .72, k => {
    k.D(0x2f8fe0, S(lathe([[0, 0], [.11, 0], [.12, .02], [.2, .1], [.245, .22], [.25, .24], [.235, .24], [.2, .18]], 18))); k.D(WHITE, ring(.245, .013, 20, 4), [0, .235, 0], flat); eyes(k, .07, .14, .217, .024, true); k.D(INK, tube([[-.04, .085, .19], [-.013, .095, .2], [.013, .085, .2], [.04, .095, .19]], .007, 7, 4)); cheeks(k, .13, .105, .165, .026);
    k.D(0xfffaf0, S(lathe([[.23, .22], [.225, .27], [.17, .31], [.175, .335], [.11, .375], [.115, .4], [.05, .44], [0, .5]], 16))); [[-.14, .3, .1, .3], [.15, .29, .09, -.3], [.02, .29, .17, 0], [-.05, .3, -.14, 0], [.15, .3, -.08, -.3], [-.17, .29, -.03, .4]].forEach(q => k.D(WHITE, S(lathe([[.055, 0], [.05, .03], [.02, .07], [0, .1]], 8)), [q[0], q[1], q[2]], [0, 0, q[3]]));
    k.at([.05, .37, .02], [.15, 0, -.45], 1, () => { k.at([0, .3, 0], [PI, 0, 0], 1, () => wires(k, .36, .11, 3, 0xc8d4e0, .009)); k.M(GOLD, cyl(.03, .027, .04, 9), [0, .31, 0]); k.D(RED, S(lathe([[0, 0], [.027, .005], [.036, .06], [.028, .14], [.036, .21], [0, .24]], 10)), [0, .325, 0]); k.D(WHITE, ring(.033, .008, 11, 3), [0, .4, 0], flat).D(WHITE, ring(.036, .008, 11, 3), [0, .5, 0], flat); });
    J(k, RED, ball(.04, 9, 6), [-.09, .4, .09]); k.D(LEAF, tube([[-.09, .435, .09], [-.1, .48, .09], [-.14, .5, .09]], .006, 4, 3)); [[.12, .35, .12], [-.02, .39, .13], [.05, .42, .06], [-.13, .345, -.02], [.18, .31, .03]].forEach((p, i) => k.D([PINK, YEL, SKY][i % 3], cyl(.009, .009, .045, 5), p, [.9, i, i]));
  });
  add('kiado_habverokalitka', 'Kiadó Habverőkalitka', 'A madár szerint panorámás.', .8, k => {
    stand(k, .19, .14); k.M(BRASS, tube([[-.17, .08, -.06], [-.26, .3, -.06], [-.23, .68, -.04], [-.1, .8, 0], [0, .78, 0], [0, .73, 0]], .014, 18, 5)); k.M(BRASS, ring(.026, .008, 10, 4), [0, .715, 0]);
    k.D(MINT, S(lathe([[0, 0], [.028, .005], [.034, .05], [.026, .1], [.034, .15], [0, .16]], 10)), [0, .535, 0]); k.D(WHITE, ring(.034, .007, 11, 3), [0, .585, 0], flat); k.M(GOLD, cyl(.034, .028, .035, 9), [0, .525, 0]); k.at([0, .52, 0], [PI, 0, 0], 1, () => wires(k, .39, .155, 6, 0xd8e4ee, .008)); k.M(0xd8e4ee, ring(.153, .007, 20, 3), [0, .285, 0], flat);
    k.D(WOOD, cyl(.009, .009, .28, 5), [0, .215, 0], [0, 0, PI / 2]);
    k.at([0, .285, 0], [0, .25, 0], 1, () => { J(k, YEL, ball(1, 10, 8), null, [.25, 0, 0], [.062, .07, .072]); J(k, YEL, ball(.052, 9, 7), [0, .085, .03]); k.D(ORANGE, cone(.016, .045, 5), [0, .08, .095], flat); eyes(k, .023, .1, .07, .011); both(s => { J(k, ORANGE, ball(1, 7, 5), [s * .06, 0, -.01], [.4, 0, s * .15], [.014, .045, .05]); k.D(ORANGE, box(.022, .012, .035), [s * .025, -.062, .015]); }); J(k, ORANGE, box(.04, .014, .09), [0, -.03, -.085], [.5, 0, 0]); [-.4, 0, .4].forEach(a => k.D(ORANGE, cone(.008, .04, 4), [sin(a) * .025, .145, .025], [0, 0, -a])); });
    k.at([.12, .09, .1], [-.3, .2, 0], 1, () => { k.D(CREAM, box(.11, .065, .012), [0, .03, 0]); k.D(RED, box(.07, .01, .014), [0, .04, .001]).D(RED, box(.05, .01, .014), [0, .02, .001]); });
  });

  (window.RELICSN = window.RELICSN || {})[13] = R.splice(0); R.push(...first);

  // ---------- the eight signs, drawn in a 100 x 100 box ----------
  const T = Math.PI * 2, sign = fn => (g, x, y, s, main, dark) => {
    g.save(); g.translate(x - s / 2, y - s / 2); g.scale(s / 100, s / 100); g.fillStyle = main; g.strokeStyle = dark; g.lineWidth = 5; g.lineJoin = g.lineCap = 'round';
    const P = (a, open) => { g.beginPath(); for (let k = 0; k < a.length; k += 2) k ? g.lineTo(a[k], a[k + 1]) : g.moveTo(a[0], a[1]); if (!open) g.closePath(); }, C = (cx, cy, r) => { g.beginPath(); g.arc(cx, cy, r, 0, T); }, E = (cx, cy, a, b, w = 0) => { g.beginPath(); g.ellipse(cx, cy, a, b, w, 0, T); };
    fn(g, P, C, E, main, dark); g.restore();
  };
  (window.SIGNS = window.SIGNS || {})[13] = [
    (g, P, C) => { g.fillRect(46, 60, 8, 38); C(50, 36, 32); g.fill(); g.lineWidth = 6; g.beginPath(); for (let i = 0; i <= 60; i++) { const a = i / 60 * 13.5, r = i / 60 * 26; g[i ? 'lineTo' : 'moveTo'](50 + Math.cos(a) * r, 36 + Math.sin(a) * r); } g.stroke(); },
    (g, P, C, E, main, dark) => { C(33, 15, 9); g.fill(); C(67, 15, 9); g.fill(); C(50, 28, 21); g.fill(); E(50, 65, 24, 26); g.fill(); [[24, 54, .7], [76, 54, -.7]].forEach(q => { E(q[0], q[1], 9, 15, q[2]); g.fill(); }); C(32, 88, 11); g.fill(); C(68, 88, 11); g.fill(); g.fillStyle = dark; C(42, 24, 3.4); g.fill(); C(58, 24, 3.4); g.fill(); E(50, 33, 5, 3.6); g.fill(); E(50, 67, 12, 14); g.fill(); },
    (g, P, C, E, main) => { P([20, 4, 58, 4, 58, 12, 66, 17, 68, 26, 78, 28, 80, 36, 80, 96, 20, 96]); g.fill(); g.lineWidth = 4.5; [27, 50, 73].forEach(y => { P([20, y, 80, y], 1); g.stroke(); }); [40, 60].forEach(x => { P([x, 6, x, 94], 1); g.stroke(); }); },
    (g, P, C, E, main, dark) => { C(50, 22, 18); g.fill(); g.strokeStyle = main; g.lineWidth = 19; P([20, 48, 80, 48], 1); g.stroke(); P([50, 44, 50, 62], 1); g.stroke(); P([46, 62, 32, 88], 1); g.stroke(); P([54, 62, 68, 88], 1); g.stroke(); g.fillStyle = dark; C(43, 19, 3); g.fill(); C(57, 19, 3); g.fill(); C(50, 48, 3.6); g.fill(); C(50, 60, 3.6); g.fill(); g.strokeStyle = dark; g.lineWidth = 3.6; g.beginPath(); g.arc(50, 23, 9, .5, 2.64); g.stroke(); },
    (g, P, C, E, main, dark) => { C(50, 36, 30); g.fill(); g.fillRect(40, 1, 20, 9); P([32, 62, 68, 62, 74, 96, 26, 96]); g.fill(); g.fillStyle = dark; [[38, 28], [54, 22], [64, 36], [48, 40], [34, 44], [58, 50]].forEach(p => { C(p[0], p[1], 5.2); g.fill(); }); C(50, 73, 5); g.fill(); g.fillRect(41, 83, 18, 9); },
    (g, P, C, E, main) => { g.beginPath(); g.moveTo(50, 36); g.bezierCurveTo(78, 18, 98, 46, 82, 74); g.bezierCurveTo(74, 96, 60, 98, 50, 91); g.bezierCurveTo(40, 98, 26, 96, 18, 74); g.bezierCurveTo(2, 46, 22, 18, 50, 36); g.fill(); g.fillRect(46, 3, 8, 32); E(66, 20, 14, 6, -.4); g.fill(); g.lineWidth = 5; g.beginPath(); g.moveTo(13, 52); [[25, 66], [35, 52], [47, 70], [59, 52], [72, 66], [87, 50]].forEach((p, i) => g.quadraticCurveTo(p[0] - 6, i % 2 ? p[1] - 4 : p[1] + 6, p[0], p[1])); g.stroke(); },
    (g, P, C) => { [[50, 22, 20], [28, 34, 18], [72, 34, 18], [38, 50, 17], [62, 50, 17], [50, 38, 20]].forEach(q => { C(...q); g.fill(); }); P([37, 60, 63, 60, 51, 99, 49, 99]); g.fill(); g.lineWidth = 4; P([38, 64, 60, 72], 1); g.stroke(); P([43, 77, 56, 83], 1); g.stroke(); g.beginPath(); g.arc(41, 34, 10, 2.6, 5.2); g.stroke(); g.beginPath(); g.arc(62, 40, 9, 5.6, 8); g.stroke(); },
    (g, P, C, E, main) => { g.save(); g.translate(50, 50); g.rotate(.6); g.strokeStyle = main; g.lineWidth = 5; [24, 13, 0].forEach(w => { g.beginPath(); g.moveTo(0, 12); g.bezierCurveTo(-w * 1.5, -8, -w * 1.5, -50, 0, -50); g.bezierCurveTo(w * 1.5, -50, w * 1.5, -8, 0, 12); g.stroke(); }); g.fillRect(-7, 10, 14, 8); g.beginPath(); g.moveTo(-6, 20); g.quadraticCurveTo(-11, 40, -6, 52); g.lineTo(6, 52); g.quadraticCurveTo(11, 40, 6, 20); g.fill(); g.restore(); }
  ].map(sign);
})();
