// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-065
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-014 — Règles communes (admin, espace membre, pages publiques)
// Fonctions sans accès à Firebase : faciles à relire et à tester.
// ==========================================================================
import { icone } from "./icones.js?v=V10-065";

// Lien Google d'avis par défaut (modifiable dans l'admin : parametres/avis).
export const LIEN_AVIS_GOOGLE_DEFAUT = 'https://g.page/r/CQ6BB7NLu9M0ECE/review';

// Demande d'avis : redemander 14 jours après "Plus tard", 3 fois au maximum.
export const AVIS_DELAI_JOURS = 14;
export const AVIS_REPORTS_MAX = 3;
export const AVIS_TEXTE_MIN = 20;
export const AVIS_TEXTE_MAX = 1000;

export function echapper(str) {
  if (str === null || str === undefined) return '';
  return String(str).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Compte de démonstration : identifiant "Hexelya" (ou groupe "demo").
// Toujours exclu de ce qui touche aux vrais clients (avis, essai, stats).
export function estCompteDemo(m) {
  if (!m) return false;
  if (m.identifiant === 'Hexelya') return true;
  if (m.groupeId === 'demo') return true;
  return Array.isArray(m.groupeIds) && m.groupeIds.includes('demo');
}

// Membre en cours d'essai (pas encore devenu membre à part entière).
export function estEnEssai(m) {
  return !!(m && m.essai && m.essai.statut && m.essai.statut !== 'converti');
}

// Lien valide pour le réglage "lien Google" : https:// obligatoire.
export function lienHttpsValide(lien) {
  return typeof lien === 'string' && /^https:\/\/[^\s"'<>]+$/.test(lien) && lien.length <= 300;
}

// --------------------------------------------------------------------------
// Fiche à compléter par le membre en essai (lui et son chien).
// Liste des champs obligatoires : voir docs/REGLES-ABONNEMENT.md.
// --------------------------------------------------------------------------
export function champsManquantsEssai(m) {
  // Liste validée par Hélène et Katia le 22/12/2026 (V10-014) : nom et
  // prénom, téléphone, e-mail ; pour le chien : race, stérilisé ou non,
  // sexe, date de naissance. Le sexe et la stérilisation comptent comme
  // remplis seulement quand le membre a enregistré la fiche de son chien.
  const manque = [];
  if (!m) return ['fiche'];
  if (!(m.nomMaitre || '').trim()) manque.push('Nom et prénom');
  if (!(m.gsm || '').trim()) manque.push('Téléphone');
  if (!(m.email || '').trim()) manque.push('E-mail');
  const chiens = (m.chiens || []).filter(c => !c.archive);
  if (chiens.length === 0) { manque.push('Chien'); return manque; }
  const c = chiens[0];
  if (!(c.race || '').trim()) manque.push('Race du chien');
  if (typeof c.sterilise !== 'boolean') manque.push('Stérilisé ou non');
  if (c.sexe !== 'male' && c.sexe !== 'femelle') manque.push('Mâle ou femelle');
  if (!c.naissance) manque.push('Date de naissance du chien');
  return manque;
}
export function ficheEssaiComplete(m) {
  return champsManquantsEssai(m).length === 0;
}

// "Marie Dupont" -> "Marie D." (prénom + initiale du nom, publié avec l'avis).
export function prenomInitiale(nomComplet) {
  const mots = String(nomComplet || '').trim().split(/\s+/).filter(Boolean);
  if (mots.length === 0) return '';
  const prenom = mots[0].slice(0, 30);
  if (mots.length === 1) return prenom;
  const initiale = mots[mots.length - 1].charAt(0).toUpperCase();
  return `${prenom} ${initiale}.`;
}

// Faut-il ouvrir la fenêtre "Donnez-nous votre avis" à cette connexion ?
export function doitDemanderAvis(m, maintenant = new Date()) {
  if (!m || m.role !== 'membre') return false;
  if (m.archive) return false;
  if (estCompteDemo(m)) return false;
  if (m.essai) {
    if (m.essai.statut !== 'converti') return false;
  }
  const a = m.avisGoogle;
  if (!a) return true;
  if (a.statut === 'fait') return false;
  const nb = Number(a.nbReports) || 0;
  if (nb >= AVIS_REPORTS_MAX) return false;
  const depuis = new Date(a.date || 0);
  if (isNaN(depuis.getTime())) return true;
  return (maintenant - depuis) >= AVIS_DELAI_JOURS * 24 * 60 * 60 * 1000;
}

// --------------------------------------------------------------------------
// Téléphone belge : saisie libre, enregistré "+32 470 12 34 56".
// Accepte 0470…, 0032 470…, +32 470…, avec espaces, points, tirets, /.
// Renvoie '' pour une saisie vide, null pour un numéro invalide.
// --------------------------------------------------------------------------
const ZONES_1_CHIFFRE = ['2', '3', '4', '9'];
export function normaliserTelephoneBelge(saisie) {
  const brut = String(saisie || '').trim();
  if (!brut) return '';
  if (!/^[+0-9 ./()-]+$/.test(brut)) return null;
  let chiffres = brut.replace(/[^0-9+]/g, '');
  if (chiffres.startsWith('+32')) chiffres = chiffres.slice(3);
  else if (chiffres.startsWith('0032')) chiffres = chiffres.slice(4);
  else if (chiffres.startsWith('0')) chiffres = chiffres.slice(1);
  else return null;
  if (chiffres.startsWith('0')) chiffres = chiffres.slice(1); // "+32 (0)470…"
  if (!/^[0-9]+$/.test(chiffres)) return null;
  if (chiffres.length === 9 && chiffres.startsWith('4')) {
    return `+32 ${chiffres.slice(0, 3)} ${chiffres.slice(3, 5)} ${chiffres.slice(5, 7)} ${chiffres.slice(7, 9)}`;
  }
  if (chiffres.length === 8) {
    if (ZONES_1_CHIFFRE.includes(chiffres[0])) {
      return `+32 ${chiffres[0]} ${chiffres.slice(1, 4)} ${chiffres.slice(4, 6)} ${chiffres.slice(6, 8)}`;
    }
    return `+32 ${chiffres.slice(0, 2)} ${chiffres.slice(2, 4)} ${chiffres.slice(4, 6)} ${chiffres.slice(6, 8)}`;
  }
  return null;
}
// "+32 470 12 34 56" -> "tel:+32470123456" (ou '' si le format n'est pas bon).
export function lienTelephone(telFormate) {
  if (!/^\+32 [0-9]{1,3} [0-9]{2,3} [0-9]{2} [0-9]{2}$/.test(telFormate || '')) return '';
  return 'tel:' + telFormate.replace(/ /g, '');
}

// Étoiles d'une note (1 à 5), en icônes (pleines / vides), avec texte lisible.
export function etoilesHtml(note) {
  const n = Math.max(0, Math.min(5, parseInt(note, 10) || 0));
  let html = `<span class="etoiles" role="img" aria-label="Note : ${n} sur 5">`;
  for (let i = 1; i <= 5; i++) {
    html += icone(i <= n ? 'star-plein' : 'star');
  }
  return html + '</span>';
}

export function dateCourte(ts) {
  const ms = ts?.seconds ? ts.seconds * 1000 : (ts instanceof Date ? ts.getTime() : null);
  if (!ms) return '';
  return new Date(ms).toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });
}

