'use strict';
const test = require('node:test');
const assert = require('node:assert');
global.GITA = require('../js/core.js');
require('../js/quiz.js');
const words = require('../js/words.js');
for (let n = 1; n <= 18; n++) require(`../data/chapter-${String(n).padStart(2, '0')}.js`);
const { core, quiz, content } = global.GITA;

test('only level 1 is open at the start, and each pass opens one more', () => {
  const p = core.emptyProgress();
  assert.deepEqual([1, 2, 18].map((n) => core.isUnlocked(p, n)), [true, false, false]);
  assert.equal(core.saveScore(p, 1, 7), false);
  assert.equal(core.isUnlocked(p, 2), false);
  assert.equal(core.saveScore(p, 1, 8), true);
  assert.equal(core.isUnlocked(p, 2), true);
  assert.equal(core.isUnlocked(p, 3), false);
  assert.equal(core.currentLevel(p), 2);
});

test('a later low score does not take a pass away', () => {
  const p = core.emptyProgress();
  core.saveScore(p, 1, 9); core.saveScore(p, 1, 2);
  assert.equal(p.best[1], 9);
});

test('a quiz that is not passed starts the chapter again, and a level passed before stays complete', () => {
  const p = core.emptyProgress(), { verses } = content[1], hear = () => verses.forEach((v) => core.markRead(p, 1, v.v));
  hear(); core.saveScore(p, 1, 7); core.readAgain(p, 1);
  assert.equal(core.isQuizOpen(p, 1, verses.length), false);
  assert.equal(core.furthestIndex(p, 1, verses), 0);
  hear(); core.saveScore(p, 1, 9); core.saveScore(p, 1, 3); core.readAgain(p, 1);
  assert.equal(core.isQuizOpen(p, 1, verses.length), true);
  assert.equal(core.isUnlocked(p, 2), true);
});

test('lotuses won while reading a chapter again are kept', () => {
  assert.deepEqual(core.cleanProgress({ v: 2, lotus: { 1: 9, 2: 0, 3: -1, 4: 'x' } }).lotus, { 1: 9 });
});

test('the quiz opens only after every shloka, and shlokas open in order', () => {
  const p = core.emptyProgress(); const { verses } = content[1];
  assert.equal(core.furthestIndex(p, 1, verses), 0);
  verses.slice(0, -1).forEach((v) => core.markRead(p, 1, v.v));
  assert.equal(core.isQuizOpen(p, 1, verses.length), false);
  assert.equal(core.furthestIndex(p, 1, verses), verses.length - 1);
  assert.equal(core.markRead(p, 1, verses.at(-1).v), true);
  assert.equal(core.markRead(p, 1, verses.at(-1).v), false);
  assert.equal(core.isQuizOpen(p, 1, verses.length), true);
});

test('the game is complete only when all 18 quizzes are passed', () => {
  const p = core.emptyProgress();
  for (let n = 1; n <= 17; n++) core.saveScore(p, n, 8);
  assert.equal(core.isComplete(p), false);
  core.saveScore(p, 18, 15);
  assert.equal(core.isComplete(p), true);
});

test('damaged saved data is cleaned', () => {
  for (const bad of [null, 5, 'x', [], { read: 1, best: 'a' }]) assert.deepEqual(core.cleanProgress(bad), core.emptyProgress());
  const p = core.cleanProgress({ read: { 1: ['1', '1', 4], 99: ['1'] }, best: { 1: 700, 2: 8 }, v: 2, name: 'x'.repeat(200) });
  assert.deepEqual(p.read, { 1: ['1'] });
  assert.deepEqual(p.best, { 2: 8 });
  assert.equal(p.name.length, 60);
});

test('results from the old ten-question quiz keep their pass and stars', () => {
  const p = core.cleanProgress({ read: {}, best: { 1: 7, 2: 8, 3: 9, 4: 10, 5: 6, 6: 0 } });
  assert.deepEqual(p.best, { 1: 8, 2: 11, 3: 12, 4: 15, 5: 6, 6: 0 });
  assert.deepEqual([1, 2, 3, 4, 5].map((n) => core.starCount(p.best[n])), [1, 2, 2, 3, 0]);
  assert.deepEqual(core.cleanProgress(JSON.parse(JSON.stringify(p))), p);
});

const play = (c, hits, seen) => { const z = quiz.create(c, seen); const list = []; while (!z.over()) { list.push(z.next()); z.answer(hits(list.length - 1, z)); } return { z, list }; };
const chapters = Object.values(content);

