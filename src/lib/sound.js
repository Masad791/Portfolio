// Interface sounds and optional music, all made in the browser (no audio files).
// Effects are small dry objects (wood, paper, felt), never beeps or notes. Music is a few soft notes and a lot of silence.
// Effects are on by default, music is opt-in. Browsers allow no audio before the first click or key press.
import { useSyncExternalStore } from 'react';

const hz = (midi) => 440 * 2 ** ((midi - 69) / 12);
// One low note, then the notes that may answer it.
const PHRASES = [
  [38, 57, 61, 66, 69], // D, open and bright
  [35, 54, 57, 62, 69], // B minor
  [31, 55, 59, 66, 69], // G
  [38, 57, 64, 66, 73], // D with a ninth
];
const PHRASE = 11; // seconds
const INK = '.spiral-btn, .project-link-btn, .cta-send button'; // buttons with the ink fill

const read = (k, fallback) => { try { return localStorage.getItem(k) ?? fallback; } catch { return fallback; } };
const save = (k, v) => { try { localStorage.setItem(k, v); } catch { /* private mode */ } };
const vary = (v, by) => v * (1 + (Math.random() * 2 - 1) * by);

export function createSound(ctx = null) {
  let fx, music, kit, timer, nextPhrase = 0, phrase = 0, lastHover = 0, lastMove = 0;
  let state = { effects: read('sound-effects', '1') === '1', music: read('sound-music', '0') === '1' };
  const subs = new Set();
  const set = (patch) => { state = { ...state, ...patch }; subs.forEach((f) => f()); };

  function buffer(seconds, fill) {
    const b = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
    fill(b.getChannelData(0), ctx.sampleRate);
    return b;
  }
  // A struck object: a few unrelated tones that die at once, plus the scrape of contact.
  const knock = (modes, contact, tone, amount) => buffer(0.25, (d, sr) => {
    let low = 0, peak = 0;
    for (let i = 0; i < d.length; i++) {
      const t = i / sr;
      low += (Math.random() * 2 - 1 - low) * tone;
      let v = low * amount * Math.exp(-t / contact);
      for (const [f, decay, gain] of modes) v += Math.sin(6.2832 * f * t) * gain * Math.exp(-t / decay);
      d[i] = v * Math.min(1, t / 0.0012);
      peak = Math.max(peak, Math.abs(d[i]));
    }
    for (let i = 0; i < d.length; i++) d[i] /= peak;
  });
  // A sheet sliding: soft low noise that swells and settles.
  const sheet = () => buffer(0.34, (d, sr) => {
    let a = 0, b = 0, c = 0, peak = 0;
    for (let i = 0; i < d.length; i++) {
      const x = i / d.length, k = 0.05 + 0.11 * Math.sin(Math.PI * x);
      a += (Math.random() * 2 - 1 - a) * k; b += (a - b) * k; c += (b - c) * 0.012;
      d[i] = (b - c) * Math.sin(Math.PI * x ** 0.7) ** 2;
      peak = Math.max(peak, Math.abs(d[i]));
    }
    for (let i = 0; i < d.length; i++) d[i] /= peak;
  });

  function graph() {
    if (fx) return;
    const limit = ctx.createDynamicsCompressor(); limit.threshold.value = -12; limit.ratio.value = 6;
    limit.connect(ctx.destination);
    fx = ctx.createGain(); fx.gain.value = 0.8; fx.connect(limit);
    music = ctx.createGain(); music.gain.value = 0; music.connect(limit);
    // A dark, quiet hall for the music; the effects stay almost dry.
    const hall = ctx.createConvolver();
    const n = Math.ceil(ctx.sampleRate * 3.6), ir = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch); let low = 0;
      for (let i = 0; i < n; i++) { const x = i / n; low += (Math.random() * 2 - 1 - low) * (0.22 * (1 - x) + 0.03); d[i] = low * (1 - x) ** 3.2; }
    }
    hall.buffer = ir;
    const send = ctx.createGain(); send.gain.value = 0.5; music.connect(send).connect(hall).connect(limit);
    const room = ctx.createGain(); room.gain.value = 0.05; fx.connect(room).connect(hall);
    const many = (f) => [0, 1, 2].map(f);
    kit = {
      tick: many(() => knock([[vary(980, 0.05), 0.009, 0.5], [vary(1730, 0.05), 0.006, 0.28], [2610, 0.003, 0.12]], 0.003, 0.35, 0.5)),
      press: many(() => knock([[vary(96, 0.04), 0.045, 1], [vary(187, 0.04), 0.028, 0.75], [430, 0.013, 0.4]], 0.006, 0.2, 0.5)),
      sheet: many(sheet),
    };
  }

  function play(name, gain, { at = 0, rate = 1, pan = 0 } = {}) {
    const s = ctx.createBufferSource(), g = ctx.createGain(), p = ctx.createStereoPanner(), set3 = kit[name];
    s.buffer = set3[(Math.random() * set3.length) | 0];
    s.playbackRate.value = vary(rate, 0.05); g.gain.value = vary(gain, 0.12); p.pan.value = pan;
    s.connect(g).connect(p).connect(fx); s.start(ctx.currentTime + at);
  }
  const sounds = {
    hover: () => play('tick', 0.07),
    // The ink fill: a few grains that thin out as the dots spread.
    ink: () => { for (let i = 0; i < 8; i++) play('tick', 0.06 * (1 - i / 10), { at: 0.045 * i ** 1.15 + Math.random() * 0.012, rate: 1.25 - i * 0.05, pan: -0.3 + i * 0.09 }); },
    press: () => play('press', 0.34),
    project: () => play('sheet', 0.17, { rate: 0.62 }), // a heavy page turned slowly
    open: () => { play('sheet', 0.16); play('press', 0.13, { at: 0.24, rate: 1.15 }); },
    close: () => { play('sheet', 0.13, { rate: 1.25 }); play('press', 0.16, { at: 0.18, rate: 0.95 }); },
  };

  // A felt-soft tone: nearly a pure sine, the upper partials gone within the first second.
  function tone(freq, gain, t, length, pan = 0) {
    const g = ctx.createGain(), p = ctx.createStereoPanner(); p.pan.value = pan; g.connect(p).connect(music);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(gain, t + 0.03); g.gain.setTargetAtTime(0, t + 0.03, length / 4);
    [[1, 1, length / 4], [2.001, 0.16, length / 12], [3.003, 0.05, length / 30]].forEach(([k, a, decay]) => {
      const o = ctx.createOscillator(), h = ctx.createGain();
      o.frequency.value = freq * k; h.gain.setValueAtTime(a, t); h.gain.setTargetAtTime(0, t, decay * 2);
      o.connect(h).connect(g); o.start(t); o.stop(t + length + 0.5);
    });
  }
  // One low note, two or three answers, then nothing until the next phrase.
  function schedulePhrase(t, n) {
    const [low, ...notes] = PHRASES[n % PHRASES.length];
    tone(hz(low + 12), 0.15, t, 8);
    let at = 1.6 + Math.random() * 0.8, last = -1;
    for (let i = 0, count = Math.random() < 0.45 ? 3 : 2; i < count; i++) {
      let k; do k = (Math.random() * notes.length) | 0; while (k === last);
      last = k;
      tone(hz(notes[k]), 0.1 - i * 0.015, t + at, 6, (k - 1.5) * 0.2);
      at += 1.5 + Math.random() * 1.5;
    }
  }
  function startMusic() {
    if (timer) return;
    nextPhrase = Math.max(nextPhrase, ctx.currentTime + 0.15);
    const g = music.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0.8, ctx.currentTime, 0.5);
    const run = () => { if (nextPhrase < ctx.currentTime) nextPhrase = ctx.currentTime + 0.1; while (nextPhrase < ctx.currentTime + 1.5) { schedulePhrase(nextPhrase, phrase++); nextPhrase += PHRASE; } };
    run(); timer = setInterval(run, 500);
  }
  function stopMusic() {
    clearInterval(timer); timer = 0;
    if (music) { const g = music.gain; g.cancelScheduledValues(ctx.currentTime); g.setTargetAtTime(0, ctx.currentTime, 0.25); }
  }

  function unlock() {
    if (!state.effects && !state.music) return;
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    graph();
    if (ctx.state === 'suspended' && !document.hidden) ctx.resume();
    if (state.music) startMusic();
  }
  const ready = () => fx && state.effects && ctx.state === 'running';

  const api = {
    subscribe: (f) => { subs.add(f); return () => subs.delete(f); },
    get: () => state,
    setEffects(v) { save('sound-effects', v ? '1' : '0'); set({ effects: v }); if (v) unlock(); },
    setMusic(v) { save('sound-music', v ? '1' : '0'); set({ music: v }); if (v) unlock(); else stopMusic(); },
    project() { if (ready()) sounds.project(); },
    open() { if (ready()) sounds.open(); },
    close() { if (ready()) sounds.close(); },
    // Every link and button on the page gets a hover tick and a soft press.
    bind(root, selector = 'a,button') {
      root.addEventListener('pointermove', () => { lastMove = performance.now(); }, { passive: true });
      root.addEventListener('pointerover', (e) => {
        if (e.pointerType !== 'mouse' || !ready()) return;
        const el = e.target.closest?.(selector), now = performance.now();
        // Tiles also drift under a resting cursor; only a real mouse move should make a sound.
        if (!el || el.contains(e.relatedTarget) || now - lastMove > 80 || now - lastHover < 60) return;
        lastHover = now;
        if (el.matches(INK)) sounds.ink(); else sounds.hover();
      });
      root.addEventListener('pointerdown', (e) => { if (e.target.closest?.(selector) && ready()) sounds.press(); });
      ['pointerup', 'keydown'].forEach((n) => root.addEventListener(n, unlock));
      // Never play into a hidden tab.
      root.addEventListener('visibilitychange', () => { if (!ctx) return; if (document.hidden) ctx.suspend(); else unlock(); });
    },
    // For an OfflineAudioContext: one named effect, or a number of music phrases.
    renderForTest(what) {
      graph();
      if (typeof what === 'string') sounds[what]();
      else { music.gain.value = 0.8; for (let i = 0; i < what; i++) schedulePhrase(0.05 + i * PHRASE, i); }
    },
  };
  return api;
}

export const sound = createSound();
export const useSound = () => useSyncExternalStore(sound.subscribe, sound.get);
