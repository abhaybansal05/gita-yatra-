'use strict';
const test = require('node:test');
const assert = require('node:assert');
global.GITA = require('../js/core.js');
require('../data/chapter-01.js');
require('../data/chapter-12.js');
const { core, content } = global.GITA;

test('only level 1 is open at the start, and each pass opens one more', () => {
  const p = core.emptyProgress();
  assert.deepEqual([1, 2, 18].map((n) => core.isUnlocked(p, n)), [true, false, false]);
  assert.equal(core.saveScore(p, 1, 6), false);
  assert.equal(core.isUnlocked(p, 2), false);
  assert.equal(core.saveScore(p, 1, 7), true);
  assert.equal(core.isUnlocked(p, 2), true);
  assert.equal(core.isUnlocked(p, 3), false);
  assert.equal(core.currentLevel(p), 2);
});

test('a later low score does not take a pass away', () => {
  const p = core.emptyProgress();
  core.saveScore(p, 1, 9); core.saveScore(p, 1, 2);
  assert.equal(p.best[1], 9);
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
  for (let n = 1; n <= 17; n++) core.saveScore(p, n, 7);
  assert.equal(core.isComplete(p), false);
  core.saveScore(p, 18, 10);
  assert.equal(core.isComplete(p), true);
});

test('damaged saved data is cleaned', () => {
  for (const bad of [null, 5, 'x', [], { read: 1, best: 'a' }]) assert.deepEqual(core.cleanProgress(bad), core.emptyProgress());
  const p = core.cleanProgress({ read: { 1: ['1', '1', 4], 99: ['1'] }, best: { 1: 700, 2: 8 }, name: 'x'.repeat(200) });
  assert.deepEqual(p.read, { 1: ['1'] });
  assert.deepEqual(p.best, { 2: 8 });
  assert.equal(p.name.length, 60);
});

test('each quiz has ten different questions with correctly marked answers', () => {
  for (const c of [content[1], content[12]]) {
    for (let i = 0; i < 200; i++) {
      const quiz = core.buildQuiz(c, new Set());
      assert.equal(quiz.length, core.QUIZ_LENGTH);
      assert.equal(new Set(quiz.map((q) => q.q + q.ref)).size, 10);
      for (const q of quiz) {
        assert.equal(new Set(q.options).size, 4);
        const right = q.kind === 'match' ? c.verses.find((v) => v.v === q.ref).en : c.quiz.find((x) => x.q === q.q).a;
        assert.equal(q.options[q.answer], right);
      }
    }
  }
});

test('a second try asks the unused questions first', () => {
  const seen = new Set(); const bank = content[1].quiz.length;
  const asked = new Set([...core.buildQuiz(content[1], seen), ...core.buildQuiz(content[1], seen)].filter((q) => q.kind === 'bank').map((q) => q.q));
  assert.equal(asked.size, Math.min(16, bank));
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