test('a perfect quiz is five easy, five medium and five hard questions', () => {
  for (const c of chapters) {
    const { z, list } = play(c, () => true);
    assert.deepEqual(list.map((q) => q.stage), [0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2]);
    assert.equal(z.score(), 15);
  }
});

test('all fifteen questions are asked, even when the pass mark is reached or out of reach', () => {
  for (const hits of [(i) => i < 8, (i) => i >= 7, () => false]) assert.equal(play(content[2], hits).list.length, 15);
});

test('a wrong answer brings another question of the same difficulty', () => {
  const wrong = play(content[2], () => false);
  assert.ok(wrong.list.every((q) => q.stage === 0)); assert.equal(wrong.list.length, 15); assert.equal(wrong.z.passed(), false);
  const { list } = play(content[2], (i) => i !== 2 && i !== 7);
  assert.deepEqual(list.map((q) => q.stage), [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 1, 1, 2, 2, 2]);
  assert.equal(play(content[2], (i) => i < 7).z.passed(), false);
  assert.equal(play(content[2], (i) => i < 8).z.passed(), true);
});

test('questions are sound in every chapter, and the pattern changes every time', () => {
  for (const c of chapters) {
    for (let t = 0; t < 40; t++) {
      const { list } = play(c, () => Math.random() < [1, 0.7, 0.3, 0][t % 4]);
      list.forEach((q, i) => {
        const at = `${c.n}.${q.ref} ${q.kind}`;
        if (i) assert.notEqual(q.look, list[i - 1].look, at);
        assert.ok(c.verses.some((v) => v.v === q.ref), at);
        for (const lang of ['en', 'hi']) {
          assert.ok(q.prompt[lang], at);
          if (q.kind === 'build') continue;
          assert.equal(new Set(q.options[lang]).size, q.options[lang].length, at);
          assert.ok(q.options[lang].every(Boolean) && q.answer >= 0 && q.answer < q.options[lang].length, at);
          if (q.sa) assert.ok(!/[॥०-९]/.test(q.options[lang].join('')), at);
        }
        const v = c.verses.find((o) => o.v === q.ref), right = q.options && q.options.en[q.answer], text = v.s.flatMap((p) => p.l).join(' ');
        if (['match', 'twin', 'pair', 'after'].includes(q.kind)) assert.equal(right, v.en, at);
        if (['fill', 'deepfill'].includes(q.kind)) assert.ok(text.includes(right) && !q.show.join(' ').split(' ').includes(right) || text.split(right).length > 2, at);
        if (q.kind === 'partner') assert.ok(text.replace(/- /g, '').includes(right.split('\n')[0]), at);
        if (q.kind === 'build') { assert.ok(text.includes(q.line), at); assert.deepEqual(q.words.slice().sort(), q.line.split(' ').sort()); assert.notEqual(q.words.join(' '), q.line); }
      });
    }
  }
});

test('no question repeats within a quiz, and a second try brings new hard ones', () => {
  for (const c of chapters) {
    const seen = new Set(); const all = [];
    for (let t = 0; t < 2; t++) {
      const { list } = play(c, () => true, seen);
      const keys = list.map((q) => [q.kind, q.ref, q.prompt.en, q.line || (q.text && q.text.en) || q.options.en[q.answer]].join('|'));
      assert.equal(new Set(keys).size, 15, `chapter ${c.n}`);
      all.push(...list.filter((q) => q.kind === 'close').map((q) => q.prompt.en));
    }
    assert.equal(new Set(all).size, all.length, `chapter ${c.n}`);
  }
});

test('earlier questions do not show the shloka of a hard question that is still to come', () => {
  for (const c of chapters) {
    for (let t = 0; t < 10; t++) {
      const { list } = play(c, () => true);
      list.forEach((q, i) => { if (q.kind === 'close') assert.ok(!list.slice(0, i).some((o) => o.ref === q.ref && o.kind !== 'close'), `${c.n}.${q.ref}`); });
    }
  }
});

