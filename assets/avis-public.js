// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-035
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-014 — Avis des membres sur les pages publiques (Livre d'or, accueil)
// et lien Google d'avis réglé dans l'admin (parametres/avis).
// Seuls les avis visibles sont lisibles (règles Firestore). Tout le texte
// est échappé avant affichage.
// ==========================================================================
import { db, collection, getDocs, query, where, doc, getDoc } from "./firebase-config.js?v=V10-035";
import { echapper, etoilesHtml, dateCourte, lienHttpsValide, LIEN_AVIS_GOOGLE_DEFAUT } from "./regles-club.js?v=V10-035";

export async function chargerAvisVisibles() {
  const snap = await getDocs(query(collection(db, 'avis'), where('visible', '==', true)));
  const liste = [];
  snap.forEach(d => liste.push(d.data()));
  liste.sort((a, b) => (b.date?.seconds || 0) - (a.date?.seconds || 0));
  return liste;
}

export function carteAvisHtml(a) {
  return `
    <article class="avis-carte">
      <div class="avis-entete">${etoilesHtml(a.note)}<span class="avis-date">${echapper(dateCourte(a.date))}</span></div>
      <p class="avis-texte">${echapper(a.texte || '')}</p>
      <p class="avis-auteur">${echapper(a.prenomInitiale || '')}</p>
    </article>`;
}

// Affiche les avis dans "conteneur". limite = nombre max (0 = tous).
// Si aucun avis et "blocAMasquer" est donné, ce bloc reste caché.
export async function afficherAvis(conteneur, limite = 0, blocAMasquer = null) {
  if (!conteneur) return;
  try {
    let liste = await chargerAvisVisibles();
    if (limite > 0) liste = liste.slice(0, limite);
    if (liste.length === 0) {
      if (blocAMasquer) blocAMasquer.hidden = true;
      else conteneur.innerHTML = '<p style="color:var(--slate);">Pas encore d\'avis publié.</p>';
      return;
    }
    if (blocAMasquer) blocAMasquer.hidden = false;
    conteneur.innerHTML = liste.map(carteAvisHtml).join('');
  } catch (e) {
    if (blocAMasquer) blocAMasquer.hidden = true;
    else conteneur.innerHTML = '<p style="color:var(--slate);">Impossible de charger les avis pour le moment.</p>';
  }
}

// Met à jour les liens "Laisser un avis Google" (attribut data-lien-avis-google).
export async function appliquerLienAvisGoogle() {
  let lien = LIEN_AVIS_GOOGLE_DEFAUT;
  try {
    const p = await getDoc(doc(db, 'parametres', 'avis'));
    if (p.exists() && lienHttpsValide(p.data().lienGoogle)) lien = p.data().lienGoogle;
  } catch (e) { /* valeur par défaut */ }
  document.querySelectorAll('[data-lien-avis-google]').forEach(a => { a.href = lien; });
}
