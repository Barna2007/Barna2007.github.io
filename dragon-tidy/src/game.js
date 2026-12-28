// Sárkányrend – game rules, player, coins, interface.
(() => {
'use strict';
const $ = id => document.getElementById(id);
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const t = L.t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const P1 = PART.n === 1, P2 = PART.n === 2, P3 = PART.n === 3, P4 = PART.n > 3, REL = PART.relics(PART.n), LV = HALL.floors || null, PL = room => room.places; // the treasury, the glass garden, the star tower
const CATS = HALL.cats;
const METAL = ['arany', 'ezüst', 'réz'];
// The painted looks of the hall: GO storybook, AQ watercolour and ink, PT sunset; at most one of them is there, and only where that look exists.
const GO = window.GOUACHE || null, AQ = window.Aqua || null, PT = window.Paint || null, PAINTED = !!(GO || AQ || PT);
const COIN_COLOR = GO ? [0xffc02c, 0xd9d9cc, 0xd0592c] : AQ ? AQ.COINS : PT ? [0xffc233, 0xe9ebff, 0xec8350] : [0xffbe3a, 0xe9f1f8, 0xe57a48];
const CAT_COLOR = ['#ffd24a', '#ff9d5c', '#8fd0ff', '#ff6f6f', '#d49bff', '#8dffae', '#ffb3d9', '#7ff0ff', '#e6ff7a', '#ffffff', '#ffc08a', '#b8ffd8'];
const PAD = !HALL.floors && HALL.balloon || null, onPad = (x, z, r = 2.05) => !!PAD && Math.hypot(x - PAD[0], z - PAD[1]) < r; // the stage of the balloon in halls 1 to 3
const offPad = (x, z) => { if (PART.n > 2 || !onPad(x, z)) return [x, z]; const dx = x - PAD[0], dz = z - PAD[1], d = Math.hypot(dx, dz), k = d ? 2.3 / d : 0; return k ? [PAD[0] + dx * k, PAD[1] + dz * k] : [PAD[0] + 2.3, PAD[1]]; };
const SHELF_Z = HALL.shelfZ || [], CHEST_X = HALL.chestX || [0, 0, 0], HALF_X = HALL.hx, HALF_Z = HALL.hz, NS = SHELF_Z.length, START_Z = HALL.startZ, kept0 = HALL.kept || (() => false), kept = LV ? (x, z, y) => !!HALL.balloon && Math.hypot(x - HALL.balloon[0], z - HALL.balloon[2]) < 2.05 && (y === undefined || y === null || Math.abs(y - HALL.balloon[1]) < 1) || kept0(x, z, y) : (x, z) => onPad(x, z) || kept0(x, z); // the balloon's landing place stays free of coins
// The skill tree: three branches, learned from the bottom up. [id, name, cost, what it does]
const TREE = [
  ['Gyűjtögető', [['g1', 'Fürge ujjak', 1, 'Több mint kétszer olyan gyorsan gyűjtesz.'], ['g2', 'Lapátkéz', 2, 'Szélesebben markolsz a halomba.'], ['g3', 'Nagy zsebek', 2, 'Húsz érmével több fér a zsákodba.'],
    ['g4', 'Sárkánymarok', 3, 'Másfélszer olyan gyorsan és még szélesebben gyűjtesz.'], ['g5', 'Kincsmágnes', 4, 'A közeli érmék maguktól a zsákodba ugranak.'],
    ['g6', 'Bélelt zsák', 3, 'Negyedével több érme fér a zsákodba.'], ['g7', 'Lendület', 3, 'Ha nyomva tartod, kétszer olyan hamar lendülsz bele, és a végén gyorsabb is vagy.'], ['g8', 'Aranycsúszda', 5, 'C: tíz másodpercig az érmék egyenesen a ládákba repülnek, legfeljebb két zsákra való.']]],
  ['Vándor', [['v1', 'Fürge láb', 1, 'Futhatsz (Shift). Telefonon mindig gyorsabban jársz.'], ['v2', 'Rugós talp', 2, 'Magasabbra ugrasz, és a halmok nem lassítanak.'], ['v3', 'Erős kar', 2, 'Egyszerre három ereklyét vihetsz.'],
    ['v4', 'Hosszú kéz', 3, 'Jóval messzebbről eléred a dolgokat.'], ['v5', 'Hazatalálás', 4, 'H: a kezedben lévő ereklyék maguktól a polcukra repülnek.'],
    ['v6', 'Dupla ugrás', 3, 'A levegőben még egyszer elrugaszkodhatsz.'], ['v7', 'Szélcipő', 3, 'Gyorsabban jársz, mint a huzat.'], ['v8', 'Ugrópont', 5, 'V: egy szempillantás alatt a ládáknál teremsz. Nyomd meg újra, és visszakerülsz oda, ahol voltál.'],
    ['v9', 'Sárkányszív', 6, 'Morgó álmában is segít: körülbelül percenként egy egész halom érmét fúj a ládákba.']]],
  ['Bűbájos', [['b1', 'Kincslátás', 1, 'Q: hat másodpercig látod az eltemetett ereklyéket.'], ['b2', 'Érmeidézés', 2, 'R: a zsákod tartalma bárhonnan a ládákba repül.'], ['b3', 'Jó alkusz', 2, 'Másfélszer annyi pikkelyt kapsz a munkádért.'],
    ['b4', 'Örvény', 3, 'F: egy szempillantás alatt kitakarítja a környékedet.'], ['b5', 'Egérvezér', 4, 'A segítőid gyorsabbak, és kétszer annyit visznek.'],
    ['b6', 'Szerencsepatkó', 3, 'A szerencseérmék háromszor annyit érnek, és minden tizedik öntésedért dupla bér jár.'], ['b7', 'Gyors bűbáj', 3, 'Minden varázslatod harmadával hamarabb töltődik újra.'], ['b8', 'Nagy varázslat', 5, 'A kincslátás kétszer annyi ideig tart, az örvény pedig jóval nagyobbat söpör.']]]];
// The second tree grows among the clouds, once eight things have been learned below.
const TREE2 = [
  ['Felfedező', [['x1', 'Sárkányszárny', 2, 'Tartsd nyomva az ugrást a levegőben, és lassan siklasz lefelé.'], ['x2', 'Csúszómester', 3, 'Gyorsabban csúszol és utazol, és útközben minden érme hozzád ragad.'], ['x3', 'Buborékvadász', 3, 'Kétszer annyi varázsbuborék száll be hozzád, és tovább is tart a hatásuk.'],
    ['x4', 'Puha érkezés', 3, 'Ha magasról érkezel, a szél a zsákodba söpri a környék érméit.'], ['x5', 'Hármas ugrás', 4, 'A levegőben még egyszer elrugaszkodhatsz. Aztán már tényleg le kell jönnöd.']]],
  ['Sárkánybarát', [['d1', 'Jó szomszédság', 2, 'Morgó jókat mond rólad: tizedével több pikkelyt kapsz minden érméért.'], ['d2', 'Mély lélegzet', 3, 'Morgó álmában fél percenként egy halom érmét fúj a ládákba.'], ['d3', 'Kissárkány', 4, 'Egy kissárkány szegődik melléd, és megmutatja, merre van a legközelebbi ereklye.'],
    ['d4', 'Sárkánytűz', 4, 'B: aranyló tűzcsóva repíti a ládákba az összes érmét, ami előtted van.'], ['d5', 'Szorgos kissárkány', 5, 'A kissárkány érméket is hord: pár másodpercenként egy marékkal visz haza.']]],
  ['Kincsmester', [['m1', 'Lendületben', 2, 'Ha megállás nélkül gyűjtesz, nő a szorzód: akár másfélszeres bért is ér.'], ['m2', 'Megállíthatatlan', 3, 'A szorzód két és félszeresig nőhet, és lassabban fogy el.'], ['m3', 'Kereskedőszem', 3, 'Bogyó mindent tizedével olcsóbban ad neked.'],
    ['m4', 'Gyűjtőjutalom', 3, 'Minden helyére tett ereklye és minden kész polc dupla pikkelyt ér.'], ['m5', 'Érmeeső', 5, 'Ha egy ereklye a helyére kerül, húsz érme is hazarepül vele. Kész polcnál száz.']]]];
// The third tree, all of gold, for those who know nearly everything already.
const TREE3 = [
  ['Aranykezű', [['y1', 'Sasszem', 8, 'Három méterrel messzebbről eléred a dolgokat.'], ['y2', 'Arany érintés', 10, 'Az arany érmék dupla bért érnek.'], ['y3', 'Önürítő zsák', 10, 'Ha megtelik a zsákod, és az Érmeidézés fel van töltve, magától hazaküldi az érméket.'],
    ['y4', 'Óriásmarok', 13, 'Minden marokkal két érmével többet veszel fel.'], ['y5', 'Aranyfolyam', 15, 'Az Aranycsúszda húsz másodpercig tart, és kétszer annyit visz.']]],
  ['Széljáró', [['w1', 'Könnyű léptek', 8, 'Tizedével gyorsabban jársz, bármi van a lábadon.'], ['w2', 'Ereklyehordó', 10, 'Még három ereklyét vihetsz magaddal.'], ['w3', 'Buborékkincs', 10, 'Minden elkapott varázsbuborékban harminc pikkely is lapul.'],
    ['w4', 'Sietős ugrópont', 13, 'Az Ugrópont háromszor olyan gyorsan töltődik újra.'], ['w5', 'Visszhang', 15, 'Az Örvény kétszer söpör egymás után.']]],
  ['Morgó szíve', [['z1', 'Egérlakoma', 8, 'Az egereid másfélszer olyan gyorsak.'], ['z2', 'Nagyra nőtt kissárkány', 10, 'A kissárkány kétszer annyi érmét visz haza.'], ['z3', 'Bőkezű barátok', 11, 'A pókhálók, a teendők és a megbízások dupla pikkelyt érnek.'],
    ['z4', 'Polcvarázs', 13, 'Ha elkészül egy polc, egy elveszett ereklye magától a helyére repül.'], ['z5', 'Sárkányálom', 16, 'Morgó ötpercenként szépet álmodik: egy percig dupla bért kapsz.']]]];
const PAID = { y1: 4, y2: 5, y3: 5, y4: 7, y5: 8, w1: 4, w2: 5, w3: 5, w4: 7, w5: 8, z1: 4, z2: 5, z3: 6, z4: 7, z5: 8 }; // what the golden tree cost up to 1.7.0: whoever learnt from it then gets the difference back once, in setup()
const SKILL = {}; [...TREE, ...TREE2, ...TREE3].forEach(b => b[1].forEach((n, i) => SKILL[n[0]] = { id: n[0], name: n[1], cost: n[2], text: n[3], after: i ? b[1][i - 1][0] : null }));
SKILL.v9.need = ['g8', 'v8', 'b8']; SKILL.x5.need = ['x4', 'v6']; for (const b of TREE2) for (const n of b[1]) SKILL[n[0]].sky = 1; for (const b of TREE3) for (const n of b[1]) SKILL[n[0]].sky = 2; for (const [k, ...l] of [['y3', 'y2', 'b2'], ['y5', 'y4', 'g8'], ['w4', 'w3', 'v8'], ['w5', 'w4', 'b4'], ['z2', 'z1', 'd5']]) SKILL[k].need = l; const ALL = Object.keys(SKILL).length; // the heart grows only where the three branches meet
// Bogyó's goods. kind: once = kept for good, use = consumable, hat / carpet = decoration to switch on and off
const SHOP = [
  { id: 'bag1', kind: 'once', price: 30, name: 'Bőrzsák', text: '{0} érme fér bele.', n: 28 },
  { id: 'bag2', kind: 'once', price: 240, after: 'bag1', name: 'Óriászsák', text: '{0} érme fér bele.', n: 55 },
  { id: 'bag3', kind: 'once', price: 600, after: 'bag2', name: 'Feneketlen zsák', text: '{0} érme fér bele. Az alját még senki sem látta.', n: 100 },
  { id: 'grab1', kind: 'once', price: 70, name: 'Bőrkesztyű', text: 'Egyszerre {0} érmét markolsz fel.', n: 2 },
  { id: 'grab2', kind: 'once', price: 340, after: 'grab1', name: 'Acélmarok', text: 'Egyszerre {0} érmét markolsz fel.', n: 3 },
  { id: 'grab3', kind: 'once', price: 780, after: 'grab2', name: 'Óriáskesztyű', text: 'Egyszerre {0} érmét markolsz fel.', n: 4 },
  { id: 'shovel1', kind: 'once', price: 160, name: 'Ezüstlapát', text: 'Gyorsabb gyűjtés.' },
  { id: 'shovel2', kind: 'once', price: 480, after: 'shovel1', name: 'Aranylapát', text: 'Még gyorsabb és szélesebb.' },
  { id: 'mouse1', kind: 'once', price: 320, name: 'Szorgos egér', text: 'Magától hordja az érméket a ládákba.' },
  { id: 'mouse2', kind: 'once', price: 560, after: 'mouse1', name: 'Második egér', text: 'Az első unokatestvére.' },
  { id: 'mouse3', kind: 'once', price: 850, after: 'mouse2', name: 'Harmadik egér', text: 'Ő a főnök, csak későn jött.' },
  { id: 'bomb', kind: 'use', price: 25, name: 'Kincsbomba', text: 'G: egyszerre ötven érmét röpít a ládákba.' },
  { id: 'compass', kind: 'use', price: 30, name: 'Ereklyeiránytű', text: 'Két percig mutatja a legközelebbi ereklyét. Azonnal működik.' },
  { id: 'flowers', kind: 'hat', price: 40, name: 'Virágkoszorú', text: 'Morgó tavaszi viselete.' },
  { id: 'party', kind: 'hat', price: 40, name: 'Partisüveg', text: 'Háromszáz elmaradt születésnapra.' },
  { id: 'crown', kind: 'hat', price: 60, name: 'Díszkorona', text: 'Morgó szerint alap lenne.' },
  { id: 'wizard', kind: 'hat', price: 80, name: 'Varázslósüveg', text: 'Varázserő nélkül, de nagyon mutatós.' },
  { id: 'carpet1', kind: 'carpet', value: 1, price: 50, name: 'Türkiz szőnyeg', text: 'Mint a tenger, csak szárazabb.' },
  { id: 'carpet2', kind: 'carpet', value: 2, price: 50, name: 'Lila szőnyeg', text: 'Királyi, kevés kopással.' },
  { id: 'carpet3', kind: 'carpet', value: 3, price: 90, name: 'Aranyszőnyeg', text: 'Az érméket ne keresd rajta.' }];
if (!P1) for (const i of [
  { id: 'bag4', kind: 'once', price: 8000, after: 'bag3', name: 'Kertészkocsi', text: '{0} érme fér bele. Kereke is van, de az díszből.', n: 200 },
  { id: 'grab4', kind: 'once', price: 15000, after: 'grab3', name: 'Medvekesztyű', text: 'Egyszerre {0} érmét markolsz fel.', n: 6 },
  { id: 'shovel3', kind: 'once', price: 11000, after: 'shovel2', name: 'Üvegásó', text: 'A leggyorsabb szerszám, ami valaha kertben járt.' },
  { id: 'mouse4', kind: 'once', price: 6000, after: 'mouse3', name: 'Kertészegér', text: 'Szalmakalapban dolgozik, délben szundít.' },
  { id: 'mouse5', kind: 'once', price: 13000, after: 'mouse4', name: 'Ötödik egér', text: 'Senki sem hívta. Azóta ő a leggyorsabb.' }]) SHOP.splice(SHOP.findIndex(q => q.id === i.after) + 1, 0, i);
if (P3 || P4) for (const i of [
  { id: 'bag5', kind: 'once', price: 15000, after: 'bag4', name: 'Felhőzsák', text: '{0} érme fér bele. Üresen elszállna, ezért soha ne legyen üres.', n: 300 },
  { id: 'grab5', kind: 'once', price: 18000, after: 'grab4', name: 'Holdkesztyű', text: 'Egyszerre {0} érmét markolsz fel.', n: 8 },
  { id: 'shovel4', kind: 'once', price: 16000, after: 'shovel3', name: 'Üstököslapát', text: 'Mire kimondod, már végzett.' }]) SHOP.splice(SHOP.findIndex(q => q.id === i.after) + 1, 0, i);
const stock = (after, ...list) => SHOP.splice(after ? SHOP.findIndex(q => q.id === after) + 1 : SHOP.length, 0, ...list);
stock(P3 || P4 ? 'grab5' : P1 ? 'grab3' : 'grab4', { id: 'belt', kind: 'once', price: 380, name: 'Ereklyeöv', text: 'Két ereklyével többet vihetsz magaddal.' }, { id: 'piggy', kind: 'once', price: 520, name: 'Malacpersely', text: 'Tizedével több pikkelyt kapsz minden érméért. Néha röfög.' });
stock(P3 || P4 ? 'shovel4' : P1 ? 'shovel2' : 'shovel3', { id: 'duster', kind: 'once', price: 140, name: 'Tollseprű', text: 'Messzebbről eléred a pókhálókat, és dupla pikkelyt érnek.' },
  { id: 'boots1', kind: 'once', price: 260, name: 'Posztócsizma', text: 'Kényelmesebb, tehát gyorsabb.' }, { id: 'boots2', kind: 'once', price: 720, after: 'boots1', name: 'Szárnyas csizma', text: 'Még gyorsabb, és magasabbra visz. A szárnyakat ne csiklandozd.' },
  { id: 'clock', kind: 'once', price: 640, name: 'Homokóra', text: 'A varázslataid ötödével hamarabb töltődnek újra.' });
if (!P1) stock('clock', { id: 'can2', kind: 'once', price: 450, name: 'Öblös kanna', text: 'Kétszer annyi víz fér bele. Csillagpornak is jó.' });
stock(P1 ? 'mouse3' : 'mouse5', { id: 'cart', kind: 'once', price: 680, after: 'mouse1', name: 'Egértalicska', text: 'Minden egered kétszer annyi érmét visz.' }, { id: 'whistle', kind: 'once', price: 420, after: 'mouse1', name: 'Egérsíp', text: 'Az egereid ott gyűjtenek, ahol éppen jársz.' });
stock('compass', { id: 'tea', kind: 'use', now: 1, price: 35, name: 'Fürge tea', text: 'Három percig gyorsabban jársz és gyűjtesz. Azonnal hat.' }, { id: 'magnet', kind: 'use', now: 1, price: 40, name: 'Csengő mágnes', text: 'Két percig minden közeli érme a zsákodba ugrik. Azonnal hat.' },
  { id: 'cheese', kind: 'use', now: 1, price: 45, after: 'mouse1', name: 'Sajttál', text: 'Öt percig kétszer olyan gyorsak az egereid. Azonnal hat.' }, { id: 'dust', kind: 'use', now: 1, price: 30, name: 'Varázspor', text: 'Minden varázslatod azonnal feltöltődik.' });
stock('wizard', { id: 'chef', kind: 'hat', price: 70, name: 'Szakácssapka', text: 'Morgó egyszer főzött. Azóta van kémény.' }, { id: 'pirate', kind: 'hat', price: 110, name: 'Kalózkalap', text: 'A kincset ő már eleve megtalálta.' }, { id: 'phones', kind: 'hat', price: 130, name: 'Fülhallgató', text: 'Így ütemre horkol.' });
stock('', { id: 'tune4', kind: 'tune', value: 4, price: 120, name: 'Vásári forgatag', text: 'Gyors és vidám. A lábad magától jár rá.' }, { id: 'tune5', kind: 'tune', value: 5, price: 120, name: 'Esti altató', text: 'Morgó kedvence. A végét még sosem hallotta.' }, { id: 'tune6', kind: 'tune', value: 6, price: 160, name: 'Kalóznóta', text: 'Tengerhez való. Padlóhoz is megteszi.' });
// The far halls sell what the near ones cannot.
if (P4) { stock('bag5', { id: 'bag6', kind: 'once', price: 20000, after: 'bag5', name: 'Sárkánybendő', text: '{0} érme fér bele. Morgó régi reggelije is ott lehet az alján.', n: 450 });
  stock('piggy', { id: 'piggy2', kind: 'once', price: 8000, after: 'piggy', name: 'Aranymalac', text: 'Még negyedével több pikkelyt kapsz minden érméért. Csak aranyat eszik.' });
  stock('clock', { id: 'clock2', kind: 'once', price: 14000, after: 'clock', name: 'Kakukkos óra', text: 'A varázslataid még tizedével hamarabb töltődnek újra. Kérésre abbahagyja a kakukkolást.' });
  stock('cart', { id: 'cart2', kind: 'once', price: 24000, after: 'cart', name: 'Rakétatalicska', text: 'Az egereid kétszer olyan gyorsak. Bukósisak jár hozzá.' }); }
// A shelf higher still, only in the places beyond the first eight.
if (PART.n > 8) { stock('belt', { id: 'belt2', kind: 'once', price: 8000, after: 'belt', name: 'Polipmellény', text: 'Még két ereklyével többet vihetsz magaddal. A nyolc karból kettő dolgozik, a többi integet.' });
  stock('piggy2', { id: 'piggy3', kind: 'once', price: 18000, after: 'piggy2', name: 'Malacbank', text: 'Még ötödével több pikkelyt kapsz minden érméért. Ebédszünetben zárva, de akkor is röfög.' });
  stock('clock2', { id: 'clock3', kind: 'once', price: 24000, after: 'clock2', name: 'Türelmetlen toronyóra', text: 'A varázslataid még tizedével hamarabb töltődnek újra. Mindig siet, de sosem mondja, hová.' }); }
// One more mouse, and one more: this good never runs out, it only grows dearer. S.items.mousex counts them.
if (!P1) stock('mouse5', { id: 'mousex', kind: 'more', after: 'mouse5', name: 'Még egy egér', text: 'Mindig van még egy unokatestvér. Mindegyik ugyanannyit hord, és mindegyik drágább az előzőnél.', get price() { return Math.round(9000 * Math.pow(1.3, own('mousex')) / 100) * 100; } });
// Three improvements of its own for every hall: a helper, better pay, and an eye for relics. They work only there, and each one bought anywhere makes the next dearer.
const ALLHALLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14], HERE = 'l' + PART.n, LOCAL = /^l\d+[abc]$/, localPrice = k => { let n = 0; for (const id in S.items) if (S.items[id] && LOCAL.test(id)) n++; return Math.round(300 * Math.pow(1.11, Math.min(n, 24)) * Math.pow(1.02, Math.max(0, n - 24)) * k / 10) * 10; },
  gearPrice = k => Math.round(260 * Math.pow(1.13, gear('d') + gear('e')) * k / 10) * 10; // the bag and the hand of a hall go along everywhere, so they have a price of their own
SHOP.unshift(...[
  [['Szellemseprű', 'Percenként kétszer egy nagy halom érmét söpör a ládákba. Porol is, de csak éjfélkor.'], ['Kincstári pecsét', 'Ebben a teremben másfélszeres bért kapsz.'], ['Varázsgyertya', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a teremben.']],
  [['Kapálógép', 'Percenként kétszer egy nagy halom érmét gereblyéz a ládákba. Olajat nem kér, csak dicséretet.'], ['Virágvásár', 'Ebben a kertben másfélszeres bért kapsz. A rózsák intézték el.'], ['Harmatszemüveg', 'A közeli, eltemetett ereklyék maguktól felcsillannak ebben a kertben.']],
  [['Csillagporszívó', 'Percenként kétszer egy nagy halom érmét szippant a ládákba. Néha egy csillagot is.'], ['Holdfényadó', 'Ebben a toronyban másfélszeres bért kapsz. A Hold állja.'], ['Zsebtávcső', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a toronyban.']],
  [['Kincsvadász papagáj', 'Percenként kétszer egy nagy halom érmét visz a ládákba. Közben végig beszél.'], ['Kalózszerződés', 'Ebben az öbölben másfélszeres bért kapsz. Az apró betűt ne olvasd el.'], ['Kincses térkép', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben az öbölben. X jelöli a helyet.']],
  [['Önjáró csille', 'Percenként kétszer egy nagy halom érmét gurít a ládákba. Féket nem kapott.'], ['Bányászjog', 'Ebben a bányában másfélszeres bért kapsz.'], ['Kristálylámpás', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a bányában.']],
  [['Szorgos könyvmoly', 'Percenként kétszer egy nagy halom érmét hord a ládákba. A könyveket békén hagyja. Nagyjából.'], ['Örökös olvasójegy', 'Ebben a könyvtárban másfélszeres bért kapsz.'], ['Óriásnagyító', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a könyvtárban.']],
  [['Gyűjtögető süni', 'Percenként kétszer egy nagy halom érmét visz a hátán a ládákba.'], ['Erdei vásár', 'Ebben az erdőben másfélszeres bért kapsz. A mókusok makkban kapják.'], ['Szentjánosbogár-lámpás', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben az erdőben.']],
  [['Hókotró pingvin', 'Percenként kétszer egy nagy halom érmét tol a ládákba. A hó nem zavarja, a szőnyeg igen.'], ['Királyi oklevél', 'Ebben a palotában másfélszeres bért kapsz.'], ['Jégkristály-monokli', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a palotában.']],
  [['Málhás teve', 'Percenként kétszer egy nagy halom érmét cipel a ládákba. Közben rág. Hogy mit, azt ne kérdezd.'], ['Bazári alku', 'Ebben a várban másfélszeres bért kapsz. Kétszeresről indult az alku.'], ['Délibábszemüveg', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a várban. Ezek tényleg ott vannak.']],
  [['Szorgos remeterák', 'Percenként kétszer egy nagy halom érmét tol a ládákba. Oldalazva, de pontosan.'], ['Gyöngyhalász-engedély', 'Ebben a palotában másfélszeres bért kapsz. Vízálló papíron.'], ['Horgászhal-lámpás', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a palotában. A hal önként jött.']],
  [['Ködpamacs', 'Percenként kétszer egy nagy halom érmét göngyölít a ládákba. Esőben is dolgozik, sőt.'], ['Örökbérlet', 'Ezen a vasúton másfélszeres bért kapsz. A kalauz tiszteleg.'], ['Kalauzlámpa', 'A közeli, eltemetett ereklyék maguktól felragyognak ezen a vasúton.']],
  [['Takarító szellem', 'Percenként kétszer egy nagy halom érmét söpör a ládákba. A fal nem akadály.'], ['Családi végrendelet', 'Ebben a kastélyban másfélszeres bért kapsz. Az örökhagyó személyesen fizet.'], ['Tökmécses', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a kastélyban.']],
  [['Kisegítő futószalag', 'Percenként kétszer egy nagy halom érmét szállít a ládákba. Becsomagolva is kérhető.'], ['Kóstolói állás', 'Ebben a gyárban másfélszeres bért kapsz. A munka nehéz, de valakinek meg kell ennie.'], ['Átlátszó cukorlencse', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a gyárban. Megnyalni tilos.']],
  [['Felhúzós dömper', 'Percenként kétszer egy nagy halom érmét borít a ládákba. A kulcsát ne vedd ki.'], ['Törzsvásárlói kártya', 'Ebben a boltban másfélszeres bért kapsz. A tizedik mosoly ingyen van.'], ['Játéknagyító', 'A közeli, eltemetett ereklyék maguktól felragyognak ebben a boltban. Játék, de működik.']]
][PART.n - 1].map(([name, text], i) => ({ id: HERE + 'abc'[i], kind: 'once', local: 1, after: i ? HERE + 'a' : undefined, name, text, get price() { return localPrice([1, 1.3, 1.6][i]); } })));
// And a bag and a hand from every hall: bought only there, but they help everywhere.
SHOP.splice(3, 0, ...[
  [['Bélelt titkos zseb', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A kincstár bélelte. A számlát is belevarrta.'], ['Aranyozott kesztyű', 'Négy százalékkal többet markolsz, minden teremben. Az arany szereti a társaságot.']],
  [['Virágföldes zsák', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Kiporoltuk. Nagyjából.'], ['Kertészkesztyű', 'Négy százalékkal többet markolsz, minden teremben. Tüske és érme ellen egyaránt jó.']],
  [['Zsebnyi fekete lyuk', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A kisebbik fajta, harapni nem szokott.'], ['Holdporos kesztyű', 'Négy százalékkal többet markolsz, minden teremben. Tapad, csillog, és hétfőn nem mosható.']],
  [['Halászháló-toldás', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Egy hering még benne van. Ő ragaszkodik hozzá.'], ['Tartalék kampókéz', 'Négy százalékkal többet markolsz, minden teremben. A kapitánynak három volt. Kettőt sosem talált meg.']],
  [['Csilletoldat', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Zörög, de csak lejtőn.'], ['Bányászmancs', 'Négy százalékkal többet markolsz, minden teremben. Egy vakond tervezte, saját mintára.']],
  [['Könyvtári oldalzseb', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Kihajtható. Az oldalszámok maradtak.'], ['Könyvtáros gyűszű', 'Négy százalékkal többet markolsz, minden teremben. Lapozni is jó. Az érme kevesebb lábjegyzetet kér.']],
  [['Hörcsögpofa', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A hörcsög tudja, és büszke rá.'], ['Mézes kesztyű', 'Négy százalékkal többet markolsz, minden teremben. Ami egyszer beleragad, az a tiéd.']],
  [['Bundás hótáska', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Belül meleg van. Az érmék nem akarnak kijönni.'], ['Bojtos kesztyű', 'Négy százalékkal többet markolsz, minden teremben. A bojt nem segít, csak drukkol.']],
  [['Pótpúp', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A teve kölcsönadta. Azóta keresi.'], ['Homokálló kesztyű', 'Négy százalékkal többet markolsz, minden teremben. A homok kipereg, az érme bent marad. Fordítva próbálták először.']],
  [['Gömbhal-zsák', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Ha ideges, még több fér bele.'], ['Tapadókorongos kesztyű', 'Négy százalékkal többet markolsz, minden teremben. Kézfogás előtt vedd le.']],
  [['Túlméretes kézipoggyász', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A kalauz félrenézett. Kétszer is.'], ['Mozdonyvezető-kesztyű', 'Négy százalékkal többet markolsz, minden teremben. Integetni is remek. Az érmék visszaintegetnek.']],
  [['Kísértetlepedő-batyu', 'Hét százalékkal több érme fér a zsákodba, minden teremben. A tulajdonosa átlátszó indokkal adta el.'], ['Páncélkesztyű', 'Négy százalékkal többet markolsz, minden teremben. A páncél többi része még keresi.']],
  [['Nyúlós cukorzsák', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Minden irányba enged. Kivéve kifelé.'], ['Karamellás tenyér', 'Négy százalékkal többet markolsz, minden teremben. Ragad. Ez most nem panasz.']],
  [['Feneketlen ajándékzsák', 'Hét százalékkal több érme fér a zsákodba, minden teremben. Névre szól, de a név lekopott.'], ['Játékmarkoló', 'Négy százalékkal többet markolsz, minden teremben. Ez az egyetlen, amelyik nem ejti el az utolsó pillanatban.']]
][PART.n - 1].map(([name, text], i) => ({ id: HERE + 'de'[i], kind: 'once', local: 1, name, text, get price() { return gearPrice([1, 1.2][i]); } })));
// Decorations stay up until they are taken down; those of one group take turns.
const DECOR = HALL.floors ? (HALL.decor || []) : [[
  { id: 'banner1', kind: 'decor', group: 'banner', price: 120, name: 'Tengerkék zászlók', text: 'Úgy lobognak, mintha szél lenne. Nincs.' },
  { id: 'banner2', kind: 'decor', group: 'banner', price: 220, name: 'Arany zászlók', text: 'Ünnepnapra. Mostantól minden nap ünnep.' }], [
  { id: 'gnome', kind: 'decor', price: 300, name: 'Kerti törpe', text: 'Őrködik. Azt mondja, eddig semmi gyanúsat nem látott.' },
  { id: 'water1', kind: 'decor', group: 'water', price: 250, name: 'Rózsavíz', text: 'A szökőkút elpirul.' },
  { id: 'water2', kind: 'decor', group: 'water', price: 400, name: 'Holdfényvíz', text: 'Ibolyaszínű, és halkan dúdol.' },
  { id: 'water3', kind: 'decor', group: 'water', price: 700, name: 'Aranyvíz', text: 'Morgó megkóstolta. Kétszer.' },
  { id: 'ducks', kind: 'decor', price: 500, name: 'Kacsacsalád', text: 'Beköltöznek a szökőkútba, és nem fizetnek lakbért.' },
  { id: 'lampions', kind: 'decor', price: 650, name: 'Lampionfüzér', text: 'Színes lámpások az egész kert fölött.' }], [
  { id: 'cat', kind: 'decor', price: 600, name: 'Toronymacska', text: 'Az összes csillag nevét tudja, de nem árulja el.' },
  { id: 'comets', kind: 'decor', price: 500, name: 'Csillaghullás', text: 'Kívánni ér. Visszaváltani nem.' },
  { id: 'aurora', kind: 'decor', price: 800, name: 'Északi fény', text: 'Zöld függöny az égen, mosni nem kell.' }]][Math.min(PART.n, 3) - 1];
SHOP.push(...DECOR); if (!P1) SHOP.push({ id: 'straw', kind: 'hat', price: 150, name: 'Szalmakalap', text: 'Morgó kerti viselete. Egy madár már kinézte magának.' }); if (P3) SHOP.push({ id: 'astro', kind: 'hat', price: 250, name: 'Csillagászsüveg', text: 'Hegyes, mint az esze. Állítólag.' });
// Milestones: [id, name, how, reached, pikkely, tudáspont]
const ACH = [
  ['a1', 'Az első fillér', 'Tégy egy érmét a ládába.', () => given() >= 1, 5, 0], ['a2', 'Ezres klub', 'Szállíts le 1000 érmét.', () => given() >= 1000, 30, 0],
  ['a3', 'Félúton a csillogásban', 'Szállíts le 5000 érmét.', () => given() >= 5000, 60, 1], ['a4', 'Régi ismerős', 'Tedd helyre az első ereklyét.', () => placedCount() >= 1, 10, 0],
  ['a5', 'Gyűjteménykezelő', 'Tégy helyre 20 ereklyét.', () => placedCount() >= 20, 40, 0], ['a6', 'Múzeumigazgató', 'Tégy helyre 40 ereklyét.', () => placedCount() >= 40, 60, 1],
  ['a7', 'Polcrendszer', 'Fejezz be öt polcot.', () => shelfCount() >= 5, 60, 0], ['a8', 'Sárkánybarát', 'Nyerd el Morgó barátságát.', () => S.mood >= 8, 40, 0],
  ['a9', 'Szavatartó', 'Teljesíts hat feladatot Morgónak.', () => Object.values(S.quests).filter(q => q === 'done').length >= 6, 50, 1],
  ['a10', 'Munkáltató', 'Fogadj fel egy egeret.', () => own('mouse1') > 0, 20, 0], ['a11', 'Egérbirodalom', 'Dolgozzon neked három egér.', () => own('mouse3') > 0, 60, 0],
  ['a12', 'Divattanácsadó', 'Vegyél Morgónak három fejfedőt.', () => ['flowers', 'party', 'crown', 'wizard', 'chef', 'pirate', 'phones', 'straw', 'astro'].filter(own).length >= 3, 30, 0],
  ['a13', 'Szerencse fia', 'Találj tíz szerencseérmét.', () => S.lucky >= 10, 40, 0], ['a14', 'Megbízható munkaerő', 'Teljesíts tíz megbízást.', () => S.jobs >= 10, 60, 1],
  ['a15', 'Hoppá', 'Ejts el egy ereklyét. Nem mondjuk el senkinek.', () => S.drops > 0, 5, 0], ['a16', 'Aranykor', 'Töltsd meg az aranyládát.', () => S.given[0] >= typeTotal[0], 80, 0],
  ['a17', 'Mindentudó', 'Tanulj meg minden képességet.', () => S.skills.length >= ALL, 100, 0],
  ['a18', 'Pókmentes övezet', 'Szedd le mind a 48 pókhálót.', () => Object.keys(S.webs).length >= 48, 90, 1], ['a19', 'Szarkaijesztő', 'Kapj el öt szarkát.', () => S.birds >= 5, 50, 0],
  ['a20', 'Egészségedre!', 'Kezdj új kört a rendrakás után.', () => S.round > 0, 100, 0]];
if (PART.exists) ACH.push(['a21', 'Az ajtó mögött', 'Lépj be az Üvegkertbe.', () => P2, 50, 1], ['a22', 'Botanikus', 'Tégy helyre 36 ereklyét az Üvegkertben.', () => P2 && placedCount() >= 36, 120, 0],
  ['a23', 'Főkertész', 'Rakj rendet az egész Üvegkertben.', () => P2 && S.won, 300, 0], ['a24', 'Virágzó üzlet', 'Locsold meg mind a 24 virágot az Üvegkertben.', () => P2 && tended() >= 24, 120, 1]);
if (PART.tower) ACH.push(['a25', 'Fel a felhők fölé', 'Repülj fel a Csillagtoronyba.', () => P3, 60, 1], ['a26', 'Lámpagyújtogató', 'Gyújts meg mind a 24 csillagot.', () => P3 && tended() >= 24, 120, 1], ['a27', 'A torony ura', 'Rakj rendet az egész Csillagtoronyban.', () => P3 && S.won, 500, 0]);
if (PART.tower && !P1) ACH.push(['a29', 'Morgó jobb karma', 'Teljesíts tizennégy feladatot Morgónak.', () => Object.values(S.quests).filter(q => q === 'done').length >= 14, 150, 1]);
ACH.push(['a30', 'Törzsvásárló', 'Költs el 3000 pikkelyt Bogyónál.', () => S.spent >= 3000, 100, 1], ['a31', 'Zenebarát', 'Vegyél egy új dallamot.', () => ['tune4', 'tune5', 'tune6'].some(own), 30, 0],
  ['a32', 'Egy ág csúcsán', 'Tanuld meg egy ág minden képességét.', () => [...TREE, ...TREE2].some(b => b[1].filter(n => n[0] !== 'v9').every(n => has(n[0]))), 80, 0]);
if (PART.has(4)) ACH.push(['a33', 'Partra szállt rend', 'Rakj rendet a Kalózöbölben.', () => PART.n === 4 && S.won, 500, 1], ['a34', 'Csillogó bányász', 'Rakj rendet a Kristálybányában.', () => PART.n === 5 && S.won, 500, 1], ['a35', 'Főkönyvtáros', 'Rakj rendet az Óriások Könyvtárában.', () => PART.n === 6 && S.won, 500, 1],
  ['a36', 'Erdőkerülő', 'Rakj rendet a Gombaerdőben.', () => PART.n === 7 && S.won, 500, 1], ['a37', 'Olvadt szív', 'Rakj rendet a Jégpalotában.', () => PART.n === 8 && S.won, 500, 1], ['a38', 'Világjáró', 'Járj mind a nyolc teremben.', () => ALLHALLS.every(n => n > 8 || n === PART.n || S.rooms[n]), 200, 1],
  ['a39', 'Szolgálatkész', 'Végezz el minden apró munkát egy új helyen.', () => P4 && chores && tended() >= chores.count, 150, 1], ['a40', 'Az egész világ ragyog', 'Rakj rendet mind a nyolc teremben.', () => ALLHALLS.every(n => n > 8 || (n === PART.n ? S.won : (S.rooms[n] || {}).won)), 2000, 0]);
if (PART.has(9)) ACH.push(...[['Sivatagi seprű', 'Rakj rendet a Homokvárban.'], ['Tiszta víz', 'Rakj rendet a Víz alatti palotában.'], ['Pontos menetrend', 'Rakj rendet a Felhővasúton.'], ['Szellemes megoldás', 'Rakj rendet a Kísértetkastélyban.'], ['Édes siker', 'Rakj rendet a Cukorkagyárban.'], ['Minden játék a helyén', 'Rakj rendet az Óriás játékboltban.']].map((q, i) => ['a' + (43 + i), ...q, () => PART.n === 9 + i && S.won, 700, 1]),
  ['a49', 'Világkörüli út', 'Járj mind a tizennégy teremben.', () => ALLHALLS.every(n => n === PART.n || S.rooms[n]), 400, 1], ['a50', 'A rend legendája', 'Rakj rendet mind a tizennégy teremben.', () => S.won && ALLHALLS.every(n => n === PART.n || (S.rooms[n] || {}).won), 5000, 0]);
ACH.push(['a41', 'Buborékos kedv', 'Kapj el húsz varázsbuborékot.', () => S.bubbles >= 20, 80, 0], ['a42', 'Meg sem állok', 'Érj el kétszeres szorzót gyűjtés közben.', () => S.best >= 2, 80, 0]);
ACH.push(['a28', 'Lakberendező', 'Vegyél három díszt.', () => ['banner1', 'banner2', 'gnome', 'water1', 'water2', 'water3', 'ducks', 'lampions', 'cat', 'comets', 'aurora', ...ALLHALLS.slice(3).flatMap(n => ['h' + n + 'a', 'h' + n + 'b'])].filter(own).length >= 3, 60, 0]);
// Inside the Android app `Native` is the bridge to the phone: a save file of its own, vibration, leaving the app.
const N = window.Native || null, buzz = k => { if (N && $('buzz').checked) N.haptic(k); };
// Only in the Android app: gifts for an optional video, and the one-off supporter pack.
let shopNews = { ads: false, privacy: false, supporter: false, price: '' }, inDoor = false;
if (N && N.showAd) {
  try { shopNews = JSON.parse(N.status()); } catch (e) { }
  SHOP.push({ id: 'gift_scales', kind: 'gift', price: 0, name: 'Talált pikkelyek', text: '{0} pikkelyt kapsz egy videóért. Szintenként egyre többet.', get n() { return giftScales(); } },
    { id: 'gift_dream', kind: 'gift', price: 0, name: 'Morgó szép álma', text: 'Egy videóért tíz percig dupla bért kapsz.' },
    { id: 'gift_bomb', kind: 'gift', price: 0, name: 'Láda kincsbomba', text: 'Egy videóért három kincsbombát kapsz.' },
    { id: 'gift_spark', kind: 'gift', price: 0, name: 'Friss varázserő', text: 'Egy videóért minden képességed feltöltődik, és tíz percig kétszer olyan gyorsan újratölt.' },
    { id: 'gift_relic', kind: 'gift', price: 0, name: 'Morgó megérzése', text: 'Egy videóért egy még elveszett ereklye magától hazarepül.' },
    { id: 'support', kind: 'real', price: 0, name: 'Teljes játék', text: 'Megnyitja az ajtót hét új helyszínhez, az Üvegkerttől a Jégpalotáig. Ráadás: csillagkorona Morgónak, és minden ajándék videó nélkül jár. Egyszeri vásárlás.' },
    { id: 'stars', kind: 'hat', price: 0, after: 'support', name: 'Csillagkorona', text: 'A teljes játék ajándéka.' });
}
const GIFTS = 5; // of each kind, a day
const KEY = 'sarkanyrend-v2', OLD = 'sarkanyrend-v1';

let seed = 77123;
const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };

// ---------- renderer and world ----------
const PCAPP = (() => { try { return !!window.Native && !!Native.isPc && !!Native.isPc(); } catch (e) { return false; } })(); // the Android app on a computer (Google Play Games): mouse and keyboard
const touch = !PCAPP && matchMedia('(pointer:coarse)').matches;
let renderer; try { renderer = new THREE.WebGLRenderer({ canvas: $('c'), antialias: !touch, powerPreference: 'high-performance' }); }
catch (e) { L.page(); $('load').textContent = t('Itt most nem indul el a 3D-s kép. Zárd be a többi lapot, frissítsd a böngészőt, vagy indítsd újra a készüléket. A mentésed megmarad.'); throw e; }
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.1;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(72, 1, .05, 80);
camera.rotation.order = 'YXZ';
scene.add(camera);

function makeEnvironment() { // what metal has to reflect: the hall's own sky, sun and ground (sky.js), in the first three halls a small candlelit box
  const own = window.Sky && Sky.env(renderer, PART.n); if (own) return own;
  const s = new THREE.Scene();
  s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 12, 20), new THREE.MeshBasicMaterial({ color: 0x24403c, side: THREE.BackSide })));
  const glow = (x, y, z, w, h, d, c, k) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); s.add(m);
  };
  glow(0, 5.8, 0, 9, .2, 9, 0xffd9a0, 2.2); glow(-9.5, 1, 0, .2, 4, 5, 0xffa04a, 4); glow(9.5, 1, 2, .2, 4, 5, 0xffa04a, 4);
  glow(0, 2, -9.5, 5, 5, .2, 0x9cc8ff, 2); glow(2, 1, 9.5, 6, 3, .2, 0xffc987, 2); glow(0, -5.8, 0, 20, .2, 20, 0x6b4a24, 1);
  const g = new THREE.PMREMGenerator(renderer);
  const t = g.fromScene(s, .03).texture; g.dispose(); return t;
}
if (window.Sky) Sky.init(renderer, touch ? 384 : 640);
const room = Room.build(scene, { lowPower: touch });
const shadows = () => { room.refreshShadows(); if (window.Light) Light.refresh(); };
const doneLamp = new Array(CATS.length).fill(false);

// ---------- coins: one stack per floor cell, always taken from the top ----------
const CELL = .3, STEP = .08, NX = HALL.nx, NZ = HALL.nz, X0 = -NX * CELL / 2, Z0 = -NZ * CELL / 2;
const stacks = Array.from({ length: NX * NZ }, () => []);
const PILES = HALL.piles;
const cellAt = (x, z) => {
  const i = Math.floor((x - X0) / CELL), j = Math.floor((z - Z0) / CELL);
  return i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i;
};
// In the halls with several floors every cell belongs to one of them: its coins lie at height base[c]. A height y asks only for what lies on that floor.
const base = new Float32Array(NX * NZ), onFloorOf = (c, y) => !LV || y === undefined || Math.abs(base[c] - y) < .95;
const heightAt = (x, z, y) => { const c = cellAt(x, z); return c < 0 || !onFloorOf(c, y) ? 0 : stacks[c].length * STEP; };
const smoothHeight = (x, z, y) => {
  let s = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) s += heightAt(x + a * CELL, z + b * CELL, y);
  return s / 9;
};
const blocked = (x, z, r, y) => room.colliders.some(b => (y === undefined || b.y0 === undefined || y < b.y1 - .1 && y + 1.2 > b.y0) && x > b.minX - r && x < b.maxX + r && z > b.minZ - r && z < b.maxZ + r);
const PILE_SCALE = 1.5, coins = []; // {x,y,z,type}
for (let j = 0; j < NZ; j++) for (let i = 0; i < NX; i++) {
  const x = X0 + (i + .5) * CELL, z = Z0 + (j + .5) * CELL;
  const chance = rnd(), noise = rnd();
  if (Math.abs(x) > HALF_X - .6 || Math.abs(z) > HALF_Z - .5 || (LV ? kept : kept0)(x, z) || !LV && blocked(x, z, .15)) continue;
  let h = 0, fl = -1;
  if (LV) { // the first pile that covers the cell says which floor it belongs to; elsewhere the dice do
    for (const [px, pz, r, , f] of PILES) if (Math.hypot(x - px, z - pz) < r * 1.13 && LV[f || 0].y(x, z) !== null) { fl = f || 0; break; }
    if (fl < 0) { const l = []; LV.forEach((f, k) => { if (f.loose !== 0 && f.y(x, z) !== null) l.push(k); }); fl = l.length ? l[Math.floor(noise * l.length)] : -1; }
    if (fl < 0) continue; const y = LV[fl].y(x, z); if (blocked(x, z, .15, y) || kept(x, z, y)) continue;
    let edge = false; for (const [a, b] of [[.22, 0], [-.22, 0], [0, .22], [0, -.22]]) { const q = LV[fl].y(x + a, z + b); if (q === null) edge = true; } if (edge) continue; base[j * NX + i] = y;
  }
  for (const [px, pz, r, H, f] of PILES) {
    if (LV && (f || 0) !== fl) continue;
    const d = Math.hypot(x - px, z - pz) * (1 + .13 * Math.sin(Math.atan2(z - pz, x - px) * 3 + px));
    if (d < r) h = Math.max(h, PILE_SCALE * H * Math.pow(1 - d / r, 1.15));
  }
  let n = Math.min(35, Math.round(h / STEP + (h ? noise * .9 : 0))); // a save keeps every heap as one digit
  if (!n && chance < .04 && Math.abs(x) < HALF_X - 1.4 && Math.abs(z) < HALF_Z - 1 && !blocked(x, z, .5, LV ? base[j * NX + i] : undefined) && (LV ? Math.hypot(x - HALL.start[0], z - HALL.start[1]) > 1.3 : Math.hypot(x, z - 8) > 1.3)) n = 1;
  for (let k = 0; k < n; k++) {
    const t = rnd();
    stacks[j * NX + i].push(coins.length);
    coins.push({ x: x + (rnd() - .5) * .13, y: base[j * NX + i] + .03 + k * STEP, z: z + (rnd() - .5) * .13, type: t < .5 ? 0 : t < .78 ? 1 : 2, flat: k === 0 });
  }
}
// In halls 1 to 3 what would lie on the balloon's stage moves beside it: the dice, the number of coins and old saves stay as they were.
const movedFrom = {}; // new cell → old cell
if (PAD) stacks.forEach((s, c) => { if (!s.length) return; const x = X0 + (c % NX + .5) * CELL, z = Z0 + (Math.floor(c / NX) + .5) * CELL; if (!onPad(x, z)) return;
  let best = -1, near = 9; stacks.forEach((q, e) => { const a = X0 + (e % NX + .5) * CELL, b = Z0 + (Math.floor(e / NX) + .5) * CELL, d = Math.hypot(a - x, b - z); if (d < near && !q.length && !onPad(a, b, 2.25) && !kept0(a, b) && !blocked(a, b, .3)) { near = d; best = e; } });
  if (best < 0) return; const dx = (best % NX - c % NX) * CELL, dz = (Math.floor(best / NX) - Math.floor(c / NX)) * CELL; for (const id of s) { coins[id].x += dx; coins[id].z += dz; } stacks[best] = s; stacks[c] = []; movedFrom[best] = c; });
const fullStacks = stacks.map(s => s.slice());
const TOTAL = coins.length;

// One coin shape at several levels of detail: round at the rim, crisp at the edges, with the emblem laid flat on both faces.
function coinShape(seg, pts) {
  const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(...p)).reverse(), seg).toNonIndexed(); g.computeVertexNormals();
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), f = i - i % 3, cx = p.getX(f) + p.getX(f + 1) + p.getX(f + 2), cz = p.getZ(f) + p.getZ(f + 1) + p.getZ(f + 2);
    const ny = n.getY(i), side = Math.sqrt(Math.max(0, 1 - ny * ny)) * Math.sign(n.getX(i) * cx + n.getZ(i) * cz), l = Math.hypot(x, z);
    uv.setXY(i, x / .34 + .5, z / .34 + .5); if (l > .001) n.setXYZ(i, x / l * side, ny, z / l * side);
  }
  return g;
}
const RIM = [[0, .01], [.118, .01], [.13, .026], [.158, .026], [.165, .018], [.165, -.02], [.158, -.026], [0, -.024]];
const coinGeo = coinShape(touch ? 10 : 20, touch ? [[0, .01], [.118, .01], [.13, .026], [.165, .022], [.165, -.024], [0, -.024]] : RIM);
const coinMid = coinShape(touch ? 8 : 12, [[0, .012], [.12, .012], [.13, .025], [.165, .022], [.165, -.024], [0, -.024]]);
const coinArt = AQ ? (() => { const x = new THREE.CanvasTexture(AQ.coin()); x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return { map: x, normalMap: null }; })() : (() => { // a flame inside a ring of beads, drawn as a height map and turned into relief
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.fillStyle = '#777'; g.fillRect(0, 0, N, N); g.translate(N / 2, N / 2);
  g.strokeStyle = '#bbb'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 92, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, 64, 0, 7); g.lineWidth = 3; g.stroke();
  for (let i = 0; i < 28; i++) { g.save(); g.rotate(i / 28 * 6.2832); g.fillStyle = '#ddd'; g.beginPath(); g.arc(0, -78, 5, 0, 7); g.fill(); g.restore(); }
  g.fillStyle = '#eee'; g.beginPath(); g.moveTo(2, -54); g.bezierCurveTo(10, -22, 44, -8, 32, 24); g.bezierCurveTo(24, 48, -24, 48, -33, 22); g.bezierCurveTo(-40, 0, -14, -8, -12, -26); g.bezierCurveTo(-4, -22, 0, -32, 2, -54); g.fill();
  g.fillStyle = '#666'; g.beginPath(); g.moveTo(1, -10); g.bezierCurveTo(8, 6, 20, 14, 13, 27); g.bezierCurveTo(6, 37, -10, 36, -14, 25); g.bezierCurveTo(-18, 12, -2, 8, 1, -10); g.fill();
  const src = g.getImageData(0, 0, N, N).data, H = (x, y) => src[(((y + N) % N) * N + (x + N) % N) * 4];
  const nor = g.createImageData(N, N), col = g.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    const k = (y * N + x) * 4, dx = (H(x - 1, y) - H(x + 1, y)) / 90, dy = (H(x, y + 1) - H(x, y - 1)) / 90, l = 1 / Math.hypot(dx, dy, 1);
    nor.data[k] = (dx * l * .5 + .5) * 255; nor.data[k + 1] = (dy * l * .5 + .5) * 255; nor.data[k + 2] = (l * .5 + .5) * 255; nor.data[k + 3] = 255;
    const v = 185 + (H(x, y) - 119) * .5 - Math.hypot(dx, dy) * 26 + Math.random() * 10; col.data[k] = col.data[k + 1] = col.data[k + 2] = v; col.data[k + 3] = 255;
  }
  const tex = (d, srgb) => { const q = document.createElement('canvas'); q.width = q.height = N; q.getContext('2d').putImageData(d, 0, 0); const x = new THREE.CanvasTexture(q); if (srgb) x.colorSpace = THREE.SRGBColorSpace; x.anisotropy = 4; return x; };
  const map = tex(col, true); if (GO) map.image = GO.coin();
  return { map, normalMap: tex(nor) };
})();
const coinMat = new THREE.MeshStandardMaterial({ map: coinArt.map, normalMap: coinArt.normalMap, metalness: .88, roughness: .27, envMapIntensity: 1.75, side: THREE.DoubleSide }); coinMat.userData.solid = true; coinMat.userData.coin = !!(GO || AQ);
if (PT) { coinMat.map = new THREE.CanvasTexture(PT.coin()); coinMat.map.colorSpace = THREE.SRGBColorSpace; coinMat.map.anisotropy = 4; coinMat.color.setScalar(1.25); if (touch) coinMat.normalMap = null; coinMat.roughness = .45; coinMat.envMapIntensity = 1.2; }
const isLucky = id => id % 151 === 75; // green lucky coins pay extra
const O = new THREE.Object3D(), tint = new THREE.Color();
const mats = new Float32Array(TOTAL * 16), cols = new Float32Array(TOTAL * 3);
coins.forEach((c, i) => {
  const a = c.flat ? .08 : .55;
  O.position.set(c.x, c.y, c.z); O.rotation.set((rnd() - .5) * a, rnd() * 6.28, (rnd() - .5) * a); O.updateMatrix();
  O.matrix.toArray(mats, i * 16); tint.set(isLucky(i) ? AQ ? AQ.LUCKY : 0x2effc4 : COIN_COLOR[c.type]).multiplyScalar(.85 + rnd() * .25).toArray(cols, i * 3);
});
const coinFar = coinShape(7, [[0, .024], [.165, .024], [.165, -.024], [0, -.024]]);
const liteCoins = (touch ? [P1 ? 6 : 5, 8, 10, 16, 4] : [9, 14, 24, 24, 6]).map(n => Lite.coin(n)); // round up close, plain in the distance
// Drawn in square chunks, and only those coins that can be seen: the inside of a pile costs nothing.
const CH = LV ? 18 : 14, CW = Math.ceil(NX / CH), chunks = [], dirty = new Set();
for (let j = 0; j < NZ; j += CH) for (let i = 0; i < NX; i += CH) {
  const cells = []; let n = 0;
  for (let b = j; b < Math.min(NZ, j + CH); b++) for (let a = i; a < Math.min(NX, i + CH); a++) { const c = b * NX + a; if (stacks[c].length) { cells.push(c); n += stacks[c].length; } }
  const m = new THREE.InstancedMesh(coinGeo, coinMat, Math.max(1, n)); m.count = 0; m.receiveShadow = true;
  m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, n) * 3), 3);
  let lo = 0, hi = 0; if (LV && cells.length) { lo = Math.min(...cells.map(c => base[c])); hi = Math.max(...cells.map(c => base[c])); }
  m.boundingSphere = new THREE.Sphere(V(X0 + (i + CH / 2) * CELL, (lo + hi) / 2 + .8, Z0 + (j + CH / 2) * CELL), Math.hypot(CH * CELL * .71, (hi - lo) / 2) + 1);
  scene.add(m); chunks.push({ m, cells });
}
const chunkOf = (i, j) => Math.floor(j / CH) * CW + Math.floor(i / CH);
function touchCell(c) { const i = c % NX, j = (c - i) / NX; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (i + a >= 0 && i + a < NX && j + b >= 0 && j + b < NZ) dirty.add(chunkOf(i + a, j + b)); }
const len = c => stacks[c] ? stacks[c].length : 0;
// What lies under other coins or beside a higher heap sinks into a coloured shade: C[o…] is the colour of coin q in a stack of h in cell c.
const ROUND = [-1, 1, -NX, NX, -NX - 1, -NX + 1, NX - 1, NX + 1];
function sink(C, o, c, h, q) {
  const nb = (len(c - 1) + len(c + 1) + len(c - NX) + len(c + NX)) / 4; let r, g, b;
  if (GO) { const k = 1 / (1 + .2 * (h - 1 - q) + .26 * Math.max(0, nb - q - 1)) * (nb > 1 ? .8 + .2 * Math.min(1, q / 7) : 1); r = k ** .5; g = k ** .85; b = k ** 1.15; }
  else if (AQ) { const deep = (h * 2 + nb * 4 + len(c - NX - 1) + len(c - NX + 1) + len(c + NX - 1) + len(c + NX + 1)) / 10, k = Math.min(1, Math.max(0, deep - q - 1) / 6); r = 1 - .38 * k; g = 1 - .56 * k; b = 1 - .5 * k; }
  else if (!PT) { // as they always were: deeper means darker, in a warm brown; every higher heap among the eight around takes some light (less on computers, which have the screen's own shade on top)
    let up = 0; for (const e of ROUND) { const d = len(c + e) - q - 1; if (d > 0) up += d < 8 ? d : 8; }
    const k = Math.min(1, up / 22 + (h - 1 - q) * .07), f = 1 - (touch ? .27 : .24) * k * (1.6 - .6 * k); r = f ** .8; g = f; b = f ** 1.1; }
  else { const f = 1 / (1 + .3 * (Math.max(0, h - 1 - q) * .9 + Math.max(0, nb - q - .5) * .55)); r = f ** .8; g = f ** 1.25; b = f ** .95; }
  C[o] *= r; C[o + 1] *= g; C[o + 2] *= b;
}
function redrawChunks() {
  for (const k of dirty) {
    const { m, cells } = chunks[k], M = m.instanceMatrix.array, C = m.instanceColor.array; let n = 0;
    for (const c of cells) {
      const s = stacks[c]; if (!s.length) continue;
      const from = Math.max(0, Math.min(s.length - 2, Math.min(len(c - 1), len(c + 1), len(c - NX), len(c + NX)) - 1));
      for (let q = from; q < s.length; q++, n++) { const id = s[q]; for (let e = 0; e < 16; e++) M[n * 16 + e] = mats[id * 16 + e]; C[n * 3] = cols[id * 3]; C[n * 3 + 1] = cols[id * 3 + 1]; C[n * 3 + 2] = cols[id * 3 + 2]; sink(C, n * 3, c, s.length, q); }
    }
    m.count = n; m.visible = n > 0; for (const [a, w] of [[m.instanceMatrix, 16], [m.instanceColor, 3]]) { a.clearUpdateRanges(); a.addUpdateRange(0, Math.max(1, n) * w); a.needsUpdate = true; } // send only what is in use
  }
  dirty.clear();
}

// Soft contact shadows on the floor, one texel per cell, around every pile and relic.
const shadeData = new Uint8Array(NX * NZ * 4), shadeTex = new THREE.DataTexture(shadeData, NX, NZ);
{ const c = GO ? [6, 10, 3] : AQ ? [34, 13, 10] : PT ? [12, 4, 46] : [0, 0, 0]; for (let i = 0; i < shadeData.length; i += 4) for (let e = 0; e < 3; e++) shadeData[i + e] = c[e]; } // a painted shadow has a colour
shadeTex.magFilter = shadeTex.minFilter = THREE.LinearFilter;
{
  const m = new THREE.Mesh(new THREE.PlaneGeometry(NX * CELL, NZ * CELL).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: shadeTex, transparent: true, depthWrite: false, polygonOffset: !AQ && !PT, polygonOffsetFactor: GO ? -1 : -2, polygonOffsetUnits: GO ? -3 : 0, toneMapped: !AQ }));
  m.position.y = PT ? .016 : .014; m.renderOrder = 1; if (!LV) scene.add(m);
}
// Painted looks: besides the wide soft shade a small dark one right under each loose coin, the rim of a pile and every relic on the ground. One draw call.
const SPOTS = 1800, spots = PAINTED || LV ? AQ ? AQ.blobs(THREE, SPOTS) : (() => {
  const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = GO ? g.createRadialGradient(32, 32, 0, 32, 32, 32) : g.createRadialGradient(32, 32, 4, 32, 32, 31);
  (GO ? [[0, .66], [.42, .5], [.72, .17], [1, 0]] : [[0, .92], [.52, .74], [1, 0]]).forEach(q => r.addColorStop(q[0], `rgba(255,255,255,${q[1]})`)); g.fillStyle = r; g.fillRect(0, 0, 64, 64);
  const m = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, fog: !PT, polygonOffset: !!GO, polygonOffsetFactor: -1, polygonOffsetUnits: -4 }), SPOTS);
  if (GO) { m.material.color.setRGB(.022, .03, .01); m.material.opacity = P1 ? 1 : .85; } else if (!PT) { m.material.color.setRGB(...(HALL.lite ? HALL.lite.low : [.5, .4, .5]).map(v => v * v * v * .3)); m.material.opacity = .5; } else { m.material.color.set(P1 ? 0x1c0e44 : 0x3a2a63); m.material.opacity = P1 ? 1 : .62; } m.frustumCulled = false; m.renderOrder = GO ? 1.5 : 4; return m;
})() : null;
if (spots) { spots.count = 0; scene.add(spots); }
function redrawSpots() {
  const M = spots.instanceMatrix.array, side = c => Math.min(len(c - 1), len(c + 1), len(c - NX), len(c + NX)); let n = 0;
  const put = (x, y, z, a, b) => { if (n >= SPOTS) return; M.fill(0, n * 16, n * 16 + 16); M[n * 16] = a; M[n * 16 + 5] = 1; M[n * 16 + 10] = b; M[n * 16 + 12] = x; M[n * 16 + 13] = y + .018; M[n * 16 + 14] = z; M[n * 16 + 15] = 1; n++; };
  for (const q of relics) if (q.where === 'floor' && q.pos.y - (LV ? q.base || 0 : 0) < .25) { const y = LV ? q.base || 0 : 0; GO ? put(q.pos.x + .1, y, q.pos.z - .02, 1.05, .8) : AQ ? put(q.pos.x + .1, y, q.pos.z + .03, 1.15, .95) : PT ? put(q.pos.x + .11, y, q.pos.z - .05, 1.12, .95) : put(q.pos.x, y, q.pos.z, 1.05, .95); }
  for (let c = NX; c < stacks.length - NX; c++) { const l = stacks[c].length; if (!l) continue; const q = coins[stacks[c][0]], y = LV ? base[c] : 0;
    if (GO) { if (side(c) < 1) put(q.x + .05, y, q.z - .01, .56, .46); }
    else if (AQ) { if (l < 3 || side(c) === 0) { const h = Math.min(l, 5) * .035; put(q.x + .05 + h, y, q.z + .02 + h * .3, .52 + h * 2, .48); } }
    else if (l < 4 && len(c - 1) + len(c + 1) + len(c - NX) + len(c + NX) < 12) PT ? put(q.x + .07, y, q.z - .03, .73, .62) : put(q.x, y, q.z, .54, .52); }
  spots.count = n; spots.instanceMatrix.clearUpdateRanges(); spots.instanceMatrix.addUpdateRange(0, Math.max(1, n) * 16); spots.instanceMatrix.needsUpdate = true;
}
function redrawShade() {
  if (spots) redrawSpots(); if (LV) return;
  const near = new Float32Array(NX * NZ);
  for (let c = 0; c < near.length; c++) near[c] = GO ? stacks[c].length && 1.6 + Math.min(4, stacks[c].length) * .6 : Math.min(4, stacks[c].length);
  for (const q of relics) if (q.where === 'floor' && q.pos.y < .2) { const c = cellAt(q.pos.x, q.pos.z); if (c >= 0) near[c] = 4; }
  for (let j = 1; j < NZ - 1; j++) for (let i = 1; i < NX - 1; i++) {
    const c = j * NX + i; let v = 0; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) v += near[(j + b) * NX + i + a];
    if (GO) v = (v + (i > 1 ? .5 * (near[c - 1] + near[c] + near[c - 2]) + near[c] * 4 : 0)) * 10; // longer on the side away from the sun
    else if (AQ) { let far = 0; for (let k = 1; k < 8 && i - k >= 0; k++) far = Math.max(far, Math.min(1, (stacks[c - k].length * STEP - k * CELL * .42) * 2.5) * (1 - k / 9)); v = (v + far * 9) * 8 + (near[c] ? 104 : 0); } // the piles throw a long shadow
    else v *= 9;
    shadeData[((NZ - 1 - j) * NX + i) * 4 + 3] = Math.min(GO || AQ ? 178 : 170, v); // image rows run the other way
  }
  shadeTex.needsUpdate = true;
}

// Coins in the air: from the pile into the bag, or from the bag into a chest.
const FLY = 140, fly = [], flyMesh = new THREE.InstancedMesh(coinMid, coinMat, FLY);
flyMesh.frustumCulled = false; flyMesh.count = 0;
flyMesh.setColorAt(0, tint); scene.add(flyMesh);
function launch(from, to, type, time, delay = 0) { if (fly.length < FLY) fly.push({ from: from.clone(), to, type, t: -delay, time }); }

// ---------- relics ----------
const clearAt = (x, z, y) => [[.4, 0], [-.4, 0], [0, .4], [0, -.4]].filter(([a, b]) => { const h = HALL.ground(x + a, z + b, y); return h !== null && Math.abs(h - y) < .5; }).length; // how many sides are free floor
const SLOT = k => V([-1.05, 0, 1.05][k % 3], k < 3 ? 1.85 : .75, .05);
const count = CATS.map(() => 0);
const relics = REL.map((data, n) => {
  const outer = new THREE.Group(), model = data.build();
  model.traverse(m => { if (m.isMesh) m.castShadow = true; });
  outer.add(model);
  const slot = count[data.cat]++;
  return { data, outer, model, slot, n, where: 'floor', home: V(), pos: V(), base: 0, spin: rnd() * 6.28, lean: (rnd() - .5) * .9, move: null };
});
{ // 44 buried in piles, 16 lying about; the order is mixed so that no pile holds one category
  const order = relics.slice(); for (let i = order.length - 1; i; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const used = [], deep = LV ? Math.round(relics.length * .75) : HALL.deep, highN = LV ? Math.round(deep * .33) : HALL.high; let by = 0;
  order.forEach((r, i) => {
    let x, z, y, tries = 0;
    do {
      if (i < deep) {
        const [px, pz, R, , f] = PILES[i % PILES.length], a = rnd() * 6.28, d = Math.sqrt(rnd()) * R * .72;
        x = px + Math.cos(a) * d; z = pz + Math.sin(a) * d; if (LV) by = LV[f || 0].y(x, z); y = smoothHeight(x, z, LV ? by : undefined) * (i < highN ? .85 : rnd() * .6);
      } else { x = (rnd() - .5) * (HALF_X * 2 - 5); z = (rnd() - .5) * (HALF_Z * 2 - 6); y = 0; if (LV) { const f = LV[Math.floor(rnd() * LV.length)]; by = f.loose === 0 ? null : f.y(x, z); } }
    } while (++tries < (LV ? 3000 : 300) && (LV && (by === null || clearAt(x, z, by) < 4) || (LV ? kept : kept0)(x, z, by) || blocked(x, z, .45, LV ? by : undefined) || (LV ? Math.hypot(x - HALL.start[0], z - HALL.start[1]) : Math.hypot(x, z - 8)) < 1.4 || used.some(u => Math.hypot(u[0] - x, u[1] - z) < .8) || (i >= deep && smoothHeight(x, z, LV ? by : undefined) > .15)));
    if (LV && by === null) { const q = PILES[0]; x = q[0]; z = q[1]; by = LV[q[4] || 0].y(x, z); } r.base = by || 0; used.push([x, z]); if (PAD) [x, z] = offPad(x, z); r.home.set(x, (by || 0) + y, z); r.homeBase = r.base;
  });
}

if (PAD && room.balloon) room.balloon.settle(); // only now may its mast stand in the way: coins and relics have been laid out

// ---------- state and saving ----------
const S = { bag: [0, 0, 0], given: [0, 0, 0], time: 0, won: false, held: [], left: TOTAL,
  scales: 0, wage: 0, spent: 0, extra: 0, mood: 3, skills: [], items: {}, hat: '', carpet: 0, flags: {}, quests: {}, once: {}, pos: {}, ach: {}, haul: 0, lucky: 0, jobs: 0, drops: 0, job: {}, gifts: {}, dream: 0, zest: 0, webs: {}, birds: 0, past: 0, round: 0, rooms: {}, chores: {}, can: 0, decor: {}, tea: 0, magnet: 0, cheese: 0, deal: {}, best: 1, bubbles: 0, look: PART.look, stars: {}, starbits: {}, starbest: {}, starset: {} };
const Star = window.Stars || { run: false, frozen: false, slip: 0, pace: 1, glide: false, plats: [], init() { }, step() { }, aim() { }, use() { }, press() { }, key: () => false }, Prize = window.StarPrize || { boarding: false, waiting: false, has: () => false, waits: {}, init() { }, dress() { }, mend: q => q, ready() { }, lasso() { }, board() { }, shower() { }, closing() { }, rank() { }, total: () => 0, sumLine: () => '' }; // what the stars bring
const goldOpen = () => PART.full && S.skills.filter(id => SKILL[id].sky === 1).length >= 8, skyOpen = () => PART.full && S.skills.filter(id => !SKILL[id].sky).length >= 8; // the tree above the clouds
const CHORE = HALL.chore || (P2 ? { src: 'Szökőkút', fill: 'Megtöltöm a kannát ({0}/{1})', full: 'Tele a kanna: {0} virágra elég.', name: 'Szomjas virág', verb: 'Meglocsolom', none: 'Üres a kanna', noneToast: 'Üres a kanna. Merítsd meg a szökőkútnál!', done: 'Kivirágzott! {0}/{1}', all: 'Az egész kert virágzik.', tag: 'Kanna: {0}', a: 'Merít', b: 'Locsol' }
  : { src: 'Nagy távcső', fill: 'Csillagport gyűjtök ({0}/{1})', full: 'Csillagpor a zsebedben: {0} csillagra elég.', name: 'Alvó csillag', verb: 'Meggyújtom', none: 'Nincs csillagporod', noneToast: 'Elfogyott a csillagpor. A nagy távcsőnél találsz.', done: 'Ragyog! {0}/{1}', all: 'Minden csillag ég.', tag: 'Csillagpor: {0}', a: 'Merít', b: 'Gyújt' });
const cans = () => own('can2') ? 12 : 6, tended = () => Object.keys(S.chores).length;
let elsewhere = 0, shelvesElsewhere = 0; // what the other hall has already earned
const sum = a => a[0] + a[1] + a[2];
const given = () => sum(S.given), bagged = () => sum(S.bag);
const has = id => S.skills.includes(id), own = id => S.items[id] || 0, gear = k => { let n = 0; for (const h of ALLHALLS) if (own('l' + h + k)) n++; return n; }; // bags (d) and hands (e) of every hall
const placedCount = () => relics.filter(r => r.where === 'shelf').length, shelfCount = () => doneLamp.filter(Boolean).length;
const capacity = () => Math.round(((own('bag6') ? 450 : own('bag5') ? 300 : own('bag4') ? 200 : own('bag3') ? 100 : own('bag2') ? 55 : own('bag1') ? 28 : 12) + (has('g3') ? 20 : 0)) * (has('g6') ? 1.25 : 1) * (1 + .07 * gear('d')));
const reach = () => .42 + (power[1] > 0 ? .3 : 0) + (has('g2') ? .24 : 0) + (has('g4') ? .24 : 0) + (own('shovel2') ? .2 : 0);
const rate = () => !has('g1') ? 2.6 : 4 * (has('g4') ? 1.5 : 1) * (own('shovel1') ? 1.12 : 1) * (own('shovel2') ? 1.12 : 1) * (own('shovel3') ? 1.2 : 1) * (own('shovel4') ? 1.2 : 1) * (S.tea > 0 ? 1.5 : 1) * (1 + (has('g7') ? .9 : .5) * Math.min(1, swing / (has('g7') ? 1.2 : 2.5))); // grabs a second while holding: quicker than tapping, and it gathers pace
const power = [0, 0, 0, 0, 0, 0]; // the bubbles caught: seconds left of wing, big hand, gold, magnet, lamp, clock
const grab = () => (power[1] > 0 ? 3 : 1) * handful(), handful = () => ((own('grab5') ? 8 : own('grab4') ? 6 : own('grab3') ? 4 : own('grab2') ? 3 : own('grab1') ? 2 : 1) + (has('y4') ? 2 : 0)) * (1 + .04 * gear('e')); // coins in one grab, not always a whole number
let crumb = 0; const whole = n => { crumb += n; const k = Math.floor(crumb + 1e-6); crumb -= k; return k; }; // what is left of a coin counts at the next grab
// Coins a second while holding. In the far halls the growth is damped: every better tool still helps, but a full kit does not empty the place in five minutes.
const PACE = PART.n < 9 ? 30 : 13, flow = () => { const v = rate() * grab(); return LV && v > PACE ? Math.sqrt(PACE * v) : v; };
const range = () => (has('v4') ? 7 : 4.3) + (has('y1') ? 3 : 0);
const hands = () => (has('v3') ? 3 : 1) + (own('belt') ? 2 : 0) + (own('belt2') ? 2 : 0) + (has('w2') ? 3 : 0), pace = () => (power[0] > 0 ? 1.3 : 1) * (has('w1') ? 1.1 : 1) * Math.min(9.5, (has('v1') ? 7 : 4.2) * (has('v7') ? 1.15 : 1) * (own('boots1') ? 1.08 : 1) * (own('boots2') ? 1.08 : 1) * (S.tea > 0 ? 1.15 : 1)); // metres a second
const charm = () => (S.zest > 0 ? 2 : 1) * (power[5] > 0 ? 2 : 1) * (has('b7') ? 1.5 : 1) * (own('clock') ? 1.25 : 1) * (own('clock2') ? 1.12 : 1) * (own('clock3') ? 1.12 : 1); // how fast the spells recharge
// What a skill changes, in numbers: [text, value]. The tree shows it as "before → after".
const EFFECT = { g2: ['Marok: {0} → {1} méter', () => reach() * 2], g3: ['Zsák: {0} → {1} érme', capacity], g4: ['Gyűjtés: {0} → {1} érme másodpercenként', flow], g6: ['Zsák: {0} → {1} érme', capacity], v1: ['Tempó: {0} → {1} méter másodpercenként', pace], v3: ['Kézben: {0} → {1} ereklye', hands],
  v4: ['Elérés: {0} → {1} méter', range], v7: ['Tempó: {0} → {1} méter másodpercenként', pace], b3: ['Száz érme bére: {0} → {1} pikkely', () => wageOf(100)], d1: ['Száz érme bére: {0} → {1} pikkely', () => wageOf(100)], b7: ['Érmeidézés: {0} → {1} másodperc', () => 12 / charm()], y1: ['Elérés: {0} → {1} méter', range], y4: ['Gyűjtés: {0} → {1} érme másodpercenként', flow], w1: ['Tempó: {0} → {1} méter másodpercenként', pace], w2: ['Kézben: {0} → {1} ereklye', hands] };
function effect(id) {
  const e = EFFECT[id]; if (!e || has(id)) return ''; const a = e[1](); S.skills.push(id); const b = e[1](); S.skills.pop();
  const f = v => v.toLocaleString(L.lang, { maximumFractionDigits: 1 }); return f(a) === f(b) ? '' : t(e[0], f(a), f(b));
}
// In the free hall of the app the pay is modest and the shop is dearer: the gifts for a video are worth asking for. The hall can be finished without a single one.
const lean = () => !!(N && N.showAd && P1 && !shopNews.supporter), giftScales = () => Math.round((60 + level() * 15) / 10) * 10;
// Experience and points always follow from what has been tidied, so they cannot drift apart from the save.
const xpHere = () => given() + placedCount() * 40, xp = () => S.past + elsewhere + xpHere();
const xpFor = n => n === 2 ? 45 : 70 * (n - 1) + 62 * (n - 1) * (n - 2); // total needed for level n
const level = () => { let n = 1; while (xp() >= xpFor(n + 1)) n++; return n; };
const points = () => Math.max(0, level() - 1 + shelfCount() + shelvesElsewhere + S.extra - S.skills.reduce((a, id) => a + SKILL[id].cost, 0));
const typeTotal = [0, 0, 0]; coins.forEach(c => typeTotal[c.type]++);

const KEEP = ['scales', 'wage', 'spent', 'extra', 'mood', 'skills', 'items', 'hat', 'carpet', 'flags', 'quests', 'once', 'pos', 'ach', 'lucky', 'jobs', 'drops', 'job', 'gifts', 'dream', 'zest', 'webs', 'birds', 'past', 'round', 'rooms', 'chores', 'can', 'decor', 'tea', 'magnet', 'cheese', 'deal', 'best', 'bubbles', 'look', 'haul', 'stars', 'starbits', 'starbest', 'starset'];
const DIGIT = Array.from({ length: 36 }, (_, i) => i.toString(36)); // no pile is higher than 35 coins
const snapshot = () => { const d = { v: 2, part: PART.n, stacks: stacks.map(s => DIGIT[s.length]).join(''), bag: S.bag, time: Math.round(S.time), won: S.won,
  total: TOTAL, placed: relics.filter(r => r.where === 'shelf').map(r => r.data.id) }; KEEP.forEach(k => d[k] = S[k]);
  if (S.held.length && LV) { d.pos = { ...S.pos }; const p = footing(), [x, z] = beside(p.x, p.z, ride ? p.y : floorHere); for (const r of S.held) d.pos[r.data.id] = [+x.toFixed(2), +z.toFixed(2), +p.y.toFixed(2)]; }
  else if (S.held.length) { d.pos = { ...S.pos }; const z = clamp(player.z, -HALF_Z + 4.5, HALF_Z - 4.5); for (const r of S.held) d.pos[r.data.id] = [+player.x.toFixed(2), +(kept0(player.x, player.z) || Math.abs(player.z) > HALF_Z ? z : player.z).toFixed(2)]; }
  return d; };
const save = () => { if (resetting) return; if (sum(slid)) landSlide(); const d = JSON.stringify(snapshot()); try { localStorage.setItem(KEY, d); } catch (e) { } if (N) N.save(d); };
const stored = () => { const l = []; if (N) try { l.push(JSON.parse(N.load())); } catch (e) { } for (const k of [KEY, OLD]) try { l.push(JSON.parse(localStorage.getItem(k))); } catch (e) { } return l.find(d => d && d.v) || l.find(d => d) || null; }; // the first whole one, as in part.js
// The hall with n coins taken off the top of its piles.
function without(n) { const h = fullStacks.map(s => s.length); for (let k = 40; k-- && n > 0;) for (let c = 0; c < h.length && n > 0; c++) if (h[c] > k) { h[c]--; n--; } return h.map(x => x.toString(36)).join(''); }
const onFloorIn = s => typeof s === 'string' ? [...s].reduce((a, c) => a + (parseInt(c, 36) || 0), 0) : 0;
// A damaged save must not stop the game: what can be read stays, the rest begins anew.
function mend(d) {
  if (!d || d.v !== 2) return null; const q = { ...d }, box = x => !!x && typeof x === 'object' && !Array.isArray(x);
  for (const k of KEEP) { const a = S[k], b = q[k]; if (b === null || typeof b !== typeof a || Array.isArray(b) !== Array.isArray(a) || typeof b === 'number' && !(b >= 0)) delete q[k]; }
  if (!Array.isArray(q.placed)) q.placed = []; if (!Array.isArray(q.bag)) q.bag = [0, 0, 0]; if (typeof q.stacks !== 'string') q.stacks = '';
  Prize.mend(q); if (q.pos) q.pos = Object.fromEntries(Object.entries(q.pos).filter(([, p]) => Array.isArray(p) && p.length > 1 && p.every(Number.isFinite)));
  if (q.job && q.job.kind && !(/^(relic|coin[012])$/.test(q.job.kind) && q.job.n > 0 && q.job.got >= 0 && q.job.pay >= 0)) q.job = {};
  if (q.rooms) q.rooms = Object.fromEntries(Object.entries(q.rooms).filter(([, r]) => box(r)).map(([n, r]) => [n, { ...r, xp: +r.xp || 0, shelves: +r.shelves || 0 }]));
  if (q.stacks && q.stacks.length !== stacks.length) { const all = q.total > 0 ? q.total : TOTAL; q.stacks = without(Math.round(clamp(1 - onFloorIn(q.stacks) / all, 0, 1) * TOTAL)); q.total = TOTAL; } // the floor plan has changed: as large a part of it stays tidy
  return q;
}
// A save from the first, smaller hall: the relics stay on their shelves and as many coins count as delivered.
function fromOld(d) {
  let n = (d.given || []).reduce((a, b) => a + (b | 0), 0) + (d.bag || []).reduce((a, b) => a + (b | 0), 0);
  const coinsBack = n;
  return { v: 2, stacks: without(n), bag: [0, 0, 0], time: d.time, won: false, placed: d.placed || [], scales: Math.round(coinsBack * .1 + (d.placed || []).length * 10), old: true };
}
function setup(d) {
  if (d && d.v === 1) d = fromOld(d);
  d = mend(d);
  const fresh = d && d.stacks === ''; // the first step into a hall
  if (d) KEEP.forEach(k => { if (d[k] !== undefined && typeof d[k] === typeof S[k]) S[k] = d[k]; });
  S.skills = S.skills.filter(id => SKILL[id]); if (!S.flags.arany14) { S.flags.arany14 = 1; for (const id of S.skills) S.extra += SKILL[id].cost - (PAID[id] || SKILL[id].cost); } elsewhere = shelvesElsewhere = 0; for (const k in S.rooms) { elsewhere += S.rooms[k].xp || 0; shelvesElsewhere += S.rooms[k].shelves || 0; }
  const grown = d && !d.old && !fresh ? TOTAL / (d.total || 10876) : 1; // saves from before the piles grew
  S.left = 0; const onFloor = [0, 0, 0];
  fullStacks.forEach((full, c) => {
    const n = d && !fresh ? Math.min(full.length, Math.round((parseInt(d.stacks[c], 36) || movedFrom[c] !== undefined && parseInt(d.stacks[movedFrom[c]], 36) || 0) * grown)) : full.length;
    stacks[c] = full.slice(0, n); S.left += n; for (let k = 0; k < n; k++) onFloor[coins[full[k]].type]++;
  });
  chunks.forEach((_, i) => dirty.add(i));
  // Whatever is neither on the floor nor in the bag has been delivered: the sums always add up.
  S.bag = [0, 1, 2].map(t => d ? clamp(d.bag[t] | 0, 0, typeTotal[t] - onFloor[t]) : 0);
  S.given = [0, 1, 2].map(t => typeTotal[t] - onFloor[t] - S.bag[t]);
  S.time = d ? +d.time || 0 : 0; S.won = !!(d && d.won); S.held = [];
  for (const r of relics) {
    r.move = null;
    if (d && d.placed.includes(r.data.id)) toShelf(r); else { r.where = 'floor'; const q = S.pos[r.data.id], h = S.round ? relics[(r.n * 7 + S.round * 13) % relics.length] : r; if (q) lay(r, ...offPad(q[0], q[1]), q[2]); else { r.pos.copy(h.home); r.base = h.homeBase || 0; } settle(r, true); }
  }
  webs.load(S.webs); if (chores) chores.load(S.chores); for (const i of DECOR) decor.set(i.id, !!(own(i.id) && S.decor[i.id]));
  CATS.forEach((_, i) => { if (shelfFull(i)) { doneLamp[i] = true; room.setShelfDone(i); } });
  room.dragon.setMode(S.won ? 'awake' : 'sleep'); if (S.hat) room.dragon.setHat(S.hat); Prize.dress(); if (S.carpet) room.setCarpet(S.carpet);
  if (N && N.showAd) supporterNow(shopNews.supporter);
  earned = {}; for (const n of ALLHALLS) { const q = S.rooms[n]; if (S.ach[WON[n]] || q && n !== PART.n && (q.won || n > 2 && tidyIn(q) >= .5)) earned[n + 1] = 1; }
  growTree(); syncMice(); lastLevel = level();
  if (S.won) { S.flags.ajto = 1; if (P1) { room.aside(true, true); npcAside(); }}
  if (P2 && !P3 && PART.tower && room.balloon && S.flags.torony) room.balloon.show(true, true); // it has landed before
  fillChests(); if (LV) { player.set(HALL.start[0], HALL.start[2], HALL.start[1]); yaw = HALL.start[3] || 0; pitch = HALL.startPitch || -.08; } else { player.set(0, room.stepAt(0, START_Z), START_Z); yaw = 0; pitch = HALL.startPitch; } shadows(); refresh();
  return !!(d && d.old);
}
const shelfFull = i => relics.every(r => r.data.cat !== i || r.where === 'shelf');
const growTree = () => room.tree.setGrowth(S.skills.length / ALL);
let lastLevel = 1;
function toShelf(r) {
  const g = room.shelves[r.data.cat];
  g.updateWorldMatrix(true, false);
  r.where = 'shelf'; r.outer.position.copy(SLOT(r.slot)).applyMatrix4(g.matrixWorld);
  scene.attach(r.outer); r.outer.quaternion.copy(g.quaternion); r.outer.scale.setScalar(1); r.model.rotation.set(0, 0, 0);
}
function lay(r, x, z, y = 0) {
  let b = LV ? HALL.ground(x, z, y) : 0; if (LV && (b === null || y - b > .3)) { const X = x, Z = z; for (const [a, c] of [[.02, 0], [-.02, 0], [0, .02], [0, -.02]]) { const h = HALL.ground(X + a, Z + c, y); if (h !== null && (b === null || h > b + .3)) { b = h; x = X + a; z = Z + c; } } } // the save rounds to centimetres: at the brim of a floor that must not push it over
  if (b === null) { r.pos.copy(r.home); r.base = r.homeBase; } else { r.base = b; r.pos.set(x, b + 9, z); }
}
function settle(r, now) { // a relic sinks as the coins below it disappear
  const s = Math.min(r.pos.y, r.base + smoothHeight(r.pos.x, r.pos.z, LV ? r.base : undefined)); r.pos.y = s;
  if (now) {
    scene.add(r.outer); r.outer.position.copy(r.pos); r.outer.rotation.set(0, r.spin, 0); r.outer.scale.setScalar(1);
    r.model.rotation.set(r.lean * .5, 0, r.lean);
  }
}
const fillChests = () => room.chests.forEach((c, i) => c.setFill(S.given[i] / typeTotal[i]));

// ---------- player ----------
const player = V(0, 0, 8), vel = V(); let yaw = 0, pitch = -.08, vy = 0, air = 0, eye = 1.6, bob = 0, stride = 0, dropFrom = -1e9;
const keys = {}; let acting = false, pressed = false, mode = 'menu', locked = false, sens = 1;
const stick = { id: null, x0: 0, y0: 0, x: 0, y: 0 };
let tap = null, tapped = null, lookId = null, bigId = null; // fingers: a short touch without dragging acts on whatever was touched
function letGo() { // whatever is still held when the hall is left for a menu is let go: its end may never be heard of
  acting = pressed = holdJump = false; stick.id = lookId = bigId = tap = tapped = null; stick.x = stick.y = 0; $('stick').hidden = true; for (const k in keys) keys[k] = false;
}

function movePlayer(dt) {
  let mx = (keys.KeyD ? 1 : 0) - (keys.KeyA ? 1 : 0) + stick.x, mz = (keys.KeyS || keys.ArrowDown ? 1 : 0) - (keys.KeyW || keys.ArrowUp ? 1 : 0) + stick.y;
  yaw += ((keys.ArrowLeft ? 1 : 0) - (keys.ArrowRight ? 1 : 0)) * dt * 2;
  if (Star.frozen) mx = mz = 0;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  const ground = smoothHeight(player.x, player.z, level0()), gate = room.gate;
  const speed = Star.pace * (!has('v1') || touch || Star.run || keys.ShiftLeft || keys.ShiftRight ? pace() : pace() * .6) * (Prize.boarding ? 1.6 : ground > .25 && !has('v2') ? .72 : 1);
  const s = Math.sin(yaw), c = Math.cos(yaw), k = 1 - Math.exp(-dt * (Star.slip || 12));
  vel.x += ((mx * c + mz * s) * speed - vel.x) * k; vel.z += ((mz * c - mx * s) * speed - vel.z) * k;
  if (LV) return walkFloors(dt);
  player.x = clamp(player.x + vel.x * dt, -HALF_X + .4, HALF_X - .4); player.z += vel.z * dt;
  { const out = Math.abs(player.z) - Math.abs(gate.z) + .4, side = player.z * gate.z > 0, through = gate.isOpen && side && (inDoor || Math.abs(player.x) < gate.half); inDoor = out > 0 && through; // the doorway and the passage behind it
    if (out > 0 && through) { player.x = clamp(player.x, -gate.half, gate.half); player.z = clamp(player.z, Math.min(gate.end, 0) || -HALF_Z, Math.max(gate.end, 0) || HALF_Z); if (Math.abs(player.z) > Math.abs(gate.end) - .15) walkedOut = true; }
    else player.z = clamp(player.z, -HALF_Z + .4, HALF_Z - .4); }
  for (const b of room.colliders) { // push out along the shallowest side
    const R = .34, a = player.x - b.minX + R, e = b.maxX + R - player.x, f = player.z - b.minZ + R, h = b.maxZ + R - player.z;
    if (a <= 0 || e <= 0 || f <= 0 || h <= 0) continue;
    const m = Math.min(a, e, f, h);
    if (m === a) player.x -= a; else if (m === e) player.x += e; else if (m === f) player.z -= f; else player.z += h;
  }
  if (air > 0 || vy > 0) { vy -= 14 * dt; if ((has('x1') || power[0] > 0 || Star.glide) && holdJump && vy < -1.6) vy = -1.6; air = Math.max(0, air + vy * dt); if (!air) { landed(-vy); vy = second = 0; } }
  player.y += (ground + room.stepAt(player.x, player.z) - player.y) * (1 - Math.exp(-dt * 9));
  const v = Math.hypot(vel.x, vel.z);
  if (!air) { bob += v * dt * 2.1; stride += v * dt; if (stride > 1.7) { stride = 0; if (!Prize.boarding) Sfx.step(ground > .04); } }
  eye = 1.6 + (calm ? 0 : Math.sin(bob * 2) * .018 * Math.min(1, v / 3));
  camera.position.set(player.x, player.y + air + eye, player.z);
  camera.rotation.set(pitch, yaw, 0);
}
// Several floors: one may step up or down a little, and jump down as far as one likes; where there is no floor at all, there is no way.
let feet = 0, floorHere = 0, sunk = 0, flap = false; // feet: height of the soles; floorHere: the bare floor under them
function walkFloors(dt) {
  const ox = player.x, oz = player.z; if (air <= 0 && vy <= 0) feet = player.y; const up = air > 0 || vy > 0;
  const try1 = (x, z) => { const h = HALL.ground(x, z, feet); if (h === null || !up && h < floorHere - .75) return null; if (up) { const roof = HALL.above(x, z, feet); if (roof !== null && roof < feet + 1.7) return null; } return h; }; // in the air the edge of a gallery is a wall until the feet are high enough
  let x = ox + vel.x * dt, z = oz + vel.z * dt;
  if (try1(x, z) === null) { if (try1(x, oz) !== null) z = oz; else if (try1(ox, z) !== null) x = ox; else { x = ox; z = oz; } }
  const most = Math.hypot(vel.x, vel.z) * dt + dt * 5; // whoever lands in the middle of a chest slides off it instead of being thrown aside
  for (const b of room.colliders) {
    if (b.y0 !== undefined && (feet > b.y1 - .12 || feet + 1.6 < b.y0)) continue; const R = .32;
    if (b.r) { const dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), m = Math.min(b.r + R, d + most); if (d < b.r + R && d > .001) { x = b.x + dx / d * m; z = b.z + dz / d * m; } continue; }
    const a = x - b.minX + R, e = b.maxX + R - x, f = z - b.minZ + R, h = b.maxZ + R - z; if (a <= 0 || e <= 0 || f <= 0 || h <= 0) continue;
    let m = Math.min(a, e, f, h); // out by the shortest way that has a floor: behind a shelf there is only the wall
    if (try1(m === a ? x - a : m === e ? x + e : x, m === a || m === e ? z : m === f ? z - f : z + h) === null) { const w = [[a, x - a, z], [e, x + e, z], [f, x, z - f], [h, x, z + h]].filter(q => try1(q[1], q[2]) !== null).sort((p, q) => p[0] - q[0])[0]; if (w) m = w[0]; }
    const s = Math.min(m, most); if (m === a) x -= s; else if (m === e) x += s; else if (m === f) z -= s; else z += s;
  }
  let h = try1(x, z); if (h === null) { x = ox; z = oz; h = HALL.ground(x, z, feet); if (h === null) h = floorHere; if (!up && (wedged += dt) > .4) { wedged = 0; if (unstick()) return; } } else wedged = 0; player.x = x; player.z = z; floorHere = h;
  const top = h + smoothHeight(x, z, h);
  if (up) {
    vy -= 14 * dt; if ((has('x1') || power[0] > 0 || Star.glide) && holdJump && vy < -1.6) vy = -1.6; feet += vy * dt; const roof = HALL.above(x, z, feet - .4); if (vy > 0 && roof !== null && feet + 1.75 > roof) { feet = Math.max(top, roof - 1.75); vy = 0; }
    if (feet <= top) { const v = -vy; feet = top; vy = air = 0; second = 0; player.y = top; landed(v); if (unstick()) return; } else air = feet - top; player.y = top;
  } else { player.y += (top - player.y) * (1 - Math.exp(-dt * 12)); feet = player.y; }
  for (const p of HALL.pads || []) if (vy <= 0 && air < .15 && Math.abs(feet - p.y) < .5 && Math.hypot(x - p.x, z - p.z) < p.r) { vy = p.v; air = Math.max(air, .02); feet = player.y + air; second = 0; if (Sfx.boing) Sfx.boing(); else Sfx.jump(); buzz('click'); if (room.made.pad) room.made.pad(p); break; }
  const v = Math.hypot(vel.x, vel.z); if (!air) { bob += v * dt * 2.1; stride += v * dt; if (stride > 1.7) { stride = 0; if (!Prize.boarding) Sfx.step(top > h + .04); } }
  eye = 1.6 + (calm ? 0 : Math.sin(bob * 2) * .018 * Math.min(1, v / 3)); camera.position.set(player.x, player.y + air + eye, player.z); camera.rotation.set(pitch, yaw, 0);
}
// Whoever falls down behind or into the furniture, where no way leads out, is set on the nearest open spot.
let wedged = 0;
const inside = (x, z, y) => room.colliders.some(b => (b.y0 === undefined || y <= b.y1 - .12 && y + 1.6 >= b.y0) && (b.r ? Math.hypot(x - b.x, z - b.z) < b.r + .3 : x > b.minX - .3 && x < b.maxX + .3 && z > b.minZ - .3 && z < b.maxZ + .3));
function roomy(x, z, y) { // is there a way on from here?
  if (inside(x, z, y)) return false; const q = [[0, 0, y]], seen = new Set(['0,0,' + Math.round(y)]);
  for (let k = 0; k < q.length && q.length < 120; k++) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    const i = q[k][0] + a, j = q[k][1] + b, h = HALL.ground(x + i * .3, z + j * .3, q[k][2]); if (h === null || h < q[k][2] - .75) continue;
    const key = i + ',' + j + ',' + Math.round(h); if (!seen.has(key) && !inside(x + i * .3, z + j * .3, h)) { seen.add(key); q.push([i, j, h]); } }
  return q.length >= 120;
}
function unstick() {
  if (Star.run && Star.plats.length) return false; // on a barrel in the water there is no way on, and that is as it should be
  if (roomy(player.x, player.z, floorHere)) return false;
  for (const [lift, drop] of [[0, .75], [0, 99], [5, 99]]) for (let r = .3; r < 5; r += .3) for (let k = 0; k < 16; k++) { const x = player.x + Math.sin(k * Math.PI / 8) * r, z = player.z + Math.cos(k * Math.PI / 8) * r, h = HALL.ground(x, z, floorHere + lift); if (h === null || floorHere - h > drop || !roomy(x, z, h)) continue; // on the same storey, if there is room
    feet = h + smoothHeight(x, z, h); floorHere = h; player.set(x, feet, z); vel.set(0, 0, 0); return true; }
  return false;
}
let sweepIn = 0;
function landed(v) {
  if (!Star.run && has('x4') && dropFrom - player.y - air > .9 && clockT > sweepIn && takeCoins(player.x, player.z, 2.6, Math.min(60, 14 + Math.round((dropFrom - player.y) * 10)))) { sweepIn = clockT + 2.5; FX.pulse('magic', .7); Sfx.boing && Sfx.boing(); } dropFrom = -1e9;
  if (v > 5) { Sfx.step(true); buzz('click'); } }
// Rides: down the ice slide, along the rails… The path carries the player, who sweeps up what lies beside it.
let ride = null; const footing = () => { const e = ride && ride.q.path[ride.q.path.length - 1]; return e ? { x: e[0], y: e[1] + .4, z: e[2] } : player; }; // where a relic goes that is let go of: from a ride, to where it ends
function startRide(i) { const q = HALL.rides[i]; if (ride || mode !== 'play') return; if (!q.curve) { q.curve = new THREE.CatmullRomCurve3(q.path.map(p => V(...p)), false, 'centripetal'); q.long = q.curve.getLength(); } ride = { q, u: 0, i, v: q.slow ? q.speed : 2 }; vel.set(0, 0, 0); vy = air = second = 0; dropFrom = -1e9; { const f = Sfx[q.sound || 'whoosh'] || Sfx.ability; f(); } buzz('click'); }
const rideAt = V(), rideTo = V();
function runRide(dt) {
  const q = ride.q; ride.v = Math.min(q.speed || 9, ride.v + dt * (q.slow ? 4 : 7)) * (1); ride.u = Math.min(1, ride.u + ride.v * (has('x2') ? 1.5 : 1) * dt / q.long); q.curve.getPointAt(ride.u, rideAt); q.curve.getPointAt(Math.min(1, ride.u + .03), rideTo);
  const a = Math.atan2(rideAt.x - rideTo.x, rideAt.z - rideTo.z) - yaw; if (ride.u < .97 && lookId === null) yaw += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 4);
  player.copy(rideAt); feet = player.y; camera.position.set(rideAt.x, rideAt.y + (q.eye || 1.15), rideAt.z); camera.rotation.set(pitch, yaw, calm ? 0 : clamp(Math.sin(a) * .25, -.12, .12)); if (room.made.ride) room.made.ride(ride.i, rideAt, ride.u);
  if (has('x2') && Math.random() < dt * 12) takeCoins(rideAt.x, rideAt.z, 1.8, 3, rideAt.y);
  if (ride.u >= 1) { const e = q.path[q.path.length - 1], h = HALL.ground(e[0], e[2], e[1] + .4); player.set(e[0], h === null ? e[1] : h, e[2]); floorHere = feet = player.y; vel.set(-Math.sin(yaw) * 5, 0, -Math.cos(yaw) * 5); ride = null; Sfx.step(true); if (room.made.ride) room.made.ride(-1); }
}
let holdJump = false; // while Jump is held, the dragon wings glide
let second = 0; // the jump within a jump
const jump = () => { if (mode !== 'play' || ride || Star.frozen || air && second >= (has('v6') ? 1 : 0) + (has('x5') ? 1 : 0)) return; if (air) second++; vy = (has('v2') ? 7.6 : 5.2) * (power[0] > 0 ? 1.2 : 1) * (own('boots2') ? 1.12 : 1) * (air ? .85 : 1); air = air || .001; Sfx.jump(); };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

// ---------- what the crosshair points at ----------
const dir = V(), eyeP = V(), tmp = V(), tmp2 = V(), box = new THREE.Box3(), ray = new THREE.Ray();
let target = null;
const boxAt = (x0, x1, y1, z0, z1) => new THREE.Box3(V(x0, 0, z0), V(x1, y1, z1));
const chores = Extras.chores ? Extras.chores(scene, room) : null, decor = Extras.decor ? Extras.decor(scene, room) : { set() { }, update() { } };
const webs = Extras.webs(scene), bird = Extras.magpie(scene), bubbles = Extras.bubbles ? Extras.bubbles(scene) : null, pet = Extras.pet ? Extras.pet(scene) : null;
const PLACE = room.places, chestBox = PLACE ? PLACE.chestBox : CHEST_X.map(x => boxAt(x - 1.15, x + 1.15, P1 ? 3.4 : 2.6, HALF_Z - 1.6, HALF_Z - .1)); // with the sign above it
const shelfBox = PLACE ? PLACE.shelfBox : CATS.map((_, i) => boxAt(i < NS ? -HALF_X : HALF_X - 1, i < NS ? 1 - HALF_X : HALF_X, 3.5, SHELF_Z[i % NS] - 1.75, SHELF_Z[i % NS] + 1.75));
const npcBox = PLACE ? ['morgo', 'bogyo', 'tree'].map(k => [k, PLACE[k]]) : [['morgo', boxAt(-4, 4, 3, .2 - HALF_Z, 3.5 - HALF_Z)], ['bogyo', boxAt(HALL.stallX - 2, HALL.stallX + 2, 2.9, HALF_Z - 1.9, HALF_Z - .1)], ['tree', boxAt(HALL.treeX - 1, HALL.treeX + 1, 2.8, HALF_Z - 2.2, HALF_Z - .2)]];
const npcAside = () => { npcBox[0][1] = boxAt(-11.4, -5.4, 2.8, -11.4, -8.2); };
const gateBox = !P1 ? boxAt(-1.3, 1.3, 3.9, HALF_Z - .1, HALF_Z + .4) : boxAt(-1.3, 1.3, 3.9, -HALF_Z - .4, .1 - HALF_Z);
let walkedOut = false, leaving = false;
// Through the door: this hall is put away in the save, the other one is taken out of it, and the page starts anew.
function travel(to = P1 ? 2 : 1) {
  if (leaving || !PART.full || !PART.has(to)) return; leaving = true; mode = 'fly'; letGo(); landAll(); save();
  const j = JSON.stringify(PART.swap(snapshot(), PART.n, to, xpHere(), shelfCount())); resetting = true; $('fade').classList.add('on'); Sfx.ability();
  setTimeout(() => { if (N) N.save(j); try { localStorage.setItem(KEY, j); sessionStorage.setItem('sarkanyrend-door', '1'); } catch (e) { } location.reload(); }, 520);
}
function board() { // into the basket: it rises, and the other hall follows
  if (mode !== 'play' || leaving) return; const l = trips(); if (l.length > 1) return openMap(); fly1(l[0] || (P2 ? 3 : 2));
}
function fly1(n) { mode = 'fly'; letGo(); // nothing but the journey: no pause, no menu
  $('hud').hidden = true; if (!room.balloon || !room.balloon.shown) return travel(n); room.balloon.lift(); Sfx.ability(); buzz('heavy'); setTimeout(() => travel(n), 1400); }
const tidyIn = r => r.total > 0 ? 1 - (onFloorIn(r.stacks) + (Array.isArray(r.bag) ? sum(r.bag) : 0)) / r.total : 0; // how much of a put-away hall is done
const WON = [0, 0, 'a23', 'a27', 'a33', 'a34', 'a35', 'a36']; // the milestones that tell that a hall has been finished once
let earned = {}; // places opened by what the other halls and the milestones say; worked out when a save is loaded
const opens = n => !!earned[n] || n === PART.n + 1 && (S.won || n > 3 && given() >= TOTAL / 2);
const trips = () => ALLHALLS.filter(n => n !== PART.n && hallOpen(n));
// The map of the world: where one can go, and how tidy it is there.
function openMap() {
  if (!window.WorldMap || leaving || !PART.full || !['play', 'pause', 'menu'].includes(mode)) return; const from = mode; mode = 'map'; letGo(); unlock();
  $('panel').hidden = $('hud').hidden = true; if (from === 'menu') $('menu').hidden = true; Sfx.map && Sfx.map();
  let gone = false; WorldMap.onclose = () => { if (!gone) closeMap(from); };
  WorldMap.open(ALLHALLS.filter(n => PART.has(n)).map(n => { const r = n === PART.n ? null : S.rooms[n], done = r ? tidyIn(r) : n === PART.n ? given() / TOTAL : 0, won = r ? !!r.won : n === PART.n && S.won;
    return { n, name: t(HALLS[n].name), text: t(PLACES[n]), open: hallOpen(n), percent: won ? 100 : Math.min(99, Math.floor(done * 100)), won, stars: window.Stars ? [Stars.count(n), Stars.of(n).length] : null, side: window.Tasks && hallOpen(n) && (r || n === PART.n) ? Tasks.far(n, r) : '', hint: hallOpen(n) ? '' : n < 4 ? t('Előbb rakj rendet itt: {0}', t(HALLS[n - 1].name)) : t('Előbb rakd rendbe a felét itt: {0}', t(HALLS[n - 1].name)) }; }),
    PART.n, n => { gone = n !== PART.n; WorldMap.close(); if (gone) { if (from === 'menu') return travel(n); mode = 'play'; fly1(n); } });
}
function closeMap(from) { if (from === 'menu') { mode = 'menu'; $('menu').hidden = false; } else if (from === 'pause') openPanel(false); else startPlay(); }
// A new place appears on the map when half of the one before it is tidy.
function newPlace() {
  const n = ALLHALLS.slice(3).find(n => PART.full && PART.has(n) && n !== PART.n && !S.rooms[n] && !S.flags['terkep' + n] && opens(n)); if (!n) return; S.flags['terkep' + n] = 1;
  setTimeout(() => { toast(t('Új hely a térképen!'), t('{0}: szállj be a hőlégballonba, vagy nyisd ki a térképet.', t(HALLS[n].name)), 7000); Sfx.levelUp(); }, 1800);
}
function knock() { // a hand on the door
  if (room.gate.isOpen) return travel();
  if (PART.exists && PART.full) { room.gate.open(true); Sfx.bomb(); setTimeout(Sfx.shelfDone, 700); buzz('heavy'); toast(t('Nyílik az ajtó…'), t('Mögötte lépcső vezet fel, és napfény jön le rajta.'), 4500); return; }
  UI.openDeal();
}
let under = null, tapMiss = false, reachOut = 0, farAt = 0; // reachOut: looking farther than the arm reaches, to be able to say so
function tooFar() { reachOut = 26; look(...(tapMiss || [])); const o = target; reachOut = 0; target = null; if (!o || clockT - farAt < 1.2) return; farAt = clockT; if (o.kind === 'relic' && window.Guide && Guide.calm) return toast('', t('Előbb az érméket!'), 1100); toast('', bagged() >= capacity() && o.kind === 'coins' ? t('Tele a zsák') : t('Menj közelebb!'), 1100); }
function look(nx, ny) { // the crosshair, or a point tapped on the screen
  if (nx === undefined) camera.getWorldDirection(dir); else dir.set(nx, ny, .5).unproject(camera).sub(camera.position).normalize(); eyeP.copy(camera.position); ray.set(eyeP, dir);
  const far = reachOut || (Star.run ? Math.max(3.2, range()) : range()); let best = far; target = null; under = null; const starNear = (p, room, slack, o, more = .6) => { tmp.copy(p).sub(eyeP); const t = tmp.dot(dir); if (t > 0 && t < far + more && tmp.lengthSq() - t * t < room && t - slack < best) { best = t - slack; target = o; } };
  if (Star.run) return Star.aim(starNear);
  for (let t = .3; t < far - .3; t += .05) {
    tmp.copy(dir).multiplyScalar(t).add(eyeP);
    if (LV) { // coins first, then any floor the look goes through
      const c = cellAt(tmp.x, tmp.z); if (c >= 0 && stacks[c].length && tmp.y <= base[c] + stacks[c].length * STEP && tmp.y > base[c] - .2) { target = { kind: 'coins', x: tmp.x, z: tmp.z, y: base[c] }; best = t; break; }
      let f = null; for (const q of LV) { const y = q.y(tmp.x, tmp.z); if (y !== null && y >= tmp.y && y - tmp.y < .05 * Math.max(.4, -dir.y) + .03 && dir.y < 0) { f = y; break; } }
      if (f !== null) { if (nearCoin(tmp, f)) { target = { kind: 'coins', x: tmp.x, z: tmp.z, y: f }; best = t; } else best = t + .3; break; } continue;
    }
    const h = heightAt(tmp.x, tmp.z);
    if (tmp.y <= h || tmp.y <= 0) { if (h || nearCoin(tmp)) { target = { kind: 'coins', x: tmp.x, z: tmp.z }; best = t; } else best = t + .3; break; }
  }
  if (!(window.Guide && Guide.calm && !reachOut)) for (const r of relics) {
    if (r.where !== 'floor') continue; const over = r.base + heightAt(r.pos.x, r.pos.z, LV ? r.base : undefined) - r.pos.y;
    if (over > .4) { if (over < .75 && !under) { tmp.copy(r.pos); tmp.y += over; tmp.sub(eyeP); const t = tmp.dot(dir); if (t > 0 && t < far && tmp.lengthSq() - t * t < .1) under = r; } continue; } // its top shows, but coins still lie on it
    tmp.copy(r.pos); tmp.y += .3; tmp.sub(eyeP);
    const t = tmp.dot(dir); if (t < 0 || t > far) continue;
    const miss = tmp.lengthSq() - t * t;
    if (miss < .13 && t - .45 < best) { best = t - .45; target = { kind: 'relic', r }; }
  }
  // Coins and relics that lie within the box of a shelf, the tree, a well… would otherwise be out of reach: while there is room for them they come first, unless there is something to do at this box.
  const room4 = slide > 0 || bagged() < capacity(), coinIn = b => room4 && target && target.kind === 'coins' && b.containsPoint(tmp2.set(target.x, (target.y || 0) + .05, target.z)), free = S.held.length < hands(), relicIn = b => free && target && target.kind === 'relic' && b.containsPoint(tmp2.set(target.r.pos.x, target.r.pos.y + .1, target.r.pos.z));
  const hit = (b, o, busy) => { const p = ray.intersectBox(b, tmp); if (p) { const t = p.distanceTo(eyeP); if (t < best && (busy || !coinIn(b) && !relicIn(b))) { best = t; target = o; } } };
  // Only what stands on the player's own floor, and within a few steps: the tall boxes reach through the ceiling, and nobody sees a shelf through the boards.
  const here = b => { if (LV && Math.abs(b.min.y - (ride ? player.y : floorHere)) > 1.5) return false; b.clampPoint(eyeP, tmp2); return tmp2.sub(eyeP).setY(0).lengthSq() < (reachOut ? 900 : 30); }, wide = best; if (bagged() && !(target && target.kind !== 'coins') && best === far) best = Math.max(best, 8.5); // coins can be thrown into a chest from some steps away
  chestBox.forEach((b, i) => { if (!bagged()) return here(b) && hit(b, { kind: 'chest', i }); b.clampPoint(eyeP, tmp2); if (!(LV && Math.abs(b.min.y - (ride ? player.y : floorHere)) > 1.5) && tmp2.sub(eyeP).setY(0).lengthSq() < 72) hit(b, { kind: 'chest', i }, true); });
  if (S.held.length) { const kinds = new Set(S.held.map(r => r.data.cat)); if (best === far && !target) best = 8.5; shelfBox.forEach((b, i) => { if (!kinds.has(i) || LV && Math.abs(b.min.y - (ride ? player.y : floorHere)) > 1.5) return; b.clampPoint(eyeP, tmp2); if (tmp2.sub(eyeP).setY(0).lengthSq() < 72) hit(b, { kind: 'shelf', i }, true); }); } // … and a relic onto its own shelf
  if (!target || target.kind !== 'chest' && target.kind !== 'shelf') best = Math.min(best, wide);
  shelfBox.forEach((b, i) => here(b) && hit(b, { kind: 'shelf', i }, S.held.length > 0));
  npcBox.forEach(([who, b]) => here(b) && hit(b, { kind: 'npc', who }));
  const near = (p, room, slack, o, more = .6) => { tmp.copy(p).sub(eyeP); const t = tmp.dot(dir); if (t > 0 && t < far + more && tmp.lengthSq() - t * t < room && t - slack < best) { best = t - slack; target = o; } };
  const clear = !S.held.length || !target || target.kind !== 'shelf'; // whoever carries a relic to a shelf wants to put it there
  if (clear) webs.at.forEach((p, i) => { if (!webs.gone[i]) near(p, own('duster') ? .2 : .11, .6, { kind: 'web', i }, own('duster') ? 2.6 : .6); });
  if (room.gate && room.gate.ready) hit(gateBox, { kind: 'gate' });
  if (room.balloon && room.balloon.ready) hit(room.balloon.box, { kind: 'balloon' });
  if (chores) { hit(chores.source, { kind: 'source' }); if (clear) chores.at.forEach((p, i) => { if (!S.chores[i]) near(p, .16, .5, { kind: 'chore', i }); }); }
  if (HALL.rides) HALL.rides.forEach((q, i) => free && target && target.kind === 'relic' && Math.hypot(target.r.pos.x - q.at[0], target.r.pos.z - q.at[2]) < 1 || near(tmp2.set(q.at[0], q.at[1] + .8, q.at[2]), .5, .4, { kind: 'ride', i }));
  if (bird.here) near(bird.center, .2, .8, { kind: 'bird' }); Star.aim(starNear);
}
function nearCoin(p, y) { const r = reach(); for (let x = -r; x <= r; x += CELL) for (let z = -r; z <= r; z += CELL) if (heightAt(p.x + x, p.z + z, y)) return true; return false; }

// ---------- actions ----------
let swing = 0, swingRest = 0; // how long the hand has been going, and for how long it has been off the coins
let grabWait = 0, scoopDebt = 0, streakFull = 0;
const bagPoint = V();
// Lifts up to n coins around (x, z). `room` limits them; where they go is up to the caller.
function lift3(x, z, r, n, to, time = .28, y) {
  const cells = [], m = Math.ceil(r / CELL), got = [0, 0, 0], i0 = Math.floor((x - X0) / CELL), j0 = Math.floor((z - Z0) / CELL); // whole steps from the middle cell: adding up metres could count a cell twice, and the second time it is empty
  for (let a = -m; a <= m; a++) for (let b = -m; b <= m; b++) {
    const i = i0 + a, j = j0 + b, c = i < 0 || j < 0 || i >= NX || j >= NZ ? -1 : j * NX + i;
    if (c >= 0 && stacks[c].length && onFloorOf(c, y) && Math.hypot(a, b) * CELL <= r + .1) cells.push(c);
  }
  while (n-- > 0 && cells.length) {
    let bi = Math.floor(Math.random() * cells.length); // prefer the higher of two random stacks: the pile stays round
    const other = Math.floor(Math.random() * cells.length);
    if (len(cells[other]) > len(cells[bi])) bi = other;
    const c = cells[bi], id = stacks[c].pop(), k = coins[id];
    if (!stacks[c].length) cells.splice(bi, 1);
    touchCell(c); got[k.type]++; S.left--; if (isLucky(id)) { S.lucky++; earn(has('b6') ? 24 : 8); toast(t('Szerencseérme!'), t(has('b6') ? 'Huszonnégy pikkelyt ér!' : 'Nyolc pikkelyt ér.'), 2200); Sfx.ability(); }
    if (to) launch(tmp.set(k.x, k.y, k.z), typeof to === 'function' ? to(k.type) : to, k.type, time * (.8 + Math.random() * .5));
  }
  if (sum(got)) for (const q of relics) if (q.where === 'floor') settle(q);
  return got;
}
let gainSum = 0, gainTimer;
function gained(k) { // a small counter beside the crosshair
  gainSum += k; const e = $('gainc'); e.textContent = '+' + gainSum; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go');
  clearTimeout(gainTimer); gainTimer = setTimeout(() => { gainSum = 0; e.classList.remove('go'); }, 700);
}
// The streak: gathering without a pause raises a multiplier, and the coins gathered meanwhile are worth more.
let heat = 0, cool = 0, heatStep = 0;
const heatMax = () => has('m2') ? 1.5 : has('m1') ? .5 : 0, heatNow = () => 1 + Math.min(heatMax(), Math.floor(heat * 10 + 1e-6) / 10);
function streak(k) {
  if (!heatMax()) return; heat = Math.min(heatMax(), heat + k * .0035); cool = has('m2') ? 3 : 1.8; const m = heatNow(); if (m > 1) S.wage += wageOf(k) * (m - 1);
  const s = Math.floor((m - 1) * 4 + 1e-6); if (s > heatStep) { Sfx.combo && Sfx.combo(Math.min(5, s)); } heatStep = s; if (m > S.best) S.best = m;
}
function runStreak(dt) {
  if (heat > 0 && (cool -= dt) < 0) { heat = Math.max(0, heat - dt * .6); if (!heat) heatStep = 0; }
  const m = heatNow(), e = $('combo'); put('combo', m > 1 ? '×' + m.toLocaleString(L.lang, { maximumFractionDigits: 1 }) : ''); e.style.setProperty('--h', Math.min(1, heat / (heatMax() || 1)).toFixed(2));
}
const level0 = () => !LV ? undefined : ride ? player.y : floorHere; // the floor whose coins are at hand: on top of a pile the soles are far above it
function takeCoins(x, z, r, n, y = level0()) {
  if (!(n > 0)) return 0;
  if (slide > 0) { const got = lift3(x, z, r, Math.min(n, slideRoom), inChest, .7, y), k = sum(got); if (k) { if ((slideRoom -= k) <= 0) { slide = 0; toast('', t('A csúszda elvitte a magáét. Másfél perc múlva újra jöhet.'), 2600); } got.forEach((v, i) => slid[i] += v); streak(k); Sfx.coin(k); buzz('tick'); gained(k); } return k; } // the golden slide: past the bag, straight into the chests
  const got = lift3(x, z, r, Math.min(n, capacity() - bagged()), bagPoint, undefined, y), k = sum(got);
  if (k) { got.forEach((v, i) => S.bag[i] += v); streak(k); Sfx.coin(k); buzz('tick'); gained(k); refresh(); if (has('y3') && summonWait <= 0 && bagged() >= capacity()) summon(); }
  return k;
}
const inChest = i => PLACE ? V(HALL.chests[i][0] + (Math.random() - .5) * .5, HALL.chests[i][1] + .9, HALL.chests[i][2] + (Math.random() - .5) * .5) : V(CHEST_X[i] + (Math.random() - .5) * .8, .9, HALF_Z - .9 + (Math.random() - .5) * .4);
function coinAhead() {
  camera.getWorldDirection(dir); let best = 1.3, hit = null;
  for (let d = .9; d < 3; d += .4) { const x = player.x - Math.sin(yaw) * d, z = player.z - Math.cos(yaw) * d;
    for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const X = x + a * CELL, Z = z + b * CELL; if (!heightAt(X, Z, level0())) continue; const q = Math.hypot(a, b) * CELL + d * .15; if (q < best) { best = q; hit = { kind: 'coins', x: X, z: Z, y: level0() }; } } }
  return hit;
}
function wipe(i) {
  if (S.webs[i]) return; S.webs[i] = 1; webs.wipe(i); earn((own('duster') ? 6 : 3) * kind2()); Sfx.uiTap(); Sfx.coin(1); buzz('click');
  const n = Object.keys(S.webs).length; toast('', t('Pókháló leszedve ({0}/{1})', n, webs.count), 1500); progress();
}
// The garden's thirsty flowers, and the tower's sleeping stars: fill up at the fountain (the great telescope), then see to them one by one.
function refill() { S.can = cans(); chores.fill(); Sfx.pour(12); buzz('click'); toast('', t(CHORE.full, S.can), 2200); refresh(); }
function tend(i) {
  if (S.chores[i]) return; if (!S.can) { Sfx.wrong(); toast('', t(CHORE.noneToast), 2600); return; }
  S.can--; S.chores[i] = 1; chores.tend(i); const n = tended(), all = n === chores.count, six = n % 6 === 0; earn((six ? 60 : 15) * kind2()); if (six) S.extra++; Sfx.place(); buzz('click');
  if (six) { Sfx.shelfDone(); FX.pulse('gold', 1); toast(t(CHORE.done, n, chores.count), t(all ? CHORE.all : 'Jutalmad 60 pikkely és egy tudáspont.'), 4000); }
  else toast('', t(CHORE.done, n, chores.count), 1500);
  progress();
}
function shoo() { const n = 15 + level() * 2; S.birds++; bird.leave(true); earn(n); Sfx.ability(); Sfx.buy(); buzz('heavy'); toast(t('Megvan a tolvaj!'), t('A szarka elejtett {0} pikkelyt.', n), 2600); progress(); }
function act(dt) {
  const first = pressed; pressed = false; if (Star.run) { if (first) { if (target && target.kind === 'star') Star.use(target.o); else Star.press(); } return; }
  if (target && target.kind === 'coins') {
    if (slide <= 0 && bagged() >= capacity()) { if (first || (streakFull += dt) > 2.5) { streakFull = 0; toast(t('Tele a zsák'), t(P4 ? 'Ürítsd ki a három ládánál.' : P3 ? 'Ürítsd ki a három ládánál, a hőlégballon közelében.' : P2 ? 'Ürítsd ki a három ládánál, a bejárat mellett.' : 'Ürítsd ki a három ládánál, a sárkánnyal szemben.')); Sfx.wrong(); } return; }
    if (first && grabWait <= 0) { grabWait = .3; scoopDebt = 0; swingRest = .4; takeCoins(target.x, target.z, reach(), Math.max(1, whole(grab())), target.y); return; }
    swing += dt; swingRest = .4; $('gainc').classList.toggle('hot', swing > 2.5);
    scoopDebt = Math.min(3, scoopDebt + flow() / grab() * dt);
    const n = Math.floor(scoopDebt); if (n) { scoopDebt -= n; takeCoins(target.x, target.z, reach(), whole(n * grab()), target.y); }
    return;
  }
  if (!target && (acting || first) && !tapMiss && (slide > 0 || bagged() < capacity())) { const c = coinAhead(); if (c) { target = c; pressed = first; return act(dt); } } // a held hand finds the coin beside the crosshair
  if (first && !target) return tooFar();
  if (!first || !target) return;
  if (target.kind === 'star') return Star.use(target.o);
  if (target.kind === 'web') return wipe(target.i);
  if (target.kind === 'bird') return shoo();
  if (target.kind === 'gate') return knock();
  if (target.kind === 'balloon') return board();
  if (target.kind === 'ride') return startRide(target.i);
  if (target.kind === 'source') return refill();
  if (target.kind === 'chore') return tend(target.i);
  if (target.kind === 'relic') return pick(target.r);
  if (target.kind === 'npc') return target.who === 'tree' ? UI.openTree() : UI.talk(target.who);
  if (target.kind === 'chest') {
    if (!bagged()) { Sfx.wrong(); toast('', t('Üres a zsákod.')); return; }
    const from = camera.position.clone().add(V(0, -.6, 0)); for (const i of [target.i, (target.i + 1) % 3, (target.i + 2) % 3]) deliver(i, from); // whichever is touched: every colour flies to its own chest
    return;
  }
  const mine = S.held.filter(r => r.data.cat === target.i);
  if (mine.length) mine.forEach(place);
  else if (S.held.length) { Sfx.wrong(); toast('', t('Ennek a helye máshol van: {0}.', t(CATS[S.held[0].data.cat]))); }
}
// Coins on their way home by themselves: paid when they land, or at once when the player leaves the hall.
const aloft = new Set();
function later(got, ms, f) { aloft.add(got); setTimeout(() => { if (!aloft.delete(got)) return; if (f) f(); bank(got); }, ms); }
function landAll() { for (const g of [...aloft]) { aloft.delete(g); bank(g); } for (const m of mice) if (sum(m.got)) { const g = m.got; m.got = [0, 0, 0]; fetched(g); } }
// Everything that reaches a chest goes through here: wages, experience, the end of the game.
const master = () => { const p = points(); return S.skills.length < ALL ? 0 : p > 25 ? 50 + Math.floor((p - 25) / 2) : p * 2; }; // per cent of pay for the points left over once everything is learnt
const wageOf = n => n * .1 * (lean() ? .6 : 1) * (1 + master() * .01) * (has('b3') ? 1.5 : 1) * (has('d1') ? 1.1 : 1) * (power[2] > 0 ? 2 : 1) * (own('piggy') ? 1.1 : 1) * (own('piggy2') ? 1.25 : 1) * (own('piggy3') ? 1.2 : 1) * (own(HERE + 'b') ? 1.5 : 1) * (S.dream > 0 ? 2 : 1) * (1 + S.round * .25);
function bank(got, twice) {
  got.forEach((n, i) => { if (n) { S.given[i] += n; room.chests[i].bounce(); work('coin' + i, n); } });
  const pay = wageOf(sum(got) + (has('y2') ? got[0] : 0)) * (twice ? 2 : 1) + S.wage, whole = Math.floor(pay + 1e-6); S.wage = pay - whole; earn(whole);
  fillChests(); progress();
}
// Small standing orders from Bogyó: always one at hand, always possible.
let jobIn = 3;
function newJob() {
  const l = level(), n = Math.min(300, 30 + l * 10), can = [0, 1, 2].filter(i => typeTotal[i] - S.given[i] - S.bag[i] > n), free = relics.length - placedCount();
  if (free > 3 && (Math.random() < .3 || !can.length)) S.job = { kind: 'relic', n: 2 + (l > 8 ? 1 : 0), got: 0, pay: 14 + l * 2 };
  else if (can.length) { const i = can[Math.floor(Math.random() * can.length)]; S.job = { kind: 'coin' + i, n, got: 0, pay: 12 + l * 2 }; }
  refresh();
}
function work(kind, n) {
  const j = S.job; if (!j.kind || j.kind !== kind) return;
  j.got += n; if (j.got < j.n) return;
  j.pay *= kind2(); S.job = {}; S.jobs++; jobIn = 12; earn(j.pay); setTimeout(() => { toast(t('Megbízás teljesítve'), t('Bogyó {0} pikkelyt küldött.', j.pay), 3000); Sfx.buy(); }, 900);
}
const kind2 = () => has('z3') ? 2 : 1;
const jobLine = () => { const j = S.job; return !j.kind ? '' : j.kind === 'relic' ? t('Megbízás: tégy helyre {0} ereklyét ({1}/{0})', j.n, j.got) : t(['Megbízás: {0} arany a ládába ({1}/{0})', 'Megbízás: {0} ezüst a ládába ({1}/{0})', 'Megbízás: {0} réz a ládába ({1}/{0})'][+j.kind[4]], j.n, j.got); };
function milestones() {
  for (const [id, name, , ok, pay, pt] of ACH) if (!S.ach[id] && ok()) {
    S.ach[id] = 1; earn(pay); S.extra += pt; const n = noteQueue++;
    setTimeout(() => { noteQueue--; if (!guided()) toast(t('Mérföldkő: {0}', t(name)), pt ? t('+{0} pikkely és +1 tudáspont', pay) : t('+{0} pikkely', pay), 3000); Sfx.levelUp(); }, 1500 + n * 3000);
  }
}
let noteQueue = 0; const guided = () => !!window.Guide && Guide.on;
function earn(n) { if (n) { S.scales += n; const e = $('ps').parentNode; e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
function progress() {
  const l = level();
  if (l > lastLevel) { lastLevel = l; setTimeout(() => { if (S.skills.length >= ALL) { const n = 25 + l * 3; earn(n); refresh(); toast(t('{0}. szint', l), t('+{0} pikkely', n), 3000); Sfx.levelUp(); return; } if (!guided()) toast(t('{0}. szint', l), touch ? t('Kaptál egy tudáspontot. A Tudásfánál vagy a szünet menüben költheted el.') : t('Kaptál egy tudáspontot. A Tudásfánál költheted el (T).'), 4200); Sfx.levelUp(); buzz('heavy'); FX.pulse('level', 1); }, 600); }
  milestones(); newPlace(); refresh(); if (mode === 'play') saveIn = Math.min(saveIn, 2); else save(); checkWin(); // written in one go: with eight halls a save takes longer than a frame, and mice bank all the time
}
let pours = 0;
function deliver(i, from) {
  const n = S.bag[i]; if (!n) return;
  S.bag[i] = 0; const got = [0, 0, 0]; got[i] = n;
  for (let k = 0; k < Math.min(n, 28); k++) launch(from, inChest(i), i, .5, k * .018);
  Sfx.pour(n); FX.pulse('gold', Math.min(1, .25 + n / 60)); const lucky = has('b6') && ++pours % 10 === 0;
  if (lucky) { toast(t('Szerencsés öntés!'), t('Ezért dupla bér jár.'), 2200); Sfx.buy(); } bank(got, lucky);
}
function pick(r) {
  if (S.held.length >= hands()) { Sfx.wrong(); toast('', t('Tele a kezed. Tedd el, vagy ejtsd le: {0}.', L.relic(S.held[0].data).name)); return; }
  r.outer.visible = true; r.where = 'hand'; delete S.pos[r.data.id]; shadeDirty = true; S.held.push(r); camera.attach(r.outer); arrange();
  shadeIn = .4; Sfx.pickup(); buzz('click'); { const x = L.relic(r.data); if (!guided()) toast(x.name, t('Polca: {0}', t(CATS[r.data.cat])) + '. ' + x.desc, 3800); }; refresh();
}
// Whoever lets go of a relic above a chest or a shelf finds it beside it, not inside, where no hand could reach it.
function beside(x, z, y) {
  const shut = (x, z) => { const h = HALL.ground(x, z, y); return h === null || Math.abs(h - y) > 1 || blocked(x, z, .3, h) || [...chestBox, ...shelfBox].some(b => b.containsPoint(tmp.set(x, h + .3, z))); };
  if (shut(x, z)) for (let d = .4; d < 3; d += .4) for (let a = 0; a < 6.2; a += .52) if (!shut(x + Math.cos(a) * d, z + Math.sin(a) * d)) return [x + Math.cos(a) * d, z + Math.sin(a) * d];
  return [x, z];
}
function drop() {
  const r = S.held.pop(); if (!r || mode !== 'play') { if (r) S.held.push(r); return; }
  let x = player.x - Math.sin(yaw) * 1.3, z = player.z - Math.cos(yaw) * 1.3;
  const p = footing();
  if (LV) { const h = HALL.ground(x, z, floorHere); if (ride || h === null || Math.abs(h - floorHere) > 1 || blocked(x, z, .35, h)) { x = p.x; z = p.z; } [x, z] = beside(x, z, ride ? p.y : floorHere); }
  else if (Math.abs(x) > HALF_X - .8 || Math.abs(z) > HALF_Z - .6 || blocked(x, z, .35)) { x = player.x; z = player.z; }
  if (!LV && kept0(x, z)) z = 11.3; [x, z] = offPad(x, z);
  r.move = null; r.where = 'floor'; lay(r, x, z, ride ? p.y : LV ? floorHere : 0); settle(r, true); r.outer.position.y = Math.max(r.pos.y, player.y + 1.1);
  S.pos[r.data.id] = LV ? [+x.toFixed(2), +z.toFixed(2), +r.base.toFixed(2)] : [+x.toFixed(2), +z.toFixed(2)]; S.drops++; shadeIn = .5; shadeDirty = true; arrange(); Sfx.step(true); progress();
}
function arrange() {
  S.held.forEach((r, i) => {
    const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(.12, -.35, 0));
    r.move = { p0: r.outer.position.clone(), p1: V(.46 + i * (S.held.length > 3 ? .09 : .13), -.62 + i * .05, -.98 - i * .22), q0: r.outer.quaternion.clone(), q1: q, m0: r.model.rotation.clone(), s: .62, s0: r.outer.scale.x, t: 0, T: .3 };
  });
}
function place(r) {
  S.held.splice(S.held.indexOf(r), 1); r.where = 'shelf'; scene.attach(r.outer);
  const g = room.shelves[r.data.cat]; g.updateWorldMatrix(true, false);
  r.move = { p0: r.outer.position.clone(), p1: SLOT(r.slot).applyMatrix4(g.matrixWorld), q0: r.outer.quaternion.clone(), q1: g.quaternion.clone(), m0: r.model.rotation.clone(), s: 1, s0: r.outer.scale.x, t: 0, T: .45 };
  arrange(); shadeIn = .5; Sfx.place(); buzz('click'); earn((has('b3') ? 15 : 10) * (S.dream > 0 ? 2 : 1) * (has('m4') ? 2 : 1)); work('relic', 1); if (has('m5')) coinRain(doneLamp[r.data.cat] || !shelfFull(r.data.cat) ? 20 : 100);
  const i = r.data.cat;
  if (!doneLamp[i] && shelfFull(i)) {
    doneLamp[i] = true; room.setShelfDone(i); earn(has('m4') ? 100 : 50); if (has('z4')) setTimeout(() => { if (relics.some(r => r.where === 'floor')) relicHome(); }, 1600); setTimeout(() => { Sfx.shelfDone(); buzz('heavy'); FX.pulse('gold', 1.2); }, 350);
    toast(t('Kész a polc: {0}', t(CATS[i])), t('Jutalmad {0} pikkely és egy tudáspont.', has('m4') ? 100 : 50), 5000);
  }
  progress();
}
let shadeIn = 0; // relic shadows are redrawn once a relic has moved
let vision = 0, visionWait = 0, summonWait = 0, vortexWait = 0, homeWait = 0, bombWait = 0, compass = 0, slide = 0, slideWait = 0, slideIn = 0, slideRoom = 0, hopWait = 0, wasAt = null, puffIn = 45, puffs = 0, aidIn = 8, sleepIn = 20;
const slid = [0, 0, 0]; // on its way down the slide
function useVision() { if (mode === 'play' && has('b1') && visionWait <= 0) { vision = has('b8') ? 12 : 6; visionWait = has('b8') ? 20 : 14; Sfx.ability(); FX.pulse('magic', 1); } }
function summon() {
  if (mode !== 'play' || !has('b2') || summonWait > 0 || !bagged()) return;
  summonWait = 12; [0, 1, 2].forEach(i => deliver(i, camera.position.clone().add(V(0, -.4, 0)))); Sfx.ability();
}
function sendHome() { // the relics in hand fly to their shelves by themselves
  if (mode !== 'play' || !has('v5') || homeWait > 0) return;
  if (!S.held.length) { toast('', t('Előbb vegyél fel egy ereklyét.')); return; }
  homeWait = 25; for (const r of S.held.slice()) { place(r); r.move.T = 1.1; } shadeIn = 1.3; Sfx.ability(); FX.pulse('magic', 1);
}
function relicHome() { // the gift: a relic still lost finds its own way back
  const r = relics.filter(r => r.where === 'floor').sort((a, b) => smoothHeight(b.pos.x, b.pos.z) - smoothHeight(a.pos.x, a.pos.z))[0]; if (!r) return;
  r.outer.visible = true; delete S.pos[r.data.id]; shadeDirty = true; S.held.push(r); place(r); r.move.T = 1.6; shadeIn = 1.8; toast(L.relic(r.data).name, t('Magától hazatalált.'), 3500);
}
function vortex() {
  if (mode !== 'play' || !has('b4') || vortexWait > 0) return;
  if (slide <= 0 && bagged() >= capacity()) { Sfx.wrong(); toast('', t('Az örvénynek üres hely kell a zsákodban.')); return; }
  if (takeCoins(player.x, player.z, has('b8') ? 4.6 : 3, has('b8') ? 100 : 40)) { vortexWait = 25; Sfx.bomb(); FX.pulse('magic', 1);
    if (has('w5')) setTimeout(() => { if (mode === 'play' && takeCoins(player.x, player.z, has('b8') ? 5.4 : 3.8, has('b8') ? 100 : 40)) { Sfx.bomb(); FX.pulse('magic', .8); } }, 900); }
}
const slideLoad = () => Math.min(capacity() * 2, 700) * (has('y5') ? 2 : 1); // however large the bag has grown
function goldSlide() { if (mode !== 'play' || !has('g8') || slideWait > 0) return; slide = has('y5') ? 20 : 10; slideRoom = slideLoad(); slideWait = 90; Sfx.ability(); FX.pulse('gold', 1.2); toast(t('Aranycsúszda!'), t('Az érmék most egyenesen a ládákba csúsznak, legfeljebb {0}.', slideRoom), 2600); }
function landSlide() { const got = slid.slice(); if (sum(got)) { slid.fill(0); bank(got); } }
function hop() { // to the chests, and back again
  if (mode !== 'play' || !has('v8') || inDoor || ride || !wasAt && hopWait > 0) return;
  const to = wasAt || (LV ? { x: HALL.hop[0], z: HALL.hop[1], y: HALL.hop[2], yaw: HALL.hop[3], pitch: -.12 } : { x: CHEST_X[1], z: HALF_Z - 3.5, yaw: Math.PI, pitch: -.12 }); if (wasAt) { wasAt = null; hopWait = 12; } else wasAt = { x: player.x, y: player.y, z: player.z, yaw, pitch, for: 40 };
  if (LV) { player.set(to.x, to.y, to.z); feet = floorHere = to.y; lodIn = 0; } else player.set(to.x, smoothHeight(to.x, to.z) + room.stepAt(to.x, to.z), to.z); yaw = to.yaw; pitch = to.pitch; vel.set(0, 0, 0); vy = air = second = 0; dropFrom = -1e9; Sfx.ability(); buzz('click'); FX.pulse('magic', 1); refresh();
}
// Coins from anywhere in the hall come home by themselves.
function coinRain(n) {
  const got = [0, 0, 0]; for (let k = 0; k < 60 && n > 0; k++) { let c = Math.floor(Math.random() * stacks.length); if (!len(c)) { c = stacks.findIndex((s, i) => i > c && s.length); if (c < 0) continue; }
    const g = lift3(X0 + (c % NX + .5) * CELL, Z0 + (Math.floor(c / NX) + .5) * CELL, .6, Math.min(n, 12), inChest, 1.2, LV ? base[c] : undefined), s = sum(g); n -= s; g.forEach((v, i) => got[i] += v); }
  if (sum(got)) { Sfx.rain ? Sfx.rain() : Sfx.pour(20); later(got, 1200); }
}
// Magic bubbles drift through every hall; whoever touches one gets a helping hand for a while.
const BUBBLES = [['Szárnybuborék', 'Gyorsabb vagy, magasabbra ugrasz, és siklani is tudsz.', 25], ['Óriáskéz-buborék', 'Háromszor annyi érmét markolsz.', 20], ['Aranybuborék', 'Minden érme dupla bért ér, amíg tart.', 30], ['Mágnesbuborék', 'Az érmék maguktól ugranak a zsákodba.', 25], ['Lámpásbuborék', 'Látod az elveszett ereklyéket.', 25], ['Órabuborék', 'Minden varázslatod készen áll, és gyorsabban töltődik.', 25]];
const powerTime = i => BUBBLES[i][2] * (has('x3') ? 1.5 : 1);
function catchBubble(i) {
  power[i] = powerTime(i); S.bubbles++; if (has('w3')) earn(30); if (i === 4) vision = Math.max(vision, power[4]); if (i === 5) useNow('dust'); Sfx.pop ? Sfx.pop() : Sfx.ability(); buzz('click'); FX.pulse('magic', .8); toast(t(BUBBLES[i][0]), t(BUBBLES[i][1]), 3200); progress();
}
let bubbleIn = 40, powerIn = 0;
function runPowers(dt) {
  for (let i = 0; i < 6; i++) if (power[i] > 0) power[i] = Math.max(0, power[i] - dt);
  if ((powerIn -= dt) < 0) { powerIn = .25; drawPowers(); }
  if (power[3] > 0 && (slide > 0 || bagged() < capacity()) && nearCoinAt(player.x, player.z)) takeCoins(player.x, player.z, 2.4, Math.random() < dt * 12 ? 1 : 0);
  if (!bubbles || window.Guide && Guide.on) return;
  for (let i = 0; i < 4; i++) if (bubbles.live(i)) { const q = bubbles.at[i]; if (Math.hypot(q.x - player.x, q.z - player.z) < 1 && Math.abs(q.y - player.y - 1) < 1.7) { bubbles.pop(i); catchBubble(floating[i].kind); } else if ((floating[i].left -= dt) < 0) bubbles.hide(i); }
  if (S.won || (bubbleIn -= dt) > 0) return; bubbleIn = 6; const slot = [0, 1, 2, 3].find(i => !bubbles.live(i)); if (slot === undefined) return; // the next one comes to where the player is looking
  for (let k = 0; k < 40; k++) { const a = yaw + (Math.random() - .5) * 1.8, d = 5 + Math.random() * 7, x = player.x - Math.sin(a) * d, z = player.z - Math.cos(a) * d, h = LV ? HALL.ground(x, z, player.y) : 0;
    if (h === null || Math.abs(x) > HALF_X - 1.2 || Math.abs(z) > HALF_Z - 1.2 || !LV && kept(x, z) || LV && Math.abs(h - player.y) > 1.5 || blocked(x, z, .4, LV ? h : undefined)) continue; const y = h + smoothHeight(x, z, LV ? h : undefined);
    let i = Math.floor(Math.random() * 6); if (i === 5 && !recharging() || i === 4 && !relics.some(r => r.where === 'floor')) i = 2; floating[slot] = { kind: i, left: 50 }; bubbles.show(slot, i, x, Math.min(y, h + .6), z); bubbleIn = (has('x3') ? 38 : 75) + Math.random() * 25; Sfx.uiTap(); if (S.bubbles < 2) toast(t('Egy varázsbuborék!'), t('Sétálj bele, mielőtt elszáll.'), 3500); return; }
}
const floating = Array.from({ length: 6 }, () => ({ kind: 0, left: 50 }));
// The baby dragon: flies ahead towards the nearest lost relic, circles above it, and in between carries coins home.
let petJob = 0, petIn = 6; const petAt = V();
function runPet(dt) {
  if (!pet) return; pet.show(has('d3') && !S.won); if (!has('d3')) return; const n = nearestRelic();
  if (petJob > 0) { petJob -= dt; const c = inChest(2), d = Math.hypot(c.x - petAt.x, c.z - petAt.z) || 1, q = Math.min(1, dt * 3.4 / d); petAt.x += (c.x - petAt.x) * q; petAt.z += (c.z - petAt.z) * q; pet.goto(petAt.x, petAt.y, petAt.z); if (petJob <= 0) pet.mood(''); return; }
  if (has('d5') && (petIn -= dt) < 0) { petIn = 9; let c = null; for (let k = 0; k < 24 && !c; k++) { const a = Math.random() * 6.28, d = 1.5 + Math.random() * 3.5, x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d; if (heightAt(x, z, level0())) c = [x, z]; }
    if (c) { const got = lift3(c[0], c[1], has('z2') ? 1 : .7, has('z2') ? 30 : 15, inChest, 1.1, level0()); if (sum(got)) { petJob = 2.6; petAt.set(c[0], player.y + 1.3, c[1]); pet.mood('carry'); later(got, 1200); return; } } }
  if (n && !n.up && n.dist < 4.5) { const q = n.pos; pet.goto(q.x, Math.max(q.y, player.y) + 1, q.z); pet.mood('point'); return; }
  const a = n ? Math.atan2(n.pos.x - player.x, n.pos.z - player.z) : yaw + Math.PI + .5; pet.goto(player.x + Math.sin(a) * 2.1, player.y + 1.45 + (n && n.up ? Math.sign(n.up) * .5 : 0), player.z + Math.cos(a) * 2.1); pet.mood('');
}
let fireWait = 0;
function dragonFire() { // a golden breath along the floor, five metres long
  if (mode !== 'play' || !has('d4') || fireWait > 0) return; const got = [0, 0, 0], sx = -Math.sin(yaw), sz = -Math.cos(yaw);
  for (let d = 1.2; d < 6.5; d += 1.1) { const x = player.x + sx * d, z = player.z + sz * d, y = LV ? HALL.ground(x, z, floorHere) : undefined; if (y === null) break; lift3(x, z, .5 + d * .22, 40, inChest, .9 + d * .05, y).forEach((v, i) => got[i] += v); }
  if (!sum(got)) { toast('', t('Itt nincs mit hazarepíteni.')); return; }
  fireWait = 40; Sfx.bomb(); FX.pulse('gold', 1.4); gained(sum(got)); later(got, 1100, () => Sfx.pour(sum(got))); refresh();
}
function dragonPuff() { // Morgó breathes out in his sleep, and a heap of coins flies home
  let c = -1; for (let k = 0; k < 40 && c < 0; k++) { const q = Math.floor(Math.random() * stacks.length); if (len(q)) c = q; } if (c < 0) c = stacks.findIndex(s => s.length); if (c < 0) return;
  const got = lift3(X0 + (c % NX + .5) * CELL, Z0 + (Math.floor(c / NX) + .5) * CELL, 2.2, 40, inChest, 1.3, LV ? base[c] : undefined); if (!sum(got)) return;
  Sfx.dragonSnore(); if (puffs++ < 3) toast('', t('Morgó álmában {0} érmét fújt a ládákba.', sum(got)), 2600); later(got, 1300, () => Sfx.pour(sum(got)));
}
// Things that work the moment they are bought.
function useNow(id) {
  if (id === 'tea') S.tea += 180; else if (id === 'magnet') S.magnet += 120; else if (id === 'cheese') S.cheese += 300; else if (id === 'dust') { visionWait = summonWait = vortexWait = homeWait = slideWait = hopWait = fireWait = 0; Prize.ready(); }
}
const recharging = () => [visionWait, summonWait, vortexWait, homeWait, slideWait, hopWait, fireWait].some(w => w > 0) || Prize.waiting;
// Once a day one of the goods that are still for sale is a quarter cheaper.
function special() {
  if (S.deal.day !== today()) { let h = 7; for (const c of today()) h = (h * 31 + c.charCodeAt(0)) % 9973; const l = SHOP.filter(i => i.price > 0 && !i.local && i.kind !== 'use' && i.kind !== 'more' && !own(i.id) && !(i.after && !own(i.after))); S.deal = { day: today(), id: l.length ? l[h % l.length].id : '' }; }
  return own(S.deal.id) ? null : SHOP.find(i => i.id === S.deal.id) || null;
}
function bomb() {
  if (mode !== 'play' || !own('bomb') || bombWait > 0) return;
  let x = player.x - Math.sin(yaw) * 2.5, z = player.z - Math.cos(yaw) * 2.5, y = level0(); if (target && target.kind === 'coins') { x = target.x; z = target.z; y = target.y; }
  const got = lift3(x, z, 2.2, 50, inChest, 1, y); if (!sum(got)) { toast('', t('Itt nincs mit felrobbantani.')); return; }
  bombWait = 2.5; S.items.bomb--; Sfx.bomb(); later(got, 900, () => Sfx.pour(80)); refresh();
}

// ---------- helper mice ----------
const mice = [], haste = () => (S.cheese > 0 ? 2 : 1) * (has('z1') ? 1.5 : 1) * (own('cart2') ? 2 : 1), MOUSE_REST = 38, MICE = 10, crew = () => own('mouse1') + own('mouse2') + own('mouse3') + own('mouse4') + own('mouse5') + own('mousex'), // ten mice are drawn; when there are more, each carries for the others too
  mouseful = () => Math.round((LV ? 3 : 2) * (has('b5') ? 2 : 1) * (own('cart') ? 2 : 1) * Math.max(1, crew() / MICE)), fetched = got => { S.haul += sum(got); bank(got); };
function syncMice() {
  const n = Math.min(MICE, crew());
  while (mice.length < n) { const g = buildMouse(mice.length % 3); g.position.set(CHEST_X[1] + 1.5 + mice.length * .6, 0, HALF_Z - 3.4); if (LV) g.scale.setScalar(.001); scene.add(g); mice.push({ g, life: 9, got: [0, 0, 0], goal: null, wait: .5 + mice.length, ghost: 0, near: 1e9 }); }
}
// With several floors the mice use their own tunnels: a pop here, a pop there. Two of three come up near the player, on the same floor and rather in front; with the whistle all of them do, and closer.
function burrow(dt, time) {
  mice.forEach((m, n) => {
    const p = m.g.position, q = m.goal; m.wait -= dt; m.life = (m.life || 0) + dt;
    if (!q) {
      m.g.scale.setScalar(Math.max(.001, 2.1 - m.life * 8)); if (m.wait > 0 || !S.left) return;
      const near = own('whistle'), y0 = level0(); let c = -1;
      if (near || Math.random() < .67) for (let k = 0; k < 30 && c < 0; k++) { const a = yaw + (Math.random() + Math.random() - 1) * (k < 15 ? 1.1 : 3.1), d = near ? 1.8 + Math.random() * 3.7 : 2.5 + Math.random() * 6.5, i = cellAt(player.x - Math.sin(a) * d, player.z - Math.cos(a) * d); if (i >= 0 && len(i) && onFloorOf(i, y0)) c = i; }
      for (let k = 0; k < 40 && c < 0; k++) { const i = Math.floor(Math.random() * stacks.length); if (len(i)) c = i; } if (c < 0) c = stacks.findIndex(s => s.length); if (c < 0) return;
      const a = Math.random() * 6.28; m.goal = { y: base[c], dx: Math.sin(a), dz: Math.cos(a), left: mouseful(), next: .3 };
      p.set(X0 + (c % NX + .5) * CELL, base[c], Z0 + (Math.floor(c / NX) + .5) * CELL); p.y += smoothHeight(p.x, p.z, base[c]); m.g.rotation.y = a; m.life = 0; m.wait = 2; return;
    }
    m.g.scale.setScalar(Math.min(2.1, .001 + m.life * 8)); m.g.rotation.z = Math.sin(time * 16 + n) * .1; const legs = m.g.userData.legs, sack = m.g.userData.sack; if (sack) sack.visible = sum(m.got) > 0; if (legs) legs.forEach((l, i) => l.rotation.x = Math.sin(time * 18 + i * Math.PI) * .6);
    if (m.life > .25 && m.wait > .2) { // it scurries over the heap, and turns where the heap or the floor ends
      const x = p.x + q.dx * dt * .9, z = p.z + q.dz * dt * .9, c = cellAt(x, z);
      if (c >= 0 && len(c) && onFloorOf(c, q.y)) { p.x = x; p.z = z; } else { const a = Math.random() * 6.28; q.dx = Math.sin(a); q.dz = Math.cos(a); }
      p.y += (q.y + smoothHeight(p.x, p.z, q.y) - p.y) * Math.min(1, dt * 10); const a = Math.atan2(q.dx, q.dz) - m.g.rotation.y; m.g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 10);
    }
    if (q.left > 0 && (m.life > q.next || m.wait <= 0)) { q.next += .4; const k = m.wait <= 0 ? q.left : Math.min(q.left, Math.ceil(mouseful() / 4)); q.left -= k; lift3(p.x, p.z, .6, k, inChest, .9, q.y).forEach((v, i) => m.got[i] += v); }
    if (m.wait > 0) return;
    const got = m.got; m.got = [0, 0, 0]; if (sum(got)) { Sfx.squeak(); fetched(got); } m.goal = null; m.life = 0; m.wait = MOUSE_REST / (has('b5') ? 1.5 : 1) / haste();
  });
}
function runMice(dt, time) {
  if (LV) return burrow(dt, time);
  mice.forEach((m, n) => {
    const p = m.g.position, sack = m.g.userData.sack, legs = m.g.userData.legs; if (sack) sack.visible = sum(m.got) > 0;
    if ((m.wait -= dt) > 0) return;
    if (!m.goal) {
      if (sum(m.got)) m.goal = V(CHEST_X[n % 3] + (n > 2 ? .5 : 0), 0, HALF_Z - 2.1);
      else if (S.left) { // the nearest of a few random stacks
        let best = 1e9; if (own('whistle')) for (let k = 0; k < 24; k++) { const a = Math.random() * 6.28, d = 1 + Math.random() * 5, x = player.x + Math.cos(a) * d, z = player.z + Math.sin(a) * d, c = cellAt(x, z); if (c >= 0 && len(c)) { m.goal = V(X0 + (c % NX + .5) * CELL, 0, Z0 + (Math.floor(c / NX) + .5) * CELL); best = -1; break; } } // the whistle calls them to the player
        for (let k = 0; k < 60; k++) { const c = Math.floor(Math.random() * stacks.length); if (!len(c)) continue; const x = X0 + (c % NX + .5) * CELL, z = Z0 + (Math.floor(c / NX) + .5) * CELL, d = Math.hypot(x - p.x, z - p.z); if (d < best) { best = d; m.goal = V(x, 0, z); } }
        if (!m.goal && S.left < 400) { const c = stacks.findIndex(s => s.length); m.goal = V(X0 + (c % NX + .5) * CELL, 0, Z0 + (Math.floor(c / NX) + .5) * CELL); }
      }
      if (!m.goal) { m.wait = 1; return; }
      m.near = 1e9; m.ghost = 0;
    }
    const dx = m.goal.x - p.x, dz = m.goal.z - p.z, d = Math.hypot(dx, dz), v = (has('b5') ? 4.6 : 2.6) * haste() * dt;
    if (d < .35) {
      if (sum(m.got)) { const g = m.got; m.got = [0, 0, 0]; for (let i = 0; i < 3; i++) for (let k = 0; k < Math.min(5, g[i]); k++) launch(p.clone().setY(.4), inChest(i), i, .5, k * .04); Sfx.squeak(); fetched(g); }
      else m.got = lift3(m.goal.x, m.goal.z, .5, mouseful(), null);
      m.goal = null; m.wait = 2; return;
    }
    if (d < m.near - .05) { m.near = d; m.stuck = 0; } else if ((m.stuck = (m.stuck || 0) + dt) > 1) m.ghost = 1.5;
    const ox = p.x, oz = p.z; p.x += dx / d * v; p.z += dz / d * v; m.ghost -= dt;
    if (m.ghost <= 0 && blocked(p.x, p.z, .2)) { p.x = ox - dz / d * v; p.z = oz + dx / d * v; if (blocked(p.x, p.z, .2)) { p.x = ox; p.z = oz; } }
    p.y += (smoothHeight(p.x, p.z) - p.y) * Math.min(1, dt * 10) ; const a = Math.atan2(dx, dz) - m.g.rotation.y; m.g.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 8);
    m.g.rotation.z = Math.sin(time * 16 + n) * .06; if (legs) legs.forEach((l, i) => l.rotation.x = Math.sin(time * 18 + i * Math.PI) * .6);
  });
}
let winIn = 0; // seconds of play until the closing page
function checkWin() {
  if (S.won || given() < TOTAL || relics.some(r => r.where !== 'shelf')) return;
  S.won = true; S.flags.ajto = 1; milestones(); save(); room.dragon.wake(); Sfx.win(); Sfx.dragonLaugh(); toast(t('Rend van!'), t('Morgó kinyitja a szemét…'), 5000);
  if (S.haul) setTimeout(() => toast(t('Rend van!'), mouseLine().trim(), 3500), 2600);
  winIn = 6.5;
}

// ---------- markers: buried relics, and the last few coins ----------
const dotTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'), r = g.createRadialGradient(32, 32, 2, 32, 32, 31); r.addColorStop(0, '#fff'); r.addColorStop(.25, '#ffffffcc'); r.addColorStop(1, '#fff0'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })();
const marks = Array.from({ length: 90 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotTex, depthTest: false, transparent: true, blending: THREE.AdditiveBlending })); s.visible = false; s.renderOrder = 9; scene.add(s); return s; });
function updateMarks(t) {
  let n = 0; const put = (x, y, z, col, size) => { const m = marks[n++]; if (!m) return; m.visible = true; m.position.set(x, y, z); m.material.color.set(col); m.scale.setScalar(size * (1 + .15 * Math.sin(t * 4 + n))); };
  const eye = own(HERE + 'c'); if (vision > 0 || eye) for (const r of relics) if (r.where === 'floor' && (vision > 0 || Math.hypot(r.pos.x - player.x, r.pos.z - player.z) < 9 && Math.abs(r.pos.y - player.y) < 3)) put(r.pos.x, r.pos.y + .3, r.pos.z, CAT_COLOR[r.data.cat], 1);
  if (mode === 'play' && !target) { // where to go next: the chests for a full bag, the shelf for what is in hand
    if (bagged() >= capacity()) for (let i = 0; i < 3; i++) if (S.bag[i]) put(PLACE ? HALL.chests[i][0] : CHEST_X[i], PLACE ? HALL.chests[i][1] + 1.9 : 1.9, PLACE ? HALL.chests[i][2] : HALF_Z - 1, ['#ffb62e', '#d8e8ff', '#ff7a3a'][i], .7);
    for (const r of S.held) { const c = r.data.cat; if (PLACE) put(HALL.shelves[c][0], HALL.shelves[c][1] + 3.5, HALL.shelves[c][2], CAT_COLOR[c], 1.1); else put((c < NS ? -1 : 1) * (HALF_X - 1), 3.5, SHELF_Z[c % NS], CAT_COLOR[c], 1.1); }
  }
  if (P2 && !P3 && mode === 'play' && S.won && room.balloon && room.balloon.ready && !S.rooms[3]) put(HALL.balloon[0], 4.6, HALL.balloon[1], '#7dffe0', 1.4);
  if (P1 && mode === 'play' && S.won && room.gate.ready && !room.gate.isOpen) put(0, 4.5, .5 - HALF_Z, '#7dffe0', 1.4);
  if (compass > 0) { const r = nearestRelic(); if (r) put(r.pos.x, r.pos.y + .5, r.pos.z, '#7dffe0', 1.3); }
  if (S.left && S.left <= 80) stacks.forEach((s, c) => { if (s.length) put(X0 + (c % NX + .5) * CELL, base[c] + .25, Z0 + (Math.floor(c / NX) + .5) * CELL, '#ffd060', .45); });
  for (; n < marks.length; n++) marks[n].visible = false;
}
// Glints: now and then a coin near the player catches the light.
const starTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); g.translate(32, 32); for (const [w, l] of [[3, 31], [3, 31], [2, 15], [2, 15]].entries()) { g.save(); g.rotate(w * Math.PI / 2 + (w > 1 ? Math.PI / 4 : 0)); const q = g.createLinearGradient(-l[1], 0, l[1], 0); q.addColorStop(0, '#fff0'); q.addColorStop(.5, '#fff'); q.addColorStop(1, '#fff0'); g.fillStyle = q; g.beginPath(); g.moveTo(-l[1], 0); g.lineTo(0, -l[0]); g.lineTo(l[1], 0); g.lineTo(0, l[0]); g.fill(); g.restore(); } return new THREE.CanvasTexture(c); })();
const glints = Array.from({ length: touch ? 8 : 22 }, () => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: starTex, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffe9b0 })); s.material.color.multiplyScalar(2); s.visible = false; s.userData.t = Math.random() * 2; scene.add(s); return s; });
function twinkle(dt) {
  for (const s of glints) {
    const u = s.userData; u.t -= dt;
    if (u.t <= 0) {
      u.t = .5 + Math.random() * .9; u.T = u.t; s.visible = false;
      const a = camera.rotation.y + (Math.random() - .5) * 1.5, d = 1.5 + Math.random() * 7, c = cellAt(camera.position.x - Math.sin(a) * d, camera.position.z - Math.cos(a) * d);
      if (c >= 0 && len(c)) { const k = coins[stacks[c][len(c) - 1]]; s.position.set(k.x + .08, k.y + .06, k.z); s.visible = true; u.size = .1 + Math.random() * .16; s.material.color.set(COIN_COLOR[k.type]).lerp(tint.set(0xffffff), .6).multiplyScalar(2.2); }
    }
    if (s.visible) { const k = Math.sin((1 - u.t / u.T) * Math.PI); s.scale.setScalar(u.size * k + .001); s.material.rotation = u.t * 1.2; }
  }
}
const nearestRelic = () => { let b = 1e9, q = null; for (const r of relics) if (r.where === 'floor') { const h = LV ? r.pos.y - player.y : 0, up = Math.abs(h) > 1.6 ? h : 0, d = Math.hypot(r.pos.x - player.x, r.pos.z - player.z, up * 3); if (d < b) { b = d; q = r; q.dist = Math.hypot(r.pos.x - player.x, r.pos.z - player.z, up); q.up = up; } } return q; }; // one on another floor counts as further away
const dust = (() => {
  const p = new Float32Array(360); for (let i = 0; i < 360; i += 3) { p[i] = (Math.random() - .5) * 30; p[i + 1] = Math.random() * 6; p[i + 2] = (Math.random() - .5) * 23; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ map: dotTex, size: .035, color: 0xffd9a0, transparent: true, opacity: .55, depthWrite: false })); m.frustumCulled = false; scene.add(m); return m;
})();

// ---------- interface ----------
let toastTimer;
function toast(a, b, ms = 2600) { const t = $('toast'); t.children[0].textContent = a; t.children[1].textContent = b; t.classList.add('on'); document.body.classList.add('told'); clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.classList.remove('on'); document.body.classList.remove('told'); }, ms); }
const put = (id, s) => { const e = $(id); if (e.textContent !== s) e.textContent = s; };
let powered = '';
function drawPowers() { const on = power.map((v, i) => v > 0 ? i : -1).filter(i => i >= 0), sig = on.join(); if (sig !== powered) { powered = sig; $('power').replaceChildren(...on.map(i => { const d = el2(''); d.innerHTML = ICONS['bub' + i] || ''; d.title = t(BUBBLES[i][0]); return d; })); } on.forEach((i, k) => $('power').children[k].style.setProperty('--left', Math.min(100, power[i] / powerTime(i) * 100).toFixed(0) + '%')); }
function refresh() {
  const cap = capacity(), n = bagged(), part = given() / TOTAL * 100;
  put('pc', (part < 100 && part > 99 ? 99 : part < 10 && part ? Math.max(.1, Math.floor(part * 10) / 10).toLocaleString(L.lang) : Math.round(part)) + '%'); put('pr', placedCount() + '/' + relics.length);
  put('bagn', t('Zsák: {0} / {1}', n, cap) + (S.can && chores && tended() < chores.count ? ' · ' + t(CHORE.tag, S.can) : '')); $('bag').classList.toggle('full', n >= cap);
  [...$('bar').children].forEach((e, i) => e.style.width = S.bag[i] / cap * 100 + '%');
  put('ps', String(S.scales)); const l = level(), p = points();
  { const q = !!p && S.skills.length < ALL && !guided(); $('prog').classList.toggle('pts', q); } put('lv', (S.round ? t('{0}. kör', S.round + 1) + ' · ' : '') + t('{0}. szint', l) + (!p ? '' : ' · ' + (S.skills.length < ALL ? (touch || guided() ? t('{0} tudáspont', p) : t('{0} tudáspont (T)', p)) : t('Mester: +{0}% bér', master())))); $('xp').style.width = clamp((xp() - xpFor(l)) / (xpFor(l + 1) - xpFor(l)), 0, 1) * 100 + '%';
  $('tQ').hidden = !has('b1'); $('tR').hidden = !has('b2'); $('tF').hidden = !has('b4'); $('tH').hidden = !has('v5'); $('tC').hidden = !has('g8'); $('tV').hidden = !has('v8'); label('tV', t(wasAt ? 'Vissza' : 'Ládák')); $('tG').hidden = !own('bomb'); $('tB').hidden = !has('d4'); label('tG', t('Bomba {0}', own('bomb'))); $('tU').hidden = !Prize.has('lasso'); $('tI').hidden = !Prize.has('board');
  $('tX').hidden = !S.held.length; if (touch) { const n = $('magic').querySelectorAll('button:not([hidden])').length; const m = Math.min(5, ($('tS').hidden ? 1 : 2) + n); $('hud').style.setProperty('--mag', m); $('hud').classList.toggle('mag5', m > 4); $('magic').classList.toggle('many', n > 8); } // how wide the magic buttons are: the toast fits in beside them
  const q = window.UI && UI.questLine(); const j = jobLine(); const some = window.Tasks && Tasks.hud($('q4'), !!(q && j)); $('quest').hidden = !q && !j && !some && !$('q3').textContent; put('q1', q || ''); put('q2', j);
}
function hints() {
  let a = '', b = '', cls = '';
  if (target) {
    cls = 'on';
    if (target.kind === 'relic') { a = L.relic(target.r.data).name; b = t('Polca: {0}', t(CATS[target.r.data.cat])); }
    else if (target.kind === 'coins') { if (slide <= 0 && bagged() >= capacity()) { a = t('Tele a zsák'); cls = 'no'; } else if (under) { a = L.relic(under.data).name; b = t('Még betemetve: gyűjtsd el róla az érméket!'); } else if (S.time < 40 && !guided()) { a = t('Tartsd nyomva, és gyűjtsd az érméket'); } }
    else if (target.kind === 'star') { a = t(target.o.name || ''); b = t(target.o.verb || ''); }
    else if (target.kind === 'web') { a = t('Pókháló'); b = t('Söpörd le!'); }
    else if (target.kind === 'bird') { a = t('Tolvaj szarka'); b = t('Kapd el!'); }
    else if (target.kind === 'gate') { a = t(P2 ? 'Ajtó a kincstárba' : 'Ajtó az Üvegkertbe'); b = t(room.gate.isOpen ? 'Átmegyek' : 'Kinyitom'); }
    else if (target.kind === 'balloon') { const n = trips(); a = n.length > 1 ? t('Hőlégballon') : t(P2 ? 'Hőlégballon a Csillagtoronyba' : 'Hőlégballon az Üvegkertbe'); b = t(n.length > 1 ? 'Hová repüljünk?' : 'Beszállok'); }
    else if (target.kind === 'source') { a = t(CHORE.src); b = t(CHORE.fill, S.can, cans()); }
    else if (target.kind === 'chore') { a = t(CHORE.name); b = t(S.can ? CHORE.verb : CHORE.none); if (!S.can) cls = 'no'; }
    else if (target.kind === 'ride') { a = t(HALL.rides[target.i].name); b = t(HALL.rides[target.i].verb || 'Indul'); }
    else if (target.kind === 'npc') { a = t({ morgo: 'Morgó', bogyo: 'Bogyó boltja', tree: 'Tudásfa' }[target.who]); b = target.who === 'tree' ? t('{0} tudáspont', points()) : t('Beszélgetés'); }
    else if (target.kind === 'chest') { const i = target.i; a = t(['Aranyláda', 'Ezüstláda', 'Rézláda'][i]); b = bagged() ? t('{0} érme beöntése', bagged()) : S.given[i] === typeTotal[i] ? t('Tele van, kész!') : ''; if (!bagged()) cls = ''; }
    else {
      const i = target.i, got = relics.filter(r => r.data.cat === i && r.where === 'shelf').length, m = S.held.some(r => r.data.cat === i);
      a = `${t(CATS[i])} ${got}/6`; b = m ? t('Tedd a helyére') : S.held.length ? t('Nem ide való') : got === 6 ? t('Kész!') : ''; cls = m ? 'on' : S.held.length ? 'no' : '';
    }
  }
  $('cross').className = cls;
  const key = a + '|' + b; if (hints.last !== key) { hints.last = key; const h = $('hint'); h.textContent = a; if (b) { const s = document.createElement('small'); s.textContent = b; h.append(s); } }
  if (touch) label('tA', t({ star: target && target.kind === 'star' && target.o.verb || 'Csillag', relic: 'Felvesz', web: 'Söpör', bird: 'Elkap', gate: room.gate && room.gate.isOpen ? 'Átmegy' : 'Nyit', balloon: 'Beszáll', source: CHORE.a, chore: CHORE.b, ride: target && target.kind === 'ride' ? HALL.rides[target.i].verb || 'Indul' : '', chest: bagged() ? 'Beönt' : 'Gyűjt', shelf: target && S.held.some(r => r.data.cat === target.i) ? 'Letesz' : 'Gyűjt', npc: target && target.who === 'tree' ? 'Megnéz' : 'Beszél' }[target && target.kind] || (Star.run ? Star.word : 'Gyűjt')));
  if (touch) for (const [id, w, T] of [['tQ', visionWait, 14], ['tR', summonWait, 12], ['tF', vortexWait, 25], ['tH', homeWait, 25], ['tG', bombWait, 2.5], ['tC', slideWait, 90], ['tV', wasAt ? 0 : hopWait, 12], ['tB', fireWait, 40], ['tU', Prize.waits.lasso, 10], ['tI', Prize.waits.board, 45]]) { const v = w > 0 ? Math.min(100, Math.round(w / T * 100)) : 0, e = $(id); if (e.dataset.cd !== String(v)) { e.dataset.cd = v; e.style.setProperty('--cd', v + '%'); } }
  const near = !touch && compass > 0 && nearestRelic(), w = touch ? [] : [has('v1') && [t('Shift: futás'), 0], has('b1') && [t('Q: kincslátás'), visionWait], has('b2') && [t('R: érmeidézés'), summonWait], has('b4') && [t('F: örvény'), vortexWait], has('v5') && [t('H: hazatalálás'), homeWait], has('g8') && [t('C: aranycsúszda'), slideWait], has('v8') && [t(wasAt ? 'V: vissza' : 'V: ugrás a ládákhoz'), wasAt ? 0 : hopWait], has('d4') && [t('B: sárkánytűz'), fireWait], own('bomb') && [t('G: kincsbomba ({0} db)', own('bomb')), 0], Prize.has('lasso') && [t('U: csillaglasszó'), Prize.waits.lasso], Prize.has('board') && [t('I: csillagdeszka'), Prize.waits.board], Prize.has('crown') && [t('O: csillageső'), 0], S.held.length && [t('X: ereklye leejtése'), 0],
    near && [t('Iránytű: {0} m', Math.round(near.dist)) + (near.up > 0 ? ' ▲' : near.up < 0 ? ' ▼' : ''), 0], S.dream > 0 && [t('Dupla bér: {0} perc', Math.ceil(S.dream / 60)), 0], S.zest > 0 && [t('Friss varázserő: {0} perc', Math.ceil(S.zest / 60)), 0], S.tea > 0 && [t('Fürge tea: {0} perc', Math.ceil(S.tea / 60)), 0], S.magnet > 0 && [t('Csengő mágnes: {0} perc', Math.ceil(S.magnet / 60)), 0], S.cheese > 0 && [t('Sajttál: {0} perc', Math.ceil(S.cheese / 60)), 0]].filter(Boolean).map(([s, c]) => [s + (c > 0 ? ` (${Math.ceil(c)})` : ''), c > 0]);
  put('q3', touch ? [[S.dream, 'Dupla bér: {0} perc'], [S.zest, 'Friss varázserő: {0} perc'], [S.tea, 'Fürge tea: {0} perc'], [S.magnet, 'Csengő mágnes: {0} perc'], [S.cheese, 'Sajttál: {0} perc']].filter(q => q[0] > 0).map(q => t(q[1], Math.ceil(q[0] / 60))).join(' · ') : ''); if ($('q3').textContent) $('quest').hidden = false; if (touch) return;
  const sig = JSON.stringify(w); if (hints.sig !== sig) { hints.sig = sig; $('skills').replaceChildren(...w.map(([t, off]) => { const d = document.createElement('div'); d.textContent = t; if (off) d.className = 'wait'; return d; })); }
}
const label = (id, s) => { const e = $(id).querySelector('span') || $(id); if (e.textContent !== s) e.textContent = s; };
const clock = s => { const m = Math.floor(s / 60); return m >= 60 ? t('{0} óra {1} perc', Math.floor(m / 60), m % 60) : t('{0} perc {1} másodperc', m, Math.floor(s % 60)); };
const KEYS = (touch ? [['Bal hüvelykujj', 'séta'], ['Jobb hüvelykujj', 'körülnézés'], ['Koppintás', 'gyűjtés, felvétel, lerakás'], ['Nagy gomb', 'gyűjtés, felvétel, lerakás'], ['Ugrás gomb', 'ugrás'], ['Ugrás nyomva tartva', 'siklás, ha van szárnyad vagy szárnybuborékod'], ['Kerek gombok', 'megtanult képességek'], ['Csillag gomb', 'csillagok, sapkák és ajándékok'], ['Térkép gomb', 'utazás, a szünet menüben']]
  : [['W A S D', 'séta'], ['Egér', 'körülnézés'], ['Bal gomb vagy E', 'gyűjtés, felvétel, lerakás'], ['Szóköz', 'ugrás'], ['Szóköz nyomva tartva', 'siklás, ha van szárnyad vagy szárnybuborékod'], ['T', 'Tudásfa'], ['X', 'ereklye leejtése'], ['⇧ Q R F H C V B', 'megtanult képességek'], ['L', 'térkép'], ['G', 'kincsbomba'], ['J', 'csillagok'], ['U I O', 'lasszó, deszka, csillageső: a csillagokért kapod', 1], ['P vagy Esc', 'szünet'], ['N', 'zene ki-be'], ['M', 'minden hang ki-be']]).concat([['Varázsbuborék', 'sétálj bele, és egy ideig segít']], HALL.rides ? [['Csúszdák és járművek', touch ? 'állj oda, és nyomd meg a nagy gombot' : 'állj oda, és kattints']] : []);
const drawKeys = () => { $('keys').innerHTML = KEYS.filter(k => !k[2] || PART.full).map(k => `<li><b>${t(k[0])}</b> ${t(k[1])}</li>`).join(''); };
const el2 = c => { const d = document.createElement('div'); d.className = c; return d; };
const TALE = (window.STORY || {})[PART.n];
const PLACES = [0, 'Itt kezdődött minden. Morgó szerint itt kellett volna abbahagyni is.', 'Száz üvegtábla, ezer növény, és egyik sem locsolta meg magát.', 'A világ teteje. Csillagok, felhők és meglepően sok porszem.', 'Pálmafák, lagúna és egy hajó, amelyik nagyon kényelmesen feneklett meg.',
  'Mélyen a hegyben, ahol a falak világítanak, a csillék pedig maguktól indulnak.', 'Az óriások elolvastak mindent, de semmit sem tettek vissza a helyére.', 'Itt a gombák nagyobbak a fáknál, és ugrálni is lehet rajtuk.', 'Jégből épült, kakaóval fűtik. A csúszda kötelező.',
  'Egy óriásgyerek építette homokból. A dagály ide nem jön el, a sivatag túl messze van tőle.', 'Üvegbúrák a tenger fenekén. Az ablakot kinyitni szigorúan tilos.', 'Öt felhő, egy piros gőzös, és egy menetrend, amelyet a szél írt.', 'A szellemek itt félnek. Főleg a rendetlenségtől.', 'Itt a falat is meg lehetne enni. Morgó már próbálta.', 'Minden játék óriási, csak te lettél kicsi.'];
const hallOpen = n => n === PART.n || PART.full && (n === 1 || n === 2 && PART.exists || n === 3 && PART.tower && !!(S.flags.torony || S.rooms[3] || opens(3) || shopNews.test || window.WEB_FULL) || n > 3 && PART.has(n) && !!(S.flags['terkep' + n] || S.rooms[n] || opens(n) || shopNews.test || window.WEB_FULL));
const mouseLine = () => S.haul ? ' ' + t('Az egerek ma {0} érmét hordtak a ládákba.', S.haul) : ''; // what the helpers were good for
function openPanel(win) {
  drawTunes(); mode = 'pause'; letGo();
  unlock();
  put('ptitle', win ? t('Rend van!') : t('Szünet'));
  put('ptext', win && TALE ? t(TALE.win) + ' ' + t('{0} érme és {1} ereklye került a helyére, ennyi idő alatt: {2}.', TOTAL, relics.length, clock(S.time)) + mouseLine() : win && P3 ? t('A Csillagtorony ragyog! {0} érme és {1} ereklye került a helyére, ennyi idő alatt: {2}. Morgó azt mondja, innen már csak a Hold rendetlen.', TOTAL, relics.length, clock(S.time)) : win && P2 ? t('Az Üvegkert megint kert! {0} érme és {1} ereklye került a helyére, ennyi idő alatt: {2}. Morgó meghatódott, és ezt a pollenre fogja.', TOTAL, relics.length, clock(S.time)) : win ? t('Morgó felébredt, körülnézett, és háromszáz év óta először látja a saját padlóját. {0} érme és {1} ereklye került a helyére, ennyi idő alatt: {2}. Menj oda hozzá, van mondanivalója!', TOTAL, relics.length, clock(S.time)) : N ? t('Eddigi játékidő: {0}. A játék automatikusan ment a telefonodra.', clock(S.time)) : t('Eddigi játékidő: {0}. A játék automatikusan ment ebben a böngészőben.', clock(S.time)));
  Prize.closing($('pstar'), win); Prize.rank($('prank')); $('again').hidden = !S.won; put('again', t('Hapci! Új kör'));
  put('resume', win ? t('Körülnézek') : t('Folytatás')); put('reset', t('Új játék'));
  if (window.Tasks) Tasks.page($('todo'), $('todon'));
  if (window.Stars) Stars.panel($('starpage'), $('starn'));
  $('cat').replaceChildren(...CATS.map((c, i) => {
    const d = document.createElement('div'), h = document.createElement('h4'), u = document.createElement('ul'), mine = relics.filter(r => r.data.cat === i);
    h.textContent = `${t(c)} ${mine.filter(r => r.where === 'shelf').length}/6`;
    mine.forEach(r => { const l = document.createElement('li'); l.textContent = L.relic(r.data).name; if (r.where !== 'shelf') l.className = 'no'; u.append(l); });
    d.append(h, u); return d;
  }));
  $('ach').replaceChildren(...ACH.map(([id, name, how]) => { const d = el2(S.ach[id] ? '' : 'no'); d.append(Object.assign(document.createElement('b'), { textContent: t(name) }), Object.assign(document.createElement('span'), { textContent: t(how) })); return d; }));
  put('achn', t('Mérföldkövek: {0}/{1}', Object.keys(S.ach).length, ACH.length));
  put('tolooks', t(UI.lookName())); put('fps', `${Math.round(fps)} FPS, ${renderer.domElement.width} × ${renderer.domElement.height}`);
  { const to = ALLHALLS.filter(n => n !== PART.n && hallOpen(n)); // the other halls
    $('tomap').hidden = !to.length; $('tomap').onclick = openMap; }
  $('panel').hidden = false; $('panel').scrollTop = 0; $('hud').hidden = true; $('resume').focus({ preventScroll: true }); save();
}
function startPlay() { arrived = false;
  Sfx.init(); UI.close(); $('menu').hidden = $('panel').hidden = true; $('hud').hidden = false; mode = 'play'; document.activeElement?.blur();
  const fresh = window.Guide && Guide.begin(); lock(); if (S.won && P1 && !room.gate.shown) { room.aside(true); npcAside(); setTimeout(() => toast(t('Morgó odébb cammog'), t('Mögötte egy nagy ajtó volt. Háromszáz éve rajta feküdt.'), 6000), 2600); Sfx.dragonLaugh(); }
  else if (S.won && P2 && !P3 && PART.tower && room.balloon && !room.balloon.shown) { S.flags.torony = 1; room.balloon.show(true); setTimeout(() => toast(t('Valami leszáll a kertben!'), t('Egy hőlégballon ereszkedik le a szökőkútnál. Vajon hová visz?'), 6500), 1500); Sfx.levelUp(); }
  else if (S.time < 1 && P4) toast(t(HALL.name), t(TALE ? TALE.enter : PLACES[PART.n]), 7000);
  else if (S.time < 1 && P3) toast(t('A Csillagtorony'), t('A felhők fölött jársz. 72 új ereklye, 24 alvó csillag, és rengeteg érme.'), 6500);
  else if (S.time < 1 && P2) toast(t('Az Üvegkert'), t('Kétszer akkora terem, 72 új ereklye. Menj le a lépcsőn, és láss neki!'), 6000);
  else if (S.time < 1 && !fresh) toast(t('Jó munkát!'), t('Gyűjts érméket, ásd ki az ereklyéket, és köszönj be Morgónak a terem végén.'), 5000);
  newPlace(); checkWin(); // what an older version, or closing the app with the last coins in the air, has left undone
}
function unlock() { if (PCAPP) { Native.capture(false); return; } if (document.pointerLockElement) document.exitPointerLock(); }
function lock() { if (touch) return; if (PCAPP) { Native.capture(true); return; } try { const p = $('c').requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
// Sound: music and effects each have a volume of their own (0..100, 0 = off), and there is one switch for everything.
const keepPref = (k, v) => { try { localStorage.setItem('sarkanyrend-' + k, v); } catch (e) { } }, pref = k => { try { return localStorage.getItem('sarkanyrend-' + k); } catch (e) { return null; } };
const vol = { music: 70, sfx: 70 }, volWas = { music: 70, sfx: 70 }; let tune = 0; // 0 = the tune of the hall
function mute(v) { $('mute').checked = v; $('sound').classList.toggle('off', v); Sfx.setMuted(v); keepPref('v1-mute', v ? 1 : ''); }
function setVol(k, v, quiet) {
  v = clamp(Math.round(v), 0, 100); if (v) volWas[k] = v; vol[k] = v; Sfx.setVolume(k, v / 100); keepPref('vol-' + k, v); const on = v > 0;
  $('v_' + k).value = v; $('n_' + k).textContent = v ? v + '%' : t('ki'); $('o_' + k).checked = on; $('l_' + k).classList.toggle('off', !on);
  if (!quiet && v && $('mute').checked) mute(false);
}
const TUNES = [[0, 'A helyszín saját dallama'], [1, 'A kincstár dala'], [2, 'A kert keringője'], [3, 'A csillagok éneke'], ...['A kalózok nótája', 'A kristályok harangja', 'A könyvtár csendje', 'A gombák tánca', 'A jégpalota keringője', 'A karaván dala', 'A bálna altatója', 'A felhők vonata', 'A szellemek bálja', 'A cukorkagyár polkája', 'A játékok indulója'].map((n, i) => [i + 7, n, 'hall' + (i + 4)]).filter(q => PART.has(+q[2].slice(4))), ...SHOP.filter(i => i.kind === 'tune').map(i => [i.value, i.name, i.id])];
const tuneOpen = id => !id || (id.startsWith('hall') ? hallOpen(+id.slice(4)) : own(id));
function setTune(n) { const q = TUNES.find(q => q[0] === n); tune = q && tuneOpen(q[2]) ? n : 0; Sfx.setTune(tune || (PART.n > 3 ? PART.n + 3 : PART.n)); keepPref('tune', tune); drawTunes(); }
function drawTunes() { $('tune').replaceChildren(...TUNES.filter(q => !q[2] || !q[2].startsWith('hall') || tuneOpen(q[2])).map(([n, name, id]) => { const o = document.createElement('option'), shut = !tuneOpen(id); o.value = n; o.disabled = !!shut; o.textContent = t(name) + (shut ? ' (' + t('Bogyó boltjában') + ')' : ''); return o; })); $('tune').value = tune; }
for (const k of ['music', 'sfx']) { $('v_' + k).oninput = e => setVol(k, +e.target.value); $('v_' + k).onchange = () => { if (k === 'sfx') { Sfx.pickup(); } }; $('o_' + k).onchange = e => { setVol(k, e.target.checked ? volWas[k] : 0); if (k === 'sfx') Sfx.pickup(); }; }
$('tune').onchange = e => { setTune(+e.target.value); if (!vol.music) setVol('music', volWas.music); };

$('play').onclick = $('resume').onclick = startPlay;
$('bP').onclick = $('tP').onclick = () => openPanel(false);
$('fresh').onclick = $('reset').onclick = e => {
  if (!e.target.dataset.sure) { const old = e.target.textContent; e.target.dataset.sure = Date.now(); e.target.textContent = t(Prize.total() ? 'Biztos? Minden elvész, a csillagok is' : 'Biztos? Minden elvész'); setTimeout(() => { delete e.target.dataset.sure; e.target.textContent = old; }, 3500); return; }
  if (Date.now() - e.target.dataset.sure < 700) return; // a double tap is not a decision
  const none = JSON.stringify({ look: S.look }); resetting = true; if (N) N.save(none); try { localStorage.setItem(KEY, none); localStorage.removeItem(OLD); } catch (x) { }
  window.claude?.hot?.snapshot?.(() => null); location.reload();
};
// The next round: Morgó sneezes, and everything lies about again. What has been learned and bought stays.
$('again').onclick = e => {
  if (!e.target.dataset.sure) { const old = e.target.textContent; e.target.dataset.sure = Date.now(); e.target.textContent = t('Biztos? Kezdődik elölről'); setTimeout(() => { delete e.target.dataset.sure; e.target.textContent = old; }, 3500); return; }
  if (Date.now() - e.target.dataset.sure < 700) return;
  const d = snapshot(); d.past = S.past + xpHere(); d.extra += shelfCount(); d.round = S.round + 1; d.won = false; d.time = 0; d.bag = [0, 0, 0]; d.placed = []; d.pos = {}; d.webs = {}; d.job = {}; d.chores = {}; d.can = 0; d.haul = 0;
  d.stacks = fullStacks.map(s => s.length.toString(36)).join('');
  const j = JSON.stringify(d); resetting = true; if (N) N.save(j); try { localStorage.setItem(KEY, j); } catch (x) { }
  window.claude?.hot?.snapshot?.(() => d); location.reload();
};
let resetting = false;
window.Carry && Carry.start({ save: () => snapshot(), put(d) { const j = JSON.stringify(d); resetting = true; if (N) N.save(j); try { localStorage.setItem(KEY, j); localStorage.removeItem(OLD); } catch (x) { } window.claude?.hot?.snapshot?.(() => d); location.reload(); } }); // the save as a line of text, for another device
try { $('o_tasks').checked = pref('tasks') !== '0'; } catch (e) { } window.Tasks && Tasks.show($('o_tasks').checked); $('o_tasks').onchange = e => { keepPref('tasks', e.target.checked ? '1' : '0'); Tasks.show(e.target.checked); refresh(); };
$('buzzl').hidden = !N; $('iosmute').hidden = !(/iPhone|iPad|iPod/.test(navigator.userAgent) || /^MacIntel/.test(navigator.platform) && navigator.maxTouchPoints > 1); $('about').hidden = !N; if (N && N.version) try { $('ver').textContent = N.version() + (PCAPP ? ' · PC' : ''); } catch (e) { }
try { $('buzz').checked = localStorage.getItem('sarkanyrend-buzz') !== '0'; } catch (e) { }
$('buzz').onchange = e => { try { localStorage.setItem('sarkanyrend-buzz', e.target.checked ? '1' : '0'); } catch (x) { } buzz('click'); };
// Gifts: at most five of each a day, by the phone's own calendar.
const today = () => { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); };
function giftsLeft(id) { if (id === 'gift_relic' && placedCount() + S.held.length >= relics.length) return 0; if (S.gifts.day !== today()) S.gifts = { day: today() }; return GIFTS - (S.gifts[id] || 0); }
function askGift(id) { if (giftsLeft(id) <= 0) return; if (shopNews.supporter) giveGift(id); else if (shopNews.ads) N.showAd(id); }
function giveGift(id) {
  if (giftsLeft(id) <= 0) return;
  S.gifts[id] = (S.gifts[id] || 0) + 1;
  if (id === 'gift_scales') earn(giftScales()); else if (id === 'gift_dream') S.dream += 600; else if (id === 'gift_bomb') S.items.bomb = own('bomb') + 3;
  else if (id === 'gift_spark') { S.zest += 600; useNow('dust'); } else if (id === 'gift_relic') relicHome();
  Sfx.buy(); refresh(); save(); UI.gift(id, true);
}
// Now and then a small ribbon reminds that a gift is waiting; it only opens the shop, the video starts there and only if asked for.
let offerIn = 150, offerFor = 0;
function offer(dt) {
  if (offerFor > 0) { if ((offerFor -= dt) <= 0) $('offer').hidden = true; return; }
  if (!shopNews.ads || !lean() || S.won || given() < 250 || (offerIn -= dt) > 0) return; offerIn = 240;
  const id = [[!S.dream, 'gift_dream'], [!own('bomb'), 'gift_bomb'], [!S.zest && (has('b2') || has('b4')), 'gift_spark'], [placedCount() > 12, 'gift_relic'], [true, 'gift_scales']].filter(([ok, id]) => ok && giftsLeft(id) > 0).map(q => q[1]); if (!id.length) return;
  const one = id[Math.floor(Math.random() * id.length)], i = SHOP.find(q => q.id === one); if (!i) return; $('offer').innerHTML = ICONS[i.id] || ''; const s = document.createElement('span'); s.textContent = t('Ajándék vár: {0}', t(i.name)); $('offer').append(s); $('offer').hidden = false; offerFor = 22;
}
$('offer').onclick = () => { offerFor = 0; $('offer').hidden = true; if (mode === 'play') UI.openShop('gifts'); };
function supporterNow(on) {
  shopNews.supporter = on; S.items.support = S.items.stars = on ? 1 : 0;
  if (!on && S.hat === 'stars') { S.hat = ''; room.dragon.setHat('nightcap'); }
}
window.gameNative = (what, v) => { // news from the Android side
  if (what === 'reward') giveGift(v); else if (what === 'noreward') UI.gift(v, false); else if (what === 'nostore') UI.gift('support', false); else if (what === 'pending') UI.gift('support', null);
  else if (what === 'supporter') { supporterNow(v); PART.full = !!v; if (v) { UI.dealDone(); S.hat = 'stars'; room.dragon.setHat('stars'); UI.gift('support', true); } save(); }
  else if (what === 'pc') { if (!!v !== PCAPP && !leaving) startAnew(!booted || mode === 'menu'); return; } // a mouse or a keyboard has turned up, or a finger
  else if (what === 'capture') { const was = locked; locked = !!v; if (was && !locked && mode === 'play') openPanel(false); if (locked && mode !== 'play') unlock(); return; }
  else shopNews[what] = v;
  $('adpriv').hidden = !shopNews.privacy; UI.redrawShop();
};
$('adpriv').hidden = !shopNews.privacy; $('adpriv').onclick = () => N.privacyOptions();
// The phone's Back: close what is open, then pause, then leave. Returns true when the game handled it.
window.gameBack = () => {
  if (mode === 'fly') return true; if (mode === 'looks') { UI.closeLooks(); return true; } if (window.WorldMap && WorldMap.isOpen) { WorldMap.close(); return true; }
  if (window.Layout && Layout.close(false)) return true;
  if (mode === 'talk' || mode === 'shop' || mode === 'tree') { UI.back(); return true; }
  if (mode === 'play') { openPanel(false); return true; }
  if (mode === 'deal') { UI.closeDeal(); return true; } if (mode === 'stars') { Stars.close(); return true; }
  if (mode === 'pause') { $('panel').hidden = true; mode = 'menu'; booted = { saved: true }; menuText(); $('menu').hidden = false; return true; }
  return false;
};
window.gamePause = () => { if (['talk', 'shop', 'tree', 'map', 'deal', 'fly', 'stars'].includes(mode)) save(); else if (mode === 'play') openPanel(false); };
$('arrange').hidden = !touch; $('arrange').onclick = () => { Layout.open(); Layout.done = () => openPanel(false); };
$('mute').onchange = e => mute(e.target.checked);
$('sens').oninput = e => { sens = +e.target.value; try { localStorage.setItem('sarkanyrend-v1-sens', sens); } catch (x) { } };

document.addEventListener('pointerlockchange', () => { const was = locked; locked = document.pointerLockElement === $('c'); if (was && !locked && mode === 'play') openPanel(false); if (locked && mode !== 'play') document.exitPointerLock(); });
addEventListener('keydown', e => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.target && e.target.id === 'mvcode') return;
  if (e.code === 'KeyM' && mode !== 'menu') mute(!$('mute').checked);
  if (e.code === 'KeyN' && mode !== 'menu' && !e.repeat) { setVol('music', vol.music ? 0 : volWas.music); if (mode === 'play') toast('', t(vol.music ? 'A zene szól.' : 'A zene elhallgatott.'), 1500); }
  if (!e.repeat && Star.key(e.code)) { e.preventDefault(); return; }
  if ((e.code === 'KeyP' || e.code === 'Escape') && !e.repeat) { if (mode === 'play') { openPanel(false); return; } if (mode === 'pause' && e.code === 'KeyP') return startPlay(); }
  if (mode !== 'play') return;
  if (/^(Space|Arrow|Tab)/.test(e.code)) e.preventDefault();
  if (e.repeat) return;
  keys[e.code] = true;
  if (e.code === 'Space') { holdJump = true; jump(); } if (e.code === 'KeyQ') useVision(); if (e.code === 'KeyR') summon(); if (e.code === 'KeyF') vortex(); if (e.code === 'KeyG') bomb(); if (e.code === 'KeyB') dragonFire(); if (e.code === 'KeyL') openMap(); if (e.code === 'KeyH') sendHome(); if (e.code === 'KeyC') goldSlide(); if (e.code === 'KeyV') hop(); if (e.code === 'KeyX') drop(); if (e.code === 'KeyT') UI.openTree(); if (e.code === 'KeyU') Prize.lasso(); if (e.code === 'KeyI') Prize.board(); if (e.code === 'KeyO') Prize.shower();
  if (e.code === 'KeyE') { acting = pressed = true; }
});
addEventListener('keyup', e => { keys[e.code] = false; if (e.code === 'KeyE') acting = false; if (e.code === 'Space') holdJump = false; if (e.key === 'Meta') for (const k in keys) keys[k] = false; }); // a Mac says nothing of keys released while ⌘ is down
addEventListener('blur', letGo);
addEventListener('contextmenu', e => e.preventDefault());
const turn = (dx, dy, k) => { yaw -= dx * k * sens; pitch = clamp(pitch - dy * k * sens, -1.45, 1.35); };

// Mouse: with the pointer locked it simply looks; where locking is refused, moving the free mouse looks too.
let lastX = null, lastY = null;
addEventListener('mousemove', e => {
  if (mode !== 'play' || touch) return;
  if (locked) { if (Math.abs(e.movementX) < 400) turn(e.movementX, e.movementY, .0022); }
  else { if (lastX !== null && Math.abs(e.clientX - lastX) < 200) turn(e.clientX - lastX, e.clientY - lastY, .005); lastX = e.clientX; lastY = e.clientY; }
});
// On a computer the Android shell holds the mouse and tells how far it moved and what is pressed.
window.gameMouse = (dx, dy) => { if (mode === 'play' && locked) turn(dx, dy, .0022); };
window.gameButton = down => { if (down && mode === 'play') acting = pressed = true; else acting = false; };
$('c').addEventListener('mousedown', e => { if (mode !== 'play' || touch || e.button) return; if (!locked) lock(); acting = pressed = true; });
addEventListener('mouseup', () => { if (!touch) acting = false; });

let lx = 0, ly = 0;
$('c').addEventListener('pointerdown', e => {
  if (PCAPP && mode === 'play' && e.pointerType !== 'mouse') { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; acting = pressed = true; return; } // a mouse that the system passes on as a finger
  if (!touch || mode !== 'play') return;
  $('c').setPointerCapture(e.pointerId);
  if (e.clientX < innerWidth * .45 && stick.id === null) { stick.id = e.pointerId; stick.x0 = e.clientX; stick.y0 = e.clientY; const s = $('stick'); s.hidden = false; s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.firstChild.style.transform = ''; }
  else if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
  if (!tap || performance.now() - tap.t > 260) tap = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() };
});
$('c').addEventListener('pointermove', e => {
  if (e.pointerId === stick.id) {
    let x = (e.clientX - stick.x0) / 48, y = (e.clientY - stick.y0) / 48; const l = Math.max(1, Math.hypot(x, y)); stick.x = x / l; stick.y = y / l;
    $('stick').firstChild.style.transform = `translate(${stick.x * 40}px,${stick.y * 40}px)`;
  } else if (e.pointerId === lookId) { turn(e.clientX - lx, e.clientY - ly, innerWidth < innerHeight ? .0085 : .0068); lx = e.clientX; ly = e.clientY; }
});
const lift = e => {
  if (tap && tap.id === e.pointerId) { if (mode === 'play' && e.type === 'pointerup' && performance.now() - tap.t < 260 && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 12) tapped = [tap.x / innerWidth * 2 - 1, 1 - tap.y / innerHeight * 2]; tap = null; } if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; $('stick').hidden = true; } if (e.pointerId === lookId) { lookId = null; if (PCAPP) acting = false; } };
for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) $('c').addEventListener(n, lift);
if (touch) {
  document.body.classList.add('istouch'); $('touch').hidden = false;
  const art = { tJ: ICONS.v2, tQ: ICONS.b1, tR: ICONS.b2, tF: ICONS.b4, tH: ICONS.v5, tC: ICONS.g8, tV: ICONS.v8, tB: ICONS.d4, tG: ICONS.bomb, tU: ICONS.st_lasso, tI: ICONS.st_board, tX: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M32 8v30M18 27l14 15 14-15M14 54h36" fill="none" stroke="#ffc64a" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/></svg>', tP: '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 16v32M42 16v32" stroke="#fff1d2" stroke-width="9" stroke-linecap="round"/></svg>' };
  for (const id in art) { const b = $(id), sp = document.createElement('span'); if (b.dataset.t) { sp.dataset.t = b.dataset.t; delete b.dataset.t; } sp.textContent = b.textContent; b.innerHTML = art[id]; b.append(sp); }
  const st = document.querySelector('[data-t="Egér érzékenysége"]'); st.dataset.t = 'Körülnézés érzékenysége';
  const a = $('tA'); let ax = 0, ay = 0; // the big button also steers the view while it is held
  a.addEventListener('pointerdown', e => { if (mode !== 'play' || bigId !== null) return; bigId = e.pointerId; a.setPointerCapture(e.pointerId); ax = e.clientX; ay = e.clientY; acting = pressed = true; });
  a.addEventListener('pointermove', e => { if (e.pointerId === bigId) { turn(e.clientX - ax, e.clientY - ay, .0062); ax = e.clientX; ay = e.clientY; } });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture']) { a.addEventListener(n, e => { if (e.pointerId === bigId) { bigId = null; acting = false; } }); $('tJ').addEventListener(n, () => { holdJump = false; }); }
  $('tJ').addEventListener('pointerdown', () => { holdJump = mode === 'play'; jump(); }); $('tB').addEventListener('pointerdown', dragonFire); $('tQ').addEventListener('pointerdown', useVision); $('tR').addEventListener('pointerdown', summon); $('tF').addEventListener('pointerdown', vortex); $('tH').addEventListener('pointerdown', sendHome); $('tC').addEventListener('pointerdown', goldSlide); $('tV').addEventListener('pointerdown', hop); $('tG').addEventListener('pointerdown', bomb); $('tX').addEventListener('pointerdown', drop); $('tU').addEventListener('pointerdown', () => Prize.lasso()); $('tI').addEventListener('pointerdown', () => Prize.board());
}

let quality = 1, slow = 0, trim = 0, baseFov = 70;
// Graphics: 2 = glow and soft shading, 1 = glow, 0 = plain. Chosen by hand in the menu, or lowered by itself on a slow machine.
if (window.Light) Light.init(renderer, scene, room.lights.key); if (window.Shafts && window.Light) Shafts.init(scene);
FX.init(renderer, scene, camera, { touch });
let gfxByHand = false; if (window.Light) Light.heaps({ NX, NZ, CELL, STEP, X0, Z0, stacks, base, relics });
// On phones 0 and 1 use the light materials (lite.js); on a computer only 0 does.
let gfx = -1; const liteAt = q => PAINTED || (touch ? q < 2 : q < 1); // the painted looks are made for the light rendering, everywhere
function setGfx(q, byHand) {
  const lite = liteAt(q), post = lite ? PAINTED && q > (touch ? 1 : 0) : true; if (!lite && !touch) q = Math.max(1, FX.setQuality(q)); FX.setQuality(!post ? 0 : touch ? 1 : q, lite && post); // the painted looks keep their colours: light in the air and a little glow is all that is added
  if (!lite && !scene.environment) scene.environment = makeEnvironment(); // the light materials need none
  if (gfx < 0 || lite !== Lite.on) {
    if (lite) for (const r of relics) if (r.lite === undefined) r.lite = Lite.merge(r.model);
    Lite.set(lite, scene, room.lights.key); shadows();
    for (const r of relics) if (r.lite) { r.lite.mesh.visible = lite; r.lite.parts.forEach(o => o.visible = !lite); }
  }
  if (window.Light) { Light.set(lite ? q && (touch ? 1 : 1 + q) : touch ? 1 : 1 + q); Lite.detail(lite && q && Light.on ? touch ? 4 : q > 1 ? 40 : 13 : 0, lite && q > 0); }
  if (window.Shafts) Shafts.set(FX.quality ? 2 : q && touch ? 1 : 0); // sunbeams: real ones, sheets of light, none
  if (spots && !PAINTED) spots.visible = q > 0; gfx = q; quality = 1; trim = 0; slow = -120; $('gfx').value = q; resize();
  if (byHand) { gfxByHand = true; try { localStorage.setItem('sarkanyrend-gfx2', q); } catch (e) { } }
}
// The look of the world is woven into every picture and shader, so choosing another one opens the game anew, at the same place.
function setLook(l, menu) { // menu: chosen on the start menu, and that is where it ends
  if (!['old', 'a', 'b', 'c'].includes(l) || leaving || l === window.LOOK) return; S.look = l; startAnew(menu);
}
function startAnew(menu) { // the page once more, at the same place
  leaving = true; mode = 'fly'; letGo(); landAll(); save();
  const p = footing(), y = ride ? HALL.ground(p.x, p.z, p.y) : floorHere, spot = JSON.stringify({ n: PART.n, at: [p.x, y === null ? p.y : y, p.z, yaw, pitch] }); $('fade').classList.add('on'); Sfx.ability();
  setTimeout(() => { try { if (!menu) sessionStorage.setItem('sarkanyrend-door', '1'); sessionStorage.setItem('sarkanyrend-spot', spot); } catch (e) { } location.reload(); }, 520);
}
$('gfx').onchange = e => setGfx(+e.target.value, true);
function resize() { renderer.setPixelRatio(Math.min(devicePixelRatio || 1, touch ? [1, 1.7, 1.5][Math.max(0, gfx)] : gfx ? 1.75 : 1.25) * quality); renderer.setSize(innerWidth, innerHeight, false); camera.aspect = innerWidth / innerHeight; camera.fov = baseFov = innerWidth < innerHeight ? 82 : 70; camera.updateProjectionMatrix(); FX.resize(innerWidth, innerHeight, renderer.getPixelRatio()); }
addEventListener('resize', resize);
// The system may take the graphics memory away, for example from a page long in the background. When it gives it back, three.js loads
// everything again; only what was painted there must be painted anew. When it does not, the page starts again from the save.
let lostFor = 0;
$('c').addEventListener('webglcontextlost', () => {
  if (!resetting && S.time > 1) save(); clearInterval(lostFor);
  let n = 0; lostFor = setInterval(() => { if (document.hidden || resetting || ++n < 6) return; clearInterval(lostFor); if (S.time > 1) save(); location.reload(); }, 1000);
});
$('c').addEventListener('webglcontextrestored', () => { clearInterval(lostFor); if (window.Sky) Sky.again(); if (scene.environment) scene.environment = makeEnvironment(); shadows(); if (window.Light) Light.refresh(true); });
addEventListener('pagehide', () => { if (!resetting && S.time > 1) save(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && mode === 'play') openPanel(false); });

// ---------- main loop ----------
let birdIn = 90, shadeWait = 0, liteIn = 0, shadeDirty = true, lodIn = 0, last = 0, saveIn = 8, snore = 5, clockT = 0;
function step(dt) {
  clockT += dt; const t = clockT;
  room.update(dt, t);
  if (mode === 'menu' && LV) { const a = calm ? 0 : Math.sin(t * .13) * .35, m = HALL.menu; camera.position.set(...m[0]); camera.lookAt(...m[1]); camera.rotation.set(camera.rotation.x, camera.rotation.y + a + (innerWidth > 700 ? .16 : 0), 0); }
  else if (mode === 'menu') { const a = calm ? 0 : Math.sin(t * .13) * .5; camera.position.set(Math.sin(a) * 3.4, P1 ? 2.5 : 3.6, P1 ? 6 : START_Z - 1.7); camera.rotation.set(-.13, a * .6 + (innerWidth > 700 ? .16 : 0), 0); }
  if (mode === 'talk') { // turn gently towards whoever is speaking
    const f = UI.focus(), k = 1 - Math.exp(-dt * 4), dx = f.x - player.x, dz = f.z - player.z, a = Math.atan2(-dx, -dz) - yaw;
    yaw += Math.atan2(Math.sin(a), Math.cos(a)) * k; pitch += (Math.atan2(f.y - camera.position.y, Math.hypot(dx, dz)) - camera.fov * .0042 - pitch) * k; // the face stays above the text box
    { const far = innerWidth < innerHeight ? 7.4 : 5.6, d = Math.hypot(dx, dz); if (!ride && d < far && d > .1) { // a step back, so that the whole face is seen
      const m = Math.min(dt * 5, far - d), x = player.x - dx / d * m, z = player.z - dz / d * m, h = LV ? HALL.ground(x, z, floorHere) : room.stepAt(x, z);
      if (h !== null && (!LV || Math.abs(h - floorHere) < .3) && Math.abs(x) < HALF_X - .7 && Math.abs(z) < HALF_Z - .6 && !blocked(x, z, .35, LV ? h : undefined) && smoothHeight(x, z, LV ? h : undefined) < .5) { const y = player.y; if (LV) floorHere = h; const to = h + smoothHeight(x, z, LV ? h : undefined); player.set(x, y + (to - y) * Math.min(1, dt * 6), z); if (LV) feet = player.y; camera.position.set(x, camera.position.y + (player.y - y), z); } } }
    vel.set(0, 0, 0); camera.rotation.set(pitch, yaw, 0);
  }
  const fov = mode === 'talk' ? baseFov * .72 : baseFov; if (Math.abs(camera.fov - fov) > .1) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 5); camera.updateProjectionMatrix(); }
  if (mode !== 'menu') runMice(dt, t);
  UI.tick(dt); if (mode !== 'play' && window.Guide) Guide.rest();
  if (mode === 'play') {
    S.time += S.won ? 0 : dt; vision -= dt; if (shadeIn > 0 && (shadeIn -= dt) <= 0) shadows(); { const q = dt * charm(); visionWait -= q; summonWait -= q; vortexWait -= q; homeWait -= q; slideWait -= dt; hopWait -= q * (has('w4') ? 3 : 1); fireWait -= q; }
    for (const k of ['tea', 'magnet', 'cheese']) S[k] = Math.max(0, S[k] - dt);
    if (sum(slid) && (slideIn -= dt) < 0) { slideIn = .6; landSlide(); } if (slide > 0 && (slide -= dt) <= 0) landSlide();
    if (wasAt && (wasAt.for -= dt) < 0) { wasAt = null; hopWait = 12; refresh(); }
    if ((has('v9') || has('d2')) && !S.won && (puffIn -= dt) < 0) { puffIn = has('d2') ? 30 : 60; dragonPuff(); }
    if (!S.won) { if (own(HERE + 'a') && (aidIn -= dt) < 0) { aidIn = 30; coinRain(60); } if (has('z5') && (sleepIn -= dt) < 0) { sleepIn = 300; S.dream += 60; Sfx.dragonSnore(); toast(L.t('Sárkányálom'), L.t('Egy percig dupla bért kapsz.'), 2600); } }
    runStreak(dt); runPowers(dt); runPet(dt); bombWait -= dt; S.dream = Math.max(0, S.dream - dt); S.zest = Math.max(0, S.zest - dt); if (!guided()) offer(dt); grabWait -= dt; compass -= dt;
    if (!S.job.kind && given() > 40 && !guided() && !S.won && !Star.run && (jobIn -= dt) < 0) { jobIn = 10; newJob(); }
    Star.step(dt, clockT); if (mode !== 'play') return; if (window.Guide) Guide.tick(dt, clockT);
    if (!Star.run && winIn > 0 && (winIn -= dt) <= 0) return openPanel(true);
    if (ride) runRide(dt); else { movePlayer(dt); if (air > 0) dropFrom = Math.max(dropFrom, LV ? feet : player.y + air); } camera.updateMatrixWorld(); if (tapped) { look(...tapped); tapMiss = tapped; tapped = null; pressed = true; act(dt); tapMiss = false; if (mode !== 'play') return; } look(); if (acting || pressed) act(dt); else { scoopDebt = 0; streakFull = 0; }
    if ((swingRest -= dt) <= 0) swing = 0;
    if (!Star.run && S.magnet > 0 && (slide > 0 || bagged() < capacity()) && nearCoinAt(player.x, player.z)) takeCoins(player.x, player.z, 2.2, Math.random() < dt * 9 ? 1 : 0);
    if (!Star.run && has('g5') && bagged() < capacity() && nearCoinAt(player.x, player.z)) takeCoins(player.x, player.z, 1.2, Math.random() < dt * 3 ? 1 : 0);
    hints(); if ((saveIn -= dt) < 0) { saveIn = 8; save(); }
    if ((snore -= dt) < 0) { snore = 14 + Math.random() * 10; if (!S.won) Sfx.dragonSnore(); }
  }
  if (walkedOut) { walkedOut = false; travel(); }
  bagPoint.set(.15, -.75, -.5).applyMatrix4(camera.matrixWorld);
  for (let i = fly.length; i--;) { const f = fly[i]; f.t += dt; if (f.t >= f.time) { fly[i] = fly[fly.length - 1]; fly.pop(); } }
  flyMesh.count = fly.length;
  fly.forEach((f, i) => {
    const k = clamp(f.t / f.time, 0, 1); O.position.lerpVectors(f.from, f.to, k * k); O.position.y += Math.sin(k * Math.PI) * .45; O.rotation.set(t * 9 + i, i, t * 7); O.scale.setScalar(f.t < 0 ? 0 : 1 - k * .4); O.updateMatrix();
    flyMesh.setMatrixAt(i, O.matrix); flyMesh.setColorAt(i, tint.set(COIN_COLOR[f.type]));
  });
  if (fly.length) { flyMesh.instanceMatrix.needsUpdate = true; flyMesh.instanceColor.needsUpdate = true; }
  for (const r of relics) {
    if (r.move) {
      const m = r.move; m.t += dt; const k = clamp(m.t / m.T, 0, 1), e = 1 - (1 - k) ** 3;
      r.outer.position.lerpVectors(m.p0, m.p1, e); if (r.where === 'shelf') r.outer.position.y += Math.sin(k * Math.PI) * .25;
      r.outer.quaternion.slerpQuaternions(m.q0, m.q1, e); r.outer.scale.setScalar(m.s0 + (m.s - m.s0) * e); r.model.rotation.set(m.m0.x * (1 - e), 0, m.m0.z * (1 - e));
      if (k === 1) r.move = null;
    } else if (r.where === 'floor' && r.outer.position.y > r.pos.y) r.outer.position.y = Math.max(r.pos.y, r.outer.position.y - dt * 4.5);
  }
  if (dirty.size) { redrawChunks(); shadeDirty = true; if (window.Light) Light.touched(); }
  if ((lodIn -= dt) < 0) { // simpler coins in the distance, and no relics too far away to make out
    lodIn = .25; if (mode === 'play' && window.Tasks && !Star.run) guided() || Tasks.auto(), Tasks.hud($('q4'), !!($('q1').textContent && $('q2').textContent)); const c = camera.position, sharp = touch ? 6 : 11;
    for (const k of chunks) { const b = k.m.boundingSphere.center, d = Math.hypot(b.x - c.x, b.z - c.z); k.m.geometry = Lite.on && !touch ? liteCoins[d < 8 ? 2 : d < 14 ? 1 : LV && d > 15 ? 4 : 0] : Lite.on ? liteCoins[d < (P1 ? 5 : 4.4) ? (gfx ? 3 : 2) : d < (P1 ? 8 : TOTAL > 30000 ? 6 : 7) ? (gfx && P1 ? 2 : 1) : LV && d > (TOTAL > 30000 ? 10.5 : 15) ? 4 : 0] : d < sharp * .55 ? coinGeo : d < sharp * 1.2 ? coinMid : coinFar; }
    if (shadeDirty && (shadeWait -= .25) <= 0) { shadeDirty = false; shadeWait = touch ? PAINTED ? .5 : 1 : .25; redrawShade(); }
    if (Lite.on && (liteIn -= .25) < 0) { liteIn = 1; Lite.apply(); }
    for (const q of relics) if (q.where !== 'hand') q.outer.visible = q.move || q.outer.position.distanceTo(c) < (touch ? 14 : 25);
  }
  webs.update(dt); if (bubbles) bubbles.update(dt, t); if (pet) pet.update(dt, t); if (chores) chores.update(dt, t); decor.update(dt, t);
  { const news = bird.update(dt, t); if (news === 'landed') Sfx.squeak(); }
  if (mode === 'play' && !Star.run && !bird.busy && given() > 200 && (birdIn -= dt) < 0) {
    birdIn = 170 + Math.random() * 130;
    for (let k = 0; k < 30; k++) { const a = yaw + (Math.random() - .5) * 1.3, d = 2.6 + Math.random() * 2.2, x = player.x - Math.sin(a) * d, z = player.z - Math.cos(a) * d;
      const h = LV ? HALL.ground(x, z, player.y) : 0; if (Math.abs(x) < HALF_X - 2 && Math.abs(z) < HALF_Z - 1.6 && (LV ? h !== null && Math.abs(h - player.y) < 1 && !blocked(x, z, .4, h) : !kept(x, z) && !blocked(x, z, .4))) { bird.come(x, h + smoothHeight(x, z, LV ? h : undefined), z); toast(L.t('Egy szarka surrant be!'), L.t('Kapd el, mielőtt elviszi a zsákmányt!'), 3500); break; } }
  }
  twinkle(dt); updateMarks(t); dust.rotation.y = Math.sin(t * .05) * .1; dust.position.y = Math.sin(t * .2) * .2;
}
let fps = 60;
function frame(now) {
  if (touch && now - last < 10) { requestAnimationFrame(frame); return; } // a 120 Hz screen gets 60 steady frames instead of a hot phone
  const raw = (now - last) / 1000; last = now; const dt = clamp(raw, 0, .05);
  if (raw < .5) fps += (1 / Math.max(raw, .004) - fps) * .02;
  if (mode !== 'pause' && mode !== 'fly') { // the balloon draws its own departure
    try { step(dt); } catch (e) { setTimeout(() => { throw e; }); } // one bad moment must not stop the picture for good
    if (touch && (mode === 'shop' || mode === 'tree' || mode === 'map' || mode === 'looks' || mode === 'stars')) { requestAnimationFrame(frame); return; } // hidden behind the panel: spare the battery
    if (window.Light) Light.update(); Lite.update(camera); FX.setFocus(mode === 'talk' ? .5 : mode === 'shop' || mode === 'tree' ? 1 : 0); FX.render(dt);
    if (raw > .0215 && raw < .5) { if (++slow > 45) { slow = 0; if (touch && gfx === 1 && trim < 2) { slow = -90; if (!trim++) Lite.detail(Light.on ? 1 : 0, false); else { quality = .8; resize(); } } /* first a harder shadow and bare surfaces, then fewer pixels, then no shadows at all */ else if (gfx > 0 && !gfxByHand) setGfx(gfx - 1); else if (quality > .65) { quality -= .12; resize(); } } } else slow += slow > 0 ? -1 : slow < 0 ? 1 : 0;
  }
  requestAnimationFrame(frame);
}
let booted = null, arrived = false; try { arrived = !!sessionStorage.getItem('sarkanyrend-door'); sessionStorage.removeItem('sarkanyrend-door'); } catch (e) { }
function menuText() {
  const s = booted; if (!s) return;
  Prize.rank($('mrank')); { const l = ALLHALLS.filter(hallOpen); const b = (ic, s, f, more) => { const e = document.createElement('button'); e.className = 'q'; e.innerHTML = window.ICONS && ICONS[ic] || ''; e.append(t(s)); if (more) { const q = document.createElement('span'); q.className = 'hst'; q.textContent = more; e.append(q); } e.onclick = () => { Sfx.init(); f(); }; return e; };
    $('halls').hidden = false; $('halls').replaceChildren(...(l.length > 1 ? [b('map', 'Hová utazzunk?', openMap, Prize.total() ? Prize.sumLine() : '')] : []), b('look', 'Kinézet', UI.openLooks)); }
  $('mtitle').textContent = t(P1 ? 'Sárkányrend' : HALL.name); $('mtext').textContent = t(P4 ? TALE ? TALE.menu : PLACES[PART.n] : P3 ? 'A felhők fölött, a világ tetején áll Morgó csillagvizsgálója. Háromszáz éve minden csillagnak nevet akart adni, aztán elaludt az elsőnél. Azóta a csillagok is alszanak.' : P2 ? 'Morgó ajtaja mögött háromszáz éve süt a nap, és senki nem söpört. Pálmák, szökőkút, és amerre nézel, kincs. Ez a terem kétszer akkora, mint az előző. A söprű is.' : $('mtext').dataset.t);
  if (arrived) { put('play', t('Belépek')); $('fresh').hidden = true; put('load', t('{0} érme és {1} ereklye van a helyén.', $('pc').textContent, $('pr').textContent)); return; }
  put('play', t(s.saved ? 'Folytatom' : 'Kezdjük a rendrakást')); $('fresh').hidden = !s.saved;
  put('load', s.moved ? t('Átköltöztettük a régi mentésedet a nagyobb terembe.') : s.saved ? t('{0} érme és {1} ereklye van a helyén.', $('pc').textContent, $('pr').textContent) : touch && innerHeight > innerWidth ? t('Fordítsd el a telefont, úgy kényelmesebb.') : t('Fülhallgatóval a legjobb.'));
}
function language() { L.page(); for (const k in vol) $('n_' + k).textContent = vol[k] ? vol[k] + '%' : t('ki'); drawTunes(); room.relabel(); drawKeys(); hints.last = hints.sig = null; refresh(); menuText(); for (const id of ['lang1', 'lang2']) $(id).value = L.lang; }
for (const id of ['lang1', 'lang2']) { $(id).innerHTML = Object.entries(L.names).map(([k, v]) => `<option value="${k}" lang="${k}">${v}</option>`).join(''); $(id).onchange = e => { L.lang = e.target.value; language(); if (mode === 'pause') openPanel(S.won); }; }
// The preview app begins where the first hall ends: everything is in place, and the door stands open.
const tidied = () => ({ ...snapshot(), stacks: '0'.repeat(stacks.length), placed: relics.map(r => r.data.id), bag: [0, 0, 0], time: 6600, won: true, scales: 600, flags: { morgo_ismer: 1, ajto: 1 },
  skills: ['g1', 'g2', 'g3', 'g4', 'v1', 'v2', 'v3', 'b1', 'b2'], items: { bag1: 1, bag2: 1, bag3: 1, grab1: 1, grab2: 1, grab3: 1, shovel1: 1, shovel2: 1, mouse1: 1, mouse2: 1 } });
function boot(data) {
  const first = data && data.v ? data : stored(), d = first || (shopNews.open && P1 ? tidied() : null);
  const moved = setup(d); if (shopNews.open && P1 && S.won) room.gate.open(true, true);
  if (!first && d) for (const [id, , , ok] of ACH) if (ok()) S.ach[id] = 1; // reached before the preview begins
  resize(); language();
  let m = false; try { m = !!localStorage.getItem('sarkanyrend-v1-mute'); sens = +localStorage.getItem('sarkanyrend-v1-sens') || 1; $('sens').value = sens; } catch (e) { }
  { const q = (k, d) => { const v = pref(k); return v === null || v === '' || isNaN(+v) ? d : +v; }; setVol('sfx', q('vol-sfx', 70), true); setVol('music', q('vol-music', 70), true); setTune(q('tune', 0)); }
  mute(m); { let q = null; try { q = localStorage.getItem('sarkanyrend-gfx2'); } catch (e) { } setGfx(q !== null ? clamp(+q || 0, 0, 2) : touch || PCAPP ? 1 : 2, q !== null); }
  booted = { saved: !!(d && S.time > 1), moved }; menuText();
  if (N && N.showAd) try { const now = JSON.parse(N.status()); for (const k of ['ads', 'privacy', 'price']) shopNews[k] = now[k]; $('adpriv').hidden = !now.privacy; if (!!now.supporter !== PART.full) gameNative('supporter', !!now.supporter); } catch (e) { }
  if (arrived && P1 && S.won) { room.gate.open(true, true); player.set(0, room.stepAt(0, -8), -8); yaw = Math.PI; } // back through the open door
  { let s = null; try { s = JSON.parse(sessionStorage.getItem('sarkanyrend-spot')); sessionStorage.removeItem('sarkanyrend-spot'); } catch (e) { } // where the player stood when another look was chosen
    if (s && s.n === PART.n && Array.isArray(s.at) && s.at.length === 5 && s.at.every(Number.isFinite)) { const [x, y, z] = s.at; if (LV) { player.set(x, y, z); feet = floorHere = y; } else player.set(x, smoothHeight(x, z) + room.stepAt(x, z), z); yaw = s.at[3]; pitch = s.at[4]; } }
  $('play').disabled = false; window.claude?.hot?.snapshot?.(snapshot);
  if (!window.TEST) requestAnimationFrame(frame);
}
const nearCoinAt = (x, z) => { const y = level0(); for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) if (heightAt(x + a * CELL, z + b * CELL, y)) return true; return false; };
window.Game = { S, relics, stacks, room, renderer, scene, camera, player, TOTAL, step, act, pick, place, deliver, takeCoins, summon, useVision, snapshot, setup, coins,
  get mode() { return mode; }, set mode(m) { mode = m; if (m !== 'play') { letGo(); unlock(); } },
  PART: PART.n, travel, knock, get deal() { return shopNews; }, focusOn: who => { if (who === 'bogyo' && PLACE) return { x: HALL.stall[0], y: HALL.stall[1] + 1.7, z: HALL.stall[2] }; if (who === 'bogyo') return { x: HALL.stallX, y: 1.7, z: HALF_Z - 1.1 }; const g = room.dragon.group; g.updateWorldMatrix(true, false); return V(.96, S.won ? 1.41 : .65, .18).applyMatrix4(g.matrixWorld); },
  look, setLook, setFeet(v) { feet = floorHere = v; vy = air = 0; }, bubbles, pet, nearestRelic, CATS, TREE, TREE2, TREE3, skyOpen, goldOpen, SKILL, power, catchBubble, coinRain, dragonFire, openMap, CHORE, SHOP, ACH, drop, rate, grab, xp, chores, decor, DECOR, tended, refill, tend, board, webs, bird, fullStacks, askGift, giftsLeft, GIFTS, setGfx, get gfx() { return gfx; }, get news() { return shopNews; }, TOUCH: touch, has, own, points, level, capacity, placedCount, shelfCount, given, shelfFull, earn, refresh, save, toast, lock, startPlay, syncMice, growTree, progress, vortex, bomb, sendHome, goldSlide, hop, dragonPuff, useNow, recharging, special, effect, hands, pace, setTune, setVol, vol, get tune() { return tune; }, get slide() { return slide; }, get ride() { return ride; }, startRide, base, blocked, get feet() { return feet; }, lean, get waits() { return { homeWait, bombWait, vortexWait, summonWait, visionWait }; }, mice, startCompass() { compass = Math.max(0, compass) + 120; }, get lost() { return relics.some(r => r.where === 'floor'); },
  get target() { return target; }, face(y, p) { yaw = y; pitch = p; }, press(v) { acting = v; pressed = v; }, draw() { if (window.Light) Light.update(); Lite.update(camera); FX.setFocus(mode === 'talk' ? .5 : mode === 'shop' || mode === 'tree' ? 1 : 0); FX.render(); } };
const inner = { heap: (x, z, g) => smoothHeight(x, z, LV ? g : undefined), blocked: (x, z, r, y) => blocked(x, z, r, y), pace, vel, touch, get air() { return air; },
  launch(y) { vy = y; air = Math.max(air, .02); if (LV) feet = player.y + air; second = 0; },
  warp(x, y, z, a) { if (ride) ride = null; vel.set(0, 0, 0); vy = air = 0; second = 0; if (LV) { const h = HALL.ground(x, z, y + .3); floorHere = h === null ? y : h; feet = floorHere + smoothHeight(x, z, floorHere); player.set(x, feet, z); } else player.set(x, room.stepAt(x, z) + smoothHeight(x, z), z); if (a !== undefined) { yaw = a; pitch = -.08; } movePlayer(.001); },
  quiet(on) { if (on) { $('offer').hidden = true; if (bird.here) bird.leave(false); wasAt = null; slide = Math.min(slide, .01); heat = 0; } refresh(); }, room: () => capacity() - bagged() };
Star.init(window.Game, inner); Prize.init(window.Game, inner);
if (window.Guide) Guide.init(window.Game, { touch, chest: chestBox, shelf: shelfBox, npc: npcBox, yaw: () => yaw, acting: () => acting, price: id => window.UI.price(SHOP.find(i => i.id === id)),
  top: (x, z) => heightAt(x, z), bare: r => r.pos.y + .4 >= r.base + heightAt(r.pos.x, r.pos.z), stand(x, z, y, p) { player.set(x, room.stepAt(x, z) + smoothHeight(x, z), z); vel.set(0, 0, 0); yaw = y; pitch = p; },
  pile() { let b = null, d0 = 1e9; const fx = -Math.sin(yaw), fz = -Math.cos(yaw); for (let c = 0; c < stacks.length; c++) { if (stacks[c].length < 5) continue; const x = X0 + (c % NX + .5) * CELL, z = Z0 + (Math.floor(c / NX) + .5) * CELL, dx = x - player.x, dz = z - player.z, d = Math.hypot(dx, dz); if (d < 1.2 || d > 14) continue; const q = d * (1.6 - (dx * fx + dz * fz) / d); if (q < d0) { d0 = q; b = [x, z, c]; } } return b ? V(b[0], stacks[b[2]].length * STEP + .35, b[1]) : null; } });
$('prog').onclick = () => { if (mode === 'play' && $('prog').classList.contains('pts') && !Star.run) UI.openTree(); };
window.Game.boot = () => { if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data); };
})();
