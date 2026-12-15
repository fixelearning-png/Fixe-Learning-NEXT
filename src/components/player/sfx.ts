// Efeitos sonoros curtos gerados no navegador (sem ficheiros): certo, errado e actividade concluída.
let ctx: AudioContext | null = null;
function ac() {
  if (typeof window === 'undefined') return null;
  try { ctx ??= new (window.AudioContext || (window as any).webkitAudioContext)(); if (ctx.state === 'suspended') ctx.resume(); return ctx; } catch { return null; }
}
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', vol = 0.18) {
  const c = ac(); if (!c) return;
  const o = c.createOscillator(); const g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, c.currentTime + start);
  g.gain.setValueAtTime(0.0001, c.currentTime + start);
  g.gain.exponentialRampToValueAtTime(vol, c.currentTime + start + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
  o.connect(g).connect(c.destination); o.start(c.currentTime + start); o.stop(c.currentTime + start + dur + 0.05);
}
export const sfx = {
  correct() { tone(660, 0, 0.14, 'triangle'); tone(880, 0.11, 0.22, 'triangle'); },
  wrong() { tone(220, 0, 0.18, 'square', 0.08); tone(165, 0.16, 0.3, 'square', 0.08); },
  done() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.09, 0.25, 'triangle', 0.15)); },
};
