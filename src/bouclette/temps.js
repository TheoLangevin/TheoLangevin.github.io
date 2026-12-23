// Le ciel : heure, soleil, saison et météo, déduits de la vraie date.
const H = 3600e3, clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const hasard = (n) => { let t = (n + 0x6D2B79F5) | 0; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const jour = (ts) => { const d = new Date(ts); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
const force = {}; // réglages forcés depuis l'établi
export const forcer = (o) => Object.assign(force, o);
export const forcage = () => force;

export function saison(ts) { if (force.saison) return force.saison; const m = new Date(ts).getMonth(); return m < 2 || m === 11 ? 'hiver' : m < 5 ? 'printemps' : m < 8 ? 'ete' : 'automne'; }
export function noel(ts) { const d = new Date(ts); return d.getMonth() === 11 && !force.saison; }
export function soleil(ts) {
  const d = new Date(ts), h = force.heure ?? d.getHours() + d.getMinutes() / 60 + d.getSeconds() / 3600;
  const doy = force.saison ? { hiver: 5, printemps: 110, ete: 190, automne: 290 }[force.saison] : (d - new Date(d.getFullYear(), 0, 0)) / 864e5;
  const duree = 12.1 + 4 * Math.sin((doy - 80) / 365 * 6.283), ete = d.getTimezoneOffset() === new Date(d.getFullYear(), 6, 1).getTimezoneOffset() && d.getTimezoneOffset() !== new Date(d.getFullYear(), 0, 1).getTimezoneOffset();
  const midi = ete ? 13.9 : 12.9, lever = midi - duree / 2, coucher = midi + duree / 2;
  const alt = Math.sin((h - lever) / duree * Math.PI) * (h > lever && h < coucher ? 1 : 1); // >0 le jour
  const dansJour = h > lever && h < coucher;
  const nuitK = dansJour ? alt : -Math.min(1, Math.min(Math.abs(h - lever), Math.abs(h - coucher), Math.abs(h - lever - 24), Math.abs(h - coucher + 24)) / 1.2);
  return { h, lever, coucher, alt: nuitK, p: clamp((h - lever) / duree, 0, 1), jour: dansJour };
}
const T_SAISON = { hiver: 3, printemps: 13, ete: 24, automne: 12 };
const NOMS = { clair: 'Ciel clair', nuages: 'Nuageux', pluie: 'Pluie', neige: 'Neige', orage: 'Orage', vent: 'Grand vent', brume: 'Brume' };
export function meteo(ts) {
  const s = saison(ts), bloc = Math.floor(ts / (3 * H)), r = hasard(bloc * 7 + 3), r2 = hasard(Math.floor(ts / 864e5) * 13 + 5);
  let type;
  if (force.meteo) type = force.meteo; else {
    const t = { hiver: [['neige', .34], ['nuages', .22], ['brume', .08], ['pluie', .08]], printemps: [['pluie', .24], ['nuages', .24], ['vent', .08]], ete: [['orage', .07], ['nuages', .16], ['pluie', .06]], automne: [['pluie', .26], ['vent', .16], ['brume', .12], ['nuages', .2]] }[s];
    let a = 0; type = 'clair'; for (const [k, p] of t) { a += p; if (r < a) { type = k; break; } }
  }
  const { h } = soleil(ts); let temp = T_SAISON[s] + (r2 - 0.5) * 9 + Math.sin((h - 9) / 24 * 6.283) * 4.5 + ({ pluie: -2, neige: -3, orage: -2, vent: -2 }[type] ?? 0);
  if (type === 'neige') temp = Math.min(temp, 0.5);
  return { type, nom: NOMS[type], temp: Math.round(temp), vent: { vent: 1, orage: 0.9, pluie: 0.4, neige: 0.3 }[type] ?? 0.15, eau: type === 'pluie' || type === 'orage' };
}
