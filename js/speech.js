/* Reads text aloud with the voices built into the browser. If a language has no voice, the same
   text is paced silently, so the game never stops working. */
(function () {
  'use strict';
  const synth = window.speechSynthesis;
  const PREFER = { sa: ['sa', 'hi', 'mr', 'ne'], hi: ['hi'], en: ['en-IN', 'en-GB', 'en-US', 'en'] };
  const BASE_RATE = { sa: 0.78, hi: 0.95, en: 0.95 };
  const broken = new Set();   // voices that failed in the last minute
  let voices = [];
  let run = 0;            // goes up on every start or stop, so late events from an old reading are ignored
  let timer = 0;
  let current = null;     // keeps the utterance alive: Chrome drops its events if it is garbage collected

  const norm = (v) => v.lang.replace('_', '-');
  function loadVoices() { if (synth) voices = synth.getVoices(); }
  loadVoices();
  if (synth && synth.addEventListener) synth.addEventListener('voiceschanged', loadVoices);

  function candidates(lang) {
    const out = [];
    for (const want of PREFER[lang]) for (const v of voices) if (norm(v).toLowerCase().startsWith(want.toLowerCase()) && !out.includes(v)) out.push(v);
    return out;
  }
  function voiceFor(lang, chosen) {
    const list = candidates(lang);
    return list.find((v) => v.voiceURI === chosen) || list[0] || null;
  }
  function ready() {
    loadVoices();
    if (!synth || voices.length) return Promise.resolve();
    return new Promise((done) => {
      const end = Date.now() + 1500;
      (function wait() { loadVoices(); if (voices.length || Date.now() > end) done(); else setTimeout(wait, 100); })();
    });
  }
  const readingTime = (text, rate) => (900 + text.length * 72) / rate;

  function stop() {
    run++;
    clearTimeout(timer);
    current = null;
    if (synth) synth.cancel();
  }

  /* segments: [{step, lang, chunks}]; from: {segment, chunk} to resume at.
     on.segment(step), on.position({segment, chunk}), on.silent(lang), on.end() */
  async function play(segments, from, settings, on) {
    stop();
    const me = run;
    await ready();
    if (me !== run) return;
    const told = new Set();

    function piece(si, ci) {
      if (me !== run) return;
      if (si >= segments.length) { on.end(); return; }
      const seg = segments[si];
      if (ci >= seg.chunks.length) { timer = setTimeout(() => piece(si + 1, 0), 380); return; }
      if (ci === 0 || (si === from.segment && ci === from.chunk)) on.segment(seg.step);
      on.position({ segment: si, chunk: ci });

      const text = seg.chunks[ci];
      const rate = BASE_RATE[seg.lang] * settings.speed;
      let finished = false;
      const next = () => {
        if (finished || me !== run) return;
        finished = true;
        clearTimeout(timer);
        timer = setTimeout(() => piece(si, ci + 1), seg.lang === 'sa' ? 260 : 90);
      };
      const silently = () => {
        if (!told.has(seg.lang)) { told.add(seg.lang); on.silent(seg.lang); }
        clearTimeout(timer);
        timer = setTimeout(next, readingTime(text, settings.speed));
      };

      if (!settings.voiceOn) { clearTimeout(timer); timer = setTimeout(next, readingTime(text, settings.speed)); return; }
      const first = voiceFor(seg.lang, settings.voices[seg.lang]);
      const queue = [first, ...candidates(seg.lang)].filter((v, i, all) => v && all.indexOf(v) === i && !broken.has(v.voiceURI)).slice(0, 3);

      // Online voices can fail without a connection, so try another voice before going silent.
      (function attempt() {
        if (me !== run || finished) return;
        const voice = queue.shift();
        if (!voice) { silently(); return; }
        const u = current = new SpeechSynthesisUtterance(text);
        u.voice = voice; u.lang = norm(voice); u.rate = rate; u.volume = settings.volume;
        let started = false, over = false;
        const fail = () => { if (over || me !== run) return; over = true; clearTimeout(timer); broken.add(voice.voiceURI); setTimeout(() => broken.delete(voice.voiceURI), 60000); attempt(); };
        u.onstart = () => { started = true; };
        u.onend = () => { if (!over) { over = true; next(); } };
        u.onerror = fail;
        synth.speak(u);
        // Some browsers never report the end of an utterance. Do not wait for it forever.
        timer = setTimeout(() => {
          if (over || me !== run) return;
          if (started) { over = true; synth.cancel(); next(); } else { synth.cancel(); fail(); }
        }, 5000 + readingTime(text, rate) * 2.5);
      })();
    }
    piece(from.segment, from.chunk);
  }

  GITA.speech = { play, stop, ready, candidates, voiceFor, supported: !!synth };
})();
