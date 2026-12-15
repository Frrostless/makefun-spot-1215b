// Tiny WebAudio chimes, synthesized live: no audio files, no network.
let ctx = null;
function ac() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; } }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function tone(freq, at, dur, type = 'sine', gain = 0.12) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.value = freq;
  g.gain.setValueAtTime(gain, c.currentTime + at);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + at + dur);
  o.connect(g).connect(c.destination);
  o.start(c.currentTime + at); o.stop(c.currentTime + at + dur + 0.02);
}
export const sfx = {
  find(combo = 1) { const base = 620 + Math.min(combo, 10) * 45; tone(base, 0, 0.16); tone(base * 1.5, 0.07, 0.22); },
  bot() { tone(300, 0, 0.14, 'square', 0.05); tone(240, 0.08, 0.16, 'square', 0.05); },
  wrong() { tone(160, 0, 0.22, 'sawtooth', 0.07); },
  hint() { tone(880, 0, 0.12); tone(1174, 0.1, 0.18); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.32)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle')); },
  click() { tone(440, 0, 0.06, 'triangle', 0.05); },
};
