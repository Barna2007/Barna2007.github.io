// Sárkányrend – conversations with Morgó (dragon) and Bogyó (bat merchant).
// Plain data + tiny helpers; no DOM, no THREE. The engine supplies ctx (see CONTRACT2 / dialog brief).
// Option order is part of the save format (once-options are stored by index): append, never reorder.
(function () {
  'use strict';

  // ---------- quests ----------
  const quests = {
    csesze: {
      title: 'Óriásnagyi csészéje a helyére',
      hint: 'Keresd meg az óriási csészét, és tedd a Kelyhek polcára.',
      done: c => c.placed('orias_csesze')
    },
    erme: {
      title: 'Negyven százaléknyi érme a ládákba',
      hint: 'Hordd az érméket a színükhöz illő ládákba, amíg el nem éred a 40%-ot.',
      done: c => c.pct >= 40
    },
    koszive: {
      title: 'Morgó kőszíve kerüljön a polcra',
      hint: 'Keresd meg Morgó Pót-Kőszívét, és tedd a Drágakövek polcára.',
      done: c => c.placed('morgo_koszive')
    },
    bolt: {
      title: 'Vásárolj valamit Bogyónál',
      hint: 'Költs el legalább egy pikkelyt Bogyó standjánál.',
      done: c => c.spent > 0
    },
    konyvek: {
      title: 'Teljes könyvespolc',
      hint: 'Tedd mind a hat könyvet a Könyvek polcára.',
      done: c => c.shelfDone(2)
    },
    takaro: {
      title: 'A tojástakaró nyomában',
      hint: 'Tegyél a helyére 25 ereklyét: a takaró valahol a kupac alján lapul.',
      done: c => c.relics >= 25
    },
    // the glass garden
    locsol: {
      part: 2, title: 'Tizenkét szomjas virág',
      hint: 'Merítsd meg a kannát a szökőkútnál, és locsolj meg tizenkét virágot.',
      done: c => c.part === 2 && c.chores >= 12
    },
    kanna: {
      part: 2, title: 'A Szunyókáló Kanna a polcra',
      hint: 'Keresd meg a Szunyókáló Kannát, és tedd a Teáskannák polcára.',
      done: c => c.placedHere('alvo_kanna')
    },
    disz: {
      part: 2, title: 'Valami szép a kertbe',
      hint: 'Vegyél egy kerti díszt Bogyónál, és hagyd kint.',
      done: c => c.part === 2 && c.decor > 0
    },
    szarka: {
      part: 2, title: 'Ijeszd el a szarkát kétszer',
      hint: 'Ha leszáll a szarka, menj oda hozzá, és kapd el, mielőtt elviszi a zsákmányt.',
      done: c => c.birds >= 2
    },
    flotta: {
      part: 2, title: 'Kacsa kapitány és a hajója',
      hint: 'Kacsa kapitány a Játékok polcára, a papírhajó a Hajók polcára való.',
      done: c => c.placedHere('kacsa_kapitany') && c.placedHere('papirhajo')
    },
    tojasok: {
      part: 2, title: 'Teljes tojáspolc',
      hint: 'Tedd mind a hat tojást a Tojások polcára.',
      done: c => c.part === 2 && c.shelfHere(4)
    },
    // the star tower
    csillagok: {
      part: 3, title: 'Ébressz fel tizenkét csillagot',
      hint: 'Gyűjts csillagport a nagy távcsőnél, és gyújts meg tizenkét csillagot.',
      done: c => c.part === 3 && c.chores >= 12
    },
    parna: {
      part: 3, title: 'Morgó kedvenc párnája',
      hint: 'Keresd meg Morgó párnáját, és tedd a Párnák polcára.',
      done: c => c.placedHere('sarkany_parna')
    },
    torta: {
      part: 3, title: 'Az elfelejtett születésnap',
      hint: 'Keresd meg a születésnapi tortát, és tedd a Sütemények polcára.',
      done: c => c.placedHere('szuletesnapi_torta')
    },
    level: {
      part: 3, title: 'A háromszáz éves levél',
      hint: 'Keresd meg azt a postaládát, amelyikben még van egy levél, és tedd a Postaládák polcára.',
      done: c => c.placedHere('elveszett_level')
    },
    // pirate cove: Tekla, the sea serpent
    teendo4: {
      part: 4, title: 'Tizenkét parti lámpás',
      hint: 'Vegyél parazsat a tábortűznél, és gyújts meg tizenkét lámpást a stégeken.',
      done: c => c.part === 4 && c.chores >= 12
    },
    papagaj: {
      part: 4, title: 'A kapitány papagája',
      hint: 'Keresd meg a kapitány papagáját, és tedd a Papagájok polcára.',
      done: c => c.placedHere('kapitany_papagaj')
    },
    palack: {
      part: 4, title: 'Az első palackposta',
      hint: 'Keresd meg az első palackpostát, és tedd a Palackposták polcára.',
      done: c => c.placedHere('elso_palackposta')
    },
    // crystal mine: Göröngy, the mole
    teendo5: {
      part: 5, title: 'Tizenkét fakó kristály',
      hint: 'Meríts fényvizet a tóból, és önts belőle tizenkét fakó kristályra.',
      done: c => c.part === 5 && c.chores >= 12
    },
    vakond: {
      part: 5, title: 'A vezér-vakond a helyére',
      hint: 'Keresd meg a vezér-vakondot, és tedd a Vakondok polcára.',
      done: c => c.placedHere('vezer_vakond')
    },
    ostojas: {
      part: 5, title: 'Egy tojás, amelyik még meleg',
      hint: 'Keresd meg az őskori tojást, és tedd az Ősleletek polcára.',
      done: c => c.placedHere('oskori_tojas')
    },
    // giants’ library: Rozália, the giant grandmother
    teendo6: {
      part: 6, title: 'Tizenkét elfakult könyv',
      hint: 'Meríts tintát az óriás tintatartóból, és töltsd fel vele tizenkét fakó könyv betűit.',
      done: c => c.part === 6 && c.chores >= 12
    },
    bagoly: {
      part: 6, title: 'Az alvó könyvtáros',
      hint: 'Keresd meg az alvó baglyot, és tedd a Baglyok polcára.',
      done: c => c.placedHere('alvo_bagoly')
    },
    tekercs: {
      part: 6, title: 'A mese, amelynek nincs vége',
      hint: 'Keresd meg a befejezetlen tekercset, és tedd a Tekercsek polcára.',
      done: c => c.placedHere('befejezetlen_tekercs')
    },
    // mushroom forest: Moha, the spirit of the wood
    teendo7: {
      part: 7, title: 'Tizenkét álmos szentjánosbogár',
      hint: 'Vegyél mézet a kaptárból, és ébressz fel vele tizenkét szentjánosbogarat.',
      done: c => c.part === 7 && c.chores >= 12
    },
    suni: {
      part: 7, title: 'Süni úr végre megérkezik',
      hint: 'Keresd meg Süni urat, és tedd a Sünik polcára.',
      done: c => c.placedHere('suni_ur')
    },
    tunder: {
      part: 7, title: 'A kétszobás tündérpalota',
      hint: 'Keresd meg a tündérpalotát, és tedd a Tündérházak polcára.',
      done: c => c.placedHere('tunder_palota')
    },
    // ice palace: Dénes, the snow giant
    teendo8: {
      part: 8, title: 'Tizenkét didergő pingvinfióka',
      hint: 'Vegyél sálat a kandalló melletti kosárból, és adj tizenkét pingvinfiókára.',
      done: c => c.part === 8 && c.chores >= 12
    },
    pingvin: {
      part: 8, title: 'A legkisebb pingvin',
      hint: 'Keresd meg a legkisebb pingvint, és tedd a Pingvinek polcára.',
      done: c => c.placedHere('legkisebb_pingvin')
    },
    csucs: {
      part: 8, title: 'Csillag a fa tetejére',
      hint: 'Keresd meg a csillagdíszt, és tedd a Díszgömbök polcára.',
      done: c => c.placedHere('csillagdisz')
    },
    // the sand castle: Berta, the camel
    teendo9: {
      part: 9, title: 'Tizenkét leomlott homoktorony',
      hint: 'Lapátolj vizes homokot az oázis partján, és építs újjá tizenkét homoktornyot.',
      done: c => c.part === 9 && c.chores >= 12
    },
    nyakorv: {
      part: 9, title: 'Berta csengős nyakörve',
      hint: 'Keresd meg Berta nyakörvét, és tedd a Tevék polcára.',
      done: c => c.placedHere('berta_nyakorve')
    },
    homokora: {
      part: 9, title: 'Az első öt perc',
      hint: 'Keresd meg az első homokórát, és tedd a Homokórák polcára.',
      done: c => c.placedHere('elso_homokora')
    },
    // the palace under the sea: Kornél, the whale
    teendo10: {
      part: 10, title: 'Tizenkét unatkozó kagyló',
      hint: 'Meríts homokszemeket a nagy tálból, és adj belőlük tizenkét unatkozó kagylónak.',
      done: c => c.part === 10 && c.chores >= 12
    },
    fesu: {
      part: 10, title: 'Fésű egy kopasz bálnának',
      hint: 'Keresd meg Kornél fésűjét, és tedd a Fésűk polcára.',
      done: c => c.placedHere('kornel_fesuje')
    },
    holdgyongy: {
      part: 10, title: 'A gyöngy, amelyet betakargattak',
      hint: 'Keresd meg a holdgyöngyöt, és tedd a Gyöngyök polcára.',
      done: c => c.placedHere('holdgyongy')
    },
    // the cloud railway: Pihe, the cloud
    teendo11: {
      part: 11, title: 'Tizenkét duzzogó felhőcske',
      hint: 'Meríts festéket a szivárvány lábánál, és színezz ki tizenkét szürke felhőcskét.',
      done: c => c.part === 11 && c.chores >= 12
    },
    borond: {
      part: 11, title: 'Az állomásfőnök bőröndje',
      hint: 'Keresd meg Pihe bőröndjét, és tedd a Bőröndök polcára.',
      done: c => c.placedHere('pihe_borondje')
    },
    vonatjegy: {
      part: 11, title: 'A vonat, amelyik még vár',
      hint: 'Keresd meg az arany vonatjegyet, és tedd a Vonatjegyek polcára.',
      done: c => c.placedHere('arany_vonatjegy')
    },
    // the haunted castle: Lepedő úr, the ghost butler
    teendo12: {
      part: 12, title: 'Tizenkét gyűrött szellemke',
      hint: 'Melegítsd fel a vasalót az üstnél, és simíts ki tizenkét gyűrött szellemkét.',
      done: c => c.part === 12 && c.chores >= 12
    },
    kisszellem: {
      part: 12, title: 'Aki csak kérdezve tud huhogni',
      hint: 'Keresd meg a legkisebb szellemet, és tedd a Szellemek polcára.',
      done: c => c.placedHere('legkisebb_szellem')
    },
    portre: {
      part: 12, title: 'Az elmosódott családi kép',
      hint: 'Keresd meg a családi portrét, és tedd a Portrék polcára.',
      done: c => c.placedHere('csaladi_portre')
    },
    // the sweets factory: Karamella, the baking bear
    teendo13: {
      part: 13, title: 'Tizenkét didergő cukorka',
      hint: 'Tépj celofánt a nagy tekercsről, és csomagolj be tizenkét cukorkát.',
      done: c => c.part === 13 && c.chores >= 12
    },
    habvero: {
      part: 13, title: 'A habverő, amely felhőt vert',
      hint: 'Keresd meg Karamella habverőjét, és tedd a Habverők polcára.',
      done: c => c.placedHere('karamella_habveroje')
    },
    mezessziv: {
      part: 13, title: 'A szív, amelybe senki sem harapott',
      hint: 'Keresd meg a mézeskalács szívet, és tedd a Mézeskalácsok polcára.',
      done: c => c.placedHere('sziv_mezeskalacs')
    },
    // the giant toy shop: Rugó, the jack-in-the-box
    teendo14: {
      part: 14, title: 'Tizenkét lejárt játékegér',
      hint: 'Vegyél kulcsot a kulcsos dobozból, és húzz fel tizenkét játékegeret.',
      done: c => c.part === 14 && c.chores >= 12
    },
    kisocs: {
      part: 14, title: 'A kisöcs, aki nem mer kiugrani',
      hint: 'Keresd meg Rugó kisöccsét, és tedd a Bábok polcára.',
      done: c => c.placedHere('rugo_kisocsese')
    },
    kirakos: {
      part: 14, title: 'A kép, amelyből hiányzik egy darab',
      hint: 'Keresd meg az elveszett kirakóst, és tedd a Kirakósok polcára.',
      done: c => c.placedHere('elveszett_kirakos')
    }
  };
  // Quests offered from the errands menu, in this order (takaro comes from its own story).
  const OFFERS = [[], ['csesze', 'erme', 'koszive', 'bolt', 'konyvek'], ['locsol', 'kanna', 'disz', 'szarka', 'flotta', 'tojasok'], ['csillagok', 'parna', 'torta', 'level'],
    ['teendo4', 'papagaj', 'palack'], ['teendo5', 'vakond', 'ostojas'], ['teendo6', 'bagoly', 'tekercs'], ['teendo7', 'suni', 'tunder'], ['teendo8', 'pingvin', 'csucs'],
    ['teendo9', 'nyakorv', 'homokora'], ['teendo10', 'fesu', 'holdgyongy'], ['teendo11', 'borond', 'vonatjegy'],
    ['teendo12', 'kisszellem', 'portre'], ['teendo13', 'habvero', 'mezessziv'], ['teendo14', 'kisocs', 'kirakos']];
  const REWARD = {
    csesze: 30, erme: 50, koszive: 40, bolt: 40, konyvek: 80, takaro: 80,
    locsol: 80, kanna: 60, disz: 60, szarka: 70, flotta: 90, tojasok: 120, csillagok: 100, parna: 80, torta: 100, level: 150,
    teendo4: 100, papagaj: 80, palack: 150, teendo5: 100, vakond: 80, ostojas: 150, teendo6: 100, bagoly: 80, tekercs: 150, teendo7: 100, suni: 80, tunder: 150, teendo8: 100, pingvin: 80, csucs: 150,
    teendo9: 120, nyakorv: 100, homokora: 180, teendo10: 120, fesu: 100, holdgyongy: 180, teendo11: 120, borond: 100, vonatjegy: 180,
    teendo12: 120, kisszellem: 100, portre: 180, teendo13: 120, habvero: 100, mezessziv: 180, teendo14: 120, kisocs: 100, kirakos: 180
  };

  const isActive = (c, id) => c.active(id) && !c.finished(id);
  const isNew = (c, id) => !c.active(id) && !c.finished(id);
  const isReady = (c, id) => isActive(c, id) && quests[id].done(c);
  const activeIds = c => Object.keys(quests).filter(id => isActive(c, id) && ((quests[id].part || 1) === c.part || isReady(c, id))); // those of another hall wait there
  const offered = c => { const here = OFFERS[c.part]; return here.filter(id => isActive(c, id)).length >= 3 ? [] : here.filter(id => isNew(c, id)).slice(0, 2); };

  const running = c => OFFERS[c.part].filter(id => isActive(c, id) && !quests[id].done(c)).slice(0, 3); // quests start by themselves: he tells the story behind those under way
  const offer = id => c => offered(c).includes(id) || running(c).includes(id);
  const ready = id => c => isReady(c, id);
  const accept = id => c => { if (isNew(c, id)) c.quest(id); };
  const handIn = id => c => {
    if (c.finished(id)) return;
    if (!c.active(id)) c.quest(id);
    c.finish(id);
    c.give(REWARD[id]);
    c.point(1);
  };

  // ---------- one-time rewards ----------
  const once = (flag, pikkely, point) => c => {
    if (c.flag(flag)) return;
    c.set(flag);
    if (pikkely) c.give(pikkely);
    if (point) c.point(point);
  };
  const set = flag => c => { if (!c.flag(flag)) c.set(flag); };

  const RIDDLES = ['tal1', 'tal2', 'tal3', 'tal4', 'tal5'];
  const nextRiddle = c => RIDDLES.find(r => !c.flag(r));
  const isRiddle = id => c => nextRiddle(c) === id;

  // ---------- relics Morgó has something to say about ----------
  const TALES = ['hetfo_korona', 'feneketlen_kupa', 'harapos_lexikon', 'etelka_fejsze', 'gyanus_gyemant',
    'fazek_korona', 'joreggelt_buzogany', 'borostyan_bela', 'lejart_szerelem', 'tilos_konyv'];
  const heard = (c, id) => c.flag('mese_' + id);
  const tellable = c => TALES.filter(id => c.placed(id) && !heard(c, id)).slice(0, 3);
  const tale = (id, t) => ({ t, to: 'e_' + id, if: c => tellable(c).includes(id), do: set('mese_' + id) });

  const blanketOpen = c => isNew(c, 'takaro');
  const openShop = c => { set('bogyo_ismer')(c); c.openShop(); };
  const warm = c => c.mood >= 6;

  const offerNode = (id, text, yes, cheeky, already) => ({
    who: 'morgo', text, opts: [
      { t: yes, to: 'elfogadva', if: c => !quests[id].done(c), do: accept(id) },
      { t: cheeky, to: 'elfogadva', if: c => !quests[id].done(c), do: accept(id) },
      { t: already, to: 'kesz_' + id, if: c => quests[id].done(c), do: handIn(id) },
      { t: 'Ezt most nem vállalom.', to: 'megbizasok' }
    ]
  });
  const thanksNode = (text, a) => ({
    who: 'morgo', text, opts: [
      { t: a, to: 'hub', mood: 1 },
      { t: 'Megyek is tovább.', to: null }
    ]
  });
  const taleNode = (text, a, moodA, b, moodB) => ({
    who: 'morgo', text, opts: [
      { t: a, to: 'ereklye', mood: moodA },
      { t: b, to: 'ereklye', mood: moodB }
    ]
  });
  const riddleNode = (id, text, answers, right, reward) => ({
    who: 'morgo', text, opts: answers.map((t, i) => (i === right
      ? { t, to: 'tal_jo', do: once(id, reward[0], reward[1]) }
      : { t, to: 'tal_rossz' })).concat({ t: 'Ezen még gondolkodom.', to: 'hub' })
  });

  // ---------- the five halls of the five keys, and the six of the postcards ----------
  const HALLKEY = { 4: 'kal', 5: 'bany', 6: 'konyv', 7: 'gomba', 8: 'jeg', 9: 'homok', 10: 'viz', 11: 'felho', 12: 'szellem', 13: 'cukor', 14: 'jatek' }; // node prefixes: <key>_elso, <key>_vege
  // Morgó's greeting: tidy, from 75 %, from 50 %, from 25 %, before that; then the closing question
  const HUB = {
    4: ['Olyan rend van, hogy a dagály megtörli a lábát, mielőtt bejön.',
      'Kifeküdtem a partra napozni. Jött egy hullám, megnézett, és udvariasan megkerült.',
      'Megforgattam a kalózhajó kormányát. Továbbra is zátonyon ül, de most már a jó irányba.',
      'Kagylót tartottam a fülemhez, hogy halljam a tengert. Aztán eszembe jutott, hogy ott van mögöttem.',
      'Hallod a hullámokat? Egész nap jönnek-mennek, és semmit sem raknak el. Rokon lelkek.',
      ' Miben segíthetek? A lábam a homokban van, de a fülem szabad.'],
    5: ['Minden kristály ragyog, a csillék sorban állnak. A visszhang azt mondta: „Nahát!” Pedig senki sem szólt.',
      'Megszámoltam a cseppköveket. Egyet kétszer, mert közben nőtt.',
      'Beültem egy csillébe. A csille leült alattam. Most mindketten pihenünk.',
      'Idelent sosincs reggel. Háromszáz éve keresek egy ilyen helyet.',
      'Óvatosan, sötét van! Vagy csukva a szemem. Várj, megnézem. …Sötét is van.',
      ' Miben segíthetek? Csak halkan, a visszhang mindent továbbad.'],
    6: ['Minden könyv a helyén. Olyan csend van, hogy hallani, amint az ábécé sorba áll.',
      'Kivettem egy könyvet, és visszatettem. Ugyanoda! Rozália szerint ezzel már segédkönyvtáros vagyok.',
      'Ma elolvastam egy egész oldalt. Kép volt rajta, de attól az még oldal.',
      'Az óriások a kisbetűt is nagyban írják. Egy vessző mögött kényelmesen elfér egy sárkány.',
      'Csss! Itt tilos rohangálni, hangoskodni és horkolni. Kettőt betartok.',
      ' Miben segíthetek? Suttogj, különben Rozália is suttog.'],
    7: ['Rend van az erdőben! A gombák kihúzták magukat, a csigák pedig siettek. Egészen idáig.',
      'Végigmentem a függőhídon. Utána a híd kért egy kis szünetet.',
      'Egy csiga elindult hozzám látogatóba. Azt üzente, jövő héten itt van. Végre valaki, aki tartja a tempót.',
      'Errefelé minden levél ott marad, ahová leesett, és mindenki gyönyörködik benne. Bezzeg nálam!',
      'Puha ez a gomba. Csak ki akartam próbálni. Tegnapelőtt óta próbálom.',
      ' Miben segíthetek? A gomba rugózik, de figyelek.'],
    8: ['Halkan, alszanak! Én őrködöm. Háromszáz évig gyakoroltam a mozdulatlanságot, és végre hasznát veszem. Hat képeslap is jött, de arról csak suttogva.',
      'Kipróbáltam a csúszdát. Felfelé nem megy, de lefelé nagyon tehetséges vagyok.',
      'Láttad a leheletemet? Kis felhő lett belőle. Mire nevet adtam neki, elment. De szép volt.',
      'Körém gyűltek a pingvinek, mert azt hitték, kályha vagyok. Nem javítottam ki őket. Egy kicsit az vagyok.',
      'Brr. A farkam már a kandallónál van. A többi részem majd utánajön.',
      ' Miben segíthetek? Húzódj közelebb a tűzhöz!'],
    9: ['Rend van a sivatagban! Minden homokszem a helyén. Megkérdeztem őket, egyik sem panaszkodott.',
      'Kisétáltam az oázishoz inni, és az oázis megvárt. Délibábbal ezt ne próbáld!',
      'Rá akartam ülni egy repülő szőnyegre. Végigmért, és azt mondta, ő mostantól futószőnyeg.',
      'Láttam egy délibábot: rend volt benne. Odamentem, és még mindig rend volt. Kiderült, hogy csak te jártál ott.',
      'Itt nem kell kirázni a szőnyeget. Mire visszatennéd, ugyanannyi homok lenne rajta. Bölcs egy hely.',
      ' Miben segíthetek? Meleg van, lassan gondolkodom.'],
    10: ['Minden gyöngy a helyén, a csikóhalak sorban állnak. Ma átúszott a termen egy egész halraj, és egyik sem ment neki semminek.',
      'Egy csikóhal elhívott lovagolni. Hosszan méregettük egymást, aztán megegyeztünk, hogy inkább sétálunk.',
      'Bemutatkozott nekem egy polip. Nyolcszor fogtunk kezet, a végére egészen összebarátkoztunk.',
      'Idelent mindenki buborékokban beszél. Én is szoktam, álmomban. Azt mondják, folyékonyan.',
      'Bebújtam ebbe a kagylóba, és rögtön rám akarta hajtani a fedelét. Ilyen figyelmes ágyam még nem volt.',
      ' Miben segíthetek? Ha buborékolok, az igent jelent.'],
    11: ['Minden vonat percre pontos! Reggel az egyik még rám is füttyentett. Hiába, jól áll nekem a felhő.',
      'A kilátónál sárkányt eregettek. Papírból. Egy órán át integettem neki, de nem köszönt vissza. Ezek a mai fiatalok!',
      'Tanácsot kértem egy szélkakastól. Mindenben egyetértett velem. Aztán fordult a szél.',
      'A felhők sorban állnak, hogy rájuk feküdjek. Sosem volt még ilyen népszerű a hasam.',
      'Feküdtél már felhőn? Olyan, mintha a semmi megölelne. A semmihez értek, és ez az igazi.',
      ' Miben segíthetek? Csak szelíden, Pihe könnyen elered.'],
    12: ['Olyan rend van a kastélyban, hogy a szellemek a szomszédba járnak át félni.',
      'Éjfélkor mindenki kísérteni indult, és engem is hívtak. Utánanéztem: fekve is lehet.',
      'Az éjjel átment rajtam egy szellem. Bocsánatot kért, és megjegyezte, hogy belülről is nagyon kényelmes vagyok.',
      'Az itteni macskáknak kilenc életük van, és mind a kilencet átalusszák. Ezt nevezem időbeosztásnak!',
      'Függönyös ágy! Ha összehúzom, senki sem látja, hogy alszom. Legfeljebb hallja. A szomszéd faluban is.',
      ' Miben segíthetek? Csak halkan, Lepedő úr már így is a csilláron van.'],
    13: ['Minden cukorka a helyén, és csak hármat ettem meg. Három kicsit. Meg egy nagyot. Meg a nagynak a dobozát.',
      'Karamella masnit akart kötni a derekamra, de elfogyott a szalag. Ilyen szépen még senki sem mondta, hogy jól nézek ki.',
      'Leültem egy gumicukorra. Mire felálltam, már ketten álltunk fel.',
      'Karamella mindenkinek osztott fogkefét. Az enyémnek nyele van, és eddig a folyosót söpörték vele.',
      'Pillecukron fekszem. Nem tudom, én süllyedek-e, vagy ő nő. Egyikünk sem firtatja.',
      ' Miben segíthetek? Teli szájjal is figyelek.'],
    14: ['Hajnalig ünnepeltünk, és végig ébren voltam! Most lefekszem egy kicsit. Ezúttal mindenki tudja, miért.',
      'Készül itt valami. Ha megfordulok, mindenki fütyörészni kezd, és Rugó dobozából kilóg egy fél lufi.',
      'Tisztelegtek nekem az ólomkatonák. Visszatisztelegtem, erre ők is. Dél óta csináljuk, és senki sem meri abbahagyni.',
      'Beszálltam egy kisautóba. Mármint a nagylábujjam. A többi részem gyalog jött.',
      'Egy ajándékdobozban ébredtem. Ezek szerint valaki nagyon szerencsés lesz velem.',
      ' Miben segíthetek? Suttogj, mert ha Rugó meghallja, akkor mindenki.']
  };
  const hallSay = c => HUB[c.part][c.tidy ? 0 : c.herePct >= 75 ? 1 : c.herePct >= 50 ? 2 : c.herePct >= 25 ? 3 : 4];
  const BHUB = {
    4: 'Kikötöttem! A gerendámat árbocnak nézték, nem javítottam ki őket. Itt minden vevő tengerész, és minden tengerész alkudozik. Te ugye nem vagy tengerész? Mivel szolgálhatok?',
    5: 'Végre egy rendes hely! Sötét, nyirkos, és mindenütt van plafon. Anyám büszke lenne rám. A kristályokat ne nézegesd sokáig, elvonják a figyelmet az áruról. Mivel szolgálhatok?',
    6: 'Csss! Itt suttogva kell árulni. Kölcsönözni nem lehet nálam, de a késedelmi díj gondolata őszintén megihletett. Mivel szolgálhatok, kedves olvasó? Akarom mondani, vevő?',
    7: 'Az előbb fél órán át alkudtam egy bokorral. Kemény ellenfél: egyetlen szót sem szólt, és a végén ő nyert. Te legalább beszélsz. Mivel szolgálhatok?',
    8: 'Fagyos üdvözletem! Bepárásodott a szemüvegem, így mindenki törzsvevőnek látszik. Sálat nem árulok, azt itt ingyen adják. Üzletileg felháborító. Egyébként gyönyörű. Mivel szolgálhatok?',
    9: 'Egy felborult vödörben árulok! Más azt mondaná, lecsúsztam, de én fejjel lefelé lógok, tehát felkapaszkodtam. Homokot ne kérj, azt itt minden vevő hozza magával, a cipőjében. Mivel szolgálhatok?',
    10: 'Blubb! Elnézést, rám ragadt. Idelent minden portékám vízálló, csak a számlakönyvem ázott el. Úgyhogy ma mindenki tiszta lappal indul, még te is. Mivel szolgálhatok?',
    11: 'Egy trambulin mellé költöztem. A vevő jön, megy, jön, megy, és egyszer sem nyúl a zsebébe. Rólam meg azt hiszik, hogy éppen lefelé tartok. Mivel szolgálhatok, mielőtt felpattansz?',
    12: 'Végre egy kastély, ahol a denevér nem vendég, hanem rokon! Kilenc unokatestvérem lóg a padláson, és mind kedvezményt kér. Én meg mindnek azt mondom: „Huhú.” Mivel szolgálhatok?',
    13: 'Itt mindenki édességet osztogat, én pedig pikkelyt kérek a hasznos holmiért. Nehéz ügy! Viszont végre megmaradt valami a mellényzsebemben: beleragadt egy karamella. Mivel szolgálhatok?',
    14: 'Boltot nyitottam egy boltban! …Miért nézel így? Én nem készülök semmire. Azt a harminc lufit a saját örömömre fújtam fel, és ne is kérdezz tovább, mert elszólom magam. Mivel szolgálhatok?',
    party: 'Káposztát adtam Morgónak a születésnapjára. Egy egész fejet! Kérdezte, mivel tartozik érte. Azt mondtam: semmivel. Kereskedő szájából ez súlyos szó, azóta fekszem. Vagyis lógok. Mivel szolgálhatok?'
  };
  const meet = (n, text, a, pay = n > 8 ? 120 : 100) => ({
    who: 'morgo', text, opts: [
      { t: a, to: null, do: once('ismer' + n, pay) },
      { t: 'Kérdeznék még valamit.', to: 'hub', do: once('ismer' + n, pay) }
    ]
  });

  const nodes = {
    // ===== Morgó: first meeting =====
    elso: {
      who: 'morgo',
      text: 'Hrrr… ki az? Ha rabló vagy, a kijárat mögötted van. Ha a számlát hoztad, nem vagyok itthon. Ha viszont te vagy az új kincstáros, akkor lábujjhegyen, kérlek. Éppen rendkívül fontos semmittevést végzek.',
      opts: [
        { t: 'Én vagyok az új kincstáros. Örülök, hogy itt lehetek!', to: 'elso_kedves', mood: 1 },
        { t: 'Ez itt kincstár, vagy felborult egy szekér?', to: 'elso_pimasz', mood: -1 },
        { t: 'Munkára jelentkezem. Mennyi a fizetség?', to: 'elso_uzlet' },
        { t: 'Aludj csak, majd visszajövök.', to: null }
      ]
    },
    elso_kedves: {
      who: 'morgo',
      text: 'Milyen jól nevelt! Morgó vagyok, e csarnok ura, éke és legnagyobb bútordarabja. Háromszáz éve nem köszönt rám senki ilyen szépen. Igaz, csúnyán sem.',
      opts: [
        { t: 'Mi lenne a dolgom?', to: 'elso_kozos' },
        { t: 'Akkor éppen ideje volt.', to: 'elso_kozos' }
      ]
    },
    elso_pimasz: {
      who: 'morgo',
      text: 'Felborult szekér! Tudd meg, hogy itt szigorú rendszer uralkodik: minden ott van, ahová leesett. Morgó vagyok, és nagyra becsülöm a bátorságot. Ebéd után. Ebéd előtt kevésbé.',
      opts: [
        { t: 'Akkor ebéd után is pimasz leszek. Mi a dolgom?', to: 'elso_kozos' },
        { t: 'Bocsánat, kicsúszott. Miben segíthetek?', to: 'elso_kozos', mood: 1 }
      ]
    },
    elso_uzlet: {
      who: 'morgo',
      text: 'Egyenes beszéd, ezt szeretem. Morgó vagyok, a munkaadód. Pikkelyben fizetek: rólam hullik, neked terem. Minden elrakott holmiért jár, és garantáltan friss.',
      opts: [
        { t: 'Megegyeztünk. Mi a teendő?', to: 'elso_kozos' },
        { t: 'Vedlett pikkely? Láttam már rosszabb bért is.', to: 'elso_kozos' }
      ]
    },
    elso_kozos: {
      who: 'morgo',
      text: 'Egyszerű: az érme a színéhez illő ládába való, az ereklye a maga polcára. Én felügyelek. Csukott szemmel, mert úgy alaposabb. Nesze, húsz pikkely előleg. Vigyázz, még meleg.',
      opts: [
        { t: 'Köszönöm, neki is látok!', to: null, do: once('morgo_ismer', 20) },
        { t: 'Előbb kérdeznék még valamit.', to: 'hub', do: once('morgo_ismer', 20) }
      ]
    },

    // ===== Morgó: hub =====
    hub: {
      who: 'morgo',
      text: c => {
        const say = HUB[c.part] ? hallSay(c) : c.part === 3 ? (c.tidy ? 'Minden csillag a helyén, minden sütemény a polcon. Ha most tüsszentenék, talán a Holdig szállna. De nem fogok.'
          : c.herePct >= 75 ? 'Tegnap éjjel végigszámoltam a csillagokat. Tizenegynél ébredtem fel. Ez egyéni csúcs.'
          : c.herePct >= 50 ? 'Megint forog a nagy bolygójáték! Azt hittem, elromlott. Kiderült, hogy egy zoknim állta útját.'
          : c.herePct >= 25 ? 'Idefent olyan csend van, hogy hallani, amint a felhők egymásnak köszönnek.'
          : 'Pszt! A csillagok alszanak. Én is próbálok, de valaki csörömpöl. Ja, te vagy az? Akkor csak nyugodtan.')
          : c.part === 2 ? (c.tidy ? 'Nézd ezt a kertet! Háromszáz éve azt hittem, a szökőkút csak egy nagyon ideges pocsolya.'
          : c.herePct >= 75 ? 'Tegnap leszállt az orromra egy lepke. Nem tüsszentettem. Háromszáz év alatt ez volt a legnagyobb teljesítményem.'
          : c.herePct >= 50 ? 'Megint hallani a szökőkutat! Eddig úgy csobogott, mint aki pénzt számol.'
          : c.herePct >= 25 ? 'Az egyik pálma alól előkerült egy másik pálma. Mindketten nagyon meglepődtek.'
          : 'Ó, süt a nap! Csak öt percre dőltem le. Jövő héten szólj, ha letelt.')
          : c.won ? 'Ébren vagyok! Délelőtt! Sétálni is voltam: oda is, vissza is. Semmibe nem léptem bele. Mit szólsz hozzá, kincstáros?'
          : c.pct >= 95 ? 'Már csak pár csörrenés van hátra. Az egyik szemem egészen nyitva van, nézd csak! Na jó, félig. De az a fele nagyon éber.'
          : c.pct >= 75 ? 'Te, kincstáros, itt visszhang van! Eddig elnyelte a kupac. Köszöntem neki, és visszaköszönt. Nagyon művelt hang.'
          : c.pct >= 50 ? 'Félig rend van. Vagy félig rendetlenség, attól függ, melyik szememet nyitom ki. Ma a derűsebbiket nyitottam ki.'
          : c.pct >= 25 ? 'Képzeld, álmomban megfordultam, és egyetlen jogar sem szúrt oldalba. Furcsa volt. Kicsit hiányzott.'
          : c.pct >= 10 ? 'Az egyik sarokban már látszik a padló. Nem is emlékeztem rá, hogy van padlónk. Egészen csinos.'
          : 'Hrrr… te vagy az, kincstáros? Valami megcsörrent. Remélem, te voltál, és nem megint a bal térdem.';
        const tail = c.mood >= 8 ? ' Gyere közelebb, neked még a meleg oldalamat is átengedem.'
          : c.mood <= 2 ? ' No, mit akarsz? Röviden, és lehetőleg kedvesen.'
          : HUB[c.part] ? HUB[c.part][5]
          : c.part === 3 ? ' Miben segíthetek? Suttogva is értem.'
          : c.part === 2 ? ' Miben segíthetek? A napról nem kelek fel.'
          : c.won ? ' Miben segíthetek? Akár állva is.'
          : ' Miben segíthetek így, fektemben?';
        return say + tail;
      },
      opts: [
        { t: 'Van számomra valami megbízásod?', to: 'megbizasok' },
        { t: 'Mesélj magadról egy kicsit!', to: 'temak' },
        { t: 'Beszéljünk a kincseidről!', to: 'kincsek' },
        { t: 'Fejtörőt kérnék, vagy egy jó tanácsot.', to: 'talanyok' },
        { t: 'Most megyek. Szép álmokat!', to: null },
        { t: 'Mi van az ajtó mögött?', to: 'k_ajto', if: c => c.part === 1 && c.exists && c.won },
        { t: 'Mit keres egy hőlégballon a kertben?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy },
        { t: 'Merre visz tovább a ballon?', to: 'h_ut', if: c => c.part >= 3 && c.part < 14 && c.tidy && c.flag(c.part === 3 ? 'torony_unnep' : 'unnep' + c.part) }
      ]
    },

    // ===== Morgó: errands =====
    megbizasok: {
      who: 'morgo',
      text: c => {
        const a = activeIds(c);
        if (a.length) return 'Lássuk, mi van nálad: ' + a.map(id => '„' + quests[id].title + '”').join(', ') + '. Nem sürgetlek. Én senkit sem sürgetek.';
        if (offered(c).length) return 'Megbízás? Akad. Írtam is róla egy listát, de ráaludtam, és az arcomra ragadt. Várj, mindjárt leolvasom.';
        return 'Elfogytak a megbízásaim, mindent elintéztél. Már csak annyi a dolgod, hogy időnként hagyd, hadd köszönjem meg.';
      },
      opts: [
        { t: 'Mi ez a csésze a listán?', to: 'aj_csesze', if: offer('csesze') },
        { t: 'Mi a helyzet az érmékkel?', to: 'aj_erme', if: offer('erme') },
        { t: 'Mit jelent az, hogy „szív, sürgős”?', to: 'aj_koszive', if: offer('koszive') },
        { t: 'Miért van felírva Bogyó neve?', to: 'aj_bolt', if: offer('bolt') },
        { t: 'Mi történt a könyveiddel?', to: 'aj_konyvek', if: offer('konyvek') },
        { t: 'Elkészültem valamivel!', to: 'beadas', if: c => activeIds(c).some(id => isReady(c, id)) },
        { t: 'Beszéljünk másról.', to: 'hub' },
        { t: 'Megyek, dolgom van.', to: null },
        { t: 'Miért lógatják a fejüket a virágok?', to: 'aj_locsol', if: offer('locsol') },
        { t: 'Ki az a Szunyókáló Kanna?', to: 'aj_kanna', if: offer('kanna') },
        { t: 'Nem elég szép még a kert?', to: 'aj_disz', if: offer('disz') },
        { t: 'Miért van a listán egy madártoll?', to: 'aj_szarka', if: offer('szarka') },
        { t: 'Milyen flottáról írsz?', to: 'aj_flotta', if: offer('flotta') },
        { t: 'Mi a baj a tojásokkal?', to: 'aj_tojasok', if: offer('tojasok') },
        { t: 'Miért nem világítanak a csillagok?', to: 'aj_csillagok', if: offer('csillagok') },
        { t: 'Mi hiányzik a fejed alól?', to: 'aj_parna', if: offer('parna') },
        { t: 'Mi ez a dátum, háromszor aláhúzva?', to: 'aj_torta', if: offer('torta') },
        { t: 'Vársz valamilyen levelet?', to: 'aj_level', if: offer('level') },
        { t: 'Miért olyan sötét a part?', to: 'aj_teendo4', if: offer('teendo4') },
        { t: 'Miért van a listán, hogy „csitt”?', to: 'aj_papagaj', if: offer('papagaj') },
        { t: 'Mi az a rajz egy palackról?', to: 'aj_palack', if: offer('palack') },
        { t: 'Mitől olyan sápadtak a kristályok?', to: 'aj_teendo5', if: offer('teendo5') },
        { t: 'Ki kopácsol a föld alatt?', to: 'aj_vakond', if: offer('vakond') },
        { t: 'Miért van a listán, hogy „langyos”?', to: 'aj_ostojas', if: offer('ostojas') },
        { t: 'Hová lettek a betűk a könyvekből?', to: 'aj_teendo6', if: offer('teendo6') },
        { t: 'Ki az a „helyettes” a listán?', to: 'aj_bagoly', if: offer('bagoly') },
        { t: 'Miért végződik a listád három ponttal?', to: 'aj_tekercs', if: offer('tekercs') },
        { t: 'Miért olyan sötét este az erdő?', to: 'aj_teendo7', if: offer('teendo7') },
        { t: 'Ki futott keresztül a listádon?', to: 'aj_suni', if: offer('suni') },
        { t: 'Mit suttogott neked az a bokor?', to: 'aj_tunder', if: offer('tunder') },
        { t: 'Kinek vacog a csőre?', to: 'aj_teendo8', if: offer('teendo8') },
        { t: 'Ki hiányzik a pingvinek közül?', to: 'aj_pingvin', if: offer('pingvin') },
        { t: 'Miért üres a fa teteje?', to: 'aj_csucs', if: offer('csucs') },
        { t: 'Ki dőlt neki a tornyoknak?', to: 'aj_teendo9', if: offer('teendo9') },
        { t: 'Mit keres egy csengő a listán?', to: 'aj_nyakorv', if: offer('nyakorv') },
        { t: 'Miért van bekeretezve az „öt perc”?', to: 'aj_homokora', if: offer('homokora') },
        { t: 'Miért ásítoznak a kagylók?', to: 'aj_teendo10', if: offer('teendo10') },
        { t: 'Minek egy bálnának fésű?', to: 'aj_fesu', if: offer('fesu') },
        { t: 'Miért rajzoltál holdat a listára?', to: 'aj_holdgyongy', if: offer('holdgyongy') },
        { t: 'Min duzzognak azok a kis felhők?', to: 'aj_teendo11', if: offer('teendo11') },
        { t: 'Ki készül itt nagy útra?', to: 'aj_borond', if: offer('borond') },
        { t: 'Melyik vonat késik háromszáz éve?', to: 'aj_vonatjegy', if: offer('vonatjegy') },
        { t: 'Kinek a szennyese hever szerteszét?', to: 'aj_teendo12', if: offer('teendo12') },
        { t: 'Ki írta a listádra, hogy „hu”?', to: 'aj_kisszellem', if: offer('kisszellem') },
        { t: 'Kit ábrázol ez az elmosódott folt?', to: 'aj_portre', if: offer('portre') },
        { t: 'Mitől ragad itt minden?', to: 'aj_teendo13', if: offer('teendo13') },
        { t: 'Mi ez a habos folt a listán?', to: 'aj_habvero', if: offer('habvero') },
        { t: 'Kinek szól az a szív a listán?', to: 'aj_mezessziv', if: offer('mezessziv') },
        { t: 'Miért dőltek el az egerek?', to: 'aj_teendo14', if: offer('teendo14') },
        { t: 'Ki kiabálta tele a listádat?', to: 'aj_kisocs', if: offer('kisocs') },
        { t: 'Miért van lyuk a listád közepén?', to: 'aj_kirakos', if: offer('kirakos') }
      ]
    },
    beadas: {
      who: 'morgo',
      text: ['Máris? Én még a lista elejét olvasom. No, halljuk!', 'Elkészültél? Várj, ezt ülve akarom hallani. …Jó, fekve is megteszi.'],
      opts: [
        { t: 'A csésze ott van a kelyhek között.', to: 'kesz_csesze', if: ready('csesze'), do: handIn('csesze') },
        { t: 'Ládában van az érmék negyven százaléka.', to: 'kesz_erme', if: ready('erme'), do: handIn('erme') },
        { t: 'A kőszíved a polcon dorombol.', to: 'kesz_koszive', if: ready('koszive'), do: handIn('koszive') },
        { t: 'Vásároltam Bogyónál.', to: 'kesz_bolt', if: ready('bolt'), do: handIn('bolt') },
        { t: 'Mind a hat könyv a helyén van.', to: 'kesz_konyvek', if: ready('konyvek'), do: handIn('konyvek') },
        { t: 'Megtaláltam a takaródat.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Majd később elmondom.', to: 'hub' },
        { t: 'Tizenkét virág kivirágzott.', to: 'kesz_locsol', if: ready('locsol'), do: handIn('locsol') },
        { t: 'A kannád a polcon szunyókál.', to: 'kesz_kanna', if: ready('kanna'), do: handIn('kanna') },
        { t: 'Új dísze van a kertnek.', to: 'kesz_disz', if: ready('disz'), do: handIn('disz') },
        { t: 'A szarka kétszer is üres csőrrel távozott.', to: 'kesz_szarka', if: ready('szarka'), do: handIn('szarka') },
        { t: 'A kapitány és a hajója kikötött.', to: 'kesz_flotta', if: ready('flotta'), do: handIn('flotta') },
        { t: 'Mind a hat tojás a polcon ül.', to: 'kesz_tojasok', if: ready('tojasok'), do: handIn('tojasok') },
        { t: 'Tizenkét csillag felébredt.', to: 'kesz_csillagok', if: ready('csillagok'), do: handIn('csillagok') },
        { t: 'Meglett a párnád.', to: 'kesz_parna', if: ready('parna'), do: handIn('parna') },
        { t: 'Megtaláltam a tortát.', to: 'kesz_torta', if: ready('torta'), do: handIn('torta') },
        { t: 'Van egy leveled.', to: 'kesz_level', if: ready('level'), do: handIn('level') },
        { t: 'Tizenkét lámpás világít a parton.', to: 'kesz_teendo4', if: ready('teendo4'), do: handIn('teendo4') },
        { t: 'A papagáj a polcon ül, és fecseg.', to: 'kesz_papagaj', if: ready('papagaj'), do: handIn('papagaj') },
        { t: 'Megvan az első palackposta.', to: 'kesz_palack', if: ready('palack'), do: handIn('palack') },
        { t: 'Tizenkét kristály újra ragyog.', to: 'kesz_teendo5', if: ready('teendo5'), do: handIn('teendo5') },
        { t: 'A vezér-vakond elfoglalta a polcát.', to: 'kesz_vakond', if: ready('vakond'), do: handIn('vakond') },
        { t: 'Megvan a tojás. Még meleg.', to: 'kesz_ostojas', if: ready('ostojas'), do: handIn('ostojas') },
        { t: 'Tizenkét könyvbe hazatértek a betűk.', to: 'kesz_teendo6', if: ready('teendo6'), do: handIn('teendo6') },
        { t: 'A bagoly a polcon alszik.', to: 'kesz_bagoly', if: ready('bagoly'), do: handIn('bagoly') },
        { t: 'Megvan a mese, amelynek nincs vége.', to: 'kesz_tekercs', if: ready('tekercs'), do: handIn('tekercs') },
        { t: 'Tizenkét szentjánosbogár felébredt.', to: 'kesz_teendo7', if: ready('teendo7'), do: handIn('teendo7') },
        { t: 'Süni úr megérkezett a polcára.', to: 'kesz_suni', if: ready('suni'), do: handIn('suni') },
        { t: 'Megvan a tündérpalota.', to: 'kesz_tunder', if: ready('tunder'), do: handIn('tunder') },
        { t: 'Tizenkét pingvinen már van sál.', to: 'kesz_teendo8', if: ready('teendo8'), do: handIn('teendo8') },
        { t: 'A legkisebb pingvin a többi közt áll.', to: 'kesz_pingvin', if: ready('pingvin'), do: handIn('pingvin') },
        { t: 'Megvan a csillag a fa tetejére.', to: 'kesz_csucs', if: ready('csucs'), do: handIn('csucs') },
        { t: 'Tizenkét torony megint áll.', to: 'kesz_teendo9', if: ready('teendo9'), do: handIn('teendo9') },
        { t: 'Berta nyakörve a polcon csilingel.', to: 'kesz_nyakorv', if: ready('nyakorv'), do: handIn('nyakorv') },
        { t: 'Megvan az első homokóra.', to: 'kesz_homokora', if: ready('homokora'), do: handIn('homokora') },
        { t: 'Tizenkét kagyló gyöngyöt nevel.', to: 'kesz_teendo10', if: ready('teendo10'), do: handIn('teendo10') },
        { t: 'Kornél fésűje a helyén van.', to: 'kesz_fesu', if: ready('fesu'), do: handIn('fesu') },
        { t: 'A holdgyöngy a polcon világít.', to: 'kesz_holdgyongy', if: ready('holdgyongy'), do: handIn('holdgyongy') },
        { t: 'Tizenkét felhőcske kiderült.', to: 'kesz_teendo11', if: ready('teendo11'), do: handIn('teendo11') },
        { t: 'Pihe bőröndje a polcon várakozik.', to: 'kesz_borond', if: ready('borond'), do: handIn('borond') },
        { t: 'Megvan az arany vonatjegy.', to: 'kesz_vonatjegy', if: ready('vonatjegy'), do: handIn('vonatjegy') },
        { t: 'Tizenkét szellemke simán lebeg.', to: 'kesz_teendo12', if: ready('teendo12'), do: handIn('teendo12') },
        { t: 'A legkisebb szellem a polcon lebeg.', to: 'kesz_kisszellem', if: ready('kisszellem'), do: handIn('kisszellem') },
        { t: 'Megvan a családi portré.', to: 'kesz_portre', if: ready('portre'), do: handIn('portre') },
        { t: 'Tizenkét cukorka masnit kapott.', to: 'kesz_teendo13', if: ready('teendo13'), do: handIn('teendo13') },
        { t: 'Karamella habverője a polcon pihen.', to: 'kesz_habvero', if: ready('habvero'), do: handIn('habvero') },
        { t: 'Megvan a mézeskalács szív. Egészben.', to: 'kesz_mezessziv', if: ready('mezessziv'), do: handIn('mezessziv') },
        { t: 'Tizenkét játékegér újra szaladgál.', to: 'kesz_teendo14', if: ready('teendo14'), do: handIn('teendo14') },
        { t: 'Rugó kisöccse a bábok között ül.', to: 'kesz_kisocs', if: ready('kisocs'), do: handIn('kisocs') },
        { t: 'Megvan az elveszett kirakós.', to: 'kesz_kirakos', if: ready('kirakos'), do: handIn('kirakos') }
      ]
    },
    elfogadva: {
      who: 'morgo',
      text: ['Tudtam, hogy számíthatok rád. Addig én is dolgozom: nyitva tartom a fülemet. A bal különösen éber.',
        'Remek! Ezt ki is húzom a listáról. Vagyis majd te kihúzod. Nálam nincs toll, csak karom.',
        'Köszönöm. Ha elakadsz, ébressz fel! Ha nem akadsz el, akkor inkább ne.'],
      opts: [
        { t: 'Lenne még egy kérdésem.', to: 'hub' },
        { t: 'Indulok is.', to: null }
      ]
    },
    aj_csesze: offerNode('csesze',
      'Egyszer egy óriás nagymama járt nálam teázni. Itt felejtette a csészéjét, én pedig megígértem, hogy vigyázok rá. Azóta keresem, többnyire fekve. Visszatennéd a kelyhek közé?',
      'Szívesen megkeresem.', 'Fekve keresni? Inkább átveszem.', 'Már ott is van a polcon!'),
    kesz_csesze: thanksNode(
      'Ott van! Még a két cukor is benne! Látod, így kell vigyázni valamire: hozzá sem szabad nyúlni. Fogd ezt a pár pikkelyt, és egy kis tudást is mellé. A nagymama büszke lenne rád.',
      'Szép csésze. Örülök, hogy megkerült.'),
    aj_erme: offerNode('erme',
      'Az érméket rég be kellett volna gyűjteni. Tökéletességet nem várok, negyven százalék is megteszi. Én egész életemben negyven százalékkal működtem, és nézz rám!',
      'Meglesz a negyven százalék.', 'Rád nézek, és inkább ötvenre hajtok.', 'Negyven? Azon már túl vagyok!'),
    kesz_erme: thanksNode(
      'Negyven százalék! Kihűlt a hasam alatt a hely, ahol eddig az arany volt. Kellemes. Mint a párna másik oldala. Tessék, a jutalmad: becsülettel megdolgoztál érte.',
      'Fordulj csak rá nyugodtan!'),
    aj_koszive: offerNode('koszive',
      'Van egy tartalék kőszívem. Egyszer megrepedt, kivettem, letettem valahová… tudod, hogy megy ez nálunk. Ha rábukkansz, tedd a drágakövek közé! Óvatosan. Dorombol.',
      'Vigyázni fogok rá.', 'Szóval elhagytad a szívedet. Értem.', 'Már a polcon dorombol!'),
    kesz_koszive: thanksNode(
      'Hallod? Dorombol. Azt hittem, már csak akkor szólal meg, ha rálépek. Úgy látszik, csak egy saját hely kellett neki. …Nem sírok, a gyertya füstöl. Fogd a pikkelyt, és ne nézz ide!',
      'Tényleg nagyon füstöl az a gyertya.'),
    aj_bolt: offerNode('bolt',
      'Bogyó rendes denevér, de ha senki sem vesz tőle semmit, egész éjjel sóhajtozik. Fejjel lefelé, egyenesen a fülembe. Vásárolj nála valamit, akármit, az éjszakai nyugalmam érdekében!',
      'Jó, veszek tőle valamit.', 'Tehát vásároljak, hogy te alhass. Rendben.', 'Már vettem is tőle valamit!'),
    kesz_bolt: thanksNode(
      'Szóval ezért nem sóhajtozik már! Most dúdol. Az rosszabb, de a szándék nemes volt, úgyhogy a jutalom a tiéd. Vattát esetleg nem árult?',
      'Legközelebb megkérdezem.'),
    aj_konyvek: offerNode('konyvek',
      'Szétszéledtek a könyveim. Az egyik harap, a másik beszél, a harmadikat tilos kinyitni, tehát mindenki azt nyitogatja. Tereld vissza őket a polcukra, mind a hatot!',
      'Összeterelem a nyájat.', 'Harap? Akkor kérek kesztyűt is.', 'Mind a hat a helyén van már!'),
    kesz_konyvek: thanksNode(
      'Mind a hat, ráadásul állva! Mostantól esténként olvasok. Az első mondatnál tovább ugyan még sosem jutottam, de hat könyv, az már hat mondat. Megérdemled a jutalmad.',
      'Szívesen felolvasom a második mondatot.'),

    // ===== Morgó: about himself =====
    temak: {
      who: 'morgo',
      text: ['Magamról? Kedvenc témám. Helyezkedj el kényelmesen, én már háromszáz éve elhelyezkedtem.',
        'Kérdezz bátran! Ha elalszom közben, az nem udvariatlanság, hanem hatásszünet.'],
      opts: [
        { t: 'Miért nem raktál rendet háromszáz évig?', to: 'miert1' },
        { t: 'Milyen voltál kicsinek?', to: 'gyerek1' },
        { t: 'Félsz te valamitől?', to: 'moly1', if: c => !c.finished('takaro') },
        { t: 'Hogy vannak a molyok?', to: 'moly_utan', if: c => c.finished('takaro') },
        { t: 'Mi az a takaró, amit emlegettél?', to: 'takaro1', if: c => c.flag('takaro_sejt') && blanketOpen(c) },
        { t: 'Megtaláltam a takaródat.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Beszéljünk másról.', to: 'hub' }
      ]
    },
    miert1: {
      who: 'morgo',
      text: 'Pedig terveztem ám! Az első száz évben a megfelelő pillanatra vártam. A másodikban a megfelelő seprűre. A harmadikban már attól tartottam, hogy egyszerre érkeznek.',
      opts: [
        { t: 'Ismerős. Nálam is így szokott lenni.', to: 'miert2', mood: 1 },
        { t: 'Ez három kifogás, nem egy ok.', to: 'miert2' },
        { t: 'Értem. Kérdeznék mást.', to: 'temak' }
      ]
    },
    miert2: {
      who: 'morgo',
      text: 'Na jó. Egyszer tényleg nekiláttam. Felemeltem egy kupát, alatta volt egy levél, a levélben egy emlék, és estig ott ültem vele. Veszélyes dolog a rendrakás: a végén még rájön valamire az ember. Meg a sárkány.',
      opts: [
        { t: 'Például mire?', to: 'miert3', do: set('takaro_sejt') },
        { t: 'Legközelebb előbb a seprűt fogd meg!', to: 'temak' },
        { t: 'Ez szép volt. Köszönöm, hogy elmondtad.', to: 'temak', mood: 1 }
      ]
    },
    miert3: {
      who: 'morgo',
      text: c => (c.finished('takaro')
        ? 'Régen azt feleltem volna: arra, hogy valami nincs meg. Ma már tudom, hogy arra is rájöhet, hogy megvan. Tévedtem egy kicsit. Úgy háromszáz évet.'
        : 'Például arra, hogy valami nincs meg. Amíg minden egy kupacban hever, addig bármi ott lehet az alján. Mondjuk, egy takaró. …Semmi, csak álmomban beszélek.'),
      opts: [
        { t: 'Ha mesélni szeretnél róla, itt vagyok.', to: 'temak', mood: 1 },
        { t: 'Kérdeznék mást.', to: 'temak' },
        { t: 'Hagylak pihenni.', to: null }
      ]
    },
    gyerek1: {
      who: 'morgo',
      text: 'Kicsi voltam és gömbölyű. Az első tüzem egy tüsszentés volt, ráment anyám kedvenc függönye. Azt mondta: ügyes vagy! Aztán azt mondta: legközelebb kifelé.',
      opts: [
        { t: 'Szép, hogy először megdicsért.', to: 'gyerek2', mood: 1 },
        { t: 'És a második tüzed?', to: 'gyerek2' },
        { t: 'Kérdeznék mást.', to: 'temak' }
      ]
    },
    gyerek2: {
      who: 'morgo',
      text: 'A másodikon már kenyeret pirítottunk. Este anyám nem bárányokat számolt nekem, hanem érméket: egy arany, két arany… A harmadiknál mindig elaludtam. Ezért nem tudom máig, hány van.',
      opts: [
        { t: 'Ha végeztem, megszámoljuk együtt.', to: 'gyerek3', mood: 1, do: set('takaro_sejt') },
        { t: 'Háromig tudsz számolni? Ez sokat megmagyaráz.', to: 'gyerek3', mood: -1, do: set('takaro_sejt') },
        { t: 'Kérdeznék mást.', to: 'temak' }
      ]
    },
    gyerek3: {
      who: 'morgo',
      text: c => 'Nálunk minden tojás kapott egy takarót. Az enyémet anyám még a héjamra kötötte, hogy odabent se fázzak. Zöld volt, csálé, és mindenhol rövid. ' +
        (c.finished('takaro') ? 'Most itt van mellettem. Még mindig rövid.' : 'No, de hagyjuk. Rég volt.'),
      opts: [
        { t: 'Mi lett a takaróval?', to: 'takaro1', if: blanketOpen },
        { t: 'Szép szokás.', to: 'temak', mood: 1 },
        { t: 'Hagylak emlékezni.', to: null }
      ]
    },
    moly1: {
      who: 'morgo',
      text: 'Félni? Én? Lávában fürödtem, lovagokra néztem csúnyán! Nem félek én semmitől. …Ugye nem láttál erre molyokat? Kicsik, szürkék, és olyan halkan jönnek, mint a rossz hír.',
      opts: [
        { t: 'Egy sárkány, aki fél a molyoktól?', to: 'moly2', do: set('takaro_sejt') },
        { t: 'Ha jön egy, megkérem, hogy ne zavarjon.', to: 'moly2', mood: 1, do: set('takaro_sejt') },
        { t: 'Kérdeznék mást.', to: 'temak' }
      ]
    },
    moly2: {
      who: 'morgo',
      text: 'Nem félek, óvatos vagyok! A moly gyapjút eszik. Ha volna valahol egy kötött holmim, egy egészen kicsi, akkor joggal aggódnék. De nincs. Vagyis nem tudom. Ez benne a legrosszabb.',
      opts: [
        { t: 'Miféle kötött holmi?', to: 'takaro1', if: blanketOpen },
        { t: 'Értem. Nem faggatlak tovább.', to: 'temak', mood: 1 },
        { t: 'Beszéljünk valami vidámabbról.', to: 'hub' }
      ]
    },
    moly_utan: {
      who: 'morgo',
      text: 'Pihe és a családja esténként a gyertya körül táncol, én a farkammal verem hozzá a taktust. Kétszer majdnem eltaláltam valakit, azóta csak gondolatban verem.',
      opts: [
        { t: 'Látod, megérte rendet rakni.', to: 'temak', mood: 1 },
        { t: 'És milyen a takaró?', to: 'takaro_meg4' },
        { t: 'Beszéljünk másról.', to: 'hub' }
      ]
    },

    // ===== Morgó: the egg blanket =====
    takaro1: {
      who: 'morgo',
      text: 'A tojástakaróm. Anyám kötötte. Az volt az utolsó dolog ebben a teremben, amit összehajtva láttam. Aztán jött egy zsák arany, meg még egy, és egyszer csak nem volt sehol.',
      opts: [
        { t: 'Ezért nem mertél rendet rakni?', to: 'takaro2' },
        { t: 'Ugyan, ez csak egy takaró.', to: 'takaro2', mood: -1 },
        { t: 'Nem kell most erről beszélnünk.', to: 'temak' }
      ]
    },
    takaro2: {
      who: 'morgo',
      text: 'Amíg nem keresem, addig megvan valahol. Ha keresni kezdem, kiderülhet, hogy a molyok rég megették. Úgyhogy inkább aludtam rá egyet. Háromszáz évig. Butaság, igaz?',
      opts: [
        { t: 'Egyáltalán nem butaság.', to: 'takaro3', mood: 1 },
        { t: 'Egy kicsit az. De segítek megkeresni.', to: 'takaro3' },
        { t: 'Aludjunk rá még egyet!', to: 'temak' }
      ]
    },
    takaro3: {
      who: 'morgo',
      text: 'Megkeresnéd? Valahol legalul lehet, az ereklyék alatt. Mire huszonöt a polcokra kerül, biztosan előbukkan. És ha csak a fele van meg… azt is hozd ide, jó?',
      opts: [
        { t: 'Megkeresem. Megígérem.', to: 'elfogadva', if: c => !quests.takaro.done(c), do: accept('takaro') },
        { t: 'Várj csak… ez itt nem az?', to: 'takaro_meg1', if: c => quests.takaro.done(c), do: accept('takaro') },
        { t: 'Ezt még átgondolom.', to: 'temak' }
      ]
    },
    takaro_meg1: {
      who: 'morgo',
      text: '…Hozd csak közelebb! Zöld. Csálé. Mindenhol rövid. Ez az! De várj, ezen lyukak voltak, az egyiket én magam tüsszentettem bele. Hová lettek a lyukak?',
      opts: [
        { t: 'Nézd meg jobban! Valaki befoltozta őket.', to: 'takaro_meg2' },
        { t: 'Ezüstös szállal varrták be, apró öltésekkel.', to: 'takaro_meg2' }
      ]
    },
    takaro_meg2: {
      who: 'morgo',
      text: 'Ez selyem. Molyselyem! Háromszáz évig rettegtem tőlük, ők meg odalent, a sötétben az én takarómat foltozták. Szálanként. Én pedig még be sem mutatkoztam nekik.',
      opts: [
        { t: 'Még pótolhatod. Gyújtsunk nekik egy gyertyát!', to: 'takaro_meg3', mood: 1, do: handIn('takaro') },
        { t: 'Ennyit a nagy ellenségről.', to: 'takaro_meg3', do: handIn('takaro') }
      ]
    },
    takaro_meg3: {
      who: 'morgo',
      text: 'Gyertyát, igen, a legszebbiket! A legkisebb molyt Pihének fogom hívni, ő szokott az orromra szállni. A jutalom a tiéd, kincstáros. A takaró az enyém. Cserélni nem lehet.',
      opts: [
        { t: 'Betakarjalak vele?', to: 'takaro_meg4', mood: 1 },
        { t: 'Aludj jól, Morgó.', to: null }
      ]
    },
    takaro_meg4: {
      who: 'morgo',
      text: 'Csak a nagylábujjamat éri be. A többi részem irigykedik rá. …Tudod, kincstáros, háromszáz éve nem volt ilyen melegem. Pedig tüzet okádok.',
      opts: [
        { t: 'Majd felváltva betakarjuk minden lábujjadat.', to: 'hub', mood: 1 },
        { t: 'Pihenj csak.', to: null }
      ]
    },

    // ===== Morgó: treasure =====
    kincsek: {
      who: 'morgo',
      text: 'A kincseim! Mindegyikhez fűződik egy történet. A legtöbbet elfelejtettem, de attól még fűződik.',
      opts: [
        { t: 'Mire jó neked ennyi kincs?', to: 'kincs1' },
        { t: 'Mesélj valamelyik ereklyédről!', to: 'ereklye' },
        { t: 'Mit gondolsz Bogyóról?', to: 'bogyorol', do: set('bogyo_titok') },
        { t: 'Beszéljünk másról.', to: 'hub' }
      ]
    },
    kincs1: {
      who: 'morgo',
      text: 'Fekszem rajta. Kívülről hatalomnak látszik, belülről hepehupás matrac. A rubin nyom, az ezüst hideg, az arany viszont szépen felveszi a hasam formáját.',
      opts: [
        { t: 'Vagyis ez egy nagyon drága ágy.', to: 'kincs2', mood: 1 },
        { t: 'Sosem akartál költeni belőle?', to: 'kincs2' },
        { t: 'Térjünk vissza a kincsekhez.', to: 'kincsek' }
      ]
    },
    kincs2: {
      who: 'morgo',
      text: 'Egyszer elmentem vásárolni. Mire leértem a faluba, kiürült a piac, csak egy néni maradt ott, meg egy fej káposzta. Adtam érte egy aranyat. A néni azt mondta, máskor is jöjjek.',
      opts: [
        { t: 'Derék néni lehetett.', to: 'kincsek', mood: 1 },
        { t: 'Aranyat egy káposztáért? Alkudni kellett volna.', to: 'kincsek' },
        { t: 'Beszéljünk másról.', to: 'hub' }
      ]
    },
    bogyorol: {
      who: 'morgo',
      text: 'Bogyó? Kiváló kereskedő. Egyszer eladta nekem a saját visszhangomat, aztán bérleti díjat kért érte. Ő az egyetlen, aki nálam is többet lóg. El ne áruld neki, hogy kedvelem!',
      opts: [
        { t: 'Tőlem nem tudja meg.', to: 'kincsek', mood: 1 },
        { t: 'Dehogy árulom el. Legfeljebb eladom neki.', to: 'kincsek' }
      ]
    },
    ereklye: {
      who: 'morgo',
      text: c => (tellable(c).length
        ? 'Arról kérdezz, ami már a polcon van! Ami még a földön hever, arról nem nyilatkozom, mert szégyellem magam miatta.'
        : TALES.every(id => heard(c, id))
          ? 'Mindet elmeséltem, amire emlékszem. A többit majd kitalálom, de ahhoz aludnom kell egyet.'
          : 'Most éppen nincs miről mesélnem. Tegyél a helyére még néhány ereklyét, és feltárom előtted a múltamat! Résnyire.'),
      opts: [
        tale('hetfo_korona', 'Ki volt az a Hétfő Királya?'),
        tale('feneketlen_kupa', 'Tényleg nincs feneke a kupának?'),
        tale('harapos_lexikon', 'Megharapott már a lexikon?'),
        tale('etelka_fejsze', 'Hogy jöttök ki Etelkával, a fejszével?'),
        tale('gyanus_gyemant', 'Az a gyémánt nem gyanúsan nagy?'),
        tale('fazek_korona', 'Ez a korona nem egy fazék?'),
        tale('joreggelt_buzogany', 'Mire való a Jó Reggelt Buzogány?'),
        tale('borostyan_bela', 'Ki az ott a borostyánban?'),
        tale('lejart_szerelem', 'Kipróbáltad a szerelmi bájitalt?'),
        tale('tilos_konyv', 'Mi van a Tilos Kinyitni! című könyvben?'),
        { t: 'Térjünk vissza a kincsekhez.', to: 'kincsek' },
        { t: 'Ennyi elég is volt. Megyek.', to: null }
      ]
    },
    e_hetfo_korona: taleNode(
      'Rendes király volt, csak a hétfőt nem bírta, ezért betiltotta. Erre a kedd lett ugyanolyan. Végül betiltotta az egész hetet. Hogy meddig uralkodott, nem tudni: naptár sem maradt.',
      'Megértem. A hétfő tényleg nehéz.', 1, 'Kár, hogy a pénteket is betiltotta.'),
    e_feneketlen_kupa: taleNode(
      'Nincs. Ebből koccintottam a századik születésnapomon, és azóta is ugyanazt a kortyot iszom. Ha közben elbóbiskolok, az nem hanyagság, hanem kitartás.',
      'Akkor utólag is egészségedre!', 1, 'Szóval még most is tart az a születésnap.'),
    e_harapos_lexikon: taleNode(
      'Az A betűnél megharapott, a B-nél bocsánatot kért. Azóta jóban vagyunk: reggelente kap egy almát, cserébe nem lapozgatom. Tiszteletben tartjuk egymás fogait.',
      'Holnap én viszem neki az almát.', 1, 'Tehát a C betűig már el sem jutottál.', -1),
    e_etelka_fejsze: taleNode(
      'Etelka egyik éle szerint túl sokat alszom. A másik szerint túl keveset. Szeretem, ha valaki ilyen alaposan körüljárja a kérdést. Csak hajat ne vágass vele.',
      'Én a második élével értek egyet.', 1, 'Én az elsővel értek egyet.', -1),
    e_gyanus_gyemant: taleNode(
      'Halkabban! Szerintem üveg. A becsüs nem azért sápadt el, mert olyan értékes, hanem mert ott ültem mellette, és reménykedtem. Senki sem meri megmondani. Te se mondd meg!',
      'Szerintem gyönyörű. Az is ér valamit.', 1, 'Hát… szépen csillog. Mint egy ablak.', -1),
    e_fazek_korona: taleNode(
      'De, fazék. Leves Lajos volt az egyetlen uralkodó, akit nem megkoronáztak, hanem lefedtek. Imádta a népe: délben kormányzott, és mindenkinek jutott belőle. Mármint a levesből.',
      'Ilyen királyt minden országnak!', 1, 'Remélem, trónra lépés előtt elmosogatták.'),
    e_joreggelt_buzogany: taleNode(
      'A polcon van? Annál messzebb nincs hely? Egyszer egy lovag ébresztett fel vele. Ő jó reggelt kívánt nekem, én meg jó utat neki. Azóta inkább magamtól nem ébredek fel.',
      'Nyugodj meg, innen nem ér el.', 1, 'Azért megjegyzem, hol van.', -1),
    e_borostyan_bela: taleNode(
      'Béla a legjobb hallgatóságom. Ötvenmillió éve figyel, és még egyszer sem vágott közbe. Néha azt hiszem, elaludt. Aztán rájövök, hogy én aludtam el.',
      'Béla szerintem kedvel téged.', 1, 'Talán csak nem jutott szóhoz.'),
    e_lejart_szerelem: taleNode(
      'Csak beleszagoltam. Egész délután udvariasan érdeklődtem egy szikla hogyléte felől. Köszönte, jól van. Azóta is küld egy-egy kavicsot, ha erre visz a lejtő.',
      'Ez egészen romantikus.', 1, 'Szegény szikla.'),
    e_tilos_konyv: taleNode(
      'Honnan tudnám? Tilos kinyitni! …Egyetlen szó van benne: „Tudtam.” Háromszáz éve nem merek ennek a könyvnek a gerincére nézni.',
      'Megőrzöm a titkodat.', 1, 'Szóval kinyitottad.'),

    // ===== Morgó: riddles and advice =====
    talanyok: {
      who: 'morgo',
      text: c => (nextRiddle(c)
        ? 'Szeretek fejtörőt feladni. Olyankor más gondolkodik, én meg jelentőségteljesen hümmögök. Ha eltalálod, megjutalmazlak. Tanácsot jutalom nélkül is adok.'
        : 'Elfogytak a fejtörőim, mindet megfejtetted. Most már nekem fáj tőlük a fejem. Tanácsom viszont maradt, abból sosem fogyok ki.'),
      opts: [
        { t: 'Jöhet az első fejtörő!', to: 'tal1', if: isRiddle('tal1') },
        { t: 'Jöhet a második fejtörő!', to: 'tal2', if: isRiddle('tal2') },
        { t: 'Jöhet a harmadik fejtörő!', to: 'tal3', if: isRiddle('tal3') },
        { t: 'Jöhet a negyedik fejtörő!', to: 'tal4', if: isRiddle('tal4') },
        { t: 'Jöhet az utolsó fejtörő!', to: 'tal5', if: isRiddle('tal5') },
        { t: 'Egy jó tanácsot kérnék.', to: 'tanacs' },
        { t: 'Beszéljünk másról.', to: 'hub' },
        { t: 'Most inkább megyek.', to: null }
      ]
    },
    tal1: riddleNode('tal1',
      'Hátát a falnak veti, kincset tart a karján, mégsem gazdagszik. Ha roskadozik, megcsodálják, ha üres, megsajnálják. Mi az?',
      ['Az őrt álló katona', 'A polc', 'A málhás szamár'], 1, [20, 0]),
    tal2: riddleNode('tal2',
      'Foga van, mégsem harap. Ha jó helyre dugja az orrát, és elfordítják, kitárul előtte a világ. Ha elveszik, mindenki kint marad. Mi az?',
      ['A kulcs', 'A fésű', 'A kíváncsi szomszéd'], 0, [20, 0]),
    tal3: riddleNode('tal3',
      'Nem hívtam, mégis ideköltözött. Ha kisöpröd, visszajön, ha békén hagyod, meghízik. Lépte nincs, de a lábnyomodat megőrzi. Ki a leghűségesebb lakótársam?',
      ['A macska', 'Bogyó', 'A por'], 2, [0, 1]),
    tal4: riddleNode('tal4',
      'Sosem ő kezdi a beszélgetést, de mindig övé az utolsó szó. Ha kiabálsz vele, visszakiabál, ha elhallgatsz, ő is megsértődik. Ki az?',
      ['Etelka, a fejsze', 'A visszhang', 'A süket portás'], 1, [25, 0]),
    tal5: riddleNode('tal5',
      'Mindig úton van, és sosem ér ide. Mire azt mondanám, hogy itt van, már másképp hívják. Háromszáz éve rábízom az összes munkámat. Ki az?',
      ['A holnap', 'A csiga', 'A postás'], 0, [0, 1]),
    tal_jo: {
      who: 'morgo',
      text: ['Ez az! Honnan tudtad? Én háromszáz évig törtem rajta a fejem, pedig én találtam ki. A jutalom a tiéd.',
        'Eltaláltad! Lélekben felállva tapsolok. Fogd a jutalmadat!',
        'Helyes! Van eszed, kincstáros. Jó, hogy legalább egyikünk használja. Tessék, a jutalmad.'],
      opts: [
        { t: 'Jöhet a következő!', to: 'talanyok', if: c => !!nextRiddle(c) },
        { t: 'Ennyi mára elég volt.', to: 'hub' },
        { t: 'Megyek, amíg ilyen okos vagyok.', to: null }
      ]
    },
    tal_rossz: {
      who: 'morgo',
      text: ['Nem, de olyan szépen mondtad, hogy majdnem elhittem.',
        'Hümm. Hümm-hümm. Ez azt jelenti, hogy nem. Próbáld meg újra, ráérek.',
        'Nem talált. Ne bánkódj, a jó válasz megvár. Itt minden megvár.'],
      opts: [
        { t: 'Nekifutok még egyszer.', to: 'talanyok' },
        { t: 'Majd máskor.', to: 'hub' }
      ]
    },
    tanacs: {
      who: 'morgo',
      text: ['Ha valami nehéz, guggolj le érte! Ha nagyon nehéz, várd meg a holnapot!',
        'Az érméket szín szerint válogasd: aranyat az aranyhoz, ezüstöt az ezüsthöz, rezet a rézhez. Én is így csináltam volna, ha felkelek.',
        'Nézd meg a táblákat a polcok fölött, azok megmondják, mi hová való. Én készítettem őket. Vagyis ott voltam, amikor készültek.',
        'A Tudásfát ne kerüld el! Amit a tudáspontjaidért ad, azt senki sem veheti el tőled. Öntözni nem kell, de szereti, ha megdicsérik.',
        'Ha egérkék segítenek neked, köszönj nekik minden reggel. Kicsi a lábuk, de nagy a becsületük.',
        'Ne a nagy kupacot nézd, hanem a következő érmét! Ezt anyám mondta. Én a nagy kupacot néztem, és látod, meddig jutottam: idáig.',
        'Pihenni is tudni kell, ebben szívesen adok órákat. Csukd be a szemed! …Kész is. A többi már csak gyakorlás.'],
      opts: [
        { t: 'Mondj még egyet!', to: 'tanacs' },
        { t: 'Megnézem a Tudásfát.', to: null, do: c => c.openTree() },
        { t: 'Köszönöm, megfogadom.', to: 'hub' }
      ]
    },

    // ===== Morgó: after the hall is tidy =====
    unnep_jo1: {
      who: 'morgo',
      text: 'Kincstáros! Nézd, mindkét szemem nyitva! Körbejártam a termet, és megkérdeztem a visszhangot, ki csinált itt rendet. Annyit felelt: „Rendet, rendet.” De én tudom, hogy te voltál.',
      opts: [
        { t: 'Nélküled nem lett volna mit elrakni.', to: 'unnep_jo2' },
        { t: 'Hiányozni fog a horkolásod.', to: 'unnep_jo2' }
      ]
    },
    unnep_jo2: {
      who: 'morgo',
      text: 'Azt hittem, a kincset őrzöm. Pedig csak arra vártam, hogy bejöjjön valaki, aki nem elvinni akar valamit. Maradj, ameddig jólesik! Most már hely is van. Neked eddig is lett volna.',
      opts: [
        { t: 'Maradok, Morgó.', to: 'unnep_kozos', mood: 1 },
        { t: 'Csak ha felváltva söprünk.', to: 'unnep_kozos' }
      ]
    },
    unnep_hideg1: {
      who: 'morgo',
      text: 'Szóval kész. Rend van. Nem állítom, hogy mindig szép szóval kerülgetted a farkamat, de a munkád… hm. Hibátlan. Kétszer is megnéztem, hátha mégsem az.',
      opts: [
        { t: 'Néha csípős voltam. Sajnálom.', to: 'unnep_hideg2', mood: 2 },
        { t: 'Köszönöm. Tőled ez nagy szó.', to: 'unnep_hideg2', mood: 1 },
        { t: 'Ez volt a dolgom.', to: 'unnep_hideg2' }
      ]
    },
    unnep_hideg2: {
      who: 'morgo',
      text: 'Én sem voltam cukorfalat. Háromszáz év alatt berozsdásodik a jó modor. Tudod, mit? Kezdjük elölről! Morgó vagyok. Örvendek a szerencsének, kincstáros.',
      opts: [
        { t: 'Én is örvendek, Morgó.', to: 'unnep_kozos', mood: 1 },
        { t: 'Rendben. De a farkadat továbbra is kerülgetem.', to: 'unnep_kozos' }
      ]
    },
    unnep_kozos: {
      who: 'morgo',
      text: 'Itt van hatvan pikkely, a legszebbek, a hátam közepéről, ahol magam sem érem el. Mostantól nem őrzöm a kincset, hanem mutogatom. Vasárnap vendégeket várok, és te vagy az első a listán.',
      opts: [
        { t: 'Ott leszek. Hozok káposztát.', to: null, do: once('unnep', 60) },
        { t: 'Csak el ne aludj közben!', to: 'hub', do: once('unnep', 60) }
      ]
    },

    // ===== Bogyó =====
    b_elso: {
      who: 'bogyo',
      text: 'Jó napot, jó estét, nálam mindegy! Bogyó vagyok, vándorkereskedő. A vándorlást abbahagytam, mert itt jó a gerenda. Ne tekergesd a nyakad, kedves vevő, a portéka a te kedvedért talpon áll!',
      opts: [
        { t: 'Örvendek! Lássuk a portékát!', to: null, do: openShop },
        { t: 'Miért lógsz fejjel lefelé?', to: 'b_log', do: set('bogyo_ismer') },
        { t: 'Én vagyok az új kincstáros.', to: 'b_hub', do: set('bogyo_ismer') },
        { t: 'Csak nézelődöm, köszönöm.', to: null, do: set('bogyo_ismer') }
      ]
    },
    b_hub: {
      who: 'bogyo',
      text: c => (BHUB[c.part] ? (c.part === 14 && c.tidy ? BHUB.party : BHUB[c.part]) : c.part === 3 ? 'Felköltöztem! A magasság nem zavar, úgyis fejjel lefelé lógok: nekem ez a pince. Csillagos áraim vannak, de mind a zsebedbe illik. Mit adhatok?'
        : c.part === 2 ? 'Áthoztam a boltot! A gerendát is, különben mire lógnék fel. Itt drágább a napfény, de az árakba belevettem. Mivel szolgálhatok?'
        : c.won ? 'Ébren van! Láttad? Átsétált a termen, és vett tőlem egy fej káposztát. Egy aranyért. Nem volt szívem alkudni vele.'
        : c.pct >= 50 ? 'Mióta rendet raksz, idelátszik a bejárat! Eddig azt hittem, pincében árulok. Mivel szolgálhatok, kedves vevő?'
        : c.mice > 0 ? 'Erre járt reggel az egyik egérkéd. Illedelmesen köszönt, mindent megnézett, és nem vett semmit. Remek a modora! Mivel szolgálhatok?'
        : c.spent > 0 ? 'Á, a törzsvevőm! Egyelőre a törzs is te vagy, meg a vevő is. Mivel szolgálhatok?'
        : 'Parancsolj, kedves vevő! A nézelődés ingyen van, a sóhajtozás is, csak a vásárlás kerül pénzbe. Azaz pikkelybe.'),
      opts: [
        { t: 'Lássuk a portékát!', to: null, do: openShop },
        { t: 'Mi újság Morgóval?', to: 'b_hir1' },
        { t: 'Miért lógsz fejjel lefelé?', to: 'b_log' },
        { t: 'Nem lehetne egy kicsit olcsóbban?', to: 'b_alku1', if: c => !c.flag('bogyo_alku') },
        { t: 'Majd még benézek.', to: null }
      ]
    },
    b_log: {
      who: 'bogyo',
      text: 'Hogy én lógok? Én állok, kedves vevő! Ti lógtok, csak nem veszitek észre, mert mindannyian egyszerre csináljátok. De ne ijedj meg, eddig még senki sem esett le.',
      opts: [
        { t: 'És a szemüveged nem esik le?', to: 'b_log2' },
        { t: 'Ezen most elgondolkodom.', to: 'b_hub' },
        { t: 'Inkább megkapaszkodom, és megyek.', to: null }
      ]
    },
    b_log2: {
      who: 'bogyo',
      text: 'Gyakorlás kérdése. Eleinte leesett a szemüvegem, aztán a reggelim, végül az önérzetem. A harmadik napra mindent felkötöztem. Csak a mellényzsebem maradt rejtély.',
      opts: [
        { t: 'Mi van a mellényzsebedben?', to: 'b_zseb' },
        { t: 'Térjünk vissza az üzletre.', to: 'b_hub' }
      ]
    },
    b_zseb: {
      who: 'bogyo',
      text: 'Semmi. Hiszen ez a rejtély! Reggel mindig teszek bele valamit, és estére üres. Morgó szerint, ha valaki fejjel lefelé hord zsebet, az nem rejtély, hanem következmény.',
      opts: [
        { t: 'Morgónak ebben igaza lehet.', to: 'b_hub' },
        { t: 'Majd szétnézek alattad. Viszlát!', to: null }
      ]
    },
    b_hir1: {
      who: 'bogyo',
      text: 'Nem tőlem tudod, de Morgó kívül pikkely, belül baracklekvár. Minden este jó éjszakát kíván a ládáknak. Egyenként. Az ezüstösnek suttogva, mert az érzékeny.',
      opts: [
        { t: 'Mesélj még!', to: 'b_hir2' },
        { t: 'Megmondom neki, hogy fecsegsz.', to: 'b_fecseg' },
        { t: 'Morgó azt mondta, hogy kedvel téged.', to: 'b_kedvel', if: c => c.flag('bogyo_titok'), once: true },
        { t: 'Térjünk vissza az üzletre.', to: 'b_hub' }
      ]
    },
    b_hir2: {
      who: 'bogyo',
      text: 'Egyszer egy lovag jött hozzá párbajozni. Morgó megkérte, várja meg, míg felébred. Tizenegy évig várt, közben kitanult péknek. Azóta minden télen küld egy mézeskalács Morgót. Élethű: fekszik.',
      opts: [
        { t: 'És mi lett a párbajjal?', to: 'b_hir3' },
        { t: 'Térjünk vissza az üzletre.', to: 'b_hub' }
      ]
    },
    b_hir3: {
      who: 'bogyo',
      text: 'Elhalasztották. Morgónak fel kellett volna kelnie hozzá, a lovagnak meg addigra megkelt a tésztája. Szerintem ez volt a történelem legszebb csatája.',
      opts: [
        { t: 'Bárcsak minden csata ilyen lenne!', to: 'b_hub' },
        { t: 'Megéheztem. Majd még benézek.', to: null }
      ]
    },
    b_fecseg: {
      who: 'bogyo',
      text: 'Fecsegek? Tájékoztatok! Óriási a különbség: tájékoztatás közben megigazítom a szemüvegemet. Tessék, látod? Hivatalos közlemény volt.',
      opts: [
        { t: 'Akkor kérem a következő közleményt!', to: 'b_hir2' },
        { t: 'Térjünk vissza az üzletre.', to: 'b_hub' }
      ]
    },
    b_kedvel: {
      who: 'bogyo',
      text: 'Engem? Morgó? Egy pillanat, valami a szemembe ment. Fejjel lefelé a homlokomra folyik a könny, roppant kellemetlen. Köszönöm, hogy elárultad. Neki el ne áruld, hogy elárultad!',
      opts: [
        { t: 'Néma leszek, mint Borostyán Béla.', to: 'b_hub' },
        { t: 'Hagylak meghatódni.', to: null }
      ]
    },
    b_alku1: {
      who: 'bogyo',
      text: 'Alkudni akarsz? Végre! Morgó mindig kifizeti, amennyit mondok, annak se sava, se borsa. Rajta, kedves vevő, mondj valami szívszorítót!',
      opts: [
        { t: 'Egész nap érméket hordok, sajog a derekam.', to: 'b_alku2', do: once('bogyo_alku', 35) },
        { t: 'Milyen elegáns ez a mellény!', to: 'b_alku3', do: once('bogyo_alku', 35) },
        { t: 'Tudod, mit? Kifizetem, amennyit kérsz.', to: 'b_alku4', do: once('bogyo_alku', 35) },
        { t: 'Erre még készülnöm kell.', to: 'b_hub' }
      ]
    },
    b_alku2: {
      who: 'bogyo',
      text: 'Sajog a dereka! Hallod ezt, gerenda? Remek nyitás! Az árból nem engedek, de tessék, harmincöt pikkely ajándékba. Ha kérdezik, kíméletlen voltam, és te zokogva távoztál.',
      opts: [
        { t: 'Már zokogok is. Köszönöm!', to: null },
        { t: 'Öröm veled üzletelni.', to: 'b_hub' }
      ]
    },
    b_alku3: {
      who: 'bogyo',
      text: 'A mellényem! Végre valaki, aki nem azt kérdezi, miért nem csúszik a fejemre! Az ár marad, de fogd ezt a harmincöt pikkelyt ajándékba, mielőtt odaadom a mellényt is.',
      opts: [
        { t: 'Neked jobban áll. Köszönöm!', to: 'b_hub' },
        { t: 'Akkor lássuk a portékát!', to: null, do: openShop }
      ]
    },
    b_alku4: {
      who: 'bogyo',
      text: 'Kifizeted? Szó nélkül? Ez aljas húzás! Így hogyan érezzem magam győztesnek? Tessék, harmincöt pikkely ajándékba, és kvittek vagyunk. Micsoda kemény ellenfél!',
      opts: [
        { t: 'Az üzlet az üzlet. Köszönöm!', to: 'b_hub' },
        { t: 'Akkor lássuk a portékát!', to: null, do: openShop }
      ]
    }
  };

  // ===== the glass garden =====
  Object.assign(nodes, {
    k_ajto: {
      who: 'morgo',
      text: 'Az Üvegkert. Ott tartottam a szebbik felét mindennek, aztán egyszer nekidőltem az ajtónak, és elaludtam. Lépcső is van. Kicsi, de meggyőző.',
      opts: [
        { t: 'Megnézem!', to: null },
        { t: 'Ott is rendetlenség van?', to: 'k_ajto2' }
      ]
    },
    k_ajto2: {
      who: 'morgo',
      text: 'Rendetlenség? Dehogy. Ott a dolgok szabadon élnek. Kétszer akkora helyen, és háromszáz éve nem zavarta őket senki.',
      opts: [
        { t: 'Értem. Hozom a zsákot.', to: 'hub', mood: 1 },
        { t: 'Előbb leülök egy kicsit.', to: null }
      ]
    },
    k_elso: {
      who: 'morgo',
      text: 'Megelőztelek! Van egy rövidebb út, de az sárkányméretű titok. Isten hozott az Üvegkertben, kincstáros. Pálmák, szökőkút, napfény. És egy kevés szétszórt vagyon.',
      opts: [
        { t: 'Gyönyörű! Honnan van ez a sok minden?', to: 'k_elso2', mood: 1 },
        { t: 'Egy KEVÉS?', to: 'k_elso3' }
      ]
    },
    k_elso2: {
      who: 'morgo',
      text: 'Ajándékok. Régen sok barátom volt, és mind tudta, hogy gyűjtök. Csak azt nem kérdezték, hogy mit. Azóta van hat teáskannám és egy hajóm, amelyik fél a víztől.',
      opts: [
        { t: 'Mindnek találok helyet.', to: null, do: once('kert_ismer', 60) },
        { t: 'Kérdeznék még valamit.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_elso3: {
      who: 'morgo',
      text: 'Kétszer akkora terem, szóval arányaiban ugyanannyi. Számoltam. Aztán elaludtam. De a számolás szép volt. Itt egy kis előleg, mert olyan arcot vágsz.',
      opts: [
        { t: 'Jól van, nekilátok.', to: null, do: once('kert_ismer', 60) },
        { t: 'Kérdeznék még valamit.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_vege: {
      who: 'morgo',
      text: 'Kincstáros… ez a kert. Nem sírok, ez pollen. Amikor idejöttél, azt hittem, takarítani fogsz. De te visszaadtad az egész házat.',
      opts: [
        { t: 'Szívesen tettem, Morgó.', to: 'k_vege2', mood: 1 },
        { t: 'Aludni azért még fogsz?', to: 'k_vege2' }
      ]
    },
    k_vege2: {
      who: 'morgo',
      text: 'Délutánonként, a napon. De az ajtót nyitva hagyom. Kétszáz pikkely, mind friss, és egy ígéret: ha tüsszentek, kimegyek a szabadba. Próbálok.',
      opts: [
        { t: 'Ez a legszebb ígéret, amit kaptam.', to: null, do: once('kert_unnep', 200, 1) },
        { t: 'Majd meglátjuk azt a tüsszentést.', to: 'hub', do: once('kert_unnep', 200, 1) }
      ]
    }
  });

  // ===== errands in the garden and in the tower =====
  Object.assign(nodes, {
    aj_locsol: offerNode('locsol',
      'Huszonnégy virágom van, és háromszáz éve elfelejtettem meglocsolni őket. Nem haragszanak, csak csalódottak. Hozz vizet a szökőkútból! Kezdetnek tizenkettő is elég, a többi majd irigykedik.',
      'Máris hozom a kannát.', 'Háromszáz év? Kaktuszt kellett volna venned.', 'Tizenkettő már virágzik!'),
    kesz_locsol: thanksNode(
      'Virágzanak! Az egyik rám mosolygott. Vagy tüsszenteni készült, virágnál nehéz megmondani. Megérdemled a jutalmad, és egy mély szippantást is. Csak óvatosan, elfújod őket.',
      'Szépek, amikor nem csalódottak.'),
    aj_kanna: offerNode('kanna',
      'Van egy kannám, amelyik mindig elalszik teafőzés közben. Rokon lélek. Amióta elkeveredett, senkivel sem tudok együtt szunyókálni. Tedd a többi kanna közé, de halkan!',
      'Lábujjhegyen viszem.', 'Két alvó egy kertben? Zsúfolt lesz.', 'Már a polcon szunyókál!'),
    kesz_kanna: thanksNode(
      'Hallod, hogy szuszog? Kamillaillatú. Megbeszéltük, hogy felváltva ébresztjük egymást. Eddig egyikünk sem került sorra. Tessék, a jutalmad.',
      'Jó pihenést mindkettőtöknek!'),
    aj_disz: offerNode('disz',
      'Szép ez a kert, de olyan… illedelmes. Kellene bele valami, amin a barátaim nevetnének, ha egyszer megint eljönnek. Bogyónak új holmijai vannak. Válassz egyet, a te ízlésedben megbízom!',
      'Keresek valami vidámat.', 'És ha az én ízlésem egy kerti törpe?', 'Már ott is áll a kertben!'),
    kesz_disz: thanksNode(
      'Hát ez… ez éppen elég furcsa! Pont ilyen volt a kert régen, mielőtt komoly sárkány lettem. Egyébként az sem voltam soha. Fogd a jutalmad!',
      'Ne is legyél az.'),
    aj_szarka: offerNode('szarka',
      'Van itt egy szarka. Azt mondja, ő a kertfelügyelő. Az igazolványa egy cukorkapapír. Amíg alszom, viszi, ami fényes. Ijeszd el kétszer, aztán talán keres rendes állást!',
      'Szólok neki, hogy zárva vagyunk.', 'A cukorkapapír legalább érvényes?', 'Kétszer már elijesztettem!'),
    kesz_szarka: thanksNode(
      'Itt járt panaszt tenni! Azt mondta, gyors vagy, és rossz néven veszi. Ezt vedd dicséretnek. Megígérte, hogy ezentúl csak szombaton lop. Itt a jutalmad, még megvan belőle minden pikkely.',
      'Szombaton is itt leszek.'),
    aj_flotta: offerNode('flotta',
      'Egyszer volt egy flottám. Egy kapitányból és egy hajóból állt. A kapitány gumikacsa, a hajó papír, tehát sohasem találkozhattak a vízen. Legalább a polcokon legyenek mindketten a helyükön!',
      'Összeszedem a legénységet.', 'Egy papírhajó meg egy kacsa. Rettegett flotta.', 'Már mindketten kikötöttek!'),
    kesz_flotta: thanksNode(
      'A kapitány tiszteleg! Szárny híján belül. Kinevezlek tengernagynak. Fizetés nincs, jutalom van. Ha valaha lesz tengerem, te leszel az első, aki rendet rak benne.',
      'Kapitány, pihenj!'),
    aj_tojasok: offerNode('tojasok',
      'Hat tojásom szétgurult. Az egyik kinéz, a másikban éjszaka nő, a harmadik meg van sértődve, mert lágynak hiszik. Együtt kellene lenniük, különben egész nap egymást keresik.',
      'Összegurítom őket.', 'Remélem, egyik sem kel ki útközben.', 'Mind a hat a polcon ül!'),
    kesz_tojasok: thanksNode(
      'Mind a hat! Megszámoltam, kétszer is, és ébren maradtam közben. Olyan a polc, mint egy nagyon türelmes család. Köszönöm, kincstáros. Tessék a jutalom!',
      'Ha valamelyik kikel, szólj!'),
    aj_csillagok: offerNode('csillagok',
      'Huszonnégy csillagot hoztam fel ide, hogy ne unatkozzanak odakint. Mesét ígértem nekik, de elaludtam az első mondatnál. Ők is. A nagy távcsőnél van csillagpor, attól felébrednek. Tizenkettő már rajzol valamit.',
      'Felébresztem őket.', 'Szóval elaltattál huszonnégy csillagot.', 'Tizenkettő már ragyog!'),
    kesz_csillagok: thanksNode(
      'Nézd, összekapaszkodtak! Ez itt egy sárkány. Vagy egy vizeskanna. A csillagképeknél az a szép, hogy neked van igazad. Itt a jutalmad, és ígérem, ma befejezem a mesét.',
      'Szerintem is sárkány.'),
    aj_parna: offerNode('parna',
      'Volt egy párnám. Nem akármilyen: ismerte az összes álmomat, és egyet sem mondott el senkinek. Tedd a párnák közé, ha megtalálod! Azért oda, mert ha itt van, soha többé nem kelek fel.',
      'Megkeresem a titoktartó párnát.', 'Végre egy ok, hogy ébren maradj.', 'Már a polcon pihen!'),
    kesz_parna: thanksNode(
      'Megismert! Láttad? Egy kicsit besüppedt örömében. Innen is látom, és közben ülök. Ülök, kincstáros! Jegyezd fel valahová! Tessék, ez a tiéd.',
      'Felírtam: Morgó ült.'),
    aj_torta: offerNode('torta',
      'Az a születésnapom. Az ezredik. Mindenkit meghívtam, megsütöttem a tortát, aztán ledőltem öt percre, amíg megérkeznek. A torta sárkánytűzben sült, annak nem árt az idő. Csak meg kellene találni.',
      'Megkeresem a tortádat, Morgó.', 'Háromszáz éves torta. Bátor vagy.', 'Ott van a sütemények között!'),
    kesz_torta: thanksNode(
      'Még égnek rajta a gyertyák! Kettő kívánságom volt. Az első, hogy valaki ébresszen fel. A másodikat nem árulom el, de ha tizenkét perc múlva is itt vagy, akkor az is teljesült.',
      'Boldog születésnapot, Morgó!'),
    aj_level: offerNode('level',
      'Az egyik postaládám nyelve még fel van hajtva. Az azt jelenti, hogy jött valami. Háromszáz éve nem mertem megnézni. Mi van, ha a barátaim haragszanak, amiért átaludtam a születésnapomat? Hozd rendbe azt a ládát… és nézzük meg együtt!',
      'Együtt megnézzük.', 'Egy sárkány, aki fél egy levéltől?', 'A láda a polcon van, a levél benne.'),
    kesz_level: thanksNode(
      'Olvasom. „Kedves Morgó! Ott voltunk mind, de olyan szépen aludtál, hogy nem volt szívünk felébreszteni. Ettünk a tortából. Írj, ha felkeltél!” …Kincstáros, van nálad toll? Hosszú levél lesz.',
      'Hozok papírt is. Sokat.'),

    // ===== the star tower =====
    t_ballon: {
      who: 'morgo',
      text: 'Az a légibuszom. Fent, a felhők fölött van a Csillagtorony. Onnan szoktam a csillagoknak nevet adni. Egynek sikerült is. Géza. Szállj be, a ballon ismeri az utat, én meg a rövidebbet!',
      opts: [
        { t: 'Repüljünk!', to: null, mood: 1 },
        { t: 'Gondolom, ott is rend van.', to: 't_ballon2' }
      ]
    },
    t_ballon2: {
      who: 'morgo',
      text: 'Odafent nincs rendetlenség. Csak csillagrendszer. Abban is van káosz, mégis mindenki távcsővel nézi.',
      opts: [
        { t: 'Ezzel nem lehet vitatkozni.', to: 'hub' },
        { t: 'Viszem a zsákomat.', to: null }
      ]
    },
    t_elso: {
      who: 'morgo',
      text: 'Pszt! Halkan, alszanak a csillagok. Isten hozott a tetején mindennek, kincstáros! Innen látni a világ végét. Este kivilágítják.',
      opts: [
        { t: 'Ez a legszebb hely, ahol valaha jártam.', to: 't_elso2', mood: 1 },
        { t: 'Hogy hoztál fel ide ennyi aranyat?', to: 't_elso3' }
      ]
    },
    t_elso2: {
      who: 'morgo',
      text: 'Nekem is. Ide jártam gondolkodni, amikor még gondolkodtam. Aztán minden este felhoztam valamit, hogy ne legyek egyedül. Így lett belőle hetvenkét valami, meg egy kevés apró.',
      opts: [
        { t: 'Most már nem vagy egyedül.', to: null, do: once('torony_ismer', 100) },
        { t: 'Kérdeznék még valamit.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_elso3: {
      who: 'morgo',
      text: 'Zsebben. A sárkányoknak nagy zsebük van, csak nem beszélünk róla, mert mindenki kölcsönkér. Itt egy kis előleg. Ugye, milyen mély volt?',
      opts: [
        { t: 'Nem kérdezek többet. Nekilátok.', to: null, do: once('torony_ismer', 100) },
        { t: 'Csak még egy kérdés.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_vege: {
      who: 'morgo',
      text: 'Három terem. Háromszáz év. És te mindet a helyére tetted. Tudod, mit látok most a távcsőben? Lent, az úton jön valaki. Sokan jönnek. Integetnek.',
      opts: [
        { t: 'A barátaid azok, Morgó.', to: 't_vege2', mood: 1 },
        { t: 'Elég lesz hat teáskanna?', to: 't_vege2' }
      ]
    },
    t_vege2: {
      who: 'morgo',
      text: 'Fel kell tennem a teát! Meg kell igazítanom a párnákat! Kincstáros, én… ébren vagyok. Egészen. Tessék, háromszáz pikkely, minden átaludt évért egy. És a csillagok közül egyet rólad neveztem el. Géza a szomszédja.',
      opts: [
        { t: 'Ennél szebb fizetséget sosem kaptam.', to: null, do: once('torony_unnep', 300, 2) },
        { t: 'Jó éjt, Morgó. Vagyis: jó reggelt!', to: 'hub', do: once('torony_unnep', 300, 2) }
      ]
    }
  });

  // ===== five keys: every friend lends a house, and Morgó always travels ahead "to make a start" =====
  Object.assign(nodes, {
    h_ut: {
      who: 'morgo',
      text: c => (c.part === 3 ? 'Látod ezt az öt kulcsot? A teázáson kaptam, öt baráttól. Öt nyaraló, és mind az ötre azt mondták: „csak ki kell szellőztetni”. Ismerem a barátaimat. Hozd a zsákodat! Először a tengerhez megyünk.'
        : c.part === 4 ? 'A második kulcs csupa föld. Göröngy bányájába visz, a mélybe, hőlégballonnal. Ne kérdezd, hogyan! A ballon sem tudja, de lelkes.'
        : c.part === 5 ? 'A harmadik kulcs akkora, mint a bal lábam. Az Óriások Könyvtárát nyitja. Hozz tollseprűt! Ott a porszemet is ketten viszik.'
        : c.part === 6 ? 'A negyedik kulcs reggelre kihajtott, két levele van. Megyünk a Gombaerdőbe! Úgy hallom, a gombák odakint nagyon kényelmesek. Ennek szakértőként utánajárok.'
        : c.part === 7 ? 'Az ötödik kulcs jégből van, úgyhogy most kivételesen sietünk. A Jégpalotába megyünk! Dénes üzeni, hogy befűtött, és hogy vigyázzunk a lépcsővel. Azt is ő építette.'
        : c.part === 8 ? 'Hat képeslap, hat kis kulcs, és mind azt kérdezi, ráér-e a kincstáros. Azt feleltem, hogy persze. Az első Bertáé, a tevéé. Ennyi áll rajta: „Homok. Mindenütt.” Ez segélykiáltás. Irány a Homokvár! Hozz naptejet, rám is!'
        : c.part === 9 ? 'A második képeslap még csöpög. Kornél írta, a bálna. Egyetlen szó: „Kérlek.” A dátum szerint egy hétig írta. A Víz alatti palotába megyünk, hőlégballonnal. A ballon a bánya óta nem kérdez semmit.'
        : c.part === 10 ? 'A harmadik képeslapon elmosódott az írás, mert a feladója sírt rajta. Annyit ki lehet venni, hogy „késik” meg „jaj”. Megyünk a Felhővasútra! Nekem félárú jegy jár, mert az út felét átalszom.'
        : c.part === 11 ? 'A negyedik képeslapon gyönyörű a kézírás, csak végig remeg. „Tisztelettel jelentem, hogy szellemek vannak a kastélyban. Magam is az vagyok.” A Kísértetkastélyba megyünk. Én nem félek. De foghatod a mancsomat.'
        : c.part === 12 ? 'Az ötödik képeslapnak hiányzik a sarka, mert Karamella megkóstolta, mielőtt feladta. Aztán megjött, és én is megkóstoltam. Mézes. A Cukorkagyárba megyünk, kincstáros! Ma nem kell vacsorát csomagolnod.'
        : 'Az utolsó képeslapból kiugrott egy rugó, egyenesen az orromra. Csupa nagybetűvel ez áll rajta: „SEMMI KÜLÖNÖS, CSAK GYERTEK!” Az Óriás játékboltba megyünk. Te értesz ebből valamit, kincstáros? Mert én semmit.'),
      opts: [
        { t: 'Indulhatunk!', to: null },
        { t: 'Te is a ballonnal jössz?', to: 'h_ut2' }
      ]
    },
    h_ut2: {
      who: 'morgo',
      text: c => (c.part < 8 ? 'Én előremegyek, és nekikezdek. Tudom, mit gondolsz. De most másképp lesz: viszek ébresztőórát. Kettőt! Hogy legyen mit lenyomnom.'
        : 'Én előremegyek, és nekikezdek. Ébresztőórát többet nem viszek, a kettő legutóbb egymást is elaltatta. Inkább kiteszek magamra egy táblát: „Nyitva. Kérem, kopogjon hangosan!”'),
      opts: [
        { t: 'Ott találkozunk. Majd felébresztelek.', to: null, mood: 1 },
        { t: 'Beszéljünk másról.', to: 'hub' }
      ]
    },

    // ===== 4: the pirate cove. Tekla, the sea serpent, is so long that she arrives in instalments =====
    kal_elso: {
      who: 'morgo',
      text: 'Föld! Vagyis te! Isten hozott a Kalózöbölben, kincstáros. A teázáson öt barátom öt nyaraló kulcsát adta nekem, és mindegyikre ráfér egy kis rend. Előrejöttem, hogy nekikezdjek. Nekikezdtem.',
      opts: [
        { t: 'Micsoda hely! Kié ez az öböl?', to: 'kal_elso2', mood: 1 },
        { t: 'Nekikezdtél? Homok van a füledben.', to: 'kal_elso3' }
      ]
    },
    kal_elso2: meet(4,
      'Tekláé, a tengeri kígyóé. Remek barát, csak hosszú. Részletekben érkezik: kedden a feje, csütörtökön a farka. A teázáson a fele már búcsúzkodott, a másik fele még csak köszönt. Tessék, egy kis előleg.',
      'Mire a farka ideér, rend lesz.'),
    kal_elso3: meet(4,
      'Felmértem a terepet. Fekve, mert úgy több terep ér hozzám. Az öböl Tekláé, a tengeri kígyóé, aki olyan hosszú, hogy részletekben érkezik. A feje kedden jön, a farka csütörtökön. Addigra készen leszel. Itt az előleg!',
      'Akkor csütörtökig ráérek.'),
    kal_vege: {
      who: 'morgo',
      text: 'Megjött Tekla! Egészben! Ilyen még nem volt. Azt mondta, most először van hol összetekerednie. Körbenézett az öblén, és akkorát sóhajtott, hogy a fél strand arrébb költözött.',
      opts: [
        { t: 'Örülök, hogy tetszik neki.', to: 'kal_vege2', mood: 1 },
        { t: 'Akkor kezdhetem elölről a homokot?', to: 'kal_vege2' }
      ]
    },
    kal_vege2: {
      who: 'morgo',
      text: 'Dehogy, a homok sosincs rossz helyen. Tekla küld neked egy kagylót. Ha belefújsz, minden barátunk meghallja, bárhol jár. Vészhelyzetre való, vagy ha kész a tea. És itt van háromszáz pikkely. Kicsit sós.',
      opts: [
        { t: 'Vigyázok a kagylóra.', to: null, do: once('unnep4', 300, 2) },
        { t: 'És merre tovább?', to: 'hub', do: once('unnep4', 300, 2) }
      ]
    },
    aj_teendo4: offerNode('teendo4',
      'Huszonnégy lámpás áll a stégeken, és mind sötét. Tekla a fényük után szokott hazatalálni. Nélkülük kiköt a szomszéd öbölben, és udvariasságból ott is vacsorázik. A tábortűzben van parázs. Tizenkettő már útmutatás.',
      'Viszem a parazsat.', 'Egy sárkány nem tud lámpást gyújtani?', 'Tizenkettő már világít!'),
    kesz_teendo4: thanksNode(
      'Világítanak! Én is meggyújthattam volna őket, de az utolsó lámpásból, amelyikkel próbálkoztam, világítótorony lett. Tekla üzeni, hogy ma itthon vacsorázik. Itt a jutalmad!',
      'Csak meg ne terítsen mind az ötven méterének.'),
    aj_papagaj: offerNode('papagaj',
      'A hajónak volt egy kapitánya. Derék ember, csak a papagájától kellett megkérdeznie, merre van észak. Az a madár minden titkot tud, és egyet sem tart meg. Ültesd a polcára, mielőtt rólam is mesélni kezd!',
      'Megkeresem a madarat.', 'Előbb meghallgatom, mit mesél.', 'Már a polcon ül, és beszél!'),
    kesz_papagaj: thanksNode(
      'Mit mondott rólam? Hogy éjjel énekelek? Rágalom! Horkolok, csak dallamosan. Fogd a jutalmad, és ha bárki kérdezné, a madár összetévesztett valakivel. Egy másik sárkánnyal. Aki szintén én vagyok.',
      'Szép hangod van álmodban.'),
    aj_palack: offerNode('palack',
      'Kicsi koromban egyszer partra vetett egy palackot a víz. Benne volt az első levél, amit életemben kaptam. Azóta is itt lehet valahol. Ha rábukkansz, tedd a polcra, és felolvasom neked is!',
      'Megkeresem a leveledet.', 'Megint egy levél? Kezdek postás lenni.', 'A palack már a polcon van.'),
    kesz_palack: thanksNode(
      '„Szia! Azt mondják, szörny lakik a tengerben. Az én vagyok. Ráérsz? Tekla.” …Ijedtemben azt feleltem: „Nem.” Aztán utánaküldtem még egy palackot: „De igen.” Ő csak a másodikat tette el. Azóta is ráérek.',
      'Jó, hogy írtál még egyet.'),

    // ===== 5: the crystal mine. Göröngy, the mole, is never lost; he only arrives somewhere else =====
    bany_elso: {
      who: 'morgo',
      text: 'Vigyázz a fejedre! Én is vigyázok az enyémre, azért fekszem. Isten hozott a Kristálybányában, kincstáros! Göröngyé, a vakondé. Ő soha nem téved el, csak néha máshová érkezik, mint ahová indult.',
      opts: [
        { t: 'Mesés! Még a falak is csillognak.', to: 'bany_elso2', mood: 1 },
        { t: 'És most éppen hol van?', to: 'bany_elso3' }
      ]
    },
    bany_elso2: meet(5,
      'Göröngy szerint a kristályok is csillagok, csak ezek tériszonyosak. Ezért laknak idelent. Én azért jöttem a legmélyére, mert odáig gurultam. Tessék, egy kis előleg. Le ne ejtsd, sokáig pattog!',
      'Megmarkolom, és nekilátok.'),
    bany_elso3: meet(5,
      'A születésnapomra indult, alagúton. Háromszáz éve. A teázás kellős közepén bukkant fel, sárosan, egy csokor gyökérrel, és azt mondta: pont időben. Ráhagytuk. Azóta hazafelé tart. Tessék, egy kis előleg.',
      'Mire hazaér, rend lesz.'),
    bany_vege: {
      who: 'morgo',
      text: 'Göröngy hazatalált! Első próbálkozásra! Azt mondja, olyan fényes lett a bánya, hogy már nem volt hol eltévednie. Aztán megállt a tojásnál, amelyet háromszáz éve melenget. És a tojás kopogott. Egyszer.',
      opts: [
        { t: 'És ti mit csináltatok?', to: 'bany_vege2', mood: 1 },
        { t: 'Nem a hasad korgott?', to: 'bany_vege2' }
      ]
    },
    bany_vege2: {
      who: 'morgo',
      text: 'Visszakopogtunk. Azóta csend van, de a jobbik fajta. Nem sürgetjük: ki tudná nálam jobban, milyen az a „még öt perc”. Göröngy neked adta a lámpását, az mindig arra világít, ahol várnak. És itt van háromszáz pikkely.',
      opts: [
        { t: 'Nézd, a ballon felé világít!', to: null, do: once('unnep5', 300, 2) },
        { t: 'Most éppen rád világít.', to: 'hub', do: once('unnep5', 300, 2) }
      ]
    },
    aj_teendo5: offerNode('teendo5',
      'Huszonnégy kristály elfakult, mert háromszáz éve senki sem mondta nekik, hogy szépek. Göröngy mondta volna, de rövidlátó, és mindvégig egy vödröt dicsért. A tóban fényvíz van, attól magukhoz térnek. Tizenkettőnél már az orromat is látni.',
      'Merítek nekik a fényből.', 'Az orrodat sötétben is látni.', 'Tizenkettő már ragyog!'),
    kesz_teendo5: thanksNode(
      'Látom az orromat! Nagyobb, mint emlékeztem. A kristályok meg úgy ragyognak, mintha jó hírt kaptak volna. Göröngy is jött, és ezúttal a megfelelőt dicsérte meg. Itt a jutalmad!',
      'A vödörnek majd én szólok, kíméletesen.'),
    aj_vakond: offerNode('vakond',
      'Göröngy brigádja háromszáz éve megállás nélkül ás. Elveszett a vezér-vakond, és csak ő mondhatja ki, hogy „szünet”. Állítsd a polcára, kérlek! Szegények elfáradtak, és már a kincstáram alatt járnak.',
      'Megkeresem a főnököt.', 'Szünetet hirdetni te is tudnál.', 'Már a polcról vezényel!'),
    kesz_vakond: thanksNode(
      'Hallod? Semmi. Ez a szünet! A brigád leült, elővette az uzsonnát, és végre beszélgetni kezdett. Kiderült, hogy ketten közülük testvérek. Tessék, a jutalmad.',
      'Jó étvágyat a brigádnak!'),
    aj_ostojas: offerNode('ostojas',
      'Göröngy nem tévedésből késett el a születésnapomról. Talált útközben egy tojást. Hideg volt, és egyedül. Mellé ült, hogy megmelengesse, csak öt percre. Most elkeveredett a kupacok közt, és Göröngy nem alszik miatta. Megkeresnéd?',
      'Megkeresem, Morgó.', 'Nálatok öt perc az háromszáz év, ugye?', 'A polcon van, és még meleg!'),
    kesz_ostojas: thanksNode(
      'Meleg. Még mindig. Göröngy senkinek sem mondta el, miért késett, nehogy kifogásnak hangozzék. Én meg azt hittem, elfelejtett. Van, aki azért nem ér oda, mert éppen valaki mellett ül. Tessék, a jutalmad.',
      'Üljünk mellé mi is egy kicsit.'),

    // ===== 6: the giants' library. Rozália, the giant grandmother of the cup, whispers like a thunderstorm =====
    konyv_elso: {
      who: 'morgo',
      text: 'Csss! Könyvtárban vagyunk. Rozáliáé, az óriásnagyié. Igen, ő az, akinek a csészéjét őriztem. Ő suttog a legszebben a világon. Olyankor csak az ablakok ugranak ki, a hegyek maradnak.',
      opts: [
        { t: 'Mekkora könyvek! Eltévednék bennük.', to: 'konyv_elso2', mood: 1 },
        { t: 'Te egy nyitott könyvben fekszel?', to: 'konyv_elso3' }
      ]
    },
    konyv_elso2: meet(6,
      'Én már eltévedtem egyben. A harmadik fejezetnél ledőltem, és ott ért az este. Rozália könyvjelzőnek nézett. Azóta végre tudja, hol tart. Tessék, egy kis előleg. Óvatosan lapozz, huzatot csinál!',
      'Lábujjhegyen nekilátok.'),
    konyv_elso3: meet(6,
      'Olvasok! Alulról. Így a szavak lassan átszivárognak. A harmadik fejezetnél tartok, az egészen puha. Rozália azt hiszi, könyvjelző vagyok, és nem volt szívem kijavítani. Tessék, egy kis előleg.',
      'Szólj, ha izgalmas lesz a párna.'),
    konyv_vege: {
      who: 'morgo',
      text: 'Rozália végigsétált a polcok előtt, és nem szólt semmit. A hegyek megkönnyebbültek. Aztán leült, és elővett egy mesét. Háromszáz éve abbahagyta, mert elaludtam, és nélkülem nem volt hajlandó továbblapozni.',
      opts: [
        { t: 'És most végighallgattad?', to: 'konyv_vege2', mood: 1 },
        { t: 'Ezt nevezem hosszú könyvkölcsönzésnek.', to: 'konyv_vege2' }
      ]
    },
    konyv_vege2: {
      who: 'morgo',
      text: 'Végighallgattam. Ébren! Egy sárkányról szól, aki nagyon sokáig vár valakire. És ott, ahol a végének kellene lennie, üres a papír. Rozália neked adta a tollát. Szerinte mi ketten majd kitaláljuk. A háromszáz pikkelyt én adom hozzá.',
      opts: [
        { t: 'Találunk neki egy jó véget.', to: null, do: once('unnep6', 300, 2) },
        { t: 'Csak el ne aludj, mire meglesz!', to: 'hub', do: once('unnep6', 300, 2) }
      ]
    },
    aj_teendo6: offerNode('teendo6',
      'Huszonnégy könyvből kifakultak a betűk. Betűk nélkül a könyv csak egy rosszul tömött párna, ezt tapasztalatból mondom. Az óriás tintatartóban van friss tinta, annak a szagára hazajönnek. Tizenkettő már könyvtárnak számít.',
      'Hazahívom a betűket.', 'Szóval aludtál rajtuk.', 'Tizenkettő már olvasható!'),
    kesz_teendo6: thanksNode(
      'Megjöttek a betűk! Az egyik könyvben fordítva álltak sorba, de így izgalmasabb: a végén mutatkoznak be a szereplők. Rozália örömében tapsolt egyet. Azóta keresem a szemöldökömet. Itt a jutalmad!',
      'Ott van a bal füled mögött.'),
    aj_bagoly: offerNode('bagoly',
      'Rozália helyettese egy bagoly. Éjjel kellene ébren lennie, de ő éjjel alszik. Nappal is, hogy ne legyen feltűnő. Nagyra tartom. Ültesd a polcára, onnan legalább úgy fest, mintha felügyelne!',
      'Halkan viszem, nehogy felébredjen.', 'Emlékeztet valakire. De kire is?', 'Már a polcon alszik!'),
    kesz_bagoly: thanksNode(
      'Ott ül, csukott szemmel, és mindenki halkabban lapoz a közelében. Ezt hívják tekintélynek. Tanácsot kértem tőle, de a válasz közepén elaludt. Micsoda mester! Tessék, a jutalmad.',
      'Tanulhatnánk tőle mindketten.'),
    aj_tekercs: offerNode('tekercs',
      'A csillagoknak ígértem egy mesét. El is mondanám, csak a végét nem tudom: mindig elaludtam előtte. Rozália egy tekercsről olvasta nekem, és az valahol itt hever. Szeretném tudni, hogy jól végződik-e.',
      'Megkeresem, és megnézzük.', 'Még a saját esti mesédről is elkéstél?', 'A tekercs a polcon van.'),
    kesz_tekercs: thanksNode(
      'Egy sárkány ül benne a kincsén, és azt hiszi, a kincset őrzi. Pedig valakit vár. Aztán… semmi, üres a papír. Rozália azt mondja, a vége nem veszett el, csak még nem történt meg. Tessék, a jutalmad.',
      'Lehet, hogy már elkezdődött.'),

    // ===== 7: the mushroom forest. Moha, the spirit of the wood, turns into a bush when looked at =====
    gomba_elso: {
      who: 'morgo',
      text: 'Csak lassan, kincstáros, ne nézz oda hirtelen! Ez a Gombaerdő, Moháé, az erdő szelleméé. Olyan szégyenlős, hogy ha ránéznek, bokorrá változik. A teázáson három órán át locsoltuk, mire rájöttünk.',
      opts: [
        { t: 'Szervusz, Moha! Gyönyörű az erdőd.', to: 'gomba_elso2', mood: 1 },
        { t: 'Melyik bokor az?', to: 'gomba_elso3' }
      ]
    },
    gomba_elso2: meet(7,
      'Láttad? Az egyik bokor elpirult! Ilyen szépen még senki sem köszönt neki. Én is szoktam, de eddig mindig a rossz bokorhoz beszéltem. Igaz, az is jó hallgatóság volt. Tessék, egy kis előleg.',
      'Ezentúl minden bokornak köszönök.'),
    gomba_elso3: meet(7,
      'Ezt nem illik megkérdezni. Meg nem is tudom. Tegnap egy órán át beszélgettem vele, aztán kiderült, hogy szeder. Köszönj mindegyiknek, abból nem lehet baj! Tessék, egy kis előleg.',
      'Jó napot, bokrok! Nekilátok.'),
    gomba_vege: {
      who: 'morgo',
      text: 'Moha itt járt! Nem bokorként. Kijött a fák közül, megállt mellettem, és nézte a rendet. Én nem mertem odanézni. Aztán kimondott egy szót. Háromszáz éve az elsőt.',
      opts: [
        { t: 'Mit mondott?', to: 'gomba_vege2', mood: 1 },
        { t: 'Biztos, hogy nem a szeder volt?', to: 'gomba_vege2' }
      ]
    },
    gomba_vege2: {
      who: 'morgo',
      text: 'Azt mondta: „Maradjatok.” Aztán megint bokor lett, de nagyon boldog bokor. A tündérpalotájában két szoba van, a második a vendégeké. Itt a kulcsa, kettőnknek. Akkora, mint egy gombostű. És háromszáz pikkely.',
      opts: [
        { t: 'Köszönjük, Moha! Nem nézek oda.', to: null, mood: 1, do: once('unnep7', 300, 2) },
        { t: 'Majd felváltva férünk be.', to: 'hub', do: once('unnep7', 300, 2) }
      ]
    },
    aj_teendo7: offerNode('teendo7',
      'Huszonnégy szentjánosbogár alszik az erdőben. Esténként világítaniuk kellene, de valaki horkolt, ők meg azt hitték, vihar van, és elbújtak. Hogy ki volt, azt homály fedi. A kaptárban van méz, arra felébrednek. Tizenkettő már eloszlatja.',
      'Viszem a mézet.', 'Homály? Én tudom, ki horkolt.', 'Tizenkettő már ott röpköd!'),
    kesz_teendo7: thanksNode(
      'Nézd, táncolnak! Az egyik az orromra ült, olvasni lehetne mellette. A homály is eloszlott: tényleg én horkoltam. Bocsánatot kértem, mindegyiktől külön. Itt a jutalmad!',
      'Mindegyiktől? Ez szép volt tőled.'),
    aj_suni: offerNode('suni',
      'Süni úr háromszáz éve siet valahová. Folyton rohan, de sosem jut messzire, mert útközben elfelejti, merre indult. Szerintem egy polcra. Segíts neki odaérni, kérlek! Elfáradok, ha nézem.',
      'Odakísérem.', 'Vagyis a pontos ellentéted.', 'Már ott áll a polcon!'),
    kesz_suni: thanksNode(
      'Megérkezett! Körülnézett, és azt mondta: „Ez az!” Aztán megkérdezte, mi ilyenkor a teendő. Mondtam, hogy semmi. Azóta jegyzetel. Holnap tartom neki a második leckét: ugyanez, fekve. Itt a jutalmad!',
      'Jobb tanárt nem is találhatott volna.'),
    aj_tunder: offerNode('tunder',
      'Moha épített egy palotát. Két szobája van: az egyik az övé, a másik a vendégé. De a vendég sosem jött, mert Moha senkinek sem merte megmondani, hogy várja. Megkeresnéd a palotát? Csak úgy, mintha véletlen lenne.',
      'Véletlenül éppen arra megyek.', 'Két szoba, és már palota?', 'Véletlenül már a polcon van.'),
    kesz_tunder: thanksNode(
      'A második szobában vetett ágy van, a párnán egy cédula: „Morgó.” A tinta háromszáz éves. Moha itt áll mögöttünk, bokorként, és zörög örömében. Ne fordulj meg! …Én sem fordulok. Csak az orrom folyik. Tessék, a jutalmad.',
      'A nagylábujjad talán befér.'),

    // ===== 8: the ice palace. Dénes, the snow giant, melts when he is moved =====
    jeg_elso: {
      who: 'morgo',
      text: 'Csukd be az ajtót, kimegy a hideg! Isten hozott a Jégpalotában, kincstáros. Dénesé, a hóóriásé. Rettentő erős, és rettentő lágyszívű: ha meghatódik, olvadni kezd. Ezért vele csak száraz dolgokról beszélünk.',
      opts: [
        { t: 'Mintha egy hópehely belsejében járnék!', to: 'jeg_elso2', mood: 1 },
        { t: 'Kandalló egy jégpalotában?', to: 'jeg_elso3' }
      ]
    },
    jeg_elso2: meet(8,
      'Ezt neki el ne mondd! Egyszer valaki megdicsérte a lépcsőit, és Dénes kettőt is telesírt belőlük. Reggelre csúszda lett mindkettő. Azóta ne mondja nekem senki, hogy a könnyek nem visznek sehová. Tessék, az előleg.',
      'Csak szárazon fogom dicsérni.'),
    jeg_elso3: meet(8,
      'A vendégeknek építette. Ő maga sosem ül mellé, érthető okból. Odakint áll az ablaknál, és onnan nézi, milyen melegünk van. Azt mondja, onnan látni a legjobban. Tessék, egy kis előleg.',
      'Integetek neki, aztán nekilátok.'),
    jeg_vege: {
      who: 'morgo',
      text: 'Öt kulcs, nyolc terem, és minden a helyén. Kölcsönvettem a kagylódat, és belefújtam. Göröngy lámpását kitettem az ablakba. Azt hittem, sokáig kell majd várni. Várni tudok. De nézz csak ki, kincstáros: már jönnek.',
      opts: [
        { t: 'Mindenki itt van?', to: 'jeg_vege2', mood: 1 },
        { t: 'Felteszem a teát.', to: 'jeg_vege2' }
      ]
    },
    jeg_vege2: {
      who: 'morgo',
      text: 'Mindenki. Tekla egészben jött. Göröngy a padló alól, és azt állítja, pont ide indult. Rozália halkan köszönt, csak két jégcsap esett le. Van két fenyőfánk is. Az egyik Moha. Dénes pedig most először bejött az ablak mögül.',
      opts: [
        { t: 'Nem fog elolvadni?', to: 'jeg_vege3' },
        { t: 'Akkor felkerülhet a csillag a fára.', to: 'jeg_vege3' }
      ]
    },
    jeg_vege3: {
      who: 'morgo',
      text: 'Csöpög egy kicsit. Azt mondja, megéri. Ő tette fel a csillagot, és utána nagyon sokáig senki sem szólt semmit. Aztán a tojás kinyílt, egy résnyire. Valaki kinézett, ásított, és visszahúzta magára a héját. Tisztára, mint én.',
      opts: [
        { t: 'Hagyjuk még öt percet aludni.', to: 'jeg_vege4', mood: 1 },
        { t: 'És a mese? Annak lett vége?', to: 'jeg_vege4' }
      ]
    },
    jeg_vege4: {
      who: 'morgo',
      text: 'Közben beírtam a mese végét, Rozália tollával. „Aztán bejött valaki, aki nem elvinni akart valamit. És ott maradt.” Felolvastam nekik. Életemben először értem egy mese végére ébren. Nézz körül: mindenki alszik.',
      opts: [
        { t: 'Ez volt a legszebb mese, Morgó.', to: 'jeg_vege5', mood: 1 },
        { t: 'A csillagoknak is elmondod?', to: 'jeg_vege5' }
      ]
    },
    jeg_vege5: {
      who: 'morgo',
      text: 'A csillagok az ablakból hallgatták. Géza is. …Volt a kosár alján egy huszonötödik sál. A te neved van belekötve, és háromszáz pikkely belecsavarva. Dőlj le, kincstáros! Eddig te dolgoztál, amíg én aludtam. Ma én maradok ébren.',
      opts: [
        { t: 'Jó. De csak öt percre.', to: 'jeg_vege6', do: once('unnep8', 300, 2) },
        { t: 'Jó éjt, Morgó.', to: null, do: once('unnep8', 300, 2) }
      ]
    },
    jeg_vege6: {
      who: 'morgo',
      text: 'Jó reggelt! Ez az öt perc hajnalig tartott, büszke vagyok rád. Közben megjött a posta. A barátaim az egész világnak elhíresztelték, milyen kincstárosom van. Hat képeslap, mindegyiken egy kérés, és mindegyikhez egy kis kulcs.',
      opts: [
        { t: 'Melyikkel kezdjük?', to: 'h_ut', mood: 1 },
        { t: 'Előbb megiszom a kakaómat.', to: null }
      ]
    },
    aj_teendo8: offerNode('teendo8',
      'Huszonnégy pingvinfióka didereg a palotában. Azt állítják, nem fáznak, csak kopogtatnak a csőrükkel. Rozália kötött nekik sálakat, ott a kosár a kandallónál. Ha tizenkettő már melegszik, a többi hozzájuk bújik.',
      'Viszem a sálakat.', 'Fűteni nem egyszerűbb, sárkány?', 'Tizenkettőn már ott a sál!'),
    kesz_teendo8: thanksNode(
      'Sorba álltak, mint egy nagyon büszke ruhaszárító! Fűtöttem volna én is, de jégpalotában az nem udvarias. Először elmegy a hideg, aztán a palota. Itt a jutalmad!',
      'Jól áll nekik a büszkeség.'),
    aj_pingvin: offerNode('pingvin',
      'A legkisebb pingvin folyton elvész, mert mindenki hógolyónak nézi. Egyszer majdnem el is dobták, azóta gyanakvó. Tedd a többi közé, kérlek! Ha lehet, középre. Ott a legmelegebb.',
      'Szorítok neki helyet.', 'Hógolyó, csőrrel. Meglesz.', 'Már ott áll a többi között!'),
    kesz_pingvin: thanksNode(
      c => 'A pingvinek megszámolták egymást, és most először jött ki a végeredmény. ' +
        (c.finished('takaro') ? 'Kölcsönadtam a legkisebbnek a zöld takarómat. Képzeld, kincstáros: neki nem rövid.' : 'Örömükben hátba veregették egymást, és végigdőlt az egész sor. A legkisebb kérte, hogy még egyszer.') + ' Tessék, a jutalmad.',
      'Most már mindenki megvan.'),
    aj_csucs: offerNode('csucs',
      'Dénesnek van egy nagy fenyője, és a tetején háromszáz éve nincs csillag. A barátaim minden télen körbeállták, és megfogadták, hogy csak akkor teszik fel, ha mindenki itt lesz. Én hiányoztam. Megkeresnéd azt a csillagot?',
      'Megkeresem. Most már itt vagy.', 'Háromszáz telet aludtál át?', 'A csillag a polcon ragyog.'),
    kesz_csucs: thanksNode(
      'Ez az! Minden télen kifényesítették, és visszatették a dobozába. Háromszázszor. És egyikük sem mondta, hogy ugyan, hagyjuk már. …Nem sírok, csak olvadok. Dénestől kaptam el. Tessék, a jutalmad.',
      'Idén nem kerül vissza a dobozba.')
  });

  // ===== six postcards: the friends have told the world, and six more of them send a plea and a little key.
  // Clues for the end: Berta’s box, Kornél’s “Bol-dog”, Pihe’s special train, the table cloth for fourteen, the cake nobody tasted =====
  Object.assign(nodes, {
    // ===== 9: the sand castle. Berta, an old camel, always knows the way and never says it =====
    homok_elso: {
      who: 'morgo',
      text: 'Víz! …Ja, te vagy az, kincstáros. Az is jó. Isten hozott a Homokvárban! Bertáé, a tevéé. Ő mindig tudja, merre kell menni, csak sosem mondja meg. Rád néz, és hosszan rágódik rajta.',
      opts: [
        { t: 'Micsoda vár! Tényleg mind homokból van?', to: 'homok_elso2', mood: 1 },
        { t: 'És te hogy találtál ide?', to: 'homok_elso3' }
      ]
    },
    homok_elso2: meet(9,
      'Az utolsó toronyig. Egy óriásgyerek építette, aztán hazahívták vacsorázni. Berta azóta őrzi neki, és minden este kinéz az útra. Sosem mondta, kit vár, de a vödörhöz senki sem nyúlhat. Tessék, egy kis előleg.',
      'Úgy rakok rendet, mintha holnap jönne.'),
    homok_elso3: meet(9,
      'Bertát követtem. Három napig mentünk körbe-körbe a kapu előtt. Ő végig tudta, hogy megérkeztünk, csak azt hitte, sétálni szeretek. Én! Tessék, egy kis előleg. Itt maradok a szőnyegeken, amíg a lábam megbocsát.',
      'Szólj, ha kibékültetek.'),
    homok_vege: {
      who: 'morgo',
      text: 'Berta végigment a váron, megállt előttem, és balra nézett. Nem szólt, csak nézett, és rágott. Végül elindultam balra, mert úgy éreztem, másképp sosem lesz vége. Képzeld, mi volt ott!',
      opts: [
        { t: 'Mi volt ott?', to: 'homok_vege2', mood: 1 },
        { t: 'Homok. Homokra tippelek.', to: 'homok_vege2' }
      ]
    },
    homok_vege2: {
      who: 'morgo',
      text: 'Két puha gödör a napernyő árnyékában. Az egyik sárkányméretű, a másik éppen akkora, mint te. Berta végig ide akart hozni minket. Küld egy dobozt is, de csak „odaát” szabad kinyitni. Hogy hol, azt nem mondta. És háromszázötven pikkely.',
      opts: [
        { t: 'Nem kérdezem. Úgysem mondaná meg.', to: null, do: once('unnep9', 350, 2) },
        { t: 'És merre tovább?', to: 'hub', do: once('unnep9', 350, 2) }
      ]
    },
    aj_teendo9: offerNode('teendo9',
      'Huszonnégy kis torony leomlott. Az egyiknek nekidőltem, a többi követte a példámat. Berta tudja, hogy én voltam, de nem mondja, csak néz. Az oázisnál van vizes homok. Ha tizenkettő áll, talán már másfelé is néz.',
      'Hozom a kisvödröt.', 'Huszonnégy torony, egyetlen szundítás.', 'Tizenkettő már újra áll!'),
    kesz_teendo9: thanksNode(
      'Állnak, és mindegyiken zászló lobog! Az egyikbe beköltözött egy gyík, és máris kifogásolja a kilátást. Berta biccentett egyet. Nála ez felér egy ünnepi beszéddel. Itt a jutalmad!',
      'Visszabiccentek neki.'),
    aj_nyakorv: offerNode('nyakorv',
      'Berta sosem mondja, merre megy, ezért csengőt kötöttek a nyakörvére, és a karaván azt követte. Aztán a nyakörv elveszett. A karaván azóta körben jár, és udvariasan követi saját magát. Megkeresnéd?',
      'Megyek a csengőszó után.', 'Senki sem kérdezte meg, merre?', 'Már ott van a tevék között!'),
    kesz_nyakorv: thanksNode(
      'A polcról is elcsilingel az egész váron át! A karaván megállt, megfordult, és megérkezett. Kiderült, hogy háromszáz éve a sarkon túl sétálnak. Berta tudta. Persze hogy tudta. Tessék, a jutalmad.',
      'Legközelebb szóljunk nekik.'),
    aj_homokora: offerNode('homokora',
      'Itt mérték ki a világ első öt percét, homokórával. Aztán az óra elveszett, és azóta mindenki csak érzésre mondja, hogy öt perc. Én is. Lehet, hogy egy kicsit rosszul érzem. Jó volna egyszer utánanézni.',
      'Megkeresem, és lemérjük.', 'Egy kicsit? Úgy háromszáz évvel.', 'A homokóra már a polcon van.'),
    kesz_homokora: thanksNode(
      'Megfordítottam, és végignéztem. Kincstáros… ez az öt perc? Hiszen ez semmi! Mire jól elhelyezkedik benne az ember, le is pereg. …Milyen sokan vártak rám ennél tovább. Tessék, a jutalmad. Látod, máris adom.',
      'Most már ráérünk, Morgó.'),

    // ===== 10: the palace under the sea. Kornél, a whale, speaks so slowly that one word lasts a whole hall =====
    viz_elso: {
      who: 'morgo',
      text: 'Blubb. Vagyis isten hozott a Víz alatti palotában, kincstáros! Kornélé, a bálnáé. Akkora, mint egy hegy, és úgy beszél, ahogy a hó esik: halkan, lassan, és mire észreveszed, már egy ideje tart.',
      opts: [
        { t: 'Gyönyörű! Itt úszva kell takarítani?', to: 'viz_elso2', mood: 1 },
        { t: 'És most éppen mit mond?', to: 'viz_elso3' }
      ]
    },
    viz_elso2: meet(10,
      'Nem kell, a búrák alatt száraz a padló, és levegő is van. Kornél fújja be minden reggel, egyetlen sóhajjal. Ha valamelyik ablak rád kacsint, az nem ablak, hanem ő. Tessék, egy kis előleg.',
      'Visszakacsintok, és nekilátok.'),
    viz_elso3: meet(10,
      'Ma reggel kezdett bele egy szóba. Egyelőre ott tart, hogy „Booo”. Lehet belőle borsó, bodza vagy bocsánat, én bármelyiknek örülnék. Nem sürgetem, engem sem szoktak. Tessék, egy kis előleg.',
      'Mire kimondja, rend lesz.'),
    viz_vege: {
      who: 'morgo',
      text: 'Csss, hallgasd! Amióta megérkeztünk, Kornél egyetlen szót mond, és az előbb ért a végére: „Bol-dog.” Hallottad, kincstáros? Rendet raktál, és ő boldog. Rövid beszéd volt, mégis mindenki sírt. Itt lent persze nehéz megállapítani.',
      opts: [
        { t: 'Én is az vagyok, Kornél!', to: 'viz_vege2', mood: 1 },
        { t: 'Biztos, hogy ez volt a vége?', to: 'viz_vege2' }
      ]
    },
    viz_vege2: {
      who: 'morgo',
      text: 'Most mély levegőt vesz. Lehet, hogy lesz folytatása, valamikor a hónap végén. Addig is küld neked egy buborékot. A nevetése van benne: halk, de nagyon sokáig tart. És itt van háromszázötven pikkely. Rázd ki belőle a vizet!',
      opts: [
        { t: 'Ünnepnapra teszem el a buborékot.', to: null, do: once('unnep10', 350, 2) },
        { t: 'És merre tovább?', to: 'hub', do: once('unnep10', 350, 2) }
      ]
    },
    aj_teendo10: offerNode('teendo10',
      'Huszonnégy kagyló unatkozik a palotában. Becsukták a szájukat, mert nem volt miről beszélniük. Egyetlen homokszem kell nekik, abból gyöngyöt csinálnak. Én is így gyűjtöttem kincset: ráfeküdtem valamire, és vártam.',
      'Viszem a homokszemeket.', 'Akkor te egy nagyon nagy kagyló vagy.', 'Tizenkettő már gyöngyöt nevel!'),
    kesz_teendo10: thanksNode(
      'Kinyíltak, és mindegyik a gyöngyét mutogatja! Az egyik megkért, hogy tartsam egy percig, amíg nyújtózkodik. Visszaadtam neki. Kincstáros, sárkány vagyok, és visszaadtam! Itt a jutalmad.',
      'Büszke vagyok rád, Morgó.'),
    aj_fesu: offerNode('fesu',
      'Kornélnak van egy fésűje. Haja nincs. Egyszer megkérdeztem, minek neki, és két hétig magyarázta, nagyon türelmesen: a hullámokat fésüli vele. Amióta elveszett, kócos a tenger. Megkeresnéd?',
      'Megkeresem, és megfésüljük a tengert.', 'Két hétig? És végig ébren voltál?', 'Már ott van a fésűk között!'),
    kesz_fesu: thanksNode(
      'Nézd azt a vizet! Szépen elválasztva, középen. Kornél aztán az én tüskéimet is átfésülte, úgyhogy ma minden hal utánam fordul. Fogd a jutalmad, és mondd, hogy jól áll!',
      'Nagyon jól áll, Morgó.'),
    aj_holdgyongy: offerNode('holdgyongy',
      'Van itt egy gyöngy, amelyik esténként úgy világít, mint a hold. Kornél csak mellette tud elaludni, és háromszáz éve nem találja. Tudom én, milyen az, ha hiányzik valami, amivel betakaróznál. Megkeresnéd neki?',
      'Megkeresem, hogy végre alhasson.', 'Te lámpa nélkül is boldogulsz.', 'Már ott világít a polcon.'),
    kesz_holdgyongy: thanksNode(
      'Tudod, miből lett? Egy homokszemből, amelyik útban volt. De a kagyló nem lökte ki, hanem betakargatta, minden este egy kicsit. …Én is elég sokáig feküdtem útban, kincstáros. És te sem löktél ki. Tessék, a jutalmad.',
      'Nézd csak, te is fénylesz.'),

    // ===== 11: the cloud railway. Pihe, the stationmaster, a small nervous cloud, rains when a train is late =====
    felho_elso: {
      who: 'morgo',
      text: c => 'Vigyázz, a padló is felhő! Isten hozott a Felhővasúton, kincstáros! Az állomásfőnök neve Pihe. ' +
        (c.finished('takaro') ? 'Nem a moly, hanem egy kicsi felhő. ' : 'Kicsi, kerek felhő. ') + 'Nagyon rendes, és nagyon ideges: ha késik egy vonat, elered. Ma már háromszor törölköztem.',
      opts: [
        { t: 'De szép! Integetnek a vonatról.', to: 'felho_elso2', mood: 1 },
        { t: 'És sokszor késik a vonat?', to: 'felho_elso3' }
      ]
    },
    felho_elso2: meet(11,
      'Integess vissza! Pihe minden induló vonatot megtapsol, és minden érkezőt megölel. Nedves dolog, de jólesik. Azt mondja, egy állomásfőnök igazából arra való, hogy valaki ott álljon a peronon. Tessék, egy kis előleg.',
      'Integetek, aztán nekilátok.'),
    felho_elso3: meet(11,
      'Két percet, néha hármat. Pihének az már felhőszakadás. Ezért jár itt mindenki esernyővel, pedig a rendes eső jóval lejjebb lakik. Tessék, egy kis előleg. Tedd zsebre gyorsan, mert fél perc múlva jön a következő!',
      'Sietek, nehogy miattam essen.'),
    felho_vege: {
      who: 'morgo',
      text: 'Ma minden vonat percre pontosan érkezett. Mind! Pihe megnézte az óráját, aztán a menetrendet, aztán megint az óráját. És zokogni kezdett.',
      opts: [
        { t: 'De hát miért? Semmi sem késett!', to: 'felho_vege2', mood: 1 },
        { t: 'Hozom az esernyőt.', to: 'felho_vege2' }
      ]
    },
    felho_vege2: {
      who: 'morgo',
      text: 'Örömében! Az is eső, csak szivárvány a vége. Aztán kiírt egy különvonatot, úti cél: „Titok.” Kérdeztem, hová megy, és egészen rózsaszín lett. Neked a sípját adta: ha belefújsz, valaki biztosan megvár. És háromszázötven pikkely.',
      opts: [
        { t: 'Akkor sosem késem le semmit.', to: null, do: once('unnep11', 350, 2) },
        { t: 'És mi merre megyünk?', to: 'hub', do: once('unnep11', 350, 2) }
      ]
    },
    aj_teendo11: offerNode('teendo11',
      'Huszonnégy felhőcske duzzog, mert valaki egyszer azt mondta, hogy borús idő lesz. Magukra vették. A szivárvány lábánál van festék, attól jobb kedvük lesz. Ha tizenkettő kiderül, az már napsütésnek számít.',
      'Viszek nekik egy kis színt.', 'Ki volt az a valaki, Morgó?', 'Tizenkettő már mosolyog!'),
    kesz_teendo11: thanksNode(
      'Kiderültek! Az egyik narancssárga lett, és közölte, hogy ő mostantól naplemente. Ráhagytam. Én is háromszáz évig mondogattam, hogy mindjárt felkelek. Itt a jutalmad!',
      'Szerintem is szép naplemente.'),
    aj_borond: offerNode('borond',
      'Pihe háromszáz éve el szeretne utazni. Be is csomagolt, de mindig megvárja, hogy előbb mindenki más hazaérjen. Közben elveszett a bőröndje. Megkeresnéd? Legalább a csomagja legyen nyugodt.',
      'Megkeresem neki.', 'Ennyi idő alatt gyalog is odaért volna.', 'Már a polcon van, becsatolva!'),
    kesz_borond: thanksNode(
      'Véletlenül kinyílt. Hatvan zsebkendő volt benne, meg egy fürdőruha. Egy felhő, aki a tengerhez vágyik! Meghívtam Tekla öblébe. Azt mondta, jön, amint befut az utolsó vonat. Addig vele várok, abban jó vagyok. Tessék, a jutalmad.',
      'Jobb útitársat nem is kaphatott volna.'),
    aj_vonatjegy: offerNode('vonatjegy',
      'Áll egy vonat a mellékvágányon. Háromszáz éve nem indul el, mert hiányzik egy utasa, és Pihe nélküle nem engedi útnak. Hogy ki az, az arany jegyen áll, de az elkallódott. Szegény, biztosan nagyon szégyelli magát.',
      'Kiderítjük, ki az.', 'Van egy tippem, ki lehet az.', 'Megvan a jegy. Olvasd el!'),
    kesz_vonatjegy: thanksNode(
      '„Egy sárkány, ablak mellé.” Én voltam az. …Odavittem a jegyet Pihének. Kilyukasztotta, sípolt, és a vonat elindult, háromszáz év késéssel. És Pihe nem sírt. De valakinek muszáj volt. Tessék, a jutalmad.',
      'Jó utat, Morgó! Integetek.'),

    // ===== 12: the haunted castle. Lepedő úr, a ghost butler with perfect manners, is afraid of everything =====
    szellem_elso: {
      who: 'morgo',
      text: 'Isten hozott a Kísértetkastélyban, kincstáros! Csak halkan: Lepedő úr, a komornyik kifogástalan modorú szellem, és mindentől fél. Reggel belenézett a tükörbe, nem látott benne senkit, és elájult.',
      opts: [
        { t: 'Jó napot, Lepedő úr! Csak rendet rakok.', to: 'szellem_elso2', mood: 1 },
        { t: 'Látom, neked már meg is ágyaztak.', to: 'szellem_elso3' }
      ]
    },
    szellem_elso2: meet(12,
      'Láttad? Meghajolt a függöny mögött. Aztán bocsánatot kért a függönytől. Azt üzeni, végtelenül örül neked, és ha lehet, ne tüsszents. Tessék, egy kis előleg. Ne csörgesd, kérlek!',
      'Lábujjhegyen nekilátok.'),
    szellem_elso3: meet(12,
      'Lepedő úr maga rázta fel a párnámat. Megijedt a tollaktól, és felugrott a csillárra. Onnan kívánt jó éjszakát, hibátlan meghajlással. Ilyen kiszolgálásban még sosem volt részem. Tessék, egy kis előleg.',
      'Lesegítem, aztán nekilátok.'),
    szellem_vege: {
      who: 'morgo',
      text: 'Lepedő úr egyedül végigjárta a kastélyt. Gyertya nélkül! Aztán halálra váltan odajött hozzám, és jelentette, hogy baj van: reggel óta nem fél semmitől. Attól fél, hogy elromlott.',
      opts: [
        { t: 'Mondd meg neki, hogy ez a bátorság!', to: 'szellem_vege2', mood: 1 },
        { t: 'Huhogjak neki egyet?', to: 'szellem_vege2' }
      ]
    },
    szellem_vege2: {
      who: 'morgo',
      text: 'Megnyugodott, és vasalni kezdett egy óriási abroszt, tizennégy személyre. Kérdeztem, kit várunk. „Félek, hogy elárulom”, felelte, és átment a falon. Neked a csengőjét küldi: csengess, és majd ő fél helyetted. És háromszázötven pikkely.',
      opts: [
        { t: 'Ennél udvariasabb ajándék nincs is.', to: null, do: once('unnep12', 350, 2) },
        { t: 'Tizennégyre? Na és mi merre megyünk?', to: 'hub', do: once('unnep12', 350, 2) }
      ]
    },
    aj_teendo12: offerNode('teendo12',
      'Az nem szennyes, kincstáros, hanem huszonnégy kis szellem. Összegyűrődtek álmukban. Gyűrötten nem lehet lebegni, csak bánatosan heverni. Az üstnél felmelegítheted a vasalót. Tizenkettő már kitesz egy szép kis huzatot.',
      'Kisimítom a gondjaikat.', 'Te is elég gyűrött vagy reggelente.', 'Tizenkettő már simán lebeg!'),
    kesz_teendo12: thanksNode(
      'Lebegnek, frissen, élre vasalva! Az egyik még meleg volt, azt magamra terítettem. Kuncogott. Lepedő úr meghatódva nézte őket, és a gőztől is csak kétszer ijedt meg. Itt a jutalmad!',
      'A meleg szellem a legjobb takaró.'),
    aj_kisszellem: offerNode('kisszellem',
      'A legkisebb szellem írta oda. Huhogni tanul, de egyelőre csak kérdezve megy neki: „Hu?” Ha erre valaki azt feleli, hogy „Tessék?”, zavarba jön, és elbújik. Most is elbújt valahol. Megkeresnéd?',
      'Megkeresem, és meg is ijedek.', 'Hu? Akarom mondani: hol?', 'Már ott lebeg a polcon!'),
    kesz_kisszellem: thanksNode(
      'Megkértük, hogy mutassa meg, mit tud. Körülnézett, meglátta a nagy rendet, és kiszaladt a száján: „Hú!” Tökéletes volt! Lepedő úr felugrott a kandallóra, és onnan tapsolt. Tessék, a jutalmad.',
      'Én is megijedtem. Becsszó.'),
    aj_portre: offerNode('portre',
      'Lepedő úrnak egyetlen családi képe van, mert a festő feladta: a család átlátszó, ő maga meg végig remegett. Most a kép is elkallódott. Neked nem merte elmondani. Engem kért meg, hogy kérjelek meg. Nagyon szépen kérlek.',
      'Nagyon szívesen megkeresem.', 'Átlátszó család? Hát, átlátok rajtuk.', 'Már ott áll a portrék között.'),
    kesz_portre: thanksNode(
      'Itt vannak mind, kicsit elmosódva. De ki az a nagy, piros valaki ott hátul, a kanapén? …Hiszen az én vagyok. Alszom. A hátoldalán ott vannak a nevek, az enyém mellett ez áll: „Családtag. Kérjük, ne ébresszék fel.” Tessék, a jutalmad.',
      'Ez a legjobb képed, Morgó.'),

    // ===== 13: the sweets factory. Karamella, a round bear, tastes everything before she gives it away =====
    cukor_elso: {
      who: 'morgo',
      text: 'Hmm? Bocsánat, tele a szám. Isten hozott a Cukorkagyárban, kincstáros! Karamelláé, a medvéé. Olyan kerek, mint egy fánk, és mindent ő kóstol meg elsőnek. A kilincseket is. Az egyik eperízű.',
      opts: [
        { t: 'Mennyei illat van! Melyik kilincs az?', to: 'cukor_elso2', mood: 1 },
        { t: 'Te egy pillecukron alszol?', to: 'cukor_elso3' }
      ]
    },
    cukor_elso2: meet(13,
      'Karamella azt mondja, keresd meg, az is a recept része! Szerinte a világot az tartja össze, hogy valaki megkóstolta, és rábólintott. Az előbb téged is megszagolt, és nagyot bólintott. Tessék, egy kis előleg. Nem ehető.',
      'Kár. Akkor nekilátok.'),
    cukor_elso3: meet(13,
      'Ez már a második ágyam. Az első vattacukorból volt, és reggelre nyomtalanul eltűnt. Karamella nyomozott, és mégis talált egy nyomot. A nyelvemen, rózsaszínt. Tessék, egy kis előleg. Kicsit ragad.',
      'Megmosom, aztán nekilátok.'),
    cukor_vege: {
      who: 'morgo',
      text: 'Karamella egész éjjel sütött. Valami óriásit, nem fér ki az ajtón. És tudod, mi a legkülönösebb? Nem kóstolta meg! Ült előtte, remegett az orra, és egyetlen morzsát sem csent el belőle.',
      opts: [
        { t: 'Biztosan valami nagyon fontosra készül.', to: 'cukor_vege2', mood: 1 },
        { t: 'Megkóstoljuk helyette?', to: 'cukor_vege2' }
      ]
    },
    cukor_vege2: {
      who: 'morgo',
      text: 'Megkérdeztem, kinek süti. „Senkinek!”, mondta, és a számba nyomott egy fánkot. Mire lenyeltem, elfelejtettem a kérdést. Neked a kedvenc fakanalát küldi, mert szerinte ízlésesen raktál rendet. És háromszázötven pikkely. Porcukros.',
      opts: [
        { t: 'Megtisztelő. És finom.', to: null, do: once('unnep13', 350, 2) },
        { t: 'És merre tovább?', to: 'hub', do: once('unnep13', 350, 2) }
      ]
    },
    aj_teendo13: offerNode('teendo13',
      'Huszonnégy cukorka didereg csomagolás nélkül. Tegnap nekidőltem az egyiknek, és ebédig együtt maradtunk. Kedves volt, de nagyon ragaszkodó. A nagy tekercsen van celofán. Ha tizenkettőt becsomagolsz, már elférek köztük.',
      'Mindegyik kap masnit is.', 'Legalább nem unatkoztál egyedül.', 'Tizenkettőn már ott a masni!'),
    kesz_teendo13: thanksNode(
      'Hallod, hogy zizegnek? Ahányszor elmegyek mellettük, mind megigazítja a masniját. Én is kipróbáltam a celofánt. Karamella szerint ajándéknak is elmennék. Itt a jutalmad!',
      'Csak ki ne bontson valaki!'),
    aj_habvero: offerNode('habvero',
      'Karamella habverője olyan gyors, hogy egyszer felhőt vert vele a tejszínből. A felhő kiszállt az ablakon, és állást kapott a vasútnál. Igen, Pihe volt az! Azóta is üzenget, hogy hiányzik neki az a hang. Megkeresnéd a habverőt?',
      'Felverem érte az egész gyárat.', 'Vagyis Pihe tulajdonképpen ehető?', 'Már a habverők között pihen!'),
    kesz_habvero: thanksNode(
      'Karamella rögtön felvert egy tál habot, csak a hangja kedvéért. Kinyitottuk az ablakot, hogy odafent is hallják. Egy perc múlva eleredt az eső. Kincstáros, édes volt! Tessék, a jutalmad.',
      'Pihe tehát meghallotta.'),
    aj_mezessziv: offerNode('mezessziv',
      'Karamella mindent megkóstol. Egyetlen mézeskalács szív van a világon, amelybe sosem harapott bele. Háromszáz éve sütötte valakinek, és nem árulja el, kinek. Csak azt mondja, hogy az illető még nem jött el érte. Megkeresnéd?',
      'Megkeresem, és nem harapok bele.', 'Biztos, hogy nem te etted meg?', 'A szív a polcon van, egészben.'),
    kesz_mezessziv: thanksNode(
      'Egy morzsa sem hiányzik belőle. És nézd, mi áll rajta cukormázzal: „Annak, aki felébreszti Morgót.” Háromszáz éve készen vár, kincstáros. Rád. …Nem sírok, ez cukorszirup. Tessék, a jutalmad is.',
      'Eszem ágában sincs megenni.'),

    // ===== 14: the giant toy shop. Rugó, the jack-in-the-box, cannot whisper; everybody is hiding a birthday =====
    jatek_elso: {
      who: 'morgo',
      text: 'Kibontottál! Vagyis isten hozott az Óriás játékboltban, kincstáros! Rugóé, aki egy dobozban lakik, és nem tud suttogni. Az előbb is felugrott, és azt kiabálta: „NINCS SEMMIFÉLE TITOK!” Pedig nem is kérdeztem.',
      opts: [
        { t: 'Mekkora itt minden! Vagy én mentem össze?', to: 'jatek_elso2', mood: 1 },
        { t: 'Miért fekszel egy ajándékdobozban?', to: 'jatek_elso3' }
      ]
    },
    jatek_elso2: meet(14,
      'Rugó szerint aki játszik, az mindig pont akkora, amekkora lenni szeretne. Én egy kicsit nagyobb lettem. Bár az a fánk is lehetett. Tessék, egy kis előleg. Játékpénznek látszik, de igazi.',
      'Akkor játsszunk rendrakósat!'),
    jatek_elso3: meet(14,
      'Pont az én méretem volt, és párna is van benne. Rugó azt mondta, maradjak csak itt, és ne nézzek a babaház mögé. Aztán nagyon hangosan fütyörészett. Furcsa szokásaik vannak errefelé. Tessék, egy kis előleg.',
      'Nem kérdezek semmit. Nekilátok.'),
    jatek_vege: {
      who: 'morgo',
      text: 'Gyere közelebb, kincstáros! Minden a helyén van, és mégis történik valami. Olyan csend lett, mint amikor tizenketten egyszerre nem vesznek levegőt. Rugó dobozából pedig kiszólt valaki: „NINCS ITT SENKI!”',
      opts: [
        { t: 'Nézzük meg együtt!', to: 'jatek_vege2', mood: 1 },
        { t: 'Biztosan csak a szél.', to: 'jatek_vege2' }
      ]
    },
    jatek_vege2: {
      who: 'morgo',
      text: '„MEGLEPETÉS!” Rugó ugrott fel elsőnek, jóval a „három” előtt. Aztán a babaház mögül mind: Tekla, Göröngy, Rozália, Dénes, Berta, Pihe, Karamella. Lepedő úr saját magától ijedt meg. Az ablakban Kornél kacsintott, és egy bokor tapsolt.',
      opts: [
        { t: 'Boldog születésnapot, Morgó!', to: 'jatek_vege3', mood: 1 },
        { t: 'Na, sejted már, mi van ma?', to: 'jatek_vege3' }
      ]
    },
    jatek_vege3: {
      who: 'morgo',
      text: 'A születésnapom. Háromszázszor aludtam át. És mindig eljött valaki, evett egy szeletet, halkan, és betakart. A hat képeslap is csak arra kellett, hogy ne legyek láb alatt, amíg készülődnek. Te tudtál erről, kincstáros?',
      opts: [
        { t: 'Egy szót sem. Becsszóra!', to: 'jatek_vege4' },
        { t: 'Rugó elsuttogta. Mindenki hallotta.', to: 'jatek_vege4' }
      ]
    },
    jatek_vege4: {
      who: 'morgo',
      text: 'Aztán Kornél befejezte a mondatát. Azt hittem, azt meséli, hogy boldog. Pedig csak az eleje volt: „Bol-dog szü-le-tés-na-pot, Mor-gó!” A tortán ezerháromszáz gyertya égett. Egyetlen szuszra elfújtam mindet. Meg a függönyt.',
      opts: [
        { t: 'A függöny nem számít. Mit kívántál?', to: 'jatek_vege5', mood: 1 },
        { t: 'Ügyes vagy! Legközelebb kifelé.', to: 'jatek_vege5' }
      ]
    },
    jatek_vege5: {
      who: 'morgo',
      text: 'Olyat akartam kívánni, ami hiányzik. Kerestem, kerestem, és nem találtam semmit. Aztán megkérdezték, mikor van a te születésnapod, és nem tudtam. Úgyhogy elfeleztem veled az enyémet. Ez a nap mostantól a tiéd is. Elég nagy kettőnknek.',
      opts: [
        { t: 'Ennél szebb ajándékot sosem kaptam.', to: 'jatek_vege6', mood: 1 },
        { t: 'A tortát is felezzük?', to: 'jatek_vege6' }
      ]
    },
    jatek_vege6: {
      who: 'morgo',
      text: 'Aztán kinyitottuk Berta dobozát. Egy térkép volt benne, még senkinek sem mutatta. Rajta van a világ minden útja, és mind a kincstárba vezet. Berta rám nézett, és azt mondta: „Haza.” Kimondta! Lepedő úr elájult, de nagyon udvariasan.',
      opts: [
        { t: 'Akkor most hazamegyünk?', to: 'jatek_vege7' },
        { t: 'Kipukkasztom Kornél buborékját.', to: 'jatek_vege7' }
      ]
    },
    jatek_vege7: {
      who: 'morgo',
      text: 'Haza ráérünk reggel is. Még tart a tánc, és Kornél nevetése sem ért véget. De ezt vedd el: ötszáz pikkely, masnival, és egy kulcs, a tizenkettedik. Nem nyaralóé, hanem a kincstáré. Holnap én viszem neked a kakaót. Ha felkelek.',
      opts: [
        { t: 'Ha nem, majd felébresztelek.', to: null, mood: 1, do: once('unnep14', 500, 3) },
        { t: 'Táncoljunk, Morgó! Ülve is ér.', to: null, do: once('unnep14', 500, 3) }
      ]
    },
    aj_teendo14: offerNode('teendo14',
      'Huszonnégy játékegér lejárt, és oldalra dőlt. Én ezt nem tartom bajnak, de Rugó szerint nekik jólesik a szaladgálás. A kulcsos dobozban vannak a felhúzókulcsok. Engem ne húzz fel, ha kérhetem!',
      'Csak az egereket húzom fel.', 'Rád mekkora kulcs kellene?', 'Tizenkettő már szaladgál!'),
    kesz_teendo14: thanksNode(
      'Szaladnak körbe-körbe, és látszik rajtuk, hogy sietnek valahová! Megkérdeztem az egyiket, hová. „Mindjárt mondom!”, felelte, és elrohant. Azóta tizenhatszor jött vissza bocsánatot kérni. Itt a jutalmad!',
      'Elfáradtál a nézésükben, ugye?'),
    aj_kisocs: offerNode('kisocs',
      'Rugó diktálta. „KERESD MEG AZ ÖCSÉMET!” A kicsi is dobozban lakik, de még sosem ugrott ki belőle, mert a megfelelő pillanatra vár. Rugó meg elkapkodja előle az összeset. Megkeresnéd? Óvatosan, szégyenlős.',
      'Megkeresem, és kivárom vele.', 'Ezt még a sivatagban is hallották.', 'Már ott ül a bábok között!'),
    kesz_kisocs: thanksNode(
      'Ültünk a polc előtt, csendben. Egyszer csak nyílt a doboz, és kinézett. Lassan, halkan, éppen jókor. Rugó úgy meghatódott, hogy elfelejtett felugrani. Egy egész percig! Aztán eszébe jutott. Tessék, a jutalmad.',
      'Vannak pillanatok, amelyekre érdemes várni.'),
    aj_kirakos: offerNode('kirakos',
      'Van itt egy kirakós, amelyet még senki sem tudott befejezni, mert hiányzik belőle egy darab. Rugó tudja, mi van a képen, de amikor ki akarta mondani, valaki gyorsan rácsukta a dobozát. Nagyon furdal a kíváncsiság. Megkeresnéd?',
      'Megkeresem, és kirakjuk.', 'Rácsukta? Érdekes. Vajon miért?', 'Ott van a polcon, majdnem egészben.'),
    kesz_kirakos: thanksNode(
      'Mind rajta vagyunk, egy nagy torta körül! Egyetlen darab hiányzik, pont mellőlem. Rugó felugrott: „AZ A KINCSTÁROS HELYE!” Tényleg olyan alakú, mint te. Tessék, a jutalmad. Vajon mit ünneplünk ott olyan nagyon?',
      'El sem tudom képzelni, Morgó.')
  });

  // Friendship: "mood" on an option counts only for the first such choice in a node, so it cannot be farmed.
  Object.keys(nodes).forEach(id => nodes[id].opts.forEach(o => {
    const n = o.mood, act = o.do;
    delete o.mood;
    if (!n) return;
    o.do = c => {
      if (!c.flag('kedv_' + id)) { c.set('kedv_' + id); c.addMood(n); }
      if (act) act(c);
    };
  }));

  window.DIALOG = {
    start(who, c) {
      if (who === 'bogyo') return c.flag('bogyo_ismer') ? 'b_hub' : 'b_elso';
      if (HALLKEY[c.part]) return !c.flag('ismer' + c.part) ? HALLKEY[c.part] + '_elso' : c.tidy && !c.flag('unnep' + c.part) ? HALLKEY[c.part] + '_vege' : 'hub';
      if (c.part === 3) return !c.flag('torony_ismer') ? 't_elso' : c.tidy && !c.flag('torony_unnep') ? 't_vege' : 'hub';
      if (c.part === 2 && !c.flag('kert_ismer')) return 'k_elso';
      if (c.part === 2) return c.tidy && !c.flag('kert_unnep') ? 'k_vege' : 'hub';
      if (!c.flag('morgo_ismer')) return 'elso';
      if (c.won && !c.flag('unnep')) return warm(c) ? 'unnep_jo1' : 'unnep_hideg1';
      return 'hub';
    },
    nodes,
    quests,
    offers: OFFERS,
    reward: REWARD
  };
})();
