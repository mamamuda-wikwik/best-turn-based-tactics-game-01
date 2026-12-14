// Tiny WebAudio synth: every sound is an oscillator, no audio files.
let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function tone(freq, dur, type = 'sine', gain = 0.08, slideTo = null, delay = 0) {
  if (muted) return;
  try {
    if (!ctx) ctx = new (window.AudioContext || window.webkitAudioContext)();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const amp = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(gain, t0);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp).connect(ctx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.02);
  } catch { /* audio is decoration; never break the game for it */ }
}

export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.05),
  move: () => { tone(330, 0.09, 'triangle', 0.05, 440); tone(440, 0.09, 'triangle', 0.04, 550, 0.07); },
  swing: () => tone(900, 0.14, 'sawtooth', 0.035, 180),
  shoot: () => tone(1250, 0.16, 'square', 0.03, 320),
  hit: () => { tone(160, 0.16, 'square', 0.09, 70); tone(90, 0.2, 'sine', 0.12, 45); },
  miss: () => tone(520, 0.18, 'sine', 0.05, 900),
  heal: () => { tone(523, 0.16, 'sine', 0.06); tone(784, 0.22, 'sine', 0.06, null, 0.1); },
  shield: () => tone(392, 0.25, 'triangle', 0.07, 587),
  burn: () => tone(220, 0.3, 'sawtooth', 0.04, 110),
  down: () => tone(300, 0.5, 'triangle', 0.09, 60),
  turn: () => tone(494, 0.1, 'triangle', 0.05),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.32, 'triangle', 0.07, null, i * 0.13)),
  lose: () => [392, 330, 262, 196].forEach((f, i) => tone(f, 0.36, 'triangle', 0.07, null, i * 0.15)),
};
