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
        const say = c.part === 3 ? (c.tidy ? 'Every star is in its place, every cake is on its shelf. If I sneezed now, I might blow them all the way to the Moon. But I won’t.'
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
        { t: 'What’s a hot-air balloon doing in the garden?', to: 't_ballon', if: c => c.part === 2 && c.tower && c.tidy }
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
        { t: 'Are you expecting a letter?', to: 'aj_level', if: offer('level') }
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
        { t: 'You’ve got mail.', to: 'kesz_level', if: ready('level'), do: handIn('level') }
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
      text: c => (c.part === 3 ? 'I’ve moved up in the world! The height doesn’t bother me, I hang upside down: to me this is the cellar. My prices are astronomical, but they all fit in your pocket. What can I get you?'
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
