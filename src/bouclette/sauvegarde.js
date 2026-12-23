// Sauvegarde : sur l'appareil tout de suite, et dans l'espace privé du joueur quand la page en offre un.
import { migrer, VERSION } from './sim.js';
const CLE = 'bouclette.v1'; let distant = null, dernier = 0, attente = false;
const b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, un64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
export function geler(S, brebis) { if (brebis && S.eclose) { const t = brebis.extraire(); S.toison = { len: b64(t.len), dirt: b64(t.dirt), dye: b64(t.dye) }; } return S; }
export function degeler(S, n) { const t = S.toison; if (t) { const o = { len: un64(t.len), dirt: un64(t.dirt), dye: un64(t.dye) }; if (o.len.length === n) return o; } return { len: new Uint8Array(n).fill(S.longueur * 200), dirt: new Uint8Array(n).fill(S.salete * 255), dye: new Uint8Array(n) }; }
export function lire() { try { const t = localStorage.getItem(CLE); if (t) return migrer(JSON.parse(t)); } catch { /* illisible ou stockage absent */ } return null; }
export function ecrireLocal(S) { try { localStorage.setItem(CLE, JSON.stringify(S)); return true; } catch { try { const T = { ...S, photos: [] }; localStorage.setItem(CLE, JSON.stringify(T)); } catch { /* pas de stockage */ } return false; } }
export async function connecter() { // dans claude.ai : base privée par joueur ; ailleurs : rien
  try { if (!window.claude?.use) return null; const [db, user] = await Promise.all([window.claude.use('db'), window.claude.use('user')]); const id = await user?.id?.(); if (!db || !id) return null; const doc = db.doc('data/users/' + id + '/bouclette'); const s = await doc.get(); if (s.metadata?.fromCache) return null; distant = doc; if (s.exists) { const d = s.data(); if (d?.s) return migrer(JSON.parse(d.s)); } } catch { /* hors ligne ou refus : la copie locale suffit */ } return null;
}
export async function ecrireDistant(S, force) { if (!distant || attente || (!force && Date.now() - dernier < 45e3)) return; attente = true; dernier = Date.now(); try { await distant.set({ v: VERSION, t: S.vu, s: JSON.stringify({ ...S, photos: [] }) }); } catch { /* nouvel essai plus tard */ } attente = false; }
export const enTexte = (S) => JSON.stringify({ ...S, photos: [] });
export function depuisTexte(t) { const S = JSON.parse(t); if (!S?.ne || !S.traits) throw new Error('sauvegarde illisible'); return migrer(S); }
export const exporter = (S) => 'BOUCLETTE1:' + btoa(unescape(encodeURIComponent(JSON.stringify({ ...S, photos: [] }))));
export function importer(t) { t = t.trim(); if (!t.startsWith('BOUCLETTE1:')) throw new Error('format'); const S = JSON.parse(decodeURIComponent(escape(atob(t.slice(11))))); if (!S.ne || !S.traits) throw new Error('contenu'); return migrer(S); }
export const effacer = () => { try { localStorage.removeItem(CLE); } catch { /* rien */ } };
