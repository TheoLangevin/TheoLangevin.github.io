// La vie de Bouclette : règles pures, sans affichage, testables avec Node.
import { MALADIES, seuil, NOURRITURE, OUVRE, MISSIONS, BADGES, TRICOTS, ACCESSOIRES, DECO, VILLAGEOIS } from './config.js';
import { meteo, soleil, saison, jour, hasard } from './temps.js';
const clamp = (x, a = 0, b = 100) => Math.max(a, Math.min(b, x));
export const VERSION = 1;
// Une marque neuve à chaque geste du joueur : deux appareils qui jouent chacun de leur côté ne peuvent pas porter la même.
export const marque = () => Math.floor(Math.random() * Number.MAX_SAFE_INTEGER);

export function nouvelle(ts = Date.now()) {
  const g = Math.floor(Math.random() * 1e9), r = (i) => hasard(g + i * 97);
  return {
    v: VERSION, ne: ts, vu: ts, graine: g, eclose: false,
    faim: 55, soif: 60, energie: 85, joie: 65, sante: 100, rumen: 70, stress: 0,
    lien: 0, niveau: 1, grelots: 25, croissance: 0.02,
    toison: null, longueur: 0.42, salete: 0.05, qualite: 62, sabots: 15, litiere: 92, crottes: 0, compost: 0, ratelier: 55, seau: 70,
    dort: false, lampe: true, lieu: 'bergerie', maladie: null, incub: {}, mouille: 0,
    traits: { gourmande: 30 + 40 * r(1), caline: 30 + 40 * r(2), joueuse: 30 + 40 * r(3), courageuse: 30 + 40 * r(4), curieuse: 30 + 40 * r(5) },
    zone: ['oreilles', 'cou', 'dos', 'tete'][Math.floor(r(6) * 4)], gouts: {}, inv: { carotte: 3, granules: 2, pomme: 1 }, soins: { thym: 1, bicarbonate: 1 }, graines: { carotte: 2 },
    laine: 0, laineQ: 0, pelotes: {}, teintures: {}, vetements: [], porte: { tete: null, cou: null, corps: null, pattes: null, yeux: null }, acc: {}, collier: '#c8324f', colliers: ['#c8324f'],
    deco: {}, place: {}, jardin: Array.from({ length: 6 }, () => null), tours: {},
    missions: { j: 0, l: [] }, commandes: { j: 0, l: [] }, stats: {}, records: {}, badges: {}, savoirs: [], journal: [], photos: [], cadeau: 0,
    reglages: { son: true, musique: true, qualite: 'auto' }, atelierLibre: false, gestes: 0,
  };
}
export function migrer(S) { const N = nouvelle(S.ne); for (const k in N) if (S[k] === undefined) S[k] = N[k]; S.reglages = { ...N.reglages, ...S.reglages }; S.porte = { ...N.porte, ...S.porte }; S.v = VERSION; return S; }

export const ouvert = (S, k) => S.atelierLibre || S.niveau >= (OUVRE[k] ?? 1);
export const nivOK = (S, n = 1) => S.atelierLibre || S.niveau >= n;
export const stade = (S) => (S.croissance < 0.25 ? 'Agneau' : S.croissance < 0.99 ? 'Agnelle' : 'Brebis');
export const ageJours = (S, ts = Date.now()) => Math.floor((ts - S.ne) / 864e5);
export const trait = (S) => Object.entries(S.traits).sort((a, b) => b[1] - a[1])[0][0];

