/* Screens, navigation and saved progress. */
(function () {
  'use strict';
  const { core, scene, speech, chapters } = GITA;
  const $ = (sel, el = document) => el.querySelector(sel);
  const app = $('#app');
  const SAVE_KEY = 'gita-yatra-progress', SETTINGS_KEY = 'gita-yatra-settings';
  const preview = new URLSearchParams(location.search).get('unlock') === 'all';
  const DEFAULTS = { voiceOn: true, speed: 1, volume: 1, auto: true, roman: true, sounds: true, source: false, short: true, size: 1, lang: '', voices: {} };

  const load = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch (e) { return null; } };
  const store = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch (e) { return false; } };
  let progress = core.cleanProgress(preview ? null : load(SAVE_KEY));
  const settings = Object.assign({}, DEFAULTS, load(SETTINGS_KEY));
  settings.lang = /^hi\b/i.test(settings.lang || settings.quizLang || navigator.language) ? 'hi' : 'en';   // older saves had a language for the quiz only
  delete settings.quizLang;
  let words;
  function useLang() { words = GITA.words[settings.lang]; document.documentElement.lang = settings.lang; }
  useLang();
  if (!settings.voices || typeof settings.voices !== 'object') settings.voices = {};
  const SIZES = [1, 1.15, 1.3];
  function useSize() { if (!SIZES.includes(settings.size)) settings.size = 1; document.documentElement.style.fontSize = settings.size === 1 ? '' : `${settings.size * 100}%`; }
  useSize();
  let warnedAboutSaving = false;
  function save() {
    if (preview || store(SAVE_KEY, progress) || warnedAboutSaving) return;
    warnedAboutSaving = true;
    toast(words.notSaving);
  }
  const open = (n) => preview || core.isUnlocked(progress, n);
  const quizOpen = (n) => preview || core.isQuizOpen(progress, n, chapters[n - 1].texts);

  let toastTimer = 0;
  function toast(text) { const t = $('#toast'); t.textContent = text; t.hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { t.hidden = true; }, 6500); }
  const announce = (text) => { $('#live').textContent = text; };
  const go = (hash) => { if (location.hash === hash) route(); else location.hash = hash; };
  const goInstead = (hash) => { if (location.hash === hash) route(); else location.replace(hash); };   // the same without a step in the Back history
  // Changes only what the address bar shows, so a reload opens the right place.
  function address(hash) { try { history.replaceState(null, '', hash); } catch (e) { /* some embedded pages forbid this */ } shownHash = location.hash; }

  const loading = {}, version = (document.currentScript.src.match(/\?.*$/) || [''])[0];   // index.html adds ?v=… so an update never mixes old and new files
  function loadChapter(n) {
    if (GITA.content[n]) return Promise.resolve(GITA.content[n]);
    return loading[n] = loading[n] || new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = `data/chapter-${String(n).padStart(2, '0')}.js${version}`;
      s.onload = () => resolve(GITA.content[n]);
      s.onerror = () => { delete loading[n]; s.remove(); reject(new Error('load')); };
      document.head.append(s);
    });
  }

  const ICON = {
    play: '<path d="M8 5v14l11-7z"/>', pause: '<path d="M7 5h4v14H7zM13 5h4v14h-4z"/>', prev: '<path d="M15.500 5L8 12l7.500 7"/>', next: '<path d="M8.500 5L16 12l-7.500 7"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.500 6h.01M4.500 12h.01M4.500 18h.01"/>', lock: '<rect x="5" y="11" width="14" height="9" rx="1.500"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>', tick: '<path d="M5 12.500l4.500 4.500L19 7.500"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
    share: '<circle cx="18" cy="5.500" r="2.600"/><circle cx="6" cy="12" r="2.600"/><circle cx="18" cy="18.500" r="2.600"/><path d="M8.300 10.700l7.400-4M8.300 13.300l7.400 4"/>',
    sound: '<path d="M4 9.500v5h3.500L12 18.500v-13L7.500 9.500z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.300a8 8 0 0 1 0 11.400"/>',
    gear: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.200"/><circle cx="9" cy="17" r="2.200"/>',
  };
  const icon = (n) => `<svg viewBox="0 0 24 24" class="icon icon-${n}" aria-hidden="true" focusable="false">${ICON[n]}</svg>`;
  const badge = () => (preview ? `<span class="badge" title="${words.previewHint}">${words.preview}</span>` : '');
  const dash = (v) => v.replace('-', '–');
  function sky(n) {
    const c = scene.colours(n), s = document.documentElement.style;
    s.setProperty('--candy', c.candy); s.setProperty('--candy-deep', c.deep); s.setProperty('--candy-dark', c.dark); s.setProperty('--candy-light', c.light);
    s.setProperty('--paper1', c.paper[0]); s.setProperty('--paper2', c.paper[1]);
  }
  const starCount = core.starCount, FULL = core.QUIZ_LENGTH, PASS = core.PASS_MARK, TEN = core.SHORT_LENGTH;
  const lotusIcon = '<svg viewBox="0 0 32 24" class="lotus" aria-hidden="true" focusable="false"><path d="M16 22C4 22 1 15 1 10c4 0 7 1 9 4zM16 22c12 0 15-7 15-12-4 0-7 1-9 4z" fill="#ff8fbd"/><path d="M16 22C8 19 6 12 8 5c4 2 7 6 8 10zM16 22c8-3 10-10 8-17-4 2-7 6-8 10z" fill="#f0569a"/><path d="M16 1c5 6 5 15 0 21-5-6-5-15 0-21z" fill="#ffd0e3"/></svg>';
  const starIcon = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 1.800l3.100 6.600 7.100.9-5.200 5 1.300 7.100L12 17.900l-6.300 3.500L7 14.300l-5.200-5 7.100-.9z"/></svg>';
  const stars = (score, cls = '') => `<span class="stars ${cls}" role="img" aria-label="${words.stars(starCount(score), 3)}">${[1, 2, 3].map((k) => `<span class="star${k <= starCount(score) ? ' on' : ''}">${starIcon}</span>`).join('')}</span>`;
  const settingsButton = () => `<button class="text-button" data-act="settings">${icon('gear')}${words.settings}</button>`;
  function bar(n) {
    const c = chapters[n - 1];
    return `<header class="bar"><a href="#/map" class="text-button">${icon('prev')}${words.map}</a><p class="bar-title"><a href="#/level/${n}">${words.level(n)}<span class="bar-name">${settings.lang === 'hi' ? c.hindi : c.title}</span></a>${badge()}</p>${settingsButton()}</header>`;
  }
  function show(html, name) {
    app.innerHTML = html; app.dataset.screen = name;
    window.scrollTo(0, 0);
    app.focus({ preventScroll: true });
  }

  /* ---------- Map ---------- */
  // How far the welcome card of a new player reaches over the sign of level 1. Large text and small phones make the card taller.
  function cardOver() { const card = $('.welcome'); return card ? Math.ceil($('.stops .sign').getBoundingClientRect().bottom + 12 - card.getBoundingClientRect().top) : 0; }
  // A player at the foot of the map stays there when its height changes or the phone is turned.
  let foot = false;
  const seeFoot = () => (foot = innerHeight + scrollY >= document.documentElement.scrollHeight - 2);
  const mapPlace = () => (seeFoot() ? 1e6 : scrollY);
  window.addEventListener('scroll', () => { if (app.dataset.screen === 'map') seeFoot(); }, { passive: true });
  function mapScreen(keep, room) {
    sky(1);
    const now = core.currentLevel(progress), started = core.readCount(progress, 1) > 0 || 1 in progress.best, done = core.isComplete(progress);
    const width = document.documentElement.clientWidth, below = room || (started ? 320 : 520), layout = scene.mapLayout(width, below);
    const total = chapters.reduce((t, c) => t + starCount(progress.best[c.n] || 0), 0);
    const lotuses = core.lotusCount(progress);
    const stops = chapters.map((c) => {
      const spot = layout.spots[c.n - 1], read = core.readCount(progress, c.n), passed = core.isPassed(progress, c.n), can = open(c.n), k = scene.colours(c.n);
      const state = passed ? words.passedWith(progress.best[c.n]) : can ? words.lampsLit(read, c.texts) : words.locked;
      return `<li style="left:${spot.x.toFixed(1)}px;top:${spot.y}px;--candy:${k.candy};--candy-dark:${k.dark};--candy-light:${k.light};--done:${Math.round(read / c.texts * 100)}%"><a class="stop${can ? '' : ' locked'}${c.n === now && !done ? ' now' : ''}" ${can ? `href="#/level/${c.n}"` : 'role="link" aria-disabled="true" tabindex="0"'} data-level="${c.n}"${c.n === now ? ' aria-current="step"' : ''}>
        <span class="ball"><span class="ball-face"><span class="sr">${words.level('')}</span>${c.n}</span>${can ? '' : `<span class="ball-lock">${icon('lock')}</span>`}</span><span class="sr">${state}. </span>${passed ? stars(progress.best[c.n]) : ''}
        <span class="sign"><span class="sign-hi" lang="hi">${c.hindi}</span><span class="sign-en" lang="en">${c.title}</span></span></a></li>`;
    }).join('');
    const welcome = `<section class="welcome"><h1><span lang="hi">गीता यात्रा</span><span class="welcome-en" lang="en">Gita Yatra</span></h1><p>${words.welcome}</p>
        <div class="welcome-row">${langSwitch()}<button class="link" data-act="about">${words.aboutShort}</button></div></section>`;
    show(`<header class="top"><p class="logo" lang="hi">गीता यात्रा</p><p class="tally" role="img" aria-label="${words.stars(total, 54)}">${starIcon}${total}</p>${lotuses ? `<p class="tally" role="img" aria-label="${words.lotuses(lotuses)}">${lotusIcon}${lotuses}</p>` : ''}${badge()}
        <nav><a class="chip" href="#/chapters" aria-label="${words.chapters}">${icon('list')}<span>${words.chapters}</span></a><button class="chip" data-act="settings" aria-label="${words.settings}">${icon('gear')}<span>${words.settings}</span></button></nav></header>
      <div class="map" style="height:${layout.height}px">${scene.candyMap(layout, now, done)}<ol class="stops">${stops}</ol>${started ? '' : welcome}</div>
      <a class="primary play-now" href="${done ? '#/certificate' : `#/level/${now}`}">${done ? words.seeCertificate : started ? words.play(now) : words.start}</a>`, 'map');
    const over = cardOver();
    if (over > 0 && !room) return mapScreen(keep, below + over);
    if (keep === undefined) window.scrollTo(0, started || lastLevel ? layout.spots[(lastLevel || now) - 1].y - innerHeight * .52 : layout.height);
    else window.scrollTo(0, keep);
    seeFoot();
  }
  let mapWidth = 0;
  window.addEventListener('resize', () => {
    const w = document.documentElement.clientWidth;
    if (app.dataset.screen === 'map' && w !== mapWidth) { mapWidth = w; mapScreen(foot ? 1e6 : scrollY); }
  });
  let lastLevel = 0;

  /* ---------- Chapter list ---------- */
  function chaptersScreen() {
    sky(1);
    const now = core.currentLevel(progress), hindi = settings.lang === 'hi';
    const rows = chapters.map((c) => {
      const read = core.readCount(progress, c.n), passed = core.isPassed(progress, c.n), can = open(c.n);
      const state = passed ? `${stars(progress.best[c.n])}${words.outOf(progress.best[c.n], FULL)}` : !can ? `${icon('lock')}${words.rowLocked(c.n)}` : read >= c.texts ? words.rowReady : read ? words.lampsLit(read, c.texts) : words.rowOpen;
      return `<li style="--candy-deep:${scene.colours(c.n).deep}"><a class="row${can ? '' : ' locked'}${passed ? ' passed' : ''}" data-level="${c.n}" ${can ? `href="#/level/${c.n}"` : 'role="link" aria-disabled="true" tabindex="0"'}${c.n === now ? ' aria-current="step"' : ''}>
        <span class="row-n">${c.n}</span><span class="row-name"><span class="row-hi" lang="hi">${c.hindi}</span><span class="row-en" lang="en">${c.title}</span></span><span class="row-state">${state}</span></a></li>`;
    }).join('');
    show(`<header class="bar"><a href="#/map" class="text-button">${icon('prev')}${words.map}</a><p class="bar-title">${badge()}</p>${settingsButton()}</header>
      <div class="chapters"><h1>${hindi ? 'अठारह अध्याय <span lang="en">The 18 chapters</span>' : 'The 18 chapters <span lang="hi">अठारह अध्याय</span>'}</h1><p class="lead">${words.chaptersLead}</p><ol>${rows}</ol></div>`, 'chapters');
  }
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- Level start ---------- */
  function levelScreen(n) {
    sky(n); lastLevel = n;
    const c = chapters[n - 1], read = core.readCount(progress, n), all = read >= c.texts, passed = core.isPassed(progress, n);
    const facts = [words.count(c.shlokas, c.texts), all ? words.allLit : read ? words.someLit(read, c.texts) : words.eachLights];
    if (settings.short && !all) facts.push(words.everyThree);
    if (progress.tens[n]) facts.push(words.lotusesWon(core.lotusesIn(progress, n), Math.floor(c.texts / core.GROUP)));
    const intro = [`<p class="lead" lang="en">${c.intro.en}</p>`, `<p class="lead" lang="hi">${c.intro.hi}</p>`];
    if (settings.lang === 'hi') intro.reverse();
    show(`${bar(n)}<div class="chapter card"><div class="chapter-art">${towerPicture(n)}</div>
      <h1 class="chapter-head"><span lang="hi">${c.hindi}</span><span class="h-en" lang="en">${c.title}</span></h1>
      <div class="chapter-body">${intro.join('')}<p class="fact">${facts.join(' ')}</p>${!all && n in progress.best && !passed ? `<p class="fact">${words.bestSoFar(progress.best[n])}</p>` : ''}
      <div class="actions">${all || preview ? `<a class="primary" href="#/quiz/${n}">${passed ? words.quizAgain : words.takeQuiz}</a>` : ''}
        <a class="${all || preview ? 'secondary' : 'primary'}" data-act="begin" href="#/level/${n}/read">${all ? words.hearChapter : read ? words.continueReading : words.startReading}</a></div></div></div>`, 'chapter');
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
    const verses = chapter.verses, limit = preview ? verses.length - 1 : core.furthestIndex(progress, n, verses), due = dueShort(n);
    let i = verses.findIndex((v) => v.v === slug);
    if (i < 0) i = core.readCount(progress, n) >= verses.length ? 0 : core.furthestIndex(progress, n, verses);
    i = Math.min(i, limit);
    if (due && !core.isRead(progress, n, verses[i].v)) return openShort(n, due);
    reader = { n, verses, i, position: null, playing: false, told: reader && reader.told };
    drawReader(wantsToPlay);
    wantsToPlay = false;
    return undefined;
  }
  function drawReader(play) {
    const r = reader;
    // A lotus bud stands after every three lamps. It opens their ten questions, and shows the best result.
    const lamps = r.verses.map((v, k) => `<li><button class="lamp" data-go="${k}">${scene.flameIcon}<span>${dash(v.v)}</span></button></li>${settings.short && k % core.GROUP === core.GROUP - 1 ? `<li><button class="bud" data-ten="${k}">${lotusIcon}<span></span></button></li>` : ''}`).join('');
    show(`${bar(r.n)}<article class="folio" id="folio"></article>
      <div class="controls"><button class="round" data-act="prev" aria-label="${words.previous}">${icon('prev')}</button>
        <button class="primary play" data-act="play"></button><button class="text-button next" data-act="next"></button></div>
      <ol class="rail" aria-label="${words.rail}">${lamps}</ol>`, 'read');
    verse(r.i, play);
  }
  function failed(n) {
    show(`${bar(n)}<div class="sheet"><h1>${words.notLoaded}</h1><p>${words.notLoadedHelp}</p><div class="actions"><button class="primary" data-act="retry">${words.tryAgain}</button></div></div>`, 'error');
  }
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
    const body = { sa: `<div lang="sa">${sa}</div>${settings.roman ? `<p class="roman" lang="sa-Latn">${roman}</p>` : ''}`, en: `<p class="meaning" lang="en">${v.en}</p>`, hi: `<p class="meaning" lang="hi">${v.hi}</p>` };
    const name = words.shloka(v.v), all = words.ofAll(chapters[r.n - 1].shlokas);
    $('#folio').innerHTML = `<h1 class="ref">${name}<span>${all}</span></h1>${['sa', 'en', 'hi'].map((k) => `<section class="step step-${k}" data-step="${k}"><button class="speak" data-say="${k}" aria-label="${words.steps[k][1]}">${icon('sound')}<span${k === 'hi' ? ' lang="hi"' : ''}>${words.steps[k][0]}</span></button><div class="step-body">${body[k]}</div></section>`).join('')}
      <div class="source"><button class="secondary" data-act="source" aria-expanded="${settings.source}">${settings.source ? words.hideTranslation : words.showTranslation}</button><button class="secondary share" data-act="share-shloka" aria-label="${words.shareShloka}" title="${words.shareShloka}">${icon('share')}</button></div>`;
    drawSource();
    address(`#/level/${r.n}/${v.v}`);
    window.scrollTo(0, 0);
    announce(name + all);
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
    box.innerHTML = `<div class="source-head"><p>${words.translation(`${reader.n}.${v}`)}</p><button data-act="source" aria-label="${words.closeTranslation}">${icon('close')}</button></div>
      <iframe src="${url}" title="${words.translation(`${reader.n}.${v}`)}" sandbox="allow-scripts allow-same-origin allow-popups" referrerpolicy="no-referrer"></iframe>
      <p class="source-foot">${words.translationHelp} <a href="${url}" target="_blank" rel="noopener">${words.openVedabase}</a></p>`;
  }
  function toggleSource() {
    settings.source = !settings.source; store(SETTINGS_KEY, settings); drawSource();
    const b = $('#folio [data-act=source]'); b.setAttribute('aria-expanded', settings.source); b.textContent = settings.source ? words.hideTranslation : words.showTranslation;
  }
  function drawControls() {
    const r = reader;
    const resume = r.position && (r.position.segment || r.position.chunk);
    $('[data-act=play]').innerHTML = r.playing ? `${icon('pause')}${words.pause}` : `${icon('play')}${r.done ? words.listenAgain : resume ? words.resume : words.listen}`;
    $('[data-act=prev]').disabled = r.i === 0;
    drawNext();
  }
  // Ten questions come after every three shlokas. They stay due until they are answered, also after leaving the page.
  const dueShort = (n, next) => (settings.short ? core.dueThree(progress, n, GITA.content[n].verses, next) : null);
  const openShort = (n, three) => { speech.stop(); location.replace(`#/quiz/${n}/${three[core.GROUP - 1]}`); };
  // What comes after this shloka: the ten questions, the next shloka, or the quiz of the chapter.
  function ahead() {
    const r = reader, next = r.verses[r.i + 1];
    if (dueShort(r.n, r.verses[r.i].v) && !(next && core.isRead(progress, r.n, next.v))) return 'short';
    return next ? 'verse' : 'quiz';
  }
  // A shloka counts once it has been heard, or once there has been time to read it.
  function drawNext() {
    const r = reader, to = ahead(), left = secondsLeft(), b = $('[data-act=next]'), [next, shloka] = words.nextShloka;
    const html = left ? { short: words.waitTen, verse: words.waitNext, quiz: words.waitQuiz }[to](left) : { short: words.tenQuestions + icon('next'), verse: `<span>${next}<span class="if-room">${shloka}</span></span>${icon('next')}`, quiz: words.goQuiz }[to];
    if (b.dataset.html !== html) { b.innerHTML = html; b.dataset.html = html; }
    b.setAttribute('aria-disabled', left > 0); b.classList.toggle('ready', !!r.done);
  }
  function drawLamps(move) {
    const r = reader, limit = preview ? 999 : core.furthestIndex(progress, r.n, r.verses), tens = progress.tens[r.n] || {};
    document.querySelectorAll('.lamp').forEach((b, k) => {
      const lit = core.isRead(progress, r.n, r.verses[k].v), name = words.shloka(r.verses[k].v);
      b.classList.toggle('lit', lit); b.disabled = k > limit;
      b.setAttribute('aria-label', lit ? words.heard(name) : name);
      if (k === r.i) { b.setAttribute('aria-current', 'true'); if (move) { const rail = $('.rail'); rail.scrollTo({ left: b.offsetLeft - rail.clientWidth / 2 + 20, behavior: calm() ? 'auto' : 'smooth' }); } } else b.removeAttribute('aria-current');
    });
    document.querySelectorAll('.bud').forEach((b) => {
      const three = core.groupAt(r.verses, +b.dataset.ten), best = tens[three[core.GROUP - 1]], tried = best !== undefined;
      b.disabled = !preview && !three.every((v) => core.isRead(progress, r.n, v)); b.classList.toggle('won', best >= core.LOTUS_MARK);
      $('span', b).textContent = tried ? `${best}/${TEN}` : '?';
      b.setAttribute('aria-label', words.tenAbout(listOf(three)) + (tried ? words.best(best) : ''));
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
        toast(words.noVoice[lang === 'en' ? 'en' : 'hi']);
      },
      end: () => {
        r.playing = false; r.position = null; glow(null);
        if (onlyStep) { drawControls(); return; }
        r.done = true; light(); drawControls();
        const here = () => reader === r && app.dataset.screen === 'read' && r.done && !r.playing && r.verses[r.i] === me && !document.querySelector('dialog[open]');
        if (ahead() === 'quiz') { if (quizOpen(r.n)) toast(words.quizOpen); } else if (settings.auto) setTimeout(() => { if (here()) onward(true); }, 1100);
      },
    });
  }
  function light() {
    const r = reader;
    if (!core.markRead(progress, r.n, r.verses[r.i].v)) return;
    save(); drawLamps(false); GITA.sound('lamp', settings);
    document.querySelectorAll('.lamp')[r.i].classList.add('new');
  }
  function onward(playing) {
    const r = reader, to = ahead();
    if (to === 'verse') { verse(r.i + 1, playing); return; }
    speech.stop();
    if (to === 'short') openShort(r.n, dueShort(r.n)); else if (quizOpen(r.n)) go(`#/quiz/${r.n}`);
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
    if (by < 0) { if (r.i) verse(r.i - 1, playing); return; }
    if (secondsLeft()) { toast(words.waitHelp); return; }
    light(); onward(playing);
  }
  // A lamp on the rail. One that is not lit yet waits for the ten questions, if they are due.
  function openLamp(i) {
    const r = reader, due = dueShort(r.n);
    if (due && !core.isRead(progress, r.n, r.verses[i].v)) openShort(r.n, due); else verse(i, r.playing);
  }

  /* ---------- Sharing ---------- */
  // Phones open their own share menu, with WhatsApp and the other apps. Elsewhere the text is copied.
  const HOME = $('meta[property="og:url"]').content;
  async function share(text) {
    const all = `${text}\n\n${words.playHere} ${HOME}`;
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ text: all }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(all); toast(words.copied); } catch (e) { toast(words.notCopied); }
  }
  function shareShloka() {
    const v = reader.verses[reader.i], lines = v.s.flatMap((p) => (p.by ? [p.by] : []).concat(p.l));
    return share(`${words.gita(`${reader.n}.${v.v}`)}\n\n${lines.join('\n')}\n\n${v[settings.lang]}`);
  }

  /* ---------- Quiz ---------- */
  const langSwitch = () => `<div class="switch" role="group" aria-label="${words.language}">${[['en', 'English'], ['hi', 'हिंदी']].map(([k, name]) => `<button data-lang="${k}" lang="${k}" aria-pressed="${settings.lang === k}">${name}</button>`).join('')}</div>`;
  const stop = (text) => (/[.!?।]$/.test(text) ? text : text + (settings.lang === 'hi' ? '।' : '.'));
  const listOf = (refs) => refs.map(dash).join(', ').replace(/, ([^,]*)$/, `${words.and}$1`);
  const inRoman = (text) => text.split('\n').map(core.toRoman).join('<br>');
  const sanskrit = (lines) => `<div class="verse-box"><p class="shloka small" lang="sa">${lines.join('<br>')}</p>${settings.roman ? `<p class="roman" lang="sa-Latn">${lines.map((l) => (l.includes('_') ? l.split('____').map(core.toRoman).join(' ____ ') : core.toRoman(l))).join('<br>')}</p>` : ''}</div>`;
  const optionButtons = (q) => q.options[settings.lang].map((o, k) => `<button class="option${q.long ? ' long' : ''}" data-pick="${k}"><span class="key" aria-hidden="true">${k + 1}</span>${q.sa ? `<span lang="sa" class="sa">${o.replace(/\n/g, '<br>')}${settings.roman ? `<span class="roman" lang="sa-Latn">${inRoman(o)}</span>` : ''}</span>` : `<span>${o}</span>`}</button>`).join('');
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
  // Ten questions about three shlokas, named by the last of them. There is no pass mark, and 8 right answers win their lotus.
  async function shortScreen(n, slug) {
    sky(n); lastLevel = n;
    let chapter;
    try { chapter = await loadChapter(n); } catch (e) { return failed(n); }
    if (location.hash !== `#/quiz/${n}/${slug}`) return undefined;
    const { verses } = chapter, three = core.groupAt(verses, verses.findIndex((v) => v.v === slug)), due = core.dueThree(progress, n, verses);
    if (!three || !(preview || three.every((v) => core.isRead(progress, n, v)))) return location.replace(`#/level/${n}/read`);
    seen[n] = seen[n] || new Set();
    quiz = { n, chapter, three, due: !!due && due[0] === three[0], run: GITA.quiz.short(chapter, three, seen[n]), q: null, picked: null, line: [], climbed: false };
    nextArrow();
    return undefined;
  }
  function quizIntro() {
    const n = quiz.n;
    show(`${bar(n)}<div class="chapter wide card"><div class="chapter-art">${scene.fish()}</div><div class="chapter-head">${langSwitch()}<h1>${words.quizTitle}</h1></div>
      <div class="chapter-body"><p class="lead">${words.quizLead(n)}</p><p class="lead">${words.quizHow}</p><p class="lead">${words.quizRule}</p>
      <div class="actions"><button class="primary" data-act="first-arrow">${words.firstArrow}</button></div></div></div>`, 'quiz');
  }
  // While the quiz runs, only the stage and the arrows already used are shown. The score waits for the last arrow.
  function meter() {
    const z = quiz.run, used = z.history.length, streak = z.streak() > 2 ? `<p class="streak">${words.streak}</p>` : '';
    const quiver = `<div class="quiver" aria-hidden="true">${Array.from({ length: z.length }, (_, i) => `<i${i < used ? ' class="used"' : ''}></i>`).join('')}</div>`;
    if (quiz.three) return `<p class="three">${words.three(listOf(quiz.three))}</p>${quiver}${streak}<p class="aim">${words.aim}</p>`;
    return `<ol class="climb">${words.stages.map((name, k) => `<li class="${k === z.stage ? 'now' : k < z.stage ? 'done' : ''}"${k === z.stage ? ' aria-current="step"' : ''}>${name}</li>`).join('')}</ol>${quiver}${streak}`;
  }
  function question() {
    const z = quiz, q = z.q, L = settings.lang, number = z.run.history.length + (z.picked === null ? 1 : 0);
    const claim = q.claim ? `<p class="claim"><span>${words.claim}</span> ${stop(q.claim[L])}</p>` : '';
    const text = q.text && q.text[L] ? `<p class="passage">${q.text[L]}</p>${claim}` : '';
    const answers = q.kind === 'build' ? '<div id="build"></div>' : `<div class="options${q.brief ? ' two' : ''}">${optionButtons(q)}</div>`;
    show(`${bar(z.n)}<div class="quiz card stage-${q.stage}${z.three ? ' small' : ''}"><div class="range">${z.three ? scene.lotus() : scene.fish()}<div id="meter">${meter()}</div></div>
      <div class="ask"><div class="ask-top"><p>${z.three ? words.question(number) : words.arrow(number)}</p>${langSwitch()}${preview && z.three ? `<button class="text-button" data-act="skip-short">${words.skip}</button>` : ''}</div><h1 class="question">${q.prompt[L]}</h1>${q.show ? sanskrit(q.show) : ''}${text}
      ${answers}<div class="after" id="after"></div></div></div>`, 'quiz');
    if (q.kind === 'build') drawBuild();
    if (z.picked !== null) reveal(false);
  }
  const word = (w) => `<span lang="sa" class="sa">${w}${settings.roman ? `<span class="roman" lang="sa-Latn">${core.toRoman(w)}</span>` : ''}</span>`;
  function drawBuild(focus) {
    const z = quiz, q = z.q, over = z.picked !== null, full = z.line.length === q.words.length;
    $('#build').innerHTML = `<div class="tray${over ? (z.hit ? ' right' : ' wrong') : ''}" role="group" aria-label="${words.line}">${z.line.map((i, k) => `<button class="word" data-unplace="${k}"${over ? ' disabled' : ''}>${word(q.words[i])}</button>`).join('')}</div>
      ${over ? '' : `<div class="words">${q.words.map((w, i) => `<button class="word" data-place="${i}"${z.line.includes(i) ? ' disabled' : ''}>${word(w)}</button>`).join('')}</div>
      <div class="actions"><button class="primary" data-act="check-line"${full ? '' : ' disabled'}>${words.check}</button><button class="text-button" data-act="clear-line"${z.line.length ? '' : ' disabled'}>${words.clear}</button></div>`}`;
    if (focus) { const b = full ? $('[data-act=check-line]') : $('.words .word:enabled'); if (b) b.focus({ preventScroll: true }); }
  }
  function place(i) { if (quiz.picked !== null || quiz.line.includes(i)) return; quiz.line.push(i); drawBuild(true); }
  function checkLine() { const { q, line } = quiz; if (line.length === q.words.length) settle(line.map((i) => q.words[i]).join(' ') === q.line, 0); }
  function pick(k) { if (quiz.picked === null && quiz.q.options && quiz.q.options.en[k]) settle(k === quiz.q.answer, k); }
  function settle(hit, k) {
    const z = quiz; if (z.picked !== null) return;
    z.picked = k; z.hit = hit; z.climbed = z.run.answer(hit);
    // The result is saved with the last answer. Once a pass is out of reach it is settled too, so leaving early does not avoid reading the chapter again.
    if (z.three) { if (z.run.over()) { z.won = core.saveShort(progress, z.n, z.three, z.run.score(), z.due); save(); address(afterThree()); } } else if (z.run.over() || z.run.history.length - z.run.score() > FULL - PASS) record(z);
    const sway = $('.sway');
    if (sway) { sway.style.transform = getComputedStyle(sway).transform; sway.getBoundingClientRect(); }
    $('.target').classList.add('shot', hit ? 'hit' : 'miss');
    if (sway) { sway.style.transform = 'none'; GITA.sound('bow', settings); }
    GITA.sound(hit ? 'hit' : 'miss', settings);
    $('#meter').innerHTML = meter();
    if (z.q.kind === 'build') drawBuild();
    reveal(true);
  }
  function reveal(now) {
    const z = quiz, q = z.q, L = settings.lang, v = z.chapter.verses.find((x) => x.v === q.ref);
    if (q.options) markOptions($('.ask'), q, z.picked);
    const right = q.kind === 'build' ? q.line : q.truth ? q.truth[L] : q.options[L][q.answer].replace(/\n/g, ' ');
    const name = words.shloka(v.v), known = q.told && q.told[L];
    // When the meaning is already on the screen, only the shloka's number and the Hindi explanation are added.
    const lesson = known ? `<p>${words.known(name)}</p>` : `<p>${name}: ${v[L]}</p>`;
    const truth = q.truth && z.hit && q.answer === 1 ? ` ${words.truth} ${stop(right)}` : '';
    const good = z.three ? words.right : words.hit, bad = z.three ? words.wrong : words.missed;
    $('#after').innerHTML = `<p class="verdict">${z.hit ? good + truth : `${bad} ${stop(right)}`}</p>${lesson}${L === 'hi' || q.kind === 'unheard' ? '' : `<p lang="hi">${v.hi}</p>`}${z.climbed && !z.run.over() ? `<p class="reached">${words.reached[z.run.stage]}</p>` : ''}<button class="primary" data-act="next-arrow">${z.run.over() ? words.seeResult : z.three ? words.nextQuestion : words.nextArrow}</button>`;
    if (!now) { $('.target').classList.add('shot', 'still', z.hit ? 'hit' : 'miss'); return; }
    announce($('.verdict').textContent);
    const b = $('#after button'); b.focus({ preventScroll: true }); b.scrollIntoView({ block: 'nearest', behavior: calm() ? 'auto' : 'smooth' });
  }
  function nextArrow() {
    const z = quiz;
    if (z.run.over()) { if (z.three) shortResult(); else result(); return; }
    z.q = z.run.next(); z.picked = null; z.line = []; z.climbed = false; question();
  }
  function setLang(k) {
    settings.lang = k; useLang(); store(SETTINGS_KEY, settings); redraw();
    const b = $(`#app [data-lang=${k}]`); if (b && !document.querySelector('dialog[open]')) b.focus({ preventScroll: true });
  }
  // Draws the screen again in the other language, at the same place.
  function redraw() {
    const screen = app.dataset.screen, y = screen === 'map' ? mapPlace() : scrollY;
    if (screen === 'map') mapScreen(y);
    else if (screen === 'chapters') chaptersScreen();
    else if (screen === 'chapter') levelScreen(lastLevel);
    else if (screen === 'read') { const at = reader.position; drawReader(false); reader.position = at; drawControls(); }
    else if (screen === 'quiz') { if (quiz.q) question(); else quizIntro(); }
    else if (screen === 'result') { if (quiz.three) shortResult(true); else result(true); }
    else if (screen === 'certificate') certificateScreen();
    else route();
    window.scrollTo(0, y);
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
  function result(redrawn) {
    const z = quiz, n = z.n, c = chapters[n - 1], score = z.run.score();
    if (!redrawn) z.passed = record(z);
    const tally = `<ol class="climb">${words.stages.map((name, k) => `<li>${name}<span class="pips" role="img" aria-label="${z.run.right[k]} / 5">${[0, 1, 2, 3, 4].map((i) => `<i${i < z.run.right[k] ? ' class="on"' : ''}></i>`).join('')}</span></li>`).join('')}</ol>`;
    const missed = [...new Set(z.run.history.filter((h) => !h.hit).map((h) => h.ref))].sort((a, b) => parseInt(a, 10) - parseInt(b, 10));
    if (!z.passed) {
      show(`${bar(n)}<div class="chapter result card"><div class="chapter-art">${towerPicture(n)}</div><div class="chapter-head"><h1>${words.failed}</h1>
        <p class="score">${words.score(score)} ${words.need}</p></div><div class="chapter-body">${tally}</div></div>`, 'result');
      // The score is seen first, then the pop-up opens.
      if (!redrawn) setTimeout(() => { if (quiz === z && app.dataset.screen === 'result') readAgain(n, score, missed); }, 1600);
      return;
    }
    if (!redrawn) GITA.sound('conch', settings);
    const over = n === 18 && core.isComplete(progress), learn = [`<p lang="en">${c.learn.en}</p>`, `<p lang="hi">${c.learn.hi}</p>`];
    if (settings.lang === 'hi') learn.reverse();
    show(`${bar(n)}${redrawn ? '' : confetti()}<div class="chapter result card"><div class="chapter-art raise">${towerPicture(n)}</div><div class="chapter-head">${stars(score, 'big')}<h1>${words.passed(n)}</h1>
      <p class="score">${words.score(score)}</p></div><div class="chapter-body">${tally}<blockquote>${learn.join('')}</blockquote>${review(n, missed)}
      <div class="actions"><a class="primary" href="${over ? '#/certificate' : n === 18 ? '#/map' : `#/level/${n + 1}`}">${over ? words.getCertificate : n === 18 ? words.backToMap : words.goLevel(n + 1)}</a><a class="secondary if-room" href="#/map">${words.seeMap}</a><button class="text-button" data-act="share-pass">${icon('share')}${words.share}</button></div></div></div>`, 'result');
  }
  const review = (n, refs) => (refs.length ? `<div class="review"><h2>${words.review}</h2><ul>${refs.map((v) => `<li><a href="#/level/${n}/${v}">${words.shloka(v)}</a></li>`).join('')}</ul></div>` : '');

  // Where the player goes after the ten questions: the next shloka, or the level page when the chapter is over.
  const nextAfter = (z) => z.chapter.verses[z.chapter.verses.findIndex((v) => v.v === z.three[core.GROUP - 1]) + 1];
  const afterThree = () => `#/level/${quiz.n}${nextAfter(quiz) ? `/${nextAfter(quiz).v}` : ''}`;
  function shortResult(redrawn) {
    const z = quiz, n = z.n, score = z.run.score(), last = z.three[core.GROUP - 1], next = nextAfter(z);
    const missed = z.three.filter((v) => z.run.history.some((h) => !h.hit && h.ref === v)), low = score < TEN / 2;
    const button = (cls, hash, text) => `<button class="${cls}" data-to="${hash}">${text}</button>`;
    const on = button(low ? 'secondary' : 'primary', next ? afterThree() : `#/quiz/${n}`, next ? words.goOn(next.v) : words.toQuiz);
    const back = missed.length ? button(low ? 'primary' : 'secondary', `#/level/${n}/${z.three[0]}`, words.hearThree) : '';
    const has = (progress.tens[n] || {})[last] >= core.LOTUS_MARK;
    if (z.won && !redrawn) GITA.sound('lamp', settings);
    show(`${bar(n)}<div class="chapter wide small result card"><div class="chapter-art">${scene.lotus(score)}</div><div class="chapter-head"><h1>${words.ten(score)}</h1>
      <p class="score">${z.won ? `${lotusIcon} ${words.lotus}` : low ? words.hearOnce : has ? words.hasLotus : words.noLotus}</p></div>
      <div class="chapter-body">${missed.length < z.three.length ? review(n, missed) : ''}<div class="actions">${low ? back + on : on + back}</div></div></div>`, 'result');
  }

  /* ---------- Read again, after a quiz that is not passed ---------- */
  // Srila Prabhupada's own recorded voice. It plays from Vanipedia's YouTube channel, from the second he starts this sentence to the second he ends it.
  const VOICE = {
    words: 'Bhagavad-gītā is a transcendental literature which one should read very carefully.',
    hindi: 'भगवद्गीता एक दिव्य ग्रंथ है, जिसे बहुत ध्यान से पढ़ना चाहिए।',
    page: 'https://vanipedia.org/wiki/Prabhupada_1079_-_Bhagavad-gita_is_a_Transcendental_Literature_Which_One_Should_Read_Very_Carefully',
    clip: 'https://www.youtube-nocookie.com/embed/wfp14L4Yffc?start=411&end=431&rel=0&playsinline=1',
  };
  const again = document.body.appendChild(document.createElement('dialog'));
  again.id = 'again'; again.setAttribute('aria-labelledby', 'again-title');
  let restart = 0;   // the level that starts again when the pop-up closes
  function readAgain(n, score, missed) {
    // YouTube does not play inside a page opened from a file, so there the link is the way to hear it.
    const player = navigator.onLine && /^https?:$/.test(location.protocol)
      ? `<iframe class="voice" src="${VOICE.clip}&autoplay=${settings.voiceOn ? 1 : 0}" title="${words.voice}" allow="autoplay; encrypted-media; fullscreen" referrerpolicy="strict-origin-when-cross-origin"></iframe>` : '';
    again.innerHTML = `<div><div class="again-text"><h2 id="again-title">${words.again}</h2><p>${words.score(score)} ${words.need}</p>${player}
      <blockquote><p lang="en">“${VOICE.words}”</p>${settings.lang === 'hi' ? `<p>${VOICE.hindi}</p>` : ''}</blockquote>
      <p class="credit">${words.credit} <a href="${VOICE.page}" target="_blank" rel="noopener">${words.hearVanipedia}</a></p>
      <p>${words.missedRefs(listOf(missed))}</p></div>
      <div class="dialog-actions"><button class="primary" data-act="close">${words.fromStart(GITA.content[n].verses[0].v)}</button></div></div>`;
    restart = n;
    closeDialogs();
    again.showModal();
    $('.primary', again).focus({ preventScroll: true });
  }
  const closeDialogs = () => document.querySelectorAll('dialog[open]').forEach((d) => d.close());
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
    show(`<header class="bar no-print"><a href="#/map" class="text-button">${icon('prev')}${words.map}</a><p class="bar-title">${badge()}</p>${settingsButton()}</header>
      <div class="certificate"><div class="cert-art"><svg viewBox="-90 -212 335 216" aria-hidden="true">${scene.chariot()}</svg></div>
      <h1 lang="hi">गीता यात्रा पूर्ण</h1><p>${words.certifies}</p><p class="cert-name" id="cert-name"></p>
      <p>${words.certText(total)}</p>
      <p class="shloka small" lang="sa">यत्र योगेश्वरः कृष्णो यत्र पार्थो धनुर्धरः ।<br>तत्र श्रीर्विजयो भूतिर्ध्रुवा नीतिर्मतिर्मम <span class="red">॥ १८.७८ ॥</span></p>
      <p class="cert-date">${new Date().toLocaleDateString(settings.lang === 'hi' ? 'hi-IN' : 'en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</p></div>
      <div class="cert-form no-print"><label for="name">${words.certName}</label><input id="name" maxlength="60" autocomplete="name"><button class="primary" data-act="print">${words.print}</button><button class="secondary" data-act="share-all">${icon('share')}${words.share}</button></div>`, 'certificate');
    const input = $('#name'), out = $('#cert-name');
    input.value = progress.name; out.textContent = progress.name || words.seeker;
    input.addEventListener('input', () => { progress.name = input.value.trim(); out.textContent = progress.name || words.seeker; save(); });
    return undefined;
  }

  /* ---------- Dialogs ---------- */
  async function openSettings() {
    pause();
    await speech.ready();
    const pickVoice = (lang) => {
      const list = speech.candidates(lang);
      if (!list.length) return lang === 'sa' ? '' : `<p class="hint">${words.noVoiceHelp[lang]}</p>`;
      return `<label class="field"><span>${words.voices[lang]}</span><select data-voice="${lang}" data-chosen="${list.indexOf(speech.voiceFor(lang, settings.voices[lang]))}">${list.map(() => '<option></option>').join('')}</select></label>`;
    };
    const check = (key) => `<label class="check"><input type="checkbox" data-set="${key}"${settings[key] ? ' checked' : ''}><span>${words[key]}</span></label>`;
    const d = $('#settings');
    d.innerHTML = `<h2 id="settings-title" tabindex="-1" autofocus>${words.settings}</h2>
      <label class="field"><span>${words.language}</span><select data-pick-lang><option value="en" lang="en">English</option><option value="hi" lang="hi">हिंदी</option></select></label>
      <label class="field"><span>${words.size}</span><select data-size>${SIZES.map((k, i) => `<option value="${k}">${words.sizes[i]}</option>`).join('')}</select></label>
      ${['voiceOn', 'auto', 'short', 'roman', 'sounds'].map(check).join('')}
      <label class="field"><span>${words.speed}</span><input type="range" min="0.6" max="1.5" step="0.1" data-range="speed" value="${settings.speed}"></label>
      <label class="field"><span>${words.volume}</span><input type="range" min="0" max="1" step="0.05" data-range="volume" value="${settings.volume}"></label>
      ${['sa', 'en', 'hi'].map(pickVoice).join('')}
      <div class="settings-more">${installer ? `<button class="secondary" data-act="install">${words.install}</button>` : ''}<button class="link" data-act="about">${words.about}</button>${preview ? '' : `<button class="danger" data-act="reset">${words.erase}</button>`}</div>
      <div class="dialog-actions"><button class="primary" data-act="close">${words.ok}</button></div>`;
    $('[data-pick-lang]').value = settings.lang; $('[data-size]').value = settings.size;
    d.querySelectorAll('select[data-voice]').forEach((s) => {
      const list = speech.candidates(s.dataset.voice);
      [...s.options].forEach((o, k) => { o.textContent = list[k].name; o.value = list[k].voiceURI; });
      s.selectedIndex = +s.dataset.chosen;
    });
    if (!d.open) d.showModal();
  }
  function openAbout() {
    const d = $('#about'), link = (url, name) => `<a href="${url}" target="_blank" rel="noopener">${name}</a>`;
    d.innerHTML = `<h2 id="about-title" tabindex="-1" autofocus>${words.about}</h2>
      ${words.aboutText(link('https://vedabase.io/en/library/bg/', 'Vedabase'), link(VOICE.page, 'Vanipedia')).map((p) => `<p>${p}</p>`).join('')}
      <div class="dialog-actions"><button class="primary" data-act="close">${words.close}</button></div>`;
    d.showModal();
  }
  document.addEventListener('change', (e) => {
    const t = e.target;
    if ('pickLang' in t.dataset) { setLang(t.value); openSettings().then(() => $('[data-pick-lang]').focus()); return; }
    if ('size' in t.dataset) { settings.size = +t.value; useSize(); store(SETTINGS_KEY, settings); if ($('.welcome')) mapScreen(mapPlace()); return; }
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
    settings: openSettings, about: openAbout, 'share-shloka': shareShloka, 'share-all': () => share(words.shareAll),
    'share-pass': () => { const { n, run } = quiz, c = chapters[n - 1]; share(words.sharePass(n, settings.lang === 'hi' ? c.hindi : c.title, run.score())); },
    close: (b) => b.closest('dialog').close(), retry: () => route(), print: () => window.print(),
    begin: () => { wantsToPlay = true; }, source: toggleSource, play: toggle, prev: () => move(-1), next: () => move(1),
    'first-arrow': nextArrow, 'next-arrow': nextArrow, 'check-line': checkLine, 'clear-line': () => { quiz.line = []; drawBuild(true); },
    'skip-short': () => { progress.asked[quiz.n] = core.readCount(progress, quiz.n); location.replace(`#/level/${quiz.n}/read`); },
    install: (b) => { if (installer) installer.prompt(); installer = null; b.remove(); },
    reset: (b) => {
      if (!resetArmed) { resetArmed = true; b.textContent = words.eraseSure; setTimeout(() => { resetArmed = false; if (b.isConnected) b.textContent = words.erase; }, 5000); return; }
      resetArmed = false; progress = core.emptyProgress(); save(); lastLevel = 0; quiz = null; reader = null; $('#settings').close(); toast(words.erased); go('#/map');
    },
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b) { if (e.target.matches('dialog') && e.target !== again) { const r = e.target.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) e.target.close(); } return; }
    if (b.classList.contains('locked')) { toast(words.isLocked(+b.dataset.level)); return; }
    if (b.dataset.act) ACTIONS[b.dataset.act](b);
    else if (b.dataset.say) start(0, 0, b.dataset.say);
    else if (b.dataset.go) openLamp(+b.dataset.go);
    else if (b.dataset.ten) openShort(reader.n, core.groupAt(reader.verses, +b.dataset.ten));
    else if (b.dataset.to) { wantsToPlay = b.dataset.to.startsWith('#/level/'); goInstead(b.dataset.to); }
    else if (b.dataset.pick) pick(+b.dataset.pick);
    else if (b.dataset.lang) setLang(b.dataset.lang);
    else if (b.dataset.place) place(+b.dataset.place);
    else if (b.dataset.unplace) { quiz.line.splice(+b.dataset.unplace, 1); drawBuild(true); }
  });
  document.addEventListener('keydown', (e) => {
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
    speech.stop(); shownHash = location.hash; restart = 0; clearInterval(waiting);
    closeDialogs();
    if (reader) reader.playing = false;
    const [, page, a, b] = location.hash.split('/'), n = Number(a);
    const valid = Number.isInteger(n) && n >= 1 && n <= 18;
    $('#source').hidden = true; $('#source').textContent = ''; document.body.classList.remove('with-source');
    if (page === 'chapters') return chaptersScreen();
    if (page === 'certificate') return certificateScreen();
    if (valid && (page === 'level' || page === 'quiz')) {
      if (!open(n)) { toast(words.isLocked(n)); return go('#/map'); }
      if (page === 'quiz' && b) return shortScreen(n, b);
      if (page === 'quiz') { if (quizOpen(n)) return quizScreen(n); toast(words.quizClosed); return go(`#/level/${n}`); }
      return b ? readScreen(n, b) : levelScreen(n);
    }
    return mapScreen();
  }
  window.addEventListener('hashchange', () => { if (location.hash !== shownHash) route(); });
  route();
  document.fonts.ready.then(() => { if (cardOver() > 0) mapScreen(mapPlace()); });
})();