// RÈGLE FIXE D'HÉLÈNE (V10-065, tous ses sites) : un membre (jamais un admin,
// le super admin ni le compte démo) qui ne s'est pas connecté depuis 3 mois
// est archivé automatiquement. Archivage seulement, jamais de suppression.
// Dernière trace = la plus récente des dates connues (connexion, activité,
// inscription, création, réactivation). Sans aucune date : on ne touche à rien.
export const INACTIVITE_MOIS = 3;
export function versMs(v) {
  if (!v) return 0;
  if (typeof v === 'number') return v;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  if (v instanceof Date) return v.getTime();
  const t = Date.parse(v);
  return isNaN(t) ? 0 : t;
}
export function derniereTrace(m) {
  return Math.max(0, ...['derniereConnexion', 'derniereActivite', 'dateInscription', 'dateCreation', 'dateReactivation']
    .map(c => versMs(m && m[c])));
}
export function limiteInactivite(maintenant = new Date()) {
  const d = new Date(maintenant.getTime());
  d.setMonth(d.getMonth() - INACTIVITE_MOIS);
  return d.getTime();
}
export function aArchiverPourInactivite(m, maintenant = new Date()) {
  if (!m || m.role !== 'membre' || m.archive || estCompteDemo(m)) return false;
  const trace = derniereTrace(m);
  return trace > 0 && trace < limiteInactivite(maintenant);
}
