// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-063
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-020 — SAUVEGARDE COMPLÈTE CHIFFRÉE : le cœur (sans Firebase)
// --------------------------------------------------------------------------
// - versJson / depuisJson : transforme les données Firestore en texte et
//   inversement, sans rien perdre (les dates restent des dates).
// - chiffrer / dechiffrer : AES-GCM 256 bits, clé tirée de la phrase de
//   passe par PBKDF2-SHA-256 (600 000 tours). Tout se fait dans le
//   navigateur : la phrase de passe ne quitte jamais l'ordinateur.
// Sans la phrase de passe, le fichier est illisible, et il ne peut pas être
// modifié sans que ça se voie (AES-GCM refuse un fichier altéré).
// Testé hors navigateur par outils/test_sauvegarde.mjs.
// ==========================================================================

export const FORMAT_SAUVEGARDE = 'cabots-sauvegarde-chiffree';
export const ITERATIONS = 600000;
export const LONGUEUR_MIN_PHRASE = 12;

// Données Firestore -> valeurs JSON (les Timestamp deviennent {__ts:[s,ns]}).
export function versJson(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === 'object') {
    if (typeof v.toDate === 'function' && 'seconds' in v) return { __ts: [v.seconds, v.nanoseconds || 0] };
    if (v instanceof Date) return { __ts: [Math.floor(v.getTime() / 1000), (v.getTime() % 1000) * 1e6] };
    if (Array.isArray(v)) return v.map(versJson);
    const o = {};
    for (const [k, x] of Object.entries(v)) o[k] = versJson(x);
    return o;
  }
  return v;
}

// Valeurs JSON -> données Firestore. fabriqueDate(s, ns) crée le Timestamp.
export function depuisJson(v, fabriqueDate) {
  if (v === null || typeof v !== 'object') return v;
  if (Array.isArray(v)) return v.map(x => depuisJson(x, fabriqueDate));
  if (Array.isArray(v.__ts) && Object.keys(v).length === 1) return fabriqueDate(v.__ts[0], v.__ts[1]);
  const o = {};
  for (const [k, x] of Object.entries(v)) o[k] = depuisJson(x, fabriqueDate);
  return o;
}

function b64(octets) {
  let s = '';
  const t = new Uint8Array(octets);
  for (let i = 0; i < t.length; i += 0x8000) s += String.fromCharCode.apply(null, t.subarray(i, i + 0x8000));
  return btoa(s);
}
function deB64(texte) {
  const s = atob(texte);
  const t = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) t[i] = s.charCodeAt(i);
  return t;
}

async function cle(phrase, sel, iterations) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(phrase), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: sel, iterations, hash: 'SHA-256' },
    base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}

// contenu : objet JS. Renvoie le texte du fichier à télécharger.
export async function chiffrer(contenu, phrase, entete = {}) {
  if (!phrase || phrase.length < LONGUEUR_MIN_PHRASE) throw new Error(`Phrase de passe trop courte (${LONGUEUR_MIN_PHRASE} caractères minimum).`);
  const sel = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const k = await cle(phrase, sel, ITERATIONS);
  const clair = new TextEncoder().encode(JSON.stringify(contenu));
  const chiffre = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, clair);
  return JSON.stringify({
    format: FORMAT_SAUVEGARDE, version: 1, ...entete,
    algorithme: 'AES-GCM-256 / PBKDF2-SHA-256', iterations: ITERATIONS,
    sel: b64(sel), iv: b64(iv), donnees: b64(chiffre)
  });
}

// texte : contenu du fichier. Renvoie { entete, contenu }.
export async function dechiffrer(texte, phrase) {
  let f;
  try { f = JSON.parse(texte); } catch (e) { throw new Error('Ce fichier n\'est pas une sauvegarde du site.'); }
  if (!f || f.format !== FORMAT_SAUVEGARDE) throw new Error('Ce fichier n\'est pas une sauvegarde du site.');
  const k = await cle(phrase, deB64(f.sel), f.iterations || ITERATIONS);
  let clair;
  try {
    clair = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: deB64(f.iv) }, k, deB64(f.donnees));
  } catch (e) {
    throw new Error('Phrase de passe incorrecte, ou fichier abîmé.');
  }
  const { donnees, sel, iv, ...entete } = f;
  return { entete, contenu: JSON.parse(new TextDecoder().decode(clair)) };
}
