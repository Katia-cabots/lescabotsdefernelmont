// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-056
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-025 — ADMIN : sous-onglet « Blog public » (onglet Blog)
// --------------------------------------------------------------------------
// Règle d'Hélène pour tous ses sites : le blog visible sans connexion est
// toujours modifiable par l'Admin ET le Super Admin (ajouter, modifier,
// retirer du site, remettre en ligne, supprimer).
// - Les articles d'origine (pages blog-xxx.html) sont importés une fois
//   dans Firebase (bouton d'import) ; ensuite, c'est le texte de Firebase
//   qui s'affiche sur leur page. Un article d'origine n'est jamais effacé,
//   seulement « retiré du site » (sa page renvoie alors vers le blog).
// - Les nouveaux articles ont une page article.html?a=adresse.
// - Mise en forme simple, sans HTML : voir assets/blog-rendu.js.
// Collection Firestore : blog_public (règles V10-025).
// ==========================================================================
import {
  db, doc, getDoc, setDoc, deleteDoc, collection, getDocs, serverTimestamp
} from "./firebase-config.js?v=V10-056";

const R = window.BlogRendu;
const $ = id => document.getElementById(id);
let articles = [];       // { id, ...données }
let quiSuisJe = 'admin';

// V10-027 : limites Google fixées dans le code (règle d'Hélène) : titre pour
// Google 60 caractères maximum, description 155 maximum (aussi dans les règles Firestore).
const MAX_TITRE_SEO = 60;
const MAX_DESCRIPTION = 155;

function couper(texte, max) {
  const t = String(texte || '').trim();
  if (t.length <= max) return t;
  const c = t.slice(0, max - 1);
  return c.slice(0, Math.max(c.lastIndexOf(' '), max - 20)).replace(/[\s,;:.]+$/, '') + '…';
}

const AIDE = `Mise en forme : ligne vide = nouveau paragraphe · ## Titre de partie · ### Sous-titre · - élément de liste · 1. élément numéroté · **gras** · [texte du lien](https://adresse ou contact.html) · [[image adresse | description | légende]] · [[video adresse-de-la-video.mp4 | adresse-de-l-image | légende]]`;

function etat(a) {
  if (a.statut === 'supprime') return { cle: 'retire', texte: 'Retiré du site', classe: 'badge-neutral' };
  if (a.statut === 'brouillon') return { cle: 'brouillon', texte: 'Brouillon', classe: 'badge-neutral' };
  if (a.datePublication > R.aujourdhui()) return { cle: 'programme', texte: `Programmé le ${R.dateLisible(a.datePublication)}`, classe: 'badge-warn' };
  return { cle: 'publie', texte: 'En ligne', classe: 'badge-ok' };
}

