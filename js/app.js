/* Screens, navigation and saved progress. */
(function () {
  'use strict';
  const { core, scene, speech, chapters } = GITA;
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $('#app');
  const SAVE_KEY = 'gita-yatra-progress', SETTINGS_KEY = 'gita-yatra-settings';
  const preview = new URLSearchParams(location.search).get('unlock') === 'all';
  const DEFAULTS = { voiceOn: true, speed: 1, volume: 1, auto: true, roman: true, sounds: true, source: false, surprise: true, quizLang: 'en', voices: {} };

  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };
  let progress = core.cleanProgress(preview ? null : load(SAVE_KEY));
  const settings = Object.assign({}, DEFAULTS, load(SETTINGS_KEY));
  if (settings.quizLang !== 'hi') settings.quizLang = 'en';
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
  const starCount = core.starCount, FULL = core.QUIZ_LENGTH, PASS = core.PASS_MARK;
  const lotusIcon = '<svg viewBox="0 0 32 24" class="lotus" aria-hidden="true" focusable="false"><path d="M16 22C4 22 1 15 1 10c4 0 7 1 9 4zM16 22c12 0 15-7 15-12-4 0-7 1-9 4z" fill="#ff8fbd"/><path d="M16 22C8 19 6 12 8 5c4 2 7 6 8 10zM16 22c8-3 10-10 8-17-4 2-7 6-8 10z" fill="#f0569a"/><path d="M16 1c5 6 5 15 0 21-5-6-5-15 0-21z" fill="#ffd0e3"/></svg>';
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
    const lotuses = core.lotusCount(progress);
    const stops = chapters.map((c) => {
      const spot = layout.spots[c.n - 1], read = core.readCount(progress, c.n), passed = core.isPassed(progress, c.n), can = open(c.n), k = scene.colours(c.n);
      const state = passed ? `passed with ${progress.best[c.n]} of ${FULL}` : can ? `${read} of ${c.texts} lamps lit` : 'locked';
      return `<li style="left:${spot.x.toFixed(1)}px;top:${spot.y}px;--candy:${k.candy};--candy-dark:${k.dark};--candy-light:${k.light};--done:${Math.round(read / c.texts * 100)}%"><a class="stop${can ? '' : ' locked'}${c.n === now && !done ? ' now' : ''}" ${can ? `href="#/level/${c.n}"` : 'role="link" aria-disabled="true" tabindex="0"'} data-level="${c.n}"${c.n === now ? ' aria-current="step"' : ''}>
        <span class="ball"><span class="ball-face"><span class="sr">Level </span>${c.n}</span>${can ? '' : `<span class="ball-lock">${icon('lock')}</span>`}</span><span class="sr">${state}. </span>${passed ? stars(progress.best[c.n]) : ''}
        <span class="sign"><span class="sign-hi" lang="hi">${c.hindi}</span><span class="sign-en">${c.title}</span></span></a></li>`;
    }).join('');
    show(`<header class="top"><p class="logo" lang="hi">गीता यात्रा</p><p class="tally" role="img" aria-label="${total} of 54 stars">${starIcon}${total}</p>${lotuses ? `<p class="tally" role="img" aria-label="${lotuses} ${lotuses === 1 ? 'lotus' : 'lotuses'} from surprise questions">${lotusIcon}${lotuses}</p>` : ''}${badge}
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
      const state = passed ? `${stars(progress.best[c.n])}${progress.best[c.n]} of ${FULL}` : !can ? `${icon('lock')}Locked. Complete level ${c.n - 1} and pass its quiz.` : read >= c.texts ? 'All shlokas complete. Take the quiz.' : read ? `${read} of ${c.texts} lamps lit` : 'Open. Start here.';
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
      <p class="fact">${c.shlokas} shlokas${c.shlokas !== c.texts ? `, read in ${c.texts} parts` : ''}. ${all ? 'All lamps are lit.' : read ? `${read} of ${c.texts} lamps are lit.` : 'Each one lights a lamp on this tower.'}</p>${!all && n in progress.best && !core.isPassed(progress, n) ? `<p class="fact">Your best quiz so far is ${progress.best[n]} of ${FULL}. Read the chapter again to open the quiz.</p>` : ''}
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
  let waiting = 0;
  const secondsLeft = () => { const r = reader; return preview || r.done || core.isRead(progress, r.n, r.verses[r.i].v) ? 0 : Math.max(0, Math.ceil((r.readyAt - performance.now()) / 1000)); };
  function verse(i, play) {
    speech.stop();
    const r = reader, v = r.verses[i];
    Object.assign(r, { i, position: null, playing: false, done: false, readyAt: performance.now() + core.readingSeconds(v) * 1000 });
    clearInterval(waiting);
    waiting = setInterval(() => { if (reader !== r || app.dataset.screen !== 'read') { clearInterval(waiting); return; } drawNext(); if (!secondsLeft()) clearInterval(waiting); }, 500);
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
    const r = reader;
    const resume = r.position && (r.position.segment || r.position.chunk);
    $('[data-act=play]').innerHTML = r.playing ? `${icon('pause')}Pause` : `${icon('play')}${r.done ? 'Listen again' : resume ? 'Resume' : 'Listen'}`;
    $('[data-act=prev]').disabled = r.i === 0;
    drawNext();
  }
  // A shloka counts once it has been heard, or once there has been time to read it.
  function drawNext() {
    const r = reader, last = r.i === r.verses.length - 1, left = secondsLeft(), b = $('[data-act=next]');
    const html = left ? `${last ? 'Quiz' : 'Next'} in ${left} s` : last ? 'Go to the quiz' : `Next shloka${icon('next')}`;
    if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; }
    b.setAttribute('aria-disabled', left > 0); b.classList.toggle('ready', !!r.done);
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
        r.done = true; const due = light(); drawControls();
        const here = () => reader === r && app.dataset.screen === 'read' && !r.playing && r.verses[r.i] === me && !document.querySelector('dialog[open]');
        if (due) setTimeout(() => { if (here()) surprise(() => { if (settings.auto) verse(r.i + 1, true); }); }, 900);
        else if (r.i === r.verses.length - 1) { if (quizOpen(r.n)) toast('Every lamp on this tower is lit. The quiz is open.'); } else if (settings.auto) setTimeout(() => { if (here() && r.done) verse(r.i + 1, true); }, 1100);
      },
    });
  }
  // Lights the lamp. Returns true when it is time for a surprise question.
  function light() {
    const r = reader;
    if (!core.markRead(progress, r.n, r.verses[r.i].v)) return false;
    save(); drawLamps(false); GITA.sound('lamp', settings);
    const lamp = document.querySelectorAll('.lamp')[r.i]; lamp.classList.add('new');
    return settings.surprise && core.isCheckpoint(progress, r.n, r.verses.length);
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
    if (by > 0 && secondsLeft()) { toast('Listen to this shloka or take a moment to read it. Then the next one opens.'); return; }
    const due = by > 0 && light();
    if (by > 0 && r.i === r.verses.length - 1) { speech.stop(); if (quizOpen(r.n)) go(`#/quiz/${r.n}`); return; }
    const to = r.i + by; if (to < 0) return;
    if (due) surprise(() => verse(to, playing)); else verse(to, playing);
  }

  /* ---------- Surprise question, after every tenth shloka ---------- */
  let bonus = null;
  function surprise(then) {
    const r = reader, d = $('#surprise'), L = lang(), t = TEXT[L];
    const recent = progress.read[r.n].slice(-core.CHECKPOINT), q = GITA.quiz.surprise(GITA.content[r.n], recent);
    if (!q) { then(); return; }
    speech.stop(); r.playing = false;
    bonus = { q, then, done: false };
    d.innerHTML = `<div lang="${L}"><h2 id="surprise-title">${t.surprise}</h2><p>${t.surpriseLead(core.readCount(progress, r.n))}</p>
      <p class="bonus-q">${q.prompt[L]}</p>${q.show ? sanskrit(q.show) : ''}<div class="options">${optionButtons(q, L, 'bonus')}</div><div class="after" id="bonus-after"></div>
      <div class="dialog-actions"><button class="secondary" data-act="close">${t.keepReading}</button></div></div>`;
    d.showModal();
  }
  function answerBonus(k) {
    if (!bonus || bonus.done) return;
    const { q } = bonus, L = lang(), t = TEXT[L], n = reader.n, hit = k === q.answer; bonus.done = true;
    markOptions($('#surprise'), q, k);
    if (hit) { progress.lotus[n] = (progress.lotus[n] || 0) + 1; save(); }
    GITA.sound(hit ? 'hit' : 'miss', settings);
    $('#bonus-after').innerHTML = `${hit ? `<p class="won">${lotusIcon}</p>` : ''}<p class="verdict" role="status">${hit ? t.lotus : `${t.missed} ${stop(q.options[L][q.answer])}`}</p>`;
    const b = $('#surprise [data-act=close]'); b.className = 'primary'; b.focus();
  }
  $('#surprise').addEventListener('close', () => { const b = bonus; bonus = null; if (b && reader && app.dataset.screen === 'read') b.then(); });

  /* ---------- Quiz ---------- */
  const TEXT = {
    en: {
      title: 'Hit the eye of the fish', start: 'Take the first arrow', stages: ['Easy', 'Medium', 'Hard'],
      lead: (n) => `Arjuna won his contest by looking at nothing but the eye. You have ${FULL} arrows. Hit the eye ${PASS} times to ${n < 18 ? `open level ${n + 1}` : 'finish the yatra'}.`,
      how: 'Five right answers take you from easy to medium, and five more to hard. If you miss, the next question stays at the same difficulty. In the hard questions the choices look almost the same.',
      rule: `Your result comes after all ${FULL} questions. With fewer than ${PASS} right, you read the chapter again from the first shloka.`,
      arrow: (k) => `Arrow ${k} of ${FULL}`, streak: 'On a streak',
      hit: 'You hit the eye.', missed: 'Missed. The answer is:', reached: ['', 'The medium questions start now.', 'The hard questions start now. Read every word.'],
      next: 'Next arrow', end: 'See your result', check: 'Check', clear: 'Start over', line: 'Your line', claim: 'Answer given:',
      score: (k) => `${k} of ${FULL} arrows hit the eye.`, failed: 'You did not pass this time', need: `You need ${PASS} to pass.`,
      again: 'Read again carefully', voice: 'Srila Prabhupada speaking in New York, 1966', credit: 'Srila Prabhupada, lecture in New York, February 1966.', credit2: 'Hear it on Vanipedia',
      missedRefs: (list) => `The questions you missed were about shlokas ${list(' and ')}.`, fromStart: (v) => `Start again from ${core.verseName(v).toLowerCase()}`,
      done: (n) => (n === 18 ? 'You have completed the Gita' : `You passed level ${n}`), forward: (n) => `Go to level ${n}`, certificate: 'Get your certificate', back: 'Back to the map', map: 'See the map', review: 'Worth hearing once more',
      shloka: (v) => core.verseName(v), known: (name) => `This is ${name}.`, truth: 'The true answer is:',
      surprise: 'Surprise question', surpriseLead: (k) => `You have lit ${k} lamps. Answer this to win a lotus. A miss costs nothing.`, lotus: 'Right. You won a lotus.', keepReading: 'Keep reading',
    },
    hi: {
      title: 'मछली की आँख पर निशाना', start: 'पहला बाण चलाइए', stages: ['सरल', 'मध्यम', 'कठिन'],
      lead: (n) => `अर्जुन को केवल मछली की आँख दिखती थी। आपके पास ${FULL} बाण हैं। ${n < 18 ? `स्तर ${n + 1} खोलने` : 'यात्रा पूरी करने'} के लिए ${PASS} सही उत्तर दीजिए।`,
      how: 'पाँच सही उत्तर आपको सरल से मध्यम में ले जाते हैं, और पाँच और सही उत्तर कठिन में। गलत होने पर अगला प्रश्न उसी स्तर का रहता है। कठिन प्रश्नों के विकल्प लगभग एक जैसे दिखते हैं।',
      rule: `परिणाम सभी ${FULL} प्रश्नों के बाद आएगा। ${PASS} से कम उत्तर सही होने पर अध्याय पहले श्लोक से फिर पढ़ना होगा।`,
      arrow: (k) => `बाण ${k} / ${FULL}`, streak: 'लगातार सही',
      hit: 'निशाना आँख पर लगा।', missed: 'निशाना चूक गया। सही उत्तर:', reached: ['', 'अब मध्यम प्रश्न आरम्भ होते हैं।', 'अब कठिन प्रश्न आरम्भ होते हैं। हर शब्द ध्यान से पढ़िए।'],
      next: 'अगला बाण', end: 'परिणाम देखिए', check: 'जाँचिए', clear: 'फिर से', line: 'आपकी पंक्ति', claim: 'दिया गया उत्तर:',
      score: (k) => `${FULL} में से ${k} बाण आँख पर लगे।`, failed: 'इस बार आप उत्तीर्ण नहीं हुए', need: `उत्तीर्ण होने के लिए ${PASS} चाहिए।`,
      again: 'ध्यान से फिर पढ़िए', voice: 'न्यूयॉर्क में बोलते हुए श्रील प्रभुपाद, 1966', credit: 'श्रील प्रभुपाद, न्यूयॉर्क का प्रवचन, फ़रवरी 1966।', credit2: 'Vanipedia पर सुनिए',
      missedRefs: (list) => `छूटे हुए प्रश्न इन श्लोकों से थे: ${list(' और ')}।`, fromStart: (v) => `श्लोक ${v.replace('-', '–')} से फिर आरम्भ कीजिए`,
      done: (n) => (n === 18 ? 'आपने गीता यात्रा पूरी की' : `आपने स्तर ${n} उत्तीर्ण किया`), forward: (n) => `स्तर ${n} पर जाइए`, certificate: 'प्रमाणपत्र लीजिए', back: 'नक्शे पर लौटिए', map: 'नक्शा देखिए', review: 'इन्हें एक बार फिर सुनिए',
      shloka: (v) => `श्लोक ${v.replace('-', '–')}`, known: (name) => `यह ${name} है।`, truth: 'सही उत्तर:',
      surprise: 'अचानक एक प्रश्न', surpriseLead: (k) => `आपने ${k} दीये जला लिए। सही उत्तर देकर एक कमल जीतिए। गलत होने पर कोई हानि नहीं।`, lotus: 'सही। आपने एक कमल जीता।', keepReading: 'पढ़ना जारी रखिए',
    },
  };
  const lang = () => settings.quizLang;
  const langSwitch = () => `<div class="switch" role="group" aria-label="Quiz language">${[['en', 'English'], ['hi', 'हिंदी']].map(([k, name]) => `<button data-lang="${k}" lang="${k}" aria-pressed="${lang() === k}">${name}</button>`).join('')}</div>`;
  const stop = (text) => (/[.!?।]$/.test(text) ? text : text + (lang() === 'hi' ? '।' : '.'));
  const inRoman = (text) => text.split('\n').map(core.toRoman).join('<br>');
  const sanskrit = (lines) => `<div class="verse-box"><p class="shloka small" lang="sa">${lines.join('<br>')}</p>${settings.roman ? `<p class="roman" lang="sa-Latn">${lines.map((l) => (l.includes('_') ? l.split('____').map(core.toRoman).join(' ____ ') : core.toRoman(l))).join('<br>')}</p>` : ''}</div>`;
  const optionButtons = (q, L, act) => q.options[L].map((o, k) => `<button class="option${q.long ? ' long' : ''}" data-${act}="${k}"><span class="key" aria-hidden="true">${k + 1}</span>${q.sa ? `<span lang="sa" class="sa">${o.replace(/\n/g, '<br>')}${settings.roman ? `<span class="roman" lang="sa-Latn">${inRoman(o)}</span>` : ''}</span>` : `<span>${o}</span>`}</button>`).join('');
  function markOptions(box, q, k) {
    box.querySelectorAll('.option').forEach((b, j) => { b.disabled = true; if (j === q.answer) b.classList.add('right'); else if (j === k) b.classList.add('wrong'); });
  }

  let quiz = null; const seen = {};
  async function quizScreen(n) {
    sky(n); lastLevel = n;
    let chapter;
    try { chapter = await loadChapter(n); } catch (e) { return failed(n); }
    if (location.hash !== `#/quiz/${n}`) return undefined;
    seen[n] = seen[n] || new Set();
    quiz = { n, chapter, run: GITA.quiz.create(chapter, seen[n]), q: null, picked: null, line: [], climbed: false };
    quizIntro();
    return undefined;
  }
  function quizIntro() {
    const n = quiz.n, L = lang(), t = TEXT[L];
    show(`${bar(n)}<div class="quiz intro-quiz card"><div class="range">${scene.fish()}</div><div lang="${L}">${langSwitch()}<h1>${t.title}</h1>
      <p class="lead">${t.lead(n)}</p><p class="lead">${t.how}</p><p class="lead">${t.rule}</p>
      <div class="actions"><button class="primary" data-act="first-arrow">${t.start}</button></div></div></div>`, 'quiz');
  }
  // While the quiz runs, only the stage and the arrows already used are shown. The score waits for the last arrow.
  function meter() {
    const z = quiz.run, t = TEXT[lang()], used = z.history.length;
    return `<ol class="climb">${t.stages.map((name, k) => `<li class="${k === z.stage ? 'now' : k < z.stage ? 'done' : ''}"${k === z.stage ? ' aria-current="step"' : ''}>${name}</li>`).join('')}</ol>
      <div class="quiver" aria-hidden="true">${Array.from({ length: FULL }, (_, i) => `<i${i < used ? ' class="used"' : ''}></i>`).join('')}</div>${z.streak() > 2 ? `<p class="streak">${t.streak}</p>` : ''}`;
  }
  function question() {
    const z = quiz, q = z.q, L = lang(), t = TEXT[L], number = z.run.history.length + (z.picked === null ? 1 : 0);
    const claim = q.claim ? `<p class="claim"><span>${t.claim}</span> ${stop(q.claim[L])}</p>` : '';
    const text = q.text && q.text[L] ? `<p class="passage">${q.text[L]}</p>${claim}` : '';
    const answers = q.kind === 'build' ? '<div id="build"></div>' : `<div class="options${q.brief ? ' two' : ''}">${optionButtons(q, L, 'pick')}</div>`;
    show(`${bar(z.n)}<div class="quiz card stage-${q.stage}"><div class="range">${scene.fish()}<div id="meter">${meter()}</div></div>
      <div class="ask" lang="${L}"><div class="ask-top"><p>${t.arrow(number)}</p>${langSwitch()}</div><h1 class="question">${q.prompt[L]}</h1>${q.show ? sanskrit(q.show) : ''}${text}
      ${answers}<div class="after" id="after"></div></div></div>`, 'quiz');
    if (q.kind === 'build') drawBuild();
    if (z.picked !== null) reveal(false);
  }
  const word = (w) => `<span lang="sa" class="sa">${w}${settings.roman ? `<span class="roman" lang="sa-Latn">${core.toRoman(w)}</span>` : ''}</span>`;
  function drawBuild(focus) {
    const z = quiz, q = z.q, t = TEXT[lang()], over = z.picked !== null, full = z.line.length === q.words.length;
    $('#build').innerHTML = `<div class="tray${over ? (z.hit ? ' right' : ' wrong') : ''}" role="group" aria-label="${t.line}">${z.line.map((i, k) => `<button class="word" data-unplace="${k}"${over ? ' disabled' : ''}>${word(q.words[i])}</button>`).join('')}</div>
      ${over ? '' : `<div class="words">${q.words.map((w, i) => `<button class="word" data-place="${i}"${z.line.includes(i) ? ' disabled' : ''}>${word(w)}</button>`).join('')}</div>
      <div class="actions"><button class="primary" data-act="check-line"${full ? '' : ' disabled'}>${t.check}</button><button class="text-button" data-act="clear-line"${z.line.length ? '' : ' disabled'}>${t.clear}</button></div>`}`;
    if (focus) { const b = full ? $('[data-act=check-line]') : $('.words .word:enabled'); if (b) b.focus({ preventScroll: true }); }
  }
  function place(i) { if (quiz.picked !== null || quiz.line.includes(i)) return; quiz.line.push(i); drawBuild(true); }
  function checkLine() { const { q, line } = quiz; if (line.length === q.words.length) settle(line.map((i) => q.words[i]).join(' ') === q.line, 0); }
  function pick(k) { if (quiz.picked === null && quiz.q.options && quiz.q.options.en[k]) settle(k === quiz.q.answer, k); }
  function settle(hit, k) {
    const z = quiz; if (z.picked !== null) return;
    z.picked = k; z.hit = hit; z.climbed = z.run.answer(hit);
    // Once a pass is out of reach the result is settled, so leaving early does not avoid reading the chapter again.
    if (z.run.history.length - z.run.score() > FULL - PASS) record(z);
    const sway = $('.sway'); sway.style.transform = getComputedStyle(sway).transform; sway.getBoundingClientRect();
    $('.target').classList.add('shot', hit ? 'hit' : 'miss'); sway.style.transform = 'none';
    GITA.sound('bow', settings); GITA.sound(hit ? 'hit' : 'miss', settings);
    $('#meter').innerHTML = meter();
    if (z.q.kind === 'build') drawBuild();
    reveal(true);
  }
  function reveal(now) {
    const z = quiz, q = z.q, L = lang(), t = TEXT[L], v = z.chapter.verses.find((x) => x.v === q.ref);
    if (q.options) markOptions($('.ask'), q, z.picked);
    const right = q.kind === 'build' ? q.line : q.truth ? q.truth[L] : q.options[L][q.answer].replace(/\n/g, ' ');
    const name = t.shloka(v.v), known = q.told && q.told[L];
    // When the meaning is already on the screen, only the shloka's number and the Hindi explanation are added.
    const lesson = known ? `<p>${t.known(name)}</p>` : `<p>${name}: ${L === 'hi' ? v.hi : v.en}</p>`;
    const truth = q.truth && z.hit && q.answer === 1 ? ` ${t.truth} ${stop(right)}` : '';
    $('#after').innerHTML = `<p class="verdict">${z.hit ? t.hit + truth : `${t.missed} ${stop(right)}`}</p>${lesson}${L === 'hi' ? '' : `<p lang="hi">${v.hi}</p>`}${z.climbed && !z.run.over() ? `<p class="reached">${t.reached[z.run.stage]}</p>` : ''}<button class="primary" data-act="next-arrow">${z.run.over() ? t.end : t.next}</button>`;
    if (!now) { $('.target').classList.add('shot', 'still', z.hit ? 'hit' : 'miss'); return; }
    announce($('.verdict').textContent);
    const b = $('#after button'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function nextArrow() {
    const z = quiz;
    if (z.run.over()) { result(); return; }
    z.q = z.run.next(); z.picked = null; z.line = []; z.climbed = false; question();
  }
  function setLang(k) {
    settings.quizLang = k; store(SETTINGS_KEY, settings);
    if (app.dataset.screen !== 'quiz' || !quiz) return;
    const y = scrollY; if (quiz.q) question(); else quizIntro();
    window.scrollTo(0, y); const b = $(`[data-lang=${k}]`); if (b && !document.querySelector('dialog[open]')) b.focus({ preventScroll: true });
  }

  function confetti() {
    const colours = ['#f0387f', '#ffb01f', '#2f9bff', '#1fc06d', '#9b4df5'];
    return `<div class="confetti" aria-hidden="true">${Array.from({ length: 36 }, (_, i) => `<i style="left:${(i * 37) % 100}%;background:${colours[i % 5]};animation-delay:${(i % 9) * .12}s;--turn:${(i % 2 ? 1 : -1) * (360 + i * 20)}deg"></i>`).join('')}</div>`;
  }
  // Saves the score. Without a pass the lamps go out, unless this level was passed before.
  function record(z) {
    const passed = core.saveScore(progress, z.n, z.run.score());
    if (!passed) core.readAgain(progress, z.n);
    save();
    return passed;
  }
  function result() {
    const z = quiz, n = z.n, c = chapters[n - 1], L = lang(), t = TEXT[L], score = z.run.score(), passed = record(z);
    const tally = `<ol class="climb" lang="${L}">${t.stages.map((name, k) => `<li>${name}<span class="pips" role="img" aria-label="${z.run.right[k]} / 5">${[0, 1, 2, 3, 4].map((i) => `<i${i < z.run.right[k] ? ' class="on"' : ''}></i>`).join('')}</span></li>`).join('')}</ol>`;
    const missed = [...new Set(z.run.history.filter((h) => !h.hit).map((h) => h.ref))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    if (!passed) {
      show(`${bar(n)}<div class="chapter result card"><div class="chapter-tower">${towerPicture(n)}</div><div><h1 lang="${L}">${t.failed}</h1>
        <p class="score" lang="${L}">${t.score(score)} ${t.need}</p>${tally}</div></div>`, 'result');
      // The score is seen first, then the pop-up opens.
      setTimeout(() => { if (quiz === z && app.dataset.screen === 'result') readAgain(n, score, missed); }, 1600);
      return;
    }
    GITA.sound('conch', settings);
    show(`${bar(n)}${confetti()}<div class="chapter result card"><div class="chapter-tower raise">${towerPicture(n)}</div><div>${stars(score, 'big')}<h1 lang="${L}">${t.done(n)}</h1>
      <p class="score" lang="${L}">${t.score(score)}</p>${tally}
      <blockquote><p>${c.learn.en}</p><p lang="hi">${c.learn.hi}</p></blockquote>
      <div class="actions" lang="${L}"><a class="primary" href="${n === 18 ? (core.isComplete(progress) ? '#/certificate' : '#/map') : `#/level/${n + 1}`}">${n === 18 ? (core.isComplete(progress) ? t.certificate : t.back) : t.forward(n + 1)}</a><a class="secondary" href="#/map">${t.map}</a></div>
      ${missed.length ? `<div class="review" lang="${L}"><h2>${t.review}</h2><ul>${missed.map((v) => `<li><a href="#/level/${n}/${v}">${t.shloka(v)}</a></li>`).join('')}</ul></div>` : ''}</div></div>`, 'result');
  }

  /* ---------- Read again, after a quiz that is not passed ---------- */
  // Srila Prabhupada's own recorded voice. It plays from Vanipedia's YouTube channel, from the second he starts this sentence to the second he ends it.
  const VOICE = {
    words: 'Therefore, the conclusion is that Bhagavad-gītā is a transcendental literature which one should read very carefully.',
    hindi: 'इसलिए निष्कर्ष यह है कि भगवद्गीता एक दिव्य ग्रन्थ है, जिसे बहुत ध्यान से पढ़ना चाहिए।',
    page: 'https://vanipedia.org/wiki/Prabhupada_1079_-_Bhagavad-gita_is_a_Transcendental_Literature_Which_One_Should_Read_Very_Carefully',
    clip: 'https://www.youtube-nocookie.com/embed/wfp14L4Yffc?start=411&end=431&rel=0&playsinline=1',
  };
  const again = document.body.appendChild(document.createElement('dialog'));
  again.id = 'again'; again.setAttribute('aria-labelledby', 'again-title');
  let restart = 0;   // the level that starts again when the pop-up closes
  function readAgain(n, score, missed) {
    const L = lang(), t = TEXT[L], refs = missed.map((v) => v.replace('-', '–'));
    // YouTube does not play inside a page opened from a file, so there the link is the way to hear it.
    const player = navigator.onLine && /^https?:$/.test(location.protocol)
      ? `<iframe class="voice" src="${VOICE.clip}&autoplay=${settings.voiceOn ? 1 : 0}" title="${t.voice}" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '';
    again.innerHTML = `<div lang="${L}"><div class="again-text"><h2 id="again-title">${t.again}</h2><p>${t.score(score)} ${t.need}</p>${player}
      <blockquote><p lang="en">“${VOICE.words}”</p>${L === 'hi' ? `<p>${VOICE.hindi}</p>` : ''}</blockquote>
      <p class="credit">${t.credit} <a href="${VOICE.page}" target="_blank" rel="noopener">${t.credit2}</a></p>
      <p>${t.missedRefs((and) => refs.join(', ').replace(/, ([^,]*)$/, `${and}$1`))}</p></div>
      <div class="dialog-actions"><button class="primary" data-act="close">${t.fromStart(GITA.content[n].verses[0].v)}</button></div></div>`;
    restart = n;
    again.showModal();
    $('.primary', again).focus({ preventScroll: true });
  }
  // However the pop-up is closed, the chapter starts again. The quiz leaves the Back history, because it is closed now.
  again.addEventListener('close', () => {
    const n = restart; restart = 0; again.textContent = '';
    if (n) { wantsToPlay = true; location.replace(`#/level/${n}/${GITA.content[n].verses[0].v}`); }
  });

  /* ---------- Certificate ---------- */
  function certificateScreen() {
    sky(18);
    if (!preview && !core.isComplete(progress)) return go('#/map');
    const total = chapters.reduce((s, c) => s + (progress.best[c.n] || 0), 0);
    show(`<header class="bar no-print"><a href="#/map" class="text-button">${icon('prev')}Map</a><p class="bar-title">${badge}</p><span></span></header>
      <div class="certificate"><div class="cert-art"><svg viewBox="-90 -212 335 216" aria-hidden="true">${scene.chariot()}</svg></div>
      <h1 lang="hi">गीता यात्रा पूर्ण</h1><p>This certifies that</p><p class="cert-name" id="cert-name"></p>
      <p>heard all 700 shlokas of the Bhagavad Gita and passed the quiz of each of its 18 chapters${total ? `, with ${total} of ${18 * FULL} arrows on the mark` : ''}.</p>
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
      ${check('voiceOn', 'Read aloud')}${check('auto', 'Go to the next shloka by itself')}${check('roman', 'Show the shloka in roman letters')}${check('sounds', 'Bell, bow and conch sounds')}${check('surprise', 'Surprise question after every ten shlokas')}
      <label class="field"><span>Quiz language</span><select data-quizlang><option value="en">English</option><option value="hi">हिंदी</option></select></label>
      <label class="field"><span>Reading speed</span><input type="range" min="0.6" max="1.5" step="0.1" data-range="speed" value="${settings.speed}"></label>
      <label class="field"><span>Volume</span><input type="range" min="0" max="1" step="0.05" data-range="volume" value="${settings.volume}"></label>
      ${pickVoice('sa', 'Shloka')}${pickVoice('en', 'English')}${pickVoice('hi', 'Hindi')}
      ${installer ? '<button class="secondary install" data-act="install">Install as an app</button>' : ''}
      <div class="dialog-actions"><button class="primary" data-act="close">Done</button>${preview ? '' : '<button class="danger" data-act="reset">Erase my progress</button>'}</div>`;
    $('[data-quizlang]').value = settings.quizLang;
    d.querySelectorAll('select[data-voice]').forEach((s) => {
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
      <p>When a quiz is not passed, you hear Srila Prabhupada himself, in a lecture from 1966. The recording plays from the YouTube channel of <a href="${VOICE.page}" target="_blank" rel="noopener">Vanipedia</a>.</p>
      <p>After your first visit the game also opens without the internet. To keep it on your phone, use “Install app” or “Add to Home Screen” in your browser’s menu.</p>
      <p>Your progress is kept only in this browser. This is an independent study project and is not connected with the Bhaktivedanta Book Trust, Vedabase or Vanipedia.</p>
      <div class="dialog-actions"><button class="primary" data-act="close">Close</button></div>`;
    d.showModal();
  }
  document.addEventListener('change', (e) => {
    const t = e.target;
    if ('quizlang' in t.dataset) { setLang(t.value); return; }
    if (t.dataset.set) { settings[t.dataset.set] = t.checked; if (t.dataset.set === 'roman' && reader && app.dataset.screen === 'read') { const keep = reader.position; verse(reader.i, false); reader.position = keep; drawControls(); } }
    else if (t.dataset.range) settings[t.dataset.range] = +t.value;
    else if (t.dataset.voice) settings.voices[t.dataset.voice] = t.value;
    else return;
    store(SETTINGS_KEY, settings);
    if (t.dataset.set === 'roman' && app.dataset.screen === 'quiz' && quiz && quiz.q) { const y = scrollY; question(); window.scrollTo(0, y); }
  });

  /* ---------- Installing and offline play ---------- */
  let installer = null;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installer = e; });
  window.addEventListener('appinstalled', () => { installer = null; });
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => { /* the game works without it */ });

  /* ---------- Input ---------- */
  let resetArmed = false;
  const ACTIONS = {
    settings: openSettings, about: openAbout, close: (b) => b.closest('dialog').close(), retry: () => route(), print: () => window.print(),
    begin: () => { wantsToPlay = true; }, source: toggleSource, play: toggle, prev: () => move(-1), next: () => move(1),
    'first-arrow': nextArrow, 'next-arrow': nextArrow, 'check-line': checkLine, 'clear-line': () => { quiz.line = []; drawBuild(true); },
    install: (b) => { if (installer) installer.prompt(); installer = null; b.remove(); },
    reset: (b) => {
      if (!resetArmed) { resetArmed = true; b.textContent = 'Press again to erase everything'; setTimeout(() => { resetArmed = false; if (b.isConnected) b.textContent = 'Erase my progress'; }, 5000); return; }
      resetArmed = false; progress = core.emptyProgress(); save(); lastLevel = 0; quiz = null; reader = null; $('#settings').close(); toast('Your progress is erased.'); go('#/map');
    },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b) { if (e.target.matches('dialog') && e.target !== again && !(bonus && !bonus.done)) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } return; }
    if (b.classList.contains('locked')) { toast(`Level ${b.dataset.level} is locked. Complete every shloka of level ${b.dataset.level - 1} and pass its quiz to open it.`); return; }
    if (b.dataset.act) ACTIONS[b.dataset.act](b);
    else if (b.dataset.say) start(0, 0, b.dataset.say);
    else if (b.dataset.go) verse(+b.dataset.go, reader.playing);
    else if (b.dataset.pick) pick(+b.dataset.pick);
    else if (b.dataset.bonus) answerBonus(+b.dataset.bonus);
    else if (b.dataset.lang) setLang(b.dataset.lang);
    else if (b.dataset.place) place(+b.dataset.place);
    else if (b.dataset.unplace) { quiz.line.splice(+b.dataset.unplace, 1); drawBuild(true); }
  });
  document.addEventListener('keydown', (e) => {
    if (bonus && /^[1-4]$/.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) { if (bonus.q.options.en[e.key - 1]) answerBonus(e.key - 1); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]') || e.target.matches('input, select')) return;
    const screen = app.dataset.screen;
    if (screen === 'read') {
      if (e.key === ' ' && !e.target.closest('button, a')) { e.preventDefault(); toggle(); }
      else if (e.key === 'ArrowRight') { e.preventDefault(); move(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); move(-1); }
    } else if (screen === 'quiz' && quiz && quiz.q && quiz.picked === null && /^[1-4]$/.test(e.key)) pick(+e.key - 1);
    else if ((screen === 'map' || screen === 'chapters') && e.key === 'Enter' && e.target.classList.contains('locked')) e.target.click();
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden && matchMedia('(pointer: coarse)').matches) pause(); });
  window.addEventListener('pagehide', () => speech.stop());

  /* ---------- Routes ---------- */
  let shownHash = null;
  function route() {
    speech.stop(); shownHash = location.hash; bonus = null; restart = 0; clearInterval(waiting);
    if ($('#surprise').open) $('#surprise').close();
    if (again.open) again.close();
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
