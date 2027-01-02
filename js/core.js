/* Game rules and text helpers. Nothing in this file touches the page, so the tests can run it in Node. */
(function (root) {
  'use strict';
  const GITA = root.GITA = root.GITA || {};
  GITA.content = {};
  GITA.addChapter = (c) => { GITA.content[c.n] = c; };

  const QUIZ_LENGTH = 15;
  const PASS_MARK = 8;
  const GROUP = 3;             // shlokas in one short quiz
  const SHORT_LENGTH = 10;     // questions in a short quiz
  const LOTUS_MARK = 8;        // right answers in a short quiz that win a lotus
  // The first quizzes had ten questions and a pass mark of seven. Old results keep their pass and their stars.
  const OLD_SCORES = { 7: 8, 8: 11, 9: 12, 10: 15 };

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
  const emptyProgress = () => ({ v: 2, read: {}, asked: {}, tens: {}, best: {}, lotus: {}, name: '' });

  function cleanProgress(raw) {
    const p = emptyProgress();
    if (!raw || typeof raw !== 'object') return p;
    for (let n = 1; n <= 18; n++) {
      const read = raw.read && raw.read[n];
      if (Array.isArray(read)) {
        p.read[n] = [...new Set(read.filter((v) => typeof v === 'string'))];
        // Progress saved before the short quizzes existed has no `asked`. It counts as asked up to the last full group.
        const heard = p.read[n].length, asked = raw.asked ? raw.asked[n] : heard - heard % GROUP;
        p.asked[n] = Number.isInteger(asked) && asked >= 0 && asked <= heard ? asked : 0;
      }
      const best = raw.best && raw.best[n], limit = raw.v === 2 ? QUIZ_LENGTH : 10;
      if (Number.isInteger(best) && best >= 0 && best <= limit) p.best[n] = raw.v === 2 ? best : OLD_SCORES[best] || best;
      const tens = Object.entries((raw.tens && raw.tens[n]) || {}).filter(([, k]) => Number.isInteger(k) && k >= 0 && k <= SHORT_LENGTH);
      if (tens.length) p.tens[n] = Object.fromEntries(tens);
      const lotus = raw.lotus && raw.lotus[n];
      if (Number.isInteger(lotus) && lotus > 0) p.lotus[n] = Math.min(lotus, 999);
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

  // After a quiz that is not passed, the chapter is read again from its first shloka. A level passed before stays complete.
  function readAgain(p, n) { if (!isPassed(p, n)) { p.read[n] = []; p.asked[n] = 0; } }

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

  // One star for passing, two for 11 hits, three for 14 or 15.
  const starCount = (score) => (score >= 14 ? 3 : score >= 11 ? 2 : score >= PASS_MARK ? 1 : 0);

  // The shlokas of a chapter go in threes, and every full three has its own short quiz. The last one or two may be left over.
  function groupAt(verses, i) { const three = verses.slice(i - i % GROUP, i - i % GROUP + GROUP).map((v) => v.v); return i >= 0 && three.length === GROUP ? three : null; }
  // The three whose quiz is due: the last three heard, if that quiz has not been finished since. `asked` is how many shlokas
  // were heard when the last one was finished, so a quiz that is left half way is still due the next time.
  // `next` is a shloka that is about to count as heard.
  function dueThree(p, n, verses, next) {
    const heard = (p.read[n] || []).concat(next && !isRead(p, n, next) ? next : []);
    const three = groupAt(verses, verses.findIndex((v) => v.v === heard[heard.length - 1]));
    return three && heard.length > (p.asked[n] || 0) && three.every((v) => heard.includes(v)) ? three : null;
  }
  // `tens` holds the best score of each three under its last shloka. Trying again can win a lotus, but only one for each three.
  function saveShort(p, n, three, score, due) {
    const tens = p.tens[n] = p.tens[n] || {}, last = three[GROUP - 1], before = tens[last] || 0, won = before < LOTUS_MARK && score >= LOTUS_MARK;
    tens[last] = Math.max(before, score);
    if (due) p.asked[n] = readCount(p, n);
    if (won) p.lotus[n] = (p.lotus[n] || 0) + 1;
    return won;
  }
  const lotusesIn = (p, n) => Object.values(p.tens[n] || {}).filter((k) => k >= LOTUS_MARK).length;
  const lotusCount = (p) => Object.values(p.lotus).reduce((a, b) => a + b, 0);

  // Seconds to stay with a shloka before it can count as read without being heard.
  const readingSeconds = (verse) => Math.round(Math.min(14, Math.max(5, verse.en.length * 0.045)));

  function shuffle(list, random = Math.random) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  const vedabaseUrl = (n, v) => `https://vedabase.io/en/library/bg/${n}/${v}/`;

  GITA.core = {
    QUIZ_LENGTH, PASS_MARK, toRoman, chunk, shlokaChunks, narration, emptyProgress, cleanProgress, readCount, isRead,
    isPassed, isUnlocked, isQuizOpen, isComplete, markRead, saveScore, readAgain, currentLevel, furthestIndex, shuffle, starCount,
    GROUP, SHORT_LENGTH, LOTUS_MARK, groupAt, dueThree, saveShort, lotusesIn, lotusCount, readingSeconds,
    vedabaseUrl,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = GITA;
})(typeof window !== 'undefined' ? window : globalThis);
