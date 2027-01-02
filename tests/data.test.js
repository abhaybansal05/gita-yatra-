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

test('every written question has one answer and three other options in both languages, and a real shloka', () => {
  for (const c of chapters) {
    const { quiz, hard, ask, verses } = content[c.n];
    assert.ok(quiz.length >= 12 && hard.length >= 6, `level ${c.n}`);
    assert.deepEqual(ask.map((q) => q.ref), verses.map((v) => v.v), `level ${c.n} has one short-quiz question for each shloka`);
    assert.equal(new Set([...quiz, ...hard, ...ask].flatMap((q) => [q.en.q, q.hi.q])).size, (quiz.length + hard.length + ask.length) * 2, `level ${c.n} asks nothing twice`);
    for (const q of [...quiz, ...hard, ...ask]) {
      for (const lang of ['en', 'hi']) assert.equal(new Set([q[lang].a, ...q[lang].w]).size, 4, q[lang].q);
      assert.match(q.hi.q, /[\u0900-\u097f]/);
      assert.ok(!/[\u0900-\u097f]/.test(JSON.stringify(q.en)), q.en.q);
      assert.ok(verses.some((v) => v.v === q.ref), q.en.q);
    }
  }
});

test('every file the page loads exists', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  for (const [, file] of html.matchAll(/(?:src|href)="([^"#?]+)/g)) assert.ok(fs.existsSync(path.join(root, file)), file);
});

test('the picture for shared links exists, in the size the page names, and is small enough for chat apps', () => {
  const root = path.join(__dirname, '..'), html = fs.readFileSync(path.join(root, 'index.html'), 'utf8'), tag = (name) => html.match(new RegExp(`property="og:${name}" content="([^"]+)"`))[1];
  assert.ok(tag('image').startsWith(tag('url')));
  const jpg = fs.readFileSync(path.join(root, tag('image').slice(tag('url').length)));
  assert.ok(jpg.length < 300000);
  let at = 2;   // walk over the parts of the JPEG to the one that holds its size
  while (!(jpg[at + 1] >= 0xC0 && jpg[at + 1] <= 0xC2)) at += 2 + jpg.readUInt16BE(at + 2);
  assert.deepEqual([jpg.readUInt16BE(at + 7), jpg.readUInt16BE(at + 5)], [Number(tag('image:width')), Number(tag('image:height'))]);
});

test('index.html and the offline copy carry the same version number', () => {
  const read = (f) => fs.readFileSync(path.join(__dirname, '..', f), 'utf8'), html = read('index.html');
  const files = [...html.matchAll(/(?:src|href)="((?:js|css|data)\/[^"]+)"/g)].map((m) => m[1]), version = read('sw.js').match(/gita-yatra-(\d+)'/)[1];
  assert.ok(files.length >= 9);
  for (const f of files) assert.ok(f.endsWith(`?v=${version}`), f);
});

test('the offline copy holds every file of the game', () => {
  const root = path.join(__dirname, '..');
  const listed = [...fs.readFileSync(path.join(root, 'sw.js'), 'utf8').match(/const FILES = \[([\s\S]*?)\];/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
  for (let n = 1; n <= 18; n++) listed.push(`data/chapter-${String(n).padStart(2, '0')}.js`);
  const needed = ['js', 'css', 'data', 'assets'].flatMap((d) => fs.readdirSync(path.join(root, d), { recursive: true }).map((f) => `${d}/${String(f).replaceAll('\\', '/')}`)).filter((f) => /\.(js|css|woff2|svg|png)$/.test(f));
  assert.deepEqual(needed.filter((f) => !listed.includes(f)), []);
  for (const f of listed) assert.ok(f === './' || fs.existsSync(path.join(root, f)), f);
});
