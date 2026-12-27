L.loading('de');
// Sárkányrend – conversations with Morgó (dragon) and Bogyó (bat merchant).
// Plain data + tiny helpers; no DOM, no THREE. The engine supplies ctx (see CONTRACT2 / dialog brief).
// Option order is part of the save format (once-options are stored by index): append, never reorder.
(function () {
  'use strict';

  // ---------- quests ----------
  const quests = {
    csesze: {
      title: 'Die Tasse der Riesenoma an ihren Platz',
      hint: 'Finde die riesige Tasse und stell sie ins Regal „Kelche“.',
      done: c => c.placed('orias_csesze')
    },
    erme: {
      title: 'Vierzig Prozent der Münzen in die Truhen',
      hint: 'Bring die Münzen in die Truhen ihrer Farbe, bis du 40 % erreicht hast.',
      done: c => c.pct >= 40
    },
    koszive: {
      title: 'Brummels Steinherz gehört ins Regal',
      hint: 'Finde Brummels Ersatz-Steinherz und leg es ins Regal „Edelsteine“.',
      done: c => c.placed('morgo_koszive')
    },
    bolt: {
      title: 'Kauf etwas bei Beere',
      hint: 'Gib an Beeres Stand mindestens eine Schuppe aus.',
      done: c => c.spent > 0
    },
    konyvek: {
      title: 'Ein volles Bücherregal',
      hint: 'Stell alle sechs Bücher ins Regal „Bücher“.',
      done: c => c.shelfDone(2)
    },
    takaro: {
      title: 'Der Eierdecke auf der Spur',
      hint: 'Räum 25 Relikte an ihren Platz: Die Decke steckt irgendwo ganz unten im Haufen.',
      done: c => c.relics >= 25
    },
    // the glass garden
    locsol: {
      part: 2, title: 'Zwölf durstige Blumen',
      hint: 'Füll die Gießkanne am Springbrunnen und gieß zwölf Blumen.',
      done: c => c.part === 2 && c.chores >= 12
    },
    kanna: {
      part: 2, title: 'Die Schlummerkanne ins Regal',
      hint: 'Finde die Schlummerkanne und stell sie ins Teekannenregal.',
      done: c => c.placedHere('alvo_kanna')
    },
    disz: {
      part: 2, title: 'Etwas Schönes für den Garten',
      hint: 'Kauf bei Beere eine Gartendeko und lass sie draußen stehen.',
      done: c => c.part === 2 && c.decor > 0
    },
    szarka: {
      part: 2, title: 'Verscheuch die Elster zweimal',
      hint: 'Wenn die Elster landet, geh hin und fang sie ab, bevor sie ihre Beute wegträgt.',
      done: c => c.birds >= 2
    },
    flotta: {
      part: 2, title: 'Kapitän Ente und sein Schiff',
      hint: 'Kapitän Ente gehört ins Spielzeugregal, das Papierschiff ins Schifferegal.',
      done: c => c.placedHere('kacsa_kapitany') && c.placedHere('papirhajo')
    },
    tojasok: {
      part: 2, title: 'Ein volles Eierregal',
      hint: 'Stell alle sechs Eier ins Eierregal.',
      done: c => c.part === 2 && c.shelfHere(4)
    },
    // the star tower
    csillagok: {
      part: 3, title: 'Weck zwölf Sterne',
      hint: 'Hol dir Sternenstaub am großen Fernrohr und zünde zwölf Sterne an.',
      done: c => c.part === 3 && c.chores >= 12
    },
    parna: {
      part: 3, title: 'Brummels Lieblingskissen',
      hint: 'Finde Brummels Kissen und leg es ins Kissenregal.',
      done: c => c.placedHere('sarkany_parna')
    },
    torta: {
      part: 3, title: 'Der vergessene Geburtstag',
      hint: 'Finde die Geburtstagstorte und stell sie ins Kuchenregal.',
      done: c => c.placedHere('szuletesnapi_torta')
    },
    level: {
      part: 3, title: 'Der dreihundert Jahre alte Brief',
      hint: 'Finde den Briefkasten, in dem noch ein Brief steckt, und stell ihn ins Briefkastenregal.',
      done: c => c.placedHere('elveszett_level')
    },
    // pirate cove: Tekla, the sea serpent
    teendo4: {
      part: 4, title: 'Zwölf Laternen am Steg',
      hint: 'Hol Glut vom Lagerfeuer und zünde zwölf Laternen auf den Stegen an.',
      done: c => c.part === 4 && c.chores >= 12
    },
    papagaj: {
      part: 4, title: 'Der Papagei des Kapitäns',
      hint: 'Finde den Papagei des Kapitäns und setz ihn ins Papageienregal.',
      done: c => c.placedHere('kapitany_papagaj')
    },
    palack: {
      part: 4, title: 'Die allererste Flaschenpost',
      hint: 'Finde die allererste Flaschenpost und stell sie ins Flaschenpostregal.',
      done: c => c.placedHere('elso_palackposta')
    },
    // crystal mine: Göröngy, the mole
    teendo5: {
      part: 5, title: 'Zwölf blasse Kristalle',
      hint: 'Schöpf Lichtwasser aus dem See und gieß es über zwölf blasse Kristalle.',
      done: c => c.part === 5 && c.chores >= 12
    },
    vakond: {
      part: 5, title: 'Der Obermaulwurf tritt an',
      hint: 'Finde den Obermaulwurf und stell ihn ins Maulwurfregal.',
      done: c => c.placedHere('vezer_vakond')
    },
    ostojas: {
      part: 5, title: 'Ein Ei, das noch warm ist',
      hint: 'Finde das Urzeit-Ei und leg es ins Fossilienregal.',
      done: c => c.placedHere('oskori_tojas')
    },
    // giants’ library: Rozália, the giant grandmother
    teendo6: {
      part: 6, title: 'Zwölf verblasste Bücher',
      hint: 'Schöpf Tinte aus dem Riesentintenfass und fülle damit die Buchstaben von zwölf Büchern auf.',
      done: c => c.part === 6 && c.chores >= 12
    },
    bagoly: {
      part: 6, title: 'Die schlafende Bibliothekarin',
      hint: 'Finde die schlafende Eule und setz sie ins Eulenregal.',
      done: c => c.placedHere('alvo_bagoly')
    },
    tekercs: {
      part: 6, title: 'Die Geschichte ohne Ende',
      hint: 'Finde die unvollendete Schriftrolle und leg sie ins Schriftrollenregal.',
      done: c => c.placedHere('befejezetlen_tekercs')
    },
    // mushroom forest: Moha, the spirit of the wood
    teendo7: {
      part: 7, title: 'Zwölf müde Glühwürmchen',
      hint: 'Hol Honig aus dem Bienenstock und wecke damit zwölf Glühwürmchen.',
      done: c => c.part === 7 && c.chores >= 12
    },
    suni: {
      part: 7, title: 'Herr Igel kommt endlich an',
      hint: 'Finde Herrn Igel und stell ihn ins Igelregal.',
      done: c => c.placedHere('suni_ur')
    },
    tunder: {
      part: 7, title: 'Der Feenpalast mit zwei Zimmern',
      hint: 'Finde den Feenpalast und stell ihn ins Feenhausregal.',
      done: c => c.placedHere('tunder_palota')
    },
    // ice palace: Dénes, the snow giant
    teendo8: {
      part: 8, title: 'Zwölf bibbernde Pinguinküken',
      hint: 'Nimm Schals aus dem Korb am Kamin und zieh sie zwölf Pinguinküken an.',
      done: c => c.part === 8 && c.chores >= 12
    },
    pingvin: {
      part: 8, title: 'Der kleinste Pinguin',
      hint: 'Finde den kleinsten Pinguin und stell ihn ins Pinguinregal.',
      done: c => c.placedHere('legkisebb_pingvin')
    },
    csucs: {
      part: 8, title: 'Ein Stern für die Baumspitze',
      hint: 'Finde den Stern für die Baumspitze und leg ihn ins Baumkugelregal.',
      done: c => c.placedHere('csillagdisz')
    },
    // the sand castle: Berta, the camel
    teendo9: {
      part: 9, title: 'Zwölf eingestürzte Sandtürme',
      hint: 'Schaufle nassen Sand am Ufer der Oase und bau zwölf Sandtürme wieder auf.',
      done: c => c.part === 9 && c.chores >= 12
    },
    nyakorv: {
      part: 9, title: 'Bertas Halsband mit Glöckchen',
      hint: 'Finde Bertas Halsband und leg es ins Kamelregal.',
      done: c => c.placedHere('berta_nyakorve')
    },
    homokora: {
      part: 9, title: 'Die ersten fünf Minuten',
      hint: 'Finde die erste Sanduhr und stell sie ins Sanduhrenregal.',
      done: c => c.placedHere('elso_homokora')
    },
    // the palace under the sea: Kornél, the whale
    teendo10: {
      part: 10, title: 'Zwölf gelangweilte Muscheln',
      hint: 'Schöpf Sandkörner aus der großen Schale und gib sie zwölf gelangweilten Muscheln.',
      done: c => c.part === 10 && c.chores >= 12
    },
    fesu: {
      part: 10, title: 'Ein Kamm für einen kahlen Wal',
      hint: 'Finde Walters Kamm und leg ihn ins Kammregal.',
      done: c => c.placedHere('kornel_fesuje')
    },
    holdgyongy: {
      part: 10, title: 'Die Perle, die zugedeckt wurde',
      hint: 'Finde die Mondperle und leg sie ins Perlenregal.',
      done: c => c.placedHere('holdgyongy')
    },
    // the cloud railway: Pihe, the cloud
    teendo11: {
      part: 11, title: 'Zwölf schmollende Wölkchen',
      hint: 'Schöpf Farbe am Fuß des Regenbogens und mal zwölf graue Wölkchen an.',
      done: c => c.part === 11 && c.chores >= 12
    },
    borond: {
      part: 11, title: 'Der Koffer der Stationsvorsteherin',
      hint: 'Finde Flöckchens Koffer und stell ihn ins Kofferregal.',
      done: c => c.placedHere('pihe_borondje')
    },
    vonatjegy: {
      part: 11, title: 'Der Zug, der noch wartet',
      hint: 'Finde die goldene Fahrkarte und leg sie ins Fahrkartenregal.',
      done: c => c.placedHere('arany_vonatjegy')
    },
    // the haunted castle: Lepedő úr, the ghost butler
    teendo12: {
      part: 12, title: 'Zwölf zerknitterte Geistlein',
      hint: 'Heiz das Bügeleisen am Kessel auf und bügle zwölf zerknitterte Geistlein glatt.',
      done: c => c.part === 12 && c.chores >= 12
    },
    kisszellem: {
      part: 12, title: 'Wer nur fragend spuken kann',
      hint: 'Finde den kleinsten Geist und setz ihn ins Geisterregal.',
      done: c => c.placedHere('legkisebb_szellem')
    },
    portre: {
      part: 12, title: 'Das verschwommene Familienbild',
      hint: 'Finde das Familienporträt und stell es ins Porträtregal.',
      done: c => c.placedHere('csaladi_portre')
    },
    // the sweets factory: Karamella, the baking bear
    teendo13: {
      part: 13, title: 'Zwölf bibbernde Bonbons',
      hint: 'Reiß Zellophan von der großen Rolle und pack zwölf Bonbons ein.',
      done: c => c.part === 13 && c.chores >= 12
    },
    habvero: {
      part: 13, title: 'Der Schneebesen, der eine Wolke schlug',
      hint: 'Finde Karamellas Schneebesen und leg ihn ins Schneebesenregal.',
      done: c => c.placedHere('karamella_habveroje')
    },
    mezessziv: {
      part: 13, title: 'Das Herz, in das niemand biss',
      hint: 'Finde das Lebkuchenherz und leg es ins Lebkuchenregal.',
      done: c => c.placedHere('sziv_mezeskalacs')
    },
    // the giant toy shop: Rugó, the jack-in-the-box
    teendo14: {
      part: 14, title: 'Zwölf abgelaufene Spielzeugmäuse',
      hint: 'Nimm Schlüssel aus dem Schlüsselkasten und zieh zwölf Spielzeugmäuse auf.',
      done: c => c.part === 14 && c.chores >= 12
    },
    kisocs: {
      part: 14, title: 'Der kleine Bruder, der sich nicht traut',
      hint: 'Finde Federicos kleinen Bruder und setz ihn ins Handpuppenregal.',
      done: c => c.placedHere('rugo_kisocsese')
    },
    kirakos: {
      part: 14, title: 'Das Bild, in dem ein Teil fehlt',
      hint: 'Finde das verlorene Puzzle und leg es ins Puzzleregal.',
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
      { t: 'Das übernehme ich jetzt lieber nicht.', to: 'megbizasok' }
    ]
  });
  const thanksNode = (text, a) => ({
    who: 'morgo', text, opts: [
      { t: a, to: 'hub', mood: 1 },
      { t: 'Ich muss dann mal weiter.', to: null }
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
      : { t, to: 'tal_rossz' })).concat({ t: 'Darüber muss ich noch nachdenken.', to: 'hub' })
  });

  // ---------- the five halls of the five keys, and the six of the postcards ----------
  const HALLKEY = { 4: 'kal', 5: 'bany', 6: 'konyv', 7: 'gomba', 8: 'jeg', 9: 'homok', 10: 'viz', 11: 'felho', 12: 'szellem', 13: 'cukor', 14: 'jatek' }; // node prefixes: <key>_elso, <key>_vege
  // Morgó's greeting: tidy, from 75 %, from 50 %, from 25 %, before that; then the closing question
  const HUB = {
    4: ['Es ist so ordentlich, dass sich die Flut die Füße abputzt, bevor sie reinkommt.',
      'Ich habe mich zum Sonnen an den Strand gelegt. Eine Welle kam, sah mich an und ging höflich außen herum.',
      'Ich habe am Steuerrad des Piratenschiffs gedreht. Es sitzt immer noch auf Grund, aber jetzt in der richtigen Richtung.',
      'Ich habe mir eine Muschel ans Ohr gehalten, um das Meer zu hören. Dann fiel mir ein, dass es direkt hinter mir liegt.',
      'Hörst du die Wellen? Den ganzen Tag kommen und gehen sie und räumen nie etwas weg. Verwandte Seelen.',
      ' Was kann ich für dich tun? Meine Füße stecken im Sand, aber die Ohren sind frei.'],
    5: ['Alle Kristalle strahlen, die Loren stehen in einer Reihe. Das Echo hat „Donnerwetter!“ gesagt. Dabei hatte niemand gerufen.',
      'Ich habe die Tropfsteine gezählt. Einen davon zweimal, weil er zwischendurch gewachsen ist.',
      'Ich habe mich in eine Lore gesetzt. Die Lore hat sich auch gesetzt. Jetzt ruhen wir uns beide aus.',
      'Hier unten wird es nie Morgen. So einen Ort suche ich seit dreihundert Jahren.',
      'Vorsicht, es ist dunkel! Oder ich habe die Augen zu. Warte, ich sehe nach. … Dunkel ist es auch.',
      ' Was kann ich für dich tun? Aber leise, das Echo erzählt alles weiter.'],
    6: ['Jedes Buch steht an seinem Platz. Es ist so still, dass man hört, wie sich das Alphabet aufstellt.',
      'Ich habe ein Buch herausgenommen und zurückgestellt. An dieselbe Stelle! Rosalie sagt, damit bin ich Hilfsbibliothekar.',
      'Heute habe ich eine ganze Seite gelesen. Es war ein Bild, aber ein ganzseitiges.',
      'Riesen schreiben sogar Kleinbuchstaben groß. Hinter ein Komma passt bequem ein ganzer Drache.',
      'Pst! Hier darf man nicht rennen, nicht schreien und nicht schnarchen. An zwei davon halte ich mich.',
      ' Was kann ich für dich tun? Flüstere, sonst flüstert Rosalie auch.'],
    7: ['Im Wald ist Ordnung! Die Pilze stehen stramm, und die Schnecken haben sich beeilt. Bis genau hierher.',
      'Ich bin über die Hängebrücke gegangen. Danach bat die Brücke um eine kleine Pause.',
      'Eine Schnecke ist unterwegs, um mich zu besuchen. Nächste Woche ist sie da, lässt sie ausrichten. Endlich jemand, der ein vernünftiges Tempo hält.',
      'Hier bleibt jedes Blatt liegen, wo es hingefallen ist, und alle finden es malerisch. Bei mir hieß es immer Unordnung!',
      'Weich, dieser Pilz. Ich wollte ihn nur kurz ausprobieren. Seit vorgestern probiere ich.',
      ' Was kann ich für dich tun? Der Pilz federt, aber ich höre zu.'],
    8: ['Leise, sie schlafen! Ich halte Wache. Dreihundert Jahre lang habe ich das Stillhalten geübt, und endlich ist es zu etwas gut. Sechs Postkarten sind auch gekommen, aber davon nur im Flüsterton.',
      'Ich habe die Rutsche ausprobiert. Hinauf klappt es nicht, aber hinunter bin ich ein Naturtalent.',
      'Hast du meinen Atem gesehen? Es wurde ein Wölkchen daraus. Bis ich einen Namen dafür hatte, war es weg. Aber schön war es.',
      'Die Pinguine haben sich um mich versammelt, weil sie mich für einen Ofen hielten. Ich habe sie in dem Glauben gelassen. Ein bisschen bin ich ja einer.',
      'Brr. Mein Schwanz liegt schon am Kamin. Der Rest von mir kommt gleich nach.',
      ' Was kann ich für dich tun? Rück näher ans Feuer!'],
    9: ['In der Wüste ist Ordnung! Jedes Sandkorn liegt an seinem Platz. Ich habe sie gefragt, keins hat sich beschwert.',
      'Ich bin zur Oase spaziert, um zu trinken, und die Oase hat gewartet. Versuch das mal mit einer Fata Morgana!',
      'Ich wollte mich auf einen fliegenden Teppich setzen. Er musterte mich und sagte, ab heute sei er Läufer.',
      'Ich sah eine Fata Morgana: lauter Ordnung. Ich ging hin, und es war immer noch ordentlich. Da warst einfach nur du gewesen.',
      'Hier muss man keinen Teppich ausklopfen. Bis er wieder liegt, ist genauso viel Sand drauf. Ein weiser Ort.',
      ' Was kann ich für dich tun? Es ist warm, ich denke langsam.'],
    10: ['Jede Perle ist an ihrem Platz, die Seepferdchen stehen Schlange. Heute schwamm ein ganzer Schwarm durch den Saal, und keiner stieß irgendwo an.',
      'Ein Seepferdchen hat mich zum Ausreiten eingeladen. Wir haben uns lange gemustert und uns dann auf einen Spaziergang geeinigt.',
      'Ein Krake hat sich mir vorgestellt. Wir haben uns achtmal die Hand gegeben, danach waren wir so gut wie befreundet.',
      'Hier unten reden alle in Blasen. Ich auch, im Schlaf. Man sagt, fließend.',
      'Ich bin in diese Muschel gekrochen, und sie wollte gleich den Deckel über mich legen. So ein aufmerksames Bett hatte ich noch nie.',
      ' Was kann ich für dich tun? Wenn ich blubbere, heißt das ja.'],
    11: ['Jeder Zug kommt auf die Minute! Heute früh hat mir einer sogar nachgepfiffen. Tja, Wolke steht mir eben.',
      'Am Aussichtspunkt lassen sie Drachen steigen. Aus Papier. Ich habe einem eine Stunde lang gewinkt, aber er grüßte nicht zurück. Die Jugend von heute!',
      'Ich habe einen Wetterhahn um Rat gefragt. Er war in allem meiner Meinung. Dann drehte der Wind.',
      'Die Wolken stehen Schlange, damit ich mich auf sie lege. So beliebt war mein Bauch noch nie.',
      'Hast du schon mal auf einer Wolke gelegen? Als würde einen das Nichts umarmen. Mit Nichts kenne ich mich aus, und das hier ist erste Wahl.',
      ' Was kann ich für dich tun? Aber sanft, bei Flöckchen regnet es schnell.'],
    12: ['Im Schloss ist es so ordentlich, dass die Geister zum Fürchten zu den Nachbarn gehen.',
      'Um Mitternacht brachen alle zum Spuken auf und wollten mich mitnehmen. Ich habe nachgelesen: Es geht auch im Liegen.',
      'Heute Nacht ist ein Geist durch mich hindurchgegangen. Er bat um Verzeihung und meinte, ich sei auch von innen sehr bequem.',
      'Die Katzen hier haben neun Leben und verschlafen alle neun. Das nenne ich Zeiteinteilung!',
      'Ein Himmelbett! Wenn ich die Vorhänge zuziehe, sieht keiner, dass ich schlafe. Man hört es höchstens. Auch im Nachbardorf.',
      ' Was kann ich für dich tun? Aber leise, Herr Laken hängt schon am Kronleuchter.'],
    13: ['Jedes Bonbon ist an seinem Platz, und ich habe nur drei gegessen. Drei kleine. Und ein großes. Und die Schachtel vom großen.',
      'Karamella wollte mir eine Schleife um den Bauch binden, aber das Band ging aus. So nett hat mir noch niemand gesagt, dass ich gut aussehe.',
      'Ich habe mich auf ein Gummibärchen gesetzt. Aufgestanden sind wir dann zu zweit.',
      'Karamella hat an alle Zahnbürsten verteilt. Meine hat einen Stiel, und bisher wurde damit der Flur gefegt.',
      'Ich liege auf einem Marshmallow. Keine Ahnung, ob ich einsinke oder er wächst. Wir reden beide nicht darüber.',
      ' Was kann ich für dich tun? Ich höre auch mit vollem Mund zu.'],
    14: ['Wir haben bis zum Morgengrauen gefeiert, und ich war die ganze Zeit wach! Jetzt lege ich mich kurz hin. Diesmal wissen alle, warum.',
      'Hier ist etwas im Busch. Drehe ich mich um, fangen alle an zu pfeifen, und aus Federicos Schachtel hängt ein halber Luftballon.',
      'Die Zinnsoldaten haben vor mir salutiert. Ich salutierte zurück, sie dann auch wieder. So geht das seit Mittag, und keiner traut sich aufzuhören.',
      'Ich bin in ein Spielzeugauto gestiegen. Also mein großer Zeh. Der Rest von mir kam zu Fuß.',
      'Ich bin in einer Geschenkschachtel aufgewacht. Da wird sich aber jemand sehr über mich freuen.',
      ' Was kann ich für dich tun? Flüstere, denn wenn Federico es hört, hören es alle.']
  };
  const hallSay = c => HUB[c.part][c.tidy ? 0 : c.herePct >= 75 ? 1 : c.herePct >= 50 ? 2 : c.herePct >= 25 ? 3 : 4];
  const BHUB = {
    4: 'Ich habe angelegt! Man hielt meinen Balken für einen Mast, und ich habe nicht widersprochen. Hier ist jede Kundschaft Seemann, und jeder Seemann feilscht. Du bist doch kein Seemann, oder? Womit kann ich dienen?',
    5: 'Endlich ein anständiger Ort! Dunkel, feucht, und überall ist Decke. Meine Mutter wäre stolz auf mich. Schau nicht zu lange auf die Kristalle, das lenkt von der Ware ab. Womit kann ich dienen?',
    6: 'Pst! Hier wird flüsternd verkauft. Verliehen wird bei mir nichts, aber der Gedanke an Mahngebühren hat mich tief berührt. Womit kann ich dienen, liebe Leserschaft? Kundschaft, meine ich.',
    7: 'Eben habe ich eine halbe Stunde mit einem Busch gefeilscht. Ein harter Gegner: Er sagte kein einziges Wort, und am Ende hat er gewonnen. Du redest wenigstens. Womit kann ich dienen?',
    8: 'Frostige Grüße! Meine Brille ist beschlagen, jetzt sieht jeder nach Stammkundschaft aus. Schals verkaufe ich nicht, die gibt es hier umsonst. Geschäftlich gesehen empörend. Ansonsten wunderschön. Womit kann ich dienen?',
    9: 'Mein Laden ist im Eimer! Wörtlich, er ist nur umgekippt. Andere nennen das Abstieg, aber ich hänge kopfüber, für mich ging es aufwärts. Sand führe ich nicht, den bringt hier jede Kundschaft selbst mit, im Schuh. Womit kann ich dienen?',
    10: 'Blubb! Verzeihung, das färbt ab. Hier unten ist all meine Ware wasserfest, nur mein Kassenbuch ist durchgeweicht. Heute ist also jeder ein unbeschriebenes Blatt, sogar du. Womit kann ich dienen?',
    11: 'Ich bin neben ein Trampolin gezogen. Die Kundschaft kommt, geht, kommt, geht und greift nie in die Tasche. Und von mir denken alle, ich sei gerade auf dem Weg nach unten. Womit kann ich dienen, bevor du abhebst?',
    12: 'Endlich ein Schloss, in dem Fledermäuse nicht Gäste sind, sondern Verwandtschaft! Neun Cousins hängen auf dem Dachboden, und alle wollen Rabatt. Ich sage jedem dasselbe: „Buh.“ Womit kann ich dienen?',
    13: 'Hier verteilen alle Süßes, und ich verlange Schuppen für nützliche Sachen. Ein schweres Geschäft! Dafür ist endlich mal etwas in meiner Westentasche geblieben: Ein Karamellbonbon klebt drin. Womit kann ich dienen?',
    14: 'Ich habe einen Laden im Laden eröffnet! …Was guckst du so? Ich plane gar nichts. Die dreißig Luftballons habe ich zum Vergnügen aufgeblasen, und frag nicht weiter, sonst verplappere ich mich. Womit kann ich dienen?',
    party: 'Ich habe Brummel zum Geburtstag Kohl geschenkt. Einen ganzen Kopf! Er fragte, was er mir schuldet. Nichts, sagte ich. Aus Händlermund ein schweres Wort, seitdem liege ich flach. Also, ich hänge. Womit kann ich dienen?'
  };
  const meet = (n, text, a, pay = n > 8 ? 120 : 100) => ({
    who: 'morgo', text, opts: [
      { t: a, to: null, do: once('ismer' + n, pay) },
      { t: 'Ich würde gern noch etwas fragen.', to: 'hub', do: once('ismer' + n, pay) }
    ]
  });

  const nodes = {
    // ===== Morgó: first meeting =====
    elso: {
      who: 'morgo',
      text: 'Hrrr… wer da? Falls du mich ausrauben willst: Der Ausgang ist hinter dir. Falls du die Rechnung bringst: Ich bin nicht da. Falls du aber die neue Schatzmeisterei bist: bitte auf Zehenspitzen. Ich betreibe gerade äußerst wichtiges Nichtstun.',
      opts: [
        { t: 'Ich bin die neue Schatzmeisterei. Schön, hier zu sein!', to: 'elso_kedves', mood: 1 },
        { t: 'Ist das eine Schatzkammer oder ein umgekippter Karren?', to: 'elso_pimasz', mood: -1 },
        { t: 'Ich melde mich zur Arbeit. Was zahlst du?', to: 'elso_uzlet' },
        { t: 'Schlaf ruhig weiter, ich komme später wieder.', to: null }
      ]
    },
    elso_kedves: {
      who: 'morgo',
      text: 'So gute Manieren! Ich bin Brummel, Herr dieser Halle, ihre Zierde und ihr größtes Möbelstück. Seit dreihundert Jahren hat mich niemand so nett gegrüßt. Unfreundlich allerdings auch nicht.',
      opts: [
        { t: 'Was wäre denn meine Aufgabe?', to: 'elso_kozos' },
        { t: 'Dann wurde es ja höchste Zeit.', to: 'elso_kozos' }
      ]
    },
    elso_pimasz: {
      who: 'morgo',
      text: 'Umgekippter Karren! Hier herrscht strengste Ordnung: Alles liegt genau da, wo es hingefallen ist. Ich bin Brummel, und ich schätze Mut. Nach dem Mittagessen. Davor eher als Beilage.',
      opts: [
        { t: 'Dann bin ich eben nach dem Essen frech. Was ist zu tun?', to: 'elso_kozos' },
        { t: 'Verzeihung, ist mir rausgerutscht. Wie kann ich helfen?', to: 'elso_kozos', mood: 1 }
      ]
    },
    elso_uzlet: {
      who: 'morgo',
      text: 'Klare Worte, das mag ich. Ich bin Brummel und zahle deinen Lohn. In Schuppen: Mir rieseln sie von den Schultern, dir in die Tasche. Es gibt welche für jedes aufgeräumte Stück, garantiert frisch.',
      opts: [
        { t: 'Abgemacht. Was ist zu tun?', to: 'elso_kozos' },
        { t: 'Lohn in Schuppen? Ich hatte schon schlechtere Verträge.', to: 'elso_kozos' }
      ]
    },
    elso_kozos: {
      who: 'morgo',
      text: 'Ganz einfach: Münzen in die Truhe ihrer Farbe, Relikte in ihr Regal. Ich führe die Aufsicht. Mit geschlossenen Augen, das ist gründlicher. Hier, zwanzig Schuppen Vorschuss. Vorsicht, noch warm.',
      opts: [
        { t: 'Danke, ich lege gleich los!', to: null, do: once('morgo_ismer', 20) },
        { t: 'Vorher hätte ich noch eine Frage.', to: 'hub', do: once('morgo_ismer', 20) }
      ]
    },

    // ===== Morgó: hub =====
    hub: {
      who: 'morgo',
      text: c => {
        const say = HUB[c.part] ? hallSay(c) : c.part === 3 ? (c.tidy ? 'Jeder Stern ist an seinem Platz, jeder Kuchen im Regal. Wenn ich jetzt nieste, flögen sie vielleicht bis zum Mond. Mache ich aber nicht.'
          : c.herePct >= 75 ? 'Letzte Nacht habe ich die Sterne gezählt. Bei elf bin ich aufgewacht. Das ist mein persönlicher Rekord.'
          : c.herePct >= 50 ? 'Das große Planetenspiel dreht sich wieder! Ich dachte, es sei kaputt. Dabei war nur eine meiner Socken im Weg.'
          : c.herePct >= 25 ? 'Hier oben ist es so still, dass man hört, wie sich die Wolken grüßen.'
          : 'Pst! Die Sterne schlafen. Ich versuche es auch, aber irgendwer klappert. Ach, du bist es? Dann klapper ruhig weiter.')
          : c.part === 2 ? (c.tidy ? 'Sieh dir diesen Garten an! Dreihundert Jahre lang hielt ich den Springbrunnen für eine sehr nervöse Pfütze.'
          : c.herePct >= 75 ? 'Gestern ist ein Schmetterling auf meiner Nase gelandet. Ich habe nicht geniest. Das war meine größte Leistung seit dreihundert Jahren.'
          : c.herePct >= 50 ? 'Man hört den Springbrunnen wieder! Bisher hat er geplätschert, als würde jemand Geld zählen.'
          : c.herePct >= 25 ? 'Unter einer der Palmen ist noch eine Palme aufgetaucht. Beide waren sehr überrascht.'
          : 'Oh, die Sonne scheint! Ich habe mich nur fünf Minuten hingelegt. Sag mir nächste Woche, wenn sie um sind.')
          : c.won ? 'Ich bin wach! Am Vormittag! Spazieren war ich auch schon: hin und sogar zurück. Und ich bin in nichts reingetreten. Was sagst du dazu, Schatzmeisterei?'
          : c.pct >= 95 ? 'Nur noch ein paarmal Klimpern, dann ist es geschafft. Mein eines Auge ist ganz offen, schau! Na gut, halb. Aber diese Hälfte ist hellwach.'
          : c.pct >= 75 ? 'Du, Schatzmeisterei, hier gibt es ein Echo! Bisher hat es der Haufen verschluckt. Ich habe es gegrüßt, und es hat zurückgegrüßt. Eine sehr gebildete Stimme.'
          : c.pct >= 50 ? 'Es ist halb aufgeräumt. Oder halb unaufgeräumt, je nachdem, welches Auge ich aufmache. Heute habe ich das heitere genommen.'
          : c.pct >= 25 ? 'Stell dir vor, ich habe mich im Schlaf umgedreht, und kein einziges Zepter hat mich gepikst. Seltsam war das. Es hat mir ein bisschen gefehlt.'
          : c.pct >= 10 ? 'In einer Ecke sieht man schon den Boden. Ich wusste gar nicht mehr, dass wir einen haben. Eigentlich ganz hübsch.'
          : 'Hrrr… bist du das, Schatzmeisterei? Da hat etwas geklirrt. Hoffentlich du und nicht schon wieder mein linkes Knie.';
        const tail = c.mood >= 8 ? ' Komm näher, dir überlasse ich sogar meine warme Seite.'
          : c.mood <= 2 ? ' Na, was willst du? Kurz und möglichst freundlich.'
          : HUB[c.part] ? HUB[c.part][5]
          : c.part === 3 ? ' Was kann ich für dich tun? Flüstern genügt.'
          : c.part === 2 ? ' Was kann ich für dich tun? Vom Sonnenplatz stehe ich nicht auf.'
          : c.won ? ' Wie kann ich helfen? Auf Wunsch sogar im Stehen.'
          : ' Wie kann ich helfen, so im Liegen?';
        return say + tail;
      },
      opts: [
        { t: 'Hast du einen Auftrag für mich?', to: 'megbizasok' },
        { t: 'Erzähl mir ein bisschen von dir!', to: 'temak' },
        { t: 'Reden wir über deine Schätze!', to: 'kincsek' },
        { t: 'Ich hätte gern ein Rätsel oder einen guten Rat.', to: 'talanyok' },
        { t: 'Ich gehe jetzt. Träum schön!', to: null },
        { t: 'Was ist hinter der Tür?', to: 'k_ajto', if: c => c.part === 1 && c.exists && c.won },
        { t: 'Was macht ein Heißluftballon im Garten?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy },
        { t: 'Wohin fliegt der Ballon als Nächstes?', to: 'h_ut', if: c => c.part >= 3 && c.part < 14 && c.tidy && c.flag(c.part === 3 ? 'torony_unnep' : 'unnep' + c.part) }
      ]
    },

    // ===== Morgó: errands =====
    megbizasok: {
      who: 'morgo',
      text: c => {
        const a = activeIds(c);
        if (a.length) return 'Mal sehen, was du gerade hast: ' + a.map(id => '„' + quests[id].title + '“').join(', ') + '. Ich dränge dich nicht. Ich dränge nie jemanden.';
        if (offered(c).length) return 'Aufträge? Da war was. Ich habe sogar eine Liste geschrieben, bin aber darauf eingeschlafen, und jetzt klebt sie mir im Gesicht. Moment, ich lese ab.';
        return 'Mir sind die Aufträge ausgegangen, du hast alles erledigt. Jetzt musst du nur noch ab und zu stillhalten, damit ich mich bedanken kann.';
      },
      opts: [
        { t: 'Was ist das für eine Tasse auf der Liste?', to: 'aj_csesze', if: offer('csesze') },
        { t: 'Wie steht es um die Münzen?', to: 'aj_erme', if: offer('erme') },
        { t: 'Was heißt denn „Herz, dringend“?', to: 'aj_koszive', if: offer('koszive') },
        { t: 'Warum steht da Beeres Name?', to: 'aj_bolt', if: offer('bolt') },
        { t: 'Was ist mit deinen Büchern passiert?', to: 'aj_konyvek', if: offer('konyvek') },
        { t: 'Ich bin mit etwas fertig!', to: 'beadas', if: c => activeIds(c).some(id => isReady(c, id)) },
        { t: 'Reden wir über etwas anderes.', to: 'hub' },
        { t: 'Ich muss los, die Arbeit ruft.', to: null },
        { t: 'Warum lassen die Blumen die Köpfe hängen?', to: 'aj_locsol', if: offer('locsol') },
        { t: 'Wer ist diese Schlummerkanne?', to: 'aj_kanna', if: offer('kanna') },
        { t: 'Ist der Garten noch nicht schön genug?', to: 'aj_disz', if: offer('disz') },
        { t: 'Warum klebt eine Feder an der Liste?', to: 'aj_szarka', if: offer('szarka') },
        { t: 'Von welcher Flotte schreibst du da?', to: 'aj_flotta', if: offer('flotta') },
        { t: 'Was ist mit den Eiern los?', to: 'aj_tojasok', if: offer('tojasok') },
        { t: 'Warum leuchten die Sterne nicht?', to: 'aj_csillagok', if: offer('csillagok') },
        { t: 'Was fehlt unter deinem Kopf?', to: 'aj_parna', if: offer('parna') },
        { t: 'Was ist das für ein Datum, dreimal unterstrichen?', to: 'aj_torta', if: offer('torta') },
        { t: 'Erwartest du einen Brief?', to: 'aj_level', if: offer('level') },
        { t: 'Warum ist es am Strand so dunkel?', to: 'aj_teendo4', if: offer('teendo4') },
        { t: 'Warum steht auf deiner Liste „pscht“?', to: 'aj_papagaj', if: offer('papagaj') },
        { t: 'Was ist das für eine gezeichnete Flasche?', to: 'aj_palack', if: offer('palack') },
        { t: 'Warum sind die Kristalle so blass?', to: 'aj_teendo5', if: offer('teendo5') },
        { t: 'Wer hämmert da unter der Erde?', to: 'aj_vakond', if: offer('vakond') },
        { t: 'Warum steht auf deiner Liste „lauwarm“?', to: 'aj_ostojas', if: offer('ostojas') },
        { t: 'Wo sind die Buchstaben aus den Büchern hin?', to: 'aj_teendo6', if: offer('teendo6') },
        { t: 'Wer ist die „Vertretung“ auf der Liste?', to: 'aj_bagoly', if: offer('bagoly') },
        { t: 'Warum endet deine Liste mit drei Punkten?', to: 'aj_tekercs', if: offer('tekercs') },
        { t: 'Warum ist es abends im Wald so dunkel?', to: 'aj_teendo7', if: offer('teendo7') },
        { t: 'Wer ist da quer über deine Liste gerannt?', to: 'aj_suni', if: offer('suni') },
        { t: 'Was hat dir der Busch da zugeflüstert?', to: 'aj_tunder', if: offer('tunder') },
        { t: 'Wem klappert hier der Schnabel?', to: 'aj_teendo8', if: offer('teendo8') },
        { t: 'Wer fehlt bei den Pinguinen?', to: 'aj_pingvin', if: offer('pingvin') },
        { t: 'Warum ist die Baumspitze leer?', to: 'aj_csucs', if: offer('csucs') },
        { t: 'Wer hat sich an die Türme gelehnt?', to: 'aj_teendo9', if: offer('teendo9') },
        { t: 'Was macht ein Glöckchen auf der Liste?', to: 'aj_nyakorv', if: offer('nyakorv') },
        { t: 'Warum sind die „fünf Minuten“ eingerahmt?', to: 'aj_homokora', if: offer('homokora') },
        { t: 'Warum gähnen die Muscheln?', to: 'aj_teendo10', if: offer('teendo10') },
        { t: 'Wozu braucht ein Wal einen Kamm?', to: 'aj_fesu', if: offer('fesu') },
        { t: 'Warum ist ein Mond auf der Liste?', to: 'aj_holdgyongy', if: offer('holdgyongy') },
        { t: 'Warum schmollen die kleinen Wolken?', to: 'aj_teendo11', if: offer('teendo11') },
        { t: 'Wer plant hier eine große Reise?', to: 'aj_borond', if: offer('borond') },
        { t: 'Welcher Zug ist seit dreihundert Jahren zu spät?', to: 'aj_vonatjegy', if: offer('vonatjegy') },
        { t: 'Wessen Schmutzwäsche liegt da herum?', to: 'aj_teendo12', if: offer('teendo12') },
        { t: 'Wer hat „hu“ auf deine Liste geschrieben?', to: 'aj_kisszellem', if: offer('kisszellem') },
        { t: 'Wen zeigt dieser verschwommene Fleck?', to: 'aj_portre', if: offer('portre') },
        { t: 'Warum klebt hier alles?', to: 'aj_teendo13', if: offer('teendo13') },
        { t: 'Was ist das für ein Sahnefleck?', to: 'aj_habvero', if: offer('habvero') },
        { t: 'Für wen ist das Herz auf der Liste?', to: 'aj_mezessziv', if: offer('mezessziv') },
        { t: 'Warum sind die Mäuse umgefallen?', to: 'aj_teendo14', if: offer('teendo14') },
        { t: 'Wer hat deine Liste vollgebrüllt?', to: 'aj_kisocs', if: offer('kisocs') },
        { t: 'Warum hat deine Liste ein Loch in der Mitte?', to: 'aj_kirakos', if: offer('kirakos') }
      ]
    },
    beadas: {
      who: 'morgo',
      text: ['Schon? Ich bin noch beim Anfang der Liste. Na, lass hören!', 'Fertig? Warte, das will ich im Sitzen hören. …Na gut, im Liegen geht es auch.'],
      opts: [
        { t: 'Die Tasse steht bei den Kelchen.', to: 'kesz_csesze', if: ready('csesze'), do: handIn('csesze') },
        { t: 'Vierzig Prozent der Münzen sind in den Truhen.', to: 'kesz_erme', if: ready('erme'), do: handIn('erme') },
        { t: 'Dein Steinherz schnurrt im Regal.', to: 'kesz_koszive', if: ready('koszive'), do: handIn('koszive') },
        { t: 'Ich habe bei Beere eingekauft.', to: 'kesz_bolt', if: ready('bolt'), do: handIn('bolt') },
        { t: 'Alle sechs Bücher stehen an ihrem Platz.', to: 'kesz_konyvek', if: ready('konyvek'), do: handIn('konyvek') },
        { t: 'Ich habe deine Decke gefunden.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Das erzähle ich dir später.', to: 'hub' },
        { t: 'Zwölf Blumen blühen.', to: 'kesz_locsol', if: ready('locsol'), do: handIn('locsol') },
        { t: 'Deine Kanne schlummert im Regal.', to: 'kesz_kanna', if: ready('kanna'), do: handIn('kanna') },
        { t: 'Der Garten hat eine neue Deko.', to: 'kesz_disz', if: ready('disz'), do: handIn('disz') },
        { t: 'Die Elster zog zweimal mit leerem Schnabel ab.', to: 'kesz_szarka', if: ready('szarka'), do: handIn('szarka') },
        { t: 'Der Kapitän und sein Schiff liegen im Hafen.', to: 'kesz_flotta', if: ready('flotta'), do: handIn('flotta') },
        { t: 'Alle sechs Eier sitzen im Regal.', to: 'kesz_tojasok', if: ready('tojasok'), do: handIn('tojasok') },
        { t: 'Zwölf Sterne sind aufgewacht.', to: 'kesz_csillagok', if: ready('csillagok'), do: handIn('csillagok') },
        { t: 'Dein Kissen ist wieder da.', to: 'kesz_parna', if: ready('parna'), do: handIn('parna') },
        { t: 'Ich habe die Torte gefunden.', to: 'kesz_torta', if: ready('torta'), do: handIn('torta') },
        { t: 'Du hast Post.', to: 'kesz_level', if: ready('level'), do: handIn('level') },
        { t: 'Am Ufer leuchten zwölf Laternen.', to: 'kesz_teendo4', if: ready('teendo4'), do: handIn('teendo4') },
        { t: 'Der Papagei sitzt im Regal und plaudert.', to: 'kesz_papagaj', if: ready('papagaj'), do: handIn('papagaj') },
        { t: 'Ich habe die allererste Flaschenpost.', to: 'kesz_palack', if: ready('palack'), do: handIn('palack') },
        { t: 'Zwölf Kristalle strahlen wieder.', to: 'kesz_teendo5', if: ready('teendo5'), do: handIn('teendo5') },
        { t: 'Der Obermaulwurf ist im Regal angetreten.', to: 'kesz_vakond', if: ready('vakond'), do: handIn('vakond') },
        { t: 'Ich habe das Ei. Es ist noch warm.', to: 'kesz_ostojas', if: ready('ostojas'), do: handIn('ostojas') },
        { t: 'In zwölf Bücher sind die Buchstaben heimgekehrt.', to: 'kesz_teendo6', if: ready('teendo6'), do: handIn('teendo6') },
        { t: 'Die Eule schläft in ihrem Regal.', to: 'kesz_bagoly', if: ready('bagoly'), do: handIn('bagoly') },
        { t: 'Ich habe die Geschichte ohne Ende.', to: 'kesz_tekercs', if: ready('tekercs'), do: handIn('tekercs') },
        { t: 'Zwölf Glühwürmchen sind wach.', to: 'kesz_teendo7', if: ready('teendo7'), do: handIn('teendo7') },
        { t: 'Herr Igel ist in seinem Regal angekommen.', to: 'kesz_suni', if: ready('suni'), do: handIn('suni') },
        { t: 'Ich habe den Feenpalast.', to: 'kesz_tunder', if: ready('tunder'), do: handIn('tunder') },
        { t: 'Zwölf Pinguine tragen schon Schal.', to: 'kesz_teendo8', if: ready('teendo8'), do: handIn('teendo8') },
        { t: 'Der kleinste Pinguin steht bei den anderen.', to: 'kesz_pingvin', if: ready('pingvin'), do: handIn('pingvin') },
        { t: 'Ich habe den Stern für die Baumspitze.', to: 'kesz_csucs', if: ready('csucs'), do: handIn('csucs') },
        { t: 'Zwölf Türme stehen wieder.', to: 'kesz_teendo9', if: ready('teendo9'), do: handIn('teendo9') },
        { t: 'Bertas Halsband bimmelt im Regal.', to: 'kesz_nyakorv', if: ready('nyakorv'), do: handIn('nyakorv') },
        { t: 'Ich habe die erste Sanduhr.', to: 'kesz_homokora', if: ready('homokora'), do: handIn('homokora') },
        { t: 'Zwölf Muscheln züchten Perlen.', to: 'kesz_teendo10', if: ready('teendo10'), do: handIn('teendo10') },
        { t: 'Walters Kamm ist an seinem Platz.', to: 'kesz_fesu', if: ready('fesu'), do: handIn('fesu') },
        { t: 'Die Mondperle leuchtet im Regal.', to: 'kesz_holdgyongy', if: ready('holdgyongy'), do: handIn('holdgyongy') },
        { t: 'Zwölf Wölkchen sind heiter.', to: 'kesz_teendo11', if: ready('teendo11'), do: handIn('teendo11') },
        { t: 'Flöckchens Koffer wartet im Regal.', to: 'kesz_borond', if: ready('borond'), do: handIn('borond') },
        { t: 'Ich habe die goldene Fahrkarte.', to: 'kesz_vonatjegy', if: ready('vonatjegy'), do: handIn('vonatjegy') },
        { t: 'Zwölf Geistlein schweben glatt.', to: 'kesz_teendo12', if: ready('teendo12'), do: handIn('teendo12') },
        { t: 'Der kleinste Geist schwebt im Regal.', to: 'kesz_kisszellem', if: ready('kisszellem'), do: handIn('kisszellem') },
        { t: 'Ich habe das Familienporträt.', to: 'kesz_portre', if: ready('portre'), do: handIn('portre') },
        { t: 'Zwölf Bonbons haben eine Schleife.', to: 'kesz_teendo13', if: ready('teendo13'), do: handIn('teendo13') },
        { t: 'Karamellas Schneebesen ruht im Regal.', to: 'kesz_habvero', if: ready('habvero'), do: handIn('habvero') },
        { t: 'Ich habe das Lebkuchenherz. Am Stück.', to: 'kesz_mezessziv', if: ready('mezessziv'), do: handIn('mezessziv') },
        { t: 'Zwölf Spielzeugmäuse flitzen wieder.', to: 'kesz_teendo14', if: ready('teendo14'), do: handIn('teendo14') },
        { t: 'Federicos Bruder sitzt bei den Handpuppen.', to: 'kesz_kisocs', if: ready('kisocs'), do: handIn('kisocs') },
        { t: 'Ich habe das verlorene Puzzle.', to: 'kesz_kirakos', if: ready('kirakos'), do: handIn('kirakos') }
      ]
    },
    elfogadva: {
      who: 'morgo',
      text: ['Ich wusste, auf dich ist Verlass. Ich arbeite solange auch: Ich halte die Ohren offen. Das linke ist besonders wachsam.',
        'Prima! Das streiche ich gleich von der Liste. Also, du streichst es. Ich habe keine Feder, nur Krallen.',
        'Danke. Wenn du nicht weiterkommst, weck mich! Wenn du weiterkommst, dann lieber nicht.'],
      opts: [
        { t: 'Ich hätte da noch eine Frage.', to: 'hub' },
        { t: 'Bin schon unterwegs.', to: null }
      ]
    },
    aj_csesze: offerNode('csesze',
      'Einmal war eine Riesenoma bei mir zum Tee. Sie hat ihre Tasse vergessen, und ich habe versprochen, darauf aufzupassen. Seitdem suche ich sie, meistens im Liegen. Stellst du sie zurück zu den Kelchen?',
      'Die suche ich dir gern.', 'Suchen im Liegen? Ich übernehme lieber.', 'Sie steht schon im Regal!'),
    kesz_csesze: thanksNode(
      'Da ist sie! Sogar die zwei Stück Zucker sind noch drin! Siehst du, so passt man auf etwas auf: bloß nicht anfassen. Hier, ein paar Schuppen und ein Schluck Wissen dazu. Die Oma wäre stolz auf dich.',
      'Schöne Tasse. Gut, dass sie wieder da ist.'),
    aj_erme: offerNode('erme',
      'Die Münzen hätte man längst einsammeln müssen. Ich erwarte keine Perfektion, vierzig Prozent genügen. Ich laufe schon mein Leben lang auf vierzig Prozent, und schau mich an!',
      'Vierzig Prozent, wird gemacht.', 'Ich schaue dich an und nehme mir lieber fünfzig vor.', 'Vierzig? Da bin ich längst drüber!'),
    kesz_erme: thanksNode(
      'Vierzig Prozent! Unter meinem Bauch ist es kühl, wo vorher das Gold lag. Angenehm. Wie die andere Seite vom Kissen. Hier, deine Belohnung: Die hast du dir redlich verdient.',
      'Dreh dich ruhig mal um!'),
    aj_koszive: offerNode('koszive',
      'Ich habe ein Steinherz in Reserve. Es bekam mal einen Sprung, ich nahm es raus, legte es irgendwohin… du weißt ja, wie das hier läuft. Falls du es findest: ab zu den Edelsteinen! Aber sachte. Es schnurrt.',
      'Ich passe gut darauf auf.', 'Du hast also dein Herz verloren. Verstehe.', 'Es schnurrt schon im Regal!'),
    kesz_koszive: thanksNode(
      'Hörst du? Es schnurrt. Ich dachte, es meldet sich nur noch, wenn ich drauftrete. Dabei wollte es bloß einen eigenen Platz. …Ich weine nicht, die Kerze qualmt. Nimm die Schuppen und schau weg!',
      'Die Kerze qualmt wirklich ganz schrecklich.'),
    aj_bolt: offerNode('bolt',
      'Beere ist eine anständige Fledermaus, aber wenn niemand etwas kauft, seufzt sie die ganze Nacht. Kopfüber, direkt in mein Ohr. Kauf ihr etwas ab, egal was, meiner Nachtruhe zuliebe!',
      'Gut, ich kaufe ihr etwas ab.', 'Ich soll also einkaufen, damit du schläfst. Alles klar.', 'Ich habe schon etwas gekauft!'),
    kesz_bolt: thanksNode(
      'Ach, darum seufzt sie nicht mehr! Jetzt summt sie. Das ist schlimmer, aber die Absicht war edel, also gehört die Belohnung dir. Watte hatte sie nicht zufällig im Angebot?',
      'Nächstes Mal frage ich nach.'),
    aj_konyvek: offerNode('konyvek',
      'Meine Bücher sind ausgebüxt. Eins beißt, eins redet, und eins darf man nicht öffnen, also öffnen es alle. Treib sie zurück in ihr Regal, alle sechs!',
      'Ich treibe die Herde zusammen.', 'Es beißt? Dann brauche ich Handschuhe.', 'Alle sechs stehen schon an ihrem Platz!'),
    kesz_konyvek: thanksNode(
      'Alle sechs, und sogar im Stehen! Ab heute lese ich abends. Über den ersten Satz bin ich zwar nie hinausgekommen, aber bei sechs Büchern macht das schon sechs Sätze. Die Belohnung hast du verdient.',
      'Den zweiten Satz lese ich dir gern vor.'),

    // ===== Morgó: about himself =====
    temak: {
      who: 'morgo',
      text: ['Über mich? Mein Lieblingsthema. Mach es dir bequem, ich habe damit schon vor dreihundert Jahren angefangen.',
        'Frag nur zu! Falls ich dabei einschlafe, ist das nicht unhöflich, sondern eine Kunstpause.'],
      opts: [
        { t: 'Warum hast du dreihundert Jahre nicht aufgeräumt?', to: 'miert1' },
        { t: 'Wie warst du als kleiner Drache?', to: 'gyerek1' },
        { t: 'Hast du vor irgendetwas Angst?', to: 'moly1', if: c => !c.finished('takaro') },
        { t: 'Wie geht es den Motten?', to: 'moly_utan', if: c => c.finished('takaro') },
        { t: 'Was ist das für eine Decke, die du erwähnt hast?', to: 'takaro1', if: c => c.flag('takaro_sejt') && blanketOpen(c) },
        { t: 'Ich habe deine Decke gefunden.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Reden wir über etwas anderes.', to: 'hub' }
      ]
    },
    miert1: {
      who: 'morgo',
      text: 'Geplant war es ja! Im ersten Jahrhundert habe ich auf den richtigen Moment gewartet. Im zweiten auf den richtigen Besen. Im dritten hatte ich Angst, dass beide gleichzeitig kommen.',
      opts: [
        { t: 'Kenne ich. Bei mir läuft das genauso.', to: 'miert2', mood: 1 },
        { t: 'Das sind drei Ausreden und kein Grund.', to: 'miert2' },
        { t: 'Verstehe. Ich frage mal was anderes.', to: 'temak' }
      ]
    },
    miert2: {
      who: 'morgo',
      text: 'Na schön. Einmal habe ich wirklich angefangen. Unter einem Kelch lag ein Brief, in dem Brief eine Erinnerung, und mit der saß ich da bis zum Abend. Aufräumen ist gefährlich: Am Ende findet man noch etwas heraus.',
      opts: [
        { t: 'Was denn zum Beispiel?', to: 'miert3', do: set('takaro_sejt') },
        { t: 'Nimm nächstes Mal zuerst den Besen!', to: 'temak' },
        { t: 'Das war schön. Danke, dass du es erzählt hast.', to: 'temak', mood: 1 }
      ]
    },
    miert3: {
      who: 'morgo',
      text: c => (c.finished('takaro')
        ? 'Früher hätte ich gesagt: dass etwas fehlt. Heute weiß ich, man kann auch herausfinden, dass es noch da ist. Ich lag ein wenig daneben. So etwa dreihundert Jahre.'
        : 'Zum Beispiel, dass etwas fehlt. Solange alles auf einem Haufen liegt, kann ganz unten noch alles Mögliche sein. Eine Decke, sagen wir mal. …Ach nichts, ich rede nur im Schlaf.'),
      opts: [
        { t: 'Wenn du davon erzählen magst, ich bin da.', to: 'temak', mood: 1 },
        { t: 'Ich würde gern etwas anderes fragen.', to: 'temak' },
        { t: 'Ich lasse dich mal ausruhen.', to: null }
      ]
    },
    gyerek1: {
      who: 'morgo',
      text: 'Klein und kugelrund. Mein erstes Feuer war ein Nieser, und Mamas Lieblingsvorhang war hin. Sie sagte: Gut gemacht! Und dann sagte sie: Nächstes Mal nach draußen.',
      opts: [
        { t: 'Schön, dass sie dich zuerst gelobt hat.', to: 'gyerek2', mood: 1 },
        { t: 'Und dein zweites Feuer?', to: 'gyerek2' },
        { t: 'Ich würde gern etwas anderes fragen.', to: 'temak' }
      ]
    },
    gyerek2: {
      who: 'morgo',
      text: 'Auf dem zweiten haben wir schon Brot geröstet. Abends zählte Mama mir keine Schäfchen vor, sondern Münzen: ein Gold, zwei Gold… Bei der dritten schlief ich immer ein. Darum weiß ich bis heute nicht, wie viele es sind.',
      opts: [
        { t: 'Wenn ich fertig bin, zählen wir sie zusammen.', to: 'gyerek3', mood: 1, do: set('takaro_sejt') },
        { t: 'Du kannst bis drei zählen? Das erklärt so einiges.', to: 'gyerek3', mood: -1, do: set('takaro_sejt') },
        { t: 'Ich würde gern etwas anderes fragen.', to: 'temak' }
      ]
    },
    gyerek3: {
      who: 'morgo',
      text: c => 'Bei uns bekam jedes Ei eine Decke. Meine hat Mama mir noch um die Schale gestrickt, damit ich da drin nicht friere. Grün war sie, schief und überall zu kurz. ' +
        (c.finished('takaro') ? 'Jetzt liegt sie neben mir. Immer noch zu kurz.' : 'Aber lassen wir das. Lange her.'),
      opts: [
        { t: 'Was ist aus der Decke geworden?', to: 'takaro1', if: blanketOpen },
        { t: 'Ein schöner Brauch.', to: 'temak', mood: 1 },
        { t: 'Ich lasse dich mal in Erinnerungen schwelgen.', to: null }
      ]
    },
    moly1: {
      who: 'morgo',
      text: 'Angst? Ich? Ich habe in Lava gebadet und Ritter böse angeguckt! Ich fürchte gar nichts. …Du hast hier nicht zufällig Motten gesehen? Klein, grau, und sie kommen so leise wie schlechte Nachrichten.',
      opts: [
        { t: 'Ein Drache, der Angst vor Motten hat?', to: 'moly2', do: set('takaro_sejt') },
        { t: 'Wenn eine kommt, bitte ich sie, dich nicht zu stören.', to: 'moly2', mood: 1, do: set('takaro_sejt') },
        { t: 'Ich würde gern etwas anderes fragen.', to: 'temak' }
      ]
    },
    moly2: {
      who: 'morgo',
      text: 'Keine Angst, Vorsicht! Motten fressen Wolle. Hätte ich irgendwo etwas Gestricktes, etwas ganz Kleines, dann wäre meine Sorge berechtigt. Habe ich aber nicht. Das heißt, ich weiß es nicht. Das ist ja das Schlimmste.',
      opts: [
        { t: 'Was denn Gestricktes?', to: 'takaro1', if: blanketOpen },
        { t: 'Verstehe. Ich bohre nicht weiter.', to: 'temak', mood: 1 },
        { t: 'Reden wir über etwas Fröhlicheres.', to: 'hub' }
      ]
    },
    moly_utan: {
      who: 'morgo',
      text: 'Flöckchen und ihre Familie tanzen abends um die Kerze, und ich klopfe mit dem Schwanz den Takt. Zweimal hätte ich fast jemanden erwischt, seitdem klopfe ich nur noch in Gedanken.',
      opts: [
        { t: 'Siehst du, das Aufräumen hat sich gelohnt.', to: 'temak', mood: 1 },
        { t: 'Und wie ist die Decke so?', to: 'takaro_meg4' },
        { t: 'Reden wir über etwas anderes.', to: 'hub' }
      ]
    },

    // ===== Morgó: the egg blanket =====
    takaro1: {
      who: 'morgo',
      text: 'Meine Eierdecke. Mama hat sie gestrickt. Sie war das Letzte in dieser Halle, was ich ordentlich gefaltet gesehen habe. Dann kam ein Sack Gold, dann noch einer, und auf einmal war sie weg.',
      opts: [
        { t: 'Hast du dich deshalb nicht ans Aufräumen getraut?', to: 'takaro2' },
        { t: 'Ach komm, das ist doch nur eine Decke.', to: 'takaro2', mood: -1 },
        { t: 'Wir müssen jetzt nicht darüber reden.', to: 'temak' }
      ]
    },
    takaro2: {
      who: 'morgo',
      text: 'Solange ich nicht suche, ist sie irgendwo. Fange ich an, stellt sich womöglich heraus, dass die Motten sie längst gefressen haben. Also habe ich erst mal drüber geschlafen. Dreihundert Jahre. Dumm, oder?',
      opts: [
        { t: 'Das ist überhaupt nicht dumm.', to: 'takaro3', mood: 1 },
        { t: 'Ein bisschen schon. Aber ich helfe dir suchen.', to: 'takaro3' },
        { t: 'Schlafen wir noch mal drüber!', to: 'temak' }
      ]
    },
    takaro3: {
      who: 'morgo',
      text: 'Du würdest sie suchen? Sie liegt wohl ganz unten, unter den Relikten. Wenn fünfundzwanzig davon im Regal stehen, taucht sie bestimmt auf. Und falls nur noch die Hälfte da ist… bring sie trotzdem, ja?',
      opts: [
        { t: 'Ich suche sie. Versprochen.', to: 'elfogadva', if: c => !quests.takaro.done(c), do: accept('takaro') },
        { t: 'Moment mal… ist sie das nicht?', to: 'takaro_meg1', if: c => quests.takaro.done(c), do: accept('takaro') },
        { t: 'Das muss ich mir noch überlegen.', to: 'temak' }
      ]
    },
    takaro_meg1: {
      who: 'morgo',
      text: '…Bring sie mal näher! Grün. Schief. Überall zu kurz. Das ist sie! Aber halt, da waren Löcher drin, eins davon habe ich selbst hineingeniest. Wo sind denn die Löcher hin?',
      opts: [
        { t: 'Schau genauer hin! Jemand hat sie gestopft.', to: 'takaro_meg2' },
        { t: 'Mit silbrigem Faden vernäht, in winzigen Stichen.', to: 'takaro_meg2' }
      ]
    },
    takaro_meg2: {
      who: 'morgo',
      text: 'Das ist Seide. Mottenseide! Dreihundert Jahre lang habe ich vor ihnen gezittert, und sie saßen da unten im Dunkeln und haben meine Decke geflickt. Faden für Faden. Und ich habe mich nicht mal vorgestellt.',
      opts: [
        { t: 'Hol es nach! Zünden wir ihnen eine Kerze an!', to: 'takaro_meg3', mood: 1, do: handIn('takaro') },
        { t: 'So viel zum großen Erzfeind.', to: 'takaro_meg3', do: handIn('takaro') }
      ]
    },
    takaro_meg3: {
      who: 'morgo',
      text: 'Eine Kerze, ja, die allerschönste! Die kleinste Motte nenne ich Flöckchen, sie landet immer auf meiner Nase. Die Belohnung gehört dir, Schatzmeisterei. Die Decke gehört mir. Umtausch ausgeschlossen.',
      opts: [
        { t: 'Soll ich dich damit zudecken?', to: 'takaro_meg4', mood: 1 },
        { t: 'Schlaf gut, Brummel.', to: null }
      ]
    },
    takaro_meg4: {
      who: 'morgo',
      text: 'Sie reicht nur für den großen Zeh. Der Rest von mir ist neidisch. …Weißt du, Schatzmeisterei, so warm war mir seit dreihundert Jahren nicht. Und ich spucke Feuer.',
      opts: [
        { t: 'Dann decken wir die Zehen eben reihum zu.', to: 'hub', mood: 1 },
        { t: 'Ruh dich nur aus.', to: null }
      ]
    },

    // ===== Morgó: treasure =====
    kincsek: {
      who: 'morgo',
      text: 'Meine Schätze! An jedem hängt eine Geschichte. Die meisten habe ich vergessen, aber sie hängen trotzdem dran.',
      opts: [
        { t: 'Wozu brauchst du so viele Schätze?', to: 'kincs1' },
        { t: 'Erzähl mir von einem deiner Relikte!', to: 'ereklye' },
        { t: 'Was hältst du von Beere?', to: 'bogyorol', do: set('bogyo_titok') },
        { t: 'Reden wir über etwas anderes.', to: 'hub' }
      ]
    },
    kincs1: {
      who: 'morgo',
      text: 'Ich liege darauf. Von außen sieht es nach Macht aus, von innen ist es eine bucklige Matratze. Rubine drücken, Silber ist kalt, aber Gold schmiegt sich wunderbar an den Bauch.',
      opts: [
        { t: 'Also ist das ein sehr teures Bett.', to: 'kincs2', mood: 1 },
        { t: 'Wolltest du nie etwas davon ausgeben?', to: 'kincs2' },
        { t: 'Zurück zu den Schätzen.', to: 'kincsek' }
      ]
    },
    kincs2: {
      who: 'morgo',
      text: 'Einmal war ich einkaufen. Bis ich unten im Dorf ankam, war der Markt wie leergefegt, nur eine alte Dame stand noch da, mit einem Kohlkopf. Ich gab ihr ein Goldstück dafür. Sie sagte, ich solle ruhig öfter kommen.',
      opts: [
        { t: 'Eine tapfere Dame.', to: 'kincsek', mood: 1 },
        { t: 'Gold für einen Kohlkopf? Da hättest du feilschen müssen.', to: 'kincsek' },
        { t: 'Reden wir über etwas anderes.', to: 'hub' }
      ]
    },
    bogyorol: {
      who: 'morgo',
      text: 'Beere? Ein Verkaufsgenie. Hat mir mal mein eigenes Echo verkauft und dann Miete dafür verlangt. Niemand sonst hängt noch mehr herum als ich. Aber verrate bloß nicht, dass ich sie mag!',
      opts: [
        { t: 'Von mir erfährt sie nichts.', to: 'kincsek', mood: 1 },
        { t: 'Verraten? Niemals. Höchstens verkaufen.', to: 'kincsek' }
      ]
    },
    ereklye: {
      who: 'morgo',
      text: c => (tellable(c).length
        ? 'Frag nach dem, was schon im Regal steht! Zu allem, was noch am Boden liegt, gebe ich keine Auskunft. Dafür schäme ich mich zu sehr.'
        : TALES.every(id => heard(c, id))
          ? 'Ich habe alles erzählt, woran ich mich erinnere. Den Rest denke ich mir noch aus, aber dafür muss ich erst eine Runde schlafen.'
          : 'Gerade habe ich nichts zu erzählen. Räum noch ein paar Relikte an ihren Platz, dann öffne ich dir die Tür zu meiner Vergangenheit! Einen Spaltbreit.'),
      opts: [
        tale('hetfo_korona', 'Wer war denn dieser Montagskönig?'),
        tale('feneketlen_kupa', 'Hat der Kelch wirklich keinen Boden?'),
        tale('harapos_lexikon', 'Hat dich das Lexikon schon mal gebissen?'),
        tale('etelka_fejsze', 'Wie kommst du mit Edeltraud aus, der Axt?'),
        tale('gyanus_gyemant', 'Ist der Diamant nicht verdächtig groß?'),
        tale('fazek_korona', 'Ist diese Krone nicht ein Kochtopf?'),
        tale('joreggelt_buzogany', 'Wozu dient der Guten-Morgen-Streitkolben?'),
        tale('borostyan_bela', 'Wer ist das da im Bernstein?'),
        tale('lejart_szerelem', 'Hast du den Liebestrank mal probiert?'),
        tale('tilos_konyv', 'Was steht in dem Buch „Öffnen verboten!“?'),
        { t: 'Zurück zu den Schätzen.', to: 'kincsek' },
        { t: 'Das reicht mir. Ich gehe dann mal.', to: null }
      ]
    },
    e_hetfo_korona: taleNode(
      'Ein guter König, nur Montage ertrug er nicht, also hat er sie verboten. Daraufhin wurde der Dienstag genauso. Am Ende verbot er die ganze Woche. Wie lange er regierte, weiß niemand: Es gab ja keinen Kalender mehr.',
      'Verständlich. Montage sind wirklich hart.', 1, 'Schade, dass er auch den Freitag verboten hat.'),
    e_feneketlen_kupa: taleNode(
      'Nein. Damit habe ich an meinem hundertsten Geburtstag angestoßen, und ich trinke noch immer am selben Schluck. Wenn ich dabei einnicke, ist das keine Schlamperei, sondern Ausdauer.',
      'Dann nachträglich noch zum Wohl!', 1, 'Der Geburtstag läuft also immer noch.'),
    e_harapos_lexikon: taleNode(
      'Bei A hat es mich gebissen, bei B um Verzeihung gebeten. Seitdem verstehen wir uns: Morgens bekommt es einen Apfel, dafür blättere ich nicht darin. Wir respektieren gegenseitig unsere Zähne.',
      'Morgen bringe ich ihm den Apfel.', 1, 'Bis C bist du also gar nicht mehr gekommen.', -1),
    e_etelka_fejsze: taleNode(
      'Edeltrauds eine Schneide findet, ich schlafe zu viel. Die andere findet, zu wenig. Ich mag es, wenn jemand beide Seiten einer Sache sieht. Nur die Haare würde ich mir nicht von ihr schneiden lassen.',
      'Ich gebe der zweiten Schneide recht.', 1, 'Ich gebe der ersten recht.', -1),
    e_gyanus_gyemant: taleNode(
      'Leiser! Ich glaube, er ist aus Glas. Der Gutachter wurde nicht wegen des Wertes blass, sondern weil ich danebensaß und hoffte. Niemand traut sich, es mir zu sagen. Sag du es mir auch nicht!',
      'Ich finde ihn wunderschön. Das zählt auch.', 1, 'Tja… er glänzt schön. Wie ein Fenster.', -1),
    e_fazek_korona: taleNode(
      'Doch, ein Kochtopf. Suppen-Ludwig ist der einzige Herrscher, der nicht gekrönt, sondern gedeckelt wurde. Das Volk liebte ihn: Mittags wurde regiert, und alle bekamen etwas ab. Von der Suppe, meine ich.',
      'So einen König bräuchte jedes Land!', 1, 'Hoffentlich wurde vor der Krönung abgespült.'),
    e_joreggelt_buzogany: taleNode(
      'Der steht im Regal? Ging es nicht weiter weg? Damit hat mich mal ein Ritter geweckt. Er wünschte mir einen guten Morgen, ich ihm einen guten Flug. Seitdem wache ich lieber von allein nicht auf.',
      'Keine Sorge, bis hierher reicht er nicht.', 1, 'Ich merke mir mal, wo er steht.', -1),
    e_borostyan_bela: taleNode(
      'Bernd ist mein bestes Publikum. Er hört seit fünfzig Millionen Jahren zu und ist mir noch nie ins Wort gefallen. Manchmal denke ich, er ist eingeschlafen. Dann merke ich, dass ich es war.',
      'Ich glaube, Bernd mag dich.', 1, 'Vielleicht kam er bloß nie zu Wort.'),
    e_lejart_szerelem: taleNode(
      'Nur dran gerochen. Den ganzen Nachmittag habe ich mich höflich nach dem Befinden eines Felsens erkundigt. Danke, es ging ihm gut. Bis heute schickt er mir ab und zu einen Kiesel, wenn der Hang mitspielt.',
      'Das ist ja richtig romantisch.', 1, 'Der arme Felsen.'),
    e_tilos_konyv: taleNode(
      'Woher soll ich das wissen? Öffnen verboten! …Es steht nur ein Satz drin: „Wusste ich\'s doch.“ Seit dreihundert Jahren kehre ich diesem Buch nicht mehr den Rücken zu. Es mir seinen schon.',
      'Dein Geheimnis ist bei mir sicher.', 1, 'Du hast es also geöffnet.'),

    // ===== Morgó: riddles and advice =====
    talanyok: {
      who: 'morgo',
      text: c => (nextRiddle(c)
        ? 'Ich stelle gern Rätsel. Dann denken die anderen, und ich mache bedeutungsvoll Hm. Wenn du richtig liegst, gibt es eine Belohnung. Guten Rat gibt es auch ohne.'
        : 'Mir sind die Rätsel ausgegangen, du hast alle gelöst. Jetzt brummt mir der Schädel, und das heißt bei mir was. Guten Rat habe ich aber noch, der geht mir nie aus.'),
      opts: [
        { t: 'Her mit dem ersten Rätsel!', to: 'tal1', if: isRiddle('tal1') },
        { t: 'Her mit dem zweiten Rätsel!', to: 'tal2', if: isRiddle('tal2') },
        { t: 'Her mit dem dritten Rätsel!', to: 'tal3', if: isRiddle('tal3') },
        { t: 'Her mit dem vierten Rätsel!', to: 'tal4', if: isRiddle('tal4') },
        { t: 'Her mit dem letzten Rätsel!', to: 'tal5', if: isRiddle('tal5') },
        { t: 'Ich hätte gern einen guten Rat.', to: 'tanacs' },
        { t: 'Reden wir über etwas anderes.', to: 'hub' },
        { t: 'Ich gehe jetzt lieber.', to: null }
      ]
    },
    tal1: riddleNode('tal1',
      'Lehnt mit dem Rücken an der Wand, trägt Schätze auf den Armen und wird doch nie reich. Biegt sich alles, wird gestaunt, ist alles leer, gibt es Mitleid. Was ist das?',
      ['Eine Wache im Dienst', 'Ein Regal', 'Ein Packesel'], 1, [20, 0]),
    tal2: riddleNode('tal2',
      'Hat einen Bart und war noch nie beim Barbier. Steckt die Nase ins richtige Loch, dreht sich einmal um, und schon steht die Welt offen. Geht so etwas verloren, bleiben alle draußen. Was ist das?',
      ['Ein Schlüssel', 'Ein Ziegenbock', 'Ein neugieriger Nachbar'], 0, [20, 0]),
    tal3: riddleNode('tal3',
      'Nie eingeladen, trotzdem eingezogen. Fegst du ihn raus, kommt er wieder, lässt du ihn in Ruhe, wird er dick. Er geht keinen Schritt, aber deine Fußspuren hebt er auf. Wer ist mein treuester Mitbewohner?',
      ['Der Kater', 'Der Holzwurm', 'Der Staub'], 2, [0, 1]),
    tal4: riddleNode('tal4',
      'Fängt nie ein Gespräch an, hat aber immer das letzte Wort. Schreist du, wird zurückgeschrien, schweigst du, herrscht beleidigte Stille. Wer oder was ist das?',
      ['Edeltraud, die Axt', 'Das Echo', 'Der taube Pförtner'], 1, [25, 0]),
    tal5: riddleNode('tal5',
      'Immer unterwegs und kommt doch nie an. Will ich gerade sagen, es ist da, heißt es schon anders. Seit dreihundert Jahren überlasse ich ihm meine ganze Arbeit. Was ist das?',
      ['Das Morgen', 'Das Faultier', 'Das Postpferd'], 0, [0, 1]),
    tal_jo: {
      who: 'morgo',
      text: ['Genau! Woher wusstest du das? Ich habe mir dreihundert Jahre den Kopf darüber zerbrochen, dabei ist es von mir. Die Belohnung gehört dir.',
        'Richtig! Innerlich applaudiere ich im Stehen. Hier, deine Belohnung!',
        'Stimmt! Du hast Köpfchen, Schatzmeisterei. Gut, dass wenigstens eins von unseren in Betrieb ist. Hier, deine Belohnung.'],
      opts: [
        { t: 'Her mit dem nächsten!', to: 'talanyok', if: c => !!nextRiddle(c) },
        { t: 'Das reicht für heute.', to: 'hub' },
        { t: 'Ich gehe, solange ich noch so schlau bin.', to: null }
      ]
    },
    tal_rossz: {
      who: 'morgo',
      text: ['Nein, aber du hast es so schön gesagt, dass ich es fast geglaubt hätte.',
        'Hm. Hm-hm. Das heißt nein. Versuch es noch mal, ich habe Zeit.',
        'Knapp daneben. Kopf hoch, die richtige Antwort wartet auf dich. Hier wartet alles.'],
      opts: [
        { t: 'Ich nehme noch mal Anlauf.', to: 'talanyok' },
        { t: 'Ein andermal.', to: 'hub' }
      ]
    },
    tanacs: {
      who: 'morgo',
      text: ['Ist etwas schwer, geh dafür in die Knie! Ist es sehr schwer, warte auf morgen!',
        'Sortier die Münzen nach Farbe: Gold zu Gold, Silber zu Silber, Kupfer zu Kupfer. So hätte ich es auch gemacht, wenn ich aufgestanden wäre.',
        'Schau auf die Schilder über den Regalen, da steht, was wohin gehört. Die habe ich gemacht. Das heißt, ich war dabei, als sie gemacht wurden.',
        'Lass den Wissensbaum nicht links liegen! Was er dir für deine Wissenspunkte gibt, nimmt dir keiner mehr weg. Gießen musst du ihn nicht, aber er mag Komplimente.',
        'Falls dir Mäuschen helfen, sag ihnen jeden Morgen guten Tag. Kleine Füße, großes Ehrgefühl.',
        'Schau nicht auf den großen Haufen, sondern auf die nächste Münze! Das hat Mama gesagt. Ich habe auf den großen Haufen geschaut, und du siehst ja, wie weit ich gekommen bin: bis hier.',
        'Auch Ausruhen will gelernt sein, darin gebe ich gern Unterricht. Mach die Augen zu! …Schon fertig. Der Rest ist Übung.'],
      opts: [
        { t: 'Noch einen, bitte!', to: 'tanacs' },
        { t: 'Ich schaue mir den Wissensbaum an.', to: null, do: c => c.openTree() },
        { t: 'Danke, das merke ich mir.', to: 'hub' }
      ]
    },

    // ===== Morgó: after the hall is tidy =====
    unnep_jo1: {
      who: 'morgo',
      text: 'Schatzmeisterei! Schau, beide Augen offen! Ich bin durch die ganze Halle gelaufen und habe das Echo gefragt, wer hier Ordnung gemacht hat. Es sagte nur: „Gemacht hat, gemacht hat.“ Aber ich weiß, dass du es warst.',
      opts: [
        { t: 'Ohne dich hätte es nichts aufzuräumen gegeben.', to: 'unnep_jo2' },
        { t: 'Dein Schnarchen wird mir fehlen.', to: 'unnep_jo2' }
      ]
    },
    unnep_jo2: {
      who: 'morgo',
      text: 'Ich dachte, ich bewache den Schatz. Dabei habe ich nur gewartet, dass mal jemand hereinkommt und nichts mitnehmen will. Bleib, solange du magst! Platz ist jetzt ja da. Für dich wäre immer welcher gewesen.',
      opts: [
        { t: 'Ich bleibe, Brummel.', to: 'unnep_kozos', mood: 1 },
        { t: 'Nur, wenn wir abwechselnd fegen.', to: 'unnep_kozos' }
      ]
    },
    unnep_hideg1: {
      who: 'morgo',
      text: 'Also fertig. Es ist aufgeräumt. Ich will nicht behaupten, dass du immer mit netten Worten um meinen Schwanz herumgegangen bist, aber deine Arbeit… hm. Makellos. Ich habe zweimal nachgesehen, ob nicht doch was ist.',
      opts: [
        { t: 'Ich war manchmal bissig. Tut mir leid.', to: 'unnep_hideg2', mood: 2 },
        { t: 'Danke. Von dir heißt das viel.', to: 'unnep_hideg2', mood: 1 },
        { t: 'Das war mein Job.', to: 'unnep_hideg2' }
      ]
    },
    unnep_hideg2: {
      who: 'morgo',
      text: 'Ich war auch kein Zuckerstück. In dreihundert Jahren setzen Manieren Rost an. Weißt du was? Wir fangen noch mal von vorne an! Ich bin Brummel. Sehr erfreut, Schatzmeisterei.',
      opts: [
        { t: 'Ganz meinerseits, Brummel.', to: 'unnep_kozos', mood: 1 },
        { t: 'Gut. Um deinen Schwanz mache ich trotzdem einen Bogen.', to: 'unnep_kozos' }
      ]
    },
    unnep_kozos: {
      who: 'morgo',
      text: 'Hier sind sechzig Schuppen, die schönsten, von der Mitte meines Rückens, wo ich selbst nicht hinkomme. Ab heute bewache ich den Schatz nicht mehr, ich zeige ihn her. Am Sonntag kommen Gäste, und dein Name steht ganz oben.',
      opts: [
        { t: 'Ich bin dabei. Ich bringe Kohl mit.', to: null, do: once('unnep', 60) },
        { t: 'Aber schlaf nicht wieder dabei ein!', to: 'hub', do: once('unnep', 60) }
      ]
    },

    // ===== Bogyó =====
    b_elso: {
      who: 'bogyo',
      text: 'Guten Tag, guten Abend, mir ist beides recht! Ich bin Beere, fliegender Handel. Das Fliegen habe ich aufgegeben, der Balken hier ist zu gut. Verrenk dir nicht den Hals, werte Kundschaft, die Ware steht extra für dich richtig herum!',
      opts: [
        { t: 'Sehr erfreut! Dann zeig mal deine Ware!', to: null, do: openShop },
        { t: 'Warum hängst du kopfüber?', to: 'b_log', do: set('bogyo_ismer') },
        { t: 'Ich bin die neue Schatzmeisterei.', to: 'b_hub', do: set('bogyo_ismer') },
        { t: 'Ich schaue mich nur um, danke.', to: null, do: set('bogyo_ismer') }
      ]
    },
    b_hub: {
      who: 'bogyo',
      text: c => (BHUB[c.part] ? (c.part === 14 && c.tidy ? BHUB.party : BHUB[c.part]) : c.part === 3 ? 'Ich bin nach oben gezogen! Die Höhe macht mir nichts, ich hänge ja kopfüber: Für mich ist das der Keller. Meine Preise sind astronomisch, passen aber alle in deine Tasche. Was darf es sein?'
        : c.part === 2 ? 'Ich habe den ganzen Laden mitgebracht! Den Balken auch, woran sollte ich sonst hängen? Sonnenlicht ist hier teurer, aber im Preis enthalten. Was darf es sein?'
        : c.won ? 'Er ist wach! Hast du das gesehen? Er kam quer durch die Halle und hat mir einen Kohlkopf abgekauft. Für ein Goldstück. Ich habe es nicht übers Herz gebracht zu feilschen.'
        : c.pct >= 50 ? 'Seit du aufräumst, sieht man von hier den Eingang! Bisher dachte ich, ich verkaufe in einem Keller. Was darf es sein, werte Kundschaft?'
        : c.mice > 0 ? 'Heute früh war eins deiner Mäuschen hier. Hat artig gegrüßt, alles angeschaut und nichts gekauft. Tadellose Manieren! Was darf es sein?'
        : c.spent > 0 ? 'Ah, meine Stammkundschaft! Vorläufig bist du der Stamm und die Kundschaft in einem. Was darf es sein?'
        : 'Nur heran, werte Kundschaft! Umschauen ist gratis, Seufzen auch, nur Kaufen kostet Geld. Beziehungsweise Schuppen.'),
      opts: [
        { t: 'Zeig mal deine Ware!', to: null, do: openShop },
        { t: 'Was gibt es Neues von Brummel?', to: 'b_hir1' },
        { t: 'Warum hängst du kopfüber?', to: 'b_log' },
        { t: 'Geht das nicht ein bisschen billiger?', to: 'b_alku1', if: c => !c.flag('bogyo_alku') },
        { t: 'Ich schaue später noch mal vorbei.', to: null }
      ]
    },
    b_log: {
      who: 'bogyo',
      text: 'Ich und hängen? Ich stehe, werte Kundschaft! Ihr hängt, ihr merkt es nur nicht, weil ihr es alle gleichzeitig macht. Aber keine Angst, bisher ist noch niemand runtergefallen.',
      opts: [
        { t: 'Und deine Brille fällt nicht runter?', to: 'b_log2' },
        { t: 'Darüber muss ich jetzt nachdenken.', to: 'b_hub' },
        { t: 'Ich halte mich lieber fest und gehe.', to: null }
      ]
    },
    b_log2: {
      who: 'bogyo',
      text: 'Reine Übungssache. Anfangs fiel die Brille runter, dann das Frühstück, zuletzt mein Stolz. Am dritten Tag habe ich alles festgebunden. Nur meine Westentasche ist ein Rätsel geblieben.',
      opts: [
        { t: 'Was ist in deiner Westentasche?', to: 'b_zseb' },
        { t: 'Zurück zum Geschäft.', to: 'b_hub' }
      ]
    },
    b_zseb: {
      who: 'bogyo',
      text: 'Nichts. Das ist ja das Rätsel! Jeden Morgen stecke ich etwas hinein, und abends ist sie leer. Brummel meint, wer eine Tasche kopfüber trägt, hat kein Rätsel, sondern eine Folge.',
      opts: [
        { t: 'Da könnte Brummel recht haben.', to: 'b_hub' },
        { t: 'Ich sehe mal unter dir nach. Bis dann!', to: null }
      ]
    },
    b_hir1: {
      who: 'bogyo',
      text: 'Von mir hast du das nicht, aber Brummel ist außen Schuppe und innen Aprikosenmarmelade. Jeden Abend sagt er den Truhen gute Nacht. Jeder einzeln. Der silbernen im Flüsterton, die ist sensibel.',
      opts: [
        { t: 'Erzähl weiter!', to: 'b_hir2' },
        { t: 'Ich sage ihm, dass du tratschst.', to: 'b_fecseg' },
        { t: 'Brummel hat gesagt, dass er dich mag.', to: 'b_kedvel', if: c => c.flag('bogyo_titok'), once: true },
        { t: 'Zurück zum Geschäft.', to: 'b_hub' }
      ]
    },
    b_hir2: {
      who: 'bogyo',
      text: 'Einmal kam ein Ritter zum Duell. Brummel bat ihn zu warten, bis er wach ist. Er wartete elf Jahre und machte nebenbei eine Bäckerlehre. Seitdem schickt er jeden Winter einen Lebkuchen-Brummel. Lebensecht: Er liegt.',
      opts: [
        { t: 'Und was wurde aus dem Duell?', to: 'b_hir3' },
        { t: 'Zurück zum Geschäft.', to: 'b_hub' }
      ]
    },
    b_hir3: {
      who: 'bogyo',
      text: 'Verschoben. Brummel hätte dafür aufstehen müssen, und beim Ritter war gerade der Teig aufgegangen. Für mich die schönste Schlacht der Geschichte.',
      opts: [
        { t: 'Wären doch nur alle Schlachten so!', to: 'b_hub' },
        { t: 'Jetzt habe ich Hunger. Bis später mal.', to: null }
      ]
    },
    b_fecseg: {
      who: 'bogyo',
      text: 'Tratschen? Ich informiere! Ein himmelweiter Unterschied: Beim Informieren rücke ich mir die Brille zurecht. Da, siehst du? Das war eine amtliche Mitteilung.',
      opts: [
        { t: 'Dann bitte die nächste Mitteilung!', to: 'b_hir2' },
        { t: 'Zurück zum Geschäft.', to: 'b_hub' }
      ]
    },
    b_kedvel: {
      who: 'bogyo',
      text: 'Mich? Brummel? Moment, ich habe was im Auge. Kopfüber läuft einem die Träne über die Stirn, höchst unangenehm. Danke, dass du es mir verraten hast. Verrate ihm nicht, dass du es verraten hast!',
      opts: [
        { t: 'Ich schweige wie Bernd im Bernstein.', to: 'b_hub' },
        { t: 'Ich lasse dich mal in Ruhe gerührt sein.', to: null }
      ]
    },
    b_alku1: {
      who: 'bogyo',
      text: 'Du willst feilschen? Endlich! Brummel zahlt immer, was ich sage, das ist wie Suppe ohne Salz. Nur zu, werte Kundschaft, sag etwas Herzzerreißendes!',
      opts: [
        { t: 'Ich schleppe den ganzen Tag Münzen, mein Kreuz schmerzt.', to: 'b_alku2', do: once('bogyo_alku', 35) },
        { t: 'Was für eine elegante Weste!', to: 'b_alku3', do: once('bogyo_alku', 35) },
        { t: 'Weißt du was? Ich zahle, was du verlangst.', to: 'b_alku4', do: once('bogyo_alku', 35) },
        { t: 'Darauf muss ich mich erst vorbereiten.', to: 'b_hub' }
      ]
    },
    b_alku2: {
      who: 'bogyo',
      text: 'Das Kreuz schmerzt! Hörst du das, Balken? Starke Eröffnung! Am Preis ist nichts zu machen, aber hier, fünfunddreißig Schuppen geschenkt. Falls jemand fragt: Ich war gnadenlos, und du bist schluchzend gegangen.',
      opts: [
        { t: 'Ich schluchze schon. Danke!', to: null },
        { t: 'Mit dir macht man gern Geschäfte.', to: 'b_hub' }
      ]
    },
    b_alku3: {
      who: 'bogyo',
      text: 'Meine Weste! Endlich fragt mal jemand nicht, warum sie mir nicht über den Kopf rutscht! Der Preis bleibt, aber nimm diese fünfunddreißig Schuppen geschenkt, bevor ich dir die Weste auch noch gebe.',
      opts: [
        { t: 'Dir steht sie besser. Danke!', to: 'b_hub' },
        { t: 'Dann zeig mal deine Ware!', to: null, do: openShop }
      ]
    },
    b_alku4: {
      who: 'bogyo',
      text: 'Du zahlst? Einfach so? Wie niederträchtig! Wie soll sich das für mich nach Sieg anfühlen? Hier, fünfunddreißig Schuppen geschenkt, und wir sind quitt. Mit dir ist wirklich nicht zu spaßen!',
      opts: [
        { t: 'Geschäft ist Geschäft. Danke!', to: 'b_hub' },
        { t: 'Dann zeig mal deine Ware!', to: null, do: openShop }
      ]
    }
  };

  // ===== the glass garden =====
  Object.assign(nodes, {
    k_ajto: {
      who: 'morgo',
      text: 'Der Glasgarten. Dort hatte ich von allem die schönere Hälfte, dann lehnte ich mich an die Tür und schlief ein. Eine Treppe gibt es auch. Klein, aber überzeugend.',
      opts: [
        { t: 'Das sehe ich mir an!', to: null },
        { t: 'Ist es da auch so unordentlich?', to: 'k_ajto2' }
      ]
    },
    k_ajto2: {
      who: 'morgo',
      text: 'Unordentlich? Ach was. Dort leben die Dinge frei. Auf doppelt so viel Platz, und seit dreihundert Jahren hat sie niemand gestört.',
      opts: [
        { t: 'Verstehe. Ich hole den Sack.', to: 'hub', mood: 1 },
        { t: 'Erst setze ich mich kurz hin.', to: null }
      ]
    },
    k_elso: {
      who: 'morgo',
      text: 'Ich war schneller! Es gibt einen kürzeren Weg, aber der ist ein drachengroßes Geheimnis. Willkommen im Glasgarten, Schatzmeisterei. Palmen, Springbrunnen, Sonnenschein. Und ein klein wenig verstreutes Vermögen.',
      opts: [
        { t: 'Wunderschön! Woher kommt das alles?', to: 'k_elso2', mood: 1 },
        { t: 'Ein KLEIN WENIG?', to: 'k_elso3' }
      ]
    },
    k_elso2: {
      who: 'morgo',
      text: 'Geschenke. Früher hatte ich viele Freunde, und alle wussten, dass ich sammle. Nur was, das hat niemand gefragt. Seitdem habe ich sechs Teekannen und ein Schiff mit Angst vor Wasser.',
      opts: [
        { t: 'Ich finde für alles einen Platz.', to: null, do: once('kert_ismer', 60) },
        { t: 'Ich hätte noch eine Frage.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_elso3: {
      who: 'morgo',
      text: 'Der Saal ist doppelt so groß, also ist es im Verhältnis gleich viel. Ich habe es ausgerechnet. Dann bin ich eingeschlafen. Aber gerechnet war es schön. Hier, ein kleiner Vorschuss, weil du so ein Gesicht machst.',
      opts: [
        { t: 'Na gut, ich fange an.', to: null, do: once('kert_ismer', 60) },
        { t: 'Ich hätte noch eine Frage.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_vege: {
      who: 'morgo',
      text: 'Schatzmeisterei … das ist ein Garten. Ich weine nicht, das sind Pollen. Als du kamst, dachte ich, du putzt. Dabei hast du mir das ganze Haus zurückgegeben.',
      opts: [
        { t: 'Gern geschehen, Brummel.', to: 'k_vege2', mood: 1 },
        { t: 'Schlafen wirst du aber trotzdem noch?', to: 'k_vege2' }
      ]
    },
    k_vege2: {
      who: 'morgo',
      text: 'Nachmittags, in der Sonne. Aber die Tür lasse ich offen. Zweihundert Schuppen, alle frisch, und ein Versprechen: Wenn ich niesen muss, gehe ich nach draußen. Ich versuche es.',
      opts: [
        { t: 'Das ist das schönste Versprechen, das ich je bekommen habe.', to: null, do: once('kert_unnep', 200, 1) },
        { t: 'Das mit dem Niesen warten wir mal ab.', to: 'hub', do: once('kert_unnep', 200, 1) }
      ]
    }
  });

  // ===== errands in the garden and in the tower =====
  Object.assign(nodes, {
    aj_locsol: offerNode('locsol',
      'Ich habe vierundzwanzig Blumen und dreihundert Jahre lang vergessen, sie zu gießen. Sie sind nicht böse, nur enttäuscht. Hol Wasser aus dem Springbrunnen! Zwölf reichen für den Anfang, der Rest wird dann schon neidisch.',
      'Ich hole gleich die Gießkanne.', 'Dreihundert Jahre? Du hättest einen Kaktus nehmen sollen.', 'Zwölf blühen schon!'),
    kesz_locsol: thanksNode(
      'Sie blühen! Eine hat mich angelächelt. Oder sie wollte niesen, bei Blumen ist das schwer zu sagen. Du hast dir deine Belohnung verdient und einmal tief Schnuppern. Aber vorsichtig, sonst pustest du sie um.',
      'Schön sind sie, wenn sie nicht enttäuscht sind.'),
    aj_kanna: offerNode('kanna',
      'Ich habe eine Kanne, die beim Teekochen immer einschläft. Eine verwandte Seele. Seit sie verschwunden ist, habe ich niemanden mehr für ein gemeinsames Nickerchen. Stell sie zu den anderen Kannen, aber leise!',
      'Ich trage sie auf Zehenspitzen.', 'Zwei Schläfer in einem Garten? Das wird eng.', 'Sie schlummert schon im Regal!'),
    kesz_kanna: thanksNode(
      'Hörst du sie schnaufen? Sie duftet nach Kamille. Wir haben ausgemacht, uns abwechselnd zu wecken. Bisher war noch keiner von uns an der Reihe. Hier, deine Belohnung.',
      'Gute Erholung, euch beiden!'),
    aj_disz: offerNode('disz',
      'Der Garten ist schön, aber so … artig. Es fehlt etwas, worüber meine Freunde lachen würden, falls sie je wiederkommen. Beere hat neue Sachen. Such etwas aus, deinem Geschmack vertraue ich!',
      'Ich suche etwas Fröhliches.', 'Und wenn mein Geschmack ein Gartenzwerg ist?', 'Es steht schon im Garten!'),
    kesz_disz: thanksNode(
      'Das ist ja … genau seltsam genug! So war der Garten früher, bevor ich ein ernsthafter Drache wurde. Der ich übrigens nie war. Hier, deine Belohnung!',
      'Werd bloß keiner.'),
    aj_szarka: offerNode('szarka',
      'Hier treibt sich eine Elster herum. Sie sagt, sie sei die Gartenaufsicht. Ihr Ausweis ist ein Bonbonpapier. Während ich schlafe, nimmt sie alles mit, was glänzt. Verscheuch sie zweimal, vielleicht sucht sie sich dann richtige Arbeit!',
      'Ich sage ihr, dass wir geschlossen haben.', 'Ist das Bonbonpapier wenigstens gültig?', 'Ich habe sie schon zweimal verjagt!'),
    kesz_szarka: thanksNode(
      'Sie war hier, um sich zu beschweren! Du seist schnell, und das nehme sie persönlich. Versteh es als Lob. Sie hat versprochen, ab jetzt nur noch samstags zu stehlen. Hier ist deine Belohnung, es fehlt keine einzige Schuppe.',
      'Samstags bin ich auch da.'),
    aj_flotta: offerNode('flotta',
      'Ich hatte einmal eine Flotte. Sie bestand aus einem Kapitän und einem Schiff. Der Kapitän ist eine Gummiente, das Schiff aus Papier, also konnten sie sich auf dem Wasser nie treffen. Wenigstens im Regal sollen beide an ihrem Platz sein!',
      'Ich trommle die Mannschaft zusammen.', 'Ein Papierschiff und eine Ente. Eine gefürchtete Flotte.', 'Beide liegen schon im Hafen!'),
    kesz_flotta: thanksNode(
      'Der Kapitän salutiert! Innerlich, die Flügel geben es nicht her. Hiermit bist du zur Admiralität befördert. Gehalt gibt es keines, eine Belohnung schon. Sollte ich je ein Meer besitzen, darfst du es als Erstes aufräumen.',
      'Rühren, Kapitän!'),
    aj_tojasok: offerNode('tojasok',
      'Sechs meiner Eier sind davongerollt. Eins schaut heraus, in einem wächst eine Nacht, und eins ist beleidigt, weil man es für weich gekocht hält. Sie gehören zusammen, sonst suchen sie sich den ganzen Tag.',
      'Ich rolle sie wieder zusammen.', 'Hoffentlich schlüpft unterwegs keins.', 'Alle sechs sitzen im Regal!'),
    kesz_tojasok: thanksNode(
      'Alle sechs! Ich habe sie gezählt, sogar zweimal, und bin dabei wach geblieben. Das Regal sieht aus wie eine sehr geduldige Familie. Danke, Schatzmeisterei. Hier, die Belohnung!',
      'Sag Bescheid, wenn eins schlüpft!'),
    aj_csillagok: offerNode('csillagok',
      'Ich habe vierundzwanzig Sterne heraufgeholt, damit sie sich draußen nicht langweilen. Ich hatte ihnen ein Märchen versprochen, bin aber beim ersten Satz eingeschlafen. Sie auch. Am großen Fernrohr gibt es Sternenstaub, der weckt sie. Zwölf ergeben schon ein Bild.',
      'Ich wecke sie auf.', 'Du hast also vierundzwanzig Sterne eingeschläfert.', 'Zwölf leuchten schon!'),
    kesz_csillagok: thanksNode(
      'Sieh nur, sie halten sich an den Händen! Das hier ist ein Drache. Oder eine Gießkanne. Das Schöne an Sternbildern ist, dass man immer recht hat. Hier, deine Belohnung, und heute erzähle ich das Märchen zu Ende. Versprochen.',
      'Ich sehe auch einen Drachen.'),
    aj_parna: offerNode('parna',
      'Ich hatte einmal ein Kissen. Nicht irgendeins: Es kannte alle meine Träume und hat keinen verraten. Leg es zu den Kissen, wenn du es findest! Dorthin deshalb, weil ich sonst nie wieder aufstehe.',
      'Ich finde das verschwiegene Kissen.', 'Endlich ein Grund, wach zu bleiben.', 'Es ruht schon im Regal!'),
    kesz_parna: thanksNode(
      'Es hat mich erkannt! Hast du gesehen? Es ist vor Freude ein bisschen eingesunken. Ich sehe es von hier, und ich sitze dabei. Ich sitze, Schatzmeisterei! Schreib das irgendwo auf! Hier, das ist für dich.',
      'Notiert: Brummel hat gesessen.'),
    aj_torta: offerNode('torta',
      'Das ist mein Geburtstag. Der tausendste. Ich habe alle eingeladen, die Torte gebacken und mich fünf Minuten hingelegt, bis sie kommen. Die Torte wurde im Drachenfeuer gebacken, ihr schadet die Zeit nicht. Man müsste sie nur finden.',
      'Ich finde deine Torte, Brummel.', 'Eine dreihundert Jahre alte Torte. Mutig.', 'Sie steht bei den Kuchen!'),
    kesz_torta: thanksNode(
      'Die Kerzen brennen noch! Ich hatte zwei Wünsche. Der erste war, dass mich jemand weckt. Den zweiten verrate ich nicht, aber wenn du in zwölf Minuten noch hier bist, ist er auch erfüllt.',
      'Alles Gute zum Geburtstag, Brummel!'),
    aj_level: offerNode('level',
      'An einem meiner Briefkästen steht das Fähnchen noch hoch. Das heißt, es ist etwas gekommen. Seit dreihundert Jahren traue ich mich nicht nachzusehen. Was, wenn meine Freunde böse sind, weil ich meinen Geburtstag verschlafen habe? Bring den Kasten an seinen Platz … und dann sehen wir zusammen nach!',
      'Wir sehen zusammen nach.', 'Ein Drache, der sich vor einem Brief fürchtet?', 'Der Kasten steht im Regal, der Brief ist drin.'),
    kesz_level: thanksNode(
      'Ich lese vor. „Lieber Brummel! Wir waren alle da, aber du hast so schön geschlafen, dass wir es nicht übers Herz brachten, dich zu wecken. Wir haben von der Torte gegessen. Schreib, wenn du wach bist!“ … Schatzmeisterei, hast du einen Stift? Das wird ein langer Brief.',
      'Ich bringe auch Papier. Viel Papier.'),

    // ===== the star tower =====
    t_ballon: {
      who: 'morgo',
      text: 'Das ist mein Airbus. Dort oben, über den Wolken, steht der Sternenturm. Von da gebe ich den Sternen Namen. Bei einem ist es mir gelungen. Günther. Steig ein, der Ballon kennt den Weg, und ich einen kürzeren!',
      opts: [
        { t: 'Fliegen wir!', to: null, mood: 1 },
        { t: 'Da oben ist es sicher auch ordentlich.', to: 't_ballon2' }
      ]
    },
    t_ballon2: {
      who: 'morgo',
      text: 'Dort oben gibt es keine Unordnung. Nur Sternsysteme. In denen herrscht auch Chaos, trotzdem schaut sie jeder durchs Fernrohr an.',
      opts: [
        { t: 'Dagegen lässt sich nichts sagen.', to: 'hub' },
        { t: 'Ich nehme meinen Sack mit.', to: null }
      ]
    },
    t_elso: {
      who: 'morgo',
      text: 'Pst! Leise, die Sterne schlafen. Willkommen ganz oben auf allem, Schatzmeisterei! Von hier sieht man das Ende der Welt. Abends wird es beleuchtet.',
      opts: [
        { t: 'Das ist der schönste Ort, an dem ich je war.', to: 't_elso2', mood: 1 },
        { t: 'Wie hast du so viel Gold hier heraufgebracht?', to: 't_elso3' }
      ]
    },
    t_elso2: {
      who: 'morgo',
      text: 'Für mich auch. Hierher kam ich zum Nachdenken, als ich noch nachdachte. Dann brachte ich jeden Abend etwas mit, um nicht allein zu sein. So wurden es zweiundsiebzig Dinge und ein bisschen Kleingeld.',
      opts: [
        { t: 'Jetzt bist du nicht mehr allein.', to: null, do: once('torony_ismer', 100) },
        { t: 'Ich hätte noch eine Frage.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_elso3: {
      who: 'morgo',
      text: 'In der Tasche. Drachen haben große Taschen, wir reden nur nicht darüber, sonst will sich jeder etwas leihen. Hier ist ein kleiner Vorschuss. Siehst du, wie tief das war?',
      opts: [
        { t: 'Ich frage nicht weiter. Ich fange an.', to: null, do: once('torony_ismer', 100) },
        { t: 'Nur noch eine Frage.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_vege: {
      who: 'morgo',
      text: 'Drei Säle. Dreihundert Jahre. Und du hast alles an seinen Platz gebracht. Weißt du, was ich gerade im Fernrohr sehe? Unten auf dem Weg kommt jemand. Es kommen viele. Sie winken.',
      opts: [
        { t: 'Das sind deine Freunde, Brummel.', to: 't_vege2', mood: 1 },
        { t: 'Reichen sechs Teekannen?', to: 't_vege2' }
      ]
    },
    t_vege2: {
      who: 'morgo',
      text: 'Ich muss Tee aufsetzen! Ich muss die Kissen aufschütteln! Schatzmeisterei, ich … ich bin wach. Ganz und gar. Hier, dreihundert Schuppen, eine für jedes verschlafene Jahr. Und einen der Sterne habe ich nach dir benannt. Günther ist sein Nachbar.',
      opts: [
        { t: 'Schöner wurde ich noch nie bezahlt.', to: null, do: once('torony_unnep', 300, 2) },
        { t: 'Gute Nacht, Brummel. Ich meine: guten Morgen!', to: 'hub', do: once('torony_unnep', 300, 2) }
      ]
    }
  });

  // ===== five keys: every friend lends a house, and Morgó always travels ahead "to make a start" =====
  Object.assign(nodes, {
    h_ut: {
      who: 'morgo',
      text: c => (c.part === 3 ? 'Siehst du diese fünf Schlüssel? Die habe ich beim Tee bekommen, von fünf Freunden. Fünf Ferienhäuser, und bei jedem hieß es: „Da muss nur mal gelüftet werden.“ Ich kenne meine Freunde. Nimm deinen Sack mit! Zuerst geht es ans Meer.'
        : c.part === 4 ? 'Der zweite Schlüssel ist voller Erde. Er gehört zu Brösels Mine, tief unten, und wir fahren mit dem Heißluftballon hin. Frag nicht, wie! Der Ballon weiß es auch nicht, aber er ist begeistert.'
        : c.part === 5 ? 'Der dritte Schlüssel ist so groß wie mein linker Fuß. Er öffnet die Bibliothek der Riesen. Bring einen Staubwedel mit! Dort trägt man ein Staubkorn zu zweit.'
        : c.part === 6 ? 'Der vierte Schlüssel hat über Nacht ausgetrieben, zwei Blätter hat er schon. Auf in den Pilzwald! Die Pilze dort sollen sehr bequem sein. Dem gehe ich als Fachmann nach.'
        : c.part === 7 ? 'Der fünfte Schlüssel ist aus Eis, deshalb haben wir es ausnahmsweise eilig. Es geht in den Eispalast! Dieter lässt ausrichten, dass er eingeheizt hat und dass wir auf die Treppe aufpassen sollen. Die ist auch von ihm.'
        : c.part === 8 ? 'Sechs Postkarten, sechs kleine Schlüssel, und alle fragen, ob die Schatzmeisterei Zeit hat. Klar, habe ich geantwortet. Die erste ist von Berta, dem Kamel. Darauf steht nur: „Sand. Überall.“ Das ist ein Hilferuf. Auf zur Sandburg! Nimm Sonnencreme mit, auch für mich!'
        : c.part === 9 ? 'Die zweite Postkarte tropft noch. Walter hat sie geschrieben, der Wal. Ein einziges Wort: „Bitte.“ Dem Datum nach hat er eine Woche gebraucht. Wir reisen in den Unterwasserpalast, im Heißluftballon. Der Ballon fragt seit der Mine nichts mehr.'
        : c.part === 10 ? 'Auf der dritten Postkarte ist die Schrift verlaufen, jemand hat darauf geweint. Lesen kann man nur „Verspätung“ und „o weh“. Auf zur Wolkenbahn! Ich fahre zum halben Preis, die andere Hälfte verschlafe ich.'
        : c.part === 11 ? 'Die Handschrift auf der vierten Postkarte ist wunderschön, nur zittert sie. „Melde gehorsamst: Im Schloss sind Geister. Ich bin selbst einer.“ Es geht ins Spukschloss. Ich habe keine Angst. Aber du darfst meine Pranke halten.'
        : c.part === 12 ? 'Der fünften Postkarte fehlt eine Ecke, Karamella hat sie vor dem Einwerfen gekostet. Dann kam sie an, und ich habe auch gekostet. Honig. Es geht in die Bonbonfabrik, Schatzmeisterei! Heute brauchst du kein Abendbrot einzupacken.'
        : 'Aus der letzten Postkarte sprang eine Feder, mir direkt auf die Nase. In lauter Großbuchstaben steht da: „NICHTS BESONDERES, KOMMT EINFACH!“ Auf zum Riesen-Spielzeugladen. Verstehst du das, Schatzmeisterei? Ich nämlich nicht.'),
      opts: [
        { t: 'Los geht\'s!', to: null },
        { t: 'Kommst du auch mit dem Ballon?', to: 'h_ut2' }
      ]
    },
    h_ut2: {
      who: 'morgo',
      text: c => (c.part < 8 ? 'Ich reise voraus und fange schon mal an. Ich weiß, was du denkst. Aber diesmal wird alles anders: Ich nehme einen Wecker mit. Zwei sogar! Damit ich etwas zum Ausschalten habe.'
        : 'Ich reise voraus und fange schon mal an. Wecker nehme ich keine mehr mit, die zwei haben sich letztes Mal gegenseitig eingeschläfert. Ich hänge mir lieber ein Schild um: „Geöffnet. Bitte laut klopfen!“'),
      opts: [
        { t: 'Wir sehen uns dort. Ich wecke dich dann.', to: null, mood: 1 },
        { t: 'Reden wir über etwas anderes.', to: 'hub' }
      ]
    },

    // ===== 4: the pirate cove. Tekla, the sea serpent, is so long that she arrives in instalments =====
    kal_elso: {
      who: 'morgo',
      text: 'Land! Ich meine: du! Willkommen in der Piratenbucht, Schatzmeisterei. Beim Tee haben mir fünf Freunde die Schlüssel zu fünf Ferienhäusern gegeben, und alle könnten etwas Ordnung vertragen. Ich bin vorausgereist, um anzufangen. Das hier ist der Anfang.',
      opts: [
        { t: 'Was für ein Ort! Wem gehört die Bucht?', to: 'kal_elso2', mood: 1 },
        { t: 'Angefangen? Du hast Sand im Ohr.', to: 'kal_elso3' }
      ]
    },
    kal_elso2: meet(4,
      'Thekla, der Seeschlange. Eine wunderbare Freundin, nur lang. Sie kommt in Raten: dienstags der Kopf, donnerstags der Schwanz. Beim Tee hat sich die eine Hälfte schon verabschiedet, als die andere noch Guten Tag sagte. Hier, ein kleiner Vorschuss.',
      'Bis der Schwanz da ist, ist aufgeräumt.'),
    kal_elso3: meet(4,
      'Ich habe das Gelände vermessen. Im Liegen, da berührt mich mehr davon. Die Bucht gehört Thekla, der Seeschlange, und die ist so lang, dass sie in Raten anreist. Dienstag kommt der Kopf, Donnerstag der Schwanz. Bis dahin bist du fertig. Hier, der Vorschuss!',
      'Dann habe ich ja bis Donnerstag Zeit.'),
    kal_vege: {
      who: 'morgo',
      text: 'Thekla ist da! Komplett! Das gab es noch nie. Sie sagt, zum ersten Mal sei Platz, um sich zusammenzurollen. Sie sah sich in ihrer Bucht um und seufzte so tief, dass der halbe Strand umgezogen ist.',
      opts: [
        { t: 'Schön, dass es ihr gefällt.', to: 'kal_vege2', mood: 1 },
        { t: 'Dann fange ich mit dem Sand von vorn an?', to: 'kal_vege2' }
      ]
    },
    kal_vege2: {
      who: 'morgo',
      text: 'Ach was, Sand liegt nie am falschen Platz. Thekla schickt dir eine Muschel. Wenn du hineinbläst, hören es alle unsere Freunde, egal wo sie sind. Für Notfälle, oder wenn der Tee fertig ist. Und hier sind dreihundert Schuppen. Leicht gesalzen.',
      opts: [
        { t: 'Ich passe gut auf die Muschel auf.', to: null, do: once('unnep4', 300, 2) },
        { t: 'Und wohin geht es jetzt?', to: 'hub', do: once('unnep4', 300, 2) }
      ]
    },
    aj_teendo4: offerNode('teendo4',
      'Auf den Stegen stehen vierundzwanzig Laternen, und alle sind dunkel. In ihrem Licht findet Thekla nach Hause. Ohne sie landet sie in der Nachbarbucht und bleibt aus Höflichkeit zum Abendessen. Im Lagerfeuer ist Glut. Zwölf wären schon ein Wink.',
      'Ich bringe die Glut hin.', 'Ein Drache kann keine Laterne anzünden?', 'Zwölf leuchten schon!'),
    kesz_teendo4: thanksNode(
      'Sie leuchten! Ich hätte es ja selbst gemacht, aber die letzte Laterne, an der ich mich versucht habe, ist jetzt ein Leuchtturm. Thekla lässt ausrichten, dass sie heute zu Hause isst. Hier, deine Belohnung!',
      'Hoffentlich deckt sie nur für eine.'),
    aj_papagaj: offerNode('papagaj',
      'Das Schiff hatte einmal einen Kapitän. Ein feiner Kerl, nur musste er seinen Papagei fragen, wo Norden ist. Der Vogel kennt jedes Geheimnis und hat noch keins behalten. Setz ihn ins Regal, bevor er bei meinen ankommt!',
      'Ich finde den Vogel.', 'Erst höre ich mir an, was er erzählt.', 'Er sitzt schon im Regal und redet!'),
    kesz_papagaj: thanksNode(
      'Was hat er über mich gesagt? Dass ich nachts singe? Verleumdung! Ich schnarche, nur eben melodisch. Nimm deine Belohnung, und falls jemand fragt: Der Vogel hat mich verwechselt. Mit einem anderen Drachen. Der auch ich bin.',
      'Du hast im Schlaf eine schöne Stimme.'),
    aj_palack: offerNode('palack',
      'Als ich klein war, hat das Meer einmal eine Flasche angespült. Darin steckte der erste Brief, den ich in meinem Leben bekommen habe. Er muss noch irgendwo hier sein. Wenn du ihn findest, stell ihn ins Regal, dann lese ich ihn dir vor!',
      'Ich finde deinen Brief.', 'Schon wieder Post? Ich brauche eine Uniform.', 'Die Flasche steht schon im Regal.'),
    kesz_palack: thanksNode(
      '„Hallo! Man sagt, im Meer wohnt ein Ungeheuer. Das bin ich. Hast du Zeit? Thekla.“ … Vor Schreck schrieb ich zurück: „Nein.“ Dann schickte ich noch eine Flasche hinterher: „Doch.“ Nur die zweite hat sie aufgehoben. Seitdem habe ich Zeit.',
      'Gut, dass du noch mal geschrieben hast.'),

    // ===== 5: the crystal mine. Göröngy, the mole, is never lost; he only arrives somewhere else =====
    bany_elso: {
      who: 'morgo',
      text: 'Pass auf deinen Kopf auf! Ich passe auch auf meinen auf, darum liege ich. Willkommen in der Kristallmine, Schatzmeisterei! Sie gehört Brösel, dem Maulwurf. Er verläuft sich nie. Er kommt nur manchmal woanders an, als er hinwollte.',
      opts: [
        { t: 'Traumhaft! Hier funkeln sogar die Wände.', to: 'bany_elso2', mood: 1 },
        { t: 'Und wo ist er gerade?', to: 'bany_elso3' }
      ]
    },
    bany_elso2: meet(5,
      'Brösel sagt, Kristalle sind auch Sterne, nur eben welche mit Höhenangst. Deshalb wohnen sie hier unten. Ich bin ganz unten, weil ich bis hierher gerollt bin. Hier, ein kleiner Vorschuss. Nicht fallen lassen, der hüpft ewig!',
      'Ich halte ihn fest und lege los.'),
    bany_elso3: meet(5,
      'Er ist zu meinem Geburtstag aufgebrochen, per Tunnel. Vor dreihundert Jahren. Mitten in der Teerunde tauchte er auf, verdreckt, mit einem Strauß Wurzeln, und sagte: auf die Minute. Wir ließen ihn dabei. Seitdem ist er auf dem Heimweg. Hier, ein kleiner Vorschuss.',
      'Bis er zu Hause ist, ist aufgeräumt.'),
    bany_vege: {
      who: 'morgo',
      text: 'Brösel hat heimgefunden! Beim ersten Versuch! Er sagt, die Mine sei jetzt so hell, dass man sich nirgends mehr verlaufen könne. Dann blieb er bei dem Ei stehen, das er seit dreihundert Jahren wärmt. Und das Ei hat geklopft. Einmal.',
      opts: [
        { t: 'Und was habt ihr gemacht?', to: 'bany_vege2', mood: 1 },
        { t: 'War das nicht dein Magen?', to: 'bany_vege2' }
      ]
    },
    bany_vege2: {
      who: 'morgo',
      text: 'Zurückgeklopft. Seitdem ist es still, aber auf die gute Art. Wir drängeln nicht: Mit „nur noch fünf Minuten“ kennt sich keiner besser aus als ich. Brösel schenkt dir seine Lampe. Sie leuchtet immer dorthin, wo jemand auf dich wartet. Und hier sind dreihundert Schuppen.',
      opts: [
        { t: 'Schau, sie leuchtet zum Ballon!', to: null, do: once('unnep5', 300, 2) },
        { t: 'Gerade leuchtet sie auf dich.', to: 'hub', do: once('unnep5', 300, 2) }
      ]
    },
    aj_teendo5: offerNode('teendo5',
      'Vierundzwanzig Kristalle sind verblasst, weil ihnen dreihundert Jahre lang niemand gesagt hat, dass sie schön sind. Brösel wollte ja, aber er ist kurzsichtig und hat die ganze Zeit einen Eimer gelobt. Im See ist Lichtwasser, das bringt sie zu sich. Bei zwölf sieht man schon meine Nase.',
      'Ich schöpfe ihnen etwas Licht.', 'Deine Nase sieht man auch im Dunkeln.', 'Zwölf strahlen schon!'),
    kesz_teendo5: thanksNode(
      'Ich sehe meine Nase! Sie ist größer, als ich sie in Erinnerung hatte. Und die Kristalle strahlen, als hätten sie gute Nachrichten bekommen. Brösel war auch da und hat diesmal die Richtigen gelobt. Hier, deine Belohnung!',
      'Dem Eimer bringe ich es schonend bei.'),
    aj_vakond: offerNode('vakond',
      'Brösels Trupp gräbt seit dreihundert Jahren ohne Pause. Der Obermaulwurf ist verschwunden, und nur er darf „Pause“ sagen. Stell ihn bitte ins Regal! Die Ärmsten sind erschöpft, und sie sind schon unter meiner Schatzkammer.',
      'Ich finde den Chef.', 'Pause ausrufen könntest du doch auch.', 'Er kommandiert schon vom Regal aus!'),
    kesz_vakond: thanksNode(
      'Hörst du das? Nichts. Das ist eine Pause! Der Trupp hat sich hingesetzt, die Brote ausgepackt und endlich miteinander geredet. Dabei kam heraus, dass zwei von ihnen Brüder sind. Hier, deine Belohnung.',
      'Guten Appetit, Trupp!'),
    aj_ostojas: offerNode('ostojas',
      'Brösel kam nicht aus Versehen zu spät zu meinem Geburtstag. Er hat unterwegs ein Ei gefunden. Es war kalt und ganz allein. Er setzte sich daneben, um es zu wärmen, nur fünf Minuten. Jetzt ist es zwischen den Haufen verschwunden, und Brösel kann nicht schlafen. Suchst du es?',
      'Ich finde es, Brummel.', 'Fünf Minuten sind dreihundert Jahre, ja?', 'Es liegt im Regal und ist noch warm!'),
    kesz_ostojas: thanksNode(
      'Warm. Immer noch. Brösel hat keinem gesagt, warum er zu spät kam, damit es nicht nach Ausrede klingt. Und ich dachte, er hätte mich vergessen. Mancher kommt nicht, weil er gerade neben jemandem sitzt. Hier, deine Belohnung.',
      'Setzen wir uns auch ein bisschen dazu.'),

    // ===== 6: the giants' library. Rozália, the giant grandmother of the cup, whispers like a thunderstorm =====
    konyv_elso: {
      who: 'morgo',
      text: 'Pst! Wir sind in einer Bibliothek. Sie gehört Rosalie, der Riesenoma. Ja, genau der, auf deren Tasse ich aufgepasst habe. Niemand auf der Welt flüstert schöner. Es fallen nur die Fenster heraus, die Berge bleiben stehen.',
      opts: [
        { t: 'Was für Bücher! Darin würde ich mich verlaufen.', to: 'konyv_elso2', mood: 1 },
        { t: 'Du liegst in einem aufgeschlagenen Buch?', to: 'konyv_elso3' }
      ]
    },
    konyv_elso2: meet(6,
      'In einem habe ich mich schon verlaufen. Bei Kapitel drei legte ich mich hin, und dann war Abend. Rosalie hielt mich für ein Lesezeichen. Endlich weiß sie, wo sie war. Hier, ein kleiner Vorschuss. Blättere vorsichtig um, das zieht!',
      'Ich fange auf Zehenspitzen an.'),
    konyv_elso3: meet(6,
      'Ich lese! Von unten. So sickern die Wörter langsam ein. Ich bin bei Kapitel drei, das ist besonders weich. Rosalie hält mich für ein Lesezeichen, und ich brachte es nicht übers Herz, sie aufzuklären. Hier, ein kleiner Vorschuss.',
      'Sag Bescheid, wenn das Kissen spannend wird.'),
    konyv_vege: {
      who: 'morgo',
      text: 'Rosalie ging an allen Regalen entlang und sagte kein Wort. Die Berge waren erleichtert. Dann setzte sie sich und holte eine Geschichte hervor. Vor dreihundert Jahren hatte sie aufgehört, weil ich eingeschlafen war, und ohne mich wollte sie nicht umblättern.',
      opts: [
        { t: 'Und hast du diesmal bis zum Schluss zugehört?', to: 'konyv_vege2', mood: 1 },
        { t: 'So was nenne ich überfällig.', to: 'konyv_vege2' }
      ]
    },
    konyv_vege2: {
      who: 'morgo',
      text: 'Bis zum Schluss. Wach! Sie handelt von einem Drachen, der sehr lange auf jemanden wartet. Und wo das Ende stehen müsste, ist das Papier leer. Rosalie schenkt dir ihre Feder. Sie meint, wir zwei kommen schon darauf. Die dreihundert Schuppen lege ich dazu.',
      opts: [
        { t: 'Wir finden ein gutes Ende.', to: null, do: once('unnep6', 300, 2) },
        { t: 'Schlaf bloß nicht vorher ein!', to: 'hub', do: once('unnep6', 300, 2) }
      ]
    },
    aj_teendo6: offerNode('teendo6',
      'In vierundzwanzig Büchern sind die Buchstaben verblasst. Ohne Buchstaben ist ein Buch nur ein schlecht gestopftes Kissen, ich spreche aus Erfahrung. Im Riesentintenfass ist frische Tinte, deren Duft lockt sie nach Hause. Ab zwölf gilt es als Bibliothek.',
      'Ich rufe die Buchstaben nach Hause.', 'Du hast also darauf geschlafen.', 'Zwölf kann man schon wieder lesen!'),
    kesz_teendo6: thanksNode(
      'Die Buchstaben sind zurück! In einem Buch haben sie sich verkehrt herum aufgestellt, aber so ist es spannender: Am Ende stellen sich alle vor. Rosalie hat vor Freude geklatscht. Einmal. Seitdem suche ich meine Augenbrauen. Hier, deine Belohnung!',
      'Sie sind hinter deinem linken Ohr.'),
    aj_bagoly: offerNode('bagoly',
      'Rosalies Vertretung ist eine Eule. Nachts sollte sie wach sein, aber nachts schläft sie. Tagsüber auch, damit es nicht auffällt. Ich halte große Stücke auf sie. Setz sie ins Regal, da sieht es wenigstens nach Aufsicht aus!',
      'Ich trage sie leise, damit sie nicht aufwacht.', 'Sie erinnert mich an jemanden. An wen nur?', 'Sie schläft schon im Regal!'),
    kesz_bagoly: thanksNode(
      'Sie sitzt da mit geschlossenen Augen, und alle blättern leiser. Das nennt man Autorität. Ich habe sie um Rat gefragt, aber mitten in der Antwort ist sie eingeschlafen. Was für eine Meisterin! Hier, deine Belohnung.',
      'Von ihr können wir beide noch lernen.'),
    aj_tekercs: offerNode('tekercs',
      'Ich habe den Sternen eine Geschichte versprochen. Ich würde sie auch erzählen, nur kenne ich das Ende nicht: Ich bin immer vorher eingeschlafen. Rosalie hat sie mir aus einer Schriftrolle vorgelesen, und die liegt hier irgendwo. Ich wüsste gern, ob sie gut ausgeht.',
      'Ich finde sie, und wir sehen zusammen nach.', 'Du hast deine eigene Gutenachtgeschichte verpasst?', 'Die Schriftrolle liegt im Regal.'),
    kesz_tekercs: thanksNode(
      'Ein Drache sitzt darin auf seinem Schatz und glaubt, er bewache den Schatz. Dabei wartet er auf jemanden. Und dann … nichts, leeres Papier. Rosalie sagt, das Ende sei nicht verloren, es sei nur noch nicht passiert. Hier, deine Belohnung.',
      'Vielleicht hat es schon angefangen.'),

    // ===== 7: the mushroom forest. Moha, the spirit of the wood, turns into a bush when looked at =====
    gomba_elso: {
      who: 'morgo',
      text: 'Langsam, Schatzmeisterei, nicht so plötzlich hinschauen! Das ist der Pilzwald, und er gehört Moos, dem Waldgeist. Moos ist so schüchtern, dass ein Blick genügt, und schon steht da ein Busch. Beim Tee haben wir drei Stunden lang einen Gast gegossen, bis wir es merkten.',
      opts: [
        { t: 'Hallo, Moos! Dein Wald ist wunderschön.', to: 'gomba_elso2', mood: 1 },
        { t: 'Welcher Busch ist es?', to: 'gomba_elso3' }
      ]
    },
    gomba_elso2: meet(7,
      'Hast du gesehen? Einer der Büsche ist rot geworden! So nett hat Moos noch niemand gegrüßt. Ich versuche es ja, aber bisher habe ich immer mit dem falschen Busch geredet. Der hat allerdings sehr gut zugehört. Hier, ein kleiner Vorschuss.',
      'Ab jetzt grüße ich jeden Busch.'),
    gomba_elso3: meet(7,
      'So etwas fragt man nicht. Außerdem weiß ich es nicht. Gestern haben wir uns eine Stunde lang unterhalten, dann stellte sich heraus, es war eine Brombeere. Grüß einfach alle, das kann nicht schaden! Hier, ein kleiner Vorschuss.',
      'Guten Tag, ihr Büsche! Ich lege los.'),
    gomba_vege: {
      who: 'morgo',
      text: 'Moos war hier! Nicht als Busch. Kam zwischen den Bäumen hervor, blieb neben mir stehen und sah sich die Ordnung an. Ich traute mich nicht hinzuschauen. Und dann sagte Moos ein Wort. Das erste seit dreihundert Jahren.',
      opts: [
        { t: 'Welches Wort?', to: 'gomba_vege2', mood: 1 },
        { t: 'War das wirklich nicht die Brombeere?', to: 'gomba_vege2' }
      ]
    },
    gomba_vege2: {
      who: 'morgo',
      text: '„Bleibt.“ Dann stand da wieder ein Busch, aber ein sehr glücklicher. Der Feenpalast hat zwei Zimmer, und das zweite ist für Gäste. Hier ist der Schlüssel, für uns beide. So groß wie eine Stecknadel. Und dreihundert Schuppen.',
      opts: [
        { t: 'Danke, Moos! Ich gucke auch nicht hin.', to: null, mood: 1, do: once('unnep7', 300, 2) },
        { t: 'Dann passen wir eben abwechselnd hinein.', to: 'hub', do: once('unnep7', 300, 2) }
      ]
    },
    aj_teendo7: offerNode('teendo7',
      'Im Wald schlafen vierundzwanzig Glühwürmchen. Abends sollten sie leuchten, aber jemand hat geschnarcht, sie hielten es für ein Gewitter und haben sich versteckt. Wer das war, liegt im Dunkeln. Im Bienenstock ist Honig, der weckt sie. Zwölf bringen Licht in die Sache.',
      'Ich bringe den Honig.', 'Im Dunkeln? Ich weiß, wer geschnarcht hat.', 'Zwölf schwirren schon herum!'),
    kesz_teendo7: thanksNode(
      'Sieh nur, sie tanzen! Eins sitzt auf meiner Nase, man könnte dabei lesen. Licht in die Sache haben sie auch gebracht: Geschnarcht habe tatsächlich ich. Ich habe mich bei jedem einzeln entschuldigt. Hier, deine Belohnung!',
      'Bei jedem? Das war lieb von dir.'),
    aj_suni: offerNode('suni',
      'Herr Igel hat es seit dreihundert Jahren eilig. Er rennt ständig und kommt nie weit, weil er unterwegs vergisst, wohin er wollte. Ich glaube, in ein Regal. Hilf ihm bitte, dort anzukommen! Mich macht schon das Zusehen müde.',
      'Ich bringe ihn hin.', 'Also genau dein Gegenteil.', 'Er steht schon im Regal!'),
    kesz_suni: thanksNode(
      'Er ist angekommen! Er sah sich um und sagte: „Das ist es!“ Dann fragte er, was man nun tut. Nichts, sagte ich. Seitdem macht er sich Notizen. Morgen bekommt er Lektion zwei: dasselbe, nur im Liegen. Hier, deine Belohnung!',
      'Einen besseren Lehrer gibt es nicht.'),
    aj_tunder: offerNode('tunder',
      'Moos hat einen Palast gebaut. Mit zwei Zimmern: eins für Moos und eins für einen Gast. Der Gast kam aber nie, weil Moos sich nicht traute, jemandem zu sagen, dass er erwartet wird. Suchst du den Palast? Ganz nebenbei, wie zufällig.',
      'Zufällig muss ich genau da lang.', 'Zwei Zimmer, und schon ein Palast?', 'Zufällig steht er schon im Regal.'),
    kesz_tunder: thanksNode(
      'Im zweiten Zimmer ist das Bett gemacht, und auf dem Kissen liegt ein Kärtchen: „Brummel.“ Die Tinte ist dreihundert Jahre alt. Moos steht direkt hinter uns, als Busch, und raschelt vor Freude. Nicht umdrehen! … Ich drehe mich auch nicht um. Mir läuft nur die Nase. Hier, deine Belohnung.',
      'Dein großer Zeh passt vielleicht hinein.'),

    // ===== 8: the ice palace. Dénes, the snow giant, melts when he is moved =====
    jeg_elso: {
      who: 'morgo',
      text: 'Mach die Tür zu, die Kälte geht raus! Willkommen im Eispalast, Schatzmeisterei. Er gehört Dieter, dem Schneeriesen. Furchtbar stark und furchtbar weichherzig: Wenn ihn etwas rührt, fängt er an zu tauen. Deshalb reden wir mit ihm nur über trockene Themen.',
      opts: [
        { t: 'Wie im Inneren einer Schneeflocke!', to: 'jeg_elso2', mood: 1 },
        { t: 'Ein Kamin in einem Eispalast?', to: 'jeg_elso3' }
      ]
    },
    jeg_elso2: meet(8,
      'Sag ihm das bloß nicht! Einmal hat jemand seine Treppen gelobt, und Dieter hat gleich zwei davon vollgeweint. Am Morgen waren es Rutschen. Mir soll also keiner erzählen, dass Tränen einen nicht weiterbringen. Hier, der Vorschuss.',
      'Ich lobe ihn nur noch ganz trocken.'),
    jeg_elso3: meet(8,
      'Den hat er für seine Gäste gebaut. Er selbst setzt sich nie dazu, aus naheliegenden Gründen. Er steht draußen am Fenster und schaut zu, wie warm wir es haben. Von dort sehe man es am besten, sagt er. Hier, ein kleiner Vorschuss.',
      'Ich winke ihm, dann lege ich los.'),
    jeg_vege: {
      who: 'morgo',
      text: 'Fünf Schlüssel, acht Säle, und alles an seinem Platz. Ich habe mir deine Muschel geliehen und hineingeblasen. Brösels Lampe steht im Fenster. Ich dachte, es würde lange dauern. Warten kann ich ja. Aber schau mal hinaus, Schatzmeisterei: Sie kommen schon.',
      opts: [
        { t: 'Sind alle da?', to: 'jeg_vege2', mood: 1 },
        { t: 'Ich setze Tee auf.', to: 'jeg_vege2' }
      ]
    },
    jeg_vege2: {
      who: 'morgo',
      text: 'Alle. Thekla kam in einem Stück. Brösel kam durch den Fußboden und behauptet, genau hier habe er hingewollt. Rosalie hat leise gegrüßt, nur zwei Eiszapfen sind gefallen. Tannenbäume haben wir auch zwei. Einer davon ist Moos. Und Dieter ist zum ersten Mal vom Fenster hereingekommen.',
      opts: [
        { t: 'Schmilzt er denn nicht?', to: 'jeg_vege3' },
        { t: 'Dann kann ja der Stern auf den Baum.', to: 'jeg_vege3' }
      ]
    },
    jeg_vege3: {
      who: 'morgo',
      text: 'Er tropft ein bisschen. Das sei es ihm wert, sagt er. Er hat den Stern aufgesetzt, und danach hat sehr lange niemand etwas gesagt. Dann ging das Ei auf, einen Spalt weit. Jemand schaute heraus, gähnte und zog die Schale wieder zu. Ganz wie ich.',
      opts: [
        { t: 'Geben wir ihm noch fünf Minuten.', to: 'jeg_vege4', mood: 1 },
        { t: 'Und die Geschichte? Hat sie jetzt ein Ende?', to: 'jeg_vege4' }
      ]
    },
    jeg_vege4: {
      who: 'morgo',
      text: 'Das Ende habe ich inzwischen hineingeschrieben, mit Rosalies Feder. „Dann kam jemand herein, der nichts wegnehmen wollte. Und blieb.“ Ich habe es ihnen vorgelesen. Zum ersten Mal im Leben war ich am Ende einer Geschichte noch wach. Sieh dich um: Alle schlafen.',
      opts: [
        { t: 'Das war die schönste Geschichte, Brummel.', to: 'jeg_vege5', mood: 1 },
        { t: 'Erzählst du sie auch den Sternen?', to: 'jeg_vege5' }
      ]
    },
    jeg_vege5: {
      who: 'morgo',
      text: 'Die Sterne haben am Fenster zugehört. Günther auch. … Ganz unten im Korb lag ein fünfundzwanzigster Schal. Dein Name ist eingestrickt, und dreihundert Schuppen sind eingewickelt. Leg dich hin, Schatzmeisterei! Bisher hast du gearbeitet, während ich schlief. Heute bleibe ich wach.',
      opts: [
        { t: 'Gut. Aber nur fünf Minuten.', to: 'jeg_vege6', do: once('unnep8', 300, 2) },
        { t: 'Gute Nacht, Brummel.', to: null, do: once('unnep8', 300, 2) }
      ]
    },
    jeg_vege6: {
      who: 'morgo',
      text: 'Guten Morgen! Diese fünf Minuten gingen bis zum Morgengrauen, ich bin stolz auf dich. Inzwischen kam Post. Meine Freunde haben aller Welt erzählt, was für eine Schatzmeisterei ich habe. Sechs Postkarten, jede mit einer Bitte und einem kleinen Schlüssel.',
      opts: [
        { t: 'Mit welcher fangen wir an?', to: 'h_ut', mood: 1 },
        { t: 'Erst trinke ich meinen Kakao.', to: null }
      ]
    },
    aj_teendo8: offerNode('teendo8',
      'Im Palast bibbern vierundzwanzig Pinguinküken. Sie behaupten, ihnen sei nicht kalt, sie übten nur Kastagnetten. Rosalie hat ihnen Schals gestrickt, der Korb steht am Kamin. Wenn es zwölf schon warm haben, kuscheln sich die anderen an sie.',
      'Ich bringe die Schals.', 'Wäre Heizen nicht einfacher, Drache?', 'Zwölf tragen ihren schon!'),
    kesz_teendo8: thanksNode(
      'Sie haben sich aufgestellt wie eine sehr stolze Wäscheleine! Ich hätte ja geheizt, aber in einem Eispalast gehört sich das nicht. Erst geht die Kälte, dann der Palast. Hier, deine Belohnung!',
      'Stolz steht ihnen gut.'),
    aj_pingvin: offerNode('pingvin',
      'Der kleinste Pinguin geht ständig verloren, weil ihn alle für einen Schneeball halten. Einmal wäre er fast geworfen worden, seitdem ist er misstrauisch. Stell ihn bitte zu den anderen! Am besten in die Mitte. Da ist es am wärmsten.',
      'Ich mache ihm Platz.', 'Schneeball mit Schnabel. Notiert.', 'Er steht schon bei den anderen!'),
    kesz_pingvin: thanksNode(
      c => 'Die Pinguine haben einander durchgezählt, und zum ersten Mal ging die Rechnung auf. ' +
        (c.finished('takaro') ? 'Ich habe dem Kleinsten meine grüne Decke geliehen. Stell dir vor, Schatzmeisterei: Ihm ist sie nicht zu kurz.' : 'Vor Freude klopften sie sich auf den Rücken, und die ganze Reihe kippte um. Der Kleinste wollte gleich noch mal.') + ' Hier, deine Belohnung.',
      'Jetzt sind endlich alle da.'),
    aj_csucs: offerNode('csucs',
      'Dieter hat eine große Tanne, und seit dreihundert Jahren fehlt ihr der Stern. Jeden Winter standen meine Freunde um sie herum und schworen, ihn erst aufzusetzen, wenn alle da sind. Gefehlt habe ich. Würdest du den Stern suchen?',
      'Ich finde ihn. Jetzt bist du ja da.', 'Dreihundert Winter hast du verschlafen?', 'Der Stern funkelt im Regal.'),
    kesz_csucs: thanksNode(
      'Das ist er! Jeden Winter haben sie ihn poliert und wieder in die Schachtel gelegt. Dreihundertmal. Und keiner hat je gesagt: Ach, lassen wir es doch. … Ich weine nicht, ich taue. Hat Dieter mir angesteckt. Hier, deine Belohnung.',
      'Dieses Jahr kommt er nicht in die Schachtel.')
  });

  // ===== six postcards: the friends have told the world, and six more of them send a plea and a little key.
  // Clues for the end: Berta’s box, Kornél’s “Bol-dog”, Pihe’s special train, the table cloth for fourteen, the cake nobody tasted =====
  Object.assign(nodes, {
    // ===== 9: the sand castle. Berta, an old camel, always knows the way and never says it =====
    homok_elso: {
      who: 'morgo',
      text: 'Wasser! …Ach, du bist es, Schatzmeisterei. Auch gut. Willkommen in der Sandburg! Sie gehört Berta, dem Kamel. Berta weiß immer, wo es langgeht, sagt es aber nie. Sie schaut dich an und kaut lange darauf herum.',
      opts: [
        { t: 'Was für eine Burg! Ist die ganz aus Sand?', to: 'homok_elso2', mood: 1 },
        { t: 'Und wie hast du hergefunden?', to: 'homok_elso3' }
      ]
    },
    homok_elso2: meet(9,
      'Bis zum letzten Turm. Ein Riesenkind hat sie gebaut, dann wurde es zum Abendessen gerufen. Seitdem hütet Berta sie und schaut jeden Abend auf den Weg hinaus. Auf wen sie wartet, sagt sie nicht, aber an den Eimer darf keiner ran. Hier, ein kleiner Vorschuss.',
      'Ich räume auf, als käme es morgen.'),
    homok_elso3: meet(9,
      'Ich bin Berta gefolgt. Drei Tage liefen wir vor dem Tor im Kreis. Sie wusste genau, dass wir da waren, sie dachte nur, ich gehe gern spazieren. Ich! Hier, ein kleiner Vorschuss. Ich bleibe auf den Teppichen, bis meine Füße mir verzeihen.',
      'Sag Bescheid, wenn ihr euch vertragt.'),
    homok_vege: {
      who: 'morgo',
      text: 'Berta ging durch die ganze Burg, blieb vor mir stehen und schaute nach links. Sie sagte nichts, schaute nur und kaute. Schließlich ging ich nach links, sonst stünden wir noch heute da. Stell dir vor, was dort war!',
      opts: [
        { t: 'Was war dort?', to: 'homok_vege2', mood: 1 },
        { t: 'Sand. Ich tippe auf Sand.', to: 'homok_vege2' }
      ]
    },
    homok_vege2: {
      who: 'morgo',
      text: 'Zwei weiche Mulden im Schatten des Sonnenschirms. Eine in Drachengröße, die andere genau so groß wie du. Dahin wollte Berta uns die ganze Zeit bringen. Sie schickt auch eine Schachtel, aber die darf man erst „drüben“ öffnen. Wo das ist, sagt sie nicht. Und dreihundertfünfzig Schuppen.',
      opts: [
        { t: 'Ich frage nicht. Sie sagt es ja doch nicht.', to: null, do: once('unnep9', 350, 2) },
        { t: 'Und wohin geht es jetzt?', to: 'hub', do: once('unnep9', 350, 2) }
      ]
    },
    aj_teendo9: offerNode('teendo9',
      'Vierundzwanzig Türmchen sind eingestürzt. An eins habe ich mich gelehnt, die anderen folgten meinem Beispiel. Berta weiß, dass ich es war, sagt aber nichts, sie schaut nur. An der Oase gibt es nassen Sand. Stehen zwölf, schaut sie vielleicht mal woandershin.',
      'Ich hole das Eimerchen.', 'Vierundzwanzig Türme, ein Nickerchen.', 'Zwölf stehen schon wieder!'),
    kesz_teendo9: thanksNode(
      'Sie stehen, und auf jedem weht ein Fähnchen! In einen ist eine Eidechse eingezogen, sie bemängelt schon die Aussicht. Berta hat genickt. Bei ihr ist das eine Festrede. Hier ist deine Belohnung!',
      'Ich nicke zurück.'),
    aj_nyakorv: offerNode('nyakorv',
      'Berta sagt nie, wohin sie geht, darum hängte man ihr ein Glöckchen ans Halsband, und die Karawane folgte dem Klang. Dann ging das Halsband verloren. Seitdem läuft die Karawane im Kreis und folgt höflich sich selbst. Suchst du es?',
      'Ich gehe dem Gebimmel nach.', 'Hat niemand nach dem Weg gefragt?', 'Es ist schon bei den Kamelen!'),
    kesz_nyakorv: thanksNode(
      'Man hört es aus dem Regal durch die ganze Burg! Die Karawane blieb stehen, drehte um und war da. Wie sich zeigt, lief sie dreihundert Jahre lang gleich um die Ecke. Berta wusste es. Natürlich wusste sie es. Hier, deine Belohnung.',
      'Nächstes Mal sagen wir ihnen Bescheid.'),
    aj_homokora: offerNode('homokora',
      'Hier wurden die ersten fünf Minuten der Welt gemessen, mit einer Sanduhr. Dann ging sie verloren, und seitdem sagt jeder nur nach Gefühl: fünf Minuten. Ich auch. Kann sein, dass mein Gefühl etwas nachgeht. Man müsste das mal überprüfen.',
      'Ich finde sie, und wir messen nach.', 'Etwas? So um die dreihundert Jahre.', 'Die Sanduhr steht schon im Regal.'),
    kesz_homokora: thanksNode(
      'Ich habe sie umgedreht und bis zum Schluss zugesehen. Schatzmeisterei … das sind fünf Minuten? Das ist ja gar nichts! Kaum liegt man bequem, ist sie durch. …Wie viele haben länger als das auf mich gewartet. Hier, deine Belohnung. Siehst du, ganz ohne Warten.',
      'Jetzt haben wir ja Zeit, Brummel.'),

    // ===== 10: the palace under the sea. Kornél, a whale, speaks so slowly that one word lasts a whole hall =====
    viz_elso: {
      who: 'morgo',
      text: 'Blubb. Ich meine, willkommen im Unterwasserpalast, Schatzmeisterei! Er gehört Walter, dem Wal. Groß wie ein Berg, und er spricht, wie Schnee fällt: leise, langsam, und wenn man es merkt, geht es schon eine Weile so.',
      opts: [
        { t: 'Herrlich! Muss man hier schwimmend putzen?', to: 'viz_elso2', mood: 1 },
        { t: 'Und was sagt er gerade?', to: 'viz_elso3' }
      ]
    },
    viz_elso2: meet(10,
      'Nein, unter den Kuppeln ist der Boden trocken, und Luft gibt es auch. Walter pustet sie jeden Morgen herein, mit einem einzigen Seufzer. Wenn dir ein Fenster zuzwinkert, ist es kein Fenster, sondern er. Hier, ein kleiner Vorschuss.',
      'Ich zwinkere zurück und lege los.'),
    viz_elso3: meet(10,
      'Heute früh hat er ein Wort angefangen. Bisher ist er bei „Aaa“. Das kann Apfel werden, Ahorn oder Abendessen, mir wäre alles recht. Ich dränge ihn nicht, mich drängt man ja auch nie. Hier, ein kleiner Vorschuss.',
      'Bis er fertig ist, ist aufgeräumt.'),
    viz_vege: {
      who: 'morgo',
      text: 'Pst, hör mal! Seit wir hier sind, sagt Walter einen einzigen Satz, und eben kam das Ende: „Al-les gut.“ Hast du gehört, Schatzmeisterei? Du hast aufgeräumt, und alles ist gut. Eine kurze Rede, trotzdem haben alle geweint. Hier unten lässt sich das natürlich schwer sagen.',
      opts: [
        { t: 'Bei mir auch, Walter!', to: 'viz_vege2', mood: 1 },
        { t: 'Bist du sicher, dass das alles war?', to: 'viz_vege2' }
      ]
    },
    viz_vege2: {
      who: 'morgo',
      text: 'Jetzt holt er tief Luft. Vielleicht kommt noch etwas nach, so gegen Monatsende. Bis dahin schickt er dir eine Blase. Darin steckt sein Lachen: leise, aber es hält sehr lange. Und hier sind dreihundertfünfzig Schuppen. Schüttle das Wasser raus!',
      opts: [
        { t: 'Die Blase hebe ich für ein Fest auf.', to: null, do: once('unnep10', 350, 2) },
        { t: 'Und wohin geht es jetzt?', to: 'hub', do: once('unnep10', 350, 2) }
      ]
    },
    aj_teendo10: offerNode('teendo10',
      'Im Palast langweilen sich vierundzwanzig Muscheln. Sie haben den Mund zugemacht, weil es nichts zu erzählen gab. Ein einziges Sandkorn genügt, daraus machen sie eine Perle. So kam ich auch zu meinem Schatz: Ich legte mich auf etwas und wartete.',
      'Ich bringe die Sandkörner.', 'Dann bist du eine sehr große Muschel.', 'Zwölf züchten schon Perlen!'),
    kesz_teendo10: thanksNode(
      'Sie sind offen, und jede zeigt ihre Perle herum! Eine bat mich, ihre kurz zu halten, während sie sich streckt. Ich habe sie zurückgegeben. Schatzmeisterei, ich bin ein Drache, und ich habe sie zurückgegeben! Hier ist deine Belohnung.',
      'Ich bin stolz auf dich, Brummel.'),
    aj_fesu: offerNode('fesu',
      'Walter hat einen Kamm. Haare hat er nicht. Ich fragte ihn mal, wozu dann, und er erklärte es mir zwei Wochen lang, sehr geduldig: Er kämmt damit die Wellen. Seit der Kamm weg ist, ist das Meer zerzaust. Suchst du ihn?',
      'Ich finde ihn, dann kämmen wir das Meer.', 'Zwei Wochen? Und du warst die ganze Zeit wach?', 'Er liegt schon bei den Kämmen!'),
    kesz_fesu: thanksNode(
      'Sieh dir das Wasser an! Sauberer Mittelscheitel. Danach hat Walter auch meine Stacheln gekämmt, heute dreht sich jeder Fisch nach mir um. Nimm deine Belohnung und sag, dass es mir steht!',
      'Es steht dir ausgezeichnet, Brummel.'),
    aj_holdgyongy: offerNode('holdgyongy',
      'Hier gibt es eine Perle, die abends leuchtet wie der Mond. Walter kann nur neben ihr einschlafen, und seit dreihundert Jahren findet er sie nicht. Ich weiß, wie das ist, wenn einem etwas zum Zudecken fehlt. Suchst du sie für ihn?',
      'Ich finde sie, damit er endlich schläft.', 'Du kommst auch ohne Nachtlicht zurecht.', 'Sie leuchtet schon im Regal.'),
    kesz_holdgyongy: thanksNode(
      'Weißt du, woraus sie wurde? Aus einem Sandkorn, das im Weg lag. Aber die Muschel warf es nicht hinaus, sie deckte es zu, jeden Abend ein bisschen. …Ich lag auch ziemlich lange im Weg, Schatzmeisterei. Und du hast mich auch nicht hinausgeworfen. Hier, deine Belohnung.',
      'Sieh mal an, du glänzt ja auch.'),

    // ===== 11: the cloud railway. Pihe, the stationmaster, a small nervous cloud, rains when a train is late =====
    felho_elso: {
      who: 'morgo',
      text: c => 'Vorsicht, der Boden ist auch Wolke! Willkommen auf der Wolkenbahn, Schatzmeisterei! Die Stationsvorsteherin heißt Flöckchen. ' +
        (c.finished('takaro') ? 'Nicht die Motte, eine kleine Wolke. ' : 'Eine kleine, runde Wolke. ') + 'Sehr nett und sehr nervös: Kommt ein Zug zu spät, regnet sie los. Ich habe mich heute schon dreimal abgetrocknet.',
      opts: [
        { t: 'Wie schön! Aus dem Zug winkt man uns.', to: 'felho_elso2', mood: 1 },
        { t: 'Und kommen die Züge oft zu spät?', to: 'felho_elso3' }
      ]
    },
    felho_elso2: meet(11,
      'Wink zurück! Flöckchen beklatscht jeden Zug, der abfährt, und umarmt jeden, der ankommt. Feucht, aber es tut gut. Eine Stationsvorsteherin, sagt sie, ist eigentlich dafür da, dass jemand am Bahnsteig steht. Hier, ein kleiner Vorschuss.',
      'Ich winke, dann lege ich los.'),
    felho_elso3: meet(11,
      'Zwei Minuten, manchmal drei. Für Flöckchen ist das ein Wolkenbruch. Darum trägt hier jeder einen Schirm, obwohl der richtige Regen viel weiter unten wohnt. Hier, ein kleiner Vorschuss. Steck ihn schnell ein, in einer halben Minute kommt der nächste!',
      'Ich eile, sonst regnet es meinetwegen.'),
    felho_vege: {
      who: 'morgo',
      text: 'Heute kam jeder Zug auf die Minute. Jeder! Flöckchen sah auf die Uhr, dann auf den Fahrplan, dann wieder auf die Uhr. Und fing an zu schluchzen.',
      opts: [
        { t: 'Aber warum? Es war doch alles pünktlich!', to: 'felho_vege2', mood: 1 },
        { t: 'Ich hole den Schirm.', to: 'felho_vege2' }
      ]
    },
    felho_vege2: {
      who: 'morgo',
      text: 'Vor Freude! Auch das ist Regen, nur kommt danach ein Regenbogen. Dann schrieb sie einen Sonderzug an, Ziel: „Geheim.“ Ich fragte, wohin er fährt, und sie wurde ganz rosa. Dir schenkt sie ihre Pfeife: Pfeifst du, wartet bestimmt jemand auf dich. Und dreihundertfünfzig Schuppen.',
      opts: [
        { t: 'Dann verpasse ich nie wieder etwas.', to: null, do: once('unnep11', 350, 2) },
        { t: 'Und wohin fahren wir?', to: 'hub', do: once('unnep11', 350, 2) }
      ]
    },
    aj_teendo11: offerNode('teendo11',
      'Vierundzwanzig Wölkchen schmollen, weil jemand mal gesagt hat, es werde trüb. Sie nahmen es persönlich. Am Fuß des Regenbogens gibt es Farbe, die hebt die Laune. Wenn zwölf wieder heiter sind, gilt das als Sonnenschein.',
      'Ich bringe etwas Farbe in ihr Leben.', 'Wer war dieser Jemand, Brummel?', 'Zwölf lächeln schon!'),
    kesz_teendo11: thanksNode(
      'Heiter bis wolkig! Eins ist orange geworden und verkündet, es sei ab jetzt ein Sonnenuntergang. Ich lasse es dabei. Ich habe ja auch dreihundert Jahre lang behauptet, ich stehe gleich auf. Hier ist deine Belohnung!',
      'Ein schöner Sonnenuntergang, finde ich.'),
    aj_borond: offerNode('borond',
      'Flöckchen möchte seit dreihundert Jahren verreisen. Gepackt hat sie schon, aber sie wartet immer, bis alle anderen zu Hause sind. Dabei ist ihr Koffer verloren gegangen. Suchst du ihn? Wenigstens das Gepäck soll zur Ruhe kommen.',
      'Ich finde ihn für sie.', 'In der Zeit wäre sie zu Fuß angekommen.', 'Er steht im Regal, fest zugeschnallt!'),
    kesz_borond: thanksNode(
      'Er ging aus Versehen auf. Sechzig Taschentücher waren drin und ein Badeanzug. Eine Wolke, die sich nach dem Meer sehnt! Ich habe sie in Theklas Bucht eingeladen. Sie kommt, sagt sie, sobald der letzte Zug da ist. Bis dahin warte ich mit, das kann ich gut. Hier, deine Belohnung.',
      'Bessere Reisebegleitung gibt es nicht.'),
    aj_vonatjegy: offerNode('vonatjegy',
      'Auf dem Nebengleis steht ein Zug. Seit dreihundert Jahren fährt er nicht ab, weil ein Fahrgast fehlt, und ohne den gibt Flöckchen kein Signal. Wer es ist, steht auf der goldenen Fahrkarte, aber die ist verschwunden. Der Arme schämt sich bestimmt sehr.',
      'Wir finden heraus, wer es ist.', 'Ich habe da so einen Verdacht.', 'Ich habe die Fahrkarte. Lies mal!'),
    kesz_vonatjegy: thanksNode(
      '„Ein Drache, Fensterplatz.“ Das war ich. …Ich brachte Flöckchen die Karte. Sie lochte sie, pfiff, und der Zug fuhr ab, mit dreihundert Jahren Verspätung. Und Flöckchen hat nicht geweint. Aber einer musste ja. Hier, deine Belohnung.',
      'Gute Reise, Brummel! Ich winke.'),

    // ===== 12: the haunted castle. Lepedő úr, a ghost butler with perfect manners, is afraid of everything =====
    szellem_elso: {
      who: 'morgo',
      text: 'Willkommen im Spukschloss, Schatzmeisterei! Aber leise: Herr Laken, der Butler, ist ein Geist mit tadellosen Manieren und fürchtet sich vor allem. Heute früh sah er in den Spiegel, erblickte niemanden und fiel in Ohnmacht.',
      opts: [
        { t: 'Guten Tag, Herr Laken! Ich räume nur auf.', to: 'szellem_elso2', mood: 1 },
        { t: 'Dir hat man ja schon das Bett gemacht.', to: 'szellem_elso3' }
      ]
    },
    szellem_elso2: meet(12,
      'Hast du gesehen? Er hat sich hinter dem Vorhang verbeugt. Dann hat er sich beim Vorhang entschuldigt. Er freut sich unendlich, dass du da bist, und bittet dich, möglichst nicht zu niesen. Hier, ein kleiner Vorschuss. Bitte nicht klimpern!',
      'Ich fange auf Zehenspitzen an.'),
    szellem_elso3: meet(12,
      'Herr Laken hat mir persönlich das Kissen aufgeschüttelt. Er erschrak vor den Federn und sprang auf den Kronleuchter. Von dort wünschte er Gute Nacht, mit makelloser Verbeugung. So gut wurde ich noch nie bedient. Hier, ein kleiner Vorschuss.',
      'Ich helfe ihm runter, dann lege ich los.'),
    szellem_vege: {
      who: 'morgo',
      text: 'Herr Laken ist allein durchs ganze Schloss gegangen. Ohne Kerze! Dann kam er leichenblass zu mir und meldete ein Problem: Seit heute früh fürchtet er sich vor nichts mehr. Er fürchtet, er ist kaputt.',
      opts: [
        { t: 'Sag ihm, das nennt man Mut!', to: 'szellem_vege2', mood: 1 },
        { t: 'Soll ich mal kurz für ihn spuken?', to: 'szellem_vege2' }
      ]
    },
    szellem_vege2: {
      who: 'morgo',
      text: 'Er beruhigte sich und bügelte eine riesige Tischdecke, für vierzehn Personen. Ich fragte, wen wir erwarten. „Ich fürchte, ich verrate es“, sagte er und ging durch die Wand. Dir schickt er sein Glöckchen: Klingle, und er fürchtet sich für dich. Und dreihundertfünfzig Schuppen.',
      opts: [
        { t: 'Ein höflicheres Geschenk gibt es nicht.', to: null, do: once('unnep12', 350, 2) },
        { t: 'Vierzehn? Und wohin geht es jetzt?', to: 'hub', do: once('unnep12', 350, 2) }
      ]
    },
    aj_teendo12: offerNode('teendo12',
      'Das ist keine Wäsche, Schatzmeisterei, das sind vierundzwanzig kleine Geister. Sie haben sich im Schlaf zerknittert. Zerknittert kann man nicht schweben, nur traurig herumliegen. Am Kessel kannst du das Bügeleisen aufheizen. Zwölf ergeben schon einen hübschen Luftzug.',
      'Ich glätte ihre Sorgenfalten.', 'Du bist morgens auch recht zerknittert.', 'Zwölf schweben schon ganz glatt!'),
    kesz_teendo12: thanksNode(
      'Sie schweben, frisch und mit Bügelfalte! Einer war noch warm, den habe ich mir umgelegt. Er hat gekichert. Herr Laken sah gerührt zu und erschrak nur zweimal vor dem Dampf. Hier ist deine Belohnung!',
      'Ein warmer Geist ist die beste Decke.'),
    aj_kisszellem: offerNode('kisszellem',
      'Das war der kleinste Geist. Er lernt spuken, aber bisher klingt es immer wie eine Frage: „Hu?“ Antwortet dann jemand „Ja, bitte?“, wird er verlegen und versteckt sich. Jetzt hat er sich wieder irgendwo versteckt. Suchst du ihn?',
      'Ich finde ihn und erschrecke mich auch.', 'Hu? Ich meine: Wo?', 'Er schwebt schon im Regal!'),
    kesz_kisszellem: thanksNode(
      'Wir baten ihn, zu zeigen, was er kann. Er schaute sich um, sah die ganze Ordnung, und da rutschte es ihm heraus: „Huuui!“ Perfekt! Herr Laken sprang auf den Kaminsims und klatschte von dort. Hier, deine Belohnung.',
      'Ich bin auch erschrocken. Ehrenwort.'),
    aj_portre: offerNode('portre',
      'Herr Laken hat nur ein einziges Familienbild, denn der Maler gab auf: Die Familie ist durchsichtig, und er selbst zitterte die ganze Zeit. Jetzt ist auch das Bild weg. Dir wagte er es nicht zu sagen. Er bat mich, dich zu bitten. Ich bitte dich sehr.',
      'Das suche ich sehr gern.', 'Durchsichtig? Die durchschaue ich.', 'Es steht schon bei den Porträts.'),
    kesz_portre: thanksNode(
      'Da sind sie alle, etwas verschwommen. Aber wer ist der große Rote da hinten auf dem Sofa? …Das bin ja ich. Ich schlafe. Auf der Rückseite stehen die Namen, neben meinem steht: „Gehört zur Familie. Bitte nicht wecken.“ Hier, deine Belohnung.',
      'Das ist dein bestes Bild, Brummel.'),

    // ===== 13: the sweets factory. Karamella, a round bear, tastes everything before she gives it away =====
    cukor_elso: {
      who: 'morgo',
      text: 'Hmm? Verzeihung, ich habe den Mund voll. Willkommen in der Bonbonfabrik, Schatzmeisterei! Sie gehört Karamella, der Bärin. Sie ist rund wie ein Krapfen und kostet alles als Erste. Auch die Türklinken. Eine schmeckt nach Erdbeere.',
      opts: [
        { t: 'Wie das duftet! Welche Klinke ist es?', to: 'cukor_elso2', mood: 1 },
        { t: 'Du schläfst auf einem Marshmallow?', to: 'cukor_elso3' }
      ]
    },
    cukor_elso2: meet(13,
      'Such sie, sagt Karamella, das gehört zum Rezept! Was die Welt zusammenhält, meint sie, ist, dass jemand gekostet und genickt hat. Vorhin hat sie auch an dir geschnuppert und kräftig genickt. Hier, ein kleiner Vorschuss. Nicht essbar.',
      'Schade. Dann lege ich los.'),
    cukor_elso3: meet(13,
      'Das ist schon mein zweites Bett. Das erste war aus Zuckerwatte und bis zum Morgen spurlos verschwunden. Karamella hat ermittelt und doch eine Spur gefunden. Auf meiner Zunge, in Rosa. Hier, ein kleiner Vorschuss. Klebt etwas.',
      'Ich wasche ihn ab, dann lege ich los.'),
    cukor_vege: {
      who: 'morgo',
      text: 'Karamella hat die ganze Nacht gebacken. Etwas Riesiges, es passt nicht durch die Tür. Und weißt du, was das Seltsamste ist? Sie hat nicht gekostet! Sie saß davor, ihre Nase zitterte, und sie hat keinen Krümel stibitzt.',
      opts: [
        { t: 'Das wird bestimmt etwas sehr Wichtiges.', to: 'cukor_vege2', mood: 1 },
        { t: 'Sollen wir für sie kosten?', to: 'cukor_vege2' }
      ]
    },
    cukor_vege2: {
      who: 'morgo',
      text: 'Ich fragte, für wen sie backt. „Für niemanden!“, sagte sie und steckte mir einen Krapfen in den Mund. Als er unten war, war die Frage weg. Dir schickt sie ihren Lieblingskochlöffel, weil du mit Geschmack aufgeräumt hast. Und dreihundertfünfzig Schuppen. Mit Puderzucker.',
      opts: [
        { t: 'Welche Ehre. Und lecker.', to: null, do: once('unnep13', 350, 2) },
        { t: 'Und wohin geht es jetzt?', to: 'hub', do: once('unnep13', 350, 2) }
      ]
    },
    aj_teendo13: offerNode('teendo13',
      'Vierundzwanzig Bonbons bibbern ohne Verpackung. Gestern lehnte ich mich an eins, und wir blieben bis Mittag zusammen. Nett war es, nur sehr anhänglich. Auf der großen Rolle ist Zellophan. Packst du zwölf ein, passe ich schon zwischen sie.',
      'Jedes bekommt auch eine Schleife.', 'Immerhin war dir nicht langweilig.', 'Zwölf tragen schon Schleife!'),
    kesz_teendo13: thanksNode(
      'Hörst du sie knistern? Immer wenn ich vorbeigehe, zupfen sie ihre Schleifen zurecht. Ich habe das Zellophan auch anprobiert. Karamella meint, ich ginge glatt als Geschenk durch. Hier ist deine Belohnung!',
      'Hoffentlich packt dich keiner aus!'),
    aj_habvero: offerNode('habvero',
      'Karamellas Schneebesen ist so schnell, dass er aus Sahne einmal eine Wolke schlug. Die Wolke flog zum Fenster hinaus und fand eine Stelle bei der Bahn. Ja, das war Flöckchen! Sie lässt immer wieder ausrichten, dass ihr das Geräusch fehlt. Suchst du den Schneebesen?',
      'Dafür rühre ich die ganze Fabrik um.', 'Flöckchen ist also eigentlich essbar?', 'Er ruht schon bei den Schneebesen!'),
    kesz_habvero: thanksNode(
      'Karamella schlug gleich eine Schüssel Sahne, nur des Geräuschs wegen. Wir machten das Fenster auf, damit man es auch oben hört. Eine Minute später fing es an zu regnen. Schatzmeisterei, der Regen war süß! Hier, deine Belohnung.',
      'Flöckchen hat es also gehört.'),
    aj_mezessziv: offerNode('mezessziv',
      'Karamella kostet alles. Nur in ein einziges Lebkuchenherz auf der Welt hat sie nie gebissen. Vor dreihundert Jahren hat sie es für jemanden gebacken und verrät nicht, für wen. Nur, dass es noch nicht abgeholt wurde. Suchst du es?',
      'Ich finde es und beiße nicht hinein.', 'Und du hast es sicher nicht gegessen?', 'Das Herz liegt im Regal, am Stück.'),
    kesz_mezessziv: thanksNode(
      'Kein Krümel fehlt. Und schau, was in Zuckerguss darauf steht: „Für alle, die Brummel wach bekommen.“ Seit dreihundert Jahren liegt es bereit, Schatzmeisterei. Für dich. …Ich weine nicht, das ist Zuckersirup. Hier, die Belohnung auch noch.',
      'Das esse ich ganz bestimmt nicht auf.'),

    // ===== 14: the giant toy shop. Rugó, the jack-in-the-box, cannot whisper; everybody is hiding a birthday =====
    jatek_elso: {
      who: 'morgo',
      text: 'Du hast mich ausgepackt! Ich meine, willkommen im Riesen-Spielzeugladen, Schatzmeisterei! Er gehört Federico, der in einer Schachtel wohnt und nicht flüstern kann. Eben sprang er hoch und schrie: „ES GIBT ÜBERHAUPT KEIN GEHEIMNIS!“ Ich hatte gar nicht gefragt.',
      opts: [
        { t: 'Ist hier alles groß! Oder bin ich geschrumpft?', to: 'jatek_elso2', mood: 1 },
        { t: 'Warum liegst du in einer Geschenkschachtel?', to: 'jatek_elso3' }
      ]
    },
    jatek_elso2: meet(14,
      'Wer spielt, sagt Federico, ist immer genau so groß, wie er gern wäre. Ich bin ein bisschen größer geworden. Es kann auch der Krapfen gewesen sein. Hier, ein kleiner Vorschuss. Sieht aus wie Spielgeld, ist aber echt.',
      'Dann spielen wir jetzt Aufräumen!'),
    jatek_elso3: meet(14,
      'Sie hatte genau meine Größe, und ein Kissen ist auch drin. Federico sagte, ich solle ruhig hierbleiben und nicht hinter das Puppenhaus schauen. Dann pfiff er sehr laut vor sich hin. Komische Bräuche haben die hier. Hier, ein kleiner Vorschuss.',
      'Ich frage nichts. Ich lege los.'),
    jatek_vege: {
      who: 'morgo',
      text: 'Komm näher, Schatzmeisterei! Alles ist an seinem Platz, und trotzdem tut sich etwas. Es ist so still, als würden zwölf Leute gleichzeitig die Luft anhalten. Und aus Federicos Schachtel rief jemand: „HIER IST NIEMAND!“',
      opts: [
        { t: 'Sehen wir zusammen nach!', to: 'jatek_vege2', mood: 1 },
        { t: 'Bestimmt nur der Wind.', to: 'jatek_vege2' }
      ]
    },
    jatek_vege2: {
      who: 'morgo',
      text: '„ÜBERRASCHUNG!“ Federico sprang als Erster hoch, lange vor „drei“. Dann kamen alle hinter dem Puppenhaus hervor: Thekla, Brösel, Rosalie, Dieter, Berta, Flöckchen, Karamella. Herr Laken erschrak vor sich selbst. Am Fenster zwinkerte Walter, und ein Busch klatschte.',
      opts: [
        { t: 'Alles Gute zum Geburtstag, Brummel!', to: 'jatek_vege3', mood: 1 },
        { t: 'Na, ahnst du schon, was heute ist?', to: 'jatek_vege3' }
      ]
    },
    jatek_vege3: {
      who: 'morgo',
      text: 'Mein Geburtstag. Dreihundertmal habe ich ihn verschlafen. Und jedes Mal kam jemand, aß ein Stück Torte, ganz leise, und deckte mich zu. Die sechs Postkarten waren nur dazu da, dass ich beim Vorbereiten nicht im Weg liege. Wusstest du davon, Schatzmeisterei?',
      opts: [
        { t: 'Kein Wort. Ehrenwort!', to: 'jatek_vege4' },
        { t: 'Federico hat es geflüstert. Alle haben es gehört.', to: 'jatek_vege4' }
      ]
    },
    jatek_vege4: {
      who: 'morgo',
      text: 'Dann sprach Walter seinen Satz zu Ende. Ich dachte ja, er meint, alles sei gut. Dabei war das nur der Anfang: „Al-les Gu-te zum Ge-burts-tag, Brum-mel!“ Auf der Torte brannten tausenddreihundert Kerzen. Ich blies alle in einem Zug aus. Und den Vorhang.',
      opts: [
        { t: 'Der zählt nicht. Was hast du dir gewünscht?', to: 'jatek_vege5', mood: 1 },
        { t: 'Gut gemacht! Nächstes Mal ohne Feuer.', to: 'jatek_vege5' }
      ]
    },
    jatek_vege5: {
      who: 'morgo',
      text: 'Ich wollte mir etwas wünschen, das mir fehlt. Ich suchte und suchte und fand nichts. Dann fragten sie, wann du Geburtstag hast, und ich wusste es nicht. Also habe ich meinen mit dir geteilt. Dieser Tag gehört ab jetzt auch dir. Er ist groß genug für uns zwei.',
      opts: [
        { t: 'Das ist mein schönstes Geschenk überhaupt.', to: 'jatek_vege6', mood: 1 },
        { t: 'Teilen wir die Torte auch?', to: 'jatek_vege6' }
      ]
    },
    jatek_vege6: {
      who: 'morgo',
      text: 'Dann öffneten wir Bertas Schachtel. Darin lag eine Karte, die sie noch keinem gezeigt hat. Alle Wege der Welt sind drauf, und alle führen zur Schatzkammer. Berta sah mich an und sagte: „Heim.“ Sie hat es gesagt! Herr Laken fiel in Ohnmacht, aber sehr höflich.',
      opts: [
        { t: 'Gehen wir jetzt nach Hause?', to: 'jatek_vege7' },
        { t: 'Ich lasse Walters Blase platzen.', to: 'jatek_vege7' }
      ]
    },
    jatek_vege7: {
      who: 'morgo',
      text: 'Heim können wir auch morgen früh. Noch wird getanzt, und Walters Lachen ist auch noch nicht zu Ende. Aber nimm das hier: fünfhundert Schuppen mit Schleife und einen Schlüssel, den zwölften. Nicht für ein Ferienhaus, für die Schatzkammer. Morgen bringe ich dir den Kakao. Falls ich aufwache.',
      opts: [
        { t: 'Wenn nicht, wecke ich dich.', to: null, mood: 1, do: once('unnep14', 500, 3) },
        { t: 'Tanzen wir, Brummel! Sitzen gilt auch.', to: null, do: once('unnep14', 500, 3) }
      ]
    },
    aj_teendo14: offerNode('teendo14',
      'Vierundzwanzig Spielzeugmäuse sind abgelaufen und umgefallen. Ich finde das nicht schlimm, aber Federico sagt, das Flitzen tut ihnen gut. Die Aufziehschlüssel sind im Schlüsselkasten. Und mich zieh bitte nicht auf!',
      'Ich ziehe nur die Mäuse auf.', 'Wie groß wäre der Schlüssel für dich?', 'Zwölf flitzen schon!'),
    kesz_teendo14: thanksNode(
      'Sie flitzen im Kreis, und man sieht, dass sie es eilig haben! Ich fragte eine, wohin sie will. „Sag ich dir gleich!“, rief sie und sauste davon. Seitdem kam sie sechzehnmal zurück, um sich zu entschuldigen. Hier ist deine Belohnung!',
      'Das Zusehen hat dich müde gemacht, was?'),
    aj_kisocs: offerNode('kisocs',
      'Federico hat diktiert. „FINDE MEINEN BRUDER!“ Der Kleine wohnt auch in einer Schachtel, ist aber noch nie herausgesprungen, er wartet auf den richtigen Moment. Und Federico schnappt ihm alle weg. Suchst du ihn? Vorsicht, er ist schüchtern.',
      'Ich finde ihn und warte mit ihm.', 'Das hat man bis in die Wüste gehört.', 'Er sitzt schon bei den Handpuppen!'),
    kesz_kisocs: thanksNode(
      'Wir saßen vor dem Regal, ganz still. Auf einmal ging die Schachtel auf, und er schaute heraus. Langsam, leise, genau im richtigen Moment. Federico war so gerührt, dass er das Hochspringen vergaß. Eine ganze Minute! Dann fiel es ihm wieder ein. Hier, deine Belohnung.',
      'Auf manche Momente lohnt es sich zu warten.'),
    aj_kirakos: offerNode('kirakos',
      'Hier gibt es ein Puzzle, das noch keiner fertig bekommen hat, weil ein Teil fehlt. Federico weiß, was darauf ist, aber als er es sagen wollte, klappte jemand schnell seine Schachtel zu. Ich platze vor Neugier. Suchst du es?',
      'Ich finde es, und wir legen es.', 'Zugeklappt? Interessant. Warum wohl?', 'Es liegt im Regal, fast vollständig.'),
    kesz_kirakos: thanksNode(
      'Wir sind alle drauf, rund um eine große Torte! Ein einziges Teil fehlt, genau neben mir. Federico sprang hoch: „DA GEHÖRT DIE SCHATZMEISTEREI HIN!“ Es hat wirklich deine Form. Hier, deine Belohnung. Was feiern wir da wohl so groß?',
      'Ich habe nicht die leiseste Ahnung, Brummel.')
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
