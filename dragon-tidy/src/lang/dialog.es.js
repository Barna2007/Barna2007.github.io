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
    },
    // pirate cove: Tekla, the sea serpent
    teendo4: {
      part: 4, title: 'Doce faroles en el muelle',
      hint: 'Coge brasas de la hoguera y enciende doce faroles de los muelles.',
      done: c => c.part === 4 && c.chores >= 12
    },
    papagaj: {
      part: 4, title: 'El loro del capitán',
      hint: 'Encuentra el loro del capitán y ponlo en el estante de los Loros.',
      done: c => c.placedHere('kapitany_papagaj')
    },
    palack: {
      part: 4, title: 'El primer mensaje en una botella',
      hint: 'Encuentra el primer mensaje en una botella y ponlo en el estante de los Mensajes en botella.',
      done: c => c.placedHere('elso_palackposta')
    },
    // crystal mine: Göröngy, the mole
    teendo5: {
      part: 5, title: 'Doce cristales apagados',
      hint: 'Saca agua de luz del lago y riega con ella doce cristales apagados.',
      done: c => c.part === 5 && c.chores >= 12
    },
    vakond: {
      part: 5, title: 'El topo jefe, a su puesto',
      hint: 'Encuentra al topo jefe y ponlo en el estante de los Topos.',
      done: c => c.placedHere('vezer_vakond')
    },
    ostojas: {
      part: 5, title: 'Un huevo que sigue caliente',
      hint: 'Encuentra el huevo prehistórico y ponlo en el estante de los Fósiles.',
      done: c => c.placedHere('oskori_tojas')
    },
    // giants’ library: Rozália, the giant grandmother
    teendo6: {
      part: 6, title: 'Doce libros descoloridos',
      hint: 'Coge tinta del tintero gigante y rellena con ella las letras de doce libros descoloridos.',
      done: c => c.part === 6 && c.chores >= 12
    },
    bagoly: {
      part: 6, title: 'Un búho en horas de sueño',
      hint: 'Encuentra el búho dormido y ponlo en el estante de los Búhos.',
      done: c => c.placedHere('alvo_bagoly')
    },
    tekercs: {
      part: 6, title: 'El cuento que no tiene final',
      hint: 'Encuentra el pergamino inacabado y ponlo en el estante de los Pergaminos.',
      done: c => c.placedHere('befejezetlen_tekercs')
    },
    // mushroom forest: Moha, the spirit of the wood
    teendo7: {
      part: 7, title: 'Doce luciérnagas dormilonas',
      hint: 'Coge miel de la colmena y despierta con ella a doce luciérnagas.',
      done: c => c.part === 7 && c.chores >= 12
    },
    suni: {
      part: 7, title: 'Don Erizo llega por fin',
      hint: 'Encuentra a Don Erizo y ponlo en el estante de los Erizos.',
      done: c => c.placedHere('suni_ur')
    },
    tunder: {
      part: 7, title: 'El palacio de hadas de dos cuartos',
      hint: 'Encuentra el palacio de hadas y ponlo en el estante de las Casas de hadas.',
      done: c => c.placedHere('tunder_palota')
    },
    // ice palace: Dénes, the snow giant
    teendo8: {
      part: 8, title: 'Doce pingüinitos con frío',
      hint: 'Coge bufandas de la cesta de la chimenea y abriga a doce pingüinitos.',
      done: c => c.part === 8 && c.chores >= 12
    },
    pingvin: {
      part: 8, title: 'El pingüino más pequeño',
      hint: 'Encuentra el pingüino más pequeño y ponlo en el estante de los Pingüinos.',
      done: c => c.placedHere('legkisebb_pingvin')
    },
    csucs: {
      part: 8, title: 'Una estrella para lo alto del árbol',
      hint: 'Encuentra la estrella del árbol y ponla en el estante de las Bolas de Navidad.',
      done: c => c.placedHere('csillagdisz')
    },
    // the sand castle: Berta, the camel
    teendo9: {
      part: 9, title: 'Doce torres de arena derrumbadas',
      hint: 'Recoge arena mojada a la orilla del oasis y reconstruye doce torres de arena.',
      done: c => c.part === 9 && c.chores >= 12
    },
    nyakorv: {
      part: 9, title: 'El collar con cascabel de Berta',
      hint: 'Encuentra el collar de Berta y ponlo en el estante de los Camellos.',
      done: c => c.placedHere('berta_nyakorve')
    },
    homokora: {
      part: 9, title: 'Los primeros cinco minutos',
      hint: 'Encuentra el primer reloj de arena y ponlo en el estante de los Relojes de arena.',
      done: c => c.placedHere('elso_homokora')
    },
    // the palace under the sea: Kornél, the whale
    teendo10: {
      part: 10, title: 'Doce almejas aburridas',
      hint: 'Coge granos de arena del cuenco grande y dáselos a doce almejas aburridas.',
      done: c => c.part === 10 && c.chores >= 12
    },
    fesu: {
      part: 10, title: 'Un peine para una ballena calva',
      hint: 'Encuentra el peine de Cornelio y ponlo en el estante de los Peines.',
      done: c => c.placedHere('kornel_fesuje')
    },
    holdgyongy: {
      part: 10, title: 'La perla a la que arroparon',
      hint: 'Encuentra la perla de luna y ponla en el estante de las Perlas.',
      done: c => c.placedHere('holdgyongy')
    },
    // the cloud railway: Pihe, the cloud
    teendo11: {
      part: 11, title: 'Doce nubecitas enfurruñadas',
      hint: 'Coge pintura al pie del arcoíris y colorea doce nubecitas grises.',
      done: c => c.part === 11 && c.chores >= 12
    },
    borond: {
      part: 11, title: 'La maleta de la jefa de estación',
      hint: 'Encuentra la maleta de Pelusa y ponla en el estante de las Maletas.',
      done: c => c.placedHere('pihe_borondje')
    },
    vonatjegy: {
      part: 11, title: 'El tren que todavía espera',
      hint: 'Encuentra el billete dorado y ponlo en el estante de los Billetes de tren.',
      done: c => c.placedHere('arany_vonatjegy')
    },
    // the haunted castle: Lepedő úr, the ghost butler
    teendo12: {
      part: 12, title: 'Doce fantasmitas arrugados',
      hint: 'Calienta la plancha junto al caldero y alisa a doce fantasmitas arrugados.',
      done: c => c.part === 12 && c.chores >= 12
    },
    kisszellem: {
      part: 12, title: 'El que solo sabe ulular preguntando',
      hint: 'Encuentra el fantasma más pequeño y ponlo en el estante de los Fantasmas.',
      done: c => c.placedHere('legkisebb_szellem')
    },
    portre: {
      part: 12, title: 'El retrato de familia borroso',
      hint: 'Encuentra el retrato de familia y ponlo en el estante de los Retratos.',
      done: c => c.placedHere('csaladi_portre')
    },
    // the sweets factory: Karamella, the baking bear
    teendo13: {
      part: 13, title: 'Doce caramelos con frío',
      hint: 'Corta celofán del rollo grande y envuelve doce caramelos.',
      done: c => c.part === 13 && c.chores >= 12
    },
    habvero: {
      part: 13, title: 'El batidor que montó una nube',
      hint: 'Encuentra el batidor de Caramela y ponlo en el estante de los Batidores.',
      done: c => c.placedHere('karamella_habveroje')
    },
    mezessziv: {
      part: 13, title: 'El corazón que nadie ha mordido',
      hint: 'Encuentra el corazón de jengibre y ponlo en el estante de las Galletas de jengibre.',
      done: c => c.placedHere('sziv_mezeskalacs')
    },
    // the giant toy shop: Rugó, the jack-in-the-box
    teendo14: {
      part: 14, title: 'Doce ratones sin cuerda',
      hint: 'Coge llaves de la caja de llaves y dales cuerda a doce ratones.',
      done: c => c.part === 14 && c.chores >= 12
    },
    kisocs: {
      part: 14, title: 'El hermanito que no se atreve a saltar',
      hint: 'Encuentra al hermanito de Resorte y ponlo en el estante de los Títeres.',
      done: c => c.placedHere('rugo_kisocsese')
    },
    kirakos: {
      part: 14, title: 'La imagen a la que le falta una pieza',
      hint: 'Encuentra el puzle perdido y ponlo en el estante de los Puzles.',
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

  // ---------- the five halls of the five keys, and the six of the postcards ----------
  const HALLKEY = { 4: 'kal', 5: 'bany', 6: 'konyv', 7: 'gomba', 8: 'jeg', 9: 'homok', 10: 'viz', 11: 'felho', 12: 'szellem', 13: 'cukor', 14: 'jatek' }; // node prefixes: <key>_elso, <key>_vege
  // Morgó's greeting: tidy, from 75 %, from 50 %, from 25 %, before that; then the closing question
  const HUB = {
    4: ['Hay tanto orden que la marea se limpia los pies antes de entrar.',
      'Me tumbé en la playa a tomar el sol. Vino una ola, me miró y me rodeó con mucha educación.',
      'Le di una vuelta al timón del barco pirata. Sigue encallado, pero ahora en la dirección correcta.',
      'Me puse una caracola en la oreja para oír el mar. Luego recordé que lo tenía justo detrás.',
      '¿Oyes las olas? Se pasan el día yendo y viniendo, y nunca recogen nada. Almas gemelas.',
      ' ¿En qué puedo ayudarte? Tengo los pies en la arena, pero las orejas libres.'],
    5: ['Todos los cristales brillan y las vagonetas están en fila. El eco dijo: «¡Caramba!». Y nadie había abierto la boca.',
      'He contado las estalactitas. Una de ellas dos veces, porque creció mientras tanto.',
      'Me senté en una vagoneta. La vagoneta también se sentó. Ahora descansamos los dos.',
      'Aquí abajo nunca amanece. Llevo trescientos años buscando un sitio así.',
      '¡Cuidado, está oscuro! O tengo los ojos cerrados. Espera, que miro. …También está oscuro.',
      ' ¿En qué puedo ayudarte? Pero bajito, que el eco lo cuenta todo.'],
    6: ['Cada libro en su sitio. Hay tanto silencio que se oye cómo se pone en fila el abecedario.',
      'Saqué un libro y lo devolví. ¡Al mismo sitio! Dice Rosalía que con eso ya soy ayudante de biblioteca.',
      'Hoy he leído una página entera. Era un dibujo, pero estaba entero.',
      'Los gigantes escriben en grande hasta las minúsculas. Detrás de una coma cabe un dragón, y bien cómodo.',
      '¡Chis! Aquí está prohibido correr, gritar y roncar. Dos de tres las cumplo.',
      ' ¿En qué puedo ayudarte? Susurra, o también susurrará Rosalía.'],
    7: ['¡El bosque está en orden! Las setas se han puesto derechas, y los caracoles se han dado prisa. Hasta aquí mismo.',
      'Crucé el puente colgante. Después el puente pidió un descansito.',
      'Un caracol ha salido a visitarme. Manda decir que llega la semana que viene. Por fin alguien que lleva un buen ritmo.',
      'Aquí cada hoja se queda donde cayó, y a todos les parece precioso. ¡En mi casa a eso lo llamaban desorden!',
      'Qué blanda es esta seta. Solo quería probarla. Llevo probándola desde anteayer.',
      ' ¿En qué puedo ayudarte? La seta rebota, pero te escucho.'],
    8: ['¡Bajito, que duermen! Estoy de guardia. Ensayé trescientos años eso de no moverme, y por fin me sirve de algo. También han llegado seis postales, pero de eso, solo en susurros.',
      'He probado el tobogán. Hacia arriba no me sale, pero hacia abajo tengo un talento enorme.',
      '¿Has visto mi aliento? Se convirtió en una nubecita. Cuando le encontré nombre, ya se había ido. Pero fue bonito.',
      'Los pingüinos me rodearon porque creían que era una estufa. No los corregí. Un poco sí que lo soy.',
      'Brrr. Mi cola ya está junto a la chimenea. El resto de mí irá llegando.',
      ' ¿En qué puedo ayudarte? ¡Acércate más al fuego!'],
    9: ['¡El desierto está en orden! Cada grano de arena, en su sitio. Les he preguntado, y ninguno se ha quejado.',
      'Me acerqué al oasis a beber, y el oasis me esperó. ¡No lo intentes con un espejismo!',
      'Quise montar en una alfombra voladora. Me miró de arriba abajo y dijo que desde hoy es alfombrilla de baño.',
      'Vi un espejismo: estaba todo ordenado. Me acerqué, y seguía ordenado. Resulta que por allí habías pasado tú.',
      'Aquí no hace falta sacudir la alfombra. Para cuando la extiendes, ya tiene otra vez la misma arena. Un sitio muy sabio.',
      ' ¿En qué puedo ayudarte? Hace calor, pienso despacio.'],
    10: ['Cada perla en su sitio, y los caballitos de mar, en fila. Hoy ha cruzado la sala un banco de peces entero sin chocar con nada.',
      'Un caballito de mar me invitó a montar. Nos medimos con la mirada un buen rato y acordamos ir a pie.',
      'Se me ha presentado un pulpo. Nos dimos la mano ocho veces, y al final ya éramos íntimos.',
      'Aquí abajo todos hablan en burbujas. Yo también, en sueños. Dicen que con mucha fluidez.',
      'Me metí en esta concha y enseguida quiso taparme con la otra mitad. Nunca tuve una cama tan atenta.',
      ' ¿En qué puedo ayudarte? Si hago burbujas, es que sí.'],
    11: ['¡Todos los trenes, puntuales! Esta mañana uno hasta me silbó. Qué le voy a hacer, la nube me favorece.',
      'En el mirador estaban volando un dragón. De papel. Lo saludé con la mano una hora entera, y no me contestó. ¡Esta juventud!',
      'Le pedí consejo a una veleta. Me dio la razón en todo. Luego cambió el viento.',
      'Las nubes hacen cola para que me tumbe en ellas. Mi panza nunca había sido tan popular.',
      '¿Te has tumbado alguna vez en una nube? Es como si te abrazara la nada. Y yo de la nada entiendo: esta es de la buena.',
      ' ¿En qué puedo ayudarte? Con dulzura, que Pelusa llueve por nada.'],
    12: ['Hay tanto orden en el castillo que los fantasmas se van al de al lado a pasar miedo.',
      'A medianoche salieron todos a asustar, y me invitaron. Lo he consultado: también se puede tumbado.',
      'Anoche me atravesó un fantasma. Pidió disculpas y comentó que por dentro también soy comodísimo.',
      'Los gatos de aquí tienen siete vidas, y las siete se las pasan durmiendo. ¡A eso lo llamo yo organizarse!',
      '¡Una cama con cortinas! Si las corro, nadie ve que duermo. Como mucho, lo oyen. También en el pueblo de al lado.',
      ' ¿En qué puedo ayudarte? Bajito, que Don Sábano ya está en la lámpara.'],
    13: ['Cada caramelo en su sitio, y solo me comí tres. Tres pequeños. Y uno grande. Y la caja del grande.',
      'Caramela quiso ponerme un lazo en la cintura, pero se acabó la cinta. Nadie me había dicho con tanto tacto que tengo buen aspecto.',
      'Me senté en una gominola. Cuando me levanté, ya nos levantamos dos.',
      'Caramela ha repartido cepillos de dientes. El mío tiene palo, y hasta ayer barrían con él el pasillo.',
      'Estoy tumbado en un malvavisco. No sé si yo me hundo o él crece. Ninguno de los dos pregunta.',
      ' ¿En qué puedo ayudarte? Con la boca llena también escucho.'],
    14: ['¡La fiesta duró hasta el alba, y aguanté despierto! Ahora me echo un rato. Por una vez, todos saben por qué.',
      'Aquí se cuece algo. Si me giro, todos se ponen a silbar, y de la caja de Resorte asoma medio globo.',
      'Los soldados de plomo me saludaron. Les devolví el saludo, y ellos a mí. Llevamos así desde mediodía, y nadie se atreve a parar.',
      'Me subí a un cochecito. Bueno, se subió mi dedo gordo del pie. El resto de mí vino andando.',
      'He despertado en una caja de regalo. Por lo visto, alguien va a tener mucha suerte conmigo.',
      ' ¿En qué puedo ayudarte? Susurra, que si se entera Resorte, se enteran todos.']
  };
  const hallSay = c => HUB[c.part][c.tidy ? 0 : c.herePct >= 75 ? 1 : c.herePct >= 50 ? 2 : c.herePct >= 25 ? 3 : 4];
  const BHUB = {
    4: '¡He atracado! Tomaron mi viga por un mástil, y no los corregí. Aquí todo cliente es marinero, y todo marinero regatea. Tú no serás marinero, ¿verdad? ¿Qué te pongo?',
    5: '¡Por fin un sitio decente! Oscuro, húmedo y con techo por todas partes. Mi madre estaría orgullosa. No mires mucho los cristales, que distraen de la mercancía. ¿Qué te pongo?',
    6: '¡Chis! Aquí hay que vender en susurros. Yo no presto nada, pero la idea de las multas por retraso me ha llegado al alma. ¿Qué deseas leer? Comprar, quiero decir.',
    7: 'Acabo de pasar media hora regateando con un arbusto. Un rival durísimo: no dijo ni una palabra, y al final ganó él. Tú por lo menos hablas. ¿Qué te pongo?',
    8: '¡Saludos helados! Se me han empañado las gafas y ahora todo el mundo me parece clientela fija. Bufandas no vendo, aquí las regalan. Como negocio, un escándalo. Por lo demás, precioso. ¿Qué te pongo?',
    9: '¡Vendo dentro de un cubo volcado! Otros dirían que he caído bajo, pero yo cuelgo boca abajo, así que he prosperado. No me pidas arena: aquí toda la clientela trae la suya en los zapatos. ¿Qué te pongo?',
    10: '¡Glu! Perdón, se me ha pegado. Aquí abajo toda mi mercancía es impermeable; solo se me mojó el libro de cuentas. Así que hoy, borrón y cuenta nueva para todo el mundo, hasta para ti. ¿Qué te pongo?',
    11: 'Me he mudado junto a una cama elástica. La clientela viene, va, viene, va, y ni una vez se lleva la mano al bolsillo. Y de mí creen que voy de bajada. ¿Qué te pongo antes de que rebotes?',
    12: '¡Por fin un castillo donde el murciélago no es visita, sino familia! Tengo nueve primos colgados en el desván, y todos piden descuento. Yo a todos les digo: «Uuuh». ¿Qué te pongo?',
    13: 'Aquí todos reparten dulces, y yo pido escamas por cosas útiles. ¡Así no hay quien compita! Eso sí, por fin me dura algo en el bolsillo del chaleco: un caramelo, pegado. ¿Qué te pongo?',
    14: '¡He abierto una tienda en una tienda! …¿Por qué me miras así? Yo no preparo nada. Esos treinta globos los inflé por puro placer, y no preguntes más, que se me escapa. ¿Qué te pongo?',
    party: 'Le regalé un repollo a Gruñón por su cumpleaños. ¡Entero! Me preguntó qué me debía. Le dije que nada. En boca de un comerciante eso es muy fuerte, y desde entonces guardo cama. O sea, viga. ¿Qué te pongo?'
  };
  const meet = (n, text, a, pay = n > 8 ? 120 : 100) => ({
    who: 'morgo', text, opts: [
      { t: a, to: null, do: once('ismer' + n, pay) },
      { t: 'Quisiera preguntarte algo más.', to: 'hub', do: once('ismer' + n, pay) }
    ]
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
        const say = HUB[c.part] ? hallSay(c) : c.part === 3 ? (c.tidy ? 'Cada estrella en su sitio, cada pastel en su estante. Si ahora estornudara, igual llegaban a la Luna. Pero no lo haré.'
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
          : HUB[c.part] ? HUB[c.part][5]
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
        { t: '¿Qué hace un globo aerostático en el jardín?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy },
        { t: '¿Adónde va el globo ahora?', to: 'h_ut', if: c => c.part >= 3 && c.part < 14 && c.tidy && c.flag(c.part === 3 ? 'torony_unnep' : 'unnep' + c.part) }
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
        { t: '¿Esperas alguna carta?', to: 'aj_level', if: offer('level') },
        { t: '¿Por qué está tan oscura la playa?', to: 'aj_teendo4', if: offer('teendo4') },
        { t: '¿Por qué pone «chitón» en tu lista?', to: 'aj_papagaj', if: offer('papagaj') },
        { t: '¿Y ese dibujo de una botella?', to: 'aj_palack', if: offer('palack') },
        { t: '¿Por qué están tan pálidos los cristales?', to: 'aj_teendo5', if: offer('teendo5') },
        { t: '¿Quién da martillazos bajo tierra?', to: 'aj_vakond', if: offer('vakond') },
        { t: '¿Por qué pone «templado» en tu lista?', to: 'aj_ostojas', if: offer('ostojas') },
        { t: '¿Dónde están las letras de los libros?', to: 'aj_teendo6', if: offer('teendo6') },
        { t: '¿Quién es «el suplente» de tu lista?', to: 'aj_bagoly', if: offer('bagoly') },
        { t: '¿Por qué tu lista acaba en puntos suspensivos?', to: 'aj_tekercs', if: offer('tekercs') },
        { t: '¿Por qué está tan oscuro el bosque de noche?', to: 'aj_teendo7', if: offer('teendo7') },
        { t: '¿Quién ha cruzado tu lista corriendo?', to: 'aj_suni', if: offer('suni') },
        { t: '¿Qué te ha susurrado ese arbusto?', to: 'aj_tunder', if: offer('tunder') },
        { t: '¿A quién le castañetea el pico?', to: 'aj_teendo8', if: offer('teendo8') },
        { t: '¿Quién falta entre los pingüinos?', to: 'aj_pingvin', if: offer('pingvin') },
        { t: '¿Por qué no hay nada en lo alto del árbol?', to: 'aj_csucs', if: offer('csucs') },
        { t: '¿Quién se apoyó en las torres?', to: 'aj_teendo9', if: offer('teendo9') },
        { t: '¿Quién le puso el cascabel a tu lista?', to: 'aj_nyakorv', if: offer('nyakorv') },
        { t: '¿Por qué has enmarcado «cinco minutos»?', to: 'aj_homokora', if: offer('homokora') },
        { t: '¿Por qué bostezan las almejas?', to: 'aj_teendo10', if: offer('teendo10') },
        { t: '¿Para qué quiere un peine una ballena?', to: 'aj_fesu', if: offer('fesu') },
        { t: '¿Y esa luna dibujada en la lista?', to: 'aj_holdgyongy', if: offer('holdgyongy') },
        { t: '¿Por qué están de morros esas nubecitas?', to: 'aj_teendo11', if: offer('teendo11') },
        { t: '¿Quién se va aquí de gran viaje?', to: 'aj_borond', if: offer('borond') },
        { t: '¿Qué tren lleva trescientos años de retraso?', to: 'aj_vonatjegy', if: offer('vonatjegy') },
        { t: '¿De quién es la colada tirada por ahí?', to: 'aj_teendo12', if: offer('teendo12') },
        { t: '¿Quién ha escrito «uh» en tu lista?', to: 'aj_kisszellem', if: offer('kisszellem') },
        { t: '¿A quién retrata esta mancha borrosa?', to: 'aj_portre', if: offer('portre') },
        { t: '¿Por qué se pega todo aquí?', to: 'aj_teendo13', if: offer('teendo13') },
        { t: '¿Y esta mancha de nata en la lista?', to: 'aj_habvero', if: offer('habvero') },
        { t: '¿Para quién es el corazón de la lista?', to: 'aj_mezessziv', if: offer('mezessziv') },
        { t: '¿Por qué se han caído los ratones?', to: 'aj_teendo14', if: offer('teendo14') },
        { t: '¿Quién ha llenado tu lista de gritos?', to: 'aj_kisocs', if: offer('kisocs') },
        { t: '¿Por qué hay un agujero en tu lista?', to: 'aj_kirakos', if: offer('kirakos') }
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
        { t: 'Tienes una carta.', to: 'kesz_level', if: ready('level'), do: handIn('level') },
        { t: 'Doce faroles brillan en la orilla.', to: 'kesz_teendo4', if: ready('teendo4'), do: handIn('teendo4') },
        { t: 'El loro está en el estante, largando.', to: 'kesz_papagaj', if: ready('papagaj'), do: handIn('papagaj') },
        { t: 'Tengo el primer mensaje en una botella.', to: 'kesz_palack', if: ready('palack'), do: handIn('palack') },
        { t: 'Doce cristales vuelven a brillar.', to: 'kesz_teendo5', if: ready('teendo5'), do: handIn('teendo5') },
        { t: 'El topo jefe ya ocupa su puesto.', to: 'kesz_vakond', if: ready('vakond'), do: handIn('vakond') },
        { t: 'Tengo el huevo. Sigue caliente.', to: 'kesz_ostojas', if: ready('ostojas'), do: handIn('ostojas') },
        { t: 'Las letras han vuelto a casa en doce libros.', to: 'kesz_teendo6', if: ready('teendo6'), do: handIn('teendo6') },
        { t: 'El búho duerme en su estante.', to: 'kesz_bagoly', if: ready('bagoly'), do: handIn('bagoly') },
        { t: 'Tengo el cuento que no tiene final.', to: 'kesz_tekercs', if: ready('tekercs'), do: handIn('tekercs') },
        { t: 'Doce luciérnagas están despiertas.', to: 'kesz_teendo7', if: ready('teendo7'), do: handIn('teendo7') },
        { t: 'Don Erizo ha llegado a su estante.', to: 'kesz_suni', if: ready('suni'), do: handIn('suni') },
        { t: 'Tengo el palacio de hadas.', to: 'kesz_tunder', if: ready('tunder'), do: handIn('tunder') },
        { t: 'Doce pingüinos ya llevan bufanda.', to: 'kesz_teendo8', if: ready('teendo8'), do: handIn('teendo8') },
        { t: 'El pingüino más pequeño está con los demás.', to: 'kesz_pingvin', if: ready('pingvin'), do: handIn('pingvin') },
        { t: 'Tengo la estrella para lo alto del árbol.', to: 'kesz_csucs', if: ready('csucs'), do: handIn('csucs') },
        { t: 'Doce torres vuelven a estar en pie.', to: 'kesz_teendo9', if: ready('teendo9'), do: handIn('teendo9') },
        { t: 'El collar de Berta tintinea en el estante.', to: 'kesz_nyakorv', if: ready('nyakorv'), do: handIn('nyakorv') },
        { t: 'Tengo el primer reloj de arena.', to: 'kesz_homokora', if: ready('homokora'), do: handIn('homokora') },
        { t: 'Doce almejas ya crían su perla.', to: 'kesz_teendo10', if: ready('teendo10'), do: handIn('teendo10') },
        { t: 'El peine de Cornelio está en su sitio.', to: 'kesz_fesu', if: ready('fesu'), do: handIn('fesu') },
        { t: 'La perla de luna brilla en el estante.', to: 'kesz_holdgyongy', if: ready('holdgyongy'), do: handIn('holdgyongy') },
        { t: 'Doce nubecitas se han despejado.', to: 'kesz_teendo11', if: ready('teendo11'), do: handIn('teendo11') },
        { t: 'La maleta de Pelusa espera en el estante.', to: 'kesz_borond', if: ready('borond'), do: handIn('borond') },
        { t: 'Tengo el billete de tren dorado.', to: 'kesz_vonatjegy', if: ready('vonatjegy'), do: handIn('vonatjegy') },
        { t: 'Doce fantasmitas flotan sin arrugas.', to: 'kesz_teendo12', if: ready('teendo12'), do: handIn('teendo12') },
        { t: 'El fantasma más pequeño flota en su estante.', to: 'kesz_kisszellem', if: ready('kisszellem'), do: handIn('kisszellem') },
        { t: 'Tengo el retrato de familia.', to: 'kesz_portre', if: ready('portre'), do: handIn('portre') },
        { t: 'Doce caramelos ya llevan lazo.', to: 'kesz_teendo13', if: ready('teendo13'), do: handIn('teendo13') },
        { t: 'El batidor de Caramela está en el estante.', to: 'kesz_habvero', if: ready('habvero'), do: handIn('habvero') },
        { t: 'Tengo el corazón de jengibre. Entero.', to: 'kesz_mezessziv', if: ready('mezessziv'), do: handIn('mezessziv') },
        { t: 'Doce ratones vuelven a corretear.', to: 'kesz_teendo14', if: ready('teendo14'), do: handIn('teendo14') },
        { t: 'El hermanito de Resorte está con los títeres.', to: 'kesz_kisocs', if: ready('kisocs'), do: handIn('kisocs') },
        { t: 'Tengo el puzle perdido.', to: 'kesz_kirakos', if: ready('kirakos'), do: handIn('kirakos') }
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
      text: c => (BHUB[c.part] ? (c.part === 14 && c.tidy ? BHUB.party : BHUB[c.part]) : c.part === 3 ? '¡Me he mudado a lo más alto! La altura no me molesta, cuelgo cabeza abajo: para mí esto es el sótano. Mis precios son astronómicos, pero todos caben en tu bolsillo. ¿Qué te pongo?'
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

  // ===== five keys: every friend lends a house, and Morgó always travels ahead "to make a start" =====
  Object.assign(nodes, {
    h_ut: {
      who: 'morgo',
      text: c => (c.part === 3 ? '¿Ves estas cinco llaves? Me las dieron cinco amigos a la hora del té. Cinco casas de vacaciones, y de cada una me dijeron: «Solo hay que ventilarla». Los conozco bien. ¡Trae tu saco! Empezamos por el mar.'
        : c.part === 4 ? 'La segunda llave está llena de tierra. Lleva a la mina de Terrón, a las profundidades, en globo. ¡No preguntes cómo! El globo tampoco lo sabe, pero le hace ilusión.'
        : c.part === 5 ? 'La tercera llave es tan grande como mi pie izquierdo. Abre la Biblioteca de los Gigantes. ¡Trae un plumero! Allí una mota de polvo se lleva entre dos.'
        : c.part === 6 ? 'La cuarta llave ha amanecido con brotes: ya tiene dos hojas. ¡Nos vamos al Bosque de las Setas! Dicen que allí las setas son comodísimas. Como experto, tendré que comprobarlo.'
        : c.part === 7 ? 'La quinta llave es de hielo, así que por una vez tenemos prisa. ¡Nos vamos al Palacio de Hielo! Dionisio avisa: la chimenea está encendida, y ojo con la escalera. También la hizo él.'
        : c.part === 8 ? 'Seis postales, seis llavecitas, y todas preguntan si la Tesorería tiene un rato. Dije que claro. La primera es de Berta, la camella. Solo pone: «Arena. Por todas partes». Eso es un grito de socorro. ¡Rumbo al Castillo de Arena! Trae crema solar, ¡también para mí!'
        : c.part === 9 ? 'La segunda postal todavía gotea. Es de Cornelio, la ballena. Solo pone: «Por favor». Según la fecha, tardó una semana en escribirlo. Nos vamos al Palacio Submarino, en globo. El globo, desde lo de la mina, ya no pregunta nada.'
        : c.part === 10 ? 'La tercera postal está borrosa, porque la escribieron llorando. Solo se lee «retraso» y «ay». ¡Nos vamos al Tren de las Nubes! Yo pago medio billete, porque medio viaje me lo paso durmiendo.'
        : c.part === 11 ? 'La cuarta postal tiene una letra preciosa, solo que tiembla de principio a fin. «Con el debido respeto, informo de que hay fantasmas en el castillo. Yo mismo lo soy». Nos vamos al Castillo Encantado. Yo no tengo miedo. Pero puedes cogerme la zarpa.'
        : c.part === 12 ? 'A la quinta postal le falta una esquina, porque Caramela la probó antes de enviarla. Luego llegó, y la probé yo. Sabe a miel. ¡Nos vamos a la Fábrica de Caramelos, Tesorería! Hoy no hace falta llevar cena.'
        : 'De la última postal saltó un muelle, directo a mi nariz. En mayúsculas pone: «¡NADA EN ESPECIAL, SOLO VENID!». Nos vamos a la Juguetería Gigante. ¿Tú entiendes algo, Tesorería? Porque yo, nada.'),
      opts: [
        { t: '¡En marcha!', to: null },
        { t: '¿Tú también vienes en el globo?', to: 'h_ut2' }
      ]
    },
    h_ut2: {
      who: 'morgo',
      text: c => (c.part < 8 ? 'Yo me adelanto y voy empezando. Sé lo que estás pensando. Pero esta vez será distinto: me llevo un despertador. ¡Dos! Para tener algo que apagar.'
        : 'Yo me adelanto y voy empezando. Despertadores no llevo más: los dos de la última vez se durmieron el uno al otro. Mejor me cuelgo un cartel: «Abierto. ¡Llamen fuerte, por favor!».'),
      opts: [
        { t: 'Allí nos vemos. Ya te despertaré.', to: null, mood: 1 },
        { t: 'Hablemos de otra cosa.', to: 'hub' }
      ]
    },

    // ===== 4: the pirate cove. Tekla, the sea serpent, is so long that she arrives in instalments =====
    kal_elso: {
      who: 'morgo',
      text: '¡Tierra! Digo, ¡tú! Te doy la bienvenida a Cala Pirata, Tesorería. A la hora del té, cinco amigos me dieron las llaves de cinco casas de vacaciones, y a todas les vendría bien un poco de orden. Me adelanté para ir empezando. Esto es el principio.',
      opts: [
        { t: '¡Qué maravilla! ¿De quién es la cala?', to: 'kal_elso2', mood: 1 },
        { t: '¿Empezando? Tienes arena en la oreja.', to: 'kal_elso3' }
      ]
    },
    kal_elso2: meet(4,
      'De Tecla, la serpiente marina. Una gran amiga, solo que larga. Llega a plazos: el martes la cabeza, el jueves la cola. A la hora del té, media Tecla ya se despedía y la otra media aún estaba saludando. Toma, un pequeño anticipo.',
      'Cuando llegue la cola, habrá orden.'),
    kal_elso3: meet(4,
      'He medido el terreno. Tumbado, que así me toca más. La cala es de Tecla, la serpiente marina, tan larga que llega a plazos. La cabeza viene el martes y la cola, el jueves. Para entonces habrás terminado. ¡Aquí tienes el anticipo!',
      'Entonces tengo hasta el jueves.'),
    kal_vege: {
      who: 'morgo',
      text: '¡Ha llegado Tecla! ¡Entera! Eso no había pasado nunca. Dice que por primera vez tiene sitio para enroscarse. Miró su cala y soltó un suspiro tan grande que media playa se mudó de sitio.',
      opts: [
        { t: 'Me alegro de que le guste.', to: 'kal_vege2', mood: 1 },
        { t: '¿Y ahora empiezo otra vez con la arena?', to: 'kal_vege2' }
      ]
    },
    kal_vege2: {
      who: 'morgo',
      text: 'Qué va, la arena nunca está fuera de su sitio. Tecla te manda una caracola. Si la soplas, la oyen todos nuestros amigos, estén donde estén. Es para emergencias, o para cuando esté listo el té. Y aquí tienes trescientas escamas. Un poco saladas.',
      opts: [
        { t: 'Cuidaré bien de la caracola.', to: null, do: once('unnep4', 300, 2) },
        { t: '¿Y ahora adónde vamos?', to: 'hub', do: once('unnep4', 300, 2) }
      ]
    },
    aj_teendo4: offerNode('teendo4',
      'Hay veinticuatro faroles en los muelles, todos apagados. Tecla vuelve a casa guiándose por su luz. Sin ellos acaba en la cala de al lado y, por educación, se queda a cenar. En la hoguera hay brasas. Con doce ya captaría la indirecta.',
      'Yo llevo las brasas.', '¿Un dragón que no sabe encender un farol?', '¡Ya hay doce encendidos!'),
    kesz_teendo4: thanksNode(
      '¡Brillan! Los habría encendido yo mismo, pero el último farol con el que lo intenté ahora es un faro. Tecla manda decir que hoy cena en casa. ¡Aquí tienes tu recompensa!',
      'Espero que ponga la mesa solo para una.'),
    aj_papagaj: offerNode('papagaj',
      'El barco tuvo un capitán. Buena persona, solo que tenía que preguntarle a su loro dónde estaba el norte. Ese pájaro sabe todos los secretos y no ha guardado ni uno. ¡Ponlo en su estante antes de que llegue a los míos!',
      'Encontraré a ese pájaro.', 'Primero quiero oír lo que cuenta.', '¡Ya está en el estante, y no se calla!'),
    kesz_papagaj: thanksNode(
      '¿Qué ha dicho de mí? ¿Que canto por las noches? ¡Calumnias! Ronco, pero con melodía. Toma tu recompensa y, si alguien pregunta, el pájaro me ha confundido con otro. Con otro dragón. Que también soy yo.',
      'Tienes una voz preciosa cuando duermes.'),
    aj_palack: offerNode('palack',
      'Una vez, cuando era pequeño, el mar trajo una botella a la orilla. Dentro venía la primera carta que recibí en mi vida. Tiene que seguir por aquí. Si das con ella, ponla en el estante y te la leo.',
      'Encontraré tu carta.', '¿Otra carta? Me van a dar uniforme de Correos.', 'La botella ya está en el estante.'),
    kesz_palack: thanksNode(
      '«¡Hola! Dicen que en el mar vive un monstruo. Soy yo. ¿Tienes un rato? Tecla». …Del susto contesté: «No». Luego mandé otra botella detrás: «Bueno, sí». Ella solo guardó la segunda. Y desde entonces tengo un rato.',
      'Menos mal que escribiste otra vez.'),

    // ===== 5: the crystal mine. Göröngy, the mole, is never lost; he only arrives somewhere else =====
    bany_elso: {
      who: 'morgo',
      text: '¡Cuidado con la cabeza! Yo también cuido la mía, por eso estoy tumbado. Te doy la bienvenida a la Mina de Cristal, Tesorería. Es de Terrón, el topo. Él nunca se pierde. Solo que a veces llega a un sitio distinto del que iba.',
      opts: [
        { t: '¡Qué maravilla! Brillan hasta las paredes.', to: 'bany_elso2', mood: 1 },
        { t: '¿Y dónde está ahora mismo?', to: 'bany_elso3' }
      ]
    },
    bany_elso2: meet(5,
      'Según Terrón, los cristales también son estrellas, pero con vértigo. Por eso viven aquí abajo. Yo estoy en lo más hondo porque es donde dejé de rodar. Toma, un pequeño anticipo. ¡Que no se te caiga, rebota un buen rato!',
      'Lo agarro bien y me pongo a ello.'),
    bany_elso3: meet(5,
      'Salió hacia mi cumpleaños, por un túnel. Hace trescientos años. Apareció en mitad del té, lleno de barro y con un ramo de raíces, y dijo: justo a tiempo. Le dimos la razón. Desde entonces va camino de casa. Toma, un pequeño anticipo.',
      'Para cuando llegue a casa, habrá orden.'),
    bany_vege: {
      who: 'morgo',
      text: '¡Terrón ha encontrado su casa! ¡A la primera! Dice que la mina brilla tanto que ya no quedaba dónde perderse. Luego se paró junto al huevo al que lleva trescientos años dando calor. Y el huevo llamó. Una vez.',
      opts: [
        { t: '¿Y vosotros qué hicisteis?', to: 'bany_vege2', mood: 1 },
        { t: '¿No serían tus tripas?', to: 'bany_vege2' }
      ]
    },
    bany_vege2: {
      who: 'morgo',
      text: 'Contestamos con otro toque. Desde entonces hay silencio, pero del bueno. No le metemos prisa: de «cinco minutitos más» nadie sabe tanto como yo. Terrón te regala su lámpara. Siempre alumbra hacia donde te esperan. Y aquí tienes trescientas escamas.',
      opts: [
        { t: '¡Mira, alumbra hacia el globo!', to: null, do: once('unnep5', 300, 2) },
        { t: 'Ahora mismo te alumbra a ti.', to: 'hub', do: once('unnep5', 300, 2) }
      ]
    },
    aj_teendo5: offerNode('teendo5',
      'Veinticuatro cristales se han apagado porque en trescientos años nadie les dijo que eran bonitos. Terrón quería, pero es corto de vista y se pasó todo ese tiempo piropeando a un cubo. En el lago hay agua de luz, que los reanima. Con doce ya se me verá la nariz.',
      'Les llevaré un poco de luz.', 'Tu nariz se ve hasta a oscuras.', '¡Ya brillan doce!'),
    kesz_teendo5: thanksNode(
      '¡Me veo la nariz! Es más grande de lo que recordaba. Y los cristales brillan como si les hubieran dado una buena noticia. También pasó Terrón, y esta vez acertó con el piropo. ¡Aquí tienes tu recompensa!',
      'Al cubo se lo diré yo, con tacto.'),
    aj_vakond: offerNode('vakond',
      'La cuadrilla de Terrón lleva trescientos años cavando sin parar. Se perdió el topo jefe, y es el único que puede decir «descanso». ¡Ponlo en su estante, por favor! Los pobres están agotados, y ya van por debajo de mi tesoro.',
      'Encontraré al jefe.', 'Podrías anunciar tú el descanso.', '¡Ya da órdenes desde el estante!'),
    kesz_vakond: thanksNode(
      '¿Oyes eso? Nada. ¡Eso es un descanso! La cuadrilla se sentó, sacó los bocadillos y por fin se puso a charlar. Resulta que dos de ellos son hermanos. Toma, tu recompensa.',
      '¡Buen provecho, cuadrilla!'),
    aj_ostojas: offerNode('ostojas',
      'Terrón no llegó tarde a mi cumpleaños por despiste. Se encontró un huevo por el camino. Estaba frío, y solo. Se sentó a su lado para darle calor, cinco minutos nada más. Ahora se ha perdido entre los montones, y Terrón no pega ojo. ¿Lo buscarías?',
      'Lo encontraré, Gruñón.', 'Cinco minutos son trescientos años, ¿no?', '¡Está en el estante, y sigue caliente!'),
    kesz_ostojas: thanksNode(
      'Caliente. Todavía. Terrón no le contó a nadie por qué llegó tarde, para que no sonara a excusa. Y yo creí que me había olvidado. Hay quien no llega porque está sentado al lado de alguien. Toma, tu recompensa.',
      'Sentémonos también un ratito a su lado.'),

    // ===== 6: the giants' library. Rozália, the giant grandmother of the cup, whispers like a thunderstorm =====
    konyv_elso: {
      who: 'morgo',
      text: '¡Chis! Estamos en una biblioteca. Es de Rosalía, la Abuela Giganta. Sí, la de la taza que yo guardaba. Tiene el susurro más bonito del mundo. Solo se caen las ventanas; las montañas se quedan donde están.',
      opts: [
        { t: '¡Qué libros! Me perdería en ellos.', to: 'konyv_elso2', mood: 1 },
        { t: '¿Estás tumbado en un libro abierto?', to: 'konyv_elso3' }
      ]
    },
    konyv_elso2: meet(6,
      'Yo ya me perdí en uno. Me eché en el capítulo tres y se me hizo de noche. Rosalía me tomó por un marcapáginas. Por fin sabe por dónde iba. Toma, un pequeño anticipo. ¡Pasa las hojas con cuidado, que hacen corriente!',
      'Empiezo de puntillas.'),
    konyv_elso3: meet(6,
      '¡Estoy leyendo! Por debajo. Así las palabras van calando. Voy por el capítulo tres, que es muy mullido. Rosalía cree que soy un marcapáginas, y no tuve valor para corregirla. Toma, un pequeño anticipo.',
      'Avísame cuando la almohada se ponga emocionante.'),
    konyv_vege: {
      who: 'morgo',
      text: 'Rosalía recorrió todos los estantes y no dijo nada. Las montañas respiraron aliviadas. Luego se sentó y sacó un cuento. Lo dejó a medias hace trescientos años, porque me dormí, y sin mí no quiso pasar la página.',
      opts: [
        { t: '¿Y esta vez lo has escuchado entero?', to: 'konyv_vege2', mood: 1 },
        { t: 'A eso lo llamo yo devolver un libro con retraso.', to: 'konyv_vege2' }
      ]
    },
    konyv_vege2: {
      who: 'morgo',
      text: 'Entero. ¡Y despierto! Va de un dragón que espera a alguien durante muchísimo tiempo. Y donde tendría que estar el final, el papel está en blanco. Rosalía te regala su pluma. Cree que entre tú y yo daremos con él. Las trescientas escamas las pongo yo.',
      opts: [
        { t: 'Le encontraremos un buen final.', to: null, do: once('unnep6', 300, 2) },
        { t: '¡Pero no te duermas antes!', to: 'hub', do: once('unnep6', 300, 2) }
      ]
    },
    aj_teendo6: offerNode('teendo6',
      'En veinticuatro libros se han borrado las letras. Sin letras, un libro es solo una almohada mal rellena, lo digo por experiencia. En el tintero gigante hay tinta fresca, y su olor las trae a casa. Con doce ya cuenta como biblioteca.',
      'Llamaré a las letras para que vuelvan.', 'O sea, que dormiste encima.', '¡Ya se pueden leer doce!'),
    kesz_teendo6: thanksNode(
      '¡Han vuelto las letras! En un libro se pusieron en fila al revés, pero así tiene más emoción: todos se presentan al final. Rosalía se alegró tanto que dio una palmada. Desde entonces busco mis cejas. ¡Aquí tienes tu recompensa!',
      'Están detrás de tu oreja izquierda.'),
    aj_bagoly: offerNode('bagoly',
      'El suplente de Rosalía es un búho. De noche debería estar despierto, pero de noche duerme. De día también, para que no se note. Lo admiro mucho. ¡Ponlo en su estante, que al menos parezca que vigila!',
      'Lo llevaré sin ruido, no se despierte.', 'Me recuerda a alguien. ¿A quién será?', '¡Ya duerme en el estante!'),
    kesz_bagoly: thanksNode(
      'Ahí está, con los ojos cerrados, y todos pasan las páginas más bajito. A eso se le llama autoridad. Le pedí consejo, pero se durmió a mitad de la respuesta. ¡Qué maestro! Toma, tu recompensa.',
      'Podríamos aprender mucho de él.'),
    aj_tekercs: offerNode('tekercs',
      'Les prometí un cuento a las estrellas. Se lo contaría, pero no sé cómo acaba: siempre me dormía antes. Rosalía me lo leía de un pergamino, y tiene que estar por aquí. Me gustaría saber si termina bien.',
      'Lo encontraré y lo miramos en compañía.', '¿Llegaste tarde a tu propio cuento?', 'El pergamino está en el estante.'),
    kesz_tekercs: thanksNode(
      'Sale un dragón sentado en su tesoro, convencido de que lo está guardando. En realidad espera a alguien. Y luego… nada, el papel en blanco. Dice Rosalía que el final no se ha perdido, es que todavía no ha pasado. Toma, tu recompensa.',
      'A lo mejor ya ha empezado.'),

    // ===== 7: the mushroom forest. Moha, the spirit of the wood, turns into a bush when looked at =====
    gomba_elso: {
      who: 'morgo',
      text: '¡Despacio, Tesorería, no mires de golpe! Este es el Bosque de las Setas, y es de Musgo, el espíritu del bosque. Es tan tímido que, si lo miran, se convierte en arbusto. A la hora del té lo estuvimos regando tres horas, hasta que caímos en la cuenta.',
      opts: [
        { t: '¡Hola, Musgo! Tu bosque es precioso.', to: 'gomba_elso2', mood: 1 },
        { t: '¿Qué arbusto es?', to: 'gomba_elso3' }
      ]
    },
    gomba_elso2: meet(7,
      '¿Lo has visto? ¡Un arbusto se ha puesto colorado! Nadie lo había saludado nunca tan bien. Yo lo intento, pero hasta ahora siempre le hablaba al arbusto equivocado. Eso sí, escuchaba de maravilla. Toma, un pequeño anticipo.',
      'Desde hoy saludo a todos los arbustos.'),
    gomba_elso3: meet(7,
      'Eso no se pregunta. Y además no lo sé. Ayer charlamos una hora entera, y luego resultó que era una zarza. ¡Saluda a todos, que daño no hace! Toma, un pequeño anticipo.',
      '¡Buenos días, arbustos! Me pongo a ello.'),
    gomba_vege: {
      who: 'morgo',
      text: '¡Musgo ha estado aquí! No de arbusto. Salió de entre los árboles, se paró a mi lado y miró lo ordenado que está todo. Yo no me atreví a girarme. Y entonces dijo una palabra. La primera en trescientos años.',
      opts: [
        { t: '¿Qué palabra?', to: 'gomba_vege2', mood: 1 },
        { t: '¿Seguro que no fue la zarza?', to: 'gomba_vege2' }
      ]
    },
    gomba_vege2: {
      who: 'morgo',
      text: 'Dijo: «Quedaos». Luego volvió a ser arbusto, pero un arbusto muy feliz. Su palacio de hadas tiene dos cuartos, y el segundo es para las visitas. Aquí está la llave, para ti y para mí. Es como un alfiler. Y trescientas escamas.',
      opts: [
        { t: '¡Gracias, Musgo! No estoy mirando.', to: null, mood: 1, do: once('unnep7', 300, 2) },
        { t: 'Tendremos que entrar por turnos.', to: 'hub', do: once('unnep7', 300, 2) }
      ]
    },
    aj_teendo7: offerNode('teendo7',
      'En el bosque duermen veinticuatro luciérnagas. De noche deberían dar luz, pero alguien roncaba, creyeron que era una tormenta y se escondieron. Quién fue, es un asunto muy oscuro. En la colmena hay miel, que las despierta. Con doce se aclarará.',
      'Yo llevo la miel.', '¿Oscuro? Yo sé quién roncaba.', '¡Ya revolotean doce!'),
    kesz_teendo7: thanksNode(
      '¡Mira, están bailando! Una se me ha posado en la nariz, se podría leer con ella. Y el asunto se ha aclarado: el que roncaba era yo. He pedido perdón a cada una por separado. ¡Aquí tienes tu recompensa!',
      '¿A cada una? Qué bonito detalle.'),
    aj_suni: offerNode('suni',
      'Don Erizo lleva trescientos años con prisa. Siempre corre y nunca llega lejos, porque por el camino olvida adónde iba. Yo creo que a un estante. ¡Ayúdalo a llegar, por favor! Me canso solo de verlo.',
      'Lo acompaño hasta allí.', 'O sea, todo lo contrario que tú.', '¡Ya está en el estante!'),
    kesz_suni: thanksNode(
      '¡Ha llegado! Miró alrededor y dijo: «¡Es aquí!». Luego preguntó qué se hace ahora. Le dije que nada. Desde entonces toma apuntes. Mañana le doy la segunda lección: lo mismo, pero tumbado. ¡Aquí tienes tu recompensa!',
      'No podía encontrar mejor maestro.'),
    aj_tunder: offerNode('tunder',
      'Musgo construyó un palacio. Tiene dos cuartos: uno para él y otro para la visita. Pero la visita nunca llegó, porque Musgo no se atrevió a decirle a nadie que lo esperaba. ¿Buscarías el palacio? Como quien no quiere la cosa.',
      'Por casualidad, voy justo hacia allí.', '¿Dos cuartos, y ya es un palacio?', 'Por casualidad, ya está en el estante.'),
    kesz_tunder: thanksNode(
      'En el segundo cuarto la cama está hecha, y en la almohada hay una tarjeta: «Gruñón». La tinta tiene trescientos años. Musgo está justo detrás, de arbusto, susurrando de alegría con todas las hojas. ¡No te gires! …Yo tampoco me giro. Es que me gotea la nariz. Toma, tu recompensa.',
      'A lo mejor te cabe el dedo gordo del pie.'),

    // ===== 8: the ice palace. Dénes, the snow giant, melts when he is moved =====
    jeg_elso: {
      who: 'morgo',
      text: '¡Cierra la puerta, que se escapa el frío! Te doy la bienvenida al Palacio de Hielo, Tesorería. Es de Dionisio, el gigante de nieve. Fortísimo, y blandísimo de corazón: si se emociona, empieza a derretirse. Por eso con él solo hablamos de temas secos.',
      opts: [
        { t: '¡Es como estar dentro de un copo de nieve!', to: 'jeg_elso2', mood: 1 },
        { t: '¿Una chimenea en un palacio de hielo?', to: 'jeg_elso3' }
      ]
    },
    jeg_elso2: meet(8,
      '¡A él no se lo digas! Una vez alguien elogió sus escaleras, y Dionisio lloró encima de dos. Por la mañana eran toboganes. Así que nadie me venga con que llorando no se llega a ninguna parte. Toma, el anticipo.',
      'Lo elogiaré, pero en seco.'),
    jeg_elso3: meet(8,
      'La hizo para las visitas. Él nunca se sienta al lado, por motivos evidentes. Se queda fuera, en la ventana, mirando lo calentitos que estamos. Dice que desde allí es desde donde mejor se ve. Toma, un pequeño anticipo.',
      'Lo saludo con la mano y me pongo a ello.'),
    jeg_vege: {
      who: 'morgo',
      text: 'Cinco llaves, ocho salas, y todo en su sitio. Te cogí prestada la caracola y la soplé. Puse la lámpara de Terrón en la ventana. Creí que habría que esperar mucho. Esperar se me da bien. Pero asómate, Tesorería: ya vienen.',
      opts: [
        { t: '¿Han venido todos?', to: 'jeg_vege2', mood: 1 },
        { t: 'Voy poniendo el té.', to: 'jeg_vege2' }
      ]
    },
    jeg_vege2: {
      who: 'morgo',
      text: 'Todos. Tecla vino entera. Terrón salió del suelo, y asegura que venía justo aquí. Rosalía saludó bajito, y solo cayeron dos carámbanos. También tenemos dos abetos. Uno es Musgo. Y Dionisio, por primera vez, ha dejado la ventana y ha entrado.',
      opts: [
        { t: '¿No se va a derretir?', to: 'jeg_vege3' },
        { t: 'Entonces ya puede subir la estrella al árbol.', to: 'jeg_vege3' }
      ]
    },
    jeg_vege3: {
      who: 'morgo',
      text: 'Gotea un poco. Dice que vale la pena. Fue él quien puso la estrella, y después nadie dijo nada durante mucho rato. Luego se abrió el huevo, solo una rendija. Alguien se asomó, bostezó y volvió a cerrar la cáscara. Igualito que yo.',
      opts: [
        { t: 'Démosle cinco minutitos más.', to: 'jeg_vege4', mood: 1 },
        { t: '¿Y el cuento? ¿Ya tiene final?', to: 'jeg_vege4' }
      ]
    },
    jeg_vege4: {
      who: 'morgo',
      text: 'Mientras tanto escribí el final, con la pluma de Rosalía. «Entonces entró alguien que no quería llevarse nada. Y se quedó». Se lo leí a todos. Es la primera vez en mi vida que llego despierto al final de un cuento. Mira a tu alrededor: duermen todos.',
      opts: [
        { t: 'Ha sido el cuento más bonito, Gruñón.', to: 'jeg_vege5', mood: 1 },
        { t: '¿Se lo contarás también a las estrellas?', to: 'jeg_vege5' }
      ]
    },
    jeg_vege5: {
      who: 'morgo',
      text: 'Las estrellas lo escucharon desde la ventana. Paco también. …En el fondo de la cesta quedaba una bufanda más, la veinticinco. Lleva tu nombre tejido, y trescientas escamas envueltas. ¡Échate, Tesorería! Hasta hoy tú trabajabas mientras yo dormía. Esta noche me quedo despierto yo.',
      opts: [
        { t: 'Vale. Pero solo cinco minutos.', to: 'jeg_vege6', do: once('unnep8', 300, 2) },
        { t: 'Buenas noches, Gruñón.', to: null, do: once('unnep8', 300, 2) }
      ]
    },
    jeg_vege6: {
      who: 'morgo',
      text: '¡Buenos días! Esos cinco minutos duraron hasta el alba, qué orgullo. Y ha llegado el correo. Mis amigos han contado por todo el mundo qué tesorería tengo. Seis postales, cada una con una petición y una llavecita.',
      opts: [
        { t: '¿Por cuál empezamos?', to: 'h_ut', mood: 1 },
        { t: 'Antes me termino el cacao.', to: null }
      ]
    },
    aj_teendo8: offerNode('teendo8',
      'Veinticuatro pingüinitos tiritan en el palacio. Juran que no tienen frío, que solo ensayan con las castañuelas. Rosalía les tejió bufandas, la cesta está junto a la chimenea. Cuando doce estén calentitos, los demás se arrimarán.',
      'Yo llevo las bufandas.', '¿No sería más fácil dar calor, dragón?', '¡Doce ya llevan la suya!'),
    kesz_teendo8: thanksNode(
      '¡Se han puesto en fila como un tendedero muy orgulloso! Podría haber calentado yo la sala, pero en un palacio de hielo queda feo. Primero se va el frío, y luego el palacio. ¡Aquí tienes tu recompensa!',
      'Les sienta bien el orgullo.'),
    aj_pingvin: offerNode('pingvin',
      'El pingüino más pequeño se pierde siempre, porque todos lo toman por una bola de nieve. Una vez casi lo lanzan, y desde entonces no se fía. ¡Ponlo con los demás, por favor! En el centro, si puede ser. Es donde más calor hace.',
      'Le haré un hueco.', 'Bola de nieve, con pico. Entendido.', '¡Ya está con los demás!'),
    kesz_pingvin: thanksNode(
      c => 'Los pingüinos se contaron unos a otros, y por primera vez les salió la cuenta. ' +
        (c.finished('takaro') ? 'Al más pequeño le he prestado mi manta verde. Imagínate, Tesorería: a él no le queda corta.' : 'De la alegría se dieron palmadas en la espalda, y se cayó la fila entera. El más pequeño pidió repetir.') + ' Toma, tu recompensa.',
      'Ahora sí que no falta nadie.'),
    aj_csucs: offerNode('csucs',
      'Dionisio tiene un abeto enorme, y hace trescientos años que no lleva estrella. Mis amigos se reunían a su alrededor cada invierno, y juraron no ponerla hasta que estuviéramos todos. Faltaba yo. ¿Buscarías esa estrella?',
      'La encontraré. Ahora ya estás aquí.', '¿Dormiste trescientos inviernos?', 'La estrella brilla en el estante.'),
    kesz_csucs: thanksNode(
      '¡Es ella! Cada invierno le sacaban brillo y la volvían a guardar en su caja. Trescientas veces. Y nadie dijo nunca: bah, dejémoslo ya. …No lloro, me derrito. Me lo ha pegado Dionisio. Toma, tu recompensa.',
      'Este año no vuelve a la caja.')
  });

  // ===== six postcards: the friends have told the world, and six more of them send a plea and a little key.
  // Clues for the end: Berta’s box, Kornél’s “Bol-dog”, Pihe’s special train, the table cloth for fourteen, the cake nobody tasted =====
  Object.assign(nodes, {
    // ===== 9: the sand castle. Berta, an old camel, always knows the way and never says it =====
    homok_elso: {
      who: 'morgo',
      text: '¡Agua! …Ah, eres tú, Tesorería. También me vale. ¡Te doy la bienvenida al Castillo de Arena! Es de Berta, la camella. Siempre sabe por dónde se va, pero nunca lo dice. Te mira y lo rumia un buen rato.',
      opts: [
        { t: '¡Menudo castillo! ¿De verdad es todo de arena?', to: 'homok_elso2', mood: 1 },
        { t: '¿Y tú cómo llegaste hasta aquí?', to: 'homok_elso3' }
      ]
    },
    homok_elso2: meet(9,
      'Hasta la última torre. Lo hizo un niño gigante, y luego lo llamaron a cenar. Berta se lo cuida desde entonces, y cada tarde mira hacia el camino. Nunca ha dicho a quién espera, pero el cubo no lo toca nadie. Toma, un pequeño anticipo.',
      'Ordenaré como si volviera mañana.'),
    homok_elso3: meet(9,
      'Seguí a Berta. Tres días dando vueltas delante de la puerta. Ella sabía que ya habíamos llegado, pero creyó que me gustaba pasear. ¡A mí! Toma, un pequeño anticipo. Me quedo en las alfombras hasta que mis pies me perdonen.',
      'Avísame cuando hagáis las paces.'),
    homok_vege: {
      who: 'morgo',
      text: 'Berta recorrió el castillo, se paró delante de mí y miró a la izquierda. No dijo nada: miraba y rumiaba. Al final eché a andar hacia allí, porque si no, aquello no acababa nunca. ¡Adivina qué había!',
      opts: [
        { t: '¿Qué había?', to: 'homok_vege2', mood: 1 },
        { t: 'Arena. Yo apuesto por arena.', to: 'homok_vege2' }
      ]
    },
    homok_vege2: {
      who: 'morgo',
      text: 'Dos hoyos mullidos a la sombra del parasol. Uno, talla dragón; el otro, justo de la tuya. Berta quería traernos aquí desde el principio. Manda una caja, pero solo se puede abrir «allí». Dónde es allí, no lo dijo. Y trescientas cincuenta escamas.',
      opts: [
        { t: 'No pregunto. Total, no lo va a decir.', to: null, do: once('unnep9', 350, 2) },
        { t: '¿Y ahora adónde vamos?', to: 'hub', do: once('unnep9', 350, 2) }
      ]
    },
    aj_teendo9: offerNode('teendo9',
      'Se han derrumbado veinticuatro torrecitas. En una me apoyé yo, y las demás siguieron mi ejemplo. Berta sabe que fui yo, pero no lo dice, solo mira. En el oasis hay arena mojada. Con doce en pie, quizá ya mire hacia otro lado.',
      'Voy a por el cubito.', 'Veinticuatro torres, una sola siesta.', '¡Doce ya están en pie!'),
    kesz_teendo9: thanksNode(
      '¡Están en pie, y todas con bandera! En una se ha instalado una lagartija, que ya se queja de las vistas. Berta asintió una vez. Viniendo de ella, es todo un discurso. ¡Aquí tienes tu recompensa!',
      'Yo también le asiento.'),
    aj_nyakorv: offerNode('nyakorv',
      'Berta nunca dice adónde va, así que le pusieron un cascabel en el collar, y la caravana lo seguía. Luego el collar se perdió. Desde entonces la caravana anda en círculos, siguiéndose a sí misma con mucha educación. ¿Lo buscarías?',
      'Voy tras el cascabel.', '¿Y nadie le preguntó adónde iba?', '¡Ya está entre los camellos!'),
    kesz_nyakorv: thanksNode(
      '¡Desde el estante se oye en todo el castillo! La caravana se paró, dio media vuelta y llegó. Resulta que llevaba trescientos años a la vuelta de la esquina. Berta lo sabía. Claro que lo sabía. Toma, tu recompensa.',
      'La próxima vez les avisamos.'),
    aj_homokora: offerNode('homokora',
      'Aquí se midieron los primeros cinco minutos del mundo, con un reloj de arena. Luego el reloj se perdió, y desde entonces todos calculan los cinco minutos a ojo. Yo también. Puede que mi ojo falle un poco. Convendría comprobarlo.',
      'Lo encuentro y los medimos.', '¿Un poco? Unos trescientos años.', 'El reloj de arena ya está en el estante.'),
    kesz_homokora: thanksNode(
      'Le di la vuelta y lo miré hasta el final. Tesorería… ¿esto son cinco minutos? ¡Pero si no es nada! Apenas te acomodas, y ya ha caído todo. …Cuántos me esperaron más que esto. Toma, tu recompensa. ¿Ves? Te la doy ya mismo.',
      'Ahora ya no hay prisa, Gruñón.'),

    // ===== 10: the palace under the sea. Kornél, a whale, speaks so slowly that one word lasts a whole hall =====
    viz_elso: {
      who: 'morgo',
      text: 'Glu. Digo: ¡te doy la bienvenida al Palacio Submarino, Tesorería! Es de Cornelio, la ballena. Es como una montaña de grande, y habla como cae la nieve: bajito, despacio, y cuando te das cuenta, ya lleva un rato.',
      opts: [
        { t: '¡Precioso! ¿Aquí se limpia nadando?', to: 'viz_elso2', mood: 1 },
        { t: '¿Y qué está diciendo ahora mismo?', to: 'viz_elso3' }
      ]
    },
    viz_elso2: meet(10,
      'No hace falta: bajo las cúpulas el suelo está seco, y hay aire. Lo sopla Cornelio cada mañana, de un solo suspiro. Si una ventana te guiña el ojo, no es una ventana: es él. Toma, un pequeño anticipo.',
      'Le devuelvo el guiño y me pongo a ello.'),
    viz_elso3: meet(10,
      'Esta mañana empezó una palabra. De momento va por «Feeee». Puede salir feria, fecha o felpudo; a mí cualquiera me haría ilusión. No le meto prisa, a mí tampoco me la meten. Toma, un pequeño anticipo.',
      'Cuando la termine, habrá orden.'),
    viz_vege: {
      who: 'morgo',
      text: '¡Chis, escucha! Desde que llegamos, Cornelio ha estado diciendo una sola palabra, y acaba de terminarla: «Fe-liz». ¿Lo has oído, Tesorería? Has puesto orden, y está feliz. Un discurso corto, pero lloraron todos. Aquí abajo, claro, cuesta notarlo.',
      opts: [
        { t: '¡Yo también, Cornelio!', to: 'viz_vege2', mood: 1 },
        { t: '¿Seguro que eso era el final?', to: 'viz_vege2' }
      ]
    },
    viz_vege2: {
      who: 'morgo',
      text: 'Ahora está cogiendo mucho aire. Puede que haya continuación, hacia fin de mes. Mientras tanto te manda una burbuja. Lleva dentro su risa: bajita, pero larguísima. Y aquí tienes trescientas cincuenta escamas. ¡Sacúdeles el agua!',
      opts: [
        { t: 'Guardo la burbuja para un día de fiesta.', to: null, do: once('unnep10', 350, 2) },
        { t: '¿Y ahora adónde vamos?', to: 'hub', do: once('unnep10', 350, 2) }
      ]
    },
    aj_teendo10: offerNode('teendo10',
      'En el palacio se aburren veinticuatro almejas. Cerraron la boca porque no tenían de qué hablar. Con un solo grano de arena hacen una perla. Así reuní yo mi tesoro: me tumbé encima de algo y esperé.',
      'Yo llevo los granos de arena.', 'O sea, que eres una almeja enorme.', '¡Doce ya crían su perla!'),
    kesz_teendo10: thanksNode(
      '¡Se han abierto, y todas presumen de perla! Una me pidió que se la sujetara un minuto mientras se estiraba. Se la devolví. Tesorería, soy un dragón, ¡y se la devolví! Aquí tienes tu recompensa.',
      'Qué orgullo, Gruñón.'),
    aj_fesu: offerNode('fesu',
      'Cornelio tiene un peine. Pelo, no. Una vez le pregunté para qué lo quería, y me lo explicó durante dos semanas, con mucha paciencia: peina las olas. Desde que se perdió, el mar va despeinado. ¿Lo buscarías?',
      'Lo encuentro y peinamos el mar.', '¿Dos semanas? ¿Y seguiste despierto?', '¡Ya está entre los peines!'),
    kesz_fesu: thanksNode(
      '¡Mira qué agua! Con la raya en medio, bien derecha. Luego Cornelio me peinó también las púas, y hoy todos los peces se giran a mi paso. Toma tu recompensa, ¡y dime que me queda bien!',
      'Te queda muy bien, Gruñón.'),
    aj_holdgyongy: offerNode('holdgyongy',
      'Hay aquí una perla que de noche brilla como la luna. Cornelio solo se duerme a su lado, y hace trescientos años que no la encuentra. Yo sé lo que es echar de menos algo con lo que arroparte. ¿Se la buscarías?',
      'La encontraré, para que por fin duerma.', 'Tú duermes bien hasta sin lamparita.', 'Ya brilla en el estante.'),
    kesz_holdgyongy: thanksNode(
      '¿Sabes de qué salió? De un grano de arena que estorbaba. Pero la almeja no lo echó: lo fue arropando, un poquito cada noche. …Yo también llevaba mucho tiempo tumbado y estorbando, Tesorería. Y tú tampoco me echaste. Toma, tu recompensa.',
      'Mira, tú también brillas.'),

    // ===== 11: the cloud railway. Pihe, the stationmaster, a small nervous cloud, rains when a train is late =====
    felho_elso: {
      who: 'morgo',
      text: c => '¡Cuidado, el suelo también es nube! Te doy la bienvenida al Tren de las Nubes, Tesorería. La jefa de estación es Pelusa. ' +
        (c.finished('takaro') ? 'No la polilla, sino una nubecita. ' : 'Una nubecita redonda. ') + 'Es muy maja, y muy nerviosa: si un tren se retrasa, llueve. Hoy ya me he secado tres veces.',
      opts: [
        { t: '¡Qué bonito! Saludan desde el tren.', to: 'felho_elso2', mood: 1 },
        { t: '¿Y se retrasan mucho los trenes?', to: 'felho_elso3' }
      ]
    },
    felho_elso2: meet(11,
      '¡Devuélveles el saludo! Pelusa aplaude a cada tren que sale y abraza a cada tren que llega. Es húmedo, pero sienta bien. Dice que una jefa de estación está para eso: para que haya alguien en el andén. Toma, un pequeño anticipo.',
      'Saludo y me pongo a ello.'),
    felho_elso3: meet(11,
      'Dos minutos, a veces tres. Para Pelusa eso ya es motivo de diluvio. Por eso aquí todos llevan paraguas, y eso que la lluvia normal vive mucho más abajo. Toma, un pequeño anticipo. ¡Guárdalo rápido, que en medio minuto llega el siguiente!',
      'Me doy prisa, no vaya a llover por mí.'),
    felho_vege: {
      who: 'morgo',
      text: 'Hoy todos los trenes han llegado en punto. ¡Todos! Pelusa miró su reloj, luego el horario, luego otra vez el reloj. Y rompió a llorar.',
      opts: [
        { t: '¿Por qué? ¡Si no hubo retrasos!', to: 'felho_vege2', mood: 1 },
        { t: 'Voy a por el paraguas.', to: 'felho_vege2' }
      ]
    },
    felho_vege2: {
      who: 'morgo',
      text: '¡De alegría! También es lluvia, pero acaba en arcoíris. Luego anunció un tren especial, destino: «Secreto». Le pregunté adónde iba y se puso toda rosa. A ti te da su silbato: si lo soplas, seguro que alguien te espera. Y trescientas cincuenta escamas.',
      opts: [
        { t: 'Así ya no pierdo ningún tren.', to: null, do: once('unnep11', 350, 2) },
        { t: '¿Y ahora adónde vamos?', to: 'hub', do: once('unnep11', 350, 2) }
      ]
    },
    aj_teendo11: offerNode('teendo11',
      'Hay veinticuatro nubecitas de morros, porque alguien dijo una vez que hacía un día gris. Se lo tomaron a pecho. Al pie del arcoíris hay pintura, eso las anima. Si se despejan doce, ya cuenta como sol.',
      'Les llevo un poco de color.', '¿Y quién fue ese alguien, Gruñón?', '¡Doce ya sonríen!'),
    kesz_teendo11: thanksNode(
      '¡Se han despejado! Una se puso naranja y anunció que desde hoy es una puesta de sol. No le llevé la contraria. Yo también me pasé trescientos años diciendo que ya me levantaba. ¡Aquí tienes tu recompensa!',
      'Y es una puesta de sol preciosa.'),
    aj_borond: offerNode('borond',
      'Pelusa lleva trescientos años queriendo viajar. Hasta hizo la maleta, pero siempre espera a que los demás lleguen a casa. Entretanto, la maleta se perdió. ¿La buscarías? Que al menos el equipaje descanse.',
      'Se la encontraré.', 'En ese tiempo habría llegado a pie.', '¡Ya está en el estante, bien cerrada!'),
    kesz_borond: thanksNode(
      'Se abrió sin querer. Llevaba sesenta pañuelos y un bañador. ¡Una nube que sueña con el mar! La invité a la cala de Tecla. Dijo que irá en cuanto llegue el último tren. Hasta entonces espero con ella, que eso se me da bien. Toma, tu recompensa.',
      'No hay mejor compañía de viaje.'),
    aj_vonatjegy: offerNode('vonatjegy',
      'Hay un tren en vía muerta. Lleva trescientos años sin salir porque le falta un pasajero, y Pelusa no lo deja irse sin él. Quién es, lo dice el billete dorado, pero se extravió. Pobre, debe de estar muerto de vergüenza.',
      'Averigüemos quién es.', 'Creo que ya sé quién puede ser.', 'Tengo el billete. ¡Léelo!'),
    kesz_vonatjegy: thanksNode(
      '«Un dragón, ventanilla». Era yo. …Le llevé el billete a Pelusa. Lo picó, silbó, y el tren salió, con trescientos años de retraso. Y Pelusa no lloró. Pero alguien tenía que hacerlo. Toma, tu recompensa.',
      '¡Buen viaje, Gruñón! Yo te despido.'),

    // ===== 12: the haunted castle. Lepedő úr, a ghost butler with perfect manners, is afraid of everything =====
    szellem_elso: {
      who: 'morgo',
      text: 'Te doy la bienvenida al Castillo Encantado, Tesorería. Pero bajito: Don Sábano, el mayordomo, es un fantasma de modales impecables, y le da miedo todo. Esta mañana se miró al espejo, no vio a nadie y se desmayó.',
      opts: [
        { t: '¡Buenos días, Don Sábano! Solo vengo a ordenar.', to: 'szellem_elso2', mood: 1 },
        { t: 'Veo que a ti ya te han hecho la cama.', to: 'szellem_elso3' }
      ]
    },
    szellem_elso2: meet(12,
      '¿Lo has visto? Hizo una reverencia detrás de la cortina. Luego le pidió perdón a la cortina. Dice que se alegra infinitamente de verte y que, a ser posible, no estornudes. Toma, un pequeño anticipo. ¡Que no tintinee, por favor!',
      'Empiezo de puntillas.'),
    szellem_elso3: meet(12,
      'Don Sábano en persona me ahuecó la almohada. Se asustó de las plumas y saltó a la lámpara. Desde allí me dio las buenas noches, con una reverencia perfecta. Nunca me habían atendido así. Toma, un pequeño anticipo.',
      'Lo ayudo a bajar y me pongo a ello.'),
    szellem_vege: {
      who: 'morgo',
      text: 'Don Sábano recorrió el castillo él solo. ¡Sin vela! Luego vino a verme, pálido de angustia, a informar de un problema: desde la mañana no le da miedo nada. Teme haberse estropeado.',
      opts: [
        { t: '¡Dile que eso se llama valentía!', to: 'szellem_vege2', mood: 1 },
        { t: '¿Y si le hago «uuuh»?', to: 'szellem_vege2' }
      ]
    },
    szellem_vege2: {
      who: 'morgo',
      text: 'Se calmó y se puso a planchar un mantel enorme, para catorce. Le pregunté a quién esperamos. «Temo que se me escape», contestó, y se fue por la pared. Te manda su campanilla: tócala, y él pasará el miedo por ti. Y trescientas cincuenta escamas.',
      opts: [
        { t: 'No hay regalo más cortés.', to: null, do: once('unnep12', 350, 2) },
        { t: '¿Para catorce? ¿Y ahora adónde vamos?', to: 'hub', do: once('unnep12', 350, 2) }
      ]
    },
    aj_teendo12: offerNode('teendo12',
      'Eso no es ropa sucia, Tesorería, son veinticuatro fantasmitas. Se arrugaron durmiendo. Con arrugas no se puede flotar, solo yacer con pena. En el caldero se calienta la plancha. Con doce ya se levanta una buena corriente.',
      'Les plancharé las penas.', 'Tú también amaneces bastante arrugado.', '¡Doce ya flotan sin arrugas!'),
    kesz_teendo12: thanksNode(
      '¡Flotan, recién planchados y con raya! Uno aún estaba calentito, y me lo eché por encima. Soltó una risita. Don Sábano los miraba conmovido, y el vapor solo lo asustó dos veces. ¡Aquí tienes tu recompensa!',
      'Un fantasma tibio es la mejor manta.'),
    aj_kisszellem: offerNode('kisszellem',
      'Lo escribió el fantasma más pequeño. Aprende a ulular, pero de momento solo le sale preguntando: «¿Uh?». Si alguien contesta «¿Cómo dices?», se apura y se esconde. Se ha vuelto a esconder. ¿Lo buscarías?',
      'Lo busco, y hasta me asusto.', '¿Uh? Digo: ¿dónde?', '¡Ya flota en el estante!'),
    kesz_kisszellem: thanksNode(
      'Le pedimos que enseñara lo que sabe. Miró a su alrededor, vio tanto orden y se le escapó: «¡Uuuh!». ¡Perfecto! Don Sábano saltó a la repisa de la chimenea y aplaudió desde allí. Toma, tu recompensa.',
      'Yo también me asusté. Palabra.'),
    aj_portre: offerNode('portre',
      'Don Sábano tiene un solo retrato de familia, porque el pintor se rindió: la familia es transparente, y él no paró de temblar. Ahora se ha extraviado. A ti no se atrevió a decírtelo. Me pidió que te lo pidiera. Te lo pido, por favor.',
      'Lo buscaré con mucho gusto.', '¿Familia transparente? La tengo calada.', 'Ya está entre los retratos.'),
    kesz_portre: thanksNode(
      'Aquí están todos, un poco borrosos. Pero ¿quién es ese grandullón rojo del fondo, en el sofá? …Pero si soy yo. Dormido. Detrás vienen los nombres, y junto al mío pone: «De la familia. Se ruega no despertar». Toma, tu recompensa.',
      'Es tu mejor retrato, Gruñón.'),

    // ===== 13: the sweets factory. Karamella, a round bear, tastes everything before she gives it away =====
    cukor_elso: {
      who: 'morgo',
      text: '¿Mmm? Perdón, tengo la boca llena. ¡Te doy la bienvenida a la Fábrica de Caramelos, Tesorería! Es de Caramela, la osa. Es redonda como un dónut y todo lo prueba antes que nadie. Hasta los picaportes. Uno sabe a fresa.',
      opts: [
        { t: '¡Huele a gloria! ¿Qué picaporte es?', to: 'cukor_elso2', mood: 1 },
        { t: '¿Duermes en un malvavisco?', to: 'cukor_elso3' }
      ]
    },
    cukor_elso2: meet(13,
      'Dice Caramela que lo busques, ¡que es parte de la receta! Según ella, el mundo se sostiene porque alguien lo probó y asintió. Hace un rato te olisqueó a ti, y asintió con ganas. Toma, un pequeño anticipo. No es comestible.',
      'Lástima. Pues me pongo a ello.'),
    cukor_elso3: meet(13,
      'Esta ya es mi segunda cama. La primera era de algodón de azúcar y desapareció por la noche sin dejar rastro. Caramela investigó y encontró uno. En mi lengua, rosa. Toma, un pequeño anticipo. Se pega un poco.',
      'Lo lavo y me pongo a ello.'),
    cukor_vege: {
      who: 'morgo',
      text: 'Caramela ha horneado toda la noche. Algo gigantesco, no cabe por la puerta. ¿Y sabes qué es lo más raro? ¡No lo ha probado! Se sentó delante, le temblaba la nariz, y no birló ni una miga.',
      opts: [
        { t: 'Seguro que es para algo muy importante.', to: 'cukor_vege2', mood: 1 },
        { t: '¿Lo probamos por ella?', to: 'cukor_vege2' }
      ]
    },
    cukor_vege2: {
      who: 'morgo',
      text: 'Le pregunté para quién era. «¡Para nadie!», dijo, y me metió un dónut en la boca. Al tragármelo, ya no recordaba la pregunta. Te manda su cuchara favorita, porque dice que ordenas con muy buen gusto. Y trescientas cincuenta escamas. Con azúcar glas.',
      opts: [
        { t: 'Qué honor. Y qué rico.', to: null, do: once('unnep13', 350, 2) },
        { t: '¿Y ahora adónde vamos?', to: 'hub', do: once('unnep13', 350, 2) }
      ]
    },
    aj_teendo13: offerNode('teendo13',
      'Veinticuatro caramelos tiritan sin envoltorio. Ayer me apoyé en uno y seguimos juntos hasta la comida. Majo, pero muy apegado. En el rollo grande hay celofán. Con doce envueltos ya podré pasar entre ellos.',
      'Y a cada uno, su lazo.', 'Al menos no te aburriste a solas.', '¡Doce ya llevan lazo!'),
    kesz_teendo13: thanksNode(
      '¿Oyes cómo crujen? Cada vez que paso a su lado, todos se arreglan el lazo. Yo también me probé el celofán. Dice Caramela que daría el pego como regalo. ¡Aquí tienes tu recompensa!',
      '¡Pero que nadie te desenvuelva!'),
    aj_habvero: offerNode('habvero',
      'El batidor de Caramela es tan rápido que una vez montó la nata hasta hacerla nube. La nube salió por la ventana y encontró trabajo en el tren. ¡Sí, era Pelusa! Todavía manda decir que echa de menos ese sonido. ¿Buscarías el batidor?',
      'Removeré cielo y nata.', 'O sea, ¿que Pelusa es comestible?', '¡Ya descansa entre los batidores!'),
    kesz_habvero: thanksNode(
      'Caramela montó enseguida un bol de nata, solo por oírlo. Abrimos la ventana para que se oyera también allá arriba. Al minuto empezó a llover. Tesorería, ¡era dulce! Toma, tu recompensa.',
      'Entonces Pelusa lo oyó.'),
    aj_mezessziv: offerNode('mezessziv',
      'Caramela lo prueba todo. Solo hay un corazón de jengibre en el mundo al que nunca le dio un mordisco. Lo hizo hace trescientos años para alguien, y no dice para quién. Solo que aún no ha venido a recogerlo. ¿Lo buscarías?',
      'Lo encontraré, y sin morderlo.', '¿Seguro que no te lo comiste tú?', 'El corazón está en el estante, entero.'),
    kesz_mezessziv: thanksNode(
      'No le falta ni una miga. Y mira lo que pone en letras de azúcar: «Para quien despierte a Gruñón». Lleva trescientos años esperando, Tesorería. A ti. …No lloro, es sirope. Toma, tu recompensa también.',
      'Ni en sueños me lo como.'),

    // ===== 14: the giant toy shop. Rugó, the jack-in-the-box, cannot whisper; everybody is hiding a birthday =====
    jatek_elso: {
      who: 'morgo',
      text: '¡Me has desenvuelto! Digo: ¡te doy la bienvenida a la Juguetería Gigante, Tesorería! Es de Resorte, que vive en una caja y no sabe susurrar. Hace un momento saltó y gritó: «¡NO HAY NINGÚN SECRETO!». Y eso que no pregunté.',
      opts: [
        { t: '¡Qué grande es todo! ¿O he encogido yo?', to: 'jatek_elso2', mood: 1 },
        { t: '¿Qué haces en una caja de regalo?', to: 'jatek_elso3' }
      ]
    },
    jatek_elso2: meet(14,
      'Dice Resorte que quien juega tiene siempre justo el tamaño que le gustaría. Yo he crecido un poco. Aunque puede que fuera el dónut. Toma, un pequeño anticipo. Parece dinero de juguete, pero es de verdad.',
      '¡Pues juguemos a ordenar!'),
    jatek_elso3: meet(14,
      'Era justo de mi talla, y hasta trae almohada. Resorte me dijo que no me moviera de aquí y que no mirara detrás de la casa de muñecas. Luego se puso a silbar muy fuerte. Qué costumbres tan raras. Toma, un pequeño anticipo.',
      'No pregunto nada. Me pongo a ello.'),
    jatek_vege: {
      who: 'morgo',
      text: '¡Acércate, Tesorería! Todo está en su sitio, y aun así pasa algo. Hay un silencio como cuando doce aguantan la respiración a la vez. Y de la caja de Resorte ha salido una voz: «¡AQUÍ NO HAY NADIE!».',
      opts: [
        { t: '¡Vamos a verlo!', to: 'jatek_vege2', mood: 1 },
        { t: 'Seguro que solo es el viento.', to: 'jatek_vege2' }
      ]
    },
    jatek_vege2: {
      who: 'morgo',
      text: '«¡SORPRESA!» Resorte saltó antes que nadie, mucho antes del «tres». Luego, de detrás de la casa de muñecas, todos: Tecla, Terrón, Rosalía, Dionisio, Berta, Pelusa, Caramela. Don Sábano se asustó de sí mismo. En la ventana guiñó un ojo Cornelio, y un arbusto aplaudió.',
      opts: [
        { t: '¡Feliz cumpleaños, Gruñón!', to: 'jatek_vege3', mood: 1 },
        { t: '¿Qué, ya adivinas qué día es hoy?', to: 'jatek_vege3' }
      ]
    },
    jatek_vege3: {
      who: 'morgo',
      text: 'Mi cumpleaños. Trescientos me pasé durmiendo. Y siempre vino alguien, comió un trozo de tarta sin hacer ruido y me arropó. Las seis postales eran solo para que no estorbara mientras lo preparaban. ¿Tú lo sabías, Tesorería?',
      opts: [
        { t: 'Ni una palabra. ¡Lo juro!', to: 'jatek_vege4' },
        { t: 'Resorte lo susurró. Se enteró todo el mundo.', to: 'jatek_vege4' }
      ]
    },
    jatek_vege4: {
      who: 'morgo',
      text: 'Luego Cornelio acabó su frase. Yo creía que contaba que estaba feliz. Y era solo el principio: «¡Fe-liz cum-ple-a-ños, Gru-ñón!». En la tarta ardían mil trescientas velas. De un soplido acabé con todas. Y con la cortina.',
      opts: [
        { t: 'La cortina no cuenta. ¿Qué pediste?', to: 'jatek_vege5', mood: 1 },
        { t: '¡Muy bien! La próxima, hacia fuera.', to: 'jatek_vege5' }
      ]
    },
    jatek_vege5: {
      who: 'morgo',
      text: 'Quise pedir algo que me faltara. Busqué y busqué, y no encontré nada. Luego me preguntaron cuándo es tu cumpleaños, y no lo sabía. Así que parto el mío contigo. Desde hoy, este día también es tuyo. Da de sobra para dos.',
      opts: [
        { t: 'Es el mejor regalo que me han hecho.', to: 'jatek_vege6', mood: 1 },
        { t: '¿La tarta también va a medias?', to: 'jatek_vege6' }
      ]
    },
    jatek_vege6: {
      who: 'morgo',
      text: 'Luego abrimos la caja de Berta. Había un mapa que nunca le había enseñado a nadie. Salen todos los caminos del mundo, y todos llevan a la sala del tesoro. Berta me miró y dijo: «A casa». ¡Lo dijo! Don Sábano se desmayó, pero con mucha cortesía.',
      opts: [
        { t: '¿Entonces nos vamos a casa?', to: 'jatek_vege7' },
        { t: 'Voy a reventar la burbuja de Cornelio.', to: 'jatek_vege7' }
      ]
    },
    jatek_vege7: {
      who: 'morgo',
      text: 'A casa ya iremos mañana. Aún sigue el baile, y la risa de Cornelio no ha terminado. Pero toma esto: quinientas escamas, con lazo, y una llave, la duodécima. No es de vacaciones: es la del tesoro. Mañana te llevo yo el cacao. Si me levanto.',
      opts: [
        { t: 'Y si no, ya te despertaré yo.', to: null, mood: 1, do: once('unnep14', 500, 3) },
        { t: '¡A bailar, Gruñón! Sentado también vale.', to: null, do: once('unnep14', 500, 3) }
      ]
    },
    aj_teendo14: offerNode('teendo14',
      'A veinticuatro ratones se les acabó la cuerda y se cayeron de lado. A mí no me parece grave, pero Resorte dice que corretear les sienta bien. En la caja de llaves están las de cuerda. ¡A mí no me des cuerda, por favor!',
      'Solo les daré cuerda a los ratones.', '¿De qué tamaño sería tu llave?', '¡Doce ya corretean!'),
    kesz_teendo14: thanksNode(
      '¡Corren en círculos, y se nota que tienen prisa por llegar! Le pregunté a uno adónde. «¡Ahora te lo digo!», contestó, y salió disparado. Desde entonces ha vuelto dieciséis veces a disculparse. ¡Aquí tienes tu recompensa!',
      'Te has cansado de mirarlos, ¿verdad?'),
    aj_kisocs: offerNode('kisocs',
      'Lo dictó Resorte. «¡BUSCA A MI HERMANITO!» El pequeño también vive en una caja, pero nunca ha saltado, porque espera el momento adecuado. Y Resorte se los quita todos. ¿Lo buscarías? Con cuidado, es tímido.',
      'Lo busco y espero con él.', 'Eso lo oyeron hasta en el desierto.', '¡Ya está entre los títeres!'),
    kesz_kisocs: thanksNode(
      'Nos sentamos ante el estante, en silencio. De pronto se abrió la caja, y se asomó. Despacio, sin ruido, justo a tiempo. Resorte se emocionó tanto que se olvidó de saltar. ¡Un minuto entero! Luego se acordó. Toma, tu recompensa.',
      'Hay momentos que merecen la espera.'),
    aj_kirakos: offerNode('kirakos',
      'Hay aquí un puzle que nadie ha podido terminar, porque le falta una pieza. Resorte sabe qué sale en él, pero cuando iba a decirlo, alguien le cerró la caja a toda prisa. Me pica mucho la curiosidad. ¿Lo buscarías?',
      'Lo encuentro y lo montamos.', '¿Se la cerró? Interesante. ¿Por qué será?', 'Está en el estante, casi entero.'),
    kesz_kirakos: thanksNode(
      '¡Salimos todos, alrededor de una tarta enorme! Falta una sola pieza, justo a mi lado. Resorte saltó: «¡ES EL SITIO DE LA TESORERÍA!». Y es verdad que tiene tu forma. Toma, tu recompensa. ¿Qué estaremos celebrando con tantas ganas?',
      'Ni me lo imagino, Gruñón.')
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
