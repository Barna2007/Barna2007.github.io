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
        const say = c.part === 3 ? (c.tidy ? 'Jeder Stern ist an seinem Platz, jeder Kuchen im Regal. Wenn ich jetzt nieste, flögen sie vielleicht bis zum Mond. Mache ich aber nicht.'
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
        { t: 'Was macht ein Heißluftballon im Garten?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy }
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
        { t: 'Erwartest du einen Brief?', to: 'aj_level', if: offer('level') }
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
        { t: 'Du hast Post.', to: 'kesz_level', if: ready('level'), do: handIn('level') }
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
      text: c => (c.part === 3 ? 'Ich bin nach oben gezogen! Die Höhe macht mir nichts, ich hänge ja kopfüber: Für mich ist das der Keller. Meine Preise sind astronomisch, passen aber alle in deine Tasche. Was darf es sein?'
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
