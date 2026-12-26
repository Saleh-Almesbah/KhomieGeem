/* Synthesised sound effects. No audio files. */
(function () {
  "use strict";
  const MUTE_KEY = "khomiegeem.muted";
  const VOLUME = 0.22;
  let ctx = null, out = null;
  let muted = false;
  try { muted = localStorage.getItem(MUTE_KEY) === "1"; } catch (e) { /* storage blocked */ }

  // Browsers only allow audio after a tap, so the context is made on first use.
  function ready() {
    if (muted) return false;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      out = ctx.createGain();
      out.gain.value = VOLUME;
      out.connect(ctx.destination);
    }
    if (ctx.state !== "running") ctx.resume();
    return true;
  }

  function tone(freq, start, length, opts) {
    const o = Object.assign({ type: "triangle", gain: 1, to: null }, opts);
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type;
    osc.frequency.setValueAtTime(freq, t);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(o.gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + length + 0.02);
  }

  function swoosh() {
    const length = 0.38, t = ctx.currentTime;
    const buf = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * length), ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    src.buffer = buf;
    f.type = "bandpass"; f.Q.value = 1.4;
    f.frequency.setValueAtTime(350, t);
    f.frequency.exponentialRampToValueAtTime(3200, t + length);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.8, t + length * 0.5);
    g.gain.exponentialRampToValueAtTime(0.0001, t + length);
    src.connect(f).connect(g).connect(out);
    src.start(t);
  }

  const sounds = {
    select() { tone(520, 0, 0.07, { type: "square", gain: 0.25 }); tone(780, 0.05, 0.1, { gain: 0.6 }); },
    reveal() { swoosh(); },
    correct() { tone(784, 0, 0.18); tone(1175, 0.11, 0.42); },
    wrong() { tone(170, 0, 0.2, { type: "sawtooth", gain: 0.4 }); tone(125, 0.18, 0.34, { type: "sawtooth", gain: 0.4 }); },
    steal() { [392, 466, 587, 932].forEach((f, i) => tone(f, i * 0.075, i === 3 ? 0.4 : 0.12, { type: "square", gain: 0.28 })); },
    win() {
      [[523, 0], [523, 0.14], [523, 0.28], [698, 0.42], [659, 0.7], [698, 0.84], [880, 1.0]]
        .forEach(([f, t], i) => tone(f, t, i === 6 ? 0.9 : 0.22));
      [349, 523, 698].forEach((f) => tone(f, 1.0, 0.9, { gain: 0.35 }));
    }
  };

  window.Sfx = {
    play(name) { if (ready()) sounds[name](); },
    isMuted() { return muted; },
    toggle() {
      muted = !muted;
      try { localStorage.setItem(MUTE_KEY, muted ? "1" : "0"); } catch (e) { /* storage blocked */ }
      if (!muted) this.play("select");
      return muted;
    }
  };
})();
