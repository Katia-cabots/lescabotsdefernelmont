// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-056
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-014 — Icônes du site (remplacent les émojis, interdits).
// Jeu Lucide (licence ISC). Le dessin est dans assets/style.css (classes
// .ico-NOM, masque SVG coloré par la couleur du texte voisin).
// icone('check')  ->  <i class="ico ico-check" aria-hidden="true"></i>
// icone('star', 'ico-or')  ->  même chose, en or du site.
// ==========================================================================
const NOM_VALIDE = /^[a-z0-9-]+$/;
export function icone(nom, classeEnPlus = '') {
  if (!NOM_VALIDE.test(nom)) return '';
  const extra = NOM_VALIDE.test(classeEnPlus) ? ' ' + classeEnPlus : '';
  return `<i class="ico ico-${nom}${extra}" aria-hidden="true"></i>`;
}
