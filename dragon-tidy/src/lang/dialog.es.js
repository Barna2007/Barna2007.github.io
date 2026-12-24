L.loading('es');
// Sárkányrend – conversations with Morgó (dragon) and Bogyó (bat merchant).
// Plain data + tiny helpers; no DOM, no THREE. The engine supplies ctx (see CONTRACT2 / dialog brief).
// Option order is part of the save format (once-options are stored by index): append, never reorder.
(function () {
  'use strict';

  // ---------- quests ----------
  const quests = {
    csesze: {
      title: 'La taza de la Abuela Giganta, a su sitio',
      hint: 'Encuentra la taza gigante y ponla en el estante de Copas.',
      done: c => c.placed('orias_csesze')
    },
    erme: {
      title: 'Cuarenta por ciento de monedas en los cofres',
      hint: 'Lleva las monedas al cofre de su color hasta llegar al 40%.',
      done: c => c.pct >= 40
    },
    koszive: {
      title: 'El corazón de Gruñón, al estante',
      hint: 'Encuentra el Corazón de Repuesto de Gruñón y ponlo en el estante de Gemas.',
      done: c => c.placed('morgo_koszive')
    },
    bolt: {
      title: 'Cómprale algo a Baya',
      hint: 'Gasta al menos una escama en el puesto de Baya.',
      done: c => c.spent > 0
    },
    konyvek: {
      title: 'Biblioteca completa',
      hint: 'Pon los seis libros en el estante de Libros.',
      done: c => c.shelfDone(2)
    },
    takaro: {
      title: 'Tras la pista de la manta del huevo',
      hint: 'Coloca 25 reliquias en su sitio: la manta está en algún rincón, debajo del montón.',
      done: c => c.relics >= 25
    },
    // the glass garden
    locsol: {
      part: 2, title: 'Doce flores con sed',
      hint: 'Llena la regadera en la fuente y riega doce flores.',
      done: c => c.part === 2 && c.chores >= 12
    },
    kanna: {
      part: 2, title: 'La Tetera dormilona, a su estante',
      hint: 'Encuentra la Tetera dormilona y ponla en el estante de las Teteras.',
      done: c => c.placedHere('alvo_kanna')
    },
    disz: {
      part: 2, title: 'Algo bonito para el jardín',
      hint: 'Compra un adorno de jardín en la tienda y déjalo puesto.',
      done: c => c.part === 2 && c.decor > 0
    },
    szarka: {
      part: 2, title: 'Espanta a la urraca dos veces',
      hint: 'Cuando se pose la urraca, acércate y atrápala antes de que se lleve el botín.',
      done: c => c.birds >= 2
    },
    flotta: {
      part: 2, title: 'El Capitán Pato y su barco',
      hint: 'El Capitán Pato va en el estante de los Juguetes; el barco de papel, en el de los Barcos.',
      done: c => c.placedHere('kacsa_kapitany') && c.placedHere('papirhajo')
    },
    tojasok: {
      part: 2, title: 'Un estante de huevos completo',
      hint: 'Pon los seis huevos en el estante de los Huevos.',
      done: c => c.part === 2 && c.shelfHere(4)
    },
    // the star tower
    csillagok: {
      part: 3, title: 'Despierta doce estrellas',
      hint: 'Recoge polvo de estrellas en el gran telescopio y enciende doce estrellas.',
      done: c => c.part === 3 && c.chores >= 12
    },
    parna: {
      part: 3, title: 'El cojín favorito de Gruñón',
      hint: 'Encuentra el cojín de Gruñón y ponlo en el estante de los Cojines.',
      done: c => c.placedHere('sarkany_parna')
    },
    torta: {
      part: 3, title: 'El cumpleaños olvidado',
      hint: 'Encuentra la tarta de cumpleaños y ponla en el estante de los Pasteles.',
      done: c => c.placedHere('szuletesnapi_torta')
    },
    level: {
      part: 3, title: 'La carta de hace trescientos años',
      hint: 'Encuentra el buzón que todavía guarda una carta y ponlo en el estante de los Buzones.',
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
      { t: 'Esta vez paso.', to: 'megbizasok' }
    ]
  });
  const thanksNode = (text, a) => ({
    who: 'morgo', text, opts: [
      { t: a, to: 'hub', mood: 1 },
      { t: 'Sigo con lo mío.', to: null }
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
      : { t, to: 'tal_rossz' })).concat({ t: 'Déjame pensarlo un poco más.', to: 'hub' })
  });

  const nodes = {
    // ===== Morgó: first meeting =====
    elso: {
      who: 'morgo',
      text: 'Hrrr… ¿quién anda ahí? Si vienes a robar, la salida está detrás de ti. Si traes la factura, no estoy en casa. Y si eres la nueva tesorería, de puntillas, por favor. Estoy ocupadísimo no haciendo nada.',
      opts: [
        { t: 'Soy la nueva tesorería. ¡Qué alegría estar aquí!', to: 'elso_kedves', mood: 1 },
        { t: '¿Esto es un tesoro o es que volcó un carro?', to: 'elso_pimasz', mood: -1 },
        { t: 'Vengo por el trabajo. ¿Cuánto se paga?', to: 'elso_uzlet' },
        { t: 'Tú duerme, ya volveré.', to: null }
      ]
    },
    elso_kedves: {
      who: 'morgo',
      text: '¡Qué modales! Soy Gruñón, señor de esta sala, su joya y su mueble más grande. Hacía trescientos años que nadie me saludaba tan bien. Ni tan mal, la verdad.',
      opts: [
        { t: '¿Y qué tengo que hacer?', to: 'elso_kozos' },
        { t: 'Entonces ya iba siendo hora.', to: 'elso_kozos' }
      ]
    },
    elso_pimasz: {
      who: 'morgo',
      text: '¡Un carro volcado! Para que lo sepas, aquí rige un orden estricto: cada cosa está donde cayó. Soy Gruñón, y admiro mucho la valentía. Después de comer. Antes de comer, algo menos.',
      opts: [
        { t: 'Pues seguiré con el descaro tras el postre. ¿Qué hago?', to: 'elso_kozos' },
        { t: 'Perdón, se me escapó. ¿En qué te ayudo?', to: 'elso_kozos', mood: 1 }
      ]
    },
    elso_uzlet: {
      who: 'morgo',
      text: 'Directo al grano, así me gusta. Soy Gruñón, y quien paga aquí. Pago en escamas: a mí se me caen y a ti te caen del cielo. Cobras por cada trasto guardado, y la mercancía es siempre fresca.',
      opts: [
        { t: 'Trato hecho. ¿Por dónde empiezo?', to: 'elso_kozos' },
        { t: '¿Escamas de muda? He visto sueldos peores.', to: 'elso_kozos' }
      ]
    },
    elso_kozos: {
      who: 'morgo',
      text: 'Es fácil: cada moneda, al cofre de su color; cada reliquia, a su estante. Yo superviso. Con los ojos cerrados, que así me concentro. Toma, veinte escamas de anticipo. Cuidado, aún están calientes.',
      opts: [
        { t: '¡Gracias, manos a la obra!', to: null, do: once('morgo_ismer', 20) },
        { t: 'Antes quería preguntarte algo.', to: 'hub', do: once('morgo_ismer', 20) }
      ]
    },

    // ===== Morgó: hub =====
    hub: {
      who: 'morgo',
      text: c => {
        const say = c.part === 3 ? (c.tidy ? 'Cada estrella en su sitio, cada pastel en su estante. Si ahora estornudara, igual llegaban a la Luna. Pero no lo haré.'
          : c.herePct >= 75 ? 'Anoche conté las estrellas. Me desperté en la once. Es mi récord personal.'
          : c.herePct >= 50 ? '¡El gran juego de planetas vuelve a girar! Creí que se había roto. Resulta que lo frenaba uno de mis calcetines.'
          : c.herePct >= 25 ? 'Aquí arriba hay tanto silencio que se oye cómo se saludan las nubes.'
          : '¡Chis! Las estrellas duermen. Yo también lo intento, pero alguien no para de tintinear. Ah, ¿eres tú? Entonces sigue, sigue.')
          : c.part === 2 ? (c.tidy ? '¡Mira este jardín! Durante trescientos años creí que la fuente era solo un charco muy nervioso.'
          : c.herePct >= 75 ? 'Ayer se me posó una mariposa en la nariz. No estornudé. Es mi mayor logro en trescientos años.'
          : c.herePct >= 50 ? '¡Se vuelve a oír la fuente! Antes chapoteaba como quien cuenta dinero.'
          : c.herePct >= 25 ? 'Debajo de una de las palmeras ha aparecido otra palmera. Las dos se han sorprendido mucho.'
          : '¡Oh, hace sol! Solo me he tumbado cinco minutos. Avísame la semana que viene, cuando hayan pasado.')
          : c.won ? '¡Estoy despierto! ¡Y es por la mañana! Hasta salí a pasear: ida y también vuelta. No pisé nada. ¿Qué te parece, Tesorería?'
          : c.pct >= 95 ? 'Ya solo faltan un par de tintineos. ¡Mira, tengo un ojo abierto del todo! Bueno, a medias. Pero esa mitad está muy alerta.'
          : c.pct >= 75 ? '¡Oye, Tesorería, aquí hay eco! Antes se lo tragaba el montón. Lo saludé y me devolvió el saludo. Una voz cultísima.'
          : c.pct >= 50 ? 'Hay medio orden. O medio desorden, depende de qué ojo abra. Hoy abrí el optimista.'
          : c.pct >= 25 ? 'Figúrate, me di la vuelta en sueños y no se me clavó ni un solo cetro. Fue raro. Casi lo eché de menos.'
          : c.pct >= 10 ? 'En un rincón ya se ve el suelo. Ni me acordaba de que teníamos suelo. Es bastante mono.'
          : 'Hrrr… ¿eres tú, Tesorería? Algo hizo ruido. Espero que fueras tú, y no otra vez mi rodilla izquierda.';
        const tail = c.mood >= 8 ? ' Acércate, que a ti te cedo hasta mi lado calentito.'
          : c.mood <= 2 ? ' A ver, ¿qué quieres? Sé breve y, a poder ser, amable.'
          : c.part === 3 ? ' ¿En qué puedo ayudarte? Con un susurro basta.'
          : c.part === 2 ? ' ¿En qué puedo ayudarte? De este rincón soleado no me levanto.'
          : c.won ? ' ¿En qué puedo ayudarte? Incluso de pie.'
          : ' ¿En qué puedo ayudarte así, sin levantarme?';
        return say + tail;
      },
      opts: [
        { t: '¿Tienes algún encargo para mí?', to: 'megbizasok' },
        { t: '¡Cuéntame algo de ti!', to: 'temak' },
        { t: '¡Hablemos de tus tesoros!', to: 'kincsek' },
        { t: 'Quiero un acertijo, o un buen consejo.', to: 'talanyok' },
        { t: 'Me voy. ¡Dulces sueños!', to: null },
        { t: '¿Qué hay detrás de la puerta?', to: 'k_ajto', if: c => c.part === 1 && c.exists && c.won },
        { t: '¿Qué hace un globo aerostático en el jardín?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy }
      ]
    },

    // ===== Morgó: errands =====
    megbizasok: {
      who: 'morgo',
      text: c => {
        const a = activeIds(c);
        if (a.length) return 'Veamos qué tienes pendiente: ' + a.map(id => '«' + quests[id].title + '»').join(', ') + '. No te meto prisa. Yo no le meto prisa a nadie.';
        if (offered(c).length) return '¿Encargos? Alguno hay. Hasta hice una lista, pero me dormí encima y se me pegó a la cara. Espera, que ya la leo.';
        return 'Se me acabaron los encargos: lo has hecho todo. Ya solo te queda dejar que te dé las gracias de vez en cuando.';
      },
      opts: [
        { t: '¿Qué es eso de la taza en la lista?', to: 'aj_csesze', if: offer('csesze') },
        { t: '¿Qué pasa con las monedas?', to: 'aj_erme', if: offer('erme') },
        { t: '¿Qué significa «corazón, urgente»?', to: 'aj_koszive', if: offer('koszive') },
        { t: '¿Por qué está apuntado el nombre de Baya?', to: 'aj_bolt', if: offer('bolt') },
        { t: '¿Qué les pasó a tus libros?', to: 'aj_konyvek', if: offer('konyvek') },
        { t: '¡Ya terminé una cosa!', to: 'beadas', if: c => activeIds(c).some(id => isReady(c, id)) },
        { t: 'Hablemos de otra cosa.', to: 'hub' },
        { t: 'Me voy, tengo tarea.', to: null },
        { t: '¿Por qué están cabizbajas las flores?', to: 'aj_locsol', if: offer('locsol') },
        { t: '¿Quién es esa Tetera dormilona?', to: 'aj_kanna', if: offer('kanna') },
        { t: '¿No es ya bastante bonito el jardín?', to: 'aj_disz', if: offer('disz') },
        { t: '¿Por qué hay una pluma pegada a la lista?', to: 'aj_szarka', if: offer('szarka') },
        { t: '¿De qué flota hablas aquí?', to: 'aj_flotta', if: offer('flotta') },
        { t: '¿Qué les pasa a los huevos?', to: 'aj_tojasok', if: offer('tojasok') },
        { t: '¿Por qué no brillan las estrellas?', to: 'aj_csillagok', if: offer('csillagok') },
        { t: '¿Qué te falta debajo de la cabeza?', to: 'aj_parna', if: offer('parna') },
        { t: '¿Qué es esta fecha, subrayada tres veces?', to: 'aj_torta', if: offer('torta') },
        { t: '¿Esperas alguna carta?', to: 'aj_level', if: offer('level') }
      ]
    },
    beadas: {
      who: 'morgo',
      text: ['¿Ya? Yo todavía voy por el principio de la lista. ¡A ver, cuenta!', '¿Terminaste? Espera, esto quiero oírlo sentado. …Bueno, tumbado también sirve.'],
      opts: [
        { t: 'La taza ya está entre las copas.', to: 'kesz_csesze', if: ready('csesze'), do: handIn('csesze') },
        { t: 'El cuarenta por ciento de las monedas está en los cofres.', to: 'kesz_erme', if: ready('erme'), do: handIn('erme') },
        { t: 'Tu corazón ya ronronea en su estante.', to: 'kesz_koszive', if: ready('koszive'), do: handIn('koszive') },
        { t: 'Le compré algo a Baya.', to: 'kesz_bolt', if: ready('bolt'), do: handIn('bolt') },
        { t: 'Los seis libros están en su sitio.', to: 'kesz_konyvek', if: ready('konyvek'), do: handIn('konyvek') },
        { t: 'Encontré tu manta.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Te lo cuento luego.', to: 'hub' },
        { t: 'Doce flores han florecido.', to: 'kesz_locsol', if: ready('locsol'), do: handIn('locsol') },
        { t: 'Tu tetera dormita en el estante.', to: 'kesz_kanna', if: ready('kanna'), do: handIn('kanna') },
        { t: 'El jardín tiene un adorno nuevo.', to: 'kesz_disz', if: ready('disz'), do: handIn('disz') },
        { t: 'La urraca se fue dos veces con el pico vacío.', to: 'kesz_szarka', if: ready('szarka'), do: handIn('szarka') },
        { t: 'El capitán y su barco están en puerto.', to: 'kesz_flotta', if: ready('flotta'), do: handIn('flotta') },
        { t: 'Los seis huevos ya están en el estante.', to: 'kesz_tojasok', if: ready('tojasok'), do: handIn('tojasok') },
        { t: 'Doce estrellas han despertado.', to: 'kesz_csillagok', if: ready('csillagok'), do: handIn('csillagok') },
        { t: 'Ha aparecido tu cojín.', to: 'kesz_parna', if: ready('parna'), do: handIn('parna') },
        { t: 'He encontrado la tarta.', to: 'kesz_torta', if: ready('torta'), do: handIn('torta') },
        { t: 'Tienes una carta.', to: 'kesz_level', if: ready('level'), do: handIn('level') }
      ]
    },
    elfogadva: {
      who: 'morgo',
      text: ['Sabía que podía contar contigo. Mientras tanto, yo también trabajo: mantengo la oreja alerta. Sobre todo la izquierda.',
        '¡Estupendo! Lo tacho de la lista. Bueno, ya lo tacharás tú. Yo no tengo pluma, solo garras.',
        'Gracias. Si te atascas, ¡despiértame! Si no te atascas, mejor no.'],
      opts: [
        { t: 'Tengo otra pregunta.', to: 'hub' },
        { t: 'Voy para allá.', to: null }
      ]
    },
    aj_csesze: offerNode('csesze',
      'Una vez vino a tomar el té una abuela giganta. Se dejó la taza y le prometí cuidarla. La busco desde entonces, casi siempre tumbado. ¿La pondrías otra vez entre las copas?',
      'La buscaré con mucho gusto.', '¿Buscar tumbado? Mejor me encargo yo.', '¡Pero si ya está en el estante!'),
    kesz_csesze: thanksNode(
      '¡Ahí está! ¡Y con sus dos terrones de azúcar! ¿Ves? Así se cuidan las cosas: sin tocarlas. Toma unas escamas y, de propina, un poco de saber. La abuela te daría un beso en la frente.',
      'Bonita taza. Me alegra que apareciera.'),
    aj_erme: offerNode('erme',
      'Esas monedas deberían llevar siglos recogidas. No pido la perfección, con un cuarenta por ciento me basta. Yo he funcionado toda la vida al cuarenta por ciento, ¡y mírame!',
      'Tendrás tu cuarenta por ciento.', 'Te miro y casi que apunto al cincuenta.', '¿Cuarenta? ¡Eso ya lo dejé atrás!'),
    kesz_erme: thanksNode(
      '¡Cuarenta por ciento! El hueco que dejó el oro bajo mi panza está fresquito. Qué gusto. Como el otro lado de la almohada. Aquí tienes tu recompensa, ganada con honradez.',
      '¡Date la vuelta y disfrútalo!'),
    aj_koszive: offerNode('koszive',
      'Tengo un corazón de piedra de repuesto. Un día se agrietó, me lo quité, lo dejé por ahí… ya sabes cómo es esta casa. Si lo encuentras, ponlo con las gemas. Con cuidado. Ronronea.',
      'Lo trataré con cariño.', 'O sea, que has perdido el corazón. Entiendo.', '¡Ya está ronroneando en el estante!'),
    kesz_koszive: thanksNode(
      '¿Lo oyes? Ronronea. Creía que solo sonaba cuando lo pisaba. Al parecer, solo necesitaba un sitio propio. …No lloro, es el humo de la vela. ¡Toma tus escamas y no mires!',
      'Sí que echa humo esa vela, sí.'),
    aj_bolt: offerNode('bolt',
      'Baya es un murciélago decente, pero si nadie le compra nada, se pasa la noche suspirando. Boca abajo y directo a mi oreja. Cómprale algo, lo que sea, ¡por mi descanso nocturno!',
      'Bien, le compraré algo.', 'O sea, yo gasto para que tú duermas. Vale.', '¡Pero si ya le compré algo!'),
    kesz_bolt: thanksNode(
      '¡Así que por eso ya no suspira! Ahora tararea. Es peor, pero la intención era noble, así que la recompensa es tuya. ¿No vendería tapones para los oídos, por casualidad?',
      'La próxima vez le pregunto.'),
    aj_konyvek: offerNode('konyvek',
      'Mis libros se han descarriado. Uno muerde, otro habla y el tercero está prohibido abrirlo, así que todo el mundo lo abre. ¡Llévalos de vuelta a su estante, a los seis!',
      'Yo reúno el rebaño.', '¿Muerde? Entonces quiero guantes.', '¡Los seis ya están en su sitio!'),
    kesz_konyvek: thanksNode(
      '¡Los seis, y encima de pie! Desde hoy leeré todas las noches. Nunca he pasado de la primera frase, pero seis libros ya son seis frases. Te has ganado la recompensa.',
      'Si quieres, te leo yo la segunda frase.'),

    // ===== Morgó: about himself =====
    temak: {
      who: 'morgo',
      text: ['¿De mí? Mi tema favorito. Ponte a gusto, yo llevo trescientos años puesto.',
        '¡Pregunta sin miedo! Si me duermo a la mitad, no es mala educación: es una pausa dramática.'],
      opts: [
        { t: '¿Por qué no ordenaste en trescientos años?', to: 'miert1' },
        { t: '¿Cómo eras de pequeño?', to: 'gyerek1' },
        { t: '¿Hay algo que te dé miedo?', to: 'moly1', if: c => !c.finished('takaro') },
        { t: '¿Qué tal las polillas?', to: 'moly_utan', if: c => c.finished('takaro') },
        { t: '¿Qué es esa manta que mencionaste?', to: 'takaro1', if: c => c.flag('takaro_sejt') && blanketOpen(c) },
        { t: 'Encontré tu manta.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Hablemos de otra cosa.', to: 'hub' }
      ]
    },
    miert1: {
      who: 'morgo',
      text: '¡Si lo tenía planeado! El primer siglo esperé el momento adecuado. El segundo, la escoba adecuada. El tercero ya temía que llegaran los dos a la vez.',
      opts: [
        { t: 'Me suena. A mí me pasa igual.', to: 'miert2', mood: 1 },
        { t: 'Eso son tres excusas, no un motivo.', to: 'miert2' },
        { t: 'Entiendo. Quería preguntarte otra cosa.', to: 'temak' }
      ]
    },
    miert2: {
      who: 'morgo',
      text: 'Está bien. Una vez me puse en serio. Levanté una copa, debajo había una carta, en la carta un recuerdo, y ahí me quedé hasta la noche. Ordenar es peligroso: al final uno descubre cosas. Hasta un dragón.',
      opts: [
        { t: '¿Qué cosas, por ejemplo?', to: 'miert3', do: set('takaro_sejt') },
        { t: '¡La próxima vez agarra antes la escoba!', to: 'temak' },
        { t: 'Qué bonito. Gracias por contármelo.', to: 'temak', mood: 1 }
      ]
    },
    miert3: {
      who: 'morgo',
      text: c => (c.finished('takaro')
        ? 'Antes te habría dicho: que algo falta. Hoy sé que también puedes descubrir que algo sigue ahí. Me equivoqué por poco. Unos trescientos años.'
        : 'Por ejemplo, que algo falta. Mientras todo sea un solo montón, en el fondo puede haber cualquier cosa. Una manta, por decir algo. …Nada, nada, hablo en sueños.'),
      opts: [
        { t: 'Si quieres hablar de ello, aquí estoy.', to: 'temak', mood: 1 },
        { t: 'Quería preguntarte otra cosa.', to: 'temak' },
        { t: 'Te dejo descansar.', to: null }
      ]
    },
    gyerek1: {
      who: 'morgo',
      text: 'Era pequeño y redondo. Mi primer fuego fue un estornudo y se llevó por delante la cortina favorita de mi madre. Me dijo: ¡muy bien! Y luego me dijo: la próxima, hacia fuera.',
      opts: [
        { t: 'Qué tierno que primero te felicitara.', to: 'gyerek2', mood: 1 },
        { t: '¿Y tu segundo fuego?', to: 'gyerek2' },
        { t: 'Quería preguntarte otra cosa.', to: 'temak' }
      ]
    },
    gyerek2: {
      who: 'morgo',
      text: 'Con el segundo ya tostamos pan. De noche, mi madre no me contaba ovejas, sino monedas: una de oro, dos de oro… A la tercera ya estaba dormido. Por eso aún no sé cuántas tengo.',
      opts: [
        { t: 'Cuando acabe, las contamos juntos.', to: 'gyerek3', mood: 1, do: set('takaro_sejt') },
        { t: '¿Sabes contar hasta tres? Eso explica mucho.', to: 'gyerek3', mood: -1, do: set('takaro_sejt') },
        { t: 'Quería preguntarte otra cosa.', to: 'temak' }
      ]
    },
    gyerek3: {
      who: 'morgo',
      text: c => 'En mi familia, cada huevo recibía una manta. Mi madre tejió la mía y me la ató al cascarón para que no pasara frío ahí dentro. Era verde, torcida y corta por todas partes. ' +
        (c.finished('takaro') ? 'Ahora la tengo aquí al lado. Sigue siendo corta.' : 'Pero dejémoslo. Fue hace mucho.'),
      opts: [
        { t: '¿Qué fue de la manta?', to: 'takaro1', if: blanketOpen },
        { t: 'Qué bonita costumbre.', to: 'temak', mood: 1 },
        { t: 'Te dejo con tus recuerdos.', to: null }
      ]
    },
    moly1: {
      who: 'morgo',
      text: '¿Miedo? ¿Yo? ¡Me he bañado en lava y he mirado mal a caballeros! No temo a nada. …No habrás visto polillas por aquí, ¿verdad? Pequeñas, grises, y llegan calladitas, como las malas noticias.',
      opts: [
        { t: '¿Un dragón que teme a las polillas?', to: 'moly2', do: set('takaro_sejt') },
        { t: 'Si viene alguna, le pediré que no moleste.', to: 'moly2', mood: 1, do: set('takaro_sejt') },
        { t: 'Quería preguntarte otra cosa.', to: 'temak' }
      ]
    },
    moly2: {
      who: 'morgo',
      text: '¡No es miedo, es prudencia! Las polillas comen lana. Si yo tuviera por ahí algo tejido, algo muy pequeñito, haría bien en preocuparme. Pero no lo tengo. O no lo sé. Y eso es lo peor.',
      opts: [
        { t: '¿Algo tejido? ¿Como qué?', to: 'takaro1', if: blanketOpen },
        { t: 'Entiendo. No pregunto más.', to: 'temak', mood: 1 },
        { t: 'Hablemos de algo más alegre.', to: 'hub' }
      ]
    },
    moly_utan: {
      who: 'morgo',
      text: 'Pelusa y su familia bailan de noche alrededor de la vela, y yo les marco el compás con la cola. Dos veces casi aplasto a alguien, así que ahora lo marco solo con el pensamiento.',
      opts: [
        { t: '¿Ves? Valió la pena ordenar.', to: 'temak', mood: 1 },
        { t: '¿Y qué tal la manta?', to: 'takaro_meg4' },
        { t: 'Hablemos de otra cosa.', to: 'hub' }
      ]
    },

    // ===== Morgó: the egg blanket =====
    takaro1: {
      who: 'morgo',
      text: 'Mi manta del huevo. La tejió mi madre. Fue lo último que vi doblado en esta sala. Luego llegó un saco de oro, y después otro, y de pronto ya no estaba en ninguna parte.',
      opts: [
        { t: '¿Por eso no te atrevías a ordenar?', to: 'takaro2' },
        { t: 'Bah, es solo una manta.', to: 'takaro2', mood: -1 },
        { t: 'No hace falta hablar de esto ahora.', to: 'temak' }
      ]
    },
    takaro2: {
      who: 'morgo',
      text: 'Mientras no la busque, está en algún sitio. Si la busco, puede que resulte que las polillas se la comieron hace siglos. Así que decidí consultarlo con la almohada. Trescientos años. Qué tontería, ¿no?',
      opts: [
        { t: 'No es ninguna tontería.', to: 'takaro3', mood: 1 },
        { t: 'Un poquito sí. Pero te ayudo a buscarla.', to: 'takaro3' },
        { t: '¡Consultémoslo una noche más!', to: 'temak' }
      ]
    },
    takaro3: {
      who: 'morgo',
      text: '¿La buscarías? Estará en lo más hondo, bajo las reliquias. Cuando haya veinticinco en los estantes, seguro que asoma. Y si solo queda la mitad… tráemela igual, ¿sí?',
      opts: [
        { t: 'La encontraré. Te lo prometo.', to: 'elfogadva', if: c => !quests.takaro.done(c), do: accept('takaro') },
        { t: 'Espera… ¿no será esto de aquí?', to: 'takaro_meg1', if: c => quests.takaro.done(c), do: accept('takaro') },
        { t: 'Tengo que pensarlo.', to: 'temak' }
      ]
    },
    takaro_meg1: {
      who: 'morgo',
      text: '…¡Acércala! Verde. Torcida. Corta por todas partes. ¡Es ella! Pero espera, tenía agujeros; uno se lo hice yo mismo de un estornudo. ¿Dónde están los agujeros?',
      opts: [
        { t: '¡Mira bien! Alguien los ha remendado.', to: 'takaro_meg2' },
        { t: 'Los cosieron con hilo plateado, puntada a puntada.', to: 'takaro_meg2' }
      ]
    },
    takaro_meg2: {
      who: 'morgo',
      text: 'Esto es seda. ¡Seda de polilla! Trescientos años temiéndolas, y ellas ahí abajo, a oscuras, remendando mi manta. Hilo a hilo. Y yo sin haberme presentado siquiera.',
      opts: [
        { t: 'Aún estás a tiempo. ¡Encendámosles una vela!', to: 'takaro_meg3', mood: 1, do: handIn('takaro') },
        { t: 'Y hasta aquí el gran enemigo.', to: 'takaro_meg3', do: handIn('takaro') }
      ]
    },
    takaro_meg3: {
      who: 'morgo',
      text: '¡Una vela, sí, la más bonita! A la polilla más pequeña la llamaré Pelusa, es la que se me posa en la nariz. La recompensa es tuya, Tesorería. La manta es mía. No se admiten cambios.',
      opts: [
        { t: '¿Te arropo con ella?', to: 'takaro_meg4', mood: 1 },
        { t: 'Que duermas bien, Gruñón.', to: null }
      ]
    },
    takaro_meg4: {
      who: 'morgo',
      text: 'Solo me tapa el dedo gordo del pie. El resto de mí le tiene envidia. …¿Sabes, Tesorería? Hacía trescientos años que no estaba tan calentito. Y eso que escupo fuego.',
      opts: [
        { t: 'Iremos arropando tus dedos por turnos.', to: 'hub', mood: 1 },
        { t: 'Tú descansa.', to: null }
      ]
    },

    // ===== Morgó: treasure =====
    kincsek: {
      who: 'morgo',
      text: '¡Mis tesoros! Cada uno tiene su historia. He olvidado casi todas, pero tenerla, la tiene.',
      opts: [
        { t: '¿Para qué quieres tanto tesoro?', to: 'kincs1' },
        { t: '¡Háblame de alguna de tus reliquias!', to: 'ereklye' },
        { t: '¿Qué opinas de Baya?', to: 'bogyorol', do: set('bogyo_titok') },
        { t: 'Hablemos de otra cosa.', to: 'hub' }
      ]
    },
    kincs1: {
      who: 'morgo',
      text: 'Para dormir encima. Por fuera parece poder; por dentro es un colchón con bultos. Los rubíes se clavan y la plata está fría, pero el oro se amolda de maravilla a mi panza.',
      opts: [
        { t: 'O sea, que es una cama carísima.', to: 'kincs2', mood: 1 },
        { t: '¿Nunca quisiste gastar un poco?', to: 'kincs2' },
        { t: 'Volvamos a los tesoros.', to: 'kincsek' }
      ]
    },
    kincs2: {
      who: 'morgo',
      text: 'Una vez fui de compras. Cuando llegué al pueblo, el mercado se había vaciado: solo quedaban una viejecita y un repollo. Le di una moneda de oro. Me dijo que volviera cuando quisiera.',
      opts: [
        { t: 'Qué gran señora.', to: 'kincsek', mood: 1 },
        { t: '¿Oro por un repollo? Había que regatear.', to: 'kincsek' },
        { t: 'Hablemos de otra cosa.', to: 'hub' }
      ]
    },
    bogyorol: {
      who: 'morgo',
      text: '¿Baya? Un comerciante brillante. Una vez me vendió mi propio eco y luego me cobró el alquiler. Es el único que pasa más tiempo colgado que yo tumbado. ¡No le digas que me cae bien!',
      opts: [
        { t: 'Por mí no se va a enterar.', to: 'kincsek', mood: 1 },
        { t: '¿Decírselo? Jamás. Como mucho, se lo vendo.', to: 'kincsek' }
      ]
    },
    ereklye: {
      who: 'morgo',
      text: c => (tellable(c).length
        ? '¡Pregúntame por lo que ya está en el estante! De lo que sigue en el suelo no hago declaraciones, me da vergüenza.'
        : TALES.every(id => heard(c, id))
          ? 'Ya te conté todo lo que recuerdo. El resto me lo inventaré, pero antes tengo que echar una siesta.'
          : 'Ahora mismo no tengo nada que contar. Coloca unas cuantas reliquias más y te abriré las puertas de mi pasado. Una rendija.'),
      opts: [
        tale('hetfo_korona', '¿Quién fue ese Rey Lunes?'),
        tale('feneketlen_kupa', '¿De verdad la copa no tiene fondo?'),
        tale('harapos_lexikon', '¿Alguna vez te mordió la enciclopedia?'),
        tale('etelka_fejsze', '¿Qué tal te llevas con Etelvina, el hacha?'),
        tale('gyanus_gyemant', '¿Ese diamante no es sospechosamente grande?'),
        tale('fazek_korona', '¿Esa corona no es una olla?'),
        tale('joreggelt_buzogany', '¿Para qué sirve la Maza de los Buenos Días?'),
        tale('borostyan_bela', '¿Quién es ese del ámbar?'),
        tale('lejart_szerelem', '¿Probaste el filtro de amor?'),
        tale('tilos_konyv', '¿Qué dice el libro ¡Prohibido Abrir!?'),
        { t: 'Volvamos a los tesoros.', to: 'kincsek' },
        { t: 'Con esto me basta. Me voy.', to: null }
      ]
    },
    e_hetfo_korona: taleNode(
      'Era buen rey, pero no soportaba los lunes, así que los prohibió. Entonces el martes se volvió igual. Al final prohibió la semana entera. Cuánto reinó, nadie lo sabe: no quedaron ni calendarios.',
      'Lo entiendo. Los lunes son duros.', 1, 'Lástima que también prohibiera el viernes.'),
    e_feneketlen_kupa: taleNode(
      'Ninguno. Con ella brindé cuando cumplí cien años, y todavía voy por el mismo trago. Si a ratos doy una cabezada, no es dejadez, es resistencia.',
      '¡Pues salud, aunque sea con retraso!', 1, 'O sea, que ese cumpleaños sigue en marcha.'),
    e_harapos_lexikon: taleNode(
      'En la A me mordió y en la B me pidió perdón. Desde entonces somos amigos: cada mañana le doy una manzana y, a cambio, no la hojeo. Nos respetamos mutuamente los dientes.',
      'Mañana le llevo yo la manzana.', 1, 'O sea, que a la C ya ni llegaste.', -1),
    e_etelka_fejsze: taleNode(
      'Según un filo de Etelvina, duermo demasiado. Según el otro, demasiado poco. Me gusta que alguien examine un asunto por los dos lados. Eso sí, no dejes que te corte el pelo.',
      'Yo estoy de acuerdo con el segundo filo.', 1, 'Yo estoy de acuerdo con el primero.', -1),
    e_gyanus_gyemant: taleNode(
      '¡Más bajo! Creo que es vidrio. El tasador no palideció por lo que valía, sino porque yo estaba sentado al lado, lleno de ilusión. Nadie se atreve a decírmelo. ¡Tú tampoco me lo digas!',
      'A mí me parece precioso. Eso también vale.', 1, 'Bueno… brilla bonito. Como una ventana.', -1),
    e_fazek_korona: taleNode(
      'Sí, es una olla. Cacerolo I fue el único rey al que no coronaron: le pusieron la tapa. Su pueblo lo adoraba: gobernaba a mediodía y siempre había para todos. Sopa, quiero decir.',
      '¡Un rey así para cada país!', 1, 'Espero que la fregaran antes de coronarlo.'),
    e_joreggelt_buzogany: taleNode(
      '¿Está en el estante? ¿No hay sitio más lejos? Una vez un caballero me despertó con ella. Él me dio los buenos días y yo le di las buenas tardes, por la ventana. Desde entonces procuro no despertarme.',
      'Calma, desde ahí no te alcanza.', 1, 'Bueno es saber dónde está.', -1),
    e_borostyan_bela: taleNode(
      'Ambrosio es mi mejor público. Lleva cincuenta millones de años atento y jamás me ha interrumpido. A veces creo que se ha dormido. Luego descubro que el dormido era yo.',
      'Creo que a Ambrosio le caes bien.', 1, 'Quizá es que nunca lo dejaste hablar.'),
    e_lejart_szerelem: taleNode(
      'Solo lo olí. Me pasé la tarde preguntándole educadamente a una roca qué tal estaba. Bien, gracias. Todavía me manda algún guijarro cuando la cuesta le viene de paso.',
      'Es hasta romántico.', 1, 'Pobre roca.'),
    e_tilos_konyv: taleNode(
      '¿Y yo qué sé? ¡Está prohibido abrirlo! …Dentro hay una sola frase: «Lo sabía». Llevo trescientos años sin atreverme a mirar ese libro al lomo.',
      'Guardaré tu secreto.', 1, 'O sea, que lo abriste.'),

    // ===== Morgó: riddles and advice =====
    talanyok: {
      who: 'morgo',
      text: c => (nextRiddle(c)
        ? 'Me encanta poner acertijos. Piensa otro, y yo hago «hum» con aire profundo. Si aciertas, hay premio. Los consejos los doy también sin premio.'
        : 'Se me acabaron los acertijos: los resolviste todos. Ahora el dolor de cabeza lo tengo yo. Consejos sí me quedan, de esos nunca me falta reserva.'),
      opts: [
        { t: '¡Venga el primer acertijo!', to: 'tal1', if: isRiddle('tal1') },
        { t: '¡Venga el segundo acertijo!', to: 'tal2', if: isRiddle('tal2') },
        { t: '¡Venga el tercer acertijo!', to: 'tal3', if: isRiddle('tal3') },
        { t: '¡Venga el cuarto acertijo!', to: 'tal4', if: isRiddle('tal4') },
        { t: '¡Venga el último acertijo!', to: 'tal5', if: isRiddle('tal5') },
        { t: 'Quisiera un buen consejo.', to: 'tanacs' },
        { t: 'Hablemos de otra cosa.', to: 'hub' },
        { t: 'Mejor me voy ya.', to: null }
      ]
    },
    tal1: riddleNode('tal1',
      'Da la espalda a la pared, carga con tesoros y nunca sale de pobre. Si va hasta arriba, todos admiran; si no lleva nada, da lástima. ¿Qué es?',
      ['El soldado de guardia', 'El estante', 'El burro de carga'], 1, [20, 0]),
    tal2: riddleNode('tal2',
      'Tiene dientes y no muerde. Si mete la nariz donde debe y le dan la vuelta, se abren todas las puertas. Si se pierde, nadie entra en casa. ¿Qué es?',
      ['La llave', 'El peine', 'La vecina curiosa'], 0, [20, 0]),
    tal3: riddleNode('tal3',
      'No fue invitado y aquí se instaló. Si lo barres, vuelve; si lo dejas en paz, engorda. No tiene pies, pero guarda tus huellas. ¿Quién comparte mi casa con más lealtad?',
      ['El gato', 'Baya', 'El polvo'], 2, [0, 1]),
    tal4: riddleNode('tal4',
      'Nunca empieza una conversación, pero siempre dice la última palabra. Si le gritas, te grita; si te callas, tampoco te habla. ¿Quién es?',
      ['Etelvina, el hacha', 'El eco', 'El portero sordo'], 1, [25, 0]),
    tal5: riddleNode('tal5',
      'Siempre está al llegar y nunca llega. Cuando voy a decir que ya está aquí, le han cambiado el nombre. Hace trescientos años que le dejo todo mi trabajo. ¿Quién es?',
      ['El mañana', 'El caracol', 'El cartero'], 0, [0, 1]),
    tal_jo: {
      who: 'morgo',
      text: ['¡Eso es! ¿Cómo lo supiste? Yo me rompí la cabeza trescientos años, y eso que lo inventé yo. El premio es tuyo.',
        '¡Acertaste! En espíritu, te aplaudo de pie. ¡Toma tu premio!',
        '¡Correcto! Tienes cabeza, Tesorería. Menos mal que alguno de los dos la usa. Aquí tienes tu premio.'],
      opts: [
        { t: '¡Venga el siguiente!', to: 'talanyok', if: c => !!nextRiddle(c) },
        { t: 'Por hoy es suficiente.', to: 'hub' },
        { t: 'Me voy antes de que se me pase la genialidad.', to: null }
      ]
    },
    tal_rossz: {
      who: 'morgo',
      text: ['No, pero lo dijiste con tanta gracia que casi me lo creo.',
        'Hum. Hum, hum. Eso significa que no. Inténtalo otra vez, no tengo prisa.',
        'No es eso. No te apenes, la respuesta correcta te espera. Aquí todo espera.'],
      opts: [
        { t: 'Lo intento otra vez.', to: 'talanyok' },
        { t: 'Quizá en otro momento.', to: 'hub' }
      ]
    },
    tanacs: {
      who: 'morgo',
      text: ['Si algo pesa, ¡agáchate para levantarlo! Si pesa mucho, ¡espera a mañana!',
        'Separa las monedas por color: el oro con el oro, la plata con la plata, el cobre con el cobre. Yo habría hecho lo mismo, de haberme levantado.',
        'Mira los letreros sobre los estantes: dicen dónde va cada cosa. Los hice yo. Bueno, yo estaba delante cuando los hicieron.',
        '¡No te olvides del Árbol del Saber! Lo que te da por tus puntos de saber no te lo quita nadie. No hay que regarlo, pero agradece un cumplido.',
        'Si te ayudan los ratoncitos, dales los buenos días cada mañana. Tienen las patas cortas y el honor muy largo.',
        '¡No mires el montón, mira la siguiente moneda! Eso decía mi madre. Yo miré el montón, y ya ves lo lejos que he llegado: hasta aquí.',
        'Descansar también es un arte, y yo doy clases. ¡Cierra los ojos! …Ya está. Lo demás es práctica.'],
      opts: [
        { t: '¡Dime otro!', to: 'tanacs' },
        { t: 'Voy a ver el Árbol del Saber.', to: null, do: c => c.openTree() },
        { t: 'Gracias, lo tendré en cuenta.', to: 'hub' }
      ]
    },

    // ===== Morgó: after the hall is tidy =====
    unnep_jo1: {
      who: 'morgo',
      text: '¡Tesorería! ¡Mira, los dos ojos abiertos! Di una vuelta por la sala y le pregunté al eco quién había puesto orden. Solo respondió: «Orden, orden». Pero yo sé que fuiste tú.',
      opts: [
        { t: 'Sin ti no habría habido nada que ordenar.', to: 'unnep_jo2' },
        { t: 'Voy a echar de menos tus ronquidos.', to: 'unnep_jo2' }
      ]
    },
    unnep_jo2: {
      who: 'morgo',
      text: 'Creía que guardaba el tesoro. Y solo esperaba a que entrara alguien que no quisiera llevarse nada. ¡Quédate cuanto quieras! Ahora hasta hay sitio. Aunque para ti lo habría habido igual.',
      opts: [
        { t: 'Me quedo, Gruñón.', to: 'unnep_kozos', mood: 1 },
        { t: 'Solo si barremos por turnos.', to: 'unnep_kozos' }
      ]
    },
    unnep_hideg1: {
      who: 'morgo',
      text: 'Así que ya está. Hay orden. No diré que siempre esquivaste mi cola con palabras bonitas, pero tu trabajo… hum. Impecable. Lo revisé dos veces, por si acaso no lo era.',
      opts: [
        { t: 'A veces me pasé de la raya. Lo siento.', to: 'unnep_hideg2', mood: 2 },
        { t: 'Gracias. Viniendo de ti, es mucho.', to: 'unnep_hideg2', mood: 1 },
        { t: 'Era mi trabajo.', to: 'unnep_hideg2' }
      ]
    },
    unnep_hideg2: {
      who: 'morgo',
      text: 'Yo tampoco fui un terrón de azúcar. En trescientos años se oxidan los modales. ¿Sabes qué? ¡Empecemos de nuevo! Soy Gruñón. Es un placer conocerte, Tesorería.',
      opts: [
        { t: 'El placer es mío, Gruñón.', to: 'unnep_kozos', mood: 1 },
        { t: 'De acuerdo. Pero tu cola la sigo esquivando.', to: 'unnep_kozos' }
      ]
    },
    unnep_kozos: {
      who: 'morgo',
      text: 'Toma sesenta escamas, las más bonitas, del centro de la espalda, donde no llego ni yo. Desde hoy no guardo el tesoro: lo enseño. El domingo espero visitas, y tu nombre encabeza la lista.',
      opts: [
        { t: 'Allí estaré. Llevaré repollo.', to: null, do: once('unnep', 60) },
        { t: '¡Pero no te duermas a la mitad!', to: 'hub', do: once('unnep', 60) }
      ]
    },

    // ===== Bogyó =====
    b_elso: {
      who: 'bogyo',
      text: '¡Buenos días o buenas noches, a mí me da igual! Soy Baya, comercio ambulante. Lo de ambulante lo dejé, porque aquí hay buena viga. No tuerzas el cuello: ¡la mercancía está del derecho en tu honor!',
      opts: [
        { t: '¡Mucho gusto! ¡Veamos la mercancía!', to: null, do: openShop },
        { t: '¿Por qué cuelgas boca abajo?', to: 'b_log', do: set('bogyo_ismer') },
        { t: 'Soy la nueva tesorería.', to: 'b_hub', do: set('bogyo_ismer') },
        { t: 'Solo estoy mirando, gracias.', to: null, do: set('bogyo_ismer') }
      ]
    },
    b_hub: {
      who: 'bogyo',
      text: c => (c.part === 3 ? '¡Me he mudado a lo más alto! La altura no me molesta, cuelgo cabeza abajo: para mí esto es el sótano. Mis precios son astronómicos, pero todos caben en tu bolsillo. ¿Qué te pongo?'
        : c.part === 2 ? '¡Me he traído la tienda entera! La viga también, ¿de qué iba a colgarme si no? Aquí la luz del sol es más cara, pero va incluida en el precio. ¿Qué te pongo?'
        : c.won ? '¡Está despierto! ¿Lo viste? Cruzó la sala y me compró un repollo. Por una moneda de oro. No tuve corazón para regatear.'
        : c.pct >= 50 ? '¡Desde que ordenas, se ve la entrada! Yo creía que vendía en un sótano. ¿Qué se te ofrece, distinguida clientela?'
        : c.mice > 0 ? 'Esta mañana pasó uno de tus ratoncitos. Saludó con educación, lo miró todo y no compró nada. ¡Qué modales! ¿Qué se te ofrece?'
        : c.spent > 0 ? '¡Ah, mi clientela habitual! Por ahora, la clientela eres tú, y lo habitual también. ¿Qué se te ofrece?'
        : '¡Adelante, distinguida clientela! Mirar es gratis, suspirar también; solo comprar cuesta dinero. Es decir, escamas.'),
      opts: [
        { t: '¡Veamos la mercancía!', to: null, do: openShop },
        { t: '¿Qué se cuenta de Gruñón?', to: 'b_hir1' },
        { t: '¿Por qué cuelgas boca abajo?', to: 'b_log' },
        { t: '¿No podría ser un poquito más barato?', to: 'b_alku1', if: c => !c.flag('bogyo_alku') },
        { t: 'Ya volveré a pasar.', to: null }
      ]
    },
    b_log: {
      who: 'bogyo',
      text: '¿Que yo cuelgo? ¡Yo estoy de pie! Los que cuelgan son ustedes, solo que no lo notan porque lo hacen todos a la vez. Pero no te asustes, hasta ahora no se ha caído nadie.',
      opts: [
        { t: '¿Y no se te caen los anteojos?', to: 'b_log2' },
        { t: 'Eso me va a dar que pensar.', to: 'b_hub' },
        { t: 'Mejor me agarro bien y me voy.', to: null }
      ]
    },
    b_log2: {
      who: 'bogyo',
      text: 'Es cuestión de práctica. Primero se me cayeron los anteojos, luego el desayuno y al final la dignidad. Al tercer día lo até todo. Solo el bolsillo del chaleco sigue siendo un misterio.',
      opts: [
        { t: '¿Qué hay en el bolsillo del chaleco?', to: 'b_zseb' },
        { t: 'Volvamos al negocio.', to: 'b_hub' }
      ]
    },
    b_zseb: {
      who: 'bogyo',
      text: 'Nada. ¡Ese es el misterio! Cada mañana meto algo y por la noche está vacío. Gruñón dice que llevar un bolsillo boca abajo no es un misterio, sino una consecuencia.',
      opts: [
        { t: 'Puede que Gruñón tenga razón en eso.', to: 'b_hub' },
        { t: 'Voy a mirar debajo de ti. ¡Adiós!', to: null }
      ]
    },
    b_hir1: {
      who: 'bogyo',
      text: 'Yo no te he dicho nada, pero Gruñón es escama por fuera y mermelada por dentro. Cada noche les da las buenas noches a los cofres. Uno por uno. Al de plata, en susurros, porque es sensible.',
      opts: [
        { t: '¡Cuenta más!', to: 'b_hir2' },
        { t: 'Le voy a decir que eres un chismoso.', to: 'b_fecseg' },
        { t: 'Gruñón dice que le caes bien.', to: 'b_kedvel', if: c => c.flag('bogyo_titok'), once: true },
        { t: 'Volvamos al negocio.', to: 'b_hub' }
      ]
    },
    b_hir2: {
      who: 'bogyo',
      text: 'Un caballero vino a retarlo a duelo. Gruñón le pidió que esperara a que despertara. Esperó once años y aprendió a ser panadero. Cada invierno manda un Gruñón de jengibre. Es idéntico: está tumbado.',
      opts: [
        { t: '¿Y qué pasó con el duelo?', to: 'b_hir3' },
        { t: 'Volvamos al negocio.', to: 'b_hub' }
      ]
    },
    b_hir3: {
      who: 'bogyo',
      text: 'Se aplazó. Para pelear, Gruñón tenía que levantarse, y para entonces lo único que se levantaba era la masa del caballero. Para mí, la batalla más hermosa de la historia.',
      opts: [
        { t: '¡Ojalá todas las batallas fueran así!', to: 'b_hub' },
        { t: 'Me dio hambre. Ya volveré a pasar.', to: null }
      ]
    },
    b_fecseg: {
      who: 'bogyo',
      text: '¿Chismoso? ¡Yo informo! La diferencia es enorme: al informar, me ajusto los anteojos. Así, ¿ves? Eso ha sido un comunicado oficial.',
      opts: [
        { t: '¡Pues espero el próximo comunicado!', to: 'b_hir2' },
        { t: 'Volvamos al negocio.', to: 'b_hub' }
      ]
    },
    b_kedvel: {
      who: 'bogyo',
      text: '¿Yo? ¿A Gruñón? Un momento, se me metió algo en el ojo. Boca abajo, las lágrimas van a la frente, es incomodísimo. Gracias por contármelo. ¡Pero no le cuentes que me lo contaste!',
      opts: [
        { t: 'Más silencio que Ambrosio el del Ámbar, prometido.', to: 'b_hub' },
        { t: 'Te dejo con tu emoción.', to: null }
      ]
    },
    b_alku1: {
      who: 'bogyo',
      text: '¿Quieres regatear? ¡Por fin! Gruñón siempre paga lo que le pido, y eso no tiene ni sal ni pimienta. ¡Vamos, dime algo que me parta el corazón!',
      opts: [
        { t: 'Llevo todo el día cargando monedas, me duele la espalda.', to: 'b_alku2', do: once('bogyo_alku', 35) },
        { t: '¡Qué chaleco tan elegante!', to: 'b_alku3', do: once('bogyo_alku', 35) },
        { t: '¿Sabes qué? Te pago lo que pides.', to: 'b_alku4', do: once('bogyo_alku', 35) },
        { t: 'Para esto tengo que prepararme.', to: 'b_hub' }
      ]
    },
    b_alku2: {
      who: 'bogyo',
      text: '¡Le duele la espalda! ¿Lo oyes, viga? ¡Qué gran apertura! El precio no lo bajo, pero toma treinta y cinco escamas de regalo. Si preguntan, fui implacable y te fuiste llorando a mares.',
      opts: [
        { t: 'Ya estoy llorando. ¡Gracias!', to: null },
        { t: 'Da gusto hacer negocios contigo.', to: 'b_hub' }
      ]
    },
    b_alku3: {
      who: 'bogyo',
      text: '¡Mi chaleco! ¡Por fin alguien que no pregunta por qué no se me cae a la cabeza! El precio se queda igual, pero toma treinta y cinco escamas de regalo, antes de que te dé también el chaleco.',
      opts: [
        { t: 'A ti te queda mejor. ¡Gracias!', to: 'b_hub' },
        { t: '¡Entonces veamos la mercancía!', to: null, do: openShop }
      ]
    },
    b_alku4: {
      who: 'bogyo',
      text: '¿Lo pagas? ¿Sin rechistar? ¡Qué golpe tan bajo! ¿Y así cómo voy a sentir que gané? Toma, treinta y cinco escamas de regalo y quedamos en paz. ¡Eres un hueso duro de roer!',
      opts: [
        { t: 'Los negocios son los negocios. ¡Gracias!', to: 'b_hub' },
        { t: '¡Entonces veamos la mercancía!', to: null, do: openShop }
      ]
    }
  };

  // ===== the glass garden =====
  Object.assign(nodes, {
    k_ajto: {
      who: 'morgo',
      text: 'El Jardín de Cristal. Allí guardaba la mitad más bonita de todo, hasta que un día me apoyé en la puerta y me dormí. También hay escalones. Pequeños, pero convincentes.',
      opts: [
        { t: '¡Voy a verlo!', to: null },
        { t: '¿También está desordenado?', to: 'k_ajto2' }
      ]
    },
    k_ajto2: {
      who: 'morgo',
      text: '¿Desordenado? Qué va. Allí las cosas viven en libertad. En el doble de espacio, y nadie las ha molestado en trescientos años.',
      opts: [
        { t: 'Entiendo. Voy a por el saco.', to: 'hub', mood: 1 },
        { t: 'Primero me siento un rato.', to: null }
      ]
    },
    k_elso: {
      who: 'morgo',
      text: '¡Te he ganado! Hay un camino más corto, pero es un secreto de tamaño dragón. Te doy la bienvenida al Jardín de Cristal, Tesorería. Palmeras, una fuente, sol. Y un poquito de fortuna desparramada.',
      opts: [
        { t: '¡Qué bonito! ¿De dónde ha salido todo esto?', to: 'k_elso2', mood: 1 },
        { t: '¿Un POQUITO?', to: 'k_elso3' }
      ]
    },
    k_elso2: {
      who: 'morgo',
      text: 'Regalos. Antes tenía muchos amigos y todos sabían que coleccionaba cosas. Lo que nadie preguntó fue cuáles. Por eso tengo seis teteras y un barco que teme al agua.',
      opts: [
        { t: 'Encontraré sitio para todo.', to: null, do: once('kert_ismer', 60) },
        { t: 'Una pregunta más.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_elso3: {
      who: 'morgo',
      text: 'La sala es el doble de grande, así que en proporción es lo mismo. Lo calculé. Luego me dormí. Pero el cálculo fue precioso. Toma un pequeño adelanto, por esa cara que pones.',
      opts: [
        { t: 'De acuerdo, me pongo a ello.', to: null, do: once('kert_ismer', 60) },
        { t: 'Una pregunta más.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_vege: {
      who: 'morgo',
      text: 'Tesorería… es un jardín. No lloro, es el polen. Cuando llegaste creí que ibas a limpiar. Y me has devuelto la casa entera.',
      opts: [
        { t: 'Ha sido un placer, Gruñón.', to: 'k_vege2', mood: 1 },
        { t: 'Pero seguirás durmiendo, ¿no?', to: 'k_vege2' }
      ]
    },
    k_vege2: {
      who: 'morgo',
      text: 'Por las tardes, al sol. Pero dejaré la puerta abierta. Doscientas escamas, todas frescas, y una promesa: si voy a estornudar, saldré fuera. Lo intentaré.',
      opts: [
        { t: 'Es la promesa más bonita que me han hecho.', to: null, do: once('kert_unnep', 200, 1) },
        { t: 'Ya veremos lo del estornudo.', to: 'hub', do: once('kert_unnep', 200, 1) }
      ]
    }
  });

  // ===== errands in the garden and in the tower =====
  Object.assign(nodes, {
    aj_locsol: offerNode('locsol',
      'Tengo veinticuatro flores y en trescientos años se me olvidó regarlas. No están enfadadas, solo decepcionadas. ¡Trae agua de la fuente! Para empezar bastan doce, las demás ya tendrán envidia.',
      'Ahora mismo traigo la regadera.', '¿Trescientos años? Tendrías que haber comprado un cactus.', '¡Doce ya han florecido!'),
    kesz_locsol: thanksNode(
      '¡Han florecido! Una me ha sonreído. O iba a estornudar, con las flores nunca se sabe. Te has ganado tu recompensa y una buena olida. Con cuidado, no las vayas a tumbar.',
      'Qué bonitas son cuando no están decepcionadas.'),
    aj_kanna: offerNode('kanna',
      'Tengo una tetera que siempre se duerme mientras hace el té. Un alma gemela. Desde que se perdió no tengo con quién echar la siesta. Ponla con las demás teteras, ¡pero sin ruido!',
      'La llevaré de puntillas.', '¿Dos dormilones en un jardín? No van a caber.', '¡Ya dormita en el estante!'),
    kesz_kanna: thanksNode(
      '¿Oyes cómo respira? Huele a manzanilla. Hemos acordado despertarnos por turnos. De momento no le ha tocado a ninguno. Toma, tu recompensa.',
      '¡Que descanséis los dos!'),
    aj_disz: offerNode('disz',
      'Este jardín es bonito, pero tan… formal. Le falta algo que haga reír a mis amigos, si algún día vuelven. En la tienda hay cosas nuevas. Elige una, ¡me fío de tu gusto!',
      'Buscaré algo alegre.', '¿Y si mi gusto es un gnomo de jardín?', '¡Ya está puesto en el jardín!'),
    kesz_disz: thanksNode(
      'Vaya, esto es… ¡justo lo bastante raro! Así era el jardín antes de que me volviera un dragón serio. Cosa que, por cierto, nunca pasó. ¡Toma tu recompensa!',
      'Ni se te ocurra serlo.'),
    aj_szarka: offerNode('szarka',
      'Por aquí anda una urraca. Dice que es la inspectora del jardín. Su carné es un envoltorio de caramelo. Mientras duermo, se lleva todo lo que brilla. Espántala dos veces, ¡a ver si así se busca un trabajo de verdad!',
      'Le diré que está cerrado.', '¿El envoltorio está al menos en vigor?', '¡Ya la he espantado dos veces!'),
    kesz_szarka: thanksNode(
      '¡Ha venido a quejarse! Dice que eres muy rápido y que se lo toma como algo personal. Tómalo como un cumplido. Ha prometido robar solo los sábados. Aquí tienes tu recompensa, todavía con todas sus escamas.',
      'Los sábados también estaré aquí.'),
    aj_flotta: offerNode('flotta',
      'Una vez tuve una flota. Eran un capitán y un barco. El capitán es un pato de goma y el barco es de papel, así que nunca pudieron encontrarse en el agua. ¡Que al menos estén los dos en su estante!',
      'Reuniré a la tripulación.', 'Un barco de papel y un pato. Una flota temible.', '¡Los dos están ya en puerto!'),
    kesz_flotta: thanksNode(
      '¡El capitán saluda! Por dentro, porque el ala no le da. Te nombro almirante. Sueldo no hay; recompensa, sí. Si algún día tengo un mar, te tocará ordenarlo antes que a nadie.',
      '¡Descanse, capitán!'),
    aj_tojasok: offerNode('tojasok',
      'Seis de mis huevos han rodado por ahí. Uno se asoma, en otro crece una noche y otro está ofendido porque lo creen pasado por agua. Deberían estar juntos; si no, se pasan el día buscándose.',
      'Los haré rodar de vuelta.', 'Espero que ninguno se abra por el camino.', '¡Los seis están en el estante!'),
    kesz_tojasok: thanksNode(
      '¡Los seis! Los he contado, dos veces, y despierto todo el rato. El estante parece una familia muy paciente. Gracias, Tesorería. ¡Aquí tienes la recompensa!',
      '¡Avísame si se abre alguno!'),
    aj_csillagok: offerNode('csillagok',
      'Subí aquí veinticuatro estrellas para que no se aburrieran fuera. Les prometí un cuento, pero me dormí en la primera frase. Ellas también. En el gran telescopio hay polvo de estrellas, eso las despierta. Con doce ya se dibuja algo.',
      'Voy a despertarlas.', 'Así que dormiste a veinticuatro estrellas.', '¡Doce ya brillan!'),
    kesz_csillagok: thanksNode(
      '¡Mira, se han dado la mano! Esto es un dragón. O una regadera. Lo bonito de las constelaciones es que siempre tienes razón. Aquí tienes tu recompensa, y prometo que hoy termino el cuento.',
      'Yo también veo un dragón.'),
    aj_parna: offerNode('parna',
      'Yo tenía un cojín. No uno cualquiera: conocía todos mis sueños y no contó ni uno. Si lo encuentras, ponlo con los cojines. Allí, porque si lo tengo aquí no vuelvo a levantarme.',
      'Buscaré el cojín que guarda secretos.', 'Por fin un motivo para que sigas despierto.', '¡Ya descansa en el estante!'),
    kesz_parna: thanksNode(
      '¡Me ha reconocido! ¿Lo has visto? Se ha hundido un poquito de alegría. Lo veo desde aquí, y estoy sentado. ¡Sentado, Tesorería! ¡Apúntalo en algún sitio! Toma, esto es para ti.',
      'Apuntado: Gruñón se ha sentado.'),
    aj_torta: offerNode('torta',
      'Es mi cumpleaños. El número mil. Invité a todo el mundo, hice la tarta y me tumbé cinco minutos hasta que llegaran. La tarta se horneó con fuego de dragón, el tiempo no le hace nada. Solo hay que encontrarla.',
      'Encontraré tu tarta, Gruñón.', 'Una tarta de trescientos años. Qué valiente.', '¡Está ahí, entre los pasteles!'),
    kesz_torta: thanksNode(
      '¡Las velas siguen encendidas! Tenía dos deseos. El primero, que alguien me despertara. El segundo no te lo digo, pero si dentro de doce minutos sigues aquí, también se habrá cumplido.',
      '¡Feliz cumpleaños, Gruñón!'),
    aj_level: offerNode('level',
      'Uno de mis buzones aún tiene la banderita levantada. Eso es que llegó algo. En trescientos años no me he atrevido a mirar. ¿Y si mis amigos están enfadados porque dormí durante mi propio cumpleaños? Pon ese buzón en su sitio… ¡y lo miramos juntos!',
      'Lo miramos juntos.', '¿Un dragón que teme a una carta?', 'El buzón está en el estante; la carta, dentro.'),
    kesz_level: thanksNode(
      'Te la leo. «¡Querido Gruñón! Fuimos todos, pero dormías tan a gusto que nos dio pena despertarte. Comimos tarta. ¡Escribe cuando te levantes!» …Tesorería, ¿tienes un bolígrafo? Va a ser una carta larga.',
      'Traeré papel también. Mucho.'),

    // ===== the star tower =====
    t_ballon: {
      who: 'morgo',
      text: 'Es mi aerobús. Arriba, sobre las nubes, está la Torre de las Estrellas. Desde allí les pongo nombre a las estrellas. Una ya la tengo. Paco. ¡Sube, el globo conoce el camino y yo uno más corto!',
      opts: [
        { t: '¡A volar!', to: null, mood: 1 },
        { t: 'Supongo que allí también está todo ordenado.', to: 't_ballon2' }
      ]
    },
    t_ballon2: {
      who: 'morgo',
      text: 'Allí arriba no hay desorden. Solo sistemas estelares. También son un caos, y aun así todos los miran con telescopio.',
      opts: [
        { t: 'Eso no se puede discutir.', to: 'hub' },
        { t: 'Me llevo el saco.', to: null }
      ]
    },
    t_elso: {
      who: 'morgo',
      text: '¡Chis! Sin ruido, las estrellas duermen. ¡Te doy la bienvenida a lo más alto de todo, Tesorería! Desde aquí se ve el fin del mundo. Por la noche lo iluminan.',
      opts: [
        { t: 'Es el lugar más bonito en el que he estado.', to: 't_elso2', mood: 1 },
        { t: '¿Cómo has subido tanto oro hasta aquí?', to: 't_elso3' }
      ]
    },
    t_elso2: {
      who: 'morgo',
      text: 'Para mí también. Aquí venía a pensar, cuando todavía pensaba. Luego cada noche subía algo, para no sentirme solo. Así se juntaron setenta y dos cosas y un poco de calderilla.',
      opts: [
        { t: 'Ya no estás solo.', to: null, do: once('torony_ismer', 100) },
        { t: 'Una pregunta más.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_elso3: {
      who: 'morgo',
      text: 'En el bolsillo. Los dragones tenemos bolsillos enormes, pero no lo contamos, porque todos piden prestado. Toma un pequeño adelanto. ¿Has visto qué hondo estaba?',
      opts: [
        { t: 'No pregunto más. Me pongo a ello.', to: null, do: once('torony_ismer', 100) },
        { t: 'Solo una pregunta más.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_vege: {
      who: 'morgo',
      text: 'Tres salas. Trescientos años. Y lo has puesto todo en su sitio. ¿Sabes qué veo ahora en el telescopio? Alguien viene por el camino, allá abajo. Vienen muchos. Están saludando.',
      opts: [
        { t: 'Son tus amigos, Gruñón.', to: 't_vege2', mood: 1 },
        { t: '¿Bastarán seis teteras?', to: 't_vege2' }
      ]
    },
    t_vege2: {
      who: 'morgo',
      text: '¡Tengo que poner el té! ¡Tengo que mullir los cojines! Tesorería, estoy… estoy despierto. Del todo. Toma, trescientas escamas, una por cada año que pasé durmiendo. Y a una de las estrellas le he puesto tu nombre. Paco es su vecino.',
      opts: [
        { t: 'Nunca me han pagado de forma más bonita.', to: null, do: once('torony_unnep', 300, 2) },
        { t: 'Buenas noches, Gruñón. Digo: ¡buenos días!', to: 'hub', do: once('torony_unnep', 300, 2) }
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