export function chaleur(S) { // ce que ses vêtements apportent, en degrés ressentis
  let c = 0, f = 0;
  for (const [pl, v] of Object.entries(S.porte)) { if (!v) continue; const d = v.startsWith('t:') ? TRICOTS[S.vetements.find((x) => x.id === v)?.type] : ACCESSOIRES[v]; c += d?.chaud ?? 0; f += d?.frais ?? 0; }
  return { c, f };
}
export function confort(S, ts) { // température ressentie : 0 = parfait, négatif = froid, positif = chaud
  const m = meteo(ts), v = chaleur(S), dedans = S.lieu === 'bergerie';
  let t = dedans ? m.temp * 0.45 + 9 + (S.place.coin === 'poele' ? DECO.poele.chaud : 0) : m.temp - m.vent * 4;
  t += S.longueur * 14 + v.c - v.f * (dedans ? 0 : 1) - S.mouille * 8;
  return t < 9 ? (t - 9) / 12 : t > 33 ? (t - 33) / 10 : 0;
}
export function humeur(S) {
  const pire = Math.min(S.faim, S.soif, S.energie * 1.1, S.sante);
  let h = S.joie * 0.5 + pire * 0.35 + (100 - S.salete * 100) * 0.15 - (S.maladie ? 18 : 0) - S.stress * 0.3;
  return clamp(h) / 100;
}
export const deco = (S) => Object.values(S.place).reduce((a, d) => a + (DECO[d]?.confort ?? 0), 0);

// Avance la vie de dt heures. abs = vrai pendant l'absence du joueur.
export function vivre(S, dt, ts, abs = false, note = null) {
  if (!S.eclose) return S;
  const nuit = !soleil(ts).jour, dehors = S.lieu !== 'bergerie', m = meteo(ts), k = abs ? 0.72 : 1;
  if (abs) { // elle gère sa petite vie toute seule
    if (S.dort ? S.energie > 96 : S.energie < 22 || (nuit && S.energie < 75)) S.dort = !S.dort;
    if (S.faim < 58 && S.ratelier > 4 && !S.dort) { const q = Math.min(S.ratelier, 9); S.ratelier -= q; S.faim += q * 1.5; S.rumen = clamp(S.rumen + 5); note?.('mange'); }
    if (S.soif < 58 && S.seau > 4 && !S.dort) { const q = Math.min(S.seau, 9); S.seau -= q; S.soif += q * 2; }
  }
  const s = S.dort ? 0.45 : 1, petit = 1 + (1 - S.croissance) * 0.3;
  S.faim = clamp(S.faim - 6.2 * dt * s * k * petit); S.soif = clamp(S.soif - 7.4 * dt * s * k * (m.temp > 24 ? 1.35 : 1));
  S.energie = clamp(S.energie + (S.dort ? 13 : -4.8 * k) * dt);
  S.joie = clamp(S.joie - 5 * dt * s * k * (1 - Math.min(0.4, deco(S) * 0.022)) + (dehors && !m.eau ? 2 * dt : 0));
  S.stress = clamp(S.stress - 60 * dt);
  S.mouille = Math.max(0, S.mouille - (dehors ? 0.4 : 0.9) * dt); if (dehors && m.eau) S.mouille = Math.min(1, S.mouille + 1.6 * dt);
  S.rumen = clamp(S.rumen + (S.rumen < 70 ? 2.4 : -0.6) * dt);
  S.litiere = clamp(S.litiere - (S.lieu === 'bergerie' ? 2.1 : 0.4) * dt * k);
  const c0 = Math.floor(S._c ?? 0); S._c = (S._c ?? 0) + dt * 0.55 * s; if (Math.floor(S._c) > c0 && S.crottes < 6) S.crottes++;
  // croissance, laine, sabots
  const bien = (S.faim + S.soif + S.sante + S.joie) / 400;
  S.croissance = clamp(S.croissance + dt / 120 * (0.45 + 0.75 * bien), 0, 1);
  const vit = (0.5 + 0.8 * bien) * (S.luzerne > 0 ? 1.5 : 1); S.luzerne = Math.max(0, (S.luzerne ?? 0) - dt);
  S.dLong = (S.dLong ?? 0) + dt / 80 * vit; S.dSale = (S.dSale ?? 0) + dt * (0.005 + (S.lieu === 'bergerie' ? (100 - S.litiere) * 0.0002 : 0.012 + (m.eau ? 0.03 : 0))) * k;
  S.longueur = Math.min(1.25, S.longueur + dt / 80 * vit); S.salete = Math.min(1, S.salete + dt * 0.01 * k);
  S.qualite = clamp(S.qualite + ((bien - 0.55) * 3 - S.salete * 1.5) * dt); S.sabots = clamp(S.sabots + 0.75 * dt);
  // santé
  const cf = confort(S, ts), robuste = 1.25 - S.traits.courageuse / 200, I = S.incub;
  const monte = (id, cond, v) => { I[id] = clamp((I[id] ?? 0) + (cond ? v * robuste * k : -9) * dt); if (I[id] >= 100 && !S.maladie) { S.maladie = { id, d: ts }; I[id] = 0; note?.('malade', id); } };
  monte('rhume', cf < -0.25, 14 + -cf * 22); monte('coupdechaud', cf > 0.3, 18 + cf * 20); monte('ballonnement', S.rumen < 32, (34 - S.rumen) * 6);
  monte('parasites', S.litiere < 30 || S.salete > 0.6, 9); monte('boiterie', S.sabots > 78, 10);
  let ds = 0; if (S.faim < 12) ds -= 3; if (S.soif < 12) ds -= 4; if (S.maladie) ds -= 2.2; if (S.litiere < 15) ds -= 0.6; if (!ds) ds = bien > 0.5 ? 3.2 : 1;
  S.sante = clamp(S.sante + ds * dt * k);
  // jardin
  for (const p of S.jardin) if (p) { const e = Math.min(dt, p.eau); p.eau -= e; p.pousse += e + (dt - e) * 0.25; if (m.eau || m.type === 'neige') p.eau = Math.min(12, p.eau + dt * 2); }
  if (S.sante <= 0.5) { // personne ne meurt ici : la voisine veille
    note?.('voisine'); S.sante = 55; S.faim = 60; S.soif = 70; S.energie = 80; S.maladie = null; S.incub = {}; S.litiere = 80; S.joie = 35; S.lien = Math.max(seuil(S.niveau), S.lien - 15); S.lieu = 'bergerie'; S.dort = false;
  }
  return S;
}

