// audio.js — tiny synthesized sounds, no files. A soft pop for a find,
// a low buzz for a miss, a little arpeggio for clearing a picture.

let ctx = null;
export let muted = false;
export function toggleMute() { muted = !muted; return muted; }

function tone(freq, at, dur, type, gain) {
  if (muted) return;
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const t = ctx.currentTime + at;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = type || 'sine'; osc.frequency.value = freq;
    g.gain.setValueAtTime(gain || 0.12, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    osc.connect(g).connect(ctx.destination);
    osc.start(t); osc.stop(t + dur);
  } catch (e) { /* sound is a garnish, never a blocker */ }
}

export const sfx = {
  found(streak) { tone(660 + Math.min(streak, 8) * 60, 0, 0.16, 'sine', 0.14);
                  tone(990 + Math.min(streak, 8) * 60, 0.07, 0.2, 'sine', 0.1); },
  miss() { tone(160, 0, 0.22, 'square', 0.05); },
  hint() { tone(880, 0, 0.14, 'triangle', 0.1); tone(1174, 0.1, 0.18, 'triangle', 0.1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle', 0.13)); },
  lose() { [392, 330, 262].forEach((f, i) => tone(f, i * 0.16, 0.3, 'triangle', 0.11)); },
  click() { tone(520, 0, 0.06, 'sine', 0.06); },
};
