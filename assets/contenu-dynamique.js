// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-064
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Contenu du site sous la responsabilité de Katia Renard (LES BEAUX CABOTS SRL).

// ==========================================================================
// CONTENU DYNAMIQUE — remplace les textes des pages publiques par la
// version modifiée par l'admin si elle existe (collection Firestore
// 'contenu_site'), sinon garde le texte par défaut déjà présent dans le
// HTML. Lecture seule, publique, aucune connexion requise.
// V10-044 : passe par ContenuSite (assets/contenu-anticipe.js) pour ne
// jamais montrer l'ancienne version puis la nouvelle (pas de « saut »).
// ==========================================================================
import { db, collection, getDocs } from "./firebase-config.js?v=V10-064";

(async () => {
  const CS = window.ContenuSite;
  try {
    const snap = await getDocs(collection(db, 'contenu_site'));
    const contenu = { textes: {}, visibilite: {} };
    snap.forEach(d => {
      const donnees = d.data();
      // Visibilité d'une carte (ex: activite1_visible -> #activite1-carte).
      // Absent = visible par défaut ; seul un doc explicite {visible:false}
      // masque la carte.
      const matchVisible = d.id.match(/^(.+)_visible$/);
      if (matchVisible) { contenu.visibilite[matchVisible[1]] = donnees.visible !== false; return; }
      if (typeof donnees.texte === 'string' && donnees.texte) contenu.textes[d.id] = donnees.texte;
    });
    if (CS) { CS.appliquer(contenu); CS.garder(contenu); }
  } catch (e) {
    // Hors ligne : on garde la dernière version connue ou le texte du HTML.
  }
  if (CS) { CS.renumeroter(); CS.montrer(); }
})();
