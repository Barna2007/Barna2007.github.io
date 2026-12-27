/* Sárkányrend – audio. Pure WebAudio synthesis, no assets.
 * window.Sfx: call init() in a user gesture; every other method is a silent
 * no-op before that, while muted, while the tab is hidden, or without WebAudio.
 *
 * Signal path: sfx + reverb -> master gain -> compressor -> soft clipper -> out
 *              music -> score gain ------------------------^  (so effects never push it down)
 *
 * Every effect call goes through play(): it gets its own bus, a minimum spacing,
 * a maximum of overlapping copies and a share of a common voice budget. The
 * audio thread of a phone can not be flooded, however fast the game calls.
 */
(function () {
  'use strict';

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function midiHz(m) { return 440 * Math.pow(2, (m - 69) / 12); }
  function count(n) { n = Number(n); return n >= 1 ? Math.min(n, 1e6) : 1; }

  var MASTER_LEVEL = 0.8;
  var MUSIC_LEVEL = 0.24;
  var SCORE_LEVEL = MASTER_LEVEL * 1.592; // 1.592 = what the compressor below adds to quiet sounds
  var VOICES_MAX = 90;                       // sources of effects alive at once

  // Effect: [seconds between two starts, copies at once, rank].
  // Rank 0 is skipped when there is no room, 1 and 2 replace the oldest sound
  // of the same or a lower rank, 3 always plays and is never replaced.
  var RULES = {
    coin: [0.035, 10, 0], step: [0.12, 2, 0], jump: [0.08, 2, 0], squeak: [0.1, 2, 0], uiTap: [0.04, 2, 0],
    pickup: [0.06, 3, 1], wrong: [0.12, 2, 1], voice: [0, 4, 1], dragonSnore: [0, 1, 1],
    place: [0.08, 3, 2], pour: [0.09, 3, 2], bomb: [0.09, 4, 2], ability: [0.15, 2, 2], buy: [0.08, 3, 2],
    boing: [0.1, 2, 1], whoosh: [0.25, 2, 1], pop: [0.04, 4, 1], glide: [0.3, 1, 0], map: [0.3, 1, 1],
    cannon: [0.15, 3, 2], combo: [0.05, 3, 2], rain: [0.4, 2, 2],
    skill: [0.2, 2, 2], levelUp: [0.2, 2, 2], dragonLaugh: [0.4, 1, 2], shelfDone: [0.4, 2, 3], win: [2, 1, 3]
  };
  // Effects made of dozens of voices are rendered once in the background and
  // then played as one recording: [argument, seconds, channels].
  var BAKED = { bomb: [undefined, 1.15, 1], pour: [80, 2.65, 2], ability: [undefined, 1.3, 1], rain: [undefined, 1.9, 2] };
  var PENTATONIC = [0, 2, 4, 7, 9];

  // ---------------------------------------------------------------- music data
  // A tune: step = seconds of an eighth, n = eighths in a bar, arp = where the broken chord falls.
  // Chords: bass, then the inner voices used by arpeggio and pad. Melody notes are [eighth, midi], eight bars to a phrase.
  // A phrase without a melody is a breathing space: chord tones are improvised.
  // Optional extras (tunes 7-17): lead = instruments that take turns, phrase by phrase; comp = instrument of the bass and the
  // broken chord; swing = how late the off-beats come, in eighths; echo = the melody answers itself; drone = a low fifth in
  // place of the pad; beat = small percussion [eighth, instrument, midi, loudness, pan, every how many bars]; waves / birds =
  // sounds of the place; hum = a low fifth under the pad; sing = something calls now and then (a whale, a ghost, a steam whistle):
  // { bar, every, up, voices, level, slides: [[start, seconds, from, to in semitones]] }; high = octaves of the improvised notes, in semitones; gain = evens out the loudness of the tunes.
  function tune(bpm, n, arp, chords, form, phrases, more) {
    var t = { step: 60 / bpm / 2, n: n, arp: arp, chords: chords, form: form.split(''), phrases: phrases, pad: 1, bass: [0], sparkle: 0.15,
      lead: ['pluck'], comp: 'pluck', swing: 0, beat: [], high: 12, gain: 1 };
    for (var k in more || {}) t[k] = more[k];
    return t;
  }
  var REST = null;
  var TUNES = {
    1: tune(88, 6, [2, 3, 4, 5], { Dm: [38, 57, 62, 65], C: [36, 55, 60, 64], F: [41, 57, 60, 65], G: [43, 55, 59, 62], Am: [45, 57, 60, 64] }, 'AABAC', {   // the treasury: D dorian
      A: { chords: ['Dm', 'Dm', 'C', 'Am', 'F', 'C', 'Am', 'Dm'], melody: [
        [[0, 69], [3, 67], [4, 65]], [[0, 62], [4, 65]], [[0, 67], [2, 64], [4, 67]], [[0, 69]],
        [[0, 72], [2, 69], [4, 65]], [[0, 67], [3, 65], [4, 64]], [[0, 60], [2, 62], [4, 64]], [[0, 62]]] },
      B: { flute: true, chords: ['F', 'C', 'G', 'Dm', 'F', 'G', 'Am', 'Dm'], melody: [
        [[0, 72], [2, 74], [4, 72]], [[0, 67], [4, 72]], [[0, 71], [2, 69], [4, 67]], [[0, 69], [4, 65]],
        [[0, 69], [3, 71], [4, 72]], [[0, 74], [4, 71]], [[0, 69], [2, 67], [4, 64]], [[0, 62]]] },
      C: { chords: ['Dm', 'G', 'Dm', 'C', 'F', 'G', 'Am', 'Am'], melody: REST } }),
    2: tune(108, 6, [2, 4], { G: [43, 59, 62, 67], C: [48, 60, 64, 67], D: [50, 57, 62, 66], Em: [40, 59, 64, 67], Am: [45, 60, 64, 69] }, 'AABAC', {         // the garden: a waltz in G
      A: { chords: ['G', 'C', 'G', 'D', 'Em', 'C', 'D', 'G'], melody: [
        [[0, 74], [2, 71], [4, 74]], [[0, 76], [4, 72]], [[0, 74], [2, 71], [4, 67]], [[0, 69]],
        [[0, 71], [2, 74], [4, 79]], [[0, 76], [3, 74], [4, 72]], [[0, 71], [2, 69], [4, 66]], [[0, 67]]] },
      B: { flute: true, chords: ['C', 'G', 'Am', 'Em', 'C', 'G', 'D', 'D'], melody: [
        [[0, 72], [2, 76], [4, 79]], [[0, 79], [4, 74]], [[0, 76], [2, 72], [4, 69]], [[0, 71]],
        [[0, 72], [2, 74], [4, 76]], [[0, 74], [2, 71]], [[0, 69], [2, 71], [4, 72]], [[0, 74]]] },
      C: { chords: ['Em', 'C', 'G', 'D', 'Am', 'C', 'D', 'D'], melody: REST } }, { sparkle: 0.3 }),
    3: tune(66, 8, [1, 3, 5, 7], { C: [36, 64, 67, 71], Em: [40, 59, 67, 71], F: [41, 60, 64, 69], Am: [45, 60, 64, 71], G: [43, 62, 67, 71], Dm: [38, 60, 65, 69] }, 'ACBAC', { // the tower: slow and wide
      A: { chords: ['C', 'Em', 'F', 'C', 'Am', 'F', 'G', 'C'], melody: [
        [[0, 79], [3, 76], [4, 83]], [[0, 79]], [[0, 81], [3, 76], [4, 84]], [[0, 79]],
        [[0, 76], [2, 79], [4, 84]], [[0, 81], [6, 79]], [[0, 74], [3, 79]], [[0, 76]]] },
      B: { flute: true, chords: ['Am', 'Em', 'F', 'C', 'Dm', 'G', 'C', 'G'], melody: [
        [[0, 72], [4, 76]], [[0, 71], [6, 74]], [[0, 72], [4, 69]], [[0, 67]],
        [[0, 69], [4, 74]], [[0, 71], [4, 74]], [[0, 76], [4, 79]], [[0, 74]]] },
      C: { chords: ['F', 'C', 'Dm', 'Am', 'F', 'Em', 'Dm', 'G'], melody: REST } }, { pad: 1.6, sparkle: 0.45 }),
    4: tune(168, 6, [2, 5], { D: [38, 57, 62, 66], G: [43, 59, 62, 67], A: [45, 57, 61, 64], Em: [40, 59, 64, 67] }, 'AABB', {                                 // the fair: a jig in D
      A: { chords: ['D', 'G', 'D', 'A', 'D', 'G', 'A', 'D'], melody: [
        [[0, 74], [1, 73], [2, 74], [3, 78], [4, 74], [5, 69]], [[0, 71], [1, 69], [2, 71], [3, 74], [4, 71], [5, 67]], [[0, 69], [1, 66], [2, 69], [3, 74], [4, 73], [5, 74]], [[0, 76], [2, 73], [3, 69], [5, 73]],
        [[0, 74], [1, 73], [2, 74], [3, 78], [4, 74], [5, 69]], [[0, 71], [1, 74], [2, 79], [3, 78], [4, 76], [5, 74]], [[0, 73], [1, 74], [2, 76], [3, 69], [4, 71], [5, 73]], [[0, 74], [3, 74]]] },
      B: { chords: ['G', 'D', 'Em', 'A', 'G', 'D', 'A', 'D'], melody: [
        [[0, 79], [2, 78], [3, 76], [5, 74]], [[0, 78], [2, 76], [3, 74], [5, 69]], [[0, 76], [1, 78], [2, 76], [3, 74], [4, 71], [5, 67]], [[0, 69], [1, 71], [2, 73], [3, 76]],
        [[0, 79], [1, 78], [2, 76], [3, 79], [4, 78], [5, 76]], [[0, 78], [1, 76], [2, 74], [3, 69]], [[0, 73], [1, 76], [2, 73], [3, 69], [4, 71], [5, 73]], [[0, 74], [3, 74]]] } }, { bass: [0, 3], pad: 0.6, sparkle: 0.05 }),
    5: tune(60, 6, [2, 4], { F: [41, 57, 60, 65], Bb: [46, 58, 62, 65], C: [48, 55, 60, 64], Dm: [38, 57, 62, 65], Gm: [43, 58, 62, 67] }, 'ABAC', {             // a lullaby in F
      A: { chords: ['F', 'F', 'Bb', 'F', 'Dm', 'C', 'C', 'F'], melody: [
        [[0, 69], [3, 69], [4, 72]], [[0, 69], [4, 65]], [[0, 70], [2, 69], [4, 67]], [[0, 69]],
        [[0, 65], [2, 69], [4, 74]], [[0, 72], [4, 67]], [[0, 67], [2, 64], [4, 67]], [[0, 65]]] },
      B: { flute: true, chords: ['Bb', 'F', 'Gm', 'C', 'Dm', 'Bb', 'C', 'F'], melody: [
        [[0, 74], [4, 72]], [[0, 69]], [[0, 70], [4, 67]], [[0, 64], [4, 67]],
        [[0, 69], [2, 70], [4, 72]], [[0, 74]], [[0, 72], [2, 70], [4, 67]], [[0, 65]]] },
      C: { chords: ['F', 'Dm', 'Bb', 'C', 'Dm', 'Gm', 'C', 'C'], melody: REST } }, { pad: 1.3 }),
    6: tune(112, 8, [2, 6], { Em: [40, 59, 64, 67], D: [38, 57, 62, 66], G: [43, 59, 62, 67], B: [47, 59, 63, 66], Am: [45, 57, 60, 64] }, 'AABA', {           // a shanty in E minor
      A: { chords: ['Em', 'D', 'Em', 'B', 'Em', 'G', 'Am', 'Em'], melody: [
        [[0, 64], [2, 67], [3, 69], [4, 71], [6, 71]], [[0, 69], [2, 66], [4, 62], [6, 66]], [[0, 67], [2, 66], [4, 64], [6, 59]], [[0, 63], [2, 66], [4, 59]],
        [[0, 64], [2, 67], [3, 69], [4, 71], [6, 71]], [[0, 74], [2, 71], [4, 67], [6, 71]], [[0, 72], [2, 71], [4, 69], [6, 66]], [[0, 64], [4, 64]]] },
      B: { flute: true, chords: ['G', 'D', 'Em', 'B', 'G', 'D', 'Am', 'Em'], melody: [
        [[0, 71], [2, 74], [4, 74], [6, 71]], [[0, 69], [2, 74], [4, 69]], [[0, 71], [2, 67], [4, 64], [6, 67]], [[0, 66], [2, 63], [4, 59]],
        [[0, 71], [2, 74], [4, 79], [6, 74]], [[0, 78], [2, 74], [4, 69]], [[0, 72], [2, 71], [4, 69], [6, 66]], [[0, 64]]] } }, { bass: [0, 4], pad: 0.8, sparkle: 0.05 }),
    7: tune(116, 6, [2, 3, 5], { A: [45, 57, 61, 64], D: [38, 57, 62, 66], E: [40, 56, 59, 64], G: [43, 59, 62, 67], Fsm: [42, 57, 61, 66], Bm: [47, 59, 62, 66], Csm: [49, 56, 61, 64] }, 'AABCADBACDBC', { // the pirate cove: a rocking shanty in A
      A: { chords: ['A', 'D', 'A', 'E', 'Fsm', 'D', 'E', 'A'], melody: [
        [[0, 69], [2, 71], [3, 73], [5, 76]], [[0, 78], [3, 74], [5, 78]], [[0, 76], [2, 73], [3, 69]], [[0, 71], [3, 68]],
        [[0, 69], [2, 71], [3, 73], [5, 69]], [[0, 74], [2, 78], [3, 81], [5, 78]], [[0, 76], [2, 74], [3, 71], [5, 68]], [[0, 69]]] },
      B: { chords: ['G', 'D', 'A', 'A', 'G', 'D', 'E', 'E'], melody: [
        [[0, 79], [3, 74], [5, 71]], [[0, 78], [2, 76], [3, 74]], [[0, 73], [2, 74], [3, 76], [5, 73]], [[0, 69], [3, 76]],
        [[0, 79], [2, 78], [3, 79], [5, 74]], [[0, 78], [3, 69], [5, 74]], [[0, 71], [2, 73], [3, 74], [5, 71]], [[0, 76]]] },
      C: { chords: ['D', 'A', 'Bm', 'Fsm', 'D', 'A', 'E', 'E'], melody: REST },
      D: { chords: ['Fsm', 'Bm', 'Fsm', 'Csm', 'D', 'A', 'Bm', 'E'], melody: [
        [[0, 73], [2, 69], [3, 66]], [[0, 71], [3, 74], [5, 78]], [[0, 73], [3, 81], [5, 78]], [[0, 80], [3, 76], [5, 73]],
        [[0, 78], [2, 76], [3, 74], [5, 69]], [[0, 73], [3, 76]], [[0, 74], [2, 73], [3, 71], [5, 66]], [[0, 68], [3, 71]]] } },
      { lead: ['squeeze', 'pluck', 'squeeze', 'squeeze', 'pluck'], bass: [0, 3], pad: 0.7, sparkle: 0, waves: 0.2 }),
    8: tune(60, 8, [2, 5], { E: [40, 59, 64, 68], Csm: [37, 61, 64, 68], Fsm: [42, 57, 61, 66], Fs: [42, 58, 61, 66], A: [45, 57, 61, 64], B: [47, 59, 63, 66], Gsm: [44, 59, 63, 68] }, 'ABCADB', {              // the crystal mine: glass in E, lydian
      A: { chords: ['E', 'Csm', 'E', 'Fsm', 'A', 'E', 'Fs', 'B'], melody: [
        [[0, 88], [3, 83], [6, 80]], [[0, 85], [5, 80]], [[0, 83], [3, 88], [6, 92]], [[0, 90]],
        [[0, 88], [3, 85], [6, 81]], [[0, 83], [4, 80]], [[0, 82], [3, 85], [6, 90]], [[0, 87]]] },
      B: { chords: ['Csm', 'Gsm', 'A', 'E', 'Csm', 'Fs', 'A', 'B'], melody: [
        [[0, 80], [2, 85], [4, 88]], [[0, 87], [6, 83]], [[0, 85], [3, 81], [6, 88]], [[0, 83]],
        [[0, 85], [2, 88], [4, 92]], [[0, 90], [6, 85]], [[0, 88], [3, 85], [6, 81]], [[0, 83], [4, 78]]] },
      C: { chords: ['A', 'E', 'Fsm', 'Csm', 'A', 'Gsm', 'Fs', 'B'], melody: REST },
      D: { chords: ['E', 'Fs', 'E', 'B', 'A', 'Gsm', 'Fsm', 'B'], melody: [
        [[0, 76], [3, 80], [6, 83]], [[0, 82], [4, 78]], [[0, 80], [3, 83], [6, 88]], [[0, 87], [4, 83]],
        [[0, 81], [2, 85], [4, 88]], [[0, 87], [6, 80]], [[0, 85], [3, 81], [6, 78]], [[0, 83]]] } },
      { lead: ['glass'], comp: 'piano', bass: [], sparkle: 0, echo: true, drone: 0.065, high: 24,
        beat: [[3, 'tap', 86, 0.09, -0.5, 1], [4, 'tap', 91, 0.06, -0.4, 2], [7, 'tap', 83, 0.07, 0.5, 1]] }),
    9: tune(76, 8, [3, 5], { Gm: [43, 58, 62, 67], Eb: [39, 58, 63, 67], Bb: [46, 58, 62, 65], F: [41, 57, 60, 65], Cm: [48, 60, 63, 67], D: [50, 57, 62, 66], Dm: [38, 57, 62, 65] }, 'ABDACB', {                    // the giants' library: G minor, by candle light
      A: { chords: ['Gm', 'Eb', 'Cm', 'D', 'Gm', 'Eb', 'D', 'Gm'], melody: [
        [[0, 67], [3, 69], [4, 70], [6, 74]], [[0, 75], [4, 70]], [[0, 72], [3, 70], [4, 67], [6, 63]], [[0, 66], [4, 69]],
        [[0, 70], [2, 69], [4, 67], [6, 62]], [[0, 63], [3, 67], [4, 70]], [[0, 69], [3, 67], [4, 66], [6, 69]], [[0, 67]]] },
      B: { chords: ['Bb', 'F', 'Gm', 'Dm', 'Eb', 'Bb', 'Cm', 'F'], melody: [
        [[0, 74], [3, 72], [4, 70]], [[0, 72], [6, 69]], [[0, 70], [2, 72], [4, 74], [6, 79]], [[0, 77], [4, 74]],
        [[0, 75], [3, 74], [4, 70]], [[0, 74], [4, 65]], [[0, 67], [2, 70], [4, 72], [6, 75]], [[0, 72]]] },
      C: { chords: ['Eb', 'Bb', 'Cm', 'Gm', 'Eb', 'Dm', 'Cm', 'D'], melody: REST },
      D: { chords: ['Cm', 'F', 'Bb', 'Eb', 'Cm', 'D', 'Gm', 'D'], melody: [
        [[0, 67], [2, 72], [4, 75]], [[0, 74], [2, 72], [4, 69]], [[0, 70], [2, 74], [4, 77]], [[0, 75], [4, 67]],
        [[0, 72], [3, 75], [4, 79]], [[0, 78], [4, 74]], [[0, 74], [3, 70], [4, 67]], [[0, 69], [4, 66]]] } },
      { lead: ['clarinet', 'piano', 'clarinet', 'clarinet', 'piano'], comp: 'piano', pad: 0.8, sparkle: 0, clock: 0.17, gain: 0.92 }),
    10: tune(112, 8, [3, 6], { C: [48, 60, 64, 67], F: [41, 60, 65, 69], G: [43, 59, 62, 67], Am: [45, 60, 64, 69], Dm: [50, 57, 62, 65], D: [38, 60, 62, 66], E: [40, 59, 64, 68] }, 'AABCADBACB', {                 // the mushroom forest: on tiptoe in C
      A: { chords: ['C', 'F', 'C', 'G', 'Am', 'D', 'G', 'C'], melody: [
        [[0, 72], [1, 76], [3, 79], [4, 76]], [[0, 77], [2, 81], [3, 77]], [[0, 76], [1, 79], [3, 76], [4, 72]], [[0, 74], [3, 71]],
        [[0, 72], [1, 76], [3, 81], [4, 76]], [[0, 78], [2, 74], [3, 78], [5, 81]], [[0, 79], [1, 77], [3, 74], [4, 71]], [[0, 72], [4, 72]]] },
      B: { chords: ['F', 'C', 'Dm', 'Am', 'F', 'C', 'D', 'G'], melody: [
        [[0, 81], [3, 77], [4, 72]], [[0, 79], [3, 76]], [[0, 77], [1, 76], [3, 74], [4, 69]], [[0, 72], [2, 76]],
        [[0, 69], [1, 72], [3, 77], [4, 81]], [[0, 79], [2, 76], [3, 79]], [[0, 78], [1, 76], [3, 74], [4, 72]], [[0, 71], [2, 74], [4, 79]]] },
      C: { chords: ['Am', 'F', 'C', 'G', 'Am', 'F', 'Dm', 'G'], melody: REST },
      D: { chords: ['E', 'Am', 'E', 'Am', 'F', 'C', 'Dm', 'G'], melody: [
        [[0, 76], [1, 80], [3, 83]], [[0, 81], [3, 76]], [[0, 80], [1, 76], [3, 71], [4, 68]], [[0, 69], [4, 72]],
        [[0, 77], [1, 81], [3, 77], [4, 72]], [[0, 76], [3, 72]], [[0, 74], [1, 77], [3, 81], [4, 77]], [[0, 79], [3, 74]]] } },
      { lead: ['kalimba', 'kalimba', 'pizz'], comp: 'pizz', bass: [0, 4], pad: 1.1, sparkle: 0.1, swing: 0.28, birds: 0.03, gain: 1.06 }),
    11: tune(96, 6, [2, 4], { Bm: [47, 59, 62, 66], G: [43, 59, 62, 67], D: [38, 57, 62, 66], A: [45, 57, 61, 64], Em: [40, 59, 64, 67], Fs: [42, 58, 61, 66] }, 'AABCADBDCB', {                                     // the ice palace: a music-box waltz in B minor
      A: { chords: ['Bm', 'G', 'D', 'A', 'Bm', 'Em', 'Fs', 'Bm'], melody: [
        [[0, 78], [2, 83], [4, 85]], [[0, 86], [4, 83]], [[0, 81], [2, 78], [4, 81]], [[0, 76]],
        [[0, 78], [2, 83], [4, 86]], [[0, 88], [3, 86], [4, 83]], [[0, 82], [2, 85], [4, 78]], [[0, 83]]] },
      B: { chords: ['D', 'A', 'Em', 'Bm', 'G', 'D', 'Em', 'Fs'], melody: [
        [[0, 90], [2, 88], [4, 86]], [[0, 85], [4, 81]], [[0, 83], [2, 88], [4, 91]], [[0, 90]],
        [[0, 86], [2, 83], [4, 79]], [[0, 81], [4, 86]], [[0, 88], [2, 86], [4, 83]], [[0, 85], [4, 82]]] },
      C: { chords: ['G', 'D', 'Em', 'Bm', 'G', 'A', 'Fs', 'Fs'], melody: REST },
      D: { chords: ['G', 'A', 'D', 'Bm', 'Em', 'A', 'D', 'Fs'], melody: [
        [[0, 83], [3, 86], [4, 91]], [[0, 88], [4, 85]], [[0, 86], [2, 81], [4, 78]], [[0, 83]],
        [[0, 79], [2, 83], [4, 88]], [[0, 85], [2, 83], [4, 81]], [[0, 86], [4, 90]], [[0, 85]]] } },
      { lead: ['box'], comp: 'box', pad: 1.1, sparkle: 0.12, high: 24, gain: 0.85,
        beat: [[0, 'sleigh', 108, 0.07, 0.35, 1], [2, 'sleigh', 108, 0.03, 0.35, 1], [4, 'sleigh', 108, 0.04, 0.35, 1]] }),
    12: tune(92, 8, [3, 5, 7], { Dm: [38, 57, 62, 65], E: [40, 56, 59, 64], Am: [45, 57, 60, 64], C: [48, 55, 60, 64], F: [41, 57, 60, 65], G: [43, 59, 62, 67] }, 'AABCADBACDB', {                                    // the sandcastle: a caravan sways home, D dorian with a raised fourth
      A: { chords: ['Dm', 'Dm', 'E', 'Dm', 'Am', 'C', 'E', 'Dm'], melody: [
        [[0, 69], [3, 68], [4, 69], [6, 74]], [[0, 72], [3, 71], [4, 69]], [[0, 68], [3, 71], [4, 68], [6, 64]], [[0, 65], [4, 69]],
        [[0, 72], [3, 71], [4, 72], [6, 76]], [[0, 74], [2, 76], [4, 72], [6, 67]], [[0, 71], [3, 69], [4, 68], [6, 64]], [[0, 65], [3, 64], [4, 62]]] },
      B: { flute: true, chords: ['F', 'C', 'Dm', 'Am', 'F', 'C', 'E', 'Am'], melody: [
        [[0, 77], [3, 76], [4, 72]], [[0, 76], [3, 74], [4, 67]], [[0, 74], [2, 72], [4, 69], [6, 65]], [[0, 64], [4, 69]],
        [[0, 72], [3, 74], [4, 77]], [[0, 79], [3, 76], [4, 72]], [[0, 74], [3, 71], [4, 68], [6, 71]], [[0, 69]]] },
      C: { chords: ['Dm', 'G', 'F', 'C', 'Dm', 'Am', 'E', 'E'], melody: REST },
      D: { chords: ['Am', 'E', 'Am', 'Dm', 'F', 'C', 'E', 'Dm'], melody: [
        [[0, 64], [3, 69], [4, 72]], [[0, 71], [3, 68], [4, 64]], [[0, 69], [2, 71], [4, 72], [6, 76]], [[0, 74], [4, 69]],
        [[0, 72], [3, 69], [4, 65]], [[0, 67], [3, 72], [4, 76]], [[0, 74], [2, 71], [4, 68], [6, 64]], [[0, 62]]] } },
      { lead: ['clarinet', 'pluck', 'pluck', 'clarinet'], bass: [0, 4], pad: 0.8, sparkle: 0, swing: 0.12,
        beat: [[0, 'skin', 45, 0.3, -0.1, 1], [3, 'skin', 52, 0.13, 0.15, 1], [6, 'skin', 52, 0.17, 0.15, 1], [7, 'skin', 57, 0.08, 0.2, 2], [4, 'sleigh', 96, 0.045, 0.45, 1], [0, 'sleigh', 96, 0.03, 0.45, 2]] }),
    13: tune(50, 6, [2, 4], { Db: [37, 56, 61, 65], Ab: [44, 56, 60, 63], Gb: [42, 58, 61, 66], Bbm: [46, 58, 61, 65], Ebm: [39, 58, 63, 66], Fm: [41, 56, 60, 65] }, 'ABCACB', {                                       // the palace under the sea: a whale is sung to sleep
      A: { chords: ['Db', 'Gb', 'Db', 'Ab', 'Bbm', 'Gb', 'Ab', 'Db'], melody: [
        [[0, 80], [3, 77], [4, 73]], [[0, 78], [4, 82]], [[0, 80], [2, 77], [4, 80]], [[0, 75]],
        [[0, 77], [3, 73], [4, 70]], [[0, 73], [4, 78]], [[0, 75], [2, 77], [4, 72]], [[0, 73]]] },
      B: { chords: ['Bbm', 'Fm', 'Gb', 'Db', 'Ebm', 'Db', 'Gb', 'Ab'], melody: [
        [[0, 82], [4, 80]], [[0, 77], [4, 72]], [[0, 78], [2, 77], [4, 73]], [[0, 80]],
        [[0, 78], [3, 82], [4, 87]], [[0, 85], [4, 80]], [[0, 82], [3, 78]], [[0, 80], [4, 75]]] },
      C: { chords: ['Gb', 'Db', 'Ebm', 'Bbm', 'Gb', 'Fm', 'Ab', 'Ab'], melody: REST } },
      { lead: ['box'], comp: 'kalimba', pad: 1.7, sparkle: 0.2, echo: true, hum: 0.075, waves: 0.09, high: 24, gain: 0.74,
        sing: { bar: 3, every: 8, up: -7, voices: 1, level: 0.075, slides: [[0, 1.5, -5, 2], [1.6, 2.2, 3, -7]] },
        beat: [[1, 'drip', 88, 0.05, -0.55, 4], [5, 'drip', 93, 0.04, 0.5, 2]] }),
    14: tune(152, 6, [2, 5], { F: [41, 57, 60, 65], Bb: [46, 58, 62, 65], C: [48, 55, 60, 64], Dm: [38, 57, 62, 65], Gm: [43, 58, 62, 67], G: [43, 59, 62, 65], Am: [45, 57, 60, 64] }, 'AABCADBACDB', {                  // the cloud railway: a merry six-eight in F, with steam
      A: { chords: ['F', 'F', 'Bb', 'F', 'Dm', 'Gm', 'C', 'F'], melody: [
        [[0, 72], [2, 74], [3, 72], [5, 69]], [[0, 72], [3, 77], [5, 76]], [[0, 74], [2, 77], [3, 74], [5, 70]], [[0, 72], [3, 69]],
        [[0, 74], [2, 76], [3, 77], [5, 74]], [[0, 79], [2, 77], [3, 74], [5, 70]], [[0, 72], [1, 74], [2, 76], [3, 79], [5, 76]], [[0, 77], [3, 77]]] },
      B: { chords: ['Bb', 'F', 'C', 'F', 'Bb', 'F', 'G', 'C'], melody: [
        [[0, 82], [3, 77], [5, 74]], [[0, 81], [2, 79], [3, 77]], [[0, 79], [2, 77], [3, 76], [5, 72]], [[0, 77], [3, 72]],
        [[0, 82], [2, 81], [3, 82], [5, 77]], [[0, 81], [3, 77], [5, 72]], [[0, 74], [2, 76], [3, 77], [5, 74]], [[0, 76], [3, 79]]] },
      C: { chords: ['Dm', 'Bb', 'F', 'C', 'Dm', 'Bb', 'G', 'C'], melody: REST },
      D: { chords: ['Dm', 'Am', 'Bb', 'F', 'Gm', 'Dm', 'G', 'C'], melody: [
        [[0, 74], [2, 77], [3, 81]], [[0, 76], [3, 72], [5, 69]], [[0, 70], [2, 74], [3, 77], [5, 74]], [[0, 72], [3, 69]],
        [[0, 70], [3, 74], [5, 79]], [[0, 77], [2, 76], [3, 74]], [[0, 71], [2, 74], [3, 79], [5, 77]], [[0, 76], [3, 72]]] } },
      { lead: ['squeeze', 'pluck', 'clarinet', 'squeeze', 'pluck'], bass: [0, 3], pad: 0.7, sparkle: 0,
        sing: { bar: 7, every: 16, up: 12, voices: 2, level: 0.03, slides: [[0, 0.2, -0.4, 0], [0.32, 0.62, -0.4, 0]] },
        beat: [[0, 'puff', 69, 0.17, -0.25, 1], [1, 'puff', 72, 0.05, -0.1, 1], [2, 'puff', 72, 0.08, 0, 1], [3, 'puff', 69, 0.13, 0.1, 1], [4, 'puff', 72, 0.05, 0.2, 1], [5, 'puff', 72, 0.08, 0.25, 1]] }),
    15: tune(126, 6, [2, 4], { Cm: [48, 60, 63, 67], Fm: [41, 60, 65, 68], G: [43, 59, 62, 67], Ab: [44, 60, 63, 68], Db: [49, 61, 65, 68], Eb: [51, 58, 63, 67], Bb: [46, 58, 62, 65], D: [50, 60, 62, 66] }, 'AABCADBACB', { // the haunted castle: ghosts waltz on tiptoe, though nobody would hear them
      A: { chords: ['Cm', 'Cm', 'Fm', 'G', 'Cm', 'Db', 'G', 'Cm'], melody: [
        [[0, 72], [1, 71], [2, 72], [4, 75]], [[0, 79], [4, 75]], [[0, 77], [1, 76], [2, 77], [4, 80]], [[0, 79]],
        [[0, 84], [2, 79], [4, 75]], [[0, 77], [2, 73], [4, 68]], [[0, 71], [2, 74], [4, 67]], [[0, 72], [2, 72]]] },
      B: { chords: ['Eb', 'Bb', 'Ab', 'Eb', 'Fm', 'Cm', 'D', 'G'], melody: [
        [[0, 79], [2, 82], [4, 79]], [[0, 77], [4, 74]], [[0, 75], [2, 80], [4, 75]], [[0, 79]],
        [[0, 80], [2, 77], [4, 72]], [[0, 79], [2, 75], [4, 72]], [[0, 78], [2, 74], [4, 72]], [[0, 74], [4, 79]]] },
      C: { chords: ['Cm', 'Ab', 'Fm', 'G', 'Cm', 'Ab', 'Db', 'G'], melody: REST },
      D: { chords: ['Fm', 'Cm', 'G', 'Cm', 'Ab', 'Eb', 'Db', 'G'], melody: [
        [[0, 68], [2, 72], [4, 77]], [[0, 75], [4, 72]], [[0, 74], [1, 73], [2, 74], [4, 79]], [[0, 75], [2, 72]],
        [[0, 80], [2, 75], [4, 72]], [[0, 79], [4, 75]], [[0, 77], [1, 76], [2, 77], [4, 80]], [[0, 79], [2, 74], [4, 71]]] } },
      { lead: ['pizz', 'clarinet', 'glass', 'clarinet'], comp: 'pizz', pad: 0.75, sparkle: 0.1, swing: 0.16, high: 12,
        sing: { bar: 3, every: 8, up: 12, voices: 1, level: 0.04, slides: [[0, 0.28, -3, 0], [0.36, 0.95, 1, -5]] },
        beat: [[2, 'tap', 79, 0.07, 0.4, 1], [4, 'tap', 76, 0.05, -0.4, 1], [5, 'tap', 84, 0.05, 0.4, 4]] }),
    16: tune(208, 8, [2, 6], { G: [43, 59, 62, 67], D: [50, 57, 62, 66], C: [48, 60, 64, 67], A: [45, 57, 61, 64], Am: [45, 57, 60, 64], F: [41, 57, 60, 65] }, 'AABBCAADDB', {                                              // the sweet factory: a polka, the machines clap along
      A: { chords: ['G', 'G', 'D', 'D', 'D', 'D', 'G', 'G'], melody: [
        [[0, 74], [2, 79], [3, 78], [4, 79], [6, 74]], [[0, 71], [2, 74], [4, 67]], [[0, 69], [2, 74], [3, 73], [4, 74], [6, 78]], [[0, 76], [2, 74], [4, 69]],
        [[0, 69], [2, 72], [3, 71], [4, 72], [6, 78]], [[0, 76], [2, 74], [4, 72], [6, 69]], [[0, 71], [2, 74], [4, 79], [6, 83]], [[0, 79], [4, 79]]] },
      B: { chords: ['C', 'G', 'D', 'G', 'C', 'G', 'A', 'D'], melody: [
        [[0, 76], [1, 78], [2, 79], [4, 84]], [[0, 83], [2, 79], [4, 74]], [[0, 81], [2, 78], [4, 74], [6, 78]], [[0, 79], [4, 74]],
        [[0, 76], [1, 78], [2, 79], [4, 84], [6, 88]], [[0, 86], [2, 83], [4, 79]], [[0, 81], [2, 85], [4, 88], [6, 85]], [[0, 86], [4, 81]]] },
      C: { chords: ['C', 'G', 'Am', 'D', 'C', 'G', 'D', 'D'], melody: REST },
      D: { chords: ['C', 'F', 'G', 'C', 'Am', 'D', 'G', 'D'], melody: [
        [[0, 79], [4, 76]], [[0, 77], [2, 76], [4, 72]], [[0, 74], [2, 79], [4, 77], [6, 74]], [[0, 76], [4, 72]],
        [[0, 81], [4, 76]], [[0, 78], [2, 76], [4, 74], [6, 69]], [[0, 71], [2, 74], [4, 79]], [[0, 78], [2, 76], [4, 74]]] } },
      { lead: ['squeeze', 'squeeze', 'box', 'squeeze', 'kalimba'], comp: 'pizz', bass: [0, 4], pad: 0.5, sparkle: 0,
        beat: [[2, 'snare', 69, 0.09, 0.3, 1], [6, 'snare', 69, 0.09, 0.3, 1], [0, 'skin', 45, 0.14, 0, 1], [7, 'drip', 91, 0.05, -0.5, 2], [3, 'drip', 86, 0.05, 0.5, 4]] }),
    17: tune(112, 8, [2, 6], { D: [38, 57, 62, 66], G: [43, 59, 62, 67], A: [45, 57, 61, 64], E: [40, 56, 59, 64], Em: [40, 59, 64, 67], Bm: [47, 59, 62, 66] }, 'AABCADBACDB', {                                            // the toy shop: the tin soldiers march, one of them out of step
      A: { chords: ['D', 'D', 'G', 'D', 'A', 'D', 'A', 'D'], melody: [
        [[0, 86], [2, 81], [3, 81], [4, 86], [6, 90]], [[0, 88], [2, 86], [4, 81]], [[0, 83], [2, 86], [3, 86], [4, 91], [6, 86]], [[0, 90], [4, 86]],
        [[0, 88], [2, 85], [3, 85], [4, 81], [6, 85]], [[0, 86], [2, 90], [4, 93]], [[0, 88], [2, 91], [4, 90], [6, 88]], [[0, 86], [2, 86], [4, 86]]] },
      B: { chords: ['G', 'D', 'A', 'D', 'G', 'D', 'Em', 'A'], melody: [
        [[0, 91], [3, 90], [4, 88], [6, 86]], [[0, 90], [4, 81]], [[0, 88], [3, 86], [4, 85], [6, 81]], [[0, 86], [4, 90]],
        [[0, 91], [2, 86], [4, 83], [6, 86]], [[0, 90], [2, 86], [4, 81]], [[0, 83], [2, 88], [4, 91], [6, 88]], [[0, 85], [2, 88], [4, 93]]] },
      C: { chords: ['Bm', 'G', 'D', 'A', 'Bm', 'G', 'E', 'A'], melody: REST },
      D: { chords: ['Bm', 'A', 'G', 'D', 'Em', 'Bm', 'E', 'A'], melody: [
        [[0, 86], [2, 83], [4, 78]], [[0, 85], [4, 81]], [[0, 83], [2, 86], [4, 91]], [[0, 90], [4, 86]],
        [[0, 88], [2, 83], [4, 79]], [[0, 86], [4, 83]], [[0, 92], [2, 88], [4, 83], [6, 88]], [[0, 93], [2, 88], [4, 85]]] } },
      { lead: ['glock'], comp: 'pizz', bass: [0, 4], pad: 0.8, sparkle: 0, high: 24, gain: 1.2,
        beat: [[0, 'snare', 69, 0.15, 0.2, 1], [2, 'snare', 69, 0.08, 0.2, 1], [3, 'snare', 69, 0.06, 0.2, 1], [4, 'snare', 69, 0.13, 0.2, 1], [6, 'snare', 69, 0.09, 0.2, 1], [7, 'snare', 69, 0.07, 0.2, 2], [6.5, 'snare', 69, 0.05, 0.2, 4], [7.5, 'snare', 69, 0.05, 0.2, 4], [0, 'skin', 40, 0.2, -0.1, 1]] })
  };
  // Struck instruments of tunes 7-17, as partials: [ratio, loudness, seconds until it has faded]; ratio 0 = noise, then the last number is how bright (0..1). One recording serves three semitones.
  var STRUCK = {
    glass: [[1, 1, 2.4], [2.01, 0.22, 1.3], [2.76, 0.2, 0.8], [5.4, 0.06, 0.25]],
    piano: [[1, 1, 1.7], [2, 0.38, 1.1], [3, 0.16, 0.7], [4, 0.07, 0.4]],
    pizz: [[1, 1, 0.42], [2, 0.45, 0.26], [3, 0.22, 0.16], [4, 0.1, 0.1]],
    kalimba: [[1, 1, 0.95], [2, 0.1, 0.4], [5.8, 0.12, 0.08]],
    box: [[1, 1, 1.5], [2, 0.16, 0.7], [3.01, 0.08, 0.4], [6.3, 0.07, 0.12]],
    tap: [[1, 1, 0.09], [2.4, 0.4, 0.05]],
    glock: [[1, 1, 1.3], [2.76, 0.3, 0.5], [5.4, 0.12, 0.16]],
    skin: [[1, 1, 0.34], [1.6, 0.45, 0.16], [2.3, 0.2, 0.09], [0, 0.12, 0.03, 0.3]],     // a hand drum
    snare: [[0.42, 0.7, 0.09], [0.75, 0.3, 0.06], [0, 0.8, 0.15, 0.75]],
    puff: [[0, 1, 0.2, 0.3], [0, 0.4, 0.07, 0.8]],                                     // steam
    drip: [[1, 1, 0.16], [1.5, 0.35, 0.06]],
    sleigh: [[1, 0.7, 0.2], [1.13, 0.8, 0.16], [1.29, 1, 0.18], [1.52, 0.8, 0.14], [1.71, 0.7, 0.16], [1.97, 0.5, 0.1]]
  };
  var MELODY_LEVEL = { kalimba: 0.72, pizz: 1.1, box: 0.72, glock: 0.78 };    // as the melody, next to a plucked string
  // Blown instruments: strength of the harmonics, loudness, two reeds slightly apart or one with vibrato.
  var BLOWN = {
    squeeze: { waves: [0, 1, 0.55, 0.42, 0.24, 0.16, 0.08, 0.05], level: 0.125, reeds: [-5, 5], attack: 0.06 },
    clarinet: { waves: [0, 1, 0.04, 0.36, 0.03, 0.14, 0.02, 0.05], level: 0.135, reeds: [0], attack: 0.07 }
  };

  // ------------------------------------------------------------------- engine
  // Works on any BaseAudioContext, so tests can run it offline.
  // `shared` is given for the bare engine that records an effect: no reverb, no
  // compressor, effects go straight to the output.
  function createEngine(ctx, shared) {
    var sr = ctx.sampleRate;

    // --- busses
    var master = ctx.createGain();
    master.gain.value = MASTER_LEVEL;
    var comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.attack.value = 0.004;
    comp.release.value = 0.2;
    var clip = ctx.createWaveShaper();
    clip.curve = softClipCurve();
    master.connect(comp);
    comp.connect(clip);
    if (!shared) clip.connect(ctx.destination);

    var sfx = ctx.createGain();
    var sfxVol = ctx.createGain();
    sfx.connect(sfxVol);
    sfxVol.connect(shared ? ctx.destination : master);
    var music = ctx.createGain();
    music.gain.value = MUSIC_LEVEL;
    var score = ctx.createGain();
    score.gain.value = SCORE_LEVEL;
    var musicVol = ctx.createGain();
    music.connect(musicVol);
    musicVol.connect(score);
    score.connect(clip);

    var hall = ctx.createConvolver();
    if (!shared) hall.buffer = hallImpulse();
    var hallReturn = ctx.createGain();
    hallReturn.gain.value = 0.5;
    hall.connect(hallReturn);
    hallReturn.connect(master);
    var sfxSend = ctx.createGain();
    sfxSend.gain.value = 0.3;
    sfxVol.connect(sfxSend);
    sfxSend.connect(hall);
    var musicSend = ctx.createGain();
    musicSend.gain.value = 0.45;
    musicVol.connect(musicSend);
    musicSend.connect(hall);

    // --- shared buffers
    var noiseBuf = shared ? shared.noise : noiseBuffer(1.5);
    var coinBufs = shared ? shared.coins : [
      coinBuffer([1, 1.51, 2.13, 2.87], 0.16),
      coinBuffer([1, 1.43, 2.31, 3.05], 0.2),
      coinBuffer([1, 1.62, 2.04, 2.66], 0.13)
    ];
    var COIN_BASE_HZ = 2000;
    var pluckCache = {};

    // Straight line up to 0.7, then bends smoothly and never passes 0.95.
    function softClipCurve() {
      var n = 2049, c = new Float32Array(n);
      for (var i = 0; i < n; i++) {
        var x = (i / (n - 1)) * 2 - 1, a = Math.abs(x);
        c[i] = (x < 0 ? -1 : 1) * (a < 0.7 ? a : 0.7 + 0.25 * Math.tanh((a - 0.7) / 0.25));
      }
      return c;
    }

    function noiseBuffer(sec) {
      var b = ctx.createBuffer(1, Math.floor(sr * sec), sr), d = b.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return b;
    }

    // Stone hall: decaying noise that gets darker towards the tail.
    function hallImpulse() {
      var len = Math.floor(sr * 1.3), b = ctx.createBuffer(2, len, sr);
      for (var ch = 0; ch < 2; ch++) {
        var d = b.getChannelData(ch), lp = 0;
        for (var i = 0; i < len; i++) {
          var t = i / len;
          lp += (Math.random() * 2 - 1 - lp) * (0.55 - 0.45 * t);
          d[i] = lp * Math.pow(1 - t, 3) * Math.min(1, i / (sr * 0.008));
        }
      }
      return b;
    }

    // Inharmonic partials: a small struck metal disc.
    function coinBuffer(ratios, sec) {
      var len = Math.floor(sr * (sec + 0.06)), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
      for (var i = 0; i < len; i++) {
        var t = i / sr, v = 0;
        for (var k = 0; k < ratios.length; k++) {
          v += Math.sin(2 * Math.PI * 2000 * ratios[k] * t) * Math.exp(-t * (4 + k * 3) / sec) / (1 + k * 0.7);
        }
        d[i] = v * Math.min(1, t / 0.0008) * Math.min(1, (len - i) / (sr * 0.01));
      }
      return normalise(b);
    }

    function normalise(b) {
      var d = b.getChannelData(0), peak = 0, i;
      for (i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
      for (i = 0; i < d.length; i++) d[i] /= peak || 1;
      return b;
    }

    // Karplus-Strong string. The delay line has a whole number of samples, so
    // `rate` holds the small playback correction that puts the note in tune.
    function pluckBuffer(midi) {
      if (pluckCache[midi]) return pluckCache[midi];
      var f = midiHz(midi), n = Math.max(2, Math.floor(sr / f - 0.5));
      var len = Math.floor(sr * 1.9), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0);
      var keep = Math.pow(10, -3 / (f * 2.6)), lp = 0, mean = 0, i;
      for (i = 0; i < n; i++) { lp += (Math.random() * 2 - 1 - lp) * 0.45; d[i] = lp; mean += lp / n; }
      for (i = 0; i < n; i++) d[i] -= mean;
      d[n] = d[0] * keep;
      for (i = n + 1; i < len; i++) d[i] = keep * 0.5 * (d[i - n] + d[i - n - 1]);
      var fade = Math.floor(sr * 0.25);
      for (i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
      for (i = 0; i < 40; i++) d[i] *= i / 40;
      return (pluckCache[midi] = { buffer: normalise(b), rate: f * (n + 0.5) / sr });
    }

    // Struck note as a sum of fading sines. The sines come from a two-step recurrence, cheap enough for a phone.
    var struckCache = {};
    function struckBuffer(kind, midi) {
      var key = kind + midi;
      if (struckCache[key]) return struckCache[key];
      var f = midiHz(midi), parts = STRUCK[kind], sec = parts.reduce(function (m, p) { return Math.max(m, p[2]); }, 0);
      var len = Math.floor(sr * sec), b = ctx.createBuffer(1, len, sr), d = b.getChannelData(0), rise = sr * 0.002, i;
      parts.forEach(function (p) {
        if (!p[0]) {                                             // noise that dies away
          for (var h = Math.min(len, Math.floor(sr * p[2])), q = Math.pow(0.001, 1 / h), a = p[1], soft = 0, e = 0; e < h; e++) { soft += (Math.random() * 2 - 1 - soft) * p[3]; d[e] += soft * a; a *= q; }
          return;
        }
        var w = 2 * Math.PI * f * p[0] / sr;
        if (w > 2.8) return;                                     // too high for this sample rate
        var n = Math.min(len, Math.floor(sr * p[2])), r = Math.pow(0.001, 1 / n), k = 2 * r * Math.cos(w), rr = r * r;
        var y1 = 0, y2 = -Math.sin(w) / r * p[1];
        for (var j = 0; j < n; j++) { d[j] += y1; var y = k * y1 - rr * y2; y2 = y1; y1 = y; }
      });
      for (i = 0; i < rise; i++) d[i] *= i / rise;
      return (struckCache[key] = normalise(b));
    }

    // --- one bus per effect call
    var bus = sfx, current = null, groups = [], lastStart = {}, lastSize = {}, tapes = {};

    // Remember a started source, and let go of its nodes once it has ended.
    function track(source, end, tail) {
      var g = current;
      if (shared) return;
      if (g) { g.left++; g.sources.push(source); g.end = Math.max(g.end, end); }
      source.onended = function () {
        source.onended = null;
        if (!g) tail.disconnect();
        else if (!--g.left) g.bus.disconnect();
      };
    }

    function fadeOut(g, t) {
      groups.splice(groups.indexOf(g), 1);
      g.bus.gain.setValueAtTime(g.level, t);
      g.bus.gain.linearRampToValueAtTime(0, t + 0.06);
      g.sources.forEach(function (s) { try { s.stop(t + 0.07); } catch (e) { /* already over */ } });
    }

    function play(name, recipe, a, b) {
      var t = ctx.currentTime, rule = RULES[name], copies, used = 0, size = lastSize[name] || 1;
      groups = groups.filter(function (g) { return g.left && g.end > t; });
      copies = groups.filter(function (g) { return g.name === name; });
      if (t - lastStart[name] < rule[0]) {
        // Three chests filled in one go: the biggest pour is the one to hear.
        if (name !== 'pour' || !copies.length || !(a > copies[copies.length - 1].arg)) return;
        fadeOut(copies.pop(), t);
      }
      if (copies.length >= rule[1]) {
        if (!rule[2]) return;
        fadeOut(copies.shift(), t);
      }
      if (rule[2] < 3) {
        var rivals = groups.filter(function (g) { if (g.rank < 3) used += g.sources.length; return g.rank <= rule[2]; });
        rivals.sort(function (x, y) { return x.rank - y.rank || x.start - y.start; });
        while (used + size > VOICES_MAX && rivals.length) {
          if (!rule[2]) return;
          used -= rivals[0].sources.length;
          fadeOut(rivals.shift(), t);
        }
        if (used && used + size > VOICES_MAX) return;
      }
      var g = { name: name, arg: a, rank: rule[2], start: t, end: 0, left: 0, sources: [], bus: ctx.createGain(),
        level: rule[2] > 1 ? 1 / (1 + 0.15 * copies.length) : 1 };       // copies on top of each other are softer
      g.bus.gain.value = g.level;
      g.bus.connect(sfx);
      current = g;
      bus = g.bus;
      try {
        var tape = tapes[name];
        if (tape && (BAKED[name][0] === undefined || BAKED[name][0] === a)) {
          var s = ctx.createBufferSource();
          s.buffer = tape;
          if (name === 'pour' || name === 'rain') s.playbackRate.value = rnd(0.975, 1.025);  // no two alike
          s.connect(bus);
          s.start(t);
          track(s, t + tape.duration * 1.03);
        } else recipe(a, b);
      } finally { current = null; bus = sfx; }
      if (!g.left) return g.bus.disconnect();                             // it chose to be silent
      groups.push(g);
      lastStart[name] = t;
      lastSize[name] = g.sources.length;
    }

    // --- voice helpers
    function out(dest, pan) {
      if (!pan || !ctx.createStereoPanner) return dest;
      var p = ctx.createStereoPanner();
      p.pan.value = pan;
      p.connect(dest);
      return p;
    }

    // Gain node with a quick attack and exponential decay to silence.
    function env(t, attack, decay, level, dest) {
      var g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(level, t + attack);
      g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
      g.connect(dest);
      return g;
    }

    function tone(type, f0, f1, t, attack, decay, level, dest) {
      var o = ctx.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + attack + decay * 0.6);
      o.connect(env(t, attack, decay, level, dest || bus));
      o.start(t);
      o.stop(t + attack + decay + 0.02);
      track(o, t + attack + decay + 0.02);
    }

    function noise(filter, f0, f1, q, t, attack, decay, level, dest) {
      var s = ctx.createBufferSource(), bq = ctx.createBiquadFilter();
      s.buffer = noiseBuf;
      s.loop = true;
      bq.type = filter;
      bq.Q.value = q;
      bq.frequency.setValueAtTime(f0, t);
      if (f1 !== f0) bq.frequency.exponentialRampToValueAtTime(f1, t + attack + decay);
      s.connect(bq);
      bq.connect(env(t, attack, decay, level, dest || bus));
      s.start(t, Math.random());
      s.stop(t + attack + decay + 0.02);
      track(s, t + attack + decay + 0.02);
    }

    function bell(midi, t, decay, level) {
      var f = midiHz(midi);
      tone('sine', f, f, t, 0.003, decay, level);
      tone('sine', f * 2.76, f * 2.76, t, 0.002, decay * 0.45, level * 0.35);
      tone('sine', f * 5.4, f * 5.4, t, 0.001, decay * 0.2, level * 0.15);
    }

    function pluck(midi, t, level, dest, pan) {
      var p = pluckBuffer(midi), s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = p.buffer;
      s.playbackRate.value = p.rate;
      g.gain.value = level;
      s.connect(g);
      var tail = out(dest, pan);
      g.connect(tail);
      s.start(t);
      track(s, t + p.buffer.duration / p.rate, tail === dest ? g : tail);
    }

    // A note of a tune on any plucked or struck instrument.
    function note(kind, midi, t, level, pan) {
      if (kind === 'pluck') return pluck(midi, t, level, band, pan);
      var base = 3 * Math.round(midi / 3), s = ctx.createBufferSource(), g = ctx.createGain(), tail = out(band, pan);
      s.buffer = struckBuffer(kind, base);
      s.playbackRate.value = Math.pow(2, (midi - base) / 12);
      g.gain.value = level;
      s.connect(g);
      g.connect(tail);
      s.start(t);
      track(s, 0, tail === band ? g : tail);
    }

    // Soft brass/horn note.
    function horn(midi, t, dur, level) {
      var f = midiHz(midi), lp = ctx.createBiquadFilter(), g = ctx.createGain();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(f * 1.5, t);
      lp.frequency.linearRampToValueAtTime(f * 4.5, t + 0.07);
      lp.frequency.linearRampToValueAtTime(f * 2, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + 0.035);
      g.gain.setValueAtTime(level, t + dur * 0.6);
      g.gain.linearRampToValueAtTime(0, t + dur);
      lp.connect(g);
      g.connect(bus);
      [-5, 5].forEach(function (cents) {
        var o = ctx.createOscillator();
        o.type = 'sawtooth';
        o.frequency.value = f;
        o.detune.value = cents;
        o.connect(lp);
        o.start(t);
        o.stop(t + dur + 0.02);
        track(o, t + dur + 0.02);
      });
    }

    // Lower the music under a fanfare, then bring it back.
    function duck(t, dur) {
      var g = music.gain;
      g.cancelScheduledValues(t);
      g.setTargetAtTime(MUSIC_LEVEL * 0.08, t, 0.06);
      g.setTargetAtTime(MUSIC_LEVEL, t + dur, 0.7);
    }

    // --- coins
    var MAX_COIN_VOICES = 10;
    var coinEnds = [], lastCoin = -1, streak = 0;

    function clink(semitones, t, level, limited) {
      if (limited) {
        coinEnds = coinEnds.filter(function (end) { return end > ctx.currentTime; });
        if (coinEnds.length >= MAX_COIN_VOICES) return;
      }
      var s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = pick(coinBufs);
      s.playbackRate.value = midiHz(87 + semitones) / COIN_BASE_HZ * rnd(0.992, 1.008);
      g.gain.value = level;
      s.connect(g);
      g.connect(out(bus, rnd(-0.35, 0.35)));
      s.start(t);
      var end = t + s.buffer.duration / s.playbackRate.value;
      if (limited) coinEnds.push(end);
      track(s, end);
    }

    function pentatonic(step) {
      return 12 * Math.floor(step / 5) + PENTATONIC[step % 5];
    }

    var lastStep = -1, snoreEnds = -1, foot = 1;

    var api = {
      coin: function (n) {
        var t = ctx.currentTime;
        if (lastCoin >= 0 && t - lastCoin < 0.035) return;
        streak = lastCoin >= 0 && t - lastCoin < 0.7 ? streak + 1 : 0;
        lastCoin = t;
        // Climb one note every second clink; once on top, wander there.
        var step = Math.floor(streak / 2);
        if (step > 9) step = 6 + Math.floor(Math.random() * 4);
        var level = rnd(0.3, 0.4) * (streak > 6 ? 0.5 : 1);
        clink(pentatonic(step), t, level, true);
        var extra = Math.min(2, Math.floor(Math.log(count(n)) / Math.LN2));
        for (var i = 1; i <= extra; i++) {
          clink(pentatonic(step + i), t + i * rnd(0.018, 0.03), level * 0.55, true);
        }
      },

      pour: function (n) {
        var t = ctx.currentTime;
        n = count(n);
        var dur = clamp(0.35 + Math.sqrt(n) * 0.16, 0.45, 2.6);
        var clinks = Math.round(clamp(4 + n * 0.6, 5, 20 * dur));
        for (var i = 0; i < clinks; i++) {
          var p = i / clinks;
          clink(pentatonic(Math.floor(rnd(0, 9))), t + p * dur + rnd(0, 0.04), rnd(0.12, 0.26) * (1 - p * 0.4));
        }
        noise('bandpass', 5200, 3400, 0.8, t, dur * 0.2, dur * 0.9, 0.09);
        tone('sine', 150, 80, t, 0.004, 0.2, 0.3);             // chest body
        tone('triangle', 240, 170, t, 0.002, 0.09, 0.12);
        bell(81, t + dur, 0.5, 0.09);
        bell(86, t + dur + 0.08, 0.7, 0.08);
      },

      pickup: function () {
        var t = ctx.currentTime;
        noise('bandpass', 700, 2200, 1.2, t, 0.03, 0.12, 0.12);
        tone('triangle', 330, 520, t, 0.005, 0.14, 0.2);
        bell(81, t + 0.05, 0.3, 0.07);
      },

      place: function () {
        var t = ctx.currentTime;
        tone('sine', 190, 85, t, 0.002, 0.2, 0.55);
        tone('triangle', 410, 330, t, 0.001, 0.07, 0.25);      // wood knock
        noise('lowpass', 1500, 400, 0.7, t, 0.001, 0.06, 0.35);
        bell(74, t + 0.09, 0.8, 0.13);
        bell(81, t + 0.17, 1.0, 0.12);
      },

      wrong: function () {
        var t = ctx.currentTime;
        [[67, 0], [64, 0.15]].forEach(function (n) {           // friendly "uh-uh"
          var f = midiHz(n[0]);
          tone('sine', f, f * 0.97, t + n[1], 0.008, 0.2, 0.17);
          tone('triangle', f * 0.5, f * 0.49, t + n[1], 0.008, 0.16, 0.08);
        });
      },

      shelfDone: function () {
        var t = ctx.currentTime;
        duck(t, 1.7);
        [[62, 0, 0.17], [66, 0.16, 0.17], [69, 0.32, 0.17]].forEach(function (n) {
          horn(n[0], t + n[1], n[2], 0.13);
          pluck(n[0] + 12, t + n[1], 0.16, bus);
        });
        [50, 62, 66, 69, 74].forEach(function (m, i) {
          horn(m, t + 0.48, 1.1, i === 4 ? 0.1 : 0.06);
          pluck(m + 12, t + 0.48 + i * 0.03, 0.12, bus);
        });
        [86, 90, 93, 98].forEach(function (m, i) { bell(m, t + 0.6 + i * 0.09, 0.9, 0.05); });
      },

      ability: function () {
        var t = ctx.currentTime;
        noise('bandpass', 900, 7000, 2, t, 0.35, 0.6, 0.13);
        for (var i = 0; i < 11; i++) {
          bell(74 + pentatonic(i), t + i * 0.055, 0.7, 0.07 * (1 - i * 0.05));
        }
        tone('sine', 220, 440, t, 0.25, 0.6, 0.12);
      },

      step: function (onCoins) {
        var t = ctx.currentTime;
        if (lastStep >= 0 && t - lastStep < 0.12) return;
        lastStep = t;
        foot = -foot;
        if (onCoins) {
          noise('bandpass', rnd(2600, 3400), 1800, 1, t, 0.008, 0.1, 0.13);
          for (var i = 0; i < 3; i++) {
            clink(pick([-5, -3, 0, 2, 4]), t + rnd(0, 0.07), rnd(0.06, 0.11), true);
          }
        } else {
          noise('lowpass', rnd(420, 560) + foot * 40, 200, 0.8, t, 0.006, 0.09, 0.4);
          tone('sine', 105 + foot * 5, 65, t, 0.004, 0.08, 0.14);
        }
      },

      jump: function () {
        var t = ctx.currentTime;
        noise('bandpass', 500, 1300, 1, t, 0.03, 0.14, 0.13);
        tone('sine', 200, 400, t, 0.01, 0.16, 0.17);
      },

      dragonSnore: function () {
        var t = ctx.currentTime;
        if (t < snoreEnds) return;
        snoreEnds = t + 2.9;
        breath(t, 1.1, 95, 125, 0.13, 23);                     // in: rattly
        breath(t + 1.35, 1.5, 100, 62, 0.1, 13);               // out: long sigh
        noise('bandpass', 700, 260, 0.9, t + 1.35, 0.3, 1.2, 0.08);
      },

      // One babble syllable; call it for each typed character.
      voice: function (who, ch) {
        var t = ctx.currentTime, v = VOICES[who] || VOICES.morgo;
        ch = ch === undefined || ch === null ? pick(['a', 'e', 'o']) : String(ch).charAt(0).toLowerCase();
        if (!/[a-z0-9\u00e0-\u017f]/.test(ch)) return;         // spaces and punctuation are pauses
        if (t - lastSyllable[who] < v.gap) return;
        lastSyllable[who] = t;
        var code = ch.charCodeAt(0);
        var letter = ch.normalize ? ch.normalize('NFD').charAt(0) : ch;
        if (!VOWELS.hasOwnProperty(letter)) letter = 'aeiou'.charAt(code % 5);
        var f = v.hz * Math.pow(2, ((code * 7) % v.spread - v.spread / 2 + rnd(-0.3, 0.3)) / 12);
        vowel(v, letter, f, f * v.bend, t, v.dur, v.level * rnd(0.85, 1));
      },

      dragonLaugh: function () {
        var t = ctx.currentTime, at = 0;
        for (var i = 0; i < 6; i++) {                          // ho-ho-ho, slowing and sinking
          var f = 118 * Math.pow(0.94, i), level = 0.62 * (1 - i * 0.12);
          vowel(VOICES.morgo, i % 3 === 2 ? 'a' : 'o', f * 1.12, f * 0.85, t + at, 0.16, level);
          noise('bandpass', 600, 380, 1, t + at, 0.015, 0.09, 0.05 * (1 - i * 0.12));
          at += 0.18 + i * 0.012;
        }
      },

      buy: function () {
        var t = ctx.currentTime;
        [0, 0.07, 0.15].forEach(function (d, i) {              // coins on the scales
          clink(pentatonic(3 - i), t + d, 0.22 - i * 0.04);
        });
        tone('triangle', 300, 240, t + 0.2, 0.002, 0.07, 0.16);
        bell(84, t + 0.27, 0.9, 0.14);                         // till
        bell(91, t + 0.33, 1.1, 0.11);
      },

      skill: function () {
        var t = ctx.currentTime;
        tone('sine', 98, 196, t, 0.35, 0.8, 0.16);             // root swelling
        noise('bandpass', 500, 3800, 1.5, t, 0.5, 0.7, 0.07);  // leaves
        [50, 57, 62, 64, 69, 74, 76, 81, 86].forEach(function (m, i) {
          var at = t + 0.62 * Math.pow(i / 8, 0.8);            // branches come faster and faster
          pluck(m, at, 0.2 - i * 0.008, bus, (i % 2 ? 1 : -1) * i * 0.05);
          if (i > 3) bell(m + 12, at + 0.03, 0.9, 0.045);
        });
      },

      levelUp: function () {
        var t = ctx.currentTime;
        [69, 74, 78, 81].forEach(function (m, i) {
          var last = i === 3;
          horn(m - 12, t + i * 0.08, last ? 0.45 : 0.1, 0.08);
          bell(m, t + i * 0.08, last ? 0.9 : 0.3, 0.13);
        });
        bell(93, t + 0.32, 0.8, 0.05);
      },

      squeak: function () {
        var t = ctx.currentTime, k = rnd(0.92, 1.08);
        tone('sine', 1500 * k, 2300 * k, t, 0.012, 0.07, 0.11);
        tone('sine', 1900 * k, 1500 * k, t + 0.1, 0.01, 0.09, 0.09);
      },

      bomb: function () {
        var t = ctx.currentTime, i;
        tone('sine', 130, 52, t, 0.008, 0.35, 0.4);            // soft puff
        noise('lowpass', 1400, 220, 0.6, t, 0.02, 0.4, 0.3);
        noise('bandpass', 600, 4200, 1.8, t + 0.2, 0.55, 0.12, 0.14);   // drawn inwards
        for (i = 0; i < 10; i++) {
          bell(79 + pentatonic(i), t + 0.2 + 0.55 * Math.pow(i / 9, 0.6), 0.3, 0.035 + i * 0.003);
        }
        tone('sine', 330, 660, t + 0.76, 0.004, 0.12, 0.15);   // pop
      },

      note: function (f, d, v, type) { // a plain note of f hertz
        var t = ctx.currentTime; d = d || 0.3; tone(type || 'triangle', f, f, t, 0.008, d, v || 0.3); tone('sine', f * 2, f * 2, t, 0.004, d * 0.6, (v || 0.3) * 0.25);
      },

      uiTap: function () {
        var t = ctx.currentTime;
        tone('sine', 880, 620, t, 0.002, 0.04, 0.12);
        noise('bandpass', 2400, 2400, 1.5, t, 0.001, 0.02, 0.08);
      },

      win: function () {
        var t = ctx.currentTime, i;
        duck(t, 4.2);
        [[62, 0, 0.2], [62, 0.2, 0.12], [66, 0.32, 0.2], [69, 0.52, 0.2], [67, 0.72, 0.2],
         [71, 0.92, 0.2], [74, 1.12, 0.4], [73, 1.52, 0.2], [71, 1.72, 0.2], [74, 1.94, 1.9]
        ].forEach(function (n) {
          horn(n[0], t + n[1], n[2], 0.13);
          pluck(n[0], t + n[1], 0.16, bus);
        });
        [[50, 0, 0.7], [55, 0.72, 0.4], [50, 1.12, 0.4], [57, 1.52, 0.4],
         [50, 1.94, 1.9], [62, 1.94, 1.9], [66, 1.94, 1.9], [69, 1.94, 1.9]
        ].forEach(function (n) { horn(n[0], t + n[1], n[2], 0.06); });
        [0, 0.72, 1.12, 1.52, 1.94].forEach(function (d) {     // hand drum
          tone('sine', 140, 65, t + d, 0.003, 0.22, 0.32);
        });
        for (i = 0; i < 14; i++) bell(86 + pentatonic(i % 8), t + 2 + i * 0.1, 0.8, 0.04);
        for (i = 0; i < 26; i++) clink(pentatonic(Math.floor(rnd(2, 11))), t + 2 + rnd(0, 1.7), rnd(0.03, 0.07));
      },

      // A mushroom as a trampoline: the pitch swings like a spring coming to rest.
      boing: function () {
        var t = ctx.currentTime, k = rnd(0.94, 1.06), o = ctx.createOscillator(), i, at;
        o.type = 'triangle';
        o.frequency.setValueAtTime(130 * k, t);
        for (i = 1; i <= 22; i++) {
          at = i * 0.025;
          o.frequency.linearRampToValueAtTime(k * (250 + 110 * at) * (1 + 0.42 * Math.exp(-5 * at) * Math.sin(2 * Math.PI * 10 * at - 0.6)), t + at);
        }
        o.connect(env(t, 0.008, 0.55, 0.32, bus));
        o.start(t);
        o.stop(t + 0.58);
        track(o, t + 0.58);
        tone('sine', 120, 70, t, 0.003, 0.12, 0.25);
      },

      whoosh: function () {
        var t = ctx.currentTime;
        noise('bandpass', 380, 2600, 1.1, t, 0.2, 0.5, 0.3);
        noise('bandpass', 1400, 5200, 1.6, t + 0.08, 0.22, 0.4, 0.08);
        tone('sine', 190, 420, t, 0.18, 0.4, 0.06);
      },

      cannon: function () {
        var t = ctx.currentTime;
        tone('sine', 150, 55, t, 0.006, 0.4, 0.5);
        tone('triangle', 260, 110, t, 0.004, 0.16, 0.2);       // what a phone can play of the boom
        noise('lowpass', 1100, 180, 0.6, t, 0.012, 0.42, 0.4);
        noise('bandpass', 900, 420, 0.8, t + 0.1, 0.12, 0.5, 0.08);     // the smoke
      },

      pop: function () {
        var t = ctx.currentTime, k = rnd(0.88, 1.15);
        tone('sine', 480 * k, 1250 * k, t, 0.003, 0.08, 0.28);
        noise('bandpass', 3200, 2400, 1.2, t, 0.001, 0.025, 0.12);
      },

      glide: function () {
        var t = ctx.currentTime;
        noise('bandpass', rnd(420, 520), rnd(850, 1050), 0.9, t, 0.3, 0.55, 0.14);
        noise('bandpass', 1700, 1100, 2, t + 0.1, 0.25, 0.4, 0.035);
      },

      map: function () {
        var t = ctx.currentTime;
        [0, 0.055, 0.1, 0.19, 0.235, 0.33].forEach(function (d, i) {     // folds
          var f = rnd(2200, 4600);
          noise('bandpass', f, f * 0.7, 0.9, t + d + rnd(0, 0.015), 0.006, rnd(0.04, 0.08), 0.13 + (i % 3) * 0.04);
        });
        noise('bandpass', 900, 2400, 0.7, t + 0.02, 0.2, 0.22, 0.07);
        noise('lowpass', 1300, 500, 0.7, t + 0.42, 0.006, 0.12, 0.25);  // smoothed flat
      },

      // One step higher for each n (1..5), the last one with a small flourish.
      combo: function (n) {
        var t = ctx.currentTime, i = clamp(Math.round(Number(n)) || 1, 1, 5) - 1, m = [74, 78, 81, 86, 90][i];
        bell(m, t, 0.55 + i * 0.08, 0.17);
        tone('triangle', midiHz(m), midiHz(m), t, 0.003, 0.16, 0.08);
        bell(m + 12, t + 0.05, 0.4, 0.04 + i * 0.006);
        if (i === 4) [93, 98].forEach(function (x, j) { bell(x, t + 0.1 + j * 0.06, 0.6, 0.06); });
      },

      rain: function () {
        var t = ctx.currentTime;
        for (var i = 0; i < 24; i++) {                         // thick at first, then the last few drops
          var p = i / 24;
          clink(pentatonic(Math.floor(rnd(1, 10))), t + 1.45 * Math.pow(p, 1.4) + rnd(0, 0.03), rnd(0.14, 0.26) * (1 - p * 0.45));
        }
        noise('bandpass', 5600, 3800, 0.9, t, 0.15, 0.9, 0.05);
        bell(86, t + 1.3, 0.5, 0.05);
      }
    };

    // One sung vowel: a buzzy source through two formant filters.
    var VOWELS = {         // first and second formant, Hz
      a: [720, 1250], e: [500, 1750], i: [320, 2150], o: [460, 850], u: [340, 720]
    };
    var VOICES = {
      morgo: { hz: 88, spread: 5, bend: 0.86, dur: 0.15, gap: 0.095, level: 0.5, type: 'sawtooth', formant: 0.75, q: 3.5, body: 0.13 },
      bogyo: { hz: 430, spread: 9, bend: 1.12, dur: 0.06, gap: 0.045, level: 0.13, type: 'triangle', formant: 1.5, q: 0.5, body: 0.04 }
    };
    var lastSyllable = {};

    function vowel(v, letter, f0, f1, t, dur, level) {
      var o = ctx.createOscillator(), g = env(t, Math.min(0.025, dur * 0.25), dur, level, bus);
      o.type = v.type;
      o.frequency.setValueAtTime(f0, t);
      o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      VOWELS[letter].forEach(function (hz, i) {
        var bp = ctx.createBiquadFilter(), fg = ctx.createGain();
        bp.type = 'bandpass';
        bp.frequency.value = hz * v.formant;
        bp.Q.value = v.q;
        fg.gain.value = i ? 0.45 : 1;
        o.connect(bp);
        bp.connect(fg);
        fg.connect(g);
      });
      o.start(t);
      o.stop(t + dur + 0.05);
      track(o, t + dur + 0.05);
      tone('sine', f0, f1, t, 0.012, dur * 0.8, v.body * level / v.level);   // round chest tone
    }

    // Low growl with a flutter; harmonics up to ~500 Hz keep it audible on phones.
    function breath(t, dur, f0, f1, level, flutterHz) {
      var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), flut = ctx.createGain();
      var lfo = ctx.createOscillator(), depth = ctx.createGain(), g = ctx.createGain();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f1, t + dur);
      lp.type = 'lowpass';
      lp.frequency.value = 380;
      flut.gain.value = 0.6;
      lfo.frequency.value = flutterHz;
      depth.gain.value = 0.4;
      lfo.connect(depth);
      depth.connect(flut.gain);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + dur * 0.45);
      g.gain.linearRampToValueAtTime(0, t + dur);
      o.connect(lp);
      lp.connect(flut);
      flut.connect(g);
      g.connect(bus);
      o.start(t); lfo.start(t);
      o.stop(t + dur + 0.02); lfo.stop(t + dur + 0.02);
      track(o, t + dur + 0.02); track(lfo, t + dur + 0.02);
    }

    // ----------------------------------------------------------------- music
    var nextBar = -1, bar = 0, formPos = 0, turn = 0, now = TUNES[1], band = null;  // band: the bus of the tune now playing

    function pad(chord, t, dur) {
      chord.slice(1).forEach(function (m, i) {
        var o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain();
        o.type = 'triangle';
        o.frequency.value = midiHz(m);
        o.detune.value = (i - 1) * 5;
        lp.type = 'lowpass';
        lp.frequency.value = 700;
        g.gain.setValueAtTime(0, t);
        g.gain.linearRampToValueAtTime(0.055 * now.pad, t + dur * 0.45);
        g.gain.linearRampToValueAtTime(0, t + dur * 1.35);     // overlaps the next chord
        o.connect(lp);
        lp.connect(g);
        g.connect(band);
        o.start(t);
        o.stop(t + dur * 1.35 + 0.02);
        track(o, 0, g);
      });
    }

    function flute(midi, t, dur) {
      var f = midiHz(midi), g = ctx.createGain(), vib = ctx.createOscillator(), depth = ctx.createGain();
      vib.frequency.value = 4.8;
      depth.gain.setValueAtTime(0, t);
      depth.gain.linearRampToValueAtTime(f * 0.005, t + Math.min(dur, 0.5));
      vib.connect(depth);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(0.13, t + 0.07);
      g.gain.setValueAtTime(0.13, t + dur * 0.7);
      g.gain.linearRampToValueAtTime(0, t + dur);
      g.connect(band);
      [[1, 1], [2, 0.16], [3, 0.07]].forEach(function (h) {
        var o = ctx.createOscillator(), hg = ctx.createGain();
        o.frequency.value = f * h[0];
        hg.gain.value = h[1];
        depth.connect(o.frequency);
        o.connect(hg);
        hg.connect(g);
        o.start(t);
        o.stop(t + dur + 0.02);
      });
      vib.start(t);
      vib.stop(t + dur + 0.02);
      track(vib, 0, g);
    }

    // Concertina and clarinet: one oscillator for each reed.
    function blown(kind, midi, t, dur) {
      var v = BLOWN[kind], f = midiHz(midi), g = ctx.createGain(), level = v.level * rnd(0.9, 1), last;
      var wave = blownWaves[kind] || (blownWaves[kind] = ctx.createPeriodicWave(new Float32Array(v.waves.length), new Float32Array(v.waves)));
      dur = Math.max(dur, 0.16);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + v.attack);
      g.gain.linearRampToValueAtTime(level * 0.7, t + Math.max(v.attack + 0.01, dur * 0.7));
      g.gain.linearRampToValueAtTime(0, t + dur + 0.05);
      g.connect(band);
      v.reeds.forEach(function (cents) {
        last = ctx.createOscillator();
        last.setPeriodicWave(wave);
        last.frequency.value = f;
        last.detune.value = cents;
        last.connect(g);
        last.start(t);
        last.stop(t + dur + 0.07);
      });
      if (v.reeds.length === 1 && dur > 0.7) {                 // long notes begin to sing
        last.detune.setValueAtTime(0, t + 0.3);
        for (var at = 0.4, up = 1; at < dur; at += 0.1, up = -up) last.detune.linearRampToValueAtTime(up * 7, t + at);
      }
      track(last, 0, g);
    }
    var blownWaves = {};

    // Two low notes a fifth apart that never quite stop.
    function drone(root, t, dur, level) {
      var lp = ctx.createBiquadFilter(), g = ctx.createGain(), last;
      lp.type = 'lowpass';
      lp.frequency.value = 420;
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(level, t + dur * 0.4);
      g.gain.setValueAtTime(level, t + dur * 0.9);
      g.gain.linearRampToValueAtTime(0, t + dur * 1.35);
      lp.connect(g);
      g.connect(band);
      [0, 7].forEach(function (up) {
        last = ctx.createOscillator();
        last.type = 'triangle';
        last.frequency.value = midiHz(root + 12 + up);
        last.detune.value = up ? 3 : -3;
        last.connect(lp);
        last.start(t);
        last.stop(t + dur * 1.35 + 0.02);
      });
      track(last, 0, g);
    }

    // A wave rolls up the beach and drains away.
    function wave(t, dur) {
      var s = ctx.createBufferSource(), lp = ctx.createBiquadFilter(), g = ctx.createGain(), top = t + dur * rnd(0.35, 0.45);
      s.buffer = noiseBuf;
      s.loop = true;
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(260, t);
      lp.frequency.exponentialRampToValueAtTime(rnd(800, 1100), top);
      lp.frequency.exponentialRampToValueAtTime(300, t + dur);
      g.gain.setValueAtTime(0, t);
      g.gain.linearRampToValueAtTime(now.waves * rnd(0.8, 1), top);
      g.gain.linearRampToValueAtTime(0, t + dur);
      s.connect(lp);
      lp.connect(g);
      g.connect(band);
      s.start(t, Math.random());
      s.stop(t + dur + 0.02);
      track(s, 0, g);
    }

    // A small bird answers with two to four chirps on notes of the chord: one oscillator, opened for each chirp.
    function bird(chord, t) {
      var o = ctx.createOscillator(), g = ctx.createGain(), tail = out(band, rnd(-0.6, 0.6)), n = 2 + Math.floor(Math.random() * 3);
      g.gain.setValueAtTime(0, t);
      for (var i = 0; i < n; i++) {
        var f = midiHz(pick(chord.slice(1)) + 36), at = t + i * 0.135;
        o.frequency.setValueAtTime(f * 0.86, at);
        o.frequency.exponentialRampToValueAtTime(f, at + 0.045);
        o.frequency.exponentialRampToValueAtTime(f * 0.94, at + 0.1);
        g.gain.linearRampToValueAtTime(now.birds * rnd(0.7, 1), at + 0.02);
        g.gain.linearRampToValueAtTime(0, at + 0.1);
        g.gain.setValueAtTime(0, at + 0.13);
      }
      o.connect(g);
      g.connect(tail);
      o.start(t);
      o.stop(t + n * 0.135 + 0.02);
      track(o, 0, tail === band ? g : tail);
    }

    // Something calls from far away, on notes of the chord that slide: a whale, a ghost, or the two pipes of a steam whistle.
    function sing(chord, t) {
      var v = now.sing, tail = out(band, rnd(-0.5, 0.5)), end = v.slides[v.slides.length - 1], first = Math.floor(rnd(1, 3)), last;
      var g = ctx.createGain();
      g.gain.setValueAtTime(0, t);
      v.slides.forEach(function (s) {
        g.gain.setValueAtTime(0, t + s[0]);
        g.gain.linearRampToValueAtTime(v.level, t + s[0] + s[1] * 0.35);
        g.gain.linearRampToValueAtTime(v.level * 0.7, t + s[0] + s[1] * 0.7);
        g.gain.linearRampToValueAtTime(0, t + s[0] + s[1]);
      });
      g.connect(tail);
      for (var i = 0; i < v.voices; i++) {
        last = ctx.createOscillator();
        last.type = v.voices > 1 ? 'triangle' : 'sine';
        v.slides.forEach(function (s) {
          last.frequency.setValueAtTime(midiHz(chord[first + i] + v.up + s[2]), t + s[0]);
          last.frequency.exponentialRampToValueAtTime(midiHz(chord[first + i] + v.up + s[3]), t + s[0] + s[1] * (v.voices > 1 ? 0.2 : 0.9));
        });
        last.connect(g);
        last.start(t);
        last.stop(t + end[0] + end[1] + 0.02);
      }
      track(last, 0, tail === band ? g : tail);
    }

    function improvise(chord) {
      var notes = [];
      [0, 2, 4].forEach(function (e) {
        if (Math.random() < (e === 0 ? 0.65 : 0.35)) notes.push([e, pick(chord.slice(1)) + now.high]);
      });
      return notes;
    }

    function scheduleBar(t) {
      var phrase = now.phrases[now.form[formPos]], chord = now.chords[phrase.chords[bar]];
      var melody = phrase.melody ? phrase.melody[bar] : improvise(chord);
      var human = function () { return rnd(0, 0.014); };
      var when = function (e) { return t + (e + (e % 2 ? now.swing : 0)) * now.step + human(); };
      var lead = now.lead[turn % now.lead.length], long = now.n * now.step;

      now.bass.forEach(function (e, i) { note(now.comp, chord[i ? 1 : 0] + (i ? 0 : 12), when(e), i ? 0.28 : 0.42, -0.15); });
      now.arp.forEach(function (e, i) {                   // broken chord
        if (now.arp.length > 2 && e % 2 && Math.random() < 0.45) return;
        note(now.comp, chord[1 + (i + bar) % 3], when(e), rnd(0.13, 0.2), -0.3);
      });
      if (now.sing && bar % 8 === now.sing.bar && (now.sing.every < 9 || turn % 2)) sing(chord, when(0));
      if (now.hum) drone(chord[0], t, long, now.hum);
      if (now.drone) drone(chord[0], t, long, now.drone);
      else if (bar % 2 === 0 || phrase.chords[bar] !== phrase.chords[bar - 1]) pad(chord, t, long);
      now.beat.forEach(function (b) { if (bar % b[5] === 0 && Math.random() < 0.9) note(b[1], b[2], when(b[0]), b[3] * rnd(0.7, 1), b[4]); });
      if (now.clock) for (var q = 0; q < now.n; q += 2) note('pizz', chord[q % 4 ? 2 : 1] + 12, when(q), now.clock * (q % 4 ? 0.7 : 1), 0.35);  // tick, tock
      if (now.waves && bar % 4 === 0) wave(t, long * rnd(3.4, 4.2));
      if (now.birds && bar % 2 && Math.random() < 0.6) bird(chord, when(6));

      melody.forEach(function (n, i) {
        if (n[0] > 0 && phrase.melody && Math.random() < 0.1) return;
        var at = when(n[0]), end = i + 1 < melody.length ? melody[i + 1][0] : now.n;
        if (BLOWN[lead]) return blown(lead, n[1], at, Math.min(end - n[0], 5) * now.step * 0.92);
        note(lead, n[1], at, rnd(0.42, 0.52) * (MELODY_LEVEL[lead] || 1), 0.2);
        if (now.echo) {
          note(lead, n[1], at + 1.5 * now.step, 0.15, -0.45);
          note(lead, n[1], at + 3 * now.step, 0.06, 0.55);
        }
        if (n[0] === 0 && Math.random() < now.sparkle) note(lead, n[1] + 12, at + 0.02, 0.12, 0.3);
        if (phrase.flute) flute(n[1], at, (end - n[0]) * now.step * 0.95);
      });

      if (++bar === 8) { bar = 0; formPos = (formPos + 1) % now.form.length; turn++; }
    }

    if (shared) return api;                                    // the recording engine plays recipes bare
    Object.keys(api).forEach(function (name) {
      var recipe = api[name];
      api[name] = function (a, b) { play(name, recipe, a, b); };
    });

    // Record the heavy effects, one after the other. Until then they play live.
    api.warm = function () {
      var OAC = window.OfflineAudioContext;
      return Object.keys(BAKED).reduce(function (before, name) {
        return before.then(function () {
          var b = BAKED[name], off = new OAC(b[2], Math.ceil(b[1] * sr), sr);
          createEngine(off, { noise: noiseBuf, coins: coinBufs })[name](b[0]);
          return off.startRendering();
        }).then(function (tape) { tapes[name] = tape; });
      }, Promise.resolve()).catch(function () { /* live playing goes on */ });
    };
    // The old tune fades, the new one begins at once from its first bar.
    api.setTune = function (id) {
      var old = band, t = ctx.currentTime;
      now = TUNES.hasOwnProperty(id) ? TUNES[id] : TUNES[1]; bar = formPos = turn = 0; nextBar = -1;
      if (old) { old.gain.setTargetAtTime(0, t, 0.09); setTimeout(function () { old.disconnect(); }, 1500); }
      band = ctx.createGain(); band.gain.value = now.gain; band.connect(music);
    };
    api.setTune(1);
    // Volume 0..1; 0.7 is the usual loudness, so there is room above it.
    api.setVolume = function (kind, v) {
      var g = (kind === 'music' ? musicVol : sfxVol).gain, t = ctx.currentTime;
      g.cancelScheduledValues(t); g.setTargetAtTime(v ? Math.pow(v / 0.7, 1.6) : 0, t, 0.03);
    };
    api.scheduleMusic = function (until) {
      if (nextBar < ctx.currentTime) nextBar = ctx.currentTime + 0.15;   // first run or a stall
      while (nextBar < until) {
        scheduleBar(nextBar);
        nextBar += now.n * now.step;
      }
    };
    api.setLevel = function (on) {
      var t = ctx.currentTime;
      master.gain.cancelScheduledValues(t);
      master.gain.setTargetAtTime(on ? MASTER_LEVEL : 0, t, 0.025);
      score.gain.cancelScheduledValues(t);
      score.gain.setTargetAtTime(on ? SCORE_LEVEL : 0, t, 0.025);
    };
    return api;
  }

  // ------------------------------------------------------------ public object
  var ctx = null, engine = null, muted = false, timer = 0, sleepTimer = 0;
  var volume = { music: 0.7, sfx: 0.7 }, song = 1;
  var LOOKAHEAD = 1.0, TICK_MS = 250;

  function audible() { return !!engine && !muted && !document.hidden; }

  function tick() {
    if (audible() && volume.music && ctx.state === 'running') {
      try { engine.scheduleMusic(ctx.currentTime + LOOKAHEAD); } catch (e) { /* keep the game alive */ }
    }
  }

  function quiet(promise) {
    if (promise && promise.catch) promise.catch(function () {});
  }

  // Match the audio context to muted/hidden. Suspending freezes its clock,
  // so music simply carries on where it stopped.
  function refresh() {
    if (!engine) return;
    try {
      clearTimeout(sleepTimer);
      var on = audible();
      engine.setLevel(on);
      if (on) {
        if (ctx.state !== 'running') quiet(ctx.resume());
        if (!timer) timer = setInterval(tick, TICK_MS);
        tick();
      } else {
        clearInterval(timer);
        timer = 0;
        sleepTimer = setTimeout(function () {
          if (!audible() && ctx.state === 'running') quiet(ctx.suspend());
        }, 180);
      }
    } catch (e) { /* audio is optional */ }
  }

  var Sfx = {
    init: function () {
      if (!engine) {
        try {
          var AC = window.AudioContext || window.webkitAudioContext;
          if (!AC) return;
          ctx = ctx || new AC({ latencyHint: 'balanced' });    // a little more slack while a phone is busy drawing
          engine = createEngine(ctx);
          engine.setTune(song); engine.setVolume('music', volume.music); engine.setVolume('sfx', volume.sfx);
          setTimeout(engine.warm, 1200);
          document.addEventListener('visibilitychange', refresh);
          document.addEventListener('pointerup', function () { if (audible() && ctx.state !== 'running') quiet(ctx.resume()); }, true);  // an iPhone stops the sound after a call or an alarm
        } catch (e) { engine = null; return; }
      }
      refresh();
    },
    setMuted: function (m) { muted = !!m; refresh(); },
    setVolume: function (kind, v) { volume[kind] = clamp(+v || 0, 0, 1); if (engine) try { engine.setVolume(kind, volume[kind]); tick(); } catch (e) { /* audio is optional */ } },
    setTune: function (id) { if (id === song) return; song = id; if (engine) try { engine.setTune(id); tick(); } catch (e) { /* audio is optional */ } },
    _createEngine: createEngine      // for offline tests
  };

  ['coin', 'pour', 'pickup', 'place', 'wrong', 'shelfDone', 'ability', 'step', 'jump', 'dragonSnore', 'win',
    'voice', 'dragonLaugh', 'buy', 'skill', 'levelUp', 'squeak', 'bomb', 'uiTap',
    'boing', 'whoosh', 'cannon', 'pop', 'glide', 'map', 'combo', 'rain', 'note']
    .forEach(function (name) {
      Sfx[name] = function (a, b, c, d) {
        // Nothing is queued on a stopped clock, or it would all burst out on resume.
        if (!audible() || !volume.sfx || ctx.state !== 'running') return;
        try { engine[name](a, b, c, d); } catch (e) { /* a missing sound must never stop the game */ }
      };
    });

  window.Sfx = Sfx;
})();