test('a short quiz is due after every three shlokas and stays due until it is finished', () => {
  const p = core.emptyProgress(), { verses } = content[1], hear = (from, to) => verses.slice(from, to).forEach((v) => core.markRead(p, 1, v.v)), due = (next) => core.dueThree(p, 1, verses, next);
  assert.equal(due(), null);
  hear(0, 2); assert.equal(due(), null); assert.deepEqual(due('3'), ['1', '2', '3'], 'the third shloka is about to be heard');
  hear(2, 3); assert.deepEqual(due(), ['1', '2', '3']);
  assert.deepEqual(core.dueThree(core.cleanProgress(JSON.parse(JSON.stringify(p))), 1, verses), ['1', '2', '3'], 'also after a reload');
  assert.equal(core.saveShort(p, 1, ['1', '2', '3'], 7, true), false); assert.equal(due(), null);
  hear(3, 6); assert.deepEqual(due(), ['4', '5', '6']);
  core.saveShort(p, 1, ['1', '2', '3'], 5, false); assert.deepEqual(due(), ['4', '5', '6'], 'trying an earlier quiz again does not stand in for the one that is due');
  core.saveShort(p, 1, ['4', '5', '6'], 8, true); assert.equal(due(), null);
  hear(6, 9); core.saveScore(p, 1, 3); core.readAgain(p, 1);
  assert.equal(due(), null); hear(0, 3); assert.deepEqual(due(), ['1', '2', '3'], 'the chapter is read again with its questions');
});

test('shlokas heard in another order do not ask about shlokas that were not heard', () => {
  const p = core.emptyProgress(), { verses } = content[1];
  ['1', '2', '10'].forEach((v) => core.markRead(p, 1, v)); assert.equal(core.dueThree(p, 1, verses), null);
});

test('each three shlokas give one lotus, and trying again can win it', () => {
  const p = core.emptyProgress(), three = ['1', '2', '3'];
  assert.equal(core.saveShort(p, 1, three, 7, true), false); assert.deepEqual([p.tens[1]['3'], core.lotusCount(p)], [7, 0]);
  assert.equal(core.saveShort(p, 1, three, 9, false), true); assert.deepEqual([p.tens[1]['3'], core.lotusCount(p)], [9, 1]);
  assert.equal(core.saveShort(p, 1, three, 10, false), false); assert.equal(core.saveShort(p, 1, three, 2, false), false);
  assert.deepEqual([p.tens[1]['3'], core.lotusCount(p), core.lotusesIn(p, 1)], [10, 1, 1]);
  const again = core.cleanProgress(JSON.parse(JSON.stringify(p))); assert.deepEqual([again.tens, again.lotus], [p.tens, p.lotus]);
  assert.deepEqual(core.cleanProgress({ v: 2, tens: { 1: { 3: 11, 6: -1, 9: 'x', 12: 4 }, 2: 5 } }).tens, { 1: { 12: 4 } });
});

test('the shlokas go in threes, and one or two at the end of a chapter may be left over', () => {
  const { verses } = content[3];
  assert.deepEqual(core.groupAt(verses, 0), ['1', '2', '3']); assert.deepEqual(core.groupAt(verses, 2), ['1', '2', '3']);
  assert.deepEqual(core.groupAt(verses, 41), ['40', '41', '42']);
  assert.equal(core.groupAt(verses, 42), null); assert.equal(core.groupAt(verses, -1), null);
});

test('progress from before the short quizzes does not bring old ones back', () => {
  const read = { 1: ['1', '2', '3', '4', '5', '6', '7'], 2: ['1', '2'] }, p = core.cleanProgress({ v: 2, read });
  assert.deepEqual(p.asked, { 1: 6, 2: 0 }); assert.equal(core.dueThree(p, 1, content[1].verses), null);
  core.markRead(p, 1, '8'); core.markRead(p, 1, '9'); assert.deepEqual(core.dueThree(p, 1, content[1].verses), ['7', '8', '9']);
  for (const asked of [-1, 8, 'x', 2.5, null, undefined]) assert.equal(core.cleanProgress({ v: 2, read, asked: { 1: asked } }).asked[1], 0);
});

