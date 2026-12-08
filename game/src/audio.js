// Golden Hour Strikers — all sound is synthesized with WebAudio.
// No audio files are loaded: whistle, kick thump, crowd cheer and a soft
// crowd bed are built from oscillators and filtered noise at run time.

export function makeSoundBank() {
  const bank = {
    ctx: null,
    muted: false,
    bedNodes: null,
    ensure() {
      if (bank.ctx) {
        if (bank.ctx.state === 'suspended') bank.ctx.resume();
        return bank.ctx;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      bank.ctx = new AC();
      return bank.ctx;
    },
    toggleMute() {
      bank.muted = !bank.muted;
      if (bank.bedNodes) bank.bedNodes.gain.gain.value = bank.muted ? 0 : 0.05;
      return bank.muted;
    },
    // A short burst of shaped noise through a band-pass filter.
    noiseBurst(ctx, when, seconds, filterFreq, peak) {
      const len = Math.max(1, Math.floor(ctx.sampleRate * seconds));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = filterFreq;
      filter.Q.value = 0.8;
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peak, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start(when);
    },
    // A pure tone that slides from one frequency to another.
    tone(ctx, when, seconds, fromHz, toHz, type, peak) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(fromHz, when);
      osc.frequency.exponentialRampToValueAtTime(Math.max(1, toHz), when + seconds);
      const gain = ctx.createGain();
      gain.gain.setValueAtTime(peak, when);
      gain.gain.exponentialRampToValueAtTime(0.001, when + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start(when);
      osc.stop(when + seconds + 0.02);
    },
    kick(power) {
      if (bank.muted) return;
      const ctx = bank.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      bank.tone(ctx, now, 0.12, 160, 55, 'sine', 0.25 + 0.35 * power);
      bank.noiseBurst(ctx, now, 0.06, 900, 0.12);
    },
    whistle(blasts) {
      if (bank.muted) return;
      const ctx = bank.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      for (let i = 0; i < blasts; i++) {
        const t = now + i * 0.28;
        bank.tone(ctx, t, 0.22, 2350, 2250, 'square', 0.06);
        bank.tone(ctx, t, 0.22, 2470, 2380, 'square', 0.04);
      }
    },
    cheer(big) {
      if (bank.muted) return;
      const ctx = bank.ensure();
      if (!ctx) return;
      const now = ctx.currentTime;
      bank.noiseBurst(ctx, now, big ? 2.2 : 1.1, 1100, big ? 0.5 : 0.3);
      bank.noiseBurst(ctx, now + 0.08, big ? 1.8 : 0.9, 700, big ? 0.35 : 0.2);
    },
    // A very quiet looping crowd bed, started once after the first gesture.
    startBed() {
      const ctx = bank.ensure();
      if (!ctx || bank.bedNodes) return;
      const len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = last * 0.94 + white * 0.06; // brown-ish murmur
        data[i] = last * 0.9;
      }
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const gain = ctx.createGain();
      gain.gain.value = bank.muted ? 0 : 0.05;
      src.connect(filter).connect(gain).connect(ctx.destination);
      src.start();
      bank.bedNodes = { src, gain };
    },
  };
  return bank;
}
