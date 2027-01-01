/* Small synthesised sounds: a bell for a lamp, a bowstring, a hit, a miss, and a conch. No audio files. */
(function () {
  'use strict';
  let ctx = null;
  let volume = 0.5;
  function context() {
    if (!ctx) { const A = window.AudioContext || window.webkitAudioContext; if (!A) return null; ctx = new A(); }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function tone(freq, { type = 'sine', at = 0, attack = 0.005, length = 0.6, gain = 0.2, glide = 0 }) {
    const c = ctx; const t = c.currentTime + at;
    const o = c.createOscillator(); const g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain * volume), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + length + 0.05);
  }
  const SOUNDS = {
    lamp() { [[880, .16], [1770, .07], [2640, .035]].forEach(([f, g]) => tone(f, { length: 1.1, gain: g })); },
    bow() { tone(210, { type: 'triangle', length: .22, gain: .3, glide: 90 }); },
    hit() { [[660, .16, .28], [990, .12, .34]].forEach(([f, g, at]) => tone(f, { at, length: .8, gain: g })); },
    miss() { tone(150, { at: .28, type: 'triangle', length: .3, gain: .25, glide: 80 }); },
    conch() { [[233, .2], [466, .09], [699, .04]].forEach(([f, g]) => tone(f, { type: 'triangle', attack: .5, length: 2.8, gain: g })); },
  };
  GITA.sound = (name, settings) => {
    if (!settings.sounds || !settings.volume) return;
    volume = settings.volume;
    try { if (context()) SOUNDS[name](); } catch (e) { /* sound is optional */ }
  };
})();
