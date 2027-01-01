/* Screens, navigation and saved progress. */
(function () {
  'use strict';
  const { core, scene, speech, chapters } = GITA;
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $('#app');
  const SAVE_KEY = 'gita-yatra-progress', SETTINGS_KEY = 'gita-yatra-settings';
  const preview = new URLSearchParams(location.search).get('unlock') === 'all';
  const DEFAULTS = { voiceOn: true, speed: 1, volume: 1, auto: true, roman: true, sounds: true, source: false, voices: {} };

  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };
  let progress = core.cleanProgress(preview ? null : load(SAVE_KEY));
  const settings = Object.assign({}, DEFAULTS, load(SETTINGS_KEY));
  if (!settings.voices || typeof settings.voices !== 'object') settings.voices = {};
  let warnedAboutSaving = false;
  function save() {
    if (preview || store(SAVE_KEY, progress) || warnedAboutSaving) return;
    warnedAboutSaving = true;
    toast('This browser is not saving data, so your progress will be lost when you close the page.');
  }
  const open = (n) => preview || core.isUnlocked(progress, n);
  const quizOpen = (n) => preview || core.isQuizOpen(progress, n, chapters[n - 1].texts);

  let toastTimer = 0;
  function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 6500); }
  const announce = (text) => { $('#live').textContent = text; };
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };

  const loading = {};
  function loadChapter(n) {
    if (GITA.content[n]) return Promise.resolve(GITA.content[n]);
    return loading[n] = loading[n] || new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `data/chapter-${String(n).padStart(2, '0')}.js`;
      s.onload = () => resolve(GITA.content[n]);
      s.onerror = () => { delete loading[n]; s.remove(); reject(new Error('load')); };
      document.head.append(s);
    });
  }

  const ICON = {
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', prev: '<path d="M15.500 5L8 12l7.500 7"/>', next: '<path d="M8.500 5L16 12l-7.500 7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" class="icon icon-${n}" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;
  const badge = preview ? '<span class="badge" title="Every level is open and progress is not saved">Preview</span>' : '';
  function sky(n) {
    const c = scene.colours(n), s = document.documentElement.style;
    s.setProperty('--candy', c.candy); s.setProperty('--candy-dark', c.dark); s.setProperty('--candy-light', c.light);
    s.setProperty('--paper1', c.paper[0]); s.setProperty('--paper2', c.paper[1]);
  }
  // One star for passing, two for 8 or 9 hits, three for all ten.
  const starCount = (score) => (score >= 10 ? 3 : score >= 8 ? 2 : score >= core.PASS_MARK ? 1 : 0);
  const starIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.800l3.100 6.600 7.100.9-5.200 5 1.300 7.100L12 17.900l-6.300 3.500L7 14.300l-5.200-5 7.100-.9z"/></svg>';
  const stars = (score, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${starCount(score)} of 3 stars">${[1, 2, 3].map((k) => `<span class="star${k <= starCount(score) ? ' on' : ''}">${starIcon}</span>`).join('')}</span>`;
  function bar(n) {
    return `<header class="bar"><a href="#/map" class="text-button">${icon('prev')}Map</a><p class="bar-title"><a href="#/level/${n}">Level ${n}<span class="bar-name">${chapters[n - 1].title}</span></a>${badge}</p>
      <button class="text-button" data-act="settings">${icon('gear')}Settings</button></header>`;
  }
  function show(html, name) {
    app.innerHTML = html; app.dataset.screen = name;
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  /* ---------- Map ---------- */
  function mapScreen(keep) {
    sky(1);
    const now = core.currentLevel(progress), started = core.readCount(progress, 1) > 0, done = core.isComplete(progress);
    const width = document.documentElement.clientWidth, layout = scene.mapLayout(width);
    const total = chapters.reduce((t, c) => t + starCount(progress.best[c.n] || 0), 0);
    const stops = chapters.map((c) => {
      const spot = layout.spots[c.n - 1], read = core.readCount(progress, c.n), passed = core.isPassed(progress, c.n), can = open(c.n), k = scene.colours(c.n);
      const state = passed ? `passed with ${progress.best[c.n]} of 10` : can ? `${read} of ${c.texts} lamps lit` : 'locked';
      return `<li style="left:${spot.x.toFixed(1)}px;top:${spot.y}px;--candy:${k.candy};--candy-dark:${k.dark};--candy-light:${k.light};--done:${Math.round(read / c.texts * 100)}%"><a class="stop${can ? '' : ' locked'}${c.n === now && !done ? ' now' : ''}" ${can ? `href="#/level/${c.n}"` : 'role="link" aria-disabled="true" tabindex="0"'} data-level="${c.n}"${c.n === now ? ' aria-current="step"' : ''}>
        <span class="ball"><span class="ball-face"><span class="sr">Level </span>${c.n}</span>${can ? '' : `<span class="ball-lock">${icon('lock')}</span>`}</span><span class="sr">${state}. </span>${passed ? stars(progress.best[c.n]) : ''}
        <span class="sign"><span class="sign-hi" lang="hi">${c.hindi}</span><span class="sign-en">${c.title}</span></span></a></li>`;
    }).join('');
    show(`<header class="top"><p class="logo" lang="hi">गीता यात्रा</p><p class="tally" role="img" aria-label="${total} of 54 stars">${starIcon}${total}</p>${badge}
        <nav><a class="chip" href="#/chapters" aria-label="Chapter list">${icon('list')}<span>Chapters</span></a><button class="chip" data-act="settings" aria-label="Settings">${icon('gear')}<span>Settings</span></button></nav></header>
      <div class="map" style="height:${layout.height}px">${scene.candyMap(layout, now, done)}<ol class="stops">${stops}</ol>
        <section class="welcome"><h1><span lang="hi">गीता यात्रा</span><span class="welcome-en">Gita Yatra</span></h1><p>Hear every shloka, light its lamp and pass the quiz to open the next level. Eighteen levels lead to the golden temple.</p><button class="link" data-act="about">About this game</button></section></div>
      <a class="primary play-now" href="${done ? '#/certificate' : `#/level/${now}`}">${done ? 'See your certificate' : started ? `Play level ${now}` : 'Start level 1'}</a>`, 'map');
    if (keep === undefined) window.scrollTo(0, started || lastLevel ? layout.spots[(lastLevel || now) - 1].y - innerHeight * .52 : layout.height);
    else window.scrollTo(0, keep);
  }
  let mapWidth = 0;
  window.addEventListener('resize', () => {
    const w = document.documentElement.clientWidth;
    if (app.dataset.screen === 'map' && w !== mapWidth) { mapWidth = w; const y = scrollY; mapScreen(y); }
  });
  let lastLevel = 0;

  /* ---------- Chapter list ---------- */
  function chaptersScreen() {
    sky(1);
    const now = core.currentLevel(progress);
    const rows = chapters.map((c) => {
      const read = core.readCount(progress, c.n), passed = core.isPassed(progress, c.n), can = open(c.n);
      const state = passed ? `${stars(progress.best[c.n])}${progress.best[c.n]} of 10` : !can ? `${icon('lock')}Locked. Complete level ${c.n - 1} and pass its quiz.` : read >= c.texts ? 'All shlokas complete. Take the quiz.' : read ? `${read} of ${c.texts} lamps lit` : 'Open. Start here.';
      return `<li style="--candy:${scene.colours(c.n).candy}"><a class="row${can ? '' : ' locked'}${passed ? ' passed' : ''}" data-level="${c.n}" ${can ? `href="#/level/${c.n}"` : 'role="link" aria-disabled="true" tabindex="0"'}${c.n === now ? ' aria-current="step"' : ''}>
        <span class="row-n">${c.n}</span><span class="row-name"><span class="row-hi" lang="hi">${c.hindi}</span><span class="row-en">${c.title}</span></span><span class="row-state">${state}</span></a></li>`;
    }).join('');
    show(`<header class="bar"><a href="#/map" class="text-button">${icon('prev')}Map</a><p class="bar-title">${badge}</p><button class="text-button" data-act="settings">${icon('gear')}Settings</button></header>
      <div class="chapters"><h1>The 18 chapters <span lang="hi">अठारह अध्याय</span></h1><p class="lead">Complete every shloka of a chapter and pass its quiz to open the next one.</p><ol>${rows}</ol></div>`, 'chapters');
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Level start ---------- */
  function levelScreen(n) {
    sky(n); lastLevel = n;
    const c = chapters[n - 1], read = core.readCount(progress, n), all = read >= c.texts;
    const at = `#/level/${n}/read`;
    show(`${bar(n)}<div class="chapter card"><div class="chapter-tower">${towerPicture(n)}</div><div>
      <h1><span lang="hi">${c.hindi}</span><span class="h-en">${c.title}</span></h1>
      <p class="lead">${c.intro.en}</p><p class="lead" lang="hi">${c.intro.hi}</p>
      <p class="fact">${c.shlokas} shlokas${c.shlokas !== c.texts ? `, read in ${c.texts} parts` : ''}. ${all ? 'All lamps are lit.' : read ? `${read} of ${c.texts} lamps are lit.` : 'Each one lights a lamp on this tower.'}</p>
      <div class="actions">${all || preview ? `<a class="primary" href="#/quiz/${n}">${core.isPassed(progress, n) ? 'Take the quiz again' : 'Take the quiz'}</a>` : ''}
        <a class="${all || preview ? 'secondary' : 'primary'}" data-act="begin" href="${at}">${all ? 'Hear the chapter again' : read ? 'Continue reading' : 'Start reading'}</a></div></div></div>`, 'chapter');
  }
  function towerPicture(n) {
    const c = chapters[n - 1], h = scene.towerHeight(c.texts) + 100;
    const state = { lit: Array.from({ length: c.texts }, (_, i) => i < core.readCount(progress, n)), passed: core.isPassed(progress, n), perfect: progress.best[n] === core.QUIZ_LENGTH };
    return `<svg viewBox="-80 ${-h} 160 ${h + 4}" aria-hidden="true" focusable="false"><defs><radialGradient id="glow"><stop offset="0" stop-color="#ffb52e" stop-opacity=".75"/><stop offset=".45" stop-color="#ff7a1a" stop-opacity=".24"/><stop offset="1" stop-color="#ff7a1a" stop-opacity="0"/></radialGradient></defs>${scene.tower(0, 0, c.texts, scene.colours(n).stone, state)}</svg>`;
  }

  /* ---------- Reader ---------- */
  let reader = null;   // {n, verses, i, position, step, playing, silentTold}
  let wantsToPlay = false;
  async function readScreen(n, slug) {
    sky(n); lastLevel = n;
    let chapter;
    try { chapter = await loadChapter(n); } catch (e) { return failed(n); }
    if (!location.hash.startsWith(`#/level/${n}/`)) return undefined;
    const verses = chapter.verses, limit = preview ? verses.length - 1 : core.furthestIndex(progress, n, verses);
    let i = verses.findIndex((v) => v.v === slug);
    if (i < 0) i = core.readCount(progress, n) >= verses.length ? 0 : core.furthestIndex(progress, n, verses);
    i = Math.min(i, limit);
    const lamps = verses.map((v, k) => `<li><button class="lamp" data-go="${k}" aria-label="${core.verseName(v.v)}">${scene.flameIcon}<span>${v.v.replace('-', '–')}</span></button></li>`).join('');
    reader = { n, verses, i, position: null, playing: false, told: reader && reader.told };
    show(`${bar(n)}<article class="folio" id="folio"></article>
      <div class="controls"><button class="round" data-act="prev" aria-label="Previous shloka">${icon('prev')}</button>
        <button class="primary play" data-act="play"></button><button class="text-button next" data-act="next"></button></div>
      <ol class="rail" aria-label="Shlokas in this level">${lamps}</ol>`, 'read');
    verse(i, wantsToPlay);
    wantsToPlay = false;
    return undefined;
  }
  function failed(n) {
    show(`${bar(n)}<div class="sheet"><h1>This level did not load</h1><p>Check your connection, then try again. Your progress is safe.</p><div class="actions"><button class="primary" data-act="retry">Try again</button></div></div>`, 'error');
  }
  const STEPS = [['sa', 'Shloka', 'Hear the shloka'], ['en', 'Summary', 'Hear the English summary'], ['hi', 'हिंदी', 'Hear the Hindi explanation']];
  function verse(i, play) {
    speech.stop();
    const r = reader, v = r.verses[i];
    Object.assign(r, { i, position: null, playing: false, done: false });
    const sa = v.s.map((p) => `${p.by ? `<p class="by">${p.by}</p>` : ''}<p class="shloka">${p.l.map((l) => l.replace(/\s*(।|॥.*॥)/g, '\u00a0<span class="red">$1</span>')).join('<br>')}</p>`).join('');
    const roman = v.s.map((p) => p.l.map(core.toRoman).join('<br>')).join('<br>');
    const body = { sa: `<div lang="sa">${sa}</div>${settings.roman ? `<p class="roman" lang="sa-Latn">${roman}</p>` : ''}`, en: `<p class="meaning">${v.en}</p>`, hi: `<p class="meaning" lang="hi">${v.hi}</p>` };
    $('#folio').innerHTML = `<h1 class="ref">${core.verseName(v.v)}</h1>${STEPS.map(([k, name, say]) => `<section class="step step-${k}" data-step="${k}"><button class="speak" data-say="${k}" aria-label="${say}">${scene.flameIcon}<span${k === 'hi' ? ' lang="hi"' : ''}>${name}</span></button><div class="step-body">${body[k]}</div></section>`).join('')}
      <p class="source"><button class="secondary" data-act="source" aria-expanded="${settings.source}">${settings.source ? 'Hide Srila Prabhupada’s translation' : 'Show Srila Prabhupada’s translation'}</button></p>`;
    drawSource();
    try { history.replaceState(null, '', `#/level/${r.n}/${v.v}`); } catch (e) { /* some embedded pages forbid this */ }
    shownHash = location.hash;
    window.scrollTo(0, 0);
    announce(`${core.verseName(v.v)} of ${r.verses.length}`);
    drawControls(); drawLamps(true);
    if (play) start(0, 0);
  }
  // The exact translation is copyrighted, so the game shows Vedabase's own page instead of holding a copy.
  // A new frame each time keeps these pages out of the browser's Back history.
  function drawSource() {
    const box = $('#source'), on = !!(settings.source && reader && app.dataset.screen === 'read');
    document.body.classList.toggle('with-source', on); box.hidden = !on;
    if (!on) { box.textContent = ''; return; }
    const v = reader.verses[reader.i].v, url = core.vedabaseUrl(reader.n, v);
    box.innerHTML = `<div class="source-head"><p>Bhagavad-gita As It Is ${reader.n}.${v.replace('-', '–')}, on Vedabase</p><button data-act="source" aria-label="Hide the translation">${icon('close')}</button></div>
      <iframe src="${url}" title="Bhagavad-gita As It Is ${reader.n}.${v} on Vedabase" sandbox="allow-scripts allow-same-origin allow-popups" referrerpolicy="no-referrer"></iframe>
      <p class="source-foot">Scroll down to Translation. Nothing showing? It needs the internet. <a href="${url}" target="_blank" rel="noopener">Open it on Vedabase</a></p>`;
  }
  function toggleSource() {
    settings.source = !settings.source; store(SETTINGS_KEY, settings); drawSource();
    const b = $('#folio [data-act=source]'); b.setAttribute('aria-expanded', settings.source); b.textContent = settings.source ? 'Hide Srila Prabhupada’s translation' : 'Show Srila Prabhupada’s translation';
  }
  function drawControls() {
    const r = reader, last = r.i === r.verses.length - 1;
    const resume = r.position && (r.position.segment || r.position.chunk);
    $('[data-act=play]').innerHTML = r.playing ? `${icon('pause')}Pause` : `${icon('play')}${r.done ? 'Listen again' : resume ? 'Resume' : 'Listen'}`;
    $('[data-act=prev]').disabled = r.i === 0;
    $('[data-act=next]').innerHTML = last ? 'Go to the quiz' : `Next shloka${icon('next')}`;
    $('.next').classList.toggle('ready', !!r.done);
  }
  function drawLamps(move) {
    const r = reader, limit = preview ? 999 : core.furthestIndex(progress, r.n, r.verses);
    document.querySelectorAll('.lamp').forEach((b, k) => {
      const lit = core.isRead(progress, r.n, r.verses[k].v);
      b.classList.toggle('lit', lit); b.disabled = k > limit;
      b.setAttribute('aria-label', `${core.verseName(r.verses[k].v)}${lit ? ', heard' : ''}`);
      if (k === r.i) { b.setAttribute('aria-current', 'true'); if (move) { const rail = $('.rail'); rail.scrollTo({ left: b.offsetLeft - rail.clientWidth / 2 + 20, behavior: calm() ? 'auto' : 'smooth' }); } } else b.removeAttribute('aria-current');
    });
  }
  function glow(step) {
    document.querySelectorAll('.step').forEach((s) => {
      const on = s.dataset.step === step; s.classList.toggle('active', on);
      if (!on || !step) return;
      const b = s.getBoundingClientRect(), floor = $('.controls').getBoundingClientRect().top;
      if (b.bottom > floor || b.top < 60) s.scrollIntoView({ block: 'center', behavior: calm() ? 'auto' : 'smooth' });
    });
    $('#folio').classList.toggle('reading', !!step);
  }
  function start(segment, chunk, onlyStep) {
    const r = reader, me = r.verses[r.i], all = core.narration(me);
    const parts = onlyStep ? all.filter((s) => s.step === onlyStep) : all;
    r.playing = true; r.done = false; r.only = onlyStep || null; drawControls();
    speech.play(parts, { segment, chunk }, settings, {
      segment: glow,
      position: (p) => { r.position = p; },
      silent: (lang) => {
        if (r.told) return; r.told = true;
        toast(`Your device has no ${lang === 'en' ? 'English' : 'Hindi'} voice, so this part is shown without sound. See Settings for how to add one.`);
      },
      end: () => {
        r.playing = false; r.position = null; glow(null);
        if (onlyStep) { drawControls(); return; }
        r.done = true; light(); drawControls();
        if (r.i === r.verses.length - 1) { if (quizOpen(r.n)) toast('Every lamp on this tower is lit. The quiz is open.'); } else if (settings.auto) setTimeout(() => { if (reader === r && r.done && !r.playing && r.verses[r.i] === me && !document.querySelector('dialog[open]')) verse(r.i + 1, true); }, 1100);
      },
    });
  }
  function light() {
    const r = reader;
    if (!core.markRead(progress, r.n, r.verses[r.i].v)) return;
    save(); drawLamps(false); GITA.sound('lamp', settings);
    const lamp = document.querySelectorAll('.lamp')[r.i]; lamp.classList.add('new');
  }
  function pause() { if (!reader || !reader.playing) return; speech.stop(); reader.playing = false; drawControls(); }
  function toggle() {
    const r = reader;
    if (r.playing) return pause();
    const p = r.position || { segment: 0, chunk: 0 };
    return start(p.segment, p.chunk, r.position ? r.only : null);
  }
  function move(by) {
    const r = reader, playing = r.playing || (settings.auto && r.done);
    if (by > 0) light();
    if (by > 0 && r.i === r.verses.length - 1) { speech.stop(); if (quizOpen(r.n)) go(`#/quiz/${r.n}`); return; }
    const to = r.i + by; if (to < 0) return;
    verse(to, playing);
  }

  /* ---------- Quiz ---------- */
  let quiz = null; const seen = {};
  async function quizScreen(n) {
    sky(n); lastLevel = n;
    let chapter;
    try { chapter = await loadChapter(n); } catch (e) { return failed(n); }
    if (location.hash !== `#/quiz/${n}`) return undefined;
    seen[n] = seen[n] || new Set();
    quiz = { n, chapter, list: core.buildQuiz(chapter, seen[n]), i: -1, hits: [], picked: null };
    show(`${bar(n)}<div class="quiz intro-quiz card"><div class="range">${scene.fish()}</div><div><h1>Hit the eye of the fish</h1>
      <p class="lead">Arjuna won his contest by looking at nothing but the eye. You have ten arrows, one for each question about level ${n}. Hit the eye seven times to ${n < 18 ? `open level ${n + 1}` : 'finish the yatra'}.</p>
      <p class="lead" lang="hi">अर्जुन को केवल मछली की आँख दिखती थी। दस प्रश्न, दस बाण। सात सही उत्तर देकर आगे बढ़िए।</p>
      <div class="actions"><button class="primary" data-act="first-arrow">Take the first arrow</button></div></div></div>`, 'quiz');
    return undefined;
  }
  function question() {
    const z = quiz, q = z.list[z.i]; z.picked = null;
    const shloka = q.kind === 'match' ? `<p class="shloka small" lang="sa">${z.chapter.verses.find((v) => v.v === q.ref).s[0].l.join('<br>')}</p>` : '';
    const arrows = z.list.map((_, k) => `<li class="${k < z.hits.length ? (z.hits[k] ? 'hit' : 'missed') : k === z.i ? 'now' : ''}"></li>`).join('');
    show(`${bar(z.n)}<div class="quiz card"><div class="range">${scene.fish()}<ol class="arrows" aria-label="${z.hits.filter(Boolean).length} hits from ${z.hits.length} arrows">${arrows}</ol><p class="count">${z.hits.filter(Boolean).length} of 7 hits needed</p></div>
      <div class="ask"><h1 class="question"><span class="sr">Question ${z.i + 1} of 10. </span>${q.q}</h1>${shloka}
      <div class="options">${q.options.map((o, k) => `<button class="option${q.kind === 'match' ? ' long' : ''}" data-pick="${k}"><span class="key" aria-hidden="true">${k + 1}</span><span>${o}</span></button>`).join('')}</div><div class="after" id="after"></div></div></div>`, 'quiz');
  }
  function pick(k) {
    const z = quiz, q = z.list[z.i];
    if (z.picked !== null || !q.options[k]) return;
    z.picked = k; const hit = k === q.answer; z.hits.push(hit);
    document.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
    const sway = $('.sway'); sway.style.transform = getComputedStyle(sway).transform; sway.getBoundingClientRect();
    $('.target').classList.add('shot', hit ? 'hit' : 'miss'); sway.style.transform = 'none';
    GITA.sound('bow', settings); GITA.sound(hit ? 'hit' : 'miss', settings);
    const mark = $('.arrows').children[z.i]; mark.className = hit ? 'hit' : 'missed';
    $('.count').textContent = `${z.hits.filter(Boolean).length} of 7 hits needed`;
    const v = z.chapter.verses.find((x) => x.v === q.ref), end = z.i === z.list.length - 1;
    $('#after').innerHTML = `<p class="verdict">${hit ? 'You hit the eye.' : `Missed. The answer is: ${q.options[q.answer]}${/[.!?]$/.test(q.options[q.answer]) ? '' : '.'}`}</p>${q.kind === 'match' ? '' : `<p>${core.verseName(v.v)}: ${v.en}</p>`}<p lang="hi">${v.hi}</p><button class="primary" data-act="next-arrow">${end ? 'See your result' : 'Next arrow'}</button>`;
    announce($('.verdict').textContent);
    const b = $('#after button'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function nextArrow() { quiz.i++; if (quiz.i < quiz.list.length) question(); else result(); }

  function confetti() {
    const colours = ['#f0387f', '#ffb01f', '#2f9bff', '#1fc06d', '#9b4df5'];
    return `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colours[i % 5]};animation-delay:${(i % 9) * .12}s;--turn:${(i % 2 ? 1 : -1) * (360 + i * 20)}deg"></i>`).join('')}</div>`;
  }
  function result() {
    const z = quiz, n = z.n, c = chapters[n - 1], score = z.hits.filter(Boolean).length, passed = core.saveScore(progress, n, score);
    save(); z.over = true;
    const review = [...new Set(z.list.filter((q, k) => !z.hits[k]).map((q) => q.ref))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    const links = review.length ? `<div class="review"><h2>${passed ? 'Worth hearing once more' : 'Hear these again'}</h2><ul>${review.map((v) => `<li><a href="#/level/${n}/${v}">${core.verseName(v)}</a></li>`).join('')}</ul></div>` : '';
    if (passed) {
      GITA.sound('conch', settings);
      show(`${bar(n)}${confetti()}<div class="chapter result card"><div class="chapter-tower raise">${towerPicture(n)}</div><div>${stars(score, 'big')}<h1>${n === 18 ? 'You have completed the Gita' : `Level ${n} is complete`}</h1>
        <p class="score">${score} of 10 arrows hit the eye.${score === 10 ? '' : ''}</p>
        <blockquote><p>${c.learn.en}</p><p lang="hi">${c.learn.hi}</p></blockquote>
        <div class="actions"><a class="primary" href="${n === 18 ? (core.isComplete(progress) ? '#/certificate' : '#/map') : `#/level/${n + 1}`}">${n === 18 ? (core.isComplete(progress) ? 'Get your certificate' : 'Back to the map') : `Go to level ${n + 1}`}</a><a class="secondary" href="#/map">See the map</a></div>${links}</div></div>`, 'result');
    } else {
      show(`${bar(n)}<div class="chapter result card"><div class="chapter-tower">${towerPicture(n)}</div><div><h1>${score} of 10 hit the eye</h1>
        <p class="lead">You need seven to pass. Your lamps stay lit, and the next try brings different questions.</p>
        <p class="lead" lang="hi">सात सही उत्तर चाहिए। इन श्लोकों को फिर सुनिए और दोबारा प्रयास कीजिए।</p>${links}
        <div class="actions"><button class="primary" data-act="quiz-again">Try the quiz again</button></div></div></div>`, 'result');
    }
  }

  /* ---------- Certificate ---------- */
  function certificateScreen() {
    sky(18);
    if (!preview && !core.isComplete(progress)) return go('#/map');
    const total = chapters.reduce((s, c) => s + (progress.best[c.n] || 0), 0);
    show(`<header class="bar no-print"><a href="#/map" class="text-button">${icon('prev')}Map</a><p class="bar-title">${badge}</p><span></span></header>
      <div class="certificate"><div class="cert-art"><svg viewBox="-90 -212 335 216" aria-hidden="true">${scene.chariot()}</svg></div>
      <h1 lang="hi">गीता यात्रा पूर्ण</h1><p>This certifies that</p><p class="cert-name" id="cert-name"></p>
      <p>heard all 700 shlokas of the Bhagavad Gita and passed the quiz of each of its 18 chapters${total ? `, with ${total} of 180 arrows on the mark` : ''}.</p>
      <p class="shloka small" lang="sa">यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः ।<br>तत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम <span class="red">॥ १८.७८ ॥</span></p>
      <p class="cert-date">${new Date().toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="cert-form no-print"><label for="name">Name on the certificate</label><input id="name" maxlength="60" autocomplete="name"><button class="primary" data-act="print">Print or save as PDF</button></div>`, 'certificate');
    const input = $('#name'), out = $('#cert-name');
    input.value = progress.name; out.textContent = progress.name || 'A seeker of the Gita';
    input.addEventListener('input', () => { progress.name = input.value.trim(); out.textContent = progress.name || 'A seeker of the Gita'; save(); });
    return undefined;
  }

  /* ---------- Dialogs ---------- */
  async function openSettings() {
    pause();
    await speech.ready();
    const pickVoice = (lang, name) => {
      const list = speech.candidates(lang);
      if (!list.length) return lang === 'sa' ? '' : `<p class="hint">This device has no ${name} voice, so ${lang === 'hi' ? 'the shloka and the Hindi explanation are' : 'that part is'} paced without sound. ${lang === 'hi' ? 'Chrome or Microsoft Edge on a computer with an internet connection has a Hindi voice. You can also add Hindi in your device settings, under speech or text-to-speech.' : ''}</p>`;
      const chosen = speech.voiceFor(lang, settings.voices[lang]);
      return `<label class="field"><span>${name} voice</span><select data-voice="${lang}">${list.map((v) => `<option></option>`).join('')}</select></label>`.replace('<select', `<select data-chosen="${list.indexOf(chosen)}"`);
    };
    const check = (key, text) => `<label class="check"><input type="checkbox" data-set="${key}"${settings[key] ? ' checked' : ''}><span>${text}</span></label>`;
    const d = $('#settings');
    d.innerHTML = `<h2 id="settings-title">Settings</h2>
      ${check('voiceOn', 'Read aloud')}${check('auto', 'Go to the next shloka by itself')}${check('roman', 'Show the shloka in roman letters')}${check('sounds', 'Bell, bow and conch sounds')}
      <label class="field"><span>Reading speed</span><input type="range" min="0.6" max="1.5" step="0.1" data-range="speed" value="${settings.speed}"></label>
      <label class="field"><span>Volume</span><input type="range" min="0" max="1" step="0.05" data-range="volume" value="${settings.volume}"></label>
      ${pickVoice('sa', 'Shloka')}${pickVoice('en', 'English')}${pickVoice('hi', 'Hindi')}
      <div class="dialog-actions"><button class="primary" data-act="close">Done</button>${preview ? '' : '<button class="danger" data-act="reset">Erase my progress</button>'}</div>`;
    d.querySelectorAll('select').forEach((s) => {
      const list = speech.candidates(s.dataset.voice);
      [...s.options].forEach((o, k) => { o.textContent = list[k].name; o.value = list[k].voiceURI; });
      s.selectedIndex = +s.dataset.chosen;
    });
    if (!d.open) d.showModal();
  }
  function openAbout() {
    const d = $('#about');
    d.innerHTML = `<h2 id="about-title">About this game</h2>
      <p>Gita Yatra covers all 700 shlokas of the Bhagavad Gita. The shloka numbers, groupings and the way each verse is understood follow <cite>Bhagavad-gita As It Is</cite> by His Divine Grace A.C. Bhaktivedanta Swami Prabhupada.</p>
      <p>The short English meanings and Hindi explanations were written for this game. They are summaries, not his translation. Press “Show Srila Prabhupada’s translation” under any shloka to read his exact words and purport on <a href="https://vedabase.io/en/library/bg/" target="_blank" rel="noopener">Vedabase</a>.</p>
      <p>Your progress is kept only in this browser. This is an independent study project and is not connected with the Bhaktivedanta Book Trust or Vedabase.</p>
      <div class="dialog-actions"><button class="primary" data-act="close">Close</button></div>`;
    d.showModal();
  }
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (t.dataset.set) { settings[t.dataset.set] = t.checked; if (t.dataset.set === 'roman' && reader && app.dataset.screen === 'read') { const keep = reader.position; verse(reader.i, false); reader.position = keep; drawControls(); } }
    else if (t.dataset.range) settings[t.dataset.range] = +t.value;
    else if (t.dataset.voice) settings.voices[t.dataset.voice] = t.value;
    else return;
    store(SETTINGS_KEY, settings);
  });

  /* ---------- Input ---------- */
  let resetArmed = false;
  const ACTIONS = {
    settings: openSettings, about: openAbout, close: (b) => b.closest('dialog').close(), retry: () => route(), print: () => window.print(),
    begin: () => { wantsToPlay = true; }, source: toggleSource, play: toggle, prev: () => move(-1), next: () => move(1),
    'first-arrow': nextArrow, 'next-arrow': nextArrow, 'quiz-again': () => go(`#/quiz/${quiz.n}`),
    reset: (b) => {
      if (!resetArmed) { resetArmed = true; b.textContent = 'Press again to erase everything'; setTimeout(() => { resetArmed = false; if (b.isConnected) b.textContent = 'Erase my progress'; }, 5000); return; }
      resetArmed = false; progress = core.emptyProgress(); save(); lastLevel = 0; quiz = null; reader = null; $('#settings').close(); toast('Your progress is erased.'); go('#/map');
    },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b) { if (e.target.matches('dialog')) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } return; }
    if (b.classList.contains('locked')) { toast(`Level ${b.dataset.level} is locked. Complete every shloka of level ${b.dataset.level - 1} and pass its quiz to open it.`); return; }
    if (b.dataset.act) ACTIONS[b.dataset.act](b);
    else if (b.dataset.say) start(0, 0, b.dataset.say);
    else if (b.dataset.go) verse(+b.dataset.go, reader.playing);
    else if (b.dataset.pick) pick(+b.dataset.pick);
  });
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.matches('input, select')) return;
    const screen = app.dataset.screen;
    if (screen === 'read') {
      if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    } else if (screen === 'quiz' && quiz && quiz.i >= 0 && quiz.picked === null && /^[1-4]$/.test(e.key)) pick(+e.key - 1);
    else if ((screen === 'map' || screen === 'chapters') && e.key === 'Enter' && e.target.classList.contains('locked')) e.target.click();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && matchMedia('(pointer: coarse)').matches) pause(); });
  window.addEventListener('pagehide', () => speech.stop());

  /* ---------- Routes ---------- */
  let shownHash = null;
  function route() {
    speech.stop(); shownHash = location.hash;
    if (reader) reader.playing = false;
    const [, page, a, b] = location.hash.split('/'), n = Number(a);
    const valid = Number.isInteger(n) && n >= 1 && n <= 18;
    $('#source').hidden = true; $('#source').textContent = ''; document.body.classList.remove('with-source');
    if (page === 'chapters') return chaptersScreen();
    if (page === 'certificate') return certificateScreen();
    if (valid && (page === 'level' || page === 'quiz')) {
      if (!open(n)) { toast(`Level ${n} opens when you pass the quiz of level ${n - 1}.`); return go('#/map'); }
      if (page === 'quiz') { if (quizOpen(n)) return quizScreen(n); toast('Hear every shloka in this level first. Then the quiz opens.'); return go(`#/level/${n}`); }
      return b ? readScreen(n, b) : levelScreen(n);
    }
    return mapScreen();
  }
  window.addEventListener('hashchange', () => { if (location.hash !== shownHash) route(); });
  route();
})();
