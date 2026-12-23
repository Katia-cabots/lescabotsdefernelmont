// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-043
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-025 — BLOG PUBLIC : articles lus dans Firebase (collection blog_public)
// --------------------------------------------------------------------------
// Les articles du blog public sont modifiables dans l'admin (onglet Blog >
// Blog public) par l'Admin et le Super Admin. Ce fichier les affiche :
// - page "Blog" (infos-canines.html) : liste dépliable des articles parus ;
// - page d'un article (blog-xxx.html pour les articles d'origine,
//   article.html?a=xxx pour les nouveaux) : titre, image et texte à jour,
//   puis le bloc « À lire aussi ».
// Un article n'apparaît qu'à partir de sa date de parution (heure de
// Belgique). Un article retiré renvoie vers la page Blog.
// Si Firebase ne répond pas, le site retombe sur la liste de secours de
// blog-programme.js et sur le texte écrit dans les pages d'origine.
// ==========================================================================
import { db, doc, getDoc, collection, getDocs, query, where } from "./firebase-config.js?v=V10-043";

const BP = window.BlogProgramme;
const R = window.BlogRendu;
const fichierCourant = (location.pathname.split('/').pop() || 'index.html');
const params = new URLSearchParams(location.search);

function versEntree(id, d) {
  return {
    id, fichier: d.page, date: d.datePublication, titre: d.titre || '', resume: d.resume || '',
    titreSeo: d.titreSeo || '', contenu: d.contenu || '', image: d.image || '', imageAlt: d.imageAlt || '', imageCredit: d.imageCredit || '',
    liens: Array.isArray(d.liens) ? d.liens : []
  };
}

// V10-030 : liste Firebase + articles de la liste de secours pas encore
// importés dans l'éditeur (ajoutés par Claude dans le code). Un article
// retiré du site dans l'admin ("supprime") n'est jamais repris.
async function chargerListe() {
  const snap = await getDocs(query(collection(db, 'blog_public'), where('statut', 'in', ['publie', 'supprime'])));
  const connus = new Set(snap.docs.map(d => d.data().page));
  const publies = snap.docs.filter(d => d.data().statut === 'publie').map(d => versEntree(d.id, d.data()));
  const pasImportes = (BP.ARTICLES_ORIGINE || []).filter(a => !connus.has(a.fichier));
  return publies.concat(pasImportes);
}

function majMeta(nom, valeur, attr = 'name') {
  const m = document.querySelector(`meta[${attr}="${nom}"]`);
  if (m && valeur) m.setAttribute('content', valeur);
}

function rendreArticle(a, estNouvellePage) {
  const h1 = document.querySelector('.page-hero h1');
  const titreStatique = h1 ? h1.textContent.trim() : '';
  if (h1) h1.textContent = a.titre;
  // V10-027 : titre pour Google (60 caractères maximum) s'il est rempli.
  if (a.titreSeo) {
    document.title = a.titreSeo;
    majMeta('og:title', document.title, 'property');
  } else if (estNouvellePage || titreStatique !== a.titre) {
    document.title = `${a.titre} | Cabots de Fernelmont`.length <= 60 ? `${a.titre} | Cabots de Fernelmont` : a.titre;
    majMeta('og:title', document.title, 'property');
  }
  majMeta('description', a.resume);
  majMeta('og:description', a.resume, 'property');
  if (a.image && /^https:\/\//.test(a.image)) { majMeta('og:image', a.image, 'property'); majMeta('twitter:image', a.image); }
  if (estNouvellePage) {
    const adresse = `https://katia-cabots.github.io/lescabotsdefernelmont/${a.fichier}`;
    document.querySelector('link[rel="canonical"]')?.setAttribute('href', adresse);
    majMeta('og:url', adresse, 'property');
  }
  document.body.setAttribute('data-publication', a.date);

  const corps = document.querySelector('.article-body');
  if (!corps) return;
  const aside = corps.querySelector('.a-lire-aussi');
  if (aside && a.liens.length) aside.dataset.articles = a.liens.join(',');
  const image = R.mediaSur(a.image)
    ? `<figure class="article-illustration"><img src="${R.esc(a.image)}" alt="${R.esc(a.imageAlt)}" loading="lazy" decoding="async">` +
      (a.imageCredit ? `<figcaption>${R.enLigne(a.imageCredit)}</figcaption>` : '') + '</figure>'
    : '';
  corps.innerHTML = `<p class="article-date">Publié le ${R.dateLisible(a.date)} · par Katia</p>` + image + R.versHtml(a.contenu);
  if (aside) corps.appendChild(aside);
}

function introuvable() {
  const h1 = document.querySelector('.page-hero h1');
  if (h1) h1.textContent = 'Article introuvable';
  const corps = document.querySelector('.article-body');
  if (corps) corps.innerHTML = '<p>Cet article n\'existe pas ou n\'est plus en ligne. <a href="infos-canines.html">Voir tous les articles du blog</a>.</p>';
  const meta = document.createElement('meta');
  meta.name = 'robots'; meta.content = 'noindex';
  document.head.appendChild(meta);
}

// V10-043 : empreinte de la liste affichée (titre, date, résumé, page), pour
// ne redessiner la page Blog que si Firebase change réellement quelque chose.
const empreinte = () => JSON.stringify(BP.articlesPublies().map(a => [a.fichier, a.date, a.titre, a.resume]));

async function demarrer() {
  const conteneurListe = document.getElementById('blogListe');
  const avant = conteneurListe ? empreinte() : '';
  try {
    const liste = await chargerListe();
    if (liste.length) BP.utiliser(liste);
  } catch (e) { /* on garde la liste déjà affichée */ }

  // Page "Blog" : déjà affichée par blog-programme.js ; mise à jour si besoin.
  if (conteneurListe) {
    if (empreinte() !== avant || !conteneurListe.querySelector('.blog-item')) BP.afficherListe(conteneurListe);
    return;
  }

  // Page d'un article
  const estNouvellePage = fichierCourant === 'article.html';
  const slug = estNouvellePage ? (params.get('a') || '') : fichierCourant.replace(/\.html$/, '');
  if (!/^[\w-]{1,90}$/.test(slug)) { if (estNouvellePage) introuvable(); return; }
  let article = null;
  try {
    const snap = await getDoc(doc(db, 'blog_public', slug));
    if (snap.exists()) article = { statut: snap.data().statut, ...versEntree(snap.id, snap.data()) };
  } catch (e) { /* brouillon (non lisible) ou Firebase indisponible */ }

  if (article) {
    if (article.statut !== 'publie' || !BP.estPublie(article.date)) { location.replace('infos-canines.html'); return; }
    rendreArticle(article, estNouvellePage);
  } else if (estNouvellePage) {
    introuvable(); return;
  } else {
    BP.protegerArticle(); // pas encore dans Firebase : date écrite dans la page
  }
  BP.afficherALireAussi();
}

demarrer();
