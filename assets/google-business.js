// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-057
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-021 — PUBLICATION GOOGLE BUSINESS DE LA SEMAINE (Super Admin seul)
// --------------------------------------------------------------------------
// La fiche Google Business est gérée par Hélène. Chaque lundi, un nouvel
// article paraît sur le blog (assets/blog-programme.js). Ce module prépare
// le texte de la publication Google à partir de l'article du jour : Hélène
// n'a plus qu'à copier, coller sur la fiche et marquer comme publié.
// Un bandeau le rappelle tant que le dernier article paru n'est pas publié.
// Aucune connexion à Google depuis le site : tout reste manuel et gratuit.
// ==========================================================================
import { db, doc, getDoc, setDoc, serverTimestamp, collection, getDocs } from "./firebase-config.js?v=V10-057";

const URL_SITE = 'https://katia-cabots.github.io/lescabotsdefernelmont/';
const LIEN_FICHE = 'https://business.google.com/';
const $ = id => document.getElementById(id);

// Le dernier article paru (date <= aujourd'hui, heure de Belgique).
// V10-025 : lu dans Firebase (blog public modifiable dans l'admin), sinon
// dans la liste de secours de blog-programme.js.
export async function articleDeLaSemaine() {
  const bp = window.BlogProgramme;
  if (!bp) return null;
  let liste = bp.ARTICLES;
  try {
    const snap = await getDocs(collection(db, 'blog_public'));
    const fb = snap.docs.map(d => d.data()).filter(d => d.statut === 'publie')
      .map(d => ({ fichier: d.page, date: d.datePublication, titre: d.titre, resume: d.resume }));
    if (fb.length) liste = fb;
  } catch (e) { /* liste de secours */ }
  const parus = liste.filter(a => bp.estPublie(a.date)).sort((a, b) => b.date.localeCompare(a.date));
  return parus[0] || null;
}

// Texte prêt à coller (moins de 1 500 caractères, limite de Google).
export function texteGoogleBusiness(a) {
  return `Nouvel article sur notre blog : ${a.titre}\n\n${a.resume}\n\n` +
    `L'article complet est sur notre site : ${URL_SITE}${a.fichier}\n\n` +
    `Les Cabots de Fernelmont, cours d'éducation canine à Andenne avec Katia. Le premier cours est offert : contactez-nous pour réserver votre essai.`;
}

export async function initialiserGoogleBusiness() {
  const zone = $('gbpPublication');
  if (!zone) return;
  const a = await articleDeLaSemaine();
  if (!a) { zone.textContent = 'Aucun article paru pour le moment.'; return; }
  const texte = texteGoogleBusiness(a);
  let dejaFait = false;
  try {
    const snap = await getDoc(doc(db, 'parametres', 'googleBusiness'));
    dejaFait = snap.exists() && snap.data().dernierArticlePublie === a.fichier;
  } catch (e) { /* sans importance */ }
  $('gbpTitre').textContent = `${a.titre} (paru le ${a.date.split('-').reverse().join('/')})`;
  $('gbpTexte').value = texte;
  $('gbpEtat').textContent = dejaFait ? 'Déjà publié sur la fiche Google.' : 'Pas encore publié sur la fiche Google.';
  $('gbpLien').href = LIEN_FICHE;
  $('btnGbpCopier').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText($('gbpTexte').value); $('gbpEtat').textContent = 'Texte copié. Sur la fiche : « Ajouter une mise à jour », coller, bouton « En savoir plus » avec le lien de l\'article.'; }
    catch (e) { $('gbpTexte').select(); $('gbpEtat').textContent = 'Copie automatique impossible : le texte est sélectionné, faites Ctrl+C.'; }
  });
  $('btnGbpFait').addEventListener('click', async () => {
    try {
      await setDoc(doc(db, 'parametres', 'googleBusiness'), { dernierArticlePublie: a.fichier, datePublication: serverTimestamp() }, { merge: true });
      $('gbpEtat').textContent = 'Noté comme publié.';
      document.getElementById('bandeauGbp')?.remove();
    } catch (e) { $('gbpEtat').textContent = 'Enregistrement impossible : ' + (e.code || e.message); }
  });
  if (!dejaFait) {
    const bandeau = document.createElement('div');
    bandeau.id = 'bandeauGbp';
    bandeau.className = 'banner-alert';
    bandeau.style.cssText = 'margin:0 0 14px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;';
    bandeau.innerHTML = '<span><i class="ico ico-file-text" aria-hidden="true"></i> Nouvel article du blog : la publication Google Business de la semaine est prête.</span>' +
      '<button class="btn-sm primary" type="button" id="btnAllerGbp">Voir le texte</button>';
    const barre = document.querySelector('.tab-bar');
    if (barre) barre.before(bandeau);
    $('btnAllerGbp').addEventListener('click', () => {
      document.querySelector('.tab-btn[data-tab="maintenance"]')?.click();
      document.getElementById('sousOngletPublicationBtn')?.click(); // V10-054
      zone.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }
}
