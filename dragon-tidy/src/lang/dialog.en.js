L.loading('en');
// Sárkányrend – conversations with Morgó (dragon) and Bogyó (bat merchant).
// Plain data + tiny helpers; no DOM, no THREE. The engine supplies ctx (see CONTRACT2 / dialog brief).
// Option order is part of the save format (once-options are stored by index): append, never reorder.
(function () {
  'use strict';

  // ---------- quests ----------
  const quests = {
    csesze: {
      title: 'Granny Giant’s Teacup, Back Where It Belongs',
      hint: 'Find the giant teacup and put it on the Goblets shelf.',
      done: c => c.placed('orias_csesze')
    },
    erme: {
      title: 'Forty Percent of the Coins, Chested',
      hint: 'Carry coins to the chests that match their colour until you reach 40%.',
      done: c => c.pct >= 40
    },
    koszive: {
      title: 'A Shelf for Grumble’s Heart',
      hint: 'Find Grumble’s Spare Stone Heart and put it on the Gems shelf.',
      done: c => c.placed('morgo_koszive')
    },
    bolt: {
      title: 'Buy Something from Berry',
      hint: 'Spend at least one scale at Berry’s stall.',
      done: c => c.spent > 0
    },
    konyvek: {
      title: 'One Full Bookshelf',
      hint: 'Put all six books on the Books shelf.',
      done: c => c.shelfDone(2)
    },
    takaro: {
      title: 'The Case of the Egg Blanket',
      hint: 'Put 25 relics in their places: the blanket is somewhere at the bottom of the pile.',
      done: c => c.relics >= 25
    },
    // the glass garden
    locsol: {
      part: 2, title: 'Twelve Thirsty Flowers',
      hint: 'Fill the can at the fountain and water twelve flowers.',
      done: c => c.part === 2 && c.chores >= 12
    },
    kanna: {
      part: 2, title: 'The Dozing Teapot to its shelf',
      hint: 'Find the Dozing Teapot and put it on the Teapots shelf.',
      done: c => c.placedHere('alvo_kanna')
    },
    disz: {
      part: 2, title: 'Something Pretty for the Garden',
      hint: 'Buy a garden decoration from Berry and leave it out.',
      done: c => c.part === 2 && c.decor > 0
    },
    szarka: {
      part: 2, title: 'Shoo the magpie away twice',
      hint: 'When the magpie lands, go over and catch it before it carries off its loot.',
      done: c => c.birds >= 2
    },
    flotta: {
      part: 2, title: 'Captain Duck and His Ship',
      hint: 'Captain Duck belongs on the Toys shelf, the paper boat on the Ships shelf.',
      done: c => c.placedHere('kacsa_kapitany') && c.placedHere('papirhajo')
    },
    tojasok: {
      part: 2, title: 'A Full Egg Shelf',
      hint: 'Put all six eggs on the Eggs shelf.',
      done: c => c.part === 2 && c.shelfHere(4)
    },
    // the star tower
    csillagok: {
      part: 3, title: 'Wake Twelve Stars',
      hint: 'Gather stardust at the big telescope and light twelve stars.',
      done: c => c.part === 3 && c.chores >= 12
    },
    parna: {
      part: 3, title: 'Grumble’s Favourite Pillow',
      hint: 'Find Grumble’s pillow and put it on the Pillows shelf.',
      done: c => c.placedHere('sarkany_parna')
    },
    torta: {
      part: 3, title: 'The Forgotten Birthday',
      hint: 'Find the birthday cake and put it on the Cakes shelf.',
      done: c => c.placedHere('szuletesnapi_torta')
    },
    level: {
      part: 3, title: 'The Three-Hundred-Year-Old Letter',
      hint: 'Find the mailbox that still has a letter in it and put it on the Mailboxes shelf.',
      done: c => c.placedHere('elveszett_level')
    },
    // pirate cove: Tekla, the sea serpent
    teendo4: {
      part: 4, title: 'Twelve Jetty Lanterns',
      hint: 'Take embers from the campfire and light twelve lanterns on the jetties.',
      done: c => c.part === 4 && c.chores >= 12
    },
    papagaj: {
      part: 4, title: 'The Captain’s Parrot',
      hint: 'Find the captain’s parrot and put it on the Parrots shelf.',
      done: c => c.placedHere('kapitany_papagaj')
    },
    palack: {
      part: 4, title: 'The Very First Message in a Bottle',
      hint: 'Find the very first message in a bottle and put it on the Bottle Post shelf.',
      done: c => c.placedHere('elso_palackposta')
    },
    // crystal mine: Göröngy, the mole
    teendo5: {
      part: 5, title: 'Twelve Faded Crystals',
      hint: 'Scoop light-water from the lake and pour it over twelve faded crystals.',
      done: c => c.part === 5 && c.chores >= 12
    },
    vakond: {
      part: 5, title: 'The Chief Mole Back on Duty',
      hint: 'Find the chief mole and put it on the Moles shelf.',
      done: c => c.placedHere('vezer_vakond')
    },
    ostojas: {
      part: 5, title: 'An Egg That Is Still Warm',
      hint: 'Find the prehistoric egg and put it on the Fossils shelf.',
      done: c => c.placedHere('oskori_tojas')
    },
    // giants’ library: Rozália, the giant grandmother
    teendo6: {
      part: 6, title: 'Twelve Faded Books',
      hint: 'Draw ink from the giant inkwell and refill the letters of twelve faded books.',
      done: c => c.part === 6 && c.chores >= 12
    },
    bagoly: {
      part: 6, title: 'The Sleeping Librarian',
      hint: 'Find the sleeping owl and put it on the Owls shelf.',
      done: c => c.placedHere('alvo_bagoly')
    },
    tekercs: {
      part: 6, title: 'The Story Without an Ending',
      hint: 'Find the unfinished scroll and put it on the Scrolls shelf.',
      done: c => c.placedHere('befejezetlen_tekercs')
    },
    // mushroom forest: Moha, the spirit of the wood
    teendo7: {
      part: 7, title: 'Twelve Sleepy Fireflies',
      hint: 'Take honey from the hive and wake twelve fireflies with it.',
      done: c => c.part === 7 && c.chores >= 12
    },
    suni: {
      part: 7, title: 'Mr Hedgehog Finally Arrives',
      hint: 'Find Mr Hedgehog and put him on the Hedgehogs shelf.',
      done: c => c.placedHere('suni_ur')
    },
    tunder: {
      part: 7, title: 'The Two-Room Fairy Palace',
      hint: 'Find the fairy palace and put it on the Fairy Houses shelf.',
      done: c => c.placedHere('tunder_palota')
    },
    // ice palace: Dénes, the snow giant
    teendo8: {
      part: 8, title: 'Twelve Shivering Penguin Chicks',
      hint: 'Take a scarf from the basket by the fireplace and wrap up twelve penguin chicks.',
      done: c => c.part === 8 && c.chores >= 12
    },
    pingvin: {
      part: 8, title: 'The Smallest Penguin',
      hint: 'Find the smallest penguin and put it on the Penguins shelf.',
      done: c => c.placedHere('legkisebb_pingvin')
    },
    csucs: {
      part: 8, title: 'A Star for the Top of the Tree',
      hint: 'Find the star ornament and put it on the Baubles shelf.',
      done: c => c.placedHere('csillagdisz')
    },
    // the sand castle: Berta, the camel
    teendo9: {
      part: 9, title: 'Twelve Crumbled Sand Towers',
      hint: 'Scoop wet sand at the edge of the oasis and rebuild twelve sand towers.',
      done: c => c.part === 9 && c.chores >= 12
    },
    nyakorv: {
      part: 9, title: 'Mabel’s Jingling Collar',
      hint: 'Find Mabel’s collar and put it on the Camels shelf.',
      done: c => c.placedHere('berta_nyakorve')
    },
    homokora: {
      part: 9, title: 'The First Five Minutes',
      hint: 'Find the very first hourglass and put it on the Hourglasses shelf.',
      done: c => c.placedHere('elso_homokora')
    },
    // the palace under the sea: Kornél, the whale
    teendo10: {
      part: 10, title: 'Twelve Bored Clams',
      hint: 'Take grains of sand from the big bowl and give them to twelve bored clams.',
      done: c => c.part === 10 && c.chores >= 12
    },
    fesu: {
      part: 10, title: 'A Comb for a Bald Whale',
      hint: 'Find Cornelius’s comb and put it on the Combs shelf.',
      done: c => c.placedHere('kornel_fesuje')
    },
    holdgyongy: {
      part: 10, title: 'The Pearl That Was Tucked In',
      hint: 'Find the moon pearl and put it on the Pearls shelf.',
      done: c => c.placedHere('holdgyongy')
    },
    // the cloud railway: Pihe, the cloud
    teendo11: {
      part: 11, title: 'Twelve Sulking Little Clouds',
      hint: 'Scoop paint at the foot of the rainbow and colour in twelve little grey clouds.',
      done: c => c.part === 11 && c.chores >= 12
    },
    borond: {
      part: 11, title: 'The Stationmaster’s Suitcase',
      hint: 'Find Fluff’s suitcase and put it on the Suitcases shelf.',
      done: c => c.placedHere('pihe_borondje')
    },
    vonatjegy: {
      part: 11, title: 'The Train That Is Still Waiting',
      hint: 'Find the golden train ticket and put it on the Train Tickets shelf.',
      done: c => c.placedHere('arany_vonatjegy')
    },
    // the haunted castle: Lepedő úr, the ghost butler
    teendo12: {
      part: 12, title: 'Twelve Crumpled Little Ghosts',
      hint: 'Heat the iron at the cauldron and smooth out twelve crumpled little ghosts.',
      done: c => c.part === 12 && c.chores >= 12
    },
    kisszellem: {
      part: 12, title: 'Boo, with a Question Mark',
      hint: 'Find the smallest ghost and put it on the Ghosts shelf.',
      done: c => c.placedHere('legkisebb_szellem')
    },
    portre: {
      part: 12, title: 'The Blurry Family Picture',
      hint: 'Find the family portrait and put it on the Portraits shelf.',
      done: c => c.placedHere('csaladi_portre')
    },
    // the sweets factory: Karamella, the baking bear
    teendo13: {
      part: 13, title: 'Twelve Shivering Sweets',
      hint: 'Tear cellophane off the big roll and wrap up twelve sweets.',
      done: c => c.part === 13 && c.chores >= 12
    },
    habvero: {
      part: 13, title: 'The Whisk That Whipped Up a Cloud',
      hint: 'Find Toffee’s whisk and put it on the Whisks shelf.',
      done: c => c.placedHere('karamella_habveroje')
    },
    mezessziv: {
      part: 13, title: 'The Heart Nobody Has Bitten',
      hint: 'Find the gingerbread heart and put it on the Gingerbread shelf.',
      done: c => c.placedHere('sziv_mezeskalacs')
    },
    // the giant toy shop: Rugó, the jack-in-the-box
    teendo14: {
      part: 14, title: 'Twelve Run-Down Toy Mice',
      hint: 'Take keys from the box of keys and wind up twelve toy mice.',
      done: c => c.part === 14 && c.chores >= 12
    },
    kisocs: {
      part: 14, title: 'The Little Brother Too Shy to Pop Out',
      hint: 'Find Boing’s little brother and put him on the Puppets shelf.',
      done: c => c.placedHere('rugo_kisocsese')
    },
    kirakos: {
      part: 14, title: 'The Picture with a Piece Missing',
      hint: 'Find the lost jigsaw and put it on the Jigsaws shelf.',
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
      { t: 'I’ll pass on this one for now.', to: 'megbizasok' }
    ]
  });
  const thanksNode = (text, a) => ({
    who: 'morgo', text, opts: [
      { t: a, to: 'hub', mood: 1 },
      { t: 'I’ll be on my way.', to: null }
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
      : { t, to: 'tal_rossz' })).concat({ t: 'Let me think about it.', to: 'hub' })
  });

  // ---------- the five halls of the five keys, and the six of the postcards ----------
  const HALLKEY = { 4: 'kal', 5: 'bany', 6: 'konyv', 7: 'gomba', 8: 'jeg', 9: 'homok', 10: 'viz', 11: 'felho', 12: 'szellem', 13: 'cukor', 14: 'jatek' }; // node prefixes: <key>_elso, <key>_vege
  // Morgó's greeting: tidy, from 75 %, from 50 %, from 25 %, before that; then the closing question
  const HUB = {
    4: ['It’s so tidy here that the tide wipes its feet before it comes in.',
      'I lay down on the beach to sunbathe. A wave came, had a look at me, and politely went round.',
      'I gave the pirate ship’s wheel a turn. It’s still aground, but now it’s aground in the right direction.',
      'I held a shell to my ear so I could hear the sea. Then I remembered it was right behind me.',
      'Do you hear the waves? They come and go all day and never put a single thing away. Kindred spirits.',
      ' What can I do for you? My feet are in the sand, but my ears are free.'],
    5: ['Every crystal is shining and the mine carts are standing in line. The echo said “Goodness!” And nobody had said anything.',
      'I counted the stalactites. One of them twice, because it grew while I was at it.',
      'I sat down in a mine cart. The mine cart sat down too. Now we’re both having a rest.',
      'There’s never a morning down here. I’ve been looking for a place like this for three hundred years.',
      'Careful, it’s dark! Or my eyes are shut. Wait, I’ll check. …It’s dark as well.',
      ' What can I do for you? Quietly, the echo repeats everything.'],
    6: ['Every book is in its place. It’s so quiet, you can hear the alphabet lining up.',
      'I took a book out and put it back. In the same place! Rosalind says that makes me an assistant librarian.',
      'I read a whole page today. It was a picture, but it was a whole one.',
      'Giants write even their small letters large. A dragon fits quite comfortably behind a comma.',
      'Shh! No running, no shouting and no snoring in here. I’m keeping two out of three.',
      ' What can I do for you? Whisper, or Rosalind will whisper too.'],
    7: ['The forest is tidy! The mushrooms are standing up straight, and the snails have been rushing. All the way to here.',
      'I walked across the rope bridge. Afterwards the bridge asked for a short break.',
      'A snail has set off to visit me. It sent word that it’ll be here next week. Finally, somebody who can keep up a decent pace.',
      'Around here every leaf stays where it fell, and people come to admire it. When I do that, they send a treasurer.',
      'This mushroom is soft. I only wanted to try it. I’ve been trying it since the day before yesterday.',
      ' What can I do for you? The mushroom’s bouncy, but I’m listening.'],
    8: ['Quiet, they’re asleep! I’m on guard. I spent three hundred years practising how not to move, and at last it’s useful. Six postcards have come too, but let’s whisper about those.',
      'I tried the slide. I’m no good at going up, but at going down I’m extremely gifted.',
      'Did you see my breath? It turned into a little cloud. By the time I’d thought of a name, it had gone. It was nice, though.',
      'The penguins gathered round because they thought I was a stove. I didn’t correct them. I am one, a little.',
      'Brrr. My tail’s already at the fireplace. The rest of me will be along shortly.',
      ' What can I do for you? Come closer to the fire!'],
    9: ['The desert is tidy! Every grain of sand in its place. I asked them all, and not one complained.',
      'I strolled over to the oasis for a drink, and the oasis waited. Don’t try that with a mirage!',
      'I tried to sit on a flying carpet. It looked me up and down and said it was a fitted carpet.',
      'I saw a mirage: everything in it was tidy. I went closer, and it was still tidy. It turned out you’d simply been there.',
      'No need to beat the carpets here. By the time you put one back, there’d be just as much sand on it. A wise place.',
      ' What can I do for you? It’s hot, I’m thinking slowly.'],
    10: ['Every pearl in place, the seahorses in line. A whole shoal of fish swam through the hall today, and not one of them bumped into anything.',
      'A seahorse invited me for a ride. We sized each other up for a long time, then agreed we’d rather walk.',
      'An octopus introduced itself to me. We shook hands eight times, and by the end we were firm friends.',
      'Everybody talks in bubbles down here. So do I, in my sleep. Fluently, I’m told.',
      'I crawled into this clam, and it tried to pull the lid over me straight away. I’ve never had such a thoughtful bed.',
      ' What can I do for you? If I bubble, that means yes.'],
    11: ['Every train’s on time to the minute! One of them even whistled at me this morning. What can I say, cloud suits me.',
      'They’re flying a kite at the look-out. A dragon one. I waved at it for an hour, but it never waved back. Young dragons today!',
      'I asked a weathercock for advice. It agreed with me on everything. Then the wind changed.',
      'The clouds are queuing up for me to lie on them. My belly has never been so popular.',
      'Ever lain on a cloud? It’s like being hugged by nothing. I know all about nothing, and this is the real thing.',
      ' What can I do for you? Gently, Fluff starts raining easily.'],
    12: ['The castle’s so tidy, the ghosts have to go next door to be scared.',
      'Everyone set out to haunt at midnight, and they asked me along. I looked it up: it can be done lying down.',
      'A ghost went right through me last night. It apologised, and remarked that I’m very comfortable on the inside too.',
      'The cats here have nine lives, and they sleep through all nine. Now that’s what I call time management!',
      'A bed with curtains! If I draw them, nobody can see me sleeping. They can only hear me. In the next village too.',
      ' What can I do for you? Quietly, Sheetsworth’s up on the chandelier as it is.'],
    13: ['Every sweet’s in its place, and I only ate three. Three small ones. And a big one. And the big one’s box.',
      'Toffee wanted to tie a bow round my waist, but the ribbon ran out. It’s the nicest way anyone’s ever told me I look well.',
      'I sat down on a gummy bear. When I got up, we both got up.',
      'Toffee gave everyone a toothbrush. Mine has a long handle, and until now they swept the corridor with it.',
      'I’m lying on a marshmallow. Either I’m sinking or it’s growing. Neither of us likes to ask.',
      ' What can I do for you? I can listen with my mouth full.'],
    14: ['We partied until dawn, and I was awake the whole time! Now I’ll lie down for a bit. For once, everyone knows why.',
      'Something’s going on here. When I turn round, everyone starts whistling, and half a balloon is sticking out of Boing’s box.',
      'The tin soldiers saluted me. I saluted back, so they did too. We’ve been at it since noon, and nobody dares to stop.',
      'I got into a toy car. My big toe did, that is. The rest of me went on foot.',
      'I woke up in a gift box. It seems somebody is about to get very lucky.',
      ' What can I do for you? Whisper: if Boing hears it, everybody hears it.']
  };
  const hallSay = c => HUB[c.part][c.tidy ? 0 : c.herePct >= 75 ? 1 : c.herePct >= 50 ? 2 : c.herePct >= 25 ? 3 : 4];
  const BHUB = {
    4: 'I’ve dropped anchor! They took my beam for a mast, and I didn’t correct them. Every customer here is a sailor, and every sailor haggles. You’re not a sailor, are you? What can I get you?',
    5: 'A decent place at last! Dark, damp, and there’s ceiling everywhere. My mother would be proud. Don’t look at the crystals too long, they distract from the goods. What can I get you?',
    6: 'Shh! One has to sell in a whisper here. I don’t do lending, but I must say the idea of late fees has moved me deeply. What can I get you, dear reader? Customer, I mean.',
    7: 'I’ve just spent half an hour haggling with a bush. A tough opponent: it didn’t say a word, and in the end it won. At least you talk. What can I get you?',
    8: 'Frosty greetings! My glasses have steamed up, so everybody looks like a regular. I don’t sell scarves, they’re giving them away here. As a businessman, I’m appalled. Otherwise it’s lovely. What can I get you?',
    9: 'I’m trading in an upturned bucket! Some would say I’ve sunk low, but I hang upside down, so I’ve come up in the world. Don’t ask me for sand, customers here bring their own, in their shoes. What can I get you?',
    10: 'Blub! Excuse me, it’s catching. All my goods are waterproof down here, only my account book got soaked. So everyone starts with a clean sheet today, even you. What can I get you?',
    11: 'I’ve moved in next to a trampoline. Customers come, go, come, go, and never once reach for their pockets. And they all think I’m on my way down. What can I get you before you bounce off?',
    12: 'At last, a castle where a bat isn’t a guest but family! Nine cousins of mine are hanging in the attic, and they all want a discount. I tell every one of them: “Boo-hoo.” What can I get you?',
    13: 'Everyone here hands out sweets, and here I am asking scales for useful things. It’s a tough trade! But at last something has stayed in my waistcoat pocket: a caramel got stuck in it. What can I get you?',
    14: 'I’ve opened a shop in a shop! …Why are you looking at me like that? I’m not up to anything. I blew up those thirty balloons purely for my own pleasure, and no more questions, or I’ll let it slip. What can I get you?',
    party: 'I gave Grumble a cabbage for his birthday. A whole one! He asked what he owed me. I said: nothing. From a merchant, that’s a serious word. I’ve been lying down ever since. Hanging, I mean. What can I get you?'
  };
  const meet = (n, text, a, pay = n > 8 ? 120 : 100) => ({
    who: 'morgo', text, opts: [
      { t: a, to: null, do: once('ismer' + n, pay) },
      { t: 'I’d like to ask something else.', to: 'hub', do: once('ismer' + n, pay) }
    ]
  });

  const nodes = {
    // ===== Morgó: first meeting =====
    elso: {
      who: 'morgo',
      text: 'Hrrr… who’s there? If you’re a robber, the exit’s behind you. If you’ve brought the bill, I’m not home. But if you’re the new treasurer, tiptoe, please. I’m in the middle of some extremely important nothing.',
      opts: [
        { t: 'I’m the new treasurer. Delighted to be here!', to: 'elso_kedves', mood: 1 },
        { t: 'Is this a treasury, or did a cart tip over?', to: 'elso_pimasz', mood: -1 },
        { t: 'I’m here about the job. What does it pay?', to: 'elso_uzlet' },
        { t: 'Go back to sleep, I’ll come back later.', to: null }
      ]
    },
    elso_kedves: {
      who: 'morgo',
      text: 'Such manners! I am Grumble: lord of this hall, its crowning glory and its largest piece of furniture. Nobody has greeted me that nicely in three hundred years. Or at all, to be fair.',
      opts: [
        { t: 'So what’s the job?', to: 'elso_kozos' },
        { t: 'Then it was about time.', to: 'elso_kozos' }
      ]
    },
    elso_pimasz: {
      who: 'morgo',
      text: 'A tipped cart! I’ll have you know there’s a strict system here: everything is exactly where it fell. I’m Grumble, and I greatly admire courage. After lunch. Before lunch, less so.',
      opts: [
        { t: 'I’ll be cheeky after lunch too, then. What’s the job?', to: 'elso_kozos' },
        { t: 'Sorry, that slipped out. How can I help?', to: 'elso_kozos', mood: 1 }
      ]
    },
    elso_uzlet: {
      who: 'morgo',
      text: 'Straight to business, I like that. I’m Grumble, your employer. I pay in scales: they fall off me and land on you. You get some for everything you put away, and freshness is guaranteed.',
      opts: [
        { t: 'Deal. What needs doing?', to: 'elso_kozos' },
        { t: 'Shed scales? I’ve had worse wages.', to: 'elso_kozos' }
      ]
    },
    elso_kozos: {
      who: 'morgo',
      text: 'Simple: coins go in the chest of their own colour, relics go on their own shelf. I supervise. With my eyes shut, it’s more thorough that way. Here, twenty scales in advance. Careful, they’re still warm.',
      opts: [
        { t: 'Thank you, I’ll get started!', to: null, do: once('morgo_ismer', 20) },
        { t: 'First, I have a question.', to: 'hub', do: once('morgo_ismer', 20) }
      ]
    },

    // ===== Morgó: hub =====
    hub: {
      who: 'morgo',
      text: c => {
        const say = HUB[c.part] ? hallSay(c) : c.part === 3 ? (c.tidy ? 'Every star is in its place, every cake is on its shelf. If I sneezed now, I might blow them all the way to the Moon. But I won’t.'
          : c.herePct >= 75 ? 'Last night I counted the stars. I woke up at eleven. That’s a personal best.'
          : c.herePct >= 50 ? 'The big planet machine is turning again! I thought it was broken. It turns out one of my socks was in the way.'
          : c.herePct >= 25 ? 'It’s so quiet up here, you can hear the clouds saying hello to each other.'
          : 'Shh! The stars are asleep. I’m trying too, but somebody keeps clattering. Oh, it’s you? Then clatter away.')
          : c.part === 2 ? (c.tidy ? 'Look at this garden! For three hundred years I thought the fountain was just a very nervous puddle.'
          : c.herePct >= 75 ? 'Yesterday a butterfly landed on my nose. I did not sneeze. It was my greatest achievement in three hundred years.'
          : c.herePct >= 50 ? 'You can hear the fountain again! It used to splash like someone counting money.'
          : c.herePct >= 25 ? 'Another palm tree turned up underneath one of the palm trees. They were both very surprised.'
          : 'Oh, the sun’s out! I only lay down for five minutes. Tell me next week when they’re up.')
          : c.won ? 'I’m awake! In the morning! I even went for a walk: there AND back. Didn’t step in a single thing. How about that, treasurer?'
          : c.pct >= 95 ? 'Only a few clinks to go. Look, one of my eyes is completely open! All right, half open. But it’s a very alert half.'
          : c.pct >= 75 ? 'Treasurer, we have an echo! The pile must have been swallowing it. I said hello, and it said hello back. Very well-bred voice.'
          : c.pct >= 50 ? 'It’s half tidy. Or half messy, depending on which eye I open. Today I opened the cheerful one.'
          : c.pct >= 25 ? 'Imagine, I rolled over in my sleep and not one sceptre poked me in the ribs. It felt odd. I rather missed it.'
          : c.pct >= 10 ? 'There’s floor showing in one of the corners. I’d forgotten we had a floor. It’s quite handsome.'
          : 'Hrrr… is that you, treasurer? Something clinked. I do hope it was you, and not my left knee again.';
        const tail = c.mood >= 8 ? ' Come closer, you may even have my warm side.'
          : c.mood <= 2 ? ' Well, what do you want? Keep it short, and preferably kind.'
          : HUB[c.part] ? HUB[c.part][5]
          : c.part === 3 ? ' What can I do for you? Whispering is fine.'
          : c.part === 2 ? ' What can I do for you? I’m not getting up from the sunny spot.'
          : c.won ? ' What can I do for you? I could even do it standing up.'
          : ' What can I do for you, lying down?';
        return say + tail;
      },
      opts: [
        { t: 'Do you have any errands for me?', to: 'megbizasok' },
        { t: 'Tell me a bit about yourself!', to: 'temak' },
        { t: 'Let’s talk about your treasures!', to: 'kincsek' },
        { t: 'I’d like a riddle, or some good advice.', to: 'talanyok' },
        { t: 'I’m off. Sweet dreams!', to: null },
        { t: 'What’s behind the door?', to: 'k_ajto', if: c => c.part === 1 && c.exists && c.won },
        { t: 'What’s a hot-air balloon doing in the garden?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy },
        { t: 'Where does the balloon go from here?', to: 'h_ut', if: c => c.part >= 3 && c.part < 14 && c.tidy && c.flag(c.part === 3 ? 'torony_unnep' : 'unnep' + c.part) }
      ]
    },

    // ===== Morgó: errands =====
    megbizasok: {
      who: 'morgo',
      text: c => {
        const a = activeIds(c);
        if (a.length) return 'Let’s see what’s on your plate: ' + a.map(id => '“' + quests[id].title + '”').join(', ') + '. No rush. I have never rushed anyone, least of all me.';
        if (offered(c).length) return 'Errands? I have a few. I even wrote a list, but I slept on it and now it’s stuck to my face. Hold on, I’ll read it off.';
        return 'I’m out of errands, you’ve done the lot. Your only remaining duty is to let me say thank you now and then.';
      },
      opts: [
        { t: 'What’s this teacup on the list?', to: 'aj_csesze', if: offer('csesze') },
        { t: 'What’s the story with the coins?', to: 'aj_erme', if: offer('erme') },
        { t: 'What does “heart, urgent” mean?', to: 'aj_koszive', if: offer('koszive') },
        { t: 'Why is Berry’s name written here?', to: 'aj_bolt', if: offer('bolt') },
        { t: 'What happened to your books?', to: 'aj_konyvek', if: offer('konyvek') },
        { t: 'I’ve finished something!', to: 'beadas', if: c => activeIds(c).some(id => isReady(c, id)) },
        { t: 'Let’s talk about something else.', to: 'hub' },
        { t: 'I’d better go, work awaits.', to: null },
        { t: 'Why are the flowers hanging their heads?', to: 'aj_locsol', if: offer('locsol') },
        { t: 'Who is this Dozing Teapot?', to: 'aj_kanna', if: offer('kanna') },
        { t: 'Isn’t the garden pretty enough yet?', to: 'aj_disz', if: offer('disz') },
        { t: 'Why is there a feather stuck to the list?', to: 'aj_szarka', if: offer('szarka') },
        { t: 'What’s this about a fleet?', to: 'aj_flotta', if: offer('flotta') },
        { t: 'What’s wrong with the eggs?', to: 'aj_tojasok', if: offer('tojasok') },
        { t: 'Why aren’t the stars shining?', to: 'aj_csillagok', if: offer('csillagok') },
        { t: 'What’s missing from under your head?', to: 'aj_parna', if: offer('parna') },
        { t: 'What’s this date, underlined three times?', to: 'aj_torta', if: offer('torta') },
        { t: 'Are you expecting a letter?', to: 'aj_level', if: offer('level') },
        { t: 'Why is the beach so dark?', to: 'aj_teendo4', if: offer('teendo4') },
        { t: 'Why does your list say “hush”?', to: 'aj_papagaj', if: offer('papagaj') },
        { t: 'What’s this drawing of a bottle?', to: 'aj_palack', if: offer('palack') },
        { t: 'Why are the crystals so pale?', to: 'aj_teendo5', if: offer('teendo5') },
        { t: 'Who’s hammering under the ground?', to: 'aj_vakond', if: offer('vakond') },
        { t: 'Why does your list say “lukewarm”?', to: 'aj_ostojas', if: offer('ostojas') },
        { t: 'Where did the letters in the books go?', to: 'aj_teendo6', if: offer('teendo6') },
        { t: 'Who’s the “deputy” on your list?', to: 'aj_bagoly', if: offer('bagoly') },
        { t: 'Why does your list end in three dots?', to: 'aj_tekercs', if: offer('tekercs') },
        { t: 'Why is the forest so dark at night?', to: 'aj_teendo7', if: offer('teendo7') },
        { t: 'Who ran right across your list?', to: 'aj_suni', if: offer('suni') },
        { t: 'What did that bush whisper to you?', to: 'aj_tunder', if: offer('tunder') },
        { t: 'Whose beak is chattering?', to: 'aj_teendo8', if: offer('teendo8') },
        { t: 'Who’s missing from the penguins?', to: 'aj_pingvin', if: offer('pingvin') },
        { t: 'Why is the top of the tree empty?', to: 'aj_csucs', if: offer('csucs') },
        { t: 'Who leaned on the towers?', to: 'aj_teendo9', if: offer('teendo9') },
        { t: 'What’s a bell doing on your list?', to: 'aj_nyakorv', if: offer('nyakorv') },
        { t: 'Why is “five minutes” in a frame?', to: 'aj_homokora', if: offer('homokora') },
        { t: 'Why are the clams yawning?', to: 'aj_teendo10', if: offer('teendo10') },
        { t: 'What does a whale need a comb for?', to: 'aj_fesu', if: offer('fesu') },
        { t: 'Why did you draw a moon on the list?', to: 'aj_holdgyongy', if: offer('holdgyongy') },
        { t: 'Why are those little clouds sulking?', to: 'aj_teendo11', if: offer('teendo11') },
        { t: 'Who’s getting ready for a big trip?', to: 'aj_borond', if: offer('borond') },
        { t: 'Which train is three hundred years late?', to: 'aj_vonatjegy', if: offer('vonatjegy') },
        { t: 'Whose laundry is lying all over the place?', to: 'aj_teendo12', if: offer('teendo12') },
        { t: 'Who wrote “boo?” on your list?', to: 'aj_kisszellem', if: offer('kisszellem') },
        { t: 'Who’s this blurry smudge meant to be?', to: 'aj_portre', if: offer('portre') },
        { t: 'Why is everything so sticky here?', to: 'aj_teendo13', if: offer('teendo13') },
        { t: 'What’s this frothy spot on the list?', to: 'aj_habvero', if: offer('habvero') },
        { t: 'Who’s that heart on the list for?', to: 'aj_mezessziv', if: offer('mezessziv') },
        { t: 'Why have the mice fallen over?', to: 'aj_teendo14', if: offer('teendo14') },
        { t: 'Who’s been shouting all over your list?', to: 'aj_kisocs', if: offer('kisocs') },
        { t: 'Why is there a hole in your list?', to: 'aj_kirakos', if: offer('kirakos') }
      ]
    },
    beadas: {
      who: 'morgo',
      text: ['Already? I’m still reading the top of the list. Well, let’s hear it!', 'Finished? Wait, I want to be sitting up for this. …Fine, lying down will do.'],
      opts: [
        { t: 'The teacup is up there with the goblets.', to: 'kesz_csesze', if: ready('csesze'), do: handIn('csesze') },
        { t: 'Forty percent of the coins are in the chests.', to: 'kesz_erme', if: ready('erme'), do: handIn('erme') },
        { t: 'Your stone heart is purring on its shelf.', to: 'kesz_koszive', if: ready('koszive'), do: handIn('koszive') },
        { t: 'I bought something from Berry.', to: 'kesz_bolt', if: ready('bolt'), do: handIn('bolt') },
        { t: 'All six books are where they belong.', to: 'kesz_konyvek', if: ready('konyvek'), do: handIn('konyvek') },
        { t: 'I found your blanket.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'I’ll tell you later.', to: 'hub' },
        { t: 'Twelve flowers are in bloom.', to: 'kesz_locsol', if: ready('locsol'), do: handIn('locsol') },
        { t: 'Your teapot is dozing on the shelf.', to: 'kesz_kanna', if: ready('kanna'), do: handIn('kanna') },
        { t: 'The garden has a new decoration.', to: 'kesz_disz', if: ready('disz'), do: handIn('disz') },
        { t: 'The magpie left empty-beaked, twice.', to: 'kesz_szarka', if: ready('szarka'), do: handIn('szarka') },
        { t: 'The captain and his ship are in port.', to: 'kesz_flotta', if: ready('flotta'), do: handIn('flotta') },
        { t: 'All six eggs are sitting on the shelf.', to: 'kesz_tojasok', if: ready('tojasok'), do: handIn('tojasok') },
        { t: 'Twelve stars have woken up.', to: 'kesz_csillagok', if: ready('csillagok'), do: handIn('csillagok') },
        { t: 'I found your pillow.', to: 'kesz_parna', if: ready('parna'), do: handIn('parna') },
        { t: 'I found the cake.', to: 'kesz_torta', if: ready('torta'), do: handIn('torta') },
        { t: 'You’ve got mail.', to: 'kesz_level', if: ready('level'), do: handIn('level') },
        { t: 'Twelve lanterns are shining on the shore.', to: 'kesz_teendo4', if: ready('teendo4'), do: handIn('teendo4') },
        { t: 'The parrot’s on the shelf, telling everyone everything.', to: 'kesz_papagaj', if: ready('papagaj'), do: handIn('papagaj') },
        { t: 'I’ve got the very first message in a bottle.', to: 'kesz_palack', if: ready('palack'), do: handIn('palack') },
        { t: 'Twelve crystals are shining again.', to: 'kesz_teendo5', if: ready('teendo5'), do: handIn('teendo5') },
        { t: 'The chief mole has taken up its post.', to: 'kesz_vakond', if: ready('vakond'), do: handIn('vakond') },
        { t: 'I’ve got the egg. It’s still warm.', to: 'kesz_ostojas', if: ready('ostojas'), do: handIn('ostojas') },
        { t: 'The letters have come home to twelve books.', to: 'kesz_teendo6', if: ready('teendo6'), do: handIn('teendo6') },
        { t: 'The owl is asleep on its shelf.', to: 'kesz_bagoly', if: ready('bagoly'), do: handIn('bagoly') },
        { t: 'I’ve found the story without an ending.', to: 'kesz_tekercs', if: ready('tekercs'), do: handIn('tekercs') },
        { t: 'Twelve fireflies are awake.', to: 'kesz_teendo7', if: ready('teendo7'), do: handIn('teendo7') },
        { t: 'Mr Hedgehog has arrived at his shelf.', to: 'kesz_suni', if: ready('suni'), do: handIn('suni') },
        { t: 'I’ve found the fairy palace.', to: 'kesz_tunder', if: ready('tunder'), do: handIn('tunder') },
        { t: 'Twelve penguins are wearing scarves.', to: 'kesz_teendo8', if: ready('teendo8'), do: handIn('teendo8') },
        { t: 'The smallest penguin is back among the others.', to: 'kesz_pingvin', if: ready('pingvin'), do: handIn('pingvin') },
        { t: 'I’ve got the star for the top of the tree.', to: 'kesz_csucs', if: ready('csucs'), do: handIn('csucs') },
        { t: 'Twelve towers are standing again.', to: 'kesz_teendo9', if: ready('teendo9'), do: handIn('teendo9') },
        { t: 'Mabel’s collar is jingling on its shelf.', to: 'kesz_nyakorv', if: ready('nyakorv'), do: handIn('nyakorv') },
        { t: 'I’ve got the very first hourglass.', to: 'kesz_homokora', if: ready('homokora'), do: handIn('homokora') },
        { t: 'Twelve clams are growing pearls.', to: 'kesz_teendo10', if: ready('teendo10'), do: handIn('teendo10') },
        { t: 'Cornelius’s comb is in its place.', to: 'kesz_fesu', if: ready('fesu'), do: handIn('fesu') },
        { t: 'The moon pearl is glowing on its shelf.', to: 'kesz_holdgyongy', if: ready('holdgyongy'), do: handIn('holdgyongy') },
        { t: 'Twelve little clouds have cheered up.', to: 'kesz_teendo11', if: ready('teendo11'), do: handIn('teendo11') },
        { t: 'Fluff’s suitcase is waiting on the shelf.', to: 'kesz_borond', if: ready('borond'), do: handIn('borond') },
        { t: 'I’ve got the golden train ticket.', to: 'kesz_vonatjegy', if: ready('vonatjegy'), do: handIn('vonatjegy') },
        { t: 'Twelve little ghosts are floating smoothly.', to: 'kesz_teendo12', if: ready('teendo12'), do: handIn('teendo12') },
        { t: 'The smallest ghost is hovering on its shelf.', to: 'kesz_kisszellem', if: ready('kisszellem'), do: handIn('kisszellem') },
        { t: 'I’ve got the family portrait.', to: 'kesz_portre', if: ready('portre'), do: handIn('portre') },
        { t: 'Twelve sweets have got their bows.', to: 'kesz_teendo13', if: ready('teendo13'), do: handIn('teendo13') },
        { t: 'Toffee’s whisk is resting on its shelf.', to: 'kesz_habvero', if: ready('habvero'), do: handIn('habvero') },
        { t: 'I’ve got the gingerbread heart. Uneaten.', to: 'kesz_mezessziv', if: ready('mezessziv'), do: handIn('mezessziv') },
        { t: 'Twelve toy mice are running again.', to: 'kesz_teendo14', if: ready('teendo14'), do: handIn('teendo14') },
        { t: 'Boing’s little brother is with the puppets.', to: 'kesz_kisocs', if: ready('kisocs'), do: handIn('kisocs') },
        { t: 'I’ve got the lost jigsaw.', to: 'kesz_kirakos', if: ready('kirakos'), do: handIn('kirakos') }
      ]
    },
    elfogadva: {
      who: 'morgo',
      text: ['I knew I could count on you. Meanwhile I’ll do my part and keep an ear out. The left one is especially alert.',
        'Splendid! I’ll cross it off the list. Or rather, you will. I don’t have a pen, only claws.',
        'Thank you. If you get stuck, wake me up! If you don’t get stuck, please don’t.'],
      opts: [
        { t: 'I have one more question.', to: 'hub' },
        { t: 'I’m on it.', to: null }
      ]
    },
    aj_csesze: offerNode('csesze',
      'A giant’s granny once came to tea. She left her teacup behind, and I promised to look after it. I’ve been looking for it ever since, mostly lying down. Would you put it back with the goblets?',
      'I’d be happy to look for it.', 'Searching lying down? I’d better take over.', 'It’s already on the shelf!'),
    kesz_csesze: thanksNode(
      'There it is! With both sugar lumps still in it! You see, that’s how you look after a thing: never lay a claw on it. Take these scales, and a little wisdom on the side. Granny would be proud of you.',
      'Lovely teacup. I’m glad it turned up.'),
    aj_erme: offerNode('erme',
      'Those coins should have been gathered up ages ago. I don’t expect perfection, forty percent will do. I’ve run at forty percent my whole life, and look at me!',
      'Forty percent it is.', 'I’m looking, and I’ll aim for fifty.', 'Forty? I’m already past that!'),
    kesz_erme: thanksNode(
      'Forty percent! The spot under my belly where the gold used to be has gone cool. Lovely. Like the other side of the pillow. Here’s your reward: you earned it fair and square.',
      'Go on, roll over and enjoy it!'),
    aj_koszive: offerNode('koszive',
      'I have a spare stone heart. It cracked once, so I took it out and put it down somewhere… you know how it is around here. If you find it, put it with the gems! Gently. It purrs.',
      'I’ll take good care of it.', 'So you’ve lost your heart. I see.', 'It’s already purring on the shelf!'),
    kesz_koszive: thanksNode(
      'Hear that? It’s purring. I thought it only made a noise when I stepped on it. Seems it just needed a place of its own. …I’m not crying, the candle’s smoky. Take your scales and look the other way!',
      'That really is a very smoky candle.'),
    aj_bolt: offerNode('bolt',
      'Berry’s a decent bat, but when nobody buys anything, the sighing goes on all night. Upside down, straight into my ear. Buy something, anything at all, for the sake of my beauty sleep!',
      'All right, I’ll buy something.', 'So I shop and you get to sleep. Fine.', 'I’ve already bought something!'),
    kesz_bolt: thanksNode(
      'So that’s why the sighing stopped! Now it’s humming. That’s worse, but your intentions were noble, so the reward is yours. You didn’t happen to see any earplugs for sale?',
      'I’ll ask next time.'),
    aj_konyvek: offerNode('konyvek',
      'My books have wandered off. One bites, one talks, and one must never be opened, so naturally everybody opens it. Herd them back onto their shelf, all six!',
      'I’ll round up the flock.', 'It bites? Then I’d like some gloves.', 'All six are already in place!'),
    kesz_konyvek: thanksNode(
      'All six, and standing up, too! From now on I shall read in the evenings. I’ve never made it past the first sentence, but with six books, that’s six sentences. You’ve earned your reward.',
      'I’d gladly read you the second sentence.'),

    // ===== Morgó: about himself =====
    temak: {
      who: 'morgo',
      text: ['About me? My favourite subject. Make yourself comfortable. I did, three hundred years ago.',
        'Ask away! If I nod off halfway through, it’s not rudeness, it’s a dramatic pause.'],
      opts: [
        { t: 'Why didn’t you tidy up for three hundred years?', to: 'miert1' },
        { t: 'What were you like when you were little?', to: 'gyerek1' },
        { t: 'Is there anything you’re afraid of?', to: 'moly1', if: c => !c.finished('takaro') },
        { t: 'How are the moths?', to: 'moly_utan', if: c => c.finished('takaro') },
        { t: 'What was that blanket you mentioned?', to: 'takaro1', if: c => c.flag('takaro_sejt') && blanketOpen(c) },
        { t: 'I found your blanket.', to: 'takaro_meg1', if: ready('takaro') },
        { t: 'Let’s talk about something else.', to: 'hub' }
      ]
    },
    miert1: {
      who: 'morgo',
      text: 'Oh, I planned to! For the first hundred years I was waiting for the right moment. For the second, the right broom. By the third I was worried they’d both turn up at once.',
      opts: [
        { t: 'Sounds familiar. I’m the same.', to: 'miert2', mood: 1 },
        { t: 'That’s three excuses and no reason.', to: 'miert2' },
        { t: 'I see. Let me ask something else.', to: 'temak' }
      ]
    },
    miert2: {
      who: 'morgo',
      text: 'Fine. I did start once. I picked up a goblet, under it was a letter, in the letter was a memory, and I sat with it until dark. Dangerous business, tidying: you might find something out. Even if you’re a dragon.',
      opts: [
        { t: 'Find out what, for example?', to: 'miert3', do: set('takaro_sejt') },
        { t: 'Next time, pick up the broom first!', to: 'temak' },
        { t: 'That was lovely. Thank you for telling me.', to: 'temak', mood: 1 }
      ]
    },
    miert3: {
      who: 'morgo',
      text: c => (c.finished('takaro')
        ? 'I used to think: that something is missing. Now I know you can also find out it was there all along. I was off by a bit. About three hundred years.'
        : 'That something is missing, say. As long as it’s all in one heap, anything might be at the bottom. A blanket, for instance. …Never mind, I’m talking in my sleep.'),
      opts: [
        { t: 'If you ever want to talk about it, I’m here.', to: 'temak', mood: 1 },
        { t: 'Let me ask something else.', to: 'temak' },
        { t: 'I’ll let you rest.', to: null }
      ]
    },
    gyerek1: {
      who: 'morgo',
      text: 'I was small and round. My first fire was a sneeze, and it cost my mother her favourite curtains. “Well done!” she said. Then she said: “Next time, outdoors.”',
      opts: [
        { t: 'How nice that she praised you first.', to: 'gyerek2', mood: 1 },
        { t: 'And your second fire?', to: 'gyerek2' },
        { t: 'Let me ask something else.', to: 'temak' }
      ]
    },
    gyerek2: {
      who: 'morgo',
      text: 'By the second we were making toast. At bedtime my mother didn’t count sheep for me, she counted coins: one gold, two gold… I was always asleep by three. That’s why I still don’t know how many there are.',
      opts: [
        { t: 'When I’m done, we’ll count them together.', to: 'gyerek3', mood: 1, do: set('takaro_sejt') },
        { t: 'You can count to three? That explains a lot.', to: 'gyerek3', mood: -1, do: set('takaro_sejt') },
        { t: 'Let me ask something else.', to: 'temak' }
      ]
    },
    gyerek3: {
      who: 'morgo',
      text: c => 'In our family every egg got a blanket. My mother tied mine around the shell, so I wouldn’t be cold in there. It was green, lopsided, and too short in every direction. ' +
        (c.finished('takaro') ? 'Now it’s here beside me. Still too short.' : 'But never mind that. It was long ago.'),
      opts: [
        { t: 'What happened to the blanket?', to: 'takaro1', if: blanketOpen },
        { t: 'What a lovely custom.', to: 'temak', mood: 1 },
        { t: 'I’ll leave you to your memories.', to: null }
      ]
    },
    moly1: {
      who: 'morgo',
      text: 'Afraid? Me? I’ve bathed in lava, I’ve scowled at knights! I fear nothing. …You haven’t seen any moths about, have you? Small, grey, and as quiet as bad news.',
      opts: [
        { t: 'A dragon who’s scared of moths?', to: 'moly2', do: set('takaro_sejt') },
        { t: 'If one comes by, I’ll ask it not to bother you.', to: 'moly2', mood: 1, do: set('takaro_sejt') },
        { t: 'Let me ask something else.', to: 'temak' }
      ]
    },
    moly2: {
      who: 'morgo',
      text: 'Not scared, careful! Moths eat wool. If I had something knitted somewhere, something very small, I’d have every right to worry. But I don’t. That is, I don’t know. That’s the worst part.',
      opts: [
        { t: 'Something knitted? Like what?', to: 'takaro1', if: blanketOpen },
        { t: 'I understand. I won’t pry.', to: 'temak', mood: 1 },
        { t: 'Let’s talk about something more cheerful.', to: 'hub' }
      ]
    },
    moly_utan: {
      who: 'morgo',
      text: 'Fluff and the family dance around the candle every evening while I beat time with my tail. I nearly flattened somebody twice, so now I only beat it in my head.',
      opts: [
        { t: 'See, tidying up was worth it.', to: 'temak', mood: 1 },
        { t: 'And how’s the blanket?', to: 'takaro_meg4' },
        { t: 'Let’s talk about something else.', to: 'hub' }
      ]
    },

    // ===== Morgó: the egg blanket =====
    takaro1: {
      who: 'morgo',
      text: 'My egg blanket. My mother knitted it. It was the last thing I ever saw folded in this hall. Then came a sack of gold, then another, and one day it was nowhere to be seen.',
      opts: [
        { t: 'Is that why you were afraid to tidy up?', to: 'takaro2' },
        { t: 'Oh come on, it’s only a blanket.', to: 'takaro2', mood: -1 },
        { t: 'We don’t have to talk about it now.', to: 'temak' }
      ]
    },
    takaro2: {
      who: 'morgo',
      text: 'As long as I don’t look for it, it’s still somewhere. If I start looking, it may turn out the moths ate it long ago. So I decided to sleep on it. For three hundred years. Silly, isn’t it?',
      opts: [
        { t: 'It’s not silly at all.', to: 'takaro3', mood: 1 },
        { t: 'A little. But I’ll help you find it.', to: 'takaro3' },
        { t: 'Let’s sleep on it some more!', to: 'temak' }
      ]
    },
    takaro3: {
      who: 'morgo',
      text: 'Would you look for it? It must be right at the bottom, under the relics. Once twenty-five are on their shelves, it’s sure to turn up. And if there’s only half of it left… bring that too, will you?',
      opts: [
        { t: 'I’ll find it. I promise.', to: 'elfogadva', if: c => !quests.takaro.done(c), do: accept('takaro') },
        { t: 'Hang on… isn’t this it?', to: 'takaro_meg1', if: c => quests.takaro.done(c), do: accept('takaro') },
        { t: 'I need to think it over.', to: 'temak' }
      ]
    },
    takaro_meg1: {
      who: 'morgo',
      text: '…Bring it closer! Green. Lopsided. Too short in every direction. That’s the one! But wait, it had holes in it, I sneezed one of them myself. Where have the holes gone?',
      opts: [
        { t: 'Look closer! Somebody has mended them.', to: 'takaro_meg2' },
        { t: 'They’re sewn up in silver, with tiny stitches.', to: 'takaro_meg2' }
      ]
    },
    takaro_meg2: {
      who: 'morgo',
      text: 'This is silk. Moth silk! Three hundred years I’ve dreaded them, and all that time they were down there in the dark, mending my blanket. Thread by thread. And I never even introduced myself.',
      opts: [
        { t: 'It’s not too late. Let’s light them a candle!', to: 'takaro_meg3', mood: 1, do: handIn('takaro') },
        { t: 'So much for your mortal enemy.', to: 'takaro_meg3', do: handIn('takaro') }
      ]
    },
    takaro_meg3: {
      who: 'morgo',
      text: 'A candle, yes, the finest we have! I’ll call the smallest moth Fluff, the one who lands on my nose. The reward is yours, treasurer. The blanket is mine. No swaps.',
      opts: [
        { t: 'Shall I tuck you in?', to: 'takaro_meg4', mood: 1 },
        { t: 'Sleep well, Grumble.', to: null }
      ]
    },
    takaro_meg4: {
      who: 'morgo',
      text: 'It only covers my big toe. The rest of me is jealous. …You know, treasurer, I haven’t been this warm in three hundred years. And I breathe fire.',
      opts: [
        { t: 'We’ll tuck in all your toes, one at a time.', to: 'hub', mood: 1 },
        { t: 'You get some rest.', to: null }
      ]
    },

    // ===== Morgó: treasure =====
    kincsek: {
      who: 'morgo',
      text: 'My treasures! There’s a story attached to every one. I’ve forgotten most of them, but they’re still attached.',
      opts: [
        { t: 'What do you need all this treasure for?', to: 'kincs1' },
        { t: 'Tell me about one of your relics!', to: 'ereklye' },
        { t: 'What do you think of Berry?', to: 'bogyorol', do: set('bogyo_titok') },
        { t: 'Let’s talk about something else.', to: 'hub' }
      ]
    },
    kincs1: {
      who: 'morgo',
      text: 'I lie on it. From the outside it looks like power, from the inside it’s a lumpy mattress. Rubies dig in and silver’s cold, but gold takes the shape of my belly beautifully.',
      opts: [
        { t: 'So it’s a very expensive bed.', to: 'kincs2', mood: 1 },
        { t: 'Did you never want to spend any of it?', to: 'kincs2' },
        { t: 'Back to the treasures.', to: 'kincsek' }
      ]
    },
    kincs2: {
      who: 'morgo',
      text: 'I went shopping once. By the time I got down to the village the market had emptied, except for one old lady and one cabbage. I gave her a gold coin for it. She told me to come again any time.',
      opts: [
        { t: 'She sounds like a fine lady.', to: 'kincsek', mood: 1 },
        { t: 'Gold for a cabbage? You should have haggled.', to: 'kincsek' },
        { t: 'Let’s talk about something else.', to: 'hub' }
      ]
    },
    bogyorol: {
      who: 'morgo',
      text: 'Berry? An excellent merchant. Once sold me my own echo, then charged me rent on it. The only one here who hangs around more than I do. Don’t you dare let on that I’m fond of that bat!',
      opts: [
        { t: 'Berry won’t hear it from me.', to: 'kincsek', mood: 1 },
        { t: 'I’d never give that away. I might sell it.', to: 'kincsek' }
      ]
    },
    ereklye: {
      who: 'morgo',
      text: c => (tellable(c).length
        ? 'Ask me about something that’s already on a shelf! I decline to comment on anything still lying on the floor. It’s embarrassing for us both.'
        : TALES.every(id => heard(c, id))
          ? 'I’ve told you all the ones I remember. I’ll make up the rest, but I’ll need a nap first.'
          : 'I’m out of stories just now. Put a few more relics in their places, and I shall throw open the door to my past! A crack.'),
      opts: [
        tale('hetfo_korona', 'Who was this King Monday?'),
        tale('feneketlen_kupa', 'Does the goblet really have no bottom?'),
        tale('harapos_lexikon', 'Has the lexicon ever bitten you?'),
        tale('etelka_fejsze', 'How do you get on with Edwina, the axe?'),
        tale('gyanus_gyemant', 'Isn’t that diamond suspiciously large?'),
        tale('fazek_korona', 'Isn’t this crown just a stockpot?'),
        tale('joreggelt_buzogany', 'What’s the Good Morning Mace for?'),
        tale('borostyan_bela', 'Who’s that in the amber?'),
        tale('lejart_szerelem', 'Have you tried the love potion?'),
        tale('tilos_konyv', 'What’s inside the book called Do Not Open!?'),
        { t: 'Back to the treasures.', to: 'kincsek' },
        { t: 'That’s plenty for now. I’m off.', to: null }
      ]
    },
    e_hetfo_korona: taleNode(
      'A decent king, but he couldn’t stand Mondays, so he banned them. Then Tuesday turned just as bad. In the end he banned the whole week. Nobody knows how long he reigned: there were no calendars left.',
      'I sympathise. Mondays are hard.', 1, 'Shame he banned Fridays as well.'),
    e_feneketlen_kupa: taleNode(
      'None. I raised it in a toast on my hundredth birthday, and I’m still on the same sip. If I doze off in the middle, that’s not laziness, it’s stamina.',
      'Then a belated cheers to you!', 1, 'So that birthday party is still going.'),
    e_harapos_lexikon: taleNode(
      'It bit me at A and apologised at B. We’ve been friends ever since: it gets an apple every morning, and in return I don’t leaf through it. We respect each other’s teeth.',
      'Tomorrow I’ll bring it the apple.', 1, 'So you never even made it to C.', -1),
    e_etelka_fejsze: taleNode(
      'One of Edwina’s edges thinks I sleep too much. The other thinks I sleep too little. I do like someone who can see both sides. Just don’t ask her for a haircut.',
      'I’m with her second edge.', 1, 'I’m with her first edge.', -1),
    e_gyanus_gyemant: taleNode(
      'Keep your voice down! I think it’s glass. The appraiser didn’t turn pale because it was priceless, but because I was sitting right there, looking hopeful. Nobody dares tell me. Don’t you tell me either!',
      'I think it’s beautiful. That’s worth something.', 1, 'Well… it has a nice shine. Like a window.', -1),
    e_fazek_korona: taleNode(
      'It is a stockpot. King Stew was the only ruler who wasn’t crowned but covered. His people adored him: he governed at noon, and there was always enough of him to go round. The soup, I mean.',
      'Every country should have a king like that!', 1, 'I hope they washed it before the coronation.'),
    e_joreggelt_buzogany: taleNode(
      'It’s on the shelf? Is there nowhere further away? A knight once woke me with it. I got a good morning, the knight got a good long flight. I’ve preferred not to wake up ever since.',
      'Relax, it can’t reach you from there.', 1, 'I’ll remember where it is, though.', -1),
    e_borostyan_bela: taleNode(
      'Ambrose is the best audience I’ve ever had. Fifty million years of listening, and not one interruption. Sometimes I think he’s fallen asleep. Then I realise it was me.',
      'I think Ambrose likes you.', 1, 'Maybe he just can’t get a word in.'),
    e_lejart_szerelem: taleNode(
      'I only had a sniff. I spent the whole afternoon asking politely after the health of a boulder. It was very well, thank you. It still sends me a pebble now and then, when the slope allows.',
      'That’s actually rather romantic.', 1, 'That poor boulder.'),
    e_tilos_konyv: taleNode(
      'How should I know? It says do not open! …There’s just one sentence in it: “I knew it.” For three hundred years I haven’t been able to look that book in the spine.',
      'Your secret is safe with me.', 1, 'So you did open it.'),

    // ===== Morgó: riddles and advice =====
    talanyok: {
      who: 'morgo',
      text: c => (nextRiddle(c)
        ? 'I love setting riddles. Somebody else does the thinking, and I get to hum meaningfully. Guess right and there’s a reward. Advice I give away for nothing, which is what it’s worth.'
        : 'I’m out of riddles, you’ve solved the lot. Now I’m the one with the headache. I still have advice, though. I never run out of that.'),
      opts: [
        { t: 'Let’s hear the first riddle!', to: 'tal1', if: isRiddle('tal1') },
        { t: 'Let’s hear the second riddle!', to: 'tal2', if: isRiddle('tal2') },
        { t: 'Let’s hear the third riddle!', to: 'tal3', if: isRiddle('tal3') },
        { t: 'Let’s hear the fourth riddle!', to: 'tal4', if: isRiddle('tal4') },
        { t: 'Let’s hear the last riddle!', to: 'tal5', if: isRiddle('tal5') },
        { t: 'I’d like some good advice.', to: 'tanacs' },
        { t: 'Let’s talk about something else.', to: 'hub' },
        { t: 'I think I’ll be going.', to: null }
      ]
    },
    tal1: riddleNode('tal1',
      'It stands with its back to the wall and its arms full of treasure, yet never gets any richer. When it groans, people admire it. When it’s empty, they pity it. What is it?',
      ['A soldier on guard', 'A shelf', 'A pack mule'], 1, [20, 0]),
    tal2: riddleNode('tal2',
      'It has teeth but never bites. Let it poke its nose in the right place and do a little turn, and the world swings open. Lose it, and everyone’s left outside. What is it?',
      ['A key', 'A comb', 'A nosy neighbour'], 0, [20, 0]),
    tal3: riddleNode('tal3',
      'I never invited it, yet it moved in. Sweep it out and it comes back, leave it alone and it gets fat. It has no feet, but it keeps your footprints. Who is my most faithful housemate?',
      ['The cat', 'Berry', 'Dust'], 2, [0, 1]),
    tal4: riddleNode('tal4',
      'It never starts a conversation, but it always has the last word. Shout at it and it shouts back. Give it the silent treatment and you get the same. What is it?',
      ['Edwina, the axe', 'An echo', 'A deaf doorman'], 1, [25, 0]),
    tal5: riddleNode('tal5',
      'It’s always on its way and never arrives. By the time I could say it’s here, it goes by another name. I’ve left all my work to it for three hundred years. What is it?',
      ['Tomorrow', 'A snail', 'The postman'], 0, [0, 1]),
    tal_jo: {
      who: 'morgo',
      text: ['That’s it! How did you know? I racked my brains over that one for three hundred years, and I’m the one who made it up. The reward is yours.',
        'You got it! In spirit, I am giving you a standing ovation. Take your reward!',
        'Correct! You’ve got brains, treasurer. I’m glad one of us is using theirs. Here’s your reward.'],
      opts: [
        { t: 'Let’s hear the next one!', to: 'talanyok', if: c => !!nextRiddle(c) },
        { t: 'That’s enough for today.', to: 'hub' },
        { t: 'I’ll go while I’m still this clever.', to: null }
      ]
    },
    tal_rossz: {
      who: 'morgo',
      text: ['No, but you said it so beautifully I almost believed you.',
        'Hmm. Hmm-hmm. That means no. Try again, I’ve got time.',
        'Not quite. Don’t be sad, the right answer will wait for you. Everything waits around here.'],
      opts: [
        { t: 'I’ll have another go.', to: 'talanyok' },
        { t: 'Some other time.', to: 'hub' }
      ]
    },
    tanacs: {
      who: 'morgo',
      text: ['If something’s heavy, bend your knees! If it’s very heavy, wait for tomorrow!',
        'Sort the coins by colour: gold with gold, silver with silver, copper with copper. It’s exactly what I would have done, had I got up.',
        'Look at the signs above the shelves, they tell you what goes where. I made them. That is, I was in the room when they were made.',
        'Do visit the Tree of Knowing! What it gives you for your skill points, nobody can ever take away. It doesn’t need watering, but it does enjoy a compliment.',
        'If you have mice helping you, say good morning to them every day. Small feet, big hearts.',
        'Don’t look at the big pile, look at the next coin! My mother told me that. I looked at the big pile, and see how far I got: here.',
        'Resting is a skill too, and I’m happy to give lessons. Close your eyes! …There, done. The rest is just practice.'],
      opts: [
        { t: 'Give me another one!', to: 'tanacs' },
        { t: 'I’ll take a look at the Tree of Knowing.', to: null, do: c => c.openTree() },
        { t: 'Thank you, I’ll remember that.', to: 'hub' }
      ]
    },

    // ===== Morgó: after the hall is tidy =====
    unnep_jo1: {
      who: 'morgo',
      text: 'Treasurer! Look, both eyes open! I walked all round the hall and asked the echo who had tidied up in here. “Here, here,” it said. Or possibly “hear, hear!” Either way, I know it was you.',
      opts: [
        { t: 'Without you there’d have been nothing to tidy.', to: 'unnep_jo2' },
        { t: 'I’m going to miss your snoring.', to: 'unnep_jo2' }
      ]
    },
    unnep_jo2: {
      who: 'morgo',
      text: 'I thought I was guarding the treasure. Really I was waiting for someone to walk in who didn’t want to carry it off. Stay as long as you like! There’s room now. For you, there always would have been.',
      opts: [
        { t: 'I’m staying, Grumble.', to: 'unnep_kozos', mood: 1 },
        { t: 'Only if we take turns sweeping.', to: 'unnep_kozos' }
      ]
    },
    unnep_hideg1: {
      who: 'morgo',
      text: 'So it’s done. It’s tidy. I won’t claim you always had a kind word as you stepped around my tail, but your work is… hm. Flawless. I checked twice, in case it wasn’t.',
      opts: [
        { t: 'I was a bit prickly at times. I’m sorry.', to: 'unnep_hideg2', mood: 2 },
        { t: 'Thank you. That’s high praise, from you.', to: 'unnep_hideg2', mood: 1 },
        { t: 'I was just doing my job.', to: 'unnep_hideg2' }
      ]
    },
    unnep_hideg2: {
      who: 'morgo',
      text: 'I was no sugar lump myself. Manners get rusty in three hundred years. You know what? Let’s start again! I’m Grumble. A pleasure to meet you, treasurer.',
      opts: [
        { t: 'The pleasure’s mine, Grumble.', to: 'unnep_kozos', mood: 1 },
        { t: 'All right. But I’m still stepping around your tail.', to: 'unnep_kozos' }
      ]
    },
    unnep_kozos: {
      who: 'morgo',
      text: 'Here are sixty scales, the prettiest ones, from the middle of my back where I can’t even reach. From now on I don’t guard the treasure, I show it off. I’m having guests on Sunday, and you’re first on the list.',
      opts: [
        { t: 'I’ll be there. I’ll bring a cabbage.', to: null, do: once('unnep', 60) },
        { t: 'Just don’t fall asleep halfway through!', to: 'hub', do: once('unnep', 60) }
      ]
    },

    // ===== Bogyó =====
    b_elso: {
      who: 'bogyo',
      text: 'Good morning, good evening, it’s all the same to me! I’m Berry, travelling merchant. I gave up the travelling, the beam here is too good. No need to twist your neck, dear customer, the goods are right way up, just for you!',
      opts: [
        { t: 'Pleased to meet you! Let’s see the goods!', to: null, do: openShop },
        { t: 'Why are you hanging upside down?', to: 'b_log', do: set('bogyo_ismer') },
        { t: 'I’m the new treasurer.', to: 'b_hub', do: set('bogyo_ismer') },
        { t: 'Just browsing, thanks.', to: null, do: set('bogyo_ismer') }
      ]
    },
    b_hub: {
      who: 'bogyo',
      text: c => (BHUB[c.part] ? (c.part === 14 && c.tidy ? BHUB.party : BHUB[c.part]) : c.part === 3 ? 'I’ve moved up in the world! The height doesn’t bother me, I hang upside down: to me this is the cellar. My prices are astronomical, but they all fit in your pocket. What can I get you?'
        : c.part === 2 ? 'I brought the whole shop over! The beam too, or what would I hang from? Sunlight costs more here, but it’s included in the prices. What can I get you?'
        : c.won ? 'The dragon’s awake! Did you see? Strolled right across the hall and bought a cabbage from me. For a gold coin. I didn’t have the heart to haggle.'
        : c.pct >= 50 ? 'Since you started tidying, I can see the front door from here! I always thought I was trading in a cellar. What can I get you, dear customer?'
        : c.mice > 0 ? 'One of your mice came by this morning. Said a polite hello, looked at everything, bought nothing. Impeccable manners! What can I get you?'
        : c.spent > 0 ? 'Ah, my loyal customer base! So far you’re the customer and also the base. What can I get you?'
        : 'Step right up, dear customer! Browsing is free, sighing is free, only buying costs an arm and a leg. I take scales, though.'),
      opts: [
        { t: 'Let’s see the goods!', to: null, do: openShop },
        { t: 'What’s new with Grumble?', to: 'b_hir1' },
        { t: 'Why are you hanging upside down?', to: 'b_log' },
        { t: 'Couldn’t you go a little cheaper?', to: 'b_alku1', if: c => !c.flag('bogyo_alku') },
        { t: 'I’ll drop by again.', to: null }
      ]
    },
    b_log: {
      who: 'bogyo',
      text: 'Me, hanging? I’m standing, dear customer! You lot are the ones hanging, you just haven’t noticed because you’re all doing it at once. But don’t worry, nobody’s fallen off yet.',
      opts: [
        { t: 'Don’t your glasses fall off?', to: 'b_log2' },
        { t: 'I’ll need a moment to think about that.', to: 'b_hub' },
        { t: 'I’ll hold on to something and go.', to: null }
      ]
    },
    b_log2: {
      who: 'bogyo',
      text: 'It takes practice. At first I lost my glasses, then my breakfast, and finally my dignity. By day three I’d tied everything on. Only my waistcoat pocket remains a mystery.',
      opts: [
        { t: 'What’s in your waistcoat pocket?', to: 'b_zseb' },
        { t: 'Let’s get back to business.', to: 'b_hub' }
      ]
    },
    b_zseb: {
      who: 'bogyo',
      text: 'Nothing. That’s the mystery! Every morning I put something in, and by evening it’s empty. Grumble says a pocket worn upside down isn’t a mystery, it’s a consequence.',
      opts: [
        { t: 'Grumble may have a point there.', to: 'b_hub' },
        { t: 'I’ll have a look underneath you. Bye!', to: null }
      ]
    },
    b_hir1: {
      who: 'bogyo',
      text: 'You didn’t hear it from me, but Grumble is all scales outside and apricot jam inside. Wishes every chest good night. One by one. The silver one in a whisper, because it’s sensitive.',
      opts: [
        { t: 'Tell me more!', to: 'b_hir2' },
        { t: 'I’m telling Grumble you gossip.', to: 'b_fecseg' },
        { t: 'Grumble told me you’re a good bat to have around.', to: 'b_kedvel', if: c => c.flag('bogyo_titok'), once: true },
        { t: 'Let’s get back to business.', to: 'b_hub' }
      ]
    },
    b_hir2: {
      who: 'bogyo',
      text: 'A knight once came to challenge Grumble to a duel, and was asked to wait until the dragon woke up. It took eleven years, enough to train as a baker. Now a gingerbread Grumble comes every winter. Very lifelike: it’s lying down.',
      opts: [
        { t: 'And what became of the duel?', to: 'b_hir3' },
        { t: 'Let’s get back to business.', to: 'b_hub' }
      ]
    },
    b_hir3: {
      who: 'bogyo',
      text: 'Postponed. Grumble refused to rise for it, and by then the knight’s dough already had. If you ask me, it was the most beautiful battle in history.',
      opts: [
        { t: 'If only every battle were like that!', to: 'b_hub' },
        { t: 'Now I’m hungry. I’ll drop by again.', to: null }
      ]
    },
    b_fecseg: {
      who: 'bogyo',
      text: 'Gossip? I inform! There’s a world of difference: when I inform, I adjust my glasses. There, did you see? That was an official statement.',
      opts: [
        { t: 'Then I’d like the next official statement!', to: 'b_hir2' },
        { t: 'Let’s get back to business.', to: 'b_hub' }
      ]
    },
    b_kedvel: {
      who: 'bogyo',
      text: 'Me? Grumble said that? One moment, there’s something in my eye. Upside down, tears run up your forehead, it’s most unpleasant. Thank you for telling me. Don’t tell Grumble you told me!',
      opts: [
        { t: 'I’ll be as silent as Ambrose in Amber.', to: 'b_hub' },
        { t: 'I’ll leave you to have your moment.', to: null }
      ]
    },
    b_alku1: {
      who: 'bogyo',
      text: 'You want to haggle? At last! Grumble just pays whatever I ask, where’s the sport in that? Go on, dear customer, break my heart!',
      opts: [
        { t: 'I carry coins all day long, my back is killing me.', to: 'b_alku2', do: once('bogyo_alku', 35) },
        { t: 'What an elegant waistcoat!', to: 'b_alku3', do: once('bogyo_alku', 35) },
        { t: 'You know what? I’ll pay whatever you ask.', to: 'b_alku4', do: once('bogyo_alku', 35) },
        { t: 'I need to prepare for this.', to: 'b_hub' }
      ]
    },
    b_alku2: {
      who: 'bogyo',
      text: 'A bad back! Did you hear that, beam? Superb opening! I won’t budge on the price, but here, thirty-five scales as a gift. If anyone asks, I was merciless and you left in tears.',
      opts: [
        { t: 'I’m sobbing already. Thank you!', to: null },
        { t: 'A pleasure doing business with you.', to: 'b_hub' }
      ]
    },
    b_alku3: {
      who: 'bogyo',
      text: 'My waistcoat! Finally, someone who doesn’t ask why it never slides over my head! The price stands, but take these thirty-five scales as a gift, before I give you the waistcoat too.',
      opts: [
        { t: 'It looks better on you. Thank you!', to: 'b_hub' },
        { t: 'Then let’s see the goods!', to: null, do: openShop }
      ]
    },
    b_alku4: {
      who: 'bogyo',
      text: 'You’ll pay? Just like that? What a dirty trick! How am I supposed to feel like I’ve won? Here, thirty-five scales as a gift, and we’re even. My word, you drive a hard bargain!',
      opts: [
        { t: 'Business is business. Thank you!', to: 'b_hub' },
        { t: 'Then let’s see the goods!', to: null, do: openShop }
      ]
    }
  };

  // ===== the glass garden =====
  Object.assign(nodes, {
    k_ajto: {
      who: 'morgo',
      text: 'The Glass Garden. I kept the nicer half of everything in there, then one day I leaned on the door and fell asleep. There are steps, too. Small but convincing.',
      opts: [
        { t: 'I’ll take a look!', to: null },
        { t: 'Is it messy in there too?', to: 'k_ajto2' }
      ]
    },
    k_ajto2: {
      who: 'morgo',
      text: 'Messy? Certainly not. Things live free in there. Twice the space, and nobody has bothered them for three hundred years.',
      opts: [
        { t: 'I see. I’ll fetch my bag.', to: 'hub', mood: 1 },
        { t: 'I’ll sit down for a bit first.', to: null }
      ]
    },
    k_elso: {
      who: 'morgo',
      text: 'Beat you to it! There’s a shorter way, but it’s a dragon-sized secret. Welcome to the Glass Garden, treasurer. Palm trees, a fountain, sunshine. And a little scattered wealth.',
      opts: [
        { t: 'It’s beautiful! Where did all this come from?', to: 'k_elso2', mood: 1 },
        { t: 'A LITTLE?', to: 'k_elso3' }
      ]
    },
    k_elso2: {
      who: 'morgo',
      text: 'Presents. I once had many friends, and they all knew I collected things. They just never asked what. That’s why I own six teapots and a ship that is afraid of water.',
      opts: [
        { t: 'I’ll find a place for all of it.', to: null, do: once('kert_ismer', 60) },
        { t: 'One more question.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_elso3: {
      who: 'morgo',
      text: 'The hall is twice as big, so it’s the same amount, relatively speaking. I did the maths. Then I fell asleep. But it was lovely maths. Here’s a small advance, because of that face you’re making.',
      opts: [
        { t: 'All right, I’ll get started.', to: null, do: once('kert_ismer', 60) },
        { t: 'One more question.', to: 'hub', do: once('kert_ismer', 60) }
      ]
    },
    k_vege: {
      who: 'morgo',
      text: 'Treasurer… it’s a garden. I’m not crying, it’s pollen. When you came, I thought you’d clean. Instead you gave me back the whole house.',
      opts: [
        { t: 'My pleasure, Grumble.', to: 'k_vege2', mood: 1 },
        { t: 'You’ll still be sleeping, though?', to: 'k_vege2' }
      ]
    },
    k_vege2: {
      who: 'morgo',
      text: 'In the afternoons, in the sun. But I’m leaving the door open. Two hundred scales, all fresh, and a promise: if I have to sneeze, I’ll go outside. I’ll try.',
      opts: [
        { t: 'That’s the nicest promise I’ve ever had.', to: null, do: once('kert_unnep', 200, 1) },
        { t: 'We’ll see about that sneeze.', to: 'hub', do: once('kert_unnep', 200, 1) }
      ]
    }
  });

  // ===== errands in the garden and in the tower =====
  Object.assign(nodes, {
    aj_locsol: offerNode('locsol',
      'I have twenty-four flowers, and I forgot to water them for three hundred years. They’re not angry, just disappointed. Bring water from the fountain! Twelve will do to start with, the rest will get jealous.',
      'I’ll fetch the can right away.', 'Three hundred years? You should have bought a cactus.', 'Twelve are already in bloom!'),
    kesz_locsol: thanksNode(
      'They’re blooming! One of them smiled at me. Or it was about to sneeze, it’s hard to tell with flowers. You’ve earned your reward, and one deep sniff. Gently, or you’ll blow them over.',
      'They’re lovely when they’re not disappointed.'),
    aj_kanna: offerNode('kanna',
      'I have a teapot that always falls asleep while making tea. A kindred spirit. Since it went missing, I’ve had nobody to nap with. Put it with the other teapots, but quietly!',
      'I’ll carry it on tiptoe.', 'Two sleepers in one garden? It’ll get crowded.', 'It’s already dozing on the shelf!'),
    kesz_kanna: thanksNode(
      'Hear it breathing? It smells of camomile. We’ve agreed to take turns waking each other. So far, neither of us has had a turn. Here’s your reward.',
      'Rest well, both of you!'),
    aj_disz: offerNode('disz',
      'It’s a lovely garden, but it’s so… well-behaved. It needs something my friends would laugh at, if they ever come again. Berry has some new things. Pick one, I trust your taste!',
      'I’ll look for something cheerful.', 'What if my taste is a garden gnome?', 'It’s already out in the garden!'),
    kesz_disz: thanksNode(
      'Well, that is… exactly odd enough! The garden was just like this before I became a serious dragon. Which, by the way, never happened. Here’s your reward!',
      'Don’t ever become one.'),
    aj_szarka: offerNode('szarka',
      'There’s a magpie around here. It says it’s the garden inspector. Its badge is a sweet wrapper. While I sleep, it takes anything shiny. Shoo it off twice, and maybe it’ll look for a proper job!',
      'I’ll tell it we’re closed.', 'Is the sweet wrapper at least valid?', 'I’ve already chased it off twice!'),
    kesz_szarka: thanksNode(
      'It was here to complain! It says you’re fast, and it takes that personally. Consider that praise. It promised to steal only on Saturdays from now on. Here’s your reward, with every scale still in it.',
      'I’ll be here on Saturday too.'),
    aj_flotta: offerNode('flotta',
      'I once had a fleet. It was one captain and one ship. The captain is a rubber duck and the ship is made of paper, so they could never meet at sea. Let’s at least have them both in place on the shelves!',
      'I’ll round up the crew.', 'A paper boat and a duck. A fearsome fleet.', 'They’re both in port already!'),
    kesz_flotta: thanksNode(
      'The captain is saluting! On the inside, since his wings don’t bend. I hereby make you an admiral. There’s no salary, but there is a reward. If I ever own a sea, you’ll be the first to tidy it.',
      'At ease, captain!'),
    aj_tojasok: offerNode('tojasok',
      'Six of my eggs have rolled away. One peeks out, one has a night growing in it, and one is offended because people think it’s soft-boiled. They should be together, or they spend all day looking for each other.',
      'I’ll roll them back together.', 'I hope none of them hatches on the way.', 'All six are sitting on the shelf!'),
    kesz_tojasok: thanksNode(
      'All six! I counted them, twice, and stayed awake the whole time. The shelf looks like a very patient family. Thank you, treasurer. Here’s your reward!',
      'Tell me if one of them hatches!'),
    aj_csillagok: offerNode('csillagok',
      'I brought twenty-four stars up here so they wouldn’t get bored outside. I promised them a story, but I fell asleep at the first sentence. So did they. There’s stardust at the big telescope, that wakes them. Twelve are enough to draw something.',
      'I’ll wake them up.', 'So you put twenty-four stars to sleep.', 'Twelve are already shining!'),
    kesz_csillagok: thanksNode(
      'Look, they’re holding hands! This one’s a dragon. Or a watering can. The nice thing about constellations is that you’re always right. Here’s your reward, and I promise to finish the story tonight.',
      'I say it’s a dragon too.'),
    aj_parna: offerNode('parna',
      'I used to have a pillow. Not just any pillow: it knew all my dreams and never told a soul. If you find it, put it with the pillows! Over there, because if it’s here, I’ll never get up again.',
      'I’ll find the pillow that keeps secrets.', 'Finally, a reason for you to stay awake.', 'It’s already resting on the shelf!'),
    kesz_parna: thanksNode(
      'It knew me! Did you see? It sagged a little with joy. I can see it from here, and I’m sitting up. Sitting, treasurer! Write that down somewhere! Here, this is yours.',
      'Noted: Grumble sat up.'),
    aj_torta: offerNode('torta',
      'That’s my birthday. The thousandth. I invited everyone, baked the cake, then lay down for five minutes until they arrived. The cake was baked in dragon fire, so time can’t hurt it. It just needs finding.',
      'I’ll find your cake, Grumble.', 'A three-hundred-year-old cake. How brave.', 'It’s there among the cakes!'),
    kesz_torta: thanksNode(
      'The candles are still burning! I had two wishes. The first was for somebody to wake me. I won’t tell you the second, but if you’re still here in twelve minutes, that one has come true as well.',
      'Happy birthday, Grumble!'),
    aj_level: offerNode('level',
      'One of my mailboxes still has its flag up. That means something came. For three hundred years I haven’t dared to look. What if my friends are angry because I slept through my own birthday? Put that mailbox where it belongs… and let’s look together!',
      'We’ll look together.', 'A dragon who’s afraid of a letter?', 'The box is on the shelf, the letter’s inside.'),
    kesz_level: thanksNode(
      'I’m reading it. “Dear Grumble! We were all there, but you were sleeping so nicely that we didn’t have the heart to wake you. We had some cake. Write when you’re up!” …Treasurer, have you got a pen? This will be a long letter.',
      'I’ll bring paper too. Lots of it.'),

    // ===== the star tower =====
    t_ballon: {
      who: 'morgo',
      text: 'That’s my airbus. Up there, above the clouds, is the Star Tower. It’s where I give names to the stars. I’ve managed one so far. Geoffrey. Climb in, the balloon knows the way, and I know a shorter one!',
      opts: [
        { t: 'Let’s fly!', to: null, mood: 1 },
        { t: 'I suppose it’s tidy up there too.', to: 't_ballon2' }
      ]
    },
    t_ballon2: {
      who: 'morgo',
      text: 'There’s no mess up there. Only star systems. Those are chaos too, but people look at them through telescopes.',
      opts: [
        { t: 'I can’t argue with that.', to: 'hub' },
        { t: 'I’ll bring my bag.', to: null }
      ]
    },
    t_elso: {
      who: 'morgo',
      text: 'Shh! Quietly, the stars are asleep. Welcome to the top of everything, treasurer! You can see the end of the world from here. They light it up in the evenings.',
      opts: [
        { t: 'This is the most beautiful place I’ve ever been.', to: 't_elso2', mood: 1 },
        { t: 'How did you get this much gold up here?', to: 't_elso3' }
      ]
    },
    t_elso2: {
      who: 'morgo',
      text: 'Mine too. I used to come here to think, back when I still did. Then every evening I brought something up, so I wouldn’t be alone. That’s how I ended up with seventy-two somethings and a little loose change.',
      opts: [
        { t: 'You’re not alone any more.', to: null, do: once('torony_ismer', 100) },
        { t: 'One more question.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_elso3: {
      who: 'morgo',
      text: 'In my pockets. Dragons have big pockets, we just don’t talk about it, because everyone would want to borrow something. Here’s a small advance. See how deep that was?',
      opts: [
        { t: 'I’ll ask no more. Off I go.', to: null, do: once('torony_ismer', 100) },
        { t: 'Just one more question.', to: 'hub', do: once('torony_ismer', 100) }
      ]
    },
    t_vege: {
      who: 'morgo',
      text: 'Three halls. Three hundred years. And you put all of it where it belongs. Do you know what I can see in the telescope right now? Someone is coming up the road. A lot of someones. They’re waving.',
      opts: [
        { t: 'Those are your friends, Grumble.', to: 't_vege2', mood: 1 },
        { t: 'Will six teapots be enough?', to: 't_vege2' }
      ]
    },
    t_vege2: {
      who: 'morgo',
      text: 'I have to put the kettle on! I have to plump the pillows! Treasurer, I… I’m awake. All of me. Here, three hundred scales, one for every year I slept through. And I named one of the stars after you. Geoffrey is its neighbour.',
      opts: [
        { t: 'I’ve never been paid more beautifully.', to: null, do: once('torony_unnep', 300, 2) },
        { t: 'Good night, Grumble. I mean: good morning!', to: 'hub', do: once('torony_unnep', 300, 2) }
      ]
    }
  });

  // ===== five keys: every friend lends a house, and Morgó always travels ahead "to make a start" =====
  Object.assign(nodes, {
    h_ut: {
      who: 'morgo',
      text: c => (c.part === 3 ? 'See these five keys? I got them at the tea party, from five friends. Five holiday homes, and of every single one they said: “It only needs airing.” I know my friends. Bring your bag! We’re starting at the seaside.'
        : c.part === 4 ? 'The second key is covered in soil. It goes to Digby’s mine, deep underground, by hot-air balloon. Don’t ask how! The balloon doesn’t know either, but it’s keen.'
        : c.part === 5 ? 'The third key is the size of my left foot. It opens the Giants’ Library. Bring a feather duster! It takes two people to carry a speck of dust there.'
        : c.part === 6 ? 'By this morning the fourth key had sprouted. It has two leaves. We’re off to the Mushroom Forest! I hear the mushrooms out there are very comfortable. As an expert, I shall look into it.'
        : c.part === 7 ? 'The fifth key is made of ice, so for once we’re in a hurry. We’re going to the Ice Palace! Dennis sends word that he’s lit the fire, and that we should mind the stairs. He built those himself too.'
        : c.part === 8 ? 'Six postcards, six little keys, and they all ask if the treasurer is free. I said of course. The first is from Mabel, the camel. All it says is: “Sand. Everywhere.” That’s a cry for help. Off to the Sandcastle! Bring sun cream, enough for me too!'
        : c.part === 9 ? 'The second postcard’s still dripping. It’s from Cornelius, the whale. One word: “Please.” Judging by the date, it took him a week. We’re going to the Underwater Palace, by hot-air balloon. Since the mine, the balloon has stopped asking questions.'
        : c.part === 10 ? 'The writing on the third postcard is smudged, because the sender cried on it. All I can make out is “late” and “oh no”. We’re off to the Cloud Railway! I travel half price, because I sleep half the way.'
        : c.part === 11 ? 'The fourth postcard is in beautiful handwriting, only it trembles all the way. “I beg to report that there are ghosts in the castle. I am one myself.” We’re going to the Haunted Castle. I’m not scared. But you may hold my paw.'
        : c.part === 12 ? 'The fifth postcard is missing a corner, because Toffee tasted it before posting it. Then it arrived, and I tasted it too. Honey. We’re off to the Candy Factory, treasurer! No need to pack any dinner today.'
        : 'A spring jumped out of the last postcard, straight onto my nose. It says, all in capitals: “NOTHING SPECIAL, JUST COME!” We’re going to the Giant Toy Shop. Does that make sense to you, treasurer? Because it doesn’t to me.'),
      opts: [
        { t: 'Let’s go!', to: null },
        { t: 'Are you coming in the balloon too?', to: 'h_ut2' }
      ]
    },
    h_ut2: {
      who: 'morgo',
      text: c => (c.part < 8 ? 'I’ll go ahead and make a start. I know what you’re thinking. But this time will be different: I’m taking an alarm clock. Two of them! So I have something to switch off.'
        : 'I’ll go ahead and make a start. No more alarm clocks: last time the two of them put each other to sleep. I’ll just hang a sign on myself: “Open. Please knock loudly!”'),
      opts: [
        { t: 'See you there. I’ll wake you up.', to: null, mood: 1 },
        { t: 'Let’s talk about something else.', to: 'hub' }
      ]
    },

    // ===== 4: the pirate cove. Tekla, the sea serpent, is so long that she arrives in instalments =====
    kal_elso: {
      who: 'morgo',
      text: 'Land! I mean, you! Welcome to Pirate Cove, treasurer. At the tea party five friends gave me the keys to five holiday homes, and all of them could do with a little tidying. I came ahead to make a start. This is the start.',
      opts: [
        { t: 'What a place! Whose cove is it?', to: 'kal_elso2', mood: 1 },
        { t: 'You’ve started? There’s sand in your ear.', to: 'kal_elso3' }
      ]
    },
    kal_elso2: meet(4,
      'It’s Tekla’s, the sea serpent’s. A wonderful friend, just long. She arrives in instalments: her head on Tuesday, her tail on Thursday. At the tea party one half was saying goodbye while the other was still saying hello. Here, a small advance.',
      'By the time her tail’s here, it’ll be tidy.'),
    kal_elso3: meet(4,
      'I’ve surveyed the site. Lying down, that way more of it touches me. The cove is Tekla’s, she’s a sea serpent, and so long that she arrives in instalments. The head’s due on Tuesday, the tail on Thursday. You’ll be done by then. Here’s your advance!',
      'Then I’ve got until Thursday.'),
    kal_vege: {
      who: 'morgo',
      text: 'Tekla’s here! All of her! That has never happened before. She says it’s the first time there’s been room to curl up. She looked around her cove and heaved such a sigh that half the beach moved house.',
      opts: [
        { t: 'I’m glad she likes it.', to: 'kal_vege2', mood: 1 },
        { t: 'So I can start again with the sand?', to: 'kal_vege2' }
      ]
    },
    kal_vege2: {
      who: 'morgo',
      text: 'Not at all, sand is never in the wrong place. Tekla sent you a shell. If you blow into it, all our friends will hear, wherever they are. It’s for emergencies, or for when the tea’s ready. And here are three hundred scales. Slightly salty.',
      opts: [
        { t: 'I’ll take good care of the shell.', to: null, do: once('unnep4', 300, 2) },
        { t: 'And where to next?', to: 'hub', do: once('unnep4', 300, 2) }
      ]
    },
    aj_teendo4: offerNode('teendo4',
      'There are twenty-four lanterns on the jetties, all of them dark. Tekla finds her way home by their light. Without them she lands in the cove next door and stays for dinner, out of politeness. There are embers in the campfire. Twelve would be enough of a hint.',
      'I’ll bring the embers.', 'A dragon who can’t light a lantern?', 'Twelve are already burning!'),
    kesz_teendo4: thanksNode(
      'They’re shining! I could have lit them myself, but the last lantern I tried is now a lighthouse. Tekla says she’s having dinner at home tonight. Here’s your reward!',
      'I hope she only sets one place.'),
    aj_papagaj: offerNode('papagaj',
      'The ship used to have a captain. A fine man, except that he had to ask his parrot which way was north. That bird knows every secret and has never kept one. Put it on its shelf before it gets to the ones about me!',
      'I’ll find the bird.', 'First I’d like to hear what it says.', 'It’s on the shelf already, talking!'),
    kesz_papagaj: thanksNode(
      'What did it say about me? That I sing at night? Slander! I snore, only with a tune. Take your reward, and if anyone asks, the bird has mixed me up with somebody else. Another dragon. Who is also me.',
      'You have a lovely voice in your sleep.'),
    aj_palack: offerNode('palack',
      'Once, when I was little, the sea washed up a bottle. In it was the first letter I ever got in my life. It must still be here somewhere. If you come across it, put it on the shelf and I’ll read it to you!',
      'I’ll find your letter.', 'Another letter? I’m turning into a postman.', 'The bottle’s already on the shelf.'),
    kesz_palack: thanksNode(
      '“Hi! They say there’s a monster living in the sea. It’s me. Have you got time? Tekla.” …I got such a fright that I wrote back: “No.” Then I sent another bottle after it: “Actually, yes.” She only kept the second one. I’ve had time ever since.',
      'I’m glad you wrote one more.'),

    // ===== 5: the crystal mine. Göröngy, the mole, is never lost; he only arrives somewhere else =====
    bany_elso: {
      who: 'morgo',
      text: 'Mind your head! I’m minding mine, that’s why I’m lying down. Welcome to the Crystal Mine, treasurer! It belongs to Digby, the mole. He never gets lost. He just sometimes arrives somewhere other than where he was going.',
      opts: [
        { t: 'Wonderful! Even the walls are sparkling.', to: 'bany_elso2', mood: 1 },
        { t: 'And where is he right now?', to: 'bany_elso3' }
      ]
    },
    bany_elso2: meet(5,
      'Digby says crystals are stars too, only these ones are afraid of heights. That’s why they live down here. I came to the very bottom because that’s where I stopped rolling. Here, a small advance. Don’t drop it, it bounces for ages!',
      'I’ll hold on tight and get started.'),
    bany_elso3: meet(5,
      'He set out for my birthday, by tunnel. Three hundred years ago. He popped up in the middle of the tea party, muddy, with a bunch of roots, and said: right on time. Nobody argued. He’s been on his way home since. Here, a small advance.',
      'By the time he’s home, it’ll be tidy.'),
    bany_vege: {
      who: 'morgo',
      text: 'Digby found his way home! At the first attempt! He says the mine’s so bright now, there was nowhere left to get lost. Then he stopped by the egg he’s been keeping warm for three hundred years. And the egg knocked. Once.',
      opts: [
        { t: 'And what did you two do?', to: 'bany_vege2', mood: 1 },
        { t: 'Sure it wasn’t your tummy rumbling?', to: 'bany_vege2' }
      ]
    },
    bany_vege2: {
      who: 'morgo',
      text: 'We knocked back. It’s been quiet since, but the good kind of quiet. We’re not rushing it: nobody knows more about “five more minutes” than I do. Digby wants you to have his lamp. It always shines towards where you’re expected. And here are three hundred scales.',
      opts: [
        { t: 'Look, it’s shining at the balloon!', to: null, do: once('unnep5', 300, 2) },
        { t: 'Right now it’s shining at you.', to: 'hub', do: once('unnep5', 300, 2) }
      ]
    },
    aj_teendo5: offerNode('teendo5',
      'Twenty-four crystals have faded, because for three hundred years nobody told them they were pretty. Digby would have, but he’s short-sighted and spent the whole time complimenting a bucket. There’s light-water in the lake, that perks them up. Twelve, and you’ll be able to see my nose.',
      'I’ll scoop up some light for them.', 'Your nose is visible in the dark.', 'Twelve are already shining!'),
    kesz_teendo5: thanksNode(
      'I can see my nose! It’s bigger than I remember. And the crystals are glowing as if they’d had good news. Digby came by too, and this time he complimented the right ones. Here’s your reward!',
      'I’ll break it to the bucket gently.'),
    aj_vakond: offerNode('vakond',
      'Digby’s crew has been digging without a break for three hundred years. The chief mole got lost, and nobody else is allowed to say “break”. Put it on its shelf, please! The poor things are worn out, and they’ve already got as far as my treasury.',
      'I’ll find the boss.', 'Couldn’t you announce a break yourself?', 'It’s already giving orders from the shelf!'),
    kesz_vakond: thanksNode(
      'Hear that? Nothing. That’s a break! The crew sat down, unpacked their sandwiches and finally got talking. It turns out two of them are brothers. Here, your reward.',
      'Enjoy your sandwiches, crew!'),
    aj_ostojas: offerNode('ostojas',
      'Digby wasn’t late for my birthday by mistake. He found an egg on the way. It was cold, and all alone. He sat down next to it to warm it up, just for five minutes. Now it’s got lost among the heaps, and Digby can’t sleep. Would you look for it?',
      'I’ll find it, Grumble.', 'Five minutes is three hundred years, right?', 'It’s on the shelf, and it’s still warm!'),
    kesz_ostojas: thanksNode(
      'Warm. Still. Digby never told anybody why he was late, in case it sounded like an excuse. And I thought he’d forgotten me. Some people don’t turn up because they’re busy sitting beside somebody. Here, your reward.',
      'Let’s sit beside it for a bit too.'),

    // ===== 6: the giants' library. Rozália, the giant grandmother of the cup, whispers like a thunderstorm =====
    konyv_elso: {
      who: 'morgo',
      text: 'Shh! We’re in a library. It’s Rosalind’s, Granny Giant’s. Yes, the one whose teacup I was looking after. She has the loveliest whisper in the world. Only the windows fall out, the hills stay where they are.',
      opts: [
        { t: 'Such huge books! I’d get lost in them.', to: 'konyv_elso2', mood: 1 },
        { t: 'You’re lying in an open book?', to: 'konyv_elso3' }
      ]
    },
    konyv_elso2: meet(6,
      'I already got lost in one. I lay down at chapter three, and then it was evening. Rosalind took me for a bookmark. At last she knows where she’d got to. Here, a small advance. Turn the pages gently, there’s a draught!',
      'I’ll get started on tiptoe.'),
    konyv_elso3: meet(6,
      'I’m reading! From below. That way the words soak in slowly. I’ve reached chapter three, it’s a very soft one. Rosalind thinks I’m a bookmark, and I didn’t have the heart to correct her. Here, a small advance.',
      'Tell me when the pillow gets exciting.'),
    konyv_vege: {
      who: 'morgo',
      text: 'Rosalind walked along all the shelves and didn’t say a word. The hills were relieved. Then she sat down and took out a story. She broke off three hundred years ago because I fell asleep, and she refused to turn the page without me.',
      opts: [
        { t: 'And did you hear it all this time?', to: 'konyv_vege2', mood: 1 },
        { t: 'Now that’s what I call an overdue book.', to: 'konyv_vege2' }
      ]
    },
    konyv_vege2: {
      who: 'morgo',
      text: 'I listened right through. Awake! It’s about a dragon who waits a very long time for someone. And where the ending should be, the paper’s blank. Rosalind gave you her pen. She thinks the two of us will work it out. The three hundred scales are from me.',
      opts: [
        { t: 'We’ll find it a good ending.', to: null, do: once('unnep6', 300, 2) },
        { t: 'Just don’t fall asleep before we do!', to: 'hub', do: once('unnep6', 300, 2) }
      ]
    },
    aj_teendo6: offerNode('teendo6',
      'The letters have faded out of twenty-four books. Without letters a book is just a badly stuffed pillow, and I speak from experience. There’s fresh ink in the giant inkwell, they’ll follow the smell home. Twelve already counts as a library.',
      'I’ll call the letters home.', 'So you slept on them.', 'You can already read twelve of them!'),
    kesz_teendo6: thanksNode(
      'The letters are back! In one book they lined up the wrong way round, but it’s more exciting like that: everyone introduces themselves at the end. Rosalind was so pleased, she clapped. Once. I’ve been looking for my eyebrows ever since. Here’s your reward!',
      'They’re behind your left ear.'),
    aj_bagoly: offerNode('bagoly',
      'Rosalind’s deputy is an owl. It’s supposed to be awake at night, but at night it sleeps. In the daytime too, so nobody gets suspicious. I think the world of it. Put it on its shelf, so that it at least looks as if it’s supervising!',
      'I’ll carry it quietly, so it won’t wake.', 'It reminds me of someone. Now, who?', 'It’s already asleep on the shelf!'),
    kesz_bagoly: thanksNode(
      'It sits there with its eyes shut, and everybody turns their pages more quietly. That’s what they call authority. I asked it for advice, but it fell asleep halfway through the answer. What a master! Here, your reward.',
      'We could both learn from that owl.'),
    aj_tekercs: offerNode('tekercs',
      'I promised the stars a story. I’d tell it, too, only I don’t know the ending: I always fell asleep before it. Rosalind used to read it to me from a scroll, and that’s lying around here somewhere. I’d like to know if it ends well.',
      'I’ll find it, and we’ll look together.', 'You were late for your own bedtime story?', 'The scroll’s on the shelf.'),
    kesz_tekercs: thanksNode(
      'There’s a dragon in it, sitting on his treasure, and he thinks he’s guarding the treasure. Really he’s waiting for someone. And then… nothing, the paper’s blank. Rosalind says the ending isn’t lost, it just hasn’t happened yet. Here, your reward.',
      'Maybe it’s already started.'),

    // ===== 7: the mushroom forest. Moha, the spirit of the wood, turns into a bush when looked at =====
    gomba_elso: {
      who: 'morgo',
      text: 'Slowly, treasurer, no sudden looks! This is the Mushroom Forest, and it belongs to Moss, the spirit of the wood. Moss is so shy that one glance is enough to turn into a bush. At the tea party we’d been watering our guest for three hours before we noticed.',
      opts: [
        { t: 'Hello, Moss! Your forest is beautiful.', to: 'gomba_elso2', mood: 1 },
        { t: 'Which bush is it?', to: 'gomba_elso3' }
      ]
    },
    gomba_elso2: meet(7,
      'Did you see that? One of the bushes blushed! Nobody’s ever said hello that nicely before. I do try, but until now I always talked to the wrong bush. A very good listener, mind you. Here, a small advance.',
      'From now on I’ll greet every bush.'),
    gomba_elso3: meet(7,
      'It’s rude to ask. Also, I don’t know. Yesterday we had an hour-long chat, and then it turned out to be a bramble. Say hello to all of them, it can’t do any harm! Here, a small advance.',
      'Good day, bushes! I’ll get started.'),
    gomba_vege: {
      who: 'morgo',
      text: 'Moss was here! Not as a bush. Came out from among the trees, stopped beside me and looked at how tidy it all was. I didn’t dare look round. And then Moss said a word. The first in three hundred years.',
      opts: [
        { t: 'What was the word?', to: 'gomba_vege2', mood: 1 },
        { t: 'Are you sure it wasn’t the bramble?', to: 'gomba_vege2' }
      ]
    },
    gomba_vege2: {
      who: 'morgo',
      text: 'It was “Stay.” Then Moss was a bush again, but a very happy bush. The fairy palace has two rooms, and the second one is for guests. Here’s the key, for you and me. It’s the size of a pin. And three hundred scales.',
      opts: [
        { t: 'Thank you, Moss! I’m not looking.', to: null, mood: 1, do: once('unnep7', 300, 2) },
        { t: 'We’ll have to take turns fitting in.', to: 'hub', do: once('unnep7', 300, 2) }
      ]
    },
    aj_teendo7: offerNode('teendo7',
      'Twenty-four fireflies are asleep in the forest. They ought to be shining at night, but somebody was snoring, and they thought it was a storm and hid. Who it was, we’re all in the dark about. There’s honey in the hive, that wakes them. Twelve should shed some light on it.',
      'I’ll bring the honey.', 'In the dark? I know who was snoring.', 'Twelve are already flying about!'),
    kesz_teendo7: thanksNode(
      'Look, they’re dancing! One has landed on my nose, you could read by it. And they did shed some light on it: the snorer was me. I’ve apologised to each of them separately. Here’s your reward!',
      'To each one? That was kind of you.'),
    aj_suni: offerNode('suni',
      'Mr Hedgehog has been hurrying somewhere for three hundred years. He’s always running, but he never gets far, because he forgets where he was going. I think it was a shelf. Help him get there, please! It tires me out to watch.',
      'I’ll walk him over.', 'So he’s your exact opposite.', 'He’s already standing on the shelf!'),
    kesz_suni: thanksNode(
      'He’s arrived! He looked around and said: “This is it!” Then he asked what one does next. I said: nothing. He’s been taking notes ever since. Tomorrow I’m giving him lesson two: the same, but lying down. Here’s your reward!',
      'He couldn’t have found a better teacher.'),
    aj_tunder: offerNode('tunder',
      'Moss built a palace. It has two rooms: one for Moss and one for a guest. But the guest never came, because Moss didn’t dare tell anybody they were expected. Would you look for the palace? Casually, as if by accident.',
      'By accident, I’m just going that way.', 'Two rooms, and that makes it a palace?', 'By accident, it’s already on the shelf.'),
    kesz_tunder: thanksNode(
      'In the second room the bed’s been made, and there’s a card on the pillow: “Grumble.” The ink is three hundred years old. Moss is standing right behind us, as a bush, rustling with joy. Don’t turn round! …I’m not turning round either. It’s just my nose running. Here, your reward.',
      'Your big toe might fit in.'),

    // ===== 8: the ice palace. Dénes, the snow giant, melts when he is moved =====
    jeg_elso: {
      who: 'morgo',
      text: 'Shut the door, you’re letting the cold out! Welcome to the Ice Palace, treasurer. It belongs to Dennis, the snow giant. He’s terribly strong and terribly soft-hearted: when he’s touched, he starts to melt. So we only talk to him about dry subjects.',
      opts: [
        { t: 'It’s like being inside a snowflake!', to: 'jeg_elso2', mood: 1 },
        { t: 'A fireplace in an ice palace?', to: 'jeg_elso3' }
      ]
    },
    jeg_elso2: meet(8,
      'Don’t tell him that! Somebody once praised his staircases, and Dennis wept all over two of them. By morning they were both slides. So don’t let anyone tell me that crying gets you nowhere. Here, your advance.',
      'I’ll keep my compliments dry.'),
    jeg_elso3: meet(8,
      'He built it for his guests. He never sits by it himself, for obvious reasons. He stands outside the window and watches how warm we are. He says that’s the best view. Here, a small advance.',
      'I’ll wave to him, then I’ll get started.'),
    jeg_vege: {
      who: 'morgo',
      text: 'Five keys, eight halls, and everything in its place. I borrowed your shell and blew into it. I put Digby’s lamp in the window. I thought it would be a long wait. I’m good at waiting. But look outside, treasurer: they’re already coming.',
      opts: [
        { t: 'Is everyone here?', to: 'jeg_vege2', mood: 1 },
        { t: 'I’ll put the kettle on.', to: 'jeg_vege2' }
      ]
    },
    jeg_vege2: {
      who: 'morgo',
      text: 'Everyone. Tekla came in one piece. Digby came up through the floor and says that’s exactly what he planned. Rosalind said a quiet hello, and only two icicles fell. We’ve got two Christmas trees as well. One of them is Moss. And for the first time ever, Dennis has come in from the window.',
      opts: [
        { t: 'Won’t he melt?', to: 'jeg_vege3' },
        { t: 'Then the star can go on the tree.', to: 'jeg_vege3' }
      ]
    },
    jeg_vege3: {
      who: 'morgo',
      text: 'He’s dripping a little. He says it’s worth it. He put the star on the tree, and then for a very long time nobody said anything. After that the egg opened, just a crack. Somebody looked out, yawned, and pulled the shell shut again. Just like me.',
      opts: [
        { t: 'Let’s give it five more minutes.', to: 'jeg_vege4', mood: 1 },
        { t: 'And the story? Does it have an ending?', to: 'jeg_vege4' }
      ]
    },
    jeg_vege4: {
      who: 'morgo',
      text: 'I’ve written the ending in, with Rosalind’s pen. “Then somebody came in who didn’t want to take anything away. And stayed.” I read it out to them. It’s the first time in my life I’ve reached the end of a story awake. Look around: they’re all asleep.',
      opts: [
        { t: 'That was the loveliest story, Grumble.', to: 'jeg_vege5', mood: 1 },
        { t: 'Will you tell the stars as well?', to: 'jeg_vege5' }
      ]
    },
    jeg_vege5: {
      who: 'morgo',
      text: 'The stars were listening at the window. Geoffrey too. …There was a twenty-fifth scarf at the bottom of the basket. It has your name knitted into it, and three hundred scales wrapped up inside. Lie down, treasurer! All this time you worked while I slept. Tonight I’ll stay awake.',
      opts: [
        { t: 'All right. But only for five minutes.', to: 'jeg_vege6', do: once('unnep8', 300, 2) },
        { t: 'Good night, Grumble.', to: null, do: once('unnep8', 300, 2) }
      ]
    },
    jeg_vege6: {
      who: 'morgo',
      text: 'Good morning! Those five minutes lasted until dawn, I’m proud of you. Meanwhile the post has come. My friends have told the whole world what a treasurer I have. Six postcards, each with a request, and each with a little key.',
      opts: [
        { t: 'Which one do we start with?', to: 'h_ut', mood: 1 },
        { t: 'I’ll finish my cocoa first.', to: null }
      ]
    },
    aj_teendo8: offerNode('teendo8',
      'Twenty-four penguin chicks are shivering in the palace. They claim they’re not cold, they’re just practising the castanets. Rosalind knitted them scarves, the basket’s by the fireplace. Once twelve are warm, the rest will snuggle up to them.',
      'I’ll bring the scarves.', 'Dragon, wouldn’t it be easier to heat?', 'Twelve are already wearing theirs!'),
    kesz_teendo8: thanksNode(
      'They’ve lined up like a very proud washing line! I could have done some heating, but in an ice palace that’s bad manners. First the cold goes, then the palace. Here’s your reward!',
      'Pride suits them.'),
    aj_pingvin: offerNode('pingvin',
      'The smallest penguin keeps getting lost, because everybody takes it for a snowball. Once it was very nearly thrown, and it’s been wary ever since. Put it with the others, please! In the middle, if you can. That’s the warmest spot.',
      'I’ll make room for it.', 'A snowball with a beak. Got it.', 'It’s already standing with the others!'),
    kesz_pingvin: thanksNode(
      c => 'The penguins counted each other, and for the first time ever the numbers added up. ' +
        (c.finished('takaro') ? 'I’ve lent the smallest one my green blanket. Just imagine, treasurer: on that one it isn’t too short.' : 'They were so happy, they slapped each other on the back, and the whole row fell over. The smallest one asked to do it again.') + ' Here, your reward.',
      'Now everybody’s here.'),
    aj_csucs: offerNode('csucs',
      'Dennis has a big Christmas tree, and for three hundred years there’s been no star on top. My friends stood around it every winter, and they swore they’d only put it up when everyone was there. I was the one missing. Would you find that star?',
      'I’ll find it. You’re here now.', 'You slept through three hundred winters?', 'The star’s shining on the shelf.'),
    kesz_csucs: thanksNode(
      'That’s the one! Every winter they polished it and put it back in its box. Three hundred times. And not one of them ever said, oh, let’s just leave it. …I’m not crying, I’m melting. I caught it from Dennis. Here, your reward.',
      'This year it’s not going back in the box.')
  });

  // ===== six postcards: the friends have told the world, and six more of them send a plea and a little key.
  // Clues for the end: Berta’s box, Kornél’s “Bol-dog”, Pihe’s special train, the table cloth for fourteen, the cake nobody tasted =====
  Object.assign(nodes, {
    // ===== 9: the sand castle. Berta, an old camel, always knows the way and never says it =====
    homok_elso: {
      who: 'morgo',
      text: 'Water! …Oh, it’s you, treasurer. That’s good too. Welcome to the Sandcastle! It’s Mabel’s, the camel’s. She always knows which way to go, she just never says. She looks at you and has a long chew on it.',
      opts: [
        { t: 'What a castle! Is it really all sand?', to: 'homok_elso2', mood: 1 },
        { t: 'And how did you find your way here?', to: 'homok_elso3' }
      ]
    },
    homok_elso2: meet(9,
      'Right up to the last tower. A giant’s child built it, then got called home for dinner. Mabel’s been minding it ever since, and every evening she looks down the road. She’s never said who for, but nobody may touch the bucket. Here, a small advance.',
      'I’ll tidy as if they’re back tomorrow.'),
    homok_elso3: meet(9,
      'I followed Mabel. For three days we went round and round outside the gate. She knew all along that we’d arrived, she just thought I liked walking. Me! Here, a small advance. I’m staying on these carpets until my feet forgive me.',
      'Let me know when you’ve made up.'),
    homok_vege: {
      who: 'morgo',
      text: 'Mabel walked through the castle, stopped in front of me and looked left. Not a word, just looking, and chewing. In the end I went left, because I felt it would never be over otherwise. Guess what was there!',
      opts: [
        { t: 'What was there?', to: 'homok_vege2', mood: 1 },
        { t: 'Sand. My guess is sand.', to: 'homok_vege2' }
      ]
    },
    homok_vege2: {
      who: 'morgo',
      text: 'Two soft hollows in the shade of the parasol. One’s dragon-sized, the other’s exactly your size. Mabel was trying to bring us here all along. She’s sent a box too, but we may only open it “over there”. Wherever that is. And three hundred and fifty scales.',
      opts: [
        { t: 'I won’t ask. She wouldn’t say anyway.', to: null, do: once('unnep9', 350, 2) },
        { t: 'And where to next?', to: 'hub', do: once('unnep9', 350, 2) }
      ]
    },
    aj_teendo9: offerNode('teendo9',
      'Twenty-four little towers have crumbled. I leaned on one, and the rest followed my example. Mabel knows it was me, but she doesn’t say so, she just looks. There’s wet sand by the oasis. Once twelve are up, maybe she’ll look elsewhere.',
      'I’ll fetch the little bucket.', 'Twenty-four towers, one single nap.', 'Twelve are already standing again!'),
    kesz_teendo9: thanksNode(
      'They’re up, and there’s a flag flying on every one! A lizard has moved into one and is already complaining about the view. Mabel nodded. Once. From her, that’s as good as a speech. Here’s your reward!',
      'I’ll nod back to her.'),
    aj_nyakorv: offerNode('nyakorv',
      'Mabel never says where she’s going, so they hung a bell on her collar, and the caravan followed that. Then the collar got lost. The caravan has been going in circles since, politely following itself. Would you look for it?',
      'I’ll follow the sound of the bell.', 'Didn’t anyone ask her which way?', 'It’s already there among the camels!'),
    kesz_nyakorv: thanksNode(
      'You can hear it jingling right across the castle! The caravan stopped, turned round, and arrived. For three hundred years they’d been walking just round the corner. Mabel knew. Of course she knew. Here, your reward.',
      'Next time, let’s tell them.'),
    aj_homokora: offerNode('homokora',
      'This is where they measured the world’s first five minutes, with an hourglass. Then it got lost, and ever since, everyone has just guessed at five minutes. Me too. My guess may be a little off. It’d be nice to check one day.',
      'I’ll find it, and we’ll time it.', 'A little? By about three hundred years.', 'The hourglass is already on the shelf.'),
    kesz_homokora: thanksNode(
      'I turned it over and watched it to the end. Treasurer… that’s five minutes? But that’s nothing! You’ve barely got comfortable and it’s run out. …So many people waited longer than that for me. Here, your reward. See, no waiting.',
      'We’ve got plenty of time now, Grumble.'),

    // ===== 10: the palace under the sea. Kornél, a whale, speaks so slowly that one word lasts a whole hall =====
    viz_elso: {
      who: 'morgo',
      text: 'Blub. I mean, welcome to the Underwater Palace, treasurer! It’s Cornelius’s, the whale’s. He’s the size of a mountain, and he talks the way snow falls: softly, slowly, and by the time you notice, it’s been going on for a while.',
      opts: [
        { t: 'Beautiful! Do I have to swim to tidy up?', to: 'viz_elso2', mood: 1 },
        { t: 'And what’s he saying right now?', to: 'viz_elso3' }
      ]
    },
    viz_elso2: meet(10,
      'No, the floor’s dry under the domes, and there’s air as well. Cornelius blows it in every morning, with a single sigh. If one of the windows winks at you, it’s not a window, it’s him. Here, a small advance.',
      'I’ll wink back and get started.'),
    viz_elso3: meet(10,
      'He started on a word this morning. So far he’s got to “Haaa”. It could turn into ham, hammock or have a nap, I’d be glad of any of them. I’m not rushing him, nobody rushes me either. Here, a small advance.',
      'By the time he’s said it, it’ll be tidy.'),
    viz_vege: {
      who: 'morgo',
      text: 'Shh, listen! Cornelius has been saying one word ever since we got here, and he’s just reached the end: “Hap-py.” Did you hear, treasurer? You tidied up, and he’s happy. A short speech, but everyone cried. Hard to tell down here, of course.',
      opts: [
        { t: 'So am I, Cornelius!', to: 'viz_vege2', mood: 1 },
        { t: 'Are you sure that was the end?', to: 'viz_vege2' }
      ]
    },
    viz_vege2: {
      who: 'morgo',
      text: 'He’s taking a deep breath now. There may be more, towards the end of the month. In the meantime he’s sent you a bubble. It’s got his laugh in it: quiet, but it goes on for ages. And here are three hundred and fifty scales. Shake the water out!',
      opts: [
        { t: 'I’ll save the bubble for a special day.', to: null, do: once('unnep10', 350, 2) },
        { t: 'And where to next?', to: 'hub', do: once('unnep10', 350, 2) }
      ]
    },
    aj_teendo10: offerNode('teendo10',
      'Twenty-four clams are bored in this palace. They shut their mouths because they had nothing to talk about. One grain of sand is all they need to make a pearl. That’s how I collected treasure too: I lay down on something and waited.',
      'I’ll bring the grains of sand.', 'Then you’re one very big clam.', 'Twelve are already growing pearls!'),
    kesz_teendo10: thanksNode(
      'They’ve opened up, and they’re all showing off their pearls! One asked me to hold its pearl for a minute while it had a stretch. I gave it back. Treasurer, I’m a dragon, and I gave it back! Here’s your reward.',
      'I’m proud of you, Grumble.'),
    aj_fesu: offerNode('fesu',
      'Cornelius has a comb. He has no hair. I once asked him what it’s for, and he spent two weeks explaining, very patiently: he combs the waves with it. Since it got lost, the sea’s had bed hair. Would you look for it?',
      'I’ll find it, and we’ll comb the sea.', 'Two weeks? And you stayed awake?', 'It’s already there among the combs!'),
    kesz_fesu: thanksNode(
      'Look at that water! A neat parting, right down the middle. Then Cornelius combed my spikes as well, so today every fish turns to look at me. Take your reward, and tell me it suits me!',
      'It really suits you, Grumble.'),
    aj_holdgyongy: offerNode('holdgyongy',
      'There’s a pearl here that glows like the moon at night. Cornelius can only fall asleep beside it, and it’s been lost for three hundred years. I know what it’s like to miss the thing you’d tuck yourself in with. Would you find it for him?',
      'I’ll find it, so he can sleep at last.', 'You manage fine without a night light.', 'It’s already glowing on the shelf.'),
    kesz_holdgyongy: thanksNode(
      'Do you know how it was made? From a grain of sand that was in the way. But the clam didn’t throw it out, it tucked it in, a little every night. …I lay in the way for quite a while too, treasurer. And you didn’t throw me out either. Here, your reward.',
      'Look at you, you’re shining too.'),

    // ===== 11: the cloud railway. Pihe, the stationmaster, a small nervous cloud, rains when a train is late =====
    felho_elso: {
      who: 'morgo',
      text: c => 'Mind your step, the floor’s a cloud too! Welcome to the Cloud Railway, treasurer! The stationmaster is called Fluff. ' +
        (c.finished('takaro') ? 'Not the moth, a little cloud. ' : 'A small, round cloud. ') + 'Very kind, and very nervous: if a train’s late, she starts to rain. I’ve towelled off three times today.',
      opts: [
        { t: 'How lovely! They’re waving from the train.', to: 'felho_elso2', mood: 1 },
        { t: 'And are the trains often late?', to: 'felho_elso3' }
      ]
    },
    felho_elso2: meet(11,
      'Wave back! Fluff applauds every train that leaves and hugs every one that arrives. It’s a damp business, but it feels nice. She says a stationmaster is really there so that somebody’s standing on the platform. Here, a small advance.',
      'I’ll wave, then get started.'),
    felho_elso3: meet(11,
      'Two minutes, sometimes three. For Fluff that’s a cloudburst. That’s why everyone here has an umbrella, though proper rain lives much further down. Here, a small advance. Pocket it quickly, the next one’s due in half a minute!',
      'I’ll hurry, so it won’t rain because of me.'),
    felho_vege: {
      who: 'morgo',
      text: 'Every train arrived on the dot today. Every one! Fluff looked at her watch, then the timetable, then her watch again. And burst into tears.',
      opts: [
        { t: 'But why? Nothing was late!', to: 'felho_vege2', mood: 1 },
        { t: 'I’ll get the umbrella.', to: 'felho_vege2' }
      ]
    },
    felho_vege2: {
      who: 'morgo',
      text: 'For joy! That’s rain too, only it ends in a rainbow. Then she put up a special train, destination: “Secret.” I asked where that was, and she went all pink. She’s given you her whistle: blow it, and someone’s sure to wait for you. And three hundred and fifty scales.',
      opts: [
        { t: 'Then I’ll never miss anything.', to: null, do: once('unnep11', 350, 2) },
        { t: 'And where are we going?', to: 'hub', do: once('unnep11', 350, 2) }
      ]
    },
    aj_teendo11: offerNode('teendo11',
      'Twenty-four little clouds are sulking, because somebody once called the weather gloomy. They took it personally. There’s paint at the foot of the rainbow, that cheers them up. If twelve brighten up, it counts as sunshine.',
      'I’ll bring them a bit of colour.', 'Who was that somebody, Grumble?', 'Twelve are already smiling!'),
    kesz_teendo11: thanksNode(
      'They’ve brightened up! One turned orange and announced that from now on it’s a sunset. I didn’t argue. I spent three hundred years saying I was just about to get up. Here’s your reward!',
      'I think it’s a lovely sunset too.'),
    aj_borond: offerNode('borond',
      'Fluff has wanted to travel for three hundred years. She’s even packed, but she always waits until everyone else is home. Meanwhile her suitcase got lost. Would you look for it? Let’s at least set her luggage at ease.',
      'I’ll find it for her.', 'She’d have got there on foot by now.', 'It’s already on the shelf, buckled up!'),
    kesz_borond: thanksNode(
      'It came open by accident. There were sixty hankies in it, and a swimsuit. A cloud who longs for the sea! I’ve invited her to Tekla’s cove. She’ll come as soon as the last train’s in. I’ll wait with her till then, I’m good at that. Here, your reward.',
      'She couldn’t ask for a better companion.'),
    aj_vonatjegy: offerNode('vonatjegy',
      'There’s a train in the siding. It hasn’t left for three hundred years, because one passenger’s missing and Fluff won’t let it go without them. The golden ticket says who it is, but that’s gone astray. The poor thing must be so ashamed.',
      'We’ll find out who it is.', 'I think I can guess who it is.', 'I’ve got the ticket. Read it!'),
    kesz_vonatjegy: thanksNode(
      '“One dragon, window seat.” It was me. …I took the ticket to Fluff. She punched it and blew her whistle, and the train set off, three hundred years late. And Fluff didn’t cry. But somebody had to. Here, your reward.',
      'Bon voyage, Grumble! I’ll wave.'),

    // ===== 12: the haunted castle. Lepedő úr, a ghost butler with perfect manners, is afraid of everything =====
    szellem_elso: {
      who: 'morgo',
      text: 'Welcome to the Haunted Castle, treasurer! But quietly: Sheetsworth, the butler, is a ghost of impeccable manners, and he’s afraid of everything. This morning he looked in the mirror, saw nobody there and fainted.',
      opts: [
        { t: 'Good day, Sheetsworth! I’m only tidying.', to: 'szellem_elso2', mood: 1 },
        { t: 'I see they’ve made up a bed for you.', to: 'szellem_elso3' }
      ]
    },
    szellem_elso2: meet(12,
      'Did you see? He bowed behind the curtain. Then he begged the curtain’s pardon. He says he’s infinitely pleased to have you, and if at all possible, please don’t sneeze. Here, a small advance. Don’t jingle it!',
      'I’ll get started on tiptoe.'),
    szellem_elso3: meet(12,
      'Sheetsworth plumped up my pillow himself. The feathers gave him a fright, and he leapt onto the chandelier. He wished me good night from up there, with a flawless bow. I’ve never had service like it. Here, a small advance.',
      'I’ll help him down, then get started.'),
    szellem_vege: {
      who: 'morgo',
      text: 'Sheetsworth has walked round the castle alone. Without a candle! Then he came to me, white as a sheet, to report a problem: he hasn’t been afraid of anything since this morning. He’s afraid he’s broken.',
      opts: [
        { t: 'Tell him that’s called courage!', to: 'szellem_vege2', mood: 1 },
        { t: 'Shall I say boo to him?', to: 'szellem_vege2' }
      ]
    },
    szellem_vege2: {
      who: 'morgo',
      text: 'That calmed him, and he started ironing an enormous tablecloth, for fourteen. I asked who’s coming. “I fear I may give it away,” he said, and left through the wall. He’s sent you his bell: ring it, and he’ll be scared for you. And three hundred and fifty scales.',
      opts: [
        { t: 'There’s no politer present than that.', to: null, do: once('unnep12', 350, 2) },
        { t: 'For fourteen? And where are we going?', to: 'hub', do: once('unnep12', 350, 2) }
      ]
    },
    aj_teendo12: offerNode('teendo12',
      'That’s not laundry, treasurer, that’s twenty-four little ghosts. They got creased in their sleep. You can’t float with creases, only lie about looking sad. Heat the iron at the cauldron. Twelve would make a nice little draught.',
      'I’ll iron out their worries.', 'You’re pretty crumpled in the mornings too.', 'Twelve are already floating smoothly!'),
    kesz_teendo12: thanksNode(
      'They’re floating, freshly ironed, crisp as you like! One was still warm, so I pulled it over me. It giggled. Sheetsworth was deeply moved, and only got two frights from the steam. Here’s your reward!',
      'A warm ghost is the best blanket.'),
    aj_kisszellem: offerNode('kisszellem',
      'That was the smallest ghost. It’s learning to haunt, but so far it only comes out as a question: “Boo?” If somebody answers “Pardon?”, it gets flustered and hides. It’s hiding right now. Would you look for it?',
      'I’ll find it, and I’ll be frightened too.', 'Boo? I mean, where?', 'It’s already hovering on the shelf!'),
    kesz_kisszellem: thanksNode(
      'We asked it to show us what it can do. It looked round, saw how tidy it all was, and it just slipped out: “BOO-tiful!” Perfect! Sheetsworth leapt onto the mantelpiece and applauded from there. Here, your reward.',
      'It scared me too. Honest.'),
    aj_portre: offerNode('portre',
      'Sheetsworth has just one family picture, because the painter gave up: the family’s transparent, and he himself kept trembling. Now the picture’s lost as well. He didn’t dare tell you. He asked me to ask you. I’m asking very nicely.',
      'I’d be very glad to look for it.', 'Transparent? I can see right through them.', 'It’s already there with the portraits.'),
    kesz_portre: thanksNode(
      'Here they all are, a little blurry. But who’s that big red somebody at the back, on the sofa? …Why, it’s me. Asleep. The names are on the back, and next to mine it says: “Family. Please do not wake.” Here, your reward.',
      'That’s your best picture, Grumble.'),

    // ===== 13: the sweets factory. Karamella, a round bear, tastes everything before she gives it away =====
    cukor_elso: {
      who: 'morgo',
      text: 'Hm? Sorry, my mouth’s full. Welcome to the Candy Factory, treasurer! It’s Toffee’s, the bear’s. She’s as round as a doughnut, and she has to be first to taste everything. Door handles included. One of them’s strawberry.',
      opts: [
        { t: 'It smells heavenly! Which handle is it?', to: 'cukor_elso2', mood: 1 },
        { t: 'Are you sleeping on a marshmallow?', to: 'cukor_elso3' }
      ]
    },
    cukor_elso2: meet(13,
      'Toffee says find it yourself, that’s part of the recipe! She thinks what holds the world together is that somebody tasted it and nodded. She had a sniff at you just now, and gave a big nod. Here, a small advance. Not edible.',
      'Pity. I’ll get started, then.'),
    cukor_elso3: meet(13,
      'This is my second bed. The first was made of candyfloss, and by morning it had vanished without trace. Toffee investigated, and did find a trace. On my tongue, a pink one. Here, a small advance. It’s a bit sticky.',
      'I’ll wash it, then get started.'),
    cukor_vege: {
      who: 'morgo',
      text: 'Toffee was baking all night. Something enormous, it won’t fit through the door. And do you know the strangest thing? She hasn’t tasted it! She sat there with her nose quivering, and didn’t pinch a single crumb.',
      opts: [
        { t: 'It must be for something very important.', to: 'cukor_vege2', mood: 1 },
        { t: 'Shall we taste it for her?', to: 'cukor_vege2' }
      ]
    },
    cukor_vege2: {
      who: 'morgo',
      text: 'I asked who it’s for. “Nobody!” she said, and popped a doughnut in my mouth. By the time I’d swallowed it, I’d forgotten the question. She’s sent you her favourite wooden spoon, because you tidied so tastefully. And three hundred and fifty scales. Sugar-dusted.',
      opts: [
        { t: 'I’m honoured. And it’s delicious.', to: null, do: once('unnep13', 350, 2) },
        { t: 'And where to next?', to: 'hub', do: once('unnep13', 350, 2) }
      ]
    },
    aj_teendo13: offerNode('teendo13',
      'Twenty-four sweets are shivering without wrappers. Yesterday I leaned on one, and we stayed together until lunch. Lovely, but very clingy. There’s cellophane on the big roll. Wrap up twelve, and I can squeeze past them.',
      'They’ll all get a bow too.', 'At least you had company.', 'Twelve are already wearing bows!'),
    kesz_teendo13: thanksNode(
      'Hear them rustling? Every time I walk past, they all straighten their bows. I tried the cellophane too. Toffee says I’d make a decent present. Here’s your reward!',
      'As long as nobody unwraps you!'),
    aj_habvero: offerNode('habvero',
      'Toffee’s whisk is so fast that she once whipped cream into a cloud with it. The cloud floated out of the window and got a job on the railway. Yes, that was Fluff! She keeps writing that she misses the sound. Would you look for the whisk?',
      'I’ll leave no bowl unturned.', 'So Fluff is technically edible?', 'It’s already resting with the whisks!'),
    kesz_habvero: thanksNode(
      'Toffee whipped up a bowl of cream at once, just for the sound. We opened the window so they could hear it up there too. A minute later it started to rain. Treasurer, it was sweet! Here, your reward.',
      'So Fluff heard it.'),
    aj_mezessziv: offerNode('mezessziv',
      'Toffee tastes everything. There’s only one gingerbread heart in the world she’s never bitten into. She baked it for somebody three hundred years ago and won’t say who. Only that they haven’t come for it yet. Would you look for it?',
      'I’ll find it, and I won’t take a bite.', 'Are you sure you didn’t eat it?', 'The heart’s on the shelf, uneaten.'),
    kesz_mezessziv: thanksNode(
      'Not a crumb missing. And look what it says in icing: “For the one who wakes Grumble.” It’s been ready for three hundred years, treasurer. For you. …I’m not crying, it’s syrup. Here, your reward too.',
      'I wouldn’t dream of eating it.'),

    // ===== 14: the giant toy shop. Rugó, the jack-in-the-box, cannot whisper; everybody is hiding a birthday =====
    jatek_elso: {
      who: 'morgo',
      text: 'You’ve unwrapped me! I mean, welcome to the Giant Toy Shop, treasurer! It’s Boing’s, who lives in a box and can’t whisper. He popped up just now and yelled: “THERE IS NO SECRET!” And I hadn’t even asked.',
      opts: [
        { t: 'Everything’s huge! Or did I shrink?', to: 'jatek_elso2', mood: 1 },
        { t: 'Why are you lying in a gift box?', to: 'jatek_elso3' }
      ]
    },
    jatek_elso2: meet(14,
      'Boing says that whoever plays is always exactly the size they’d like to be. I got a little bigger. Though that might be the doughnut. Here, a small advance. It looks like toy money, but it’s real.',
      'Then let’s play tidying up!'),
    jatek_elso3: meet(14,
      'It was just my size, and there’s a cushion in it too. Boing told me to stay right here and not look behind the doll’s house. Then he whistled very loudly. They have strange customs round here. Here, a small advance.',
      'I’m not asking. I’ll get started.'),
    jatek_vege: {
      who: 'morgo',
      text: 'Come closer, treasurer! Everything’s in its place, and yet something’s going on. It’s as quiet as when twelve people hold their breath at once. And a voice from Boing’s box said: “THERE’S NOBODY HERE!”',
      opts: [
        { t: 'Let’s go and look together!', to: 'jatek_vege2', mood: 1 },
        { t: 'It’s probably just the wind.', to: 'jatek_vege2' }
      ]
    },
    jatek_vege2: {
      who: 'morgo',
      text: '“SURPRISE!” Boing jumped up first, well before “three”. Then all the others from behind the doll’s house: Tekla, Digby, Rosalind, Dennis, Mabel, Fluff, Toffee. Sheetsworth scared himself. Cornelius winked at the window, and a bush applauded.',
      opts: [
        { t: 'Happy birthday, Grumble!', to: 'jatek_vege3', mood: 1 },
        { t: 'So, can you guess what day it is?', to: 'jatek_vege3' }
      ]
    },
    jatek_vege3: {
      who: 'morgo',
      text: 'My birthday. I’ve slept through it three hundred times. And somebody always came, had a slice, quietly, and tucked me in. Even the six postcards were just to keep me from under their feet while they got ready. Did you know, treasurer?',
      opts: [
        { t: 'Not a word. Cross my heart!', to: 'jatek_vege4' },
        { t: 'Boing whispered it. Everyone heard.', to: 'jatek_vege4' }
      ]
    },
    jatek_vege4: {
      who: 'morgo',
      text: 'Then Cornelius finished his sentence. I thought he was telling us he was happy. But that was only the start: “Hap-py birth-day, Grum-ble!” There were thirteen hundred candles on the cake. I blew them all out in one breath. And the curtains.',
      opts: [
        { t: 'Never mind the curtains. What did you wish?', to: 'jatek_vege5', mood: 1 },
        { t: 'Well done! Next time, aim outdoors.', to: 'jatek_vege5' }
      ]
    },
    jatek_vege5: {
      who: 'morgo',
      text: 'I wanted to wish for something I’m missing. I searched and searched, and found nothing. Then they asked when your birthday is, and I didn’t know. So I’ve gone halves with you on mine. From now on this day is yours too. It’s big enough for two.',
      opts: [
        { t: 'I’ve never had a nicer present.', to: 'jatek_vege6', mood: 1 },
        { t: 'Do we go halves on the cake too?', to: 'jatek_vege6' }
      ]
    },
    jatek_vege6: {
      who: 'morgo',
      text: 'Then we opened Mabel’s box. In it was a map she’d never shown anyone. It has every road in the world on it, and they all lead to the treasury. Mabel looked at me and said: “Home.” She said it! Sheetsworth fainted, but very politely.',
      opts: [
        { t: 'So are we going home now?', to: 'jatek_vege7' },
        { t: 'I’ll pop Cornelius’s bubble.', to: 'jatek_vege7' }
      ]
    },
    jatek_vege7: {
      who: 'morgo',
      text: 'Home can wait until morning. The dancing isn’t over, and nor is Cornelius’s laugh. But take this: five hundred scales, with a bow, and a key, the twelfth. Not to a holiday home, to the treasury. Tomorrow I’ll bring you your cocoa. If I get up.',
      opts: [
        { t: 'If you don’t, I’ll wake you.', to: null, mood: 1, do: once('unnep14', 500, 3) },
        { t: 'Let’s dance, Grumble! Sitting counts too.', to: null, do: once('unnep14', 500, 3) }
      ]
    },
    aj_teendo14: offerNode('teendo14',
      'Twenty-four toy mice have run down and toppled over. I don’t see the problem, but Boing says running about does them good. The wind-up keys are in the box of keys. Just don’t go winding me up!',
      'I’ll only wind up the mice.', 'What size key would you need?', 'Twelve are already running!'),
    kesz_teendo14: thanksNode(
      'Round and round they go, and you can tell they’re in a hurry to get somewhere! I asked one where. “Tell you in a minute!” it said, and dashed off. It’s been back sixteen times since to apologise. Here’s your reward!',
      'Watching them wore you out, didn’t it?'),
    aj_kisocs: offerNode('kisocs',
      'Boing dictated it. “FIND MY LITTLE BROTHER!” The little one lives in a box too, but he’s never popped out, he’s waiting for the right moment. And Boing keeps grabbing them all first. Would you look for him? Gently, he’s shy.',
      'I’ll find him, and wait with him.', 'They heard that even in the desert.', 'He’s already sitting with the puppets!'),
    kesz_kisocs: thanksNode(
      'We sat in front of the shelf, quietly. All at once the box opened and he looked out. Slowly, softly, at just the right time. Boing was so moved, he forgot to pop up. For a whole minute! Then he remembered. Here, your reward.',
      'Some moments are worth waiting for.'),
    aj_kirakos: offerNode('kirakos',
      'There’s a jigsaw here nobody has ever finished, because a piece is missing. Boing knows what’s in the picture, but when he was about to say it, somebody quickly shut the lid on him. I’m dying of curiosity. Would you look for it?',
      'I’ll find it, and we’ll put it together.', 'Shut the lid? Interesting. Why, I wonder?', 'It’s on the shelf, almost complete.'),
    kesz_kirakos: thanksNode(
      'We’re all in it, around a big cake! Just one piece is missing, right next to me. Boing jumped up: “THAT’S THE TREASURER’S SPOT!” It really is shaped like you. Here, your reward. I wonder what we’re celebrating so hard?',
      'I can’t imagine, Grumble.')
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
