// Tiny synthesised shop sounds. Off until the visitor turns them on.
let ctx = null;
let on = false;
export const setSound = (v) => { on = v; if (v) { ctx = ctx || new (window.AudioContext || window.webkitAudioContext)(); ctx.resume(); } };

function tone(freq, to, time, type = 'sine', vol = 0.07) {
  if (!on || !ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.frequency.exponentialRampToValueAtTime(to, t + time);
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(0.0001, t + time);
  o.connect(g).connect(ctx.destination);
  o.start(t); o.stop(t + time);
}
export const play = {
  door: () => { tone(660, 655, 0.5); setTimeout(() => tone(520, 515, 0.7), 180); },
  pick: () => tone(240, 420, 0.14, 'triangle'),
  bag: () => tone(520, 180, 0.2, 'triangle', 0.1),
  scan: () => tone(1250, 1240, 0.09, 'square', 0.03)
};
