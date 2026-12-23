// Tous les sons sont synthétisés : bêlements, bruitages et petite musique qui suit l'heure.
let ctx, maitre, busSon, busMus, bruit; const R = { son: true, musique: true };
export function reveiller() {
  if (!ctx) { try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { return null; }
    maitre = ctx.createDynamicsCompressor(); maitre.connect(ctx.destination); busSon = ctx.createGain(); busMus = ctx.createGain(); busSon.gain.value = R.son ? 0.9 : 0; busMus.gain.value = R.musique ? 0.32 : 0; busSon.connect(maitre);
    const d = ctx.createDelay(1), g = ctx.createGain(), f = ctx.createBiquadFilter(); d.delayTime.value = 0.34; g.gain.value = 0.32; f.type = 'lowpass'; f.frequency.value = 2200; busMus.connect(maitre); busMus.connect(d); d.connect(f); f.connect(g); g.connect(d); g.connect(maitre);
    bruit = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate); const a = bruit.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  if (ctx.state === 'suspended') ctx.resume().catch(() => {}); return ctx;
}
export const contexte = () => ctx; export const sortie = () => busSon;
export function regler(o) { Object.assign(R, o); if (!ctx) return; busSon.gain.setTargetAtTime(R.son ? 0.9 : 0, ctx.currentTime, 0.05); busMus.gain.setTargetAtTime(R.musique ? 0.32 : 0, ctx.currentTime, 0.2); }
export function pause(p) { if (ctx) (p ? ctx.suspend() : ctx.resume()).catch(() => {}); }
const env = (g, t, a, d, v) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function ton(f, d, v = 0.2, type = 'sine', t0 = 0, f2 = null, bus = busSon) { const t = ctx.currentTime + t0, o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, 0.006, d, v); o.connect(g); g.connect(bus); o.start(t); o.stop(t + d + 0.05); }
function souffle(d, v, f, q = 1, type = 'bandpass', t0 = 0, f2 = null) { const t = ctx.currentTime + t0, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = bruit; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); b.Q.value = q; env(g, t, 0.01, d, v); s.connect(b); b.connect(g); g.connect(busSon); s.start(t, Math.random() * 0.4); s.stop(t + d + 0.05); }

// Le bêlement : une voix en dents de scie, des formants de « ê », et le chevrotement typique.
export function bele({ h = 1, d = 0.75, v = 0.34, tenu = false, t0 = 0 } = {}) {
  if (!ctx) return; const t = ctx.currentTime + t0, f0 = 335 * h, o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), tr = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), l2 = ctx.createGain();
  o.type = 'sawtooth'; o2.type = 'square'; for (const [x, k] of [[o, 1], [o2, 0.5]]) { x.frequency.setValueAtTime(f0 * 0.82 * k, t); x.frequency.linearRampToValueAtTime(f0 * 1.06 * k, t + 0.09); if (!tenu) x.frequency.linearRampToValueAtTime(f0 * 0.86 * k, t + d); else x.frequency.linearRampToValueAtTime(f0 * k, t + 0.14); }
  l.frequency.setValueAtTime(7.4, t); l.frequency.linearRampToValueAtTime(9.6, t + d); lg.gain.value = 0.42; l2.gain.value = f0 * 0.035; tr.gain.value = 0.58; l.connect(lg); lg.connect(tr.gain); l.connect(l2); l2.connect(o.frequency);
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.06); g.gain.setValueAtTime(v, t + d * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, t + d); const m = ctx.createGain(), k2 = ctx.createGain(); k2.gain.value = 0.25; o.connect(m); o2.connect(k2); k2.connect(m);
  for (const [f, q, a] of [[620 * Math.sqrt(h), 5, 1], [1750 * Math.sqrt(h), 8, 0.6], [2700, 9, 0.28]]) { const b = ctx.createBiquadFilter(), bg = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; bg.gain.value = a * 1.7; m.connect(b); b.connect(bg); bg.connect(tr); } tr.connect(g); g.connect(busSon); for (const x of [o, o2, l]) { x.start(t); x.stop(t + d + 0.05); }
}
const S = {
  tap: () => ton(520, 0.07, 0.1, 'triangle', 0, 700), ouvre: () => { ton(420, 0.09, 0.09, 'triangle'); ton(630, 0.12, 0.09, 'triangle', 0.05); }, ferme: () => ton(480, 0.1, 0.08, 'triangle', 0, 330), non: () => { ton(240, 0.12, 0.12, 'triangle'); ton(190, 0.18, 0.12, 'triangle', 0.1); },
  grelot: () => { ton(2100, 0.35, 0.09); ton(3170, 0.28, 0.06, 'sine', 0.02); ton(2640, 0.3, 0.05, 'sine', 0.07); }, piece: () => { ton(1320, 0.1, 0.12, 'triangle'); ton(1980, 0.25, 0.12, 'triangle', 0.07); },
  croque: () => { for (let i = 0; i < 5; i++) souffle(0.06, 0.28, 1500 + Math.random() * 1200, 1.4, 'bandpass', 0.1 + i * 0.24); }, boit: () => { for (let i = 0; i < 8; i++) ton(300 + Math.random() * 160, 0.07, 0.1, 'sine', 0.35 + i * 0.28, 620); },
  caresse: () => souffle(0.13, 0.035, 900, 0.6), brosse: () => souffle(0.1, 0.09, 2600, 0.9), eau: () => souffle(0.22, 0.1, 3400, 0.5), mousse: () => ton(500 + Math.random() * 500, 0.06, 0.05, 'sine', 0, 1100), serviette: () => souffle(0.16, 0.09, 1100, 0.6), secoue: () => { for (let i = 0; i < 9; i++) souffle(0.07, 0.16, 1500, 0.8, 'bandpass', i * 0.1); },
  tonte: () => { ton(118, 0.1, 0.05, 'sawtooth'); souffle(0.1, 0.06, 4200, 2); }, lime: () => souffle(0.14, 0.12, 3200, 3), saut: () => ton(330, 0.18, 0.13, 'triangle', 0, 720), pose: () => souffle(0.09, 0.2, 260, 1, 'lowpass'), choc: () => { ton(160, 0.25, 0.25, 'triangle', 0, 60); souffle(0.2, 0.2, 600, 0.8); },
  eternue: () => { souffle(0.35, 0.1, 900, 0.8, 'bandpass', 0.1, 2400); souffle(0.22, 0.4, 2200, 0.7, 'bandpass', 0.58, 700); }, coeur: () => { ton(62, 0.13, 0.5, 'sine', 0, 44); ton(54, 0.15, 0.36, 'sine', 0.2, 38); }, bip: () => ton(1500, 0.12, 0.12), balle: () => ton(210, 0.12, 0.2, 'sine', 0, 130), jete: () => souffle(0.22, 0.09, 700, 0.9, 'bandpass', 0, 1800),
  niveau: () => [523, 659, 784, 1047, 1319].forEach((f, i) => { ton(f, 0.5, 0.13, 'triangle', i * 0.09); ton(f * 2, 0.4, 0.04, 'sine', i * 0.09); }), succes: () => [659, 784, 1047].forEach((f, i) => ton(f, 0.35, 0.12, 'triangle', i * 0.08)), perdu: () => [440, 370, 294].forEach((f, i) => ton(f, 0.35, 0.12, 'triangle', i * 0.14)), maille: () => { ton(1900, 0.04, 0.06, 'triangle'); ton(2500, 0.05, 0.05, 'triangle', 0.04); }, rouet: () => ton(130 + Math.random() * 30, 0.12, 0.05, 'triangle'),
  photo: () => { souffle(0.05, 0.35, 3800, 1); souffle(0.07, 0.3, 2400, 1, 'bandpass', 0.09); }, terre: () => souffle(0.16, 0.22, 420, 0.8, 'lowpass'), ronfle: () => { souffle(0.9, 0.045, 260, 1.2, 'lowpass', 0, 420); souffle(1.0, 0.03, 420, 1, 'lowpass', 1.1, 220); }, tonnerre: () => { souffle(1.5, 0.5, 160, 0.5, 'lowpass', 0.25, 60); }, cot: () => { for (let i = 0; i < 3; i++) ton(640 + i * 30, 0.07, 0.11, 'sawtooth', i * 0.13, 460); ton(560, 0.28, 0.13, 'sawtooth', 0.42, 900); }, ouaf: () => { ton(420, 0.1, 0.16, 'sawtooth', 0, 210); souffle(0.08, 0.12, 900, 1); }, baille: () => ton(430, 1.1, 0.07, 'triangle', 0.3, 210),
};
let der = {}; export function son(n, delai = 0) { if (!ctx || !R.son || ctx.state !== 'running') return; const t = performance.now(); if (delai && t - (der[n] ?? 0) < delai) return; der[n] = t; S[n]?.(); }