// Rejoue l'absence par petits pas. Renvoie un résumé pour le joueur.
export function absence(S, maintenant) {
  const H = (maintenant - S.vu) / 3600e3, r = { heures: H, mange: 0, malade: null, voisine: false, avant: { faim: S.faim, soif: S.soif, joie: S.joie, energie: S.energie, sante: S.sante }, crottes: S.crottes };
  if (H <= 0 || !S.eclose) { S.vu = maintenant; return r; }
  const note = (n, v) => { if (n === 'mange') r.mange++; if (n === 'malade') r.malade = v; if (n === 'voisine') r.voisine = true; };
  if (S.lieu !== 'bergerie' && H > 0.5) S.lieu = 'bergerie';
  const sim = Math.min(H, 24 * 21), pas = sim > 48 ? 0.5 : 0.25;
  for (let t = 0; t < sim; t += pas) { const d = Math.min(pas, sim - t), f = t > 14 ? 0.35 : 1; vivre(S, d * f, S.vu + t * 3600e3, true, note); }
  if (H < 0.3) S.dort = S.dort && S.energie < 99;
  S.vu = maintenant; return r;
}

/* ---------- Actions ---------- */
export const gout = (S, id) => { const r = hasard(S.graine + [...id].reduce((a, c) => a * 31 + c.charCodeAt(0) | 0, 7)); return id === 'biberon' || id === 'foin' ? 0 : r > 0.72 ? 1 : r < 0.2 ? -1 : 0; };
export function nourrir(S, id) {
  const f = NOURRITURE[id]; if (!f) return { ok: false };
  if (f.agneau && S.croissance >= 0.25) return { ok: false, non: 'Elle est trop grande pour le biberon.' };
  if (S.faim > 96) return { ok: false, non: 'Elle n’a plus faim du tout.' };
  if (f.prix > 0 && !(S.inv[id] > 0)) return { ok: false, non: 'Il n’y en a plus.' };
  if (f.prix > 0) S.inv[id]--;
  const g = gout(S, id), nv = S.gouts[id] === undefined && f.prix > 0; if (f.prix > 0) S.gouts[id] = g;
  const mul = 1 + (S.traits.gourmande - 50) / 150;
  S.faim = clamp(S.faim + f.faim); S.soif = clamp(S.soif + f.soif); S.joie = clamp(S.joie + f.joie * mul * (g > 0 ? 1.8 : g < 0 ? 0.1 : 1)); S.rumen = clamp(S.rumen + f.rumen); if (f.laine) S.luzerne = 6;
  S.traits.gourmande = clamp(S.traits.gourmande + 0.25);
  return { ok: true, gout: g, nouveau: nv };
}
export function boire(S) { if (S.seau < 6) return { ok: false, non: 'Le seau est vide.' }; if (S.soif > 97) return { ok: false, non: 'Elle n’a pas soif.' }; const q = Math.min(S.seau, 18, (100 - S.soif) / 2 + 3); S.seau -= q; S.soif = clamp(S.soif + q * 2.4); return { ok: true }; }
export function soigner(S, id, soin) {
  const c = soin.soigne; if (!(S.soins[id] > 0)) return { ok: false, non: 'Il faut en acheter au marché.' };
  if (S.maladie?.id === 'boiterie' && c === 'boiterie' && S.sabots > 40) return { ok: false, non: 'Lime d’abord ses sabots.' };
  S.soins[id]--; if (S.maladie?.id === c) { S.maladie = null; S.sante = clamp(S.sante + 25); S.joie = clamp(S.joie + 12); if (c === 'ballonnement') S.rumen = 60; compte(S, 'soin'); return { ok: true, gueri: true }; }
  S.joie = clamp(S.joie - 8); return { ok: true, gueri: false };
}
export const vieMax = (S) => MALADIES[S.maladie?.id];

