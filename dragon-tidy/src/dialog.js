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
    }
  };
  // Quests offered from the errands menu, in this order (takaro comes from its own story).
  const OFFERS = [[], ['csesze', 'erme', 'koszive', 'bolt', 'konyvek'], ['locsol', 'kanna', 'disz', 'szarka', 'flotta', 'tojasok'], ['csillagok', 'parna', 'torta', 'level']];
  const REWARD = {
    csesze: 30, erme: 50, koszive: 40, bolt: 40, konyvek: 80, takaro: 80,
    locsol: 80, kanna: 60, disz: 60, szarka: 70, flotta: 90, tojasok: 120, csillagok: 100, parna: 80, torta: 100, level: 150
  };

  const isActive = (c, id) => c.active(id) && !c.finished(id);
  const isNew = (c, id) => !c.active(id) && !c.finished(id);
  const isReady = (c, id) => isActive(c, id) && quests[id].done(c);
  const activeIds = c => Object.keys(quests).filter(id => isActive(c, id) && ((quests[id].part || 1) === c.part || isReady(c, id))); // those of another hall wait there
  const offered = c => { const here = OFFERS[c.part]; return here.filter(id => isActive(c, id)).length >= 3 ? [] : here.filter(id => isNew(c, id)).slice(0, 2); };

  const offer = id => c => offered(c).includes(id);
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
        const say = c.part === 3 ? (c.tidy ? 'Minden csillag a helyén, minden sütemény a polcon. Ha most tüsszentenék, talán a Holdig szállna. De nem fogok.'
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
        { t: 'Mit keres egy hőlégballon a kertben?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy }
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
        { t: 'Vársz valamilyen levelet?', to: 'aj_level', if: offer('level') }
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
        { t: 'Van egy leveled.', to: 'kesz_level', if: ready('level'), do: handIn('level') }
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
      text: c => (c.part === 3 ? 'Felköltöztem! A magasság nem zavar, úgyis fejjel lefelé lógok: nekem ez a pince. Csillagos áraim vannak, de mind a zsebedbe illik. Mit adhatok?'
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
      if (c.part === 3) return !c.flag('torony_ismer') ? 't_elso' : c.tidy && !c.flag('torony_unnep') ? 't_vege' : 'hub';
      if (c.part === 2 && !c.flag('kert_ismer')) return 'k_elso';
      if (c.part === 2) return c.tidy && !c.flag('kert_unnep') ? 'k_vege' : 'hub';
      if (!c.flag('morgo_ismer')) return 'elso';
      if (c.won && !c.flag('unnep')) return warm(c) ? 'unnep_jo1' : 'unnep_hideg1';
      return 'hub';
    },
    nodes,
    quests
  };
})();