/* ---------- Musique : boîte à musique générative ---------- */
const ACC = { jour: [[0, 4, 7, 11], [5, 9, 12, 16], [-3, 0, 4, 7], [7, 11, 14, 17]], soir: [[-3, 0, 4, 7], [5, 9, 12, 16], [0, 4, 7, 11], [-5, -1, 2, 7]], nuit: [[0, 7, 11, 14], [-3, 4, 7, 12]], jeu: [[0, 4, 7, 12], [7, 11, 14, 19], [9, 12, 16, 21], [5, 9, 12, 17]] };
const M = { mode: 'jour', t: 0, pas: 0 }; export const ambiance = (m) => { M.mode = m; };
const hz = (n) => 261.63 * Math.pow(2, n / 12);
function note(f, t, v, d) { const o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), g2 = ctx.createGain(); o.type = 'sine'; o2.type = 'sine'; o.frequency.value = f; o2.frequency.value = f * 4.01; env(g, t, 0.004, d, v); env(g2, t, 0.002, d * 0.18, v * 0.32); o.connect(g); o2.connect(g2); g.connect(busMus); g2.connect(busMus); for (const x of [o, o2]) { x.start(t); x.stop(t + d + 0.1); } }
export function musique() {
  if (!ctx || ctx.state !== 'running' || !R.musique) return; const now = ctx.currentTime; if (M.t < now - 1) M.t = now + 0.1; const tp = { jour: 0.29, soir: 0.36, nuit: 0.52, jeu: 0.19 }[M.mode];
  while (M.t < now + 0.6) { const A = ACC[M.mode], a = A[Math.floor(M.pas / 8) % A.length], k = M.pas % 8; if (k === 0) { note(hz(a[0] - 12), M.t, 0.5, 2.4); note(hz(a[2] - 12), M.t + 0.02, 0.2, 2.2); } const p = { jour: 0.55, soir: 0.45, nuit: 0.24, jeu: 0.72 }[M.mode]; if (k === 0 || Math.random() < p) { const n = a[Math.floor(Math.random() * a.length)] + (Math.random() < 0.35 ? 12 : 0); note(hz(n + 12), M.t, 0.26 + Math.random() * 0.12, 1.3); } M.t += tp; M.pas++; }
}