test('a short quiz asks ten sound questions about exactly the three shlokas just heard', () => {
  for (const c of chapters) {
    for (let g = 0; g + 3 <= c.verses.length; g += 3) {
      const refs = c.verses.slice(g, g + 3).map((v) => v.v), z = quiz.short(c, refs), list = [], keys = new Set();
      while (!z.over()) { list.push(z.next()); z.answer(list.length % 4 > 0); }
      const name = `${c.n}: ${refs}`, written = list.filter((q) => q.kind === 'bank' || q.kind === 'tf');
      assert.equal(list.length, 10); assert.equal(z.score(), 8);
      assert.deepEqual(written.map((q) => q.ref).sort(), refs.slice().sort(), `${name}: the question written for each shloka is asked`);
      for (const ref of refs) assert.ok(list.filter((q) => q.ref === ref).length >= 2, `${name}: two questions about ${ref}`);
      list.forEach((q, i) => {
        const at = `${name} ${q.kind} ${q.ref}`, v = c.verses.find((o) => o.v === q.ref), right = q.options && q.options.en[q.answer];
        if (i) assert.notEqual(q.look, list[i - 1].look, at);
        if (q.kind === 'unheard') assert.ok(!refs.includes(q.ref) && right === v.en, at); else assert.ok(refs.includes(q.ref), at);
        if (['match', 'heard', 'first', 'after'].includes(q.kind)) assert.equal(right, v.en, at);
        if (q.kind === 'first') assert.equal(q.ref, refs[/end|last/.test(q.prompt.en) ? 2 : 0], at);
        if (q.kind === 'heard') assert.equal(c.verses.filter((o) => refs.includes(o.v) && q.options.en.includes(o.en)).length, 1, at);
        if (q.kind === 'fits') assert.equal(right, q.text.en === v.en ? 'Yes' : 'No', at);
        if (q.kind === 'tf') { const own = c.ask.find((o) => o.ref === q.ref); assert.equal(right, q.claim.en === own.en.a ? 'Right' : 'Wrong', at); }
        for (const lang of ['en', 'hi']) {
          assert.ok(q.prompt[lang], at);
          if (q.kind !== 'build') assert.ok(new Set(q.options[lang]).size === q.options[lang].length && q.options[lang].every(Boolean), at);
        }
        keys.add([q.kind === 'tf' ? 'bank' : q.kind, q.ref, q.kind === 'bank' ? q.prompt.en : q.kind === 'tf' ? q.text.en : q.line || ''].join('|'));
      });
      assert.equal(keys.size, 10, `${name}: no question twice`);
    }
  }
});

test('the order of the questions changes from one short quiz to the next', () => {
  const c = content[1], orders = new Set();
  for (let t = 0; t < 20; t++) { const z = quiz.short(c, ['1', '2', '3']); while (!z.over()) { z.next(); z.answer(true); } orders.add(z.history.map((h) => h.kind).join()); }
  assert.ok(orders.size >= 18, `${orders.size} different orders in 20 quizzes`);
});

test('roman letters follow the scholarly spelling', () => {
  assert.equal(core.toRoman('धर्मक्षेत्रे कुरुक्षेत्रे समवेता युयुत्सवः ।'), 'dharmakṣetre kurukṣetre samavetā yuyutsavaḥ');
  assert.equal(core.toRoman('ॐ तत्सदिति'), 'oṁ tatsaditi');
});

test('long text is split without losing words', () => {
  const text = `${'word '.repeat(80).trim()}. Second sentence here.`;
  const parts = core.chunk(text);
  assert.ok(parts.every((x) => x.length <= 151));
  assert.equal(parts.join(' ').replace(/\s+/g, ' '), text);
});

test('every text on the screens exists in English and in Hindi', () => {
  const { en, hi } = words, LATIN = /Vedabase|Vanipedia|YouTube|Chrome|Microsoft Edge|text-to-speech|Translation|Install app|Add to Home Screen|PDF|<\/?[a-z][^>]*>/g;
  const SAMPLES = { n: 3, k: 7, all: 15, v: '4-6', s: 6 }, call = (f) => (typeof f !== 'function' ? f : f(...[...f.toString().match(/^\(([^)]*)\)/)[1].matchAll(/\w+/g)].map(([name]) => SAMPLES[name] ?? 'X')));
  const flat = (x) => (typeof x === 'string' ? [x] : Object.values(x).flatMap(flat));
  assert.deepEqual(Object.keys(hi), Object.keys(en));
  for (const key of Object.keys(en)) {
    const a = flat(call(en[key])), b = flat(call(hi[key]));
    assert.equal(a.length, b.length, key);
    b.forEach((text, i) => {
      assert.equal(!text, !a[i], key); assert.ok(!/undefined|NaN|\[object/.test(a[i] + text), key);
      if (/[a-z]{3}/i.test(a[i])) assert.ok(/[\u0900-\u097f]/.test(text), `${key} is not in Hindi`);
      assert.ok(!/[A-Za-z]{2}/.test(text.replace(LATIN, '')), `${key} still has English in it: ${text}`);
    });
  }
});
