/* Game rules and text helpers. Nothing in this file touches the page, so the tests can run it in Node. */
(function (root) {
  'use strict';
  const GITA = root.GITA = root.GITA || {};
  GITA.content = {};
  GITA.addChapter = (c) => { GITA.content[c.n] = c; };

  const QUIZ_LENGTH = 10;
  const PASS_MARK = 7;
  const MATCH_QUESTIONS = 2;

  /* ---------- Devanagari to roman letters (IAST) ---------- */
  const VOWELS = { अ: 'a', आ: 'ā', इ: 'i', ई: 'ī', उ: 'u', ऊ: 'ū', ऋ: 'ṛ', ॠ: 'ṝ', ऌ: 'ḷ', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ॐ: 'oṁ' };
  const SIGNS = { 'ा': 'ā', 'ि': 'i', 'ी': 'ī', 'ु': 'u', 'ू': 'ū', 'ृ': 'ṛ', 'ॄ': 'ṝ', 'ॢ': 'ḷ', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au' };
  const ROMAN = ['k', 'kh', 'g', 'gh', 'ṅ', 'c', 'ch', 'j', 'jh', 'ñ', 'ṭ', 'ṭh', 'ḍ', 'ḍh', 'ṇ', 't', 'th', 'd', 'dh', 'n', 'p', 'ph', 'b', 'bh', 'm', 'y', 'r', 'l', 'v', 'ś', 'ṣ', 's', 'h'];
  const CONSONANTS = {};
  Array.from('कखगघङचछजझञटठडढणतथदधनपफबभमयरलवशषसह').forEach((c, i) => { CONSONANTS[c] = ROMAN[i]; });
  const OTHER = { 'ं': 'ṁ', 'ः': 'ḥ', 'ँ': 'm̐', 'ऽ': '’' };

  function toRoman(text) {
    const chars = Array.from(text.replace(/\s*(॥.*?॥|।)/g, '').trim());
    let out = '';
    for (let i = 0; i < chars.length; i++) {
      const ch = chars[i];
      const next = chars[i + 1];
      if (CONSONANTS[ch]) {
        out += CONSONANTS[ch];
        if (next === '्') i++;
        else if (SIGNS[next]) { out += SIGNS[next]; i++; }
        else out += 'a';
      } else out += VOWELS[ch] || OTHER[ch] || ch;
    }
    return out;
  }

  /* ---------- Text for the voice ---------- */

  // Chrome stops long utterances after about 15 seconds, so speech goes out in short pieces.
  function chunk(text, max = 150) {
    const sentences = text.match(/[^.!?।;:]+[.!?।;:]*['’]?\s*/g) || [text];
    const out = [];
    for (const sentence of sentences) {
      let rest = sentence.trim();
      while (rest.length > max) {
        let cut = rest.lastIndexOf(',', max);
        if (cut < max / 3) cut = rest.lastIndexOf(' ', max);
        if (cut <= 0) cut = max;
        out.push(rest.slice(0, cut + 1).trim());
        rest = rest.slice(cut + 1).trim();
      }
      if (/[\p{L}\p{N}]/u.test(rest)) out.push(rest);
    }
    return out;
  }

  function shlokaChunks(verse) {
    const out = [];
    for (const part of verse.s) {
      if (part.by) out.push(part.by);
      part.l.join('\n').replace(/-\n/g, '').split('\n').forEach((line) => {
        const clean = line.replace(/॥.*?॥/g, '').replace(/[।ऽ]/g, '').trim();
        if (clean) out.push(clean);
      });
    }
    return out;
  }

  function narration(verse) {
    return [
      { step: 'sa', lang: 'sa', chunks: shlokaChunks(verse) },
      { step: 'en', lang: 'en', chunks: chunk(verse.en) },
      { step: 'hi', lang: 'hi', chunks: chunk(verse.hi) },
    ];
  }

  /* ---------- Progress ---------- */
  const emptyProgress = () => ({ read: {}, best: {}, name: '' });

  function cleanProgress(raw) {
    const p = emptyProgress();
    if (!raw || typeof raw !== 'object') return p;
    for (let n = 1; n <= 18; n++) {
      const read = raw.read && raw.read[n];
      if (Array.isArray(read)) p.read[n] = [...new Set(read.filter((v) => typeof v === 'string'))];
      const best = raw.best && raw.best[n];
      if (Number.isInteger(best) && best >= 0 && best <= QUIZ_LENGTH) p.best[n] = best;
    }
    if (typeof raw.name === 'string') p.name = raw.name.slice(0, 60);
    return p;
  }

  const readCount = (p, n) => (p.read[n] || []).length;
  const isRead = (p, n, v) => (p.read[n] || []).includes(v);
  const isPassed = (p, n) => (p.best[n] || 0) >= PASS_MARK;
  const isUnlocked = (p, n) => n === 1 || isPassed(p, n - 1);
  const isQuizOpen = (p, n, texts) => isUnlocked(p, n) && readCount(p, n) >= texts;
  const isComplete = (p) => Array.from({ length: 18 }, (_, i) => i + 1).every((n) => isPassed(p, n));

  function markRead(p, n, v) {
    if (isRead(p, n, v)) return false;
    (p.read[n] = p.read[n] || []).push(v);
    return true;
  }

  function saveScore(p, n, score) {
    p.best[n] = Math.max(p.best[n] || 0, score);
    return score >= PASS_MARK;
  }

  // The level to play now: the first one without a passed quiz.
  function currentLevel(p) {
    for (let n = 1; n <= 18; n++) if (!isPassed(p, n)) return n;
    return 18;
  }

  // Shlokas open one after another. Anything already heard can be revisited.
  function furthestIndex(p, n, verses) {
    const i = verses.findIndex((v) => !isRead(p, n, v.v));
    return i === -1 ? verses.length - 1 : i;
  }

  /* ---------- Quiz ---------- */
  function shuffle(list, random = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function withOptions(q, random) {
    const options = shuffle([q.a, ...q.w], random);
    return { kind: q.kind || 'bank', q: q.q, ref: q.ref, options, answer: options.indexOf(q.a) };
  }

  // Questions the player has not seen come first; `seen` is a Set that this function keeps up to date.
  function buildQuiz(chapter, seen = new Set(), random = Math.random) {
    const bank = shuffle(chapter.quiz, random);
    const fresh = bank.filter((q) => !seen.has(q.q));
    const wanted = QUIZ_LENGTH - MATCH_QUESTIONS;
    const picked = [...fresh, ...bank.filter((q) => seen.has(q.q))].slice(0, wanted);
    if (fresh.length < wanted) seen.clear();
    picked.forEach((q) => seen.add(q.q));

    const used = new Set(picked.map((q) => q.ref));
    const short = shuffle(chapter.verses.filter((v) => v.en.length <= 190 && v.s.length === 1), random);
    const targets = [...short.filter((v) => !used.has(v.v)), ...short.filter((v) => used.has(v.v))].slice(0, MATCH_QUESTIONS);
    const match = targets.map((v) => ({
      kind: 'match',
      q: 'What does this shloka say?',
      ref: v.v,
      a: v.en,
      w: shuffle(short.filter((o) => o !== v), random).slice(0, 3).map((o) => o.en),
    }));
    return shuffle([...picked, ...match], random).map((q) => withOptions(q, random));
  }

  const vedabaseUrl = (n, v) => `https://vedabase.io/en/library/bg/${n}/${v}/`;
  const verseName = (v) => (v.includes('-') ? `Shlokas ${v.replace('-', '–')}` : `Shloka ${v}`);

  GITA.core = {
    QUIZ_LENGTH, PASS_MARK, toRoman, chunk, shlokaChunks, narration, emptyProgress, cleanProgress, readCount, isRead,
    isPassed, isUnlocked, isQuizOpen, isComplete, markRead, saveScore, currentLevel, furthestIndex, shuffle, buildQuiz,
    vedabaseUrl, verseName,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GITA;
})(typeof window !== 'undefined' ? window : globalThis);