function ligne(a) {
  const e = etat(a);
  const retire = e.cle === 'retire';
  const origine = a.page !== `article.html?a=${a.id}`;
  return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${R.esc(a.titre)}</div>
        <div class="data-sub">${R.dateLisible(a.datePublication)} · <span class="badge ${e.classe}">${e.texte}</span></div>
        <div class="data-sub">${R.esc((a.resume || '').slice(0, 120))}${(a.resume || '').length > 120 ? '…' : ''}</div>
      </div>
      <div class="data-actions">
        ${e.cle === 'publie' ? `<a class="btn-sm" href="${R.esc(a.page)}" target="_blank" rel="noopener"><i class="ico ico-external-link" aria-hidden="true"></i> Voir</a>` : ''}
        <button class="btn-sm" type="button" data-on-click="window.apercuBlogPublic('${a.id}')"><i class="ico ico-eye" aria-hidden="true"></i> Aperçu</button>
        ${retire ? '' : `<button class="btn-sm" type="button" data-on-click="window.editerBlogPublic('${a.id}')">Modifier</button>`}
        ${retire
          ? `<button class="btn-sm" type="button" data-on-click="window.remettreBlogPublic('${a.id}')">Remettre en ligne</button>` +
            (origine ? '' : `<button class="btn-sm danger" type="button" data-on-click="window.effacerBlogPublic('${a.id}')">Supprimer définitivement</button>`)
          : `<button class="btn-sm danger" type="button" data-on-click="window.retirerBlogPublic('${a.id}')">Retirer du site</button>`}
      </div>
    </div>`;
}

async function charger() {
  const zone = $('listeBlogPublic');
  if (!zone) return;
  try {
    const snap = await getDocs(collection(db, 'blog_public'));
    articles = snap.docs.map(d => ({ id: d.id, ...d.data() }))
      .sort((a, b) => (b.datePublication || '').localeCompare(a.datePublication || ''));
  } catch (e) {
    zone.innerHTML = `<div class="empty-state">Lecture impossible (${R.esc(e.code || e.message)}).</div>`;
    return;
  }
  const actifs = articles.filter(a => a.statut !== 'supprime');
  const retires = articles.filter(a => a.statut === 'supprime');
  construireFiltres(actifs);
  afficherFiltres();
  $('listeBlogPublicRetires').innerHTML = retires.length ? retires.map(ligne).join('') : '<div class="empty-state">Aucun article retiré.</div>';
  $('btnVoirBlogPublicRetires').textContent = `Voir les articles retirés du site (${retires.length})`;
  afficherImport();
  proposerAlignementDates();
}

// --- V10-054 : filtres au-dessus de la liste (titre, statut, mois) -----------
// Le filtre reste en place quand la liste se recharge après une modification.
const FILTRE = { texte: '', statut: '', mois: '' };
const MOIS_FR = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const sansAccent = t => String(t || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const cleMois = a => /^\d{4}-\d{2}/.test(a.datePublication || '') ? a.datePublication.slice(0, 7) : 'sans';
const libelleMois = c => c === 'sans' ? 'Sans date' : MOIS_FR[+c.slice(5, 7) - 1] + ' ' + c.slice(0, 4);
let actifsFiltres = [];

function construireFiltres(actifs) {
  actifsFiltres = actifs;
  const z = $('filtresBlogPublic');
  if (!z) return;
  const mois = [...new Set(actifs.map(cleMois))].sort();
  if (FILTRE.mois && !mois.includes(FILTRE.mois)) FILTRE.mois = '';
  const opt = (v, l, cur) => `<option value="${R.esc(v)}"${v === cur ? ' selected' : ''}>${R.esc(l)}</option>`;
  z.innerHTML = `
    <input type="search" id="fbpTexte" placeholder="Chercher un titre" aria-label="Chercher un titre" value="${R.esc(FILTRE.texte)}">
    <select id="fbpStatut" aria-label="Filtrer par statut">${[['', 'Tous les statuts'], ['brouillon', 'Non planifiés (brouillons)'], ['programme', 'Programmés'], ['publie', 'En ligne']].map(([v, l]) => opt(v, l, FILTRE.statut)).join('')}</select>
    <select id="fbpMois" aria-label="Filtrer par mois de parution">${opt('', 'Tous les mois', FILTRE.mois)}${mois.map(m => opt(m, libelleMois(m), FILTRE.mois)).join('')}</select>
    <button class="btn-sm" type="button" id="fbpEffacer">Effacer les filtres</button>
    <p class="filtres-compte" id="fbpCompte"></p>`;
  $('fbpTexte').addEventListener('input', e => { FILTRE.texte = e.target.value; afficherFiltres(); });
  $('fbpStatut').addEventListener('change', e => { FILTRE.statut = e.target.value; afficherFiltres(); });
  $('fbpMois').addEventListener('change', e => { FILTRE.mois = e.target.value; afficherFiltres(); });
  $('fbpEffacer').addEventListener('click', () => { FILTRE.texte = FILTRE.statut = FILTRE.mois = ''; construireFiltres(actifsFiltres); afficherFiltres(); });
}

function afficherFiltres() {
  const zone = $('listeBlogPublic');
  const t = sansAccent(FILTRE.texte.trim());
  const liste = actifsFiltres.filter(a =>
    (!t || sansAccent(a.titre).includes(t)) &&
    (!FILTRE.statut || etat(a).cle === FILTRE.statut) &&
    (!FILTRE.mois || cleMois(a) === FILTRE.mois));
  zone.innerHTML = liste.length ? liste.map(ligne).join('')
    : `<div class="empty-state">${actifsFiltres.length ? 'Aucun article ne correspond à ces filtres.' : 'Aucun article pour le moment.'}</div>`;
  const n = { brouillon: 0, programme: 0, publie: 0 };
  actifsFiltres.forEach(a => { n[etat(a).cle] = (n[etat(a).cle] || 0) + 1; });
  const c = $('fbpCompte');
  if (c) c.textContent = `${liste.length} article${liste.length > 1 ? 's' : ''} affiché${liste.length > 1 ? 's' : ''} sur ${actifsFiltres.length} : ${n.publie} en ligne, ${n.programme} programmé${n.programme > 1 ? 's' : ''}, ${n.brouillon} brouillon${n.brouillon > 1 ? 's' : ''}.`;
}

// --- Import des articles d'origine (pages blog-xxx.html) -------------------
function aImporter() {
  const source = (window.BlogProgramme && window.BlogProgramme.ARTICLES_ORIGINE) || [];
  return source.filter(a => !articles.some(x => x.id === a.fichier.replace(/\.html$/, '')));
}

function afficherImport() {
  const z = $('blogPublicImport');
  const reste = aImporter();
  if (!reste.length) { z.classList.add('hidden'); return; }
  z.classList.remove('hidden');
  z.innerHTML = `<span>${reste.length} article(s) du site ne sont pas encore modifiables ici. Importez-les une fois : leur texte actuel est copié dans l'éditeur, sans rien changer sur le site.</span>
    <button class="btn-sm primary" type="button" id="btnImporterBlogPublic" style="margin-left:8px;">Importer les articles</button>`;
  $('btnImporterBlogPublic').addEventListener('click', importer);
}

async function importer() {
  const bouton = $('btnImporterBlogPublic');
  bouton.disabled = true;
  const reste = aImporter();
  let ok = 0; const echecs = [];
  for (const a of reste) {
    bouton.textContent = `Import ${ok + echecs.length + 1}/${reste.length}…`;
    try {
      const rep = await fetch(a.fichier + '?import=' + Date.now(), { cache: 'no-store' });
      if (!rep.ok) throw new Error('HTTP ' + rep.status);
      const page = new DOMParser().parseFromString(await rep.text(), 'text/html');
      const corps = page.querySelector('.article-body');
      if (!corps) throw new Error('texte introuvable');
      const liens = (page.querySelector('.a-lire-aussi')?.dataset.articles || '').split(',').filter(Boolean).slice(0, 10);
      const conv = R.depuisHtml(corps);
      const slug = a.fichier.replace(/\.html$/, '');
      await setDoc(doc(db, 'blog_public', slug), {
        titre: (page.querySelector('.page-hero h1')?.textContent || a.titre).trim(),
        resume: couper(page.querySelector('meta[name="description"]')?.getAttribute('content') || a.resume || '', MAX_DESCRIPTION),
        titreSeo: couper((page.querySelector('title')?.textContent || a.titre).trim(), MAX_TITRE_SEO),
        datePublication: a.date, statut: 'publie', page: a.fichier,
        image: conv.image, imageAlt: conv.imageAlt, imageCredit: conv.imageCredit,
        contenu: conv.contenu, liens, origine: 'page-du-site',
        dateMaj: serverTimestamp(), majPar: quiSuisJe
      });
      ok++;
    } catch (e) { echecs.push(`${a.fichier} (${e.code || e.message})`); }
  }
  await charger();
  const z = $('blogPublicImport');
  if (echecs.length) {
    z.classList.remove('hidden');
    z.textContent = `${ok} article(s) importé(s). Échec pour : ${echecs.join(', ')}.`;
  }
}

// --- Éditeur ----------------------------------------------------------------
function ouvrirEditeur(a) {
  const edit = !!a;
  const v = (x) => R.esc(x || '');
  document.getElementById('modalZone').innerHTML = `
    <div class="modal-overlay" id="modalOverlay">
      <div class="modal-box" style="max-width:780px;">
        <h3>${edit ? 'Modifier l\'article du blog public' : 'Nouvel article du blog public'}</h3>
        <div class="field"><label for="bp-titre">Titre</label><input id="bp-titre" maxlength="160" value="${v(a?.titre)}"></div>
        <div class="field"><label for="bp-titre-seo">Titre pour Google (${MAX_TITRE_SEO} caractères maximum)</label><input id="bp-titre-seo" maxlength="${MAX_TITRE_SEO}" value="${v(a?.titreSeo || (a?.titre && a.titre.length <= MAX_TITRE_SEO ? a.titre : ''))}">
          <p style="font-size:0.78rem; color:var(--slate);" id="bp-titre-seo-compte"></p></div>
        <div class="field"><label for="bp-resume">Description pour Google, aussi montrée dans la liste du blog (${MAX_DESCRIPTION} caractères maximum)</label>
          <textarea id="bp-resume" rows="2" maxlength="${MAX_DESCRIPTION}" style="resize:vertical;">${v(a?.resume)}</textarea>
          <p style="font-size:0.78rem; color:var(--slate);" id="bp-resume-compte"></p></div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <div class="field" style="flex:1 1 180px;"><label for="bp-date">Date de parution</label><input type="date" id="bp-date" value="${v(a?.datePublication || R.aujourdhui())}"></div>
          <div class="field" style="flex:1 1 180px;"><label for="bp-statut">État</label>
            <select id="bp-statut">
              <option value="publie"${a?.statut !== 'brouillon' ? ' selected' : ''}>À publier à la date choisie</option>
              <option value="brouillon"${a?.statut === 'brouillon' ? ' selected' : ''}>Brouillon (invisible sur le site)</option>
            </select></div>
        </div>
        <div class="field"><label for="bp-image">Image principale (adresse https://… ou fichier du dossier « assets » du site, facultatif)</label><input id="bp-image" maxlength="500" value="${v(a?.image)}"></div>
        <div style="display:flex; gap:10px; flex-wrap:wrap;">
          <div class="field" style="flex:1 1 220px;"><label for="bp-image-alt">Description de l'image</label><input id="bp-image-alt" maxlength="200" value="${v(a?.imageAlt)}"></div>
          <div class="field" style="flex:1 1 220px;"><label for="bp-image-credit">Crédit de l'image</label><input id="bp-image-credit" maxlength="300" value="${v(a?.imageCredit)}" placeholder="Photo d'illustration"></div>
        </div>
        <div class="field"><label for="bp-contenu">Texte de l'article</label>
          <textarea id="bp-contenu" rows="16" style="resize:vertical; font-family:inherit;">${v(a?.contenu)}</textarea>
          <p style="font-size:0.78rem; color:var(--slate); margin-top:4px;">${R.esc(AIDE)}</p></div>
        <p id="bp-statut-msg" style="font-size:0.85rem; color:var(--slate); white-space:pre-line;"></p>
        <div id="bp-apercu" class="article-body hidden" style="border:1px solid #EAE2D3; border-radius:var(--radius); padding:16px; margin-bottom:12px; background:var(--white);"></div>
        <div class="modal-actions">
          <button class="btn-sm" type="button" data-on-click="window.fermerModal()">Annuler</button>
          <button class="btn-sm" type="button" id="bp-voir"><i class="ico ico-eye" aria-hidden="true"></i> Aperçu</button>
          <button class="btn-sm primary" type="button" id="bp-enregistrer">Enregistrer</button>
        </div>
      </div>
    </div>`;
  const compte = () => {
    $('bp-resume-compte').textContent = `${$('bp-resume').value.length} / ${MAX_DESCRIPTION} caractères`;
    $('bp-titre-seo-compte').textContent = `${$('bp-titre-seo').value.length} / ${MAX_TITRE_SEO} caractères`;
  };
  $('bp-resume').addEventListener('input', compte); $('bp-titre-seo').addEventListener('input', compte); compte();
  // Titre pour Google proposé à partir du titre tant qu'il est vide.
  $('bp-titre').addEventListener('change', () => { if (!$('bp-titre-seo').value.trim()) { $('bp-titre-seo').value = couper($('bp-titre').value, MAX_TITRE_SEO); compte(); } });
  $('bp-voir').addEventListener('click', () => {
    const z = $('bp-apercu');
    z.innerHTML = rendu(lireFormulaire());
    z.classList.remove('hidden');
    z.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  });
  $('bp-enregistrer').addEventListener('click', () => enregistrer(a));
}

function lireFormulaire() {
  return {
    titre: $('bp-titre').value.trim(), resume: $('bp-resume').value.trim(),
    titreSeo: $('bp-titre-seo').value.trim(),
    datePublication: $('bp-date').value, statut: $('bp-statut').value,
    image: $('bp-image').value.trim(), imageAlt: $('bp-image-alt').value.trim(),
    imageCredit: $('bp-image-credit').value.trim(), contenu: $('bp-contenu').value.replace(/\s+$/, '')
  };
}

function rendu(a) {
  const img = R.mediaSur(a.image)
    ? `<figure class="article-illustration"><img src="${R.esc(a.image)}" alt="${R.esc(a.imageAlt)}">${a.imageCredit ? `<figcaption>${R.enLigne(a.imageCredit)}</figcaption>` : ''}</figure>` : '';
  return `<h2 style="margin-top:0;">${R.esc(a.titre)}</h2><p class="article-date">Publié le ${R.dateLisible(a.datePublication)} · par Katia</p>${img}${R.versHtml(a.contenu)}`;
}

async function enregistrer(ancien) {
  const msg = t => { $('bp-statut-msg').textContent = t; };
  const d = lireFormulaire();
  if (!d.titre) { msg('Indiquez un titre.'); return; }
  if (!d.contenu) { msg('Écrivez le texte de l\'article.'); return; }
  if (!d.titreSeo) d.titreSeo = couper(d.titre, MAX_TITRE_SEO);
  if (d.titreSeo.length > MAX_TITRE_SEO) { msg(`Le titre pour Google ne peut pas dépasser ${MAX_TITRE_SEO} caractères.`); return; }
  if (!d.resume) { msg('Écrivez la description pour Google.'); return; }
  if (d.resume.length > MAX_DESCRIPTION) { msg(`La description ne peut pas dépasser ${MAX_DESCRIPTION} caractères.`); return; }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.datePublication)) { msg('Choisissez une date de parution.'); return; }
  if (d.image && !R.mediaSur(d.image)) { msg('L\'adresse de l\'image doit commencer par https:// ou être un fichier du dossier « assets » du site.'); return; }
  let id = ancien?.id;
  let page = ancien?.page;
  if (!id) {
    const base = R.slugifier(d.titre);
    id = base; let n = 2;
    while (articles.some(x => x.id === id) || (await getDoc(doc(db, 'blog_public', id))).exists()) id = `${base}-${n++}`;
    page = `article.html?a=${id}`;
  }
  const donnees = {
    ...d, page, liens: ancien?.liens || [], dateMaj: serverTimestamp(), majPar: quiSuisJe
  };
  if (ancien?.origine) donnees.origine = ancien.origine;
  $('bp-enregistrer').disabled = true;
  try {
    await setDoc(doc(db, 'blog_public', id), donnees);
    window.fermerModal();
    await charger();
  } catch (e) {
    msg('Enregistrement impossible : ' + (e.code || e.message));
    $('bp-enregistrer').disabled = false;
  }
}

async function changerStatut(id, statut) {
  const a = articles.find(x => x.id === id);
  if (!a) return;
  const { id: _, ...donnees } = a;
  await setDoc(doc(db, 'blog_public', id), { ...donnees, statut, dateMaj: serverTimestamp(), majPar: quiSuisJe });
  await charger();
}

window.chargerBlogPublic = charger;
window.editerBlogPublic = (id) => ouvrirEditeur(articles.find(x => x.id === id));
window.apercuBlogPublic = (id) => {
  const a = articles.find(x => x.id === id);
  if (!a) return;
  document.getElementById('modalZone').innerHTML = `
    <div class="modal-overlay" id="modalOverlay"><div class="modal-box" style="max-width:780px;">
      <div class="article-body">${rendu(a)}</div>
      <div class="modal-actions"><button class="btn-sm" type="button" data-on-click="window.fermerModal()">Fermer</button></div>
    </div></div>`;
};
window.retirerBlogPublic = async (id) => {
  if (!confirm('Retirer cet article du site ? Il ne sera plus visible, mais vous pourrez le remettre en ligne.')) return;
  await changerStatut(id, 'supprime');
};
window.remettreBlogPublic = async (id) => changerStatut(id, 'publie');
window.effacerBlogPublic = async (id) => {
  if (!confirm('Supprimer définitivement cet article ? Cette action ne peut pas être annulée.')) return;
  await deleteDoc(doc(db, 'blog_public', id));
  await charger();
};

export function initialiserBlogPublic(identifiant) {
  quiSuisJe = identifiant || 'admin';
  $('btnNouvelArticlePublic')?.addEventListener('click', () => ouvrirEditeur(null));
  $('btnVoirBlogPublicRetires')?.addEventListener('click', () => $('listeBlogPublicRetires').classList.toggle('hidden'));
}

// ==========================================================================
// V10-030 — ALERTE « BIENTÔT PLUS D'ARTICLES » (règle d'Hélène, tous ses sites)
// --------------------------------------------------------------------------
// V10-031 : pour l'Admin ET le Super Admin (choix d'Hélène) : un bandeau s'affiche quand le dernier
// article programmé du blog public paraît dans moins de SEMAINES_MIN
// semaines (ou s'il n'y a plus d'article à venir). Les articles retirés et
// les brouillons ne comptent pas.
// ==========================================================================
const SEMAINES_MIN = 4;

export async function verifierStockArticles() {
  try {
    const snap = await getDocs(collection(db, 'blog_public'));
    const pages = new Set();
    const dates = [];
    snap.docs.forEach(d => {
      const x = d.data();
      pages.add(x.page);
      if (x.statut === 'publie') dates.push(x.datePublication);
    });
    (window.BlogProgramme?.ARTICLES_ORIGINE || []).forEach(a => { if (!pages.has(a.fichier)) dates.push(a.date); });
    const auj = R.aujourdhui();
    const futurs = dates.filter(d => d > auj).sort();
    const dernier = futurs[futurs.length - 1] || null;
    const limite = new Date(auj + 'T12:00:00');
    limite.setDate(limite.getDate() + SEMAINES_MIN * 7);
    const limiteIso = limite.toISOString().slice(0, 10);
    if (dernier && dernier >= limiteIso) return;
    const bandeau = document.createElement('div');
    bandeau.id = 'bandeauStockArticles';
    bandeau.className = 'banner-alert';
    bandeau.style.cssText = 'margin:0 0 14px; display:flex; gap:10px; align-items:center; flex-wrap:wrap;';
    bandeau.innerHTML = '<span><i class="ico ico-file-text" aria-hidden="true"></i> ' +
      (dernier
        ? `Blog public : plus que ${futurs.length} article(s) programmé(s), le dernier paraît le ${R.dateLisible(dernier)}. Pensez à en préparer de nouveaux.`
        : 'Blog public : plus aucun article programmé. Pensez à en préparer de nouveaux.') + '</span>';
    document.querySelector('.tab-bar')?.before(bandeau);
  } catch (e) { /* sans importance */ }
}

// ==========================================================================
// V10-033 — DATES DES ARTICLES D'ORIGINE À RÉALIGNER
// --------------------------------------------------------------------------
// Quand Claude change dans le code la date de parution d'un article d'origine
// (page blog-xxx.html déjà importée dans l'éditeur), l'éditeur garde
// l'ancienne date. Ce bandeau propose de reprendre la date du code, en un
// clic, pour l'Admin ou le Super Admin. Rien n'est changé sans ce clic.
// ==========================================================================
export function proposerAlignementDates() {
  const z = $('blogPublicImport');
  if (!z) return;
  const origine = window.BlogProgramme?.ARTICLES_ORIGINE || [];
  const ecarts = articles.filter(a => a.statut !== 'supprime' && a.origine === 'page-du-site').map(a => {
    const code = origine.find(o => o.fichier === a.page);
    return code && code.date !== a.datePublication ? { a, date: code.date } : null;
  }).filter(Boolean);
  document.getElementById('blocAlignerDates')?.remove();
  if (!ecarts.length) return;
  const bloc = document.createElement('div');
  bloc.id = 'blocAlignerDates';
  bloc.className = 'banner-alert';
  bloc.style.cssText = 'margin-bottom:12px;';
  bloc.innerHTML = `<span>${ecarts.length} article(s) ont une nouvelle date de parution sur le site (une semaine différente pour chacun). Mettez l'éditeur à jour pour qu'il affiche les mêmes dates.</span>
    <button class="btn-sm primary" type="button" id="btnAlignerDates" style="margin-left:8px;">Mettre les dates à jour</button>`;
  z.after(bloc);
  $('btnAlignerDates').addEventListener('click', async () => {
    $('btnAlignerDates').disabled = true;
    for (const { a, date } of ecarts) {
      const { id, ...donnees } = a;
      await setDoc(doc(db, 'blog_public', id), { ...donnees, datePublication: date, dateMaj: serverTimestamp(), majPar: quiSuisJe });
    }
    bloc.remove();
    await charger();
  });
}
