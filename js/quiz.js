/* Two quizzes. The quiz of a chapter: fifteen arrows that climb from easy to hard. The short quiz: ten questions
   about the three shlokas just heard. Both change the kind of question every time, and every question is built
   in English and Hindi together, so the player can switch at any moment. */
(function (root) {
  'use strict';
  const GITA = root.GITA = root.GITA || {};
  const { QUIZ_LENGTH, PASS_MARK, SHORT_LENGTH, shuffle, toRoman } = GITA.core;
  const STAGES = ['easy', 'medium', 'hard'];
  const TO_CLIMB = 5;          // right answers that open the next stage
  const SHORT = 200;           // longer meanings are hard to compare side by side

  /* ---------- Text helpers ---------- */
  const plain = (line) => line.replace(/\s*(।|॥.*?॥)\s*/g, '').trim();   // also drops the verse number, which would give the answer away
  const wordsOf = (line) => plain(line).split(/\s+/).filter(Boolean);
  const whole = (v) => v.s.flatMap((p) => p.l).map(plain);
  const noSpeaker = (text) => text.replace(/^[A-Z][\w ]{2,30}?(says|asks|replies|answers|speaks)[^:]{0,30}:\s*/, '');

  // How alike two strings look, from 0 to 1, by the letter pairs they share.
  const pairCache = new Map();
  function pairs(text) {
    if (!pairCache.has(text)) { const s = new Set(); for (let i = 0; i < text.length - 1; i++) s.add(text.slice(i, i + 2)); pairCache.set(text, s); }
    return pairCache.get(text);
  }
  function likeness(a, b) {
    const x = pairs(a), y = pairs(b); let both = 0;
    x.forEach((p) => { if (y.has(p)) both++; });
    return x.size + y.size ? 2 * both / (x.size + y.size) : 0;
  }
  // What is worked out once for each chapter: the words of every meaning, and the lookalikes found so far.
  const books = new WeakMap();
  function book(chapter) {
    if (books.has(chapter.verses)) return books.get(chapter.verses);
    const words = new Map(chapter.verses.map((v) => [v, new Set((v.en.toLowerCase().match(/[a-z]{4,}/g) || []).map((w) => w.slice(0, 5)))]));
    const uses = {}; words.forEach((set) => set.forEach((w) => { uses[w] = (uses[w] || 0) + 1; }));
    const weight = (w) => Math.log(chapter.verses.length / uses[w]) ** 2;
    const size = new Map([...words].map(([v, set]) => [v, Math.sqrt([...set].reduce((t, w) => t + weight(w), 0)) || 1]));
    const made = { words, weight, size, at: new Map(chapter.verses.map((v, i) => [v, i])), found: new Map() };
    books.set(chapter.verses, made);
    return made;
  }
  // The texts in `list` that look most like `target`, closest first. The ends count too, so words with the same ending come out as alike.
  function lookalikes(chapter, target, list) {
    const { found } = book(chapter);
    if (!found.has(target)) {
      found.set(target, list.filter((t) => t !== target).map((text) => ({ text, near: likeness(`^${text}$`, `^${target}$`) }))
        .filter((o) => o.near < 0.97).sort((a, b) => b.near - a.near).slice(0, 20));
    }
    return found.get(target);
  }
  // How close two meanings are: the words they share, with rare words counting for more, and a little extra for neighbours.
  function closeness(chapter, v, o) {
    const { words, weight, size } = book(chapter); let both = 0;
    words.get(v).forEach((w) => { if (words.get(o).has(w)) both += weight(w); });
    return both / (size.get(v) * size.get(o));
  }
  function closeMeanings(chapter, v, list) {
    const { at } = book(chapter);
    return list.filter((o) => o !== v).map((o) => ({ v: o, near: closeness(chapter, v, o) + (Math.abs(at.get(v) - at.get(o)) <= 3 ? 0.08 : 0) }))
      .sort((a, b) => b.near - a.near).slice(0, 3);
  }
  // Keeps the questions whose third-closest wrong choice is still close, because those are the hard ones.
  const hardest = (list, keep) => list.filter((o) => o.near.length >= 3).sort((a, b) => b.near[2].near - a.near[2].near).slice(0, keep);

  // A shloka cut into its two halves, or null when a word runs across the cut.
  function halves(v) {
    const lines = v.s.length === 1 ? v.s[0].l : [];
    if (lines.length < 2 || lines.length % 2) return null;
    const mid = lines.length / 2;
    if (lines[mid - 1].trim().endsWith('-')) return null;
    const join = (part) => part.map(plain).join('\n').replace(/-\n/g, '').split('\n');
    return [join(lines.slice(0, mid)), join(lines.slice(mid))];
  }

  const SPEAKERS = { भगवान: 0, अर्जुन: 1, सञ्जय: 2, धृतराष्ट्र: 3 };
  const SPEAKER_NAMES = { en: ['Krishna', 'Arjuna', 'Sanjaya', 'Dhritarashtra'], hi: ['श्रीकृष्ण', 'अर्जुन', 'संजय', 'धृतराष्ट्र'] };
  // Who speaks each verse. Chapter 1 is left out because Sanjaya quotes other people all through it.
  function speakers(chapter) {
    if (chapter.n === 1) return [];
    let now = null; const out = [];
    for (const v of chapter.verses) {
      const heard = new Set();
      for (const part of v.s) {
        if (part.by) { const name = Object.keys(SPEAKERS).find((k) => part.by.includes(k)); now = name === undefined ? null : SPEAKERS[name]; }
        heard.add(now);
      }
      if (heard.size === 1 && now !== null && v.s.length === 1) out.push({ v, who: now });
    }
    return new Set(out.map((x) => x.who)).size > 1 ? out : [];
  }

  /* ---------- The wording of each kind of question, several ways each ---------- */
  const ASK = {
    tf: [['Is this answer right?', 'क्या यह उत्तर सही है?'], ['Right or wrong?', 'सही या गलत?']],
    who: [['Who is speaking here?', 'यहाँ कौन बोल रहा है?'], ['Whose words are these?', 'ये किसके वचन हैं?']],
    pair: [['Which meaning belongs to this shloka?', 'इस श्लोक का अर्थ कौन सा है?'], ['Two meanings, one shloka. Which one fits?', 'दो अर्थ, एक श्लोक। कौन सा सही है?']],
    match: [['What does this shloka say?', 'यह श्लोक क्या कहता है?'], ['Pick the meaning of this shloka.', 'इस श्लोक का भाव चुनिए।']],
    begin: [['Which shloka says this? Only its first half is shown.', 'यह बात किस श्लोक में है? केवल पहला भाग दिखाया गया है।'], ['Find the shloka with this meaning by its first half.', 'पहले भाग से पहचानिए, इस अर्थ वाला श्लोक कौन सा है?']],
    fill: [['Which word is missing from this shloka?', 'इस श्लोक में कौन सा शब्द छूटा है?'], ['Fill the gap in this shloka.', 'श्लोक का खाली स्थान भरिए।']],
    build: [['Tap the words in order to rebuild this line.', 'शब्दों को सही क्रम में छूकर पंक्ति बनाइए।'], ['The words have scattered. Put the line back together.', 'शब्द बिखर गए हैं। पंक्ति फिर से जोड़िए।']],
    partner: [['How does this shloka end?', 'यह श्लोक कैसे पूरा होता है?'], ['Which half completes this shloka?', 'कौन सा भाग इस श्लोक को पूरा करता है?']],
    twin: [['These meanings are close. Which one is this shloka?', 'ये अर्थ मिलते-जुलते हैं। इस श्लोक का कौन सा है?'], ['Look closely. Which meaning is exactly this shloka?', 'ध्यान से देखिए। ठीक इसी श्लोक का अर्थ कौन सा है?']],
    deepfill: [['Only one of these words belongs here. Which?', 'इनमें से एक ही शब्द यहाँ का है। कौन सा?'], ['These words look alike. Which one completes the shloka?', 'ये शब्द मिलते-जुलते हैं। श्लोक किससे पूरा होता है?']],
    after: [['What comes straight after this in the chapter?', 'अध्याय में इसके ठीक बाद क्या कहा गया है?'], ['Which teaching is in the very next shloka?', 'ठीक अगले श्लोक में कौन सी शिक्षा है?']],
    fits: [['Is this the meaning of this shloka?', 'क्या यह इसी श्लोक का अर्थ है?'], ['Do this shloka and this meaning belong together?', 'क्या यह श्लोक और यह अर्थ एक साथ हैं?']],
    heard: [['Which of these is in the three shlokas you just heard?', 'इनमें से कौन सी बात अभी सुने तीन श्लोकों में है?'], ['You have just heard one of these. Which one?', 'इनमें से एक बात आपने अभी सुनी है। कौन सी?']],
    unheard: [['Which of these was not in the three shlokas you just heard?', 'इनमें से कौन सी बात अभी सुने तीन श्लोकों में नहीं थी?'], ['One of these does not belong to the three shlokas. Which one?', 'इनमें से एक बात इन तीन श्लोकों की नहीं है। कौन सी?']],
    first: [['Which of these came first?', 'इनमें से सबसे पहले क्या कहा गया?'], ['With which of these did the three shlokas begin?', 'तीनों श्लोक इनमें से किस बात से शुरू हुए?']],
    last: [['Which of these came last?', 'इनमें से सबसे बाद में क्या कहा गया?'], ['With which of these did the three shlokas end?', 'तीनों श्लोक इनमें से किस बात पर पूरे हुए?']],
  };

  /* ---------- Building blocks ---------- */
  // right and wrong are {en, hi}; `sa` marks options that are Sanskrit and the same in both languages.
  function choose(x, right, wrong, rest) {
    const list = shuffle([right, ...wrong], x.random);
    return Object.assign({ answer: list.indexOf(right), options: { en: list.map((o) => o.en), hi: list.map((o) => o.hi) } }, rest);
  }
  const asked = (x, kind) => { const list = ASK[kind], [en, hi] = list[Math.floor(x.random() * list.length)]; return { en, hi }; };
  const meaning = (v) => ({ en: v.en, hi: v.hi });
  const same = (text) => ({ en: text, hi: text });
  function fromBank(x, kind, q) {
    const at = [0, 1, 2];
    return choose(x, { en: q.en.a, hi: q.hi.a }, at.map((i) => ({ en: q.en.w[i], hi: q.hi.w[i] })), { ref: q.ref, prompt: { en: q.en.q, hi: q.hi.q } });
  }
  const BOTH = { en: true, hi: true };   // the meaning is already on the screen, so the answer does not repeat it
  // The Sanskrit to take words and lines from. Only the short quiz uses shlokas that are read in groups, one shloka at a time.
  function sheets(x) {
    return (x.mates.length ? x.c.verses : x.short).flatMap((v) => { const own = whole(v).flatMap(wordsOf); return v.s.map((p) => ({ v, lines: p.l.map(plain), own })); });
  }
  function missingWord(x, kind, hard) {
    let spots = [];
    for (const { v, lines, own } of sheets(x)) {
      lines.forEach((line, li) => {
        if (line.endsWith('-') || (lines[li - 1] || '').endsWith('-')) return;
        wordsOf(line).forEach((w, wi) => { if (w.length >= 5 && !/[-’ऽ]/.test(w) && own.filter((o) => o === w).length === 1) spots.push({ v, lines, li, wi, w, own }); });
      });
    }
    const every = spots, words = [...new Set(every.map((s) => s.w))];
    const strange = (s) => [...new Set(x.near(every, s.v).map((o) => o.w))].filter((w) => !s.own.includes(w));
    spots = every.filter((s) => x.mine(s.v));
    if (hard) spots = hardest(shuffle(spots, x.random).slice(0, 60).map((s) => Object.assign({ near: lookalikes(x.c, s.w, words).filter((o) => !s.own.includes(o.text)).slice(0, 3) }, s)), 8);
    const spot = x.pick(kind, spots, (s) => `${s.v.v}/${s.w}`, (s) => s.v.v);
    if (!spot) return null;
    const wrong = hard ? spot.near.map((o) => o.text)
      : strange(spot).filter((w) => Math.abs(w.length - spot.w.length) <= 3 && likeness(w, spot.w) < 0.4).slice(0, 3);
    if (wrong.length < 3) return null;
    const lines = spot.lines.map((line, li) => (li === spot.li ? wordsOf(line).map((w, wi) => (wi === spot.wi ? '____' : w)).join(' ') : line));
    return choose(x, same(spot.w), wrong.map(same), { ref: spot.v.v, prompt: asked(x, kind), show: lines, sa: true, brief: [spot.w, ...wrong].every((w) => toRoman(w).length <= 13) });
  }
  function whichMeaning(x, kind, count) {
    const v = x.pick(kind, x.short, (o) => o.v, (o) => o.v);
    if (!v) return null;
    return meaningChoice(x, kind, v, x.near(x.short.map((o) => ({ v: o })), v).slice(0, count).map((o) => o.v), count);
  }
  function meaningChoice(x, kind, v, wrong, count) {
    return wrong.length < count ? null : choose(x, meaning(v), wrong.map(meaning), { ref: v.v, prompt: asked(x, kind), show: whole(v), long: true, told: BOTH });
  }

  /* stage, look (two questions in a row never share one), weight, and how to make it */
  const KINDS = {
    bank: { stage: 0, look: 'ask', weight: 2, make(x) { const q = x.pick('bank', x.c.quiz, (o) => o.en.q, (o) => o.ref); return q && fromBank(x, 'bank', q); } },
    tf: {
      stage: 0, look: 'tf', weight: 1, make(x) {
        const q = x.pick('bank', x.c.quiz, (o) => o.en.q, (o) => o.ref); if (!q) return null;
        const right = x.random() < 0.5, k = Math.floor(x.random() * 3);
        return { brief: true, answer: right ? 0 : 1, options: { en: ['Right', 'Wrong'], hi: ['सही', 'गलत'] }, ref: q.ref, prompt: asked(x, 'tf'), truth: { en: q.en.a, hi: q.hi.a },
          text: { en: q.en.q, hi: q.hi.q }, claim: { en: right ? q.en.a : q.en.w[k], hi: right ? q.hi.a : q.hi.w[k] } };
      },
    },
    who: {
      stage: 0, look: 'who', weight: 1, make(x) {
        const every = speakers(x.c), all = every.filter((o) => x.mine(o.v)); if (!all.length) return null;
        const voices = shuffle([...new Set(all.map((s) => s.who))], x.random);
        // When one person speaks nearly the whole chapter, the short quiz asks only where somebody else speaks too.
        if (x.mates.length && voices.length === 1 && every.filter((o) => o.who === voices[0]).length * 2 > every.length) return null;
        const s = x.pick('who', all.filter((o) => o.who === voices[0] && o.v.en.length <= SHORT), (o) => o.v.v, (o) => o.v.v); if (!s) return null;
        const names = [0, 1, 2, 3].map((i) => ({ en: SPEAKER_NAMES.en[i], hi: SPEAKER_NAMES.hi[i] }));
        const hi = /(कहते|कहा|पूछते|बोले|उत्तर)/.test(s.v.hi) ? '' : s.v.hi;   // these words would give the speaker away
        return choose(x, names[s.who], names.filter((_, i) => i !== s.who), { ref: s.v.v, prompt: asked(x, 'who'), show: whole(s.v), text: { en: noSpeaker(s.v.en), hi }, told: { en: true, hi: !!hi }, brief: true });
      },
    },
    pair: { stage: 0, look: 'meaning', weight: 1, make: (x) => whichMeaning(x, 'pair', 1) },

    match: { stage: 1, look: 'meaning', weight: 1, make: (x) => whichMeaning(x, 'match', 3) },
    begin: {
      stage: 1, look: 'begin', weight: 1, make(x) {
        const list = x.short.filter(halves), v = x.pick('begin', list, (o) => o.v, (o) => o.v); if (!v) return null;
        const first = halves(v)[0].join('\n');
        const wrong = [...new Set(x.near(list.map((o) => ({ v: o })), v).map((o) => halves(o.v)[0].join('\n')))].filter((t) => t !== first).slice(0, 3);
        return wrong.length < 3 ? null : choose(x, same(first), wrong.map(same), { ref: v.v, prompt: asked(x, 'begin'), text: meaning(v), sa: true, told: BOTH });
      },
    },
    fill: { stage: 1, look: 'word', weight: 1, make: (x) => missingWord(x, 'fill', false) },
    build: {
      stage: 1, look: 'build', weight: 1, make(x) {
        const lines = [];
        for (const { v, lines: all } of sheets(x)) all.forEach((line, li) => { const w = wordsOf(line); if (w.length >= 3 && w.length <= 6 && !line.endsWith('-') && !(all[li - 1] || '').endsWith('-')) lines.push({ v, all, li, w }); });
        const s = x.pick('build', lines, (o) => `${o.v.v}/${o.w.join(' ')}`, (o) => o.v.v); if (!s) return null;
        const line = s.w.join(' ');
        let words = shuffle(s.w, x.random); for (let i = 0; i < 20 && words.join(' ') === line; i++) words = shuffle(s.w, x.random);
        return { ref: s.v.v, prompt: asked(x, 'build'), words, line, show: s.all.map((t, li) => (li === s.li ? '…' : t)), text: meaning(s.v), sa: true, told: BOTH };
      },
    },

    close: { stage: 2, look: 'ask', weight: 2, make(x) { const q = x.pick('close', x.c.hard, (o) => o.en.q, (o) => o.ref); return q && fromBank(x, 'close', q); } },
    partner: {
      stage: 2, look: 'partner', weight: 1, make(x) {
        const all = x.c.verses.filter(halves).map((v) => ({ v, first: halves(v)[0], last: halves(v)[1].join('\n') })), ends = [...new Set(all.map((o) => o.last))];
        const close = (i) => {   // in the short quiz one wrong ending is from the other shlokas just heard
          const mate = x.near(all, i.v).find((m) => x.mine(m.v) && m.last !== i.last), alike = lookalikes(x.c, i.last, ends);
          return x.mates.length && mate ? [{ text: mate.last, near: 1 }, ...alike.filter((t) => t.text !== mate.last)].slice(0, 3) : alike.slice(0, 3);
        };
        const o = x.pick('partner', hardest(all.filter((i) => x.mine(i.v)).map((i) => Object.assign({ near: close(i) }, i)), Math.max(8, all.length / 2)), (i) => i.v.v, (i) => i.v.v); if (!o) return null;
        return choose(x, same(o.last), o.near.map((i) => same(i.text)), { ref: o.v.v, prompt: asked(x, 'partner'), show: o.first, sa: true });
      },
    },
    twin: {
      stage: 2, look: 'meaning', weight: 1, make(x) {
        const o = x.pick('twin', hardest(x.short.map((v) => ({ v, near: closeMeanings(x.c, v, x.short) })), Math.max(8, x.short.length / 2)), (i) => i.v.v, (i) => i.v.v);
        return o && meaningChoice(x, 'twin', o.v, o.near.map((i) => i.v), 3);
      },
    },
    deepfill: { stage: 2, look: 'word', weight: 1, make: (x) => missingWord(x, 'deepfill', true) },
    after: {
      stage: 2, look: 'after', weight: 1, make(x) {
        const all = x.c.verses, fits = (v) => v && v.en.length <= SHORT;
        const v = x.pick('after', all.filter((o, i) => fits(o) && fits(all[i + 1])), (o) => o.v, (o) => [o.v, all[all.indexOf(o) + 1].v]); if (!v) return null;
        const i = all.indexOf(v), near = all.filter((o, j) => fits(o) && j !== i && j !== i + 1).sort((a, b) => Math.abs(all.indexOf(a) - i) - Math.abs(all.indexOf(b) - i)).slice(0, 5);
        return near.length < 3 ? null : choose(x, meaning(all[i + 1]), shuffle(near, x.random).slice(0, 3).map(meaning), { ref: all[i + 1].v, prompt: asked(x, 'after'), text: meaning(v), long: true, told: BOTH });
      },
    },
  };

  /* `seen` remembers questions from earlier tries, so a second try brings new ones where it can.
     `x.saved` holds the shlokas of the hard questions still to come. Earlier questions leave them alone, so they cannot give an answer away. */
  function context(chapter, seen, random, only) {
    const used = new Set(), uses = {}; let latest = [];
    const short = chapter.verses.filter((v) => v.en.length <= SHORT && v.s.length === 1);
    // `mates` are the shlokas of a short quiz. Its questions are about them, and its wrong choices come from them first.
    const x = { c: chapter, short, mates: only ? chapter.verses.filter((v) => only.has(v.v)) : [], random, again: false, saved: new Set() };
    x.mine = (v) => !only || only.has(v.v);
    x.near = (list, v) => { const rest = shuffle(list.filter((o) => o.v !== v), random); return only ? [...rest.filter((o) => only.has(o.v.v)), ...rest.filter((o) => !only.has(o.v.v))] : rest; };
    x.pick = (kind, all, keyOf, refOf) => {
      const list = only ? all.filter((item) => [].concat(refOf(item)).every((ref) => only.has(ref))) : all;
      const rated = shuffle(list, random).map((item) => {
        const key = `${kind}:${keyOf(item)}`, shows = [].concat(refOf(item)), old = used.has(key), times = Math.max(...shows.map((ref) => uses[ref] || 0));
        const spoils = kind !== 'close' && shows.some((ref) => x.saved.has(ref));
        // The short quiz goes round its three shlokas evenly. The quiz of the chapter moves on to shlokas it has not shown.
        const worn = only ? times * 2 + (shows.some((ref) => latest.includes(ref)) ? 1.5 : 0) : times ? 2 : 0;
        return { item, key, shows, old, cost: (old ? 10 : 0) + (spoils ? 4 : 0) + (seen.has(key) ? 3 : 0) + worn };
      });
      if (!x.again && rated.every((r) => r.old)) return null;
      const best = rated.reduce((a, b) => (b.cost < a.cost ? b : a), { cost: 99 });
      x.chosen = best;
      return best.item || null;
    };
    x.keepChoice = () => { used.add(x.chosen.key); latest = x.chosen.shows; latest.forEach((ref) => { uses[ref] = (uses[ref] || 0) + 1; }); seen.add(x.chosen.key); };
    return x;
  }

  const streak = (history) => { let k = 0; for (let i = history.length - 1; i >= 0 && history[i].hit; i--) k++; return k; };

  function create(chapter, seen = new Set(), random = Math.random) {
    const x = context(chapter, seen, random), times = {};
    const unseen = shuffle(chapter.hard, random).sort((a, b) => seen.has(`close:${a.en.q}`) - seen.has(`close:${b.en.q}`));
    unseen.slice(0, 3).forEach((q) => x.saved.add(q.ref));
    let lastLook = '';
    const z = {
      n: chapter.n, length: QUIZ_LENGTH, stage: 0, right: [0, 0, 0], history: [], current: null,
      score: () => z.right[0] + z.right[1] + z.right[2],
      passed: () => z.score() >= PASS_MARK,
      over: () => z.history.length >= QUIZ_LENGTH,
      next() {
        const names = Object.keys(KINDS).filter((k) => KINDS[k].stage === z.stage);
        const order = names.map((k) => [k, (times[k] || 0) / KINDS[k].weight + random() * 0.45]).sort((a, b) => a[1] - b[1]).map((e) => e[0]);
        const fresh = order.filter((k) => KINDS[k].look !== lastLook);
        for (const [list, again] of [[fresh, false], [fresh, true], [order, true]]) {
          x.again = again;
          for (const kind of list) {
            const q = KINDS[kind].make(x);
            if (!q) continue;
            x.keepChoice(); times[kind] = (times[kind] || 0) + 1; lastLook = KINDS[kind].look;
            return z.current = Object.assign({ kind, look: lastLook, stage: z.stage }, q);
          }
        }
        throw new Error('No question could be made');
      },
      // A right answer climbs towards the next stage. A wrong one brings another question from the same stage.
      answer(hit) {
        const q = z.current;
        z.history.push({ hit, ref: q.ref, kind: q.kind, stage: z.stage });
        if (hit) z.right[z.stage]++;
        const climbed = hit && z.stage < 2 && z.right[z.stage] >= TO_CLIMB;
        if (climbed) z.stage++;
        return climbed;
      },
      streak: () => streak(z.history),
    };
    return z;
  }

  /* ---------- The short quiz ---------- */
  const yes = { en: ['Yes', 'No'], hi: ['हाँ', 'नहीं'] };
  // Meanings from the rest of the chapter that cannot be mistaken for one of the three.
  const strangers = (x) => shuffle(x.short.filter((o) => !x.mine(o) && x.mates.every((v) => closeness(x.c, v, o) < 0.45)), x.random);
  const allShort = (x) => x.mates.every((v) => v.en.length <= SHORT);
  const ABOUT_THREE = {
    fits: {
      look: 'tf', make(x) {
        const v = x.pick('fits', x.short, (o) => o.v, (o) => o.v); if (!v) return null;
        const right = x.random() < 0.5, shown = right ? v : x.near(x.short.map((o) => ({ v: o })), v)[0].v;
        return { brief: true, answer: right ? 0 : 1, options: yes, ref: v.v, prompt: asked(x, 'fits'), show: whole(v), text: meaning(shown), told: right ? BOTH : undefined };
      },
    },
    heard: {
      look: 'list', make(x) {
        const v = x.pick('heard', x.mates.filter((o) => o.en.length <= SHORT), (o) => o.v, (o) => o.v), wrong = strangers(x).slice(0, 3);
        return v && wrong.length === 3 ? choose(x, meaning(v), wrong.map(meaning), { ref: v.v, prompt: asked(x, 'heard'), long: true, told: BOTH }) : null;
      },
    },
    unheard: {
      look: 'list', make(x) {
        const o = strangers(x)[0]; if (!o || !allShort(x)) return null;
        x.chosen = { key: `unheard:${o.v}`, shows: [] };
        return choose(x, meaning(o), x.mates.map(meaning), { ref: o.v, prompt: asked(x, 'unheard'), long: true, told: BOTH });
      },
    },
    first: {
      look: 'list', make(x) {
        const at = x.mates.map((v) => x.c.verses.indexOf(v)); if (at.length < 3 || at[2] - at[0] !== 2 || !allShort(x)) return null;
        const end = x.random() < 0.5 ? 0 : 2, v = x.mates[end];
        x.chosen = { key: `first:${end}:${v.v}`, shows: [v.v] };
        return choose(x, meaning(v), x.mates.filter((o) => o !== v).map(meaning), { ref: v.v, prompt: asked(x, end ? 'last' : 'first'), long: true, told: BOTH });
      },
    },
  };
  // Which kinds belong to the first four, the next three and the last three questions.
  const COURSE = [['fits', 'heard', 'who'], ['match', 'begin', 'fill', 'build', 'first'], ['partner', 'deepfill', 'after', 'unheard']];

  // `refs` are the shlokas just heard. One question was written for each of them, and they come at different places every time.
  function short(chapter, refs, seen = new Set(), random = Math.random) {
    const x = context(Object.assign({}, chapter, { quiz: chapter.ask }), seen, random, new Set(refs)), done = new Set();
    const written = [...shuffle([[0, 2], [0, 3], [1, 3]], random)[0], 4 + Math.floor(random() * 6)];
    let lastLook = '', owed = 0;
    const z = {
      n: chapter.n, refs, length: SHORT_LENGTH, history: [], current: null,
      score: () => z.history.filter((h) => h.hit).length,
      over: () => z.history.length >= SHORT_LENGTH,
      next() {
        const k = z.history.length, part = k < 4 ? 0 : k < 7 ? 1 : 2, mix = (list) => shuffle(list, random);
        const own = mix(['bank', 'bank', 'tf']), others = mix(COURSE[part]), rest = [0, 1, 2].filter((i) => i !== part).flatMap((i) => mix(COURSE[i]));
        if (written.includes(k)) owed++;   // stays owed when the question before it looked the same
        const order = [...new Set(owed ? [...own, ...others, ...rest] : [...others, ...rest, ...own])];
        // Towards the end, a shloka with fewer than two questions comes first.
        const behind = k < 6 ? [] : refs.filter((ref) => z.history.filter((h) => h.ref === ref).length < 2);
        for (const [look, again, all] of [[true, false, false], [true, false, true], [false, false, true], [false, true, true]]) {
          if (!all && !behind.length) continue;
          x.again = again;
          for (const kind of order) {
            const maker = ABOUT_THREE[kind] || KINDS[kind];
            if ((look && maker.look === lastLook) || (done.has(kind) && kind !== 'bank' && !again)) continue;
            const q = maker.make(x); if (!q || (!all && !behind.includes(q.ref))) continue;
            x.keepChoice(); done.add(kind); lastLook = maker.look;
            if (own.includes(kind)) owed = Math.max(0, owed - 1);
            return z.current = Object.assign({ kind, look: lastLook, stage: part }, q);
          }
        }
        throw new Error('No question could be made');
      },
      answer(hit) { z.history.push({ hit, ref: z.current.ref, kind: z.current.kind }); return false; },
      streak: () => streak(z.history),
    };
    return z;
  }

  GITA.quiz = { STAGES, TO_CLIMB, KINDS, create, short, likeness, halves, closeness };
  if (typeof module !== 'undefined' && module.exports) module.exports = GITA;
})(typeof window !== 'undefined' ? window : globalThis);