/* ---------- Progression ---------- */
export function gagner(S, n) { S.lien += n; const m = []; while (S.lien >= seuil(S.niveau + 1)) { S.niveau++; S.grelots += 10 + S.niveau * 5; m.push(S.niveau); } return m; }
export function compte(S, id, n = 1) { S.stats[id] = (S.stats[id] ?? 0) + n; for (const q of S.missions.l) if (q.id === id && !q.fini) { q.x = Math.min(q.n, q.x + n); } }
export function nouveauJour(S, ts) {
  const j = jour(ts); if (S.missions.j === j) return false;
  let r = hasard(j + S.graine); const nx = () => (r = hasard(Math.floor(r * 1e9) + 11));
  const pool = MISSIONS.filter((m) => nivOK(S, m.niv)), l = []; while (l.length < 3) { const q = pool[Math.floor(nx() * pool.length)]; if (!l.some((x) => x.id === q.id)) l.push({ ...q, x: 0, fini: false }); }
  S.missions = { j, l, bonus: false }; compte(S, 'jours');
  commandes(S, ts);
  return true;
}
export function commandes(S, ts) {
  const j = jour(ts); let r = hasard(j * 3 + S.graine); const nx = () => (r = hasard(Math.floor(r * 1e9) + 23));
  const T = Object.entries(TRICOTS).filter(([, t]) => S.niveau >= t.niv - 1 && ouvert(S, 'commandes')), teintes = ['nature', 'rose', 'jaune', 'bleu', 'violet', 'vert', 'corail'].slice(0, ouvert(S, 'teinture') ? 7 : 1);
  S.commandes = { j, l: T.length ? [0, 1, 2].map(() => { const [id, t] = T[Math.floor(nx() * T.length)], c = teintes[Math.floor(nx() * teintes.length)]; return { qui: VILLAGEOIS[Math.floor(nx() * VILLAGEOIS.length)], type: id, c, gain: Math.round(t.vente * (1.5 + (c !== 'nature' ? 0.4 : 0))), fini: false }; }) : [] };
}
export function badgesNeufs(S) { const n = []; for (const [id, [nom, , f]] of Object.entries(BADGES)) if (!S.badges[id]) { let ok = false; try { ok = f(S); } catch { /* stat absente */ } if (ok) { S.badges[id] = Date.now(); S.grelots += 15; n.push(nom); } } return n; }
export function ecrire(S, txt, ts = Date.now()) { S.journal.unshift({ t: ts, x: txt }); S.journal.length = Math.min(S.journal.length, 60); }
