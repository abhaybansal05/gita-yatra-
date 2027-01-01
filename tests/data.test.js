'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
global.GITA = require('../js/core.js');
require('../data/chapters.js');
for (let n = 1; n <= 18; n++) require(`../data/chapter-${String(n).padStart(2, '0')}.js`);
const { core, chapters, content } = global.GITA;

// Shlokas in each chapter of Bhagavad-gita As It Is.
const SHLOKAS = [46, 72, 43, 42, 29, 47, 30, 28, 34, 42, 55, 20, 35, 27, 20, 24, 28, 78];

test('there are 18 levels and 700 shlokas', () => {
  assert.equal(chapters.length, 18);
  assert.deepEqual(chapters.map((c) => c.shlokas), SHLOKAS);
  assert.equal(SHLOKAS.reduce((a, b) => a + b), 700);
});

test('every shloka is present, in order, with all three readings', () => {
  for (const c of chapters) {
    const { verses } = content[c.n];
    assert.equal(verses.length, c.texts);
    let expected = 1;
    for (const v of verses) {
      const [from, to = from] = v.v.split('-').map(Number);
      assert.equal(from, expected, `${c.n}.${v.v}`);
      expected = to + 1;
      assert.equal(v.s.length, to - from + 1, `${c.n}.${v.v} has one Sanskrit part per shloka`);
      const marks = v.s.map((p) => p.l.at(-1).match(/॥ ([०-९]+) ॥$/)[1].replace(/./g, (d) => '०१२३४५६७८९'.indexOf(d)));
      assert.deepEqual(marks.map(Number), v.s.map((_, i) => from + i), `${c.n}.${v.v} numbers`);
      assert.match(v.en, /[.?!]$/);
      assert.match(v.hi, /^[^A-Za-z]+$/);
      const spoken = core.narration(v);
      assert.deepEqual(spoken.map((s) => s.step), ['sa', 'en', 'hi']);
      for (const s of spoken) { assert.ok(s.chunks.length); for (const t of s.chunks) assert.ok(t.length <= 160 && !/[॥०-९<>]/.test(t), t); }
      for (const p of v.s) assert.match(core.toRoman(p.l.join(' ')), /^[a-zāīūṛṝḷṅñṭḍṇśṣṁḥ’\u0310\s-]+$/);
    }
    assert.equal(expected - 1, c.shlokas);
  }
});

test('every quiz question has one answer, three other options and a real shloka', () => {
  for (const c of chapters) {
    const { quiz, verses } = content[c.n];
    assert.ok(quiz.length >= 12, `level ${c.n}`);
    for (const q of quiz) {
      assert.equal(new Set([q.a, ...q.w]).size, 4, q.q);
      assert.ok(verses.some((v) => v.v === q.ref), q.q);
    }
  }
});

test('every file the page loads exists', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [, file] of html.matchAll(/(?:src|href)="([^"#]+)"/g)) assert.ok(fs.existsSync(path.join(root, file)), file);
});
