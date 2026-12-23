// « Parle-lui » : elle répète ta voix, en plus aigu et en chevrotant. Rien n'est enregistré ni envoyé.
import { reveiller, sortie } from './audio.js';
export class Voix {
  async ecouter({ niveau, fin, max = 6000 }) {
    const ctx = reveiller(); if (!navigator.mediaDevices?.getUserMedia) throw new Error('indisponible');
    const flux = this.flux = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } }); const src = ctx.createMediaStreamSource(flux), an = ctx.createAnalyser(); an.fftSize = 1024; src.connect(an);
    const morceaux = [], rec = this.rec = new MediaRecorder(flux); rec.ondataavailable = (e) => e.data.size && morceaux.push(e.data); const buf = new Float32Array(an.fftSize); let parle = false, silence = 0, t0 = performance.now();
    rec.start(); const id = setInterval(() => { an.getFloatTimeDomainData(buf); let s = 0; for (const x of buf) s += x * x; const v = Math.sqrt(s / buf.length); niveau?.(v); const t = performance.now(); if (v > 0.02) { parle = true; silence = t; } if ((parle && t - silence > 850) || t - t0 > max) this.arreter(); }, 60);
    rec.onstop = async () => { clearInterval(id); flux.getTracks().forEach((x) => x.stop()); src.disconnect(); this.rec = null; if (!parle) return fin(null); try { fin(await ctx.decodeAudioData(await new Blob(morceaux, { type: rec.mimeType }).arrayBuffer())); } catch { fin(null); } };
  }
  arreter() { if (this.rec?.state === 'recording') this.rec.stop(); }
  repeter(b, { niveau, fin, aigu = 1.42 }) {
    const ctx = reveiller(), a = b.getChannelData(0); let i0 = 0, i1 = a.length - 1; while (i0 < i1 && Math.abs(a[i0]) < 0.03) i0++; while (i1 > i0 && Math.abs(a[i1]) < 0.03) i1--; let pic = 0.05; for (let i = i0; i < i1; i += 8) pic = Math.max(pic, Math.abs(a[i]));
    const s = ctx.createBufferSource(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain(), an = ctx.createAnalyser(), f = ctx.createBiquadFilter(); s.buffer = b; s.playbackRate.value = aigu; g.gain.value = Math.min(4, 0.75 / pic) * 0.72; l.frequency.value = 8.6; lg.gain.value = g.gain.value * 0.36; l.connect(lg); lg.connect(g.gain); f.type = 'peaking'; f.frequency.value = 1700; f.gain.value = 7; s.connect(f); f.connect(g); g.connect(an); an.connect(sortie()); an.fftSize = 512;
    const v = new Float32Array(512), id = setInterval(() => { an.getFloatTimeDomainData(v); let q = 0; for (const x of v) q += x * x; niveau?.(Math.sqrt(q / 512)); }, 40), t = i0 / b.sampleRate; s.onended = () => { clearInterval(id); l.stop(); niveau?.(0); fin?.(); }; l.start(); s.start(0, Math.max(0, t - 0.05), (i1 - i0) / b.sampleRate + 0.1);
  }
}
