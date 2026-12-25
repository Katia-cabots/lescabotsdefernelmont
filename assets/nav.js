// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-065
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Menu du téléphone (bouton à trois traits).
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
(function () {
  const toggle = document.querySelector('.nav-toggle');
  const nav = document.getElementById('main-nav');
  if (!toggle || !nav) return;
  toggle.addEventListener('click', () => {
    const isOpen = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', isOpen);
  });
})();

// =====================================================================
// RÈGLE FIXE D'HÉLÈNE (V10-045) : compteur de pages SANS cookie.
// Une page vue ajoute +1 au compteur du jour pour cette page, et +1 pour
// la provenance (Google, Facebook, direct…) à l'arrivée sur le site.
// Rien n'est écrit sur l'appareil du visiteur (ni cookie, ni stockage
// local), aucune adresse IP ni identifiant n'est enregistré.
// V10-065 : sur un appareil où quelqu'un s'est déjà connecté, l'espace
// membre ou l'admin a noté sa seule catégorie (localStorage
// « cabots_stats_categorie » : m = membre, a = admin, x = Super Admin).
// Les vues sont alors comptées à part (clés « m-… », « a-… ») ; celles du
// Super Admin ne sont jamais comptées. Sans catégorie : visiteur.
// Collection Firestore "stats_vues" : documents « AAAA-MM-JJ__cle »,
// champs n, jour, cle. Lecture réservée au super admin.
// =====================================================================
(function () {
  var PROJET = 'cabots-de-fernelmont-901ee';
  var CLE_API = 'AIzaSyC29dcTbC4PZ_zc5tF6fovc0s_3BZeupXU';
  try {
    if (navigator.webdriver || !/github\.io$/.test(location.hostname)) return;
    var chemin = location.pathname.replace(/^\/lescabotsdefernelmont\//i, '').replace(/^\//, '');
    var page = chemin.replace(/\.html$/, '').replace(/\//g, '-') || 'index';
    if (page === 'article') {
      var s = new URLSearchParams(location.search).get('a') || '';
      page = s ? 'blog-' + s : 'blog';
    }
    page = page.toLowerCase().replace(/[^a-z0-9-]/g, '').slice(0, 85);
    if (!page || /^(admin|espace-membre|connexion|corps-mail-invitation)$/.test(page)) return;
    var cat = '';
    try { cat = localStorage.getItem('cabots_stats_categorie') || ''; } catch (e) {}
    if (cat === 'x') return;
    var prefixe = (cat === 'm' || cat === 'a') ? cat + '-' : '';
    var cles = ['p-' + page];
    var ref = '';
    try { ref = document.referrer ? new URL(document.referrer).hostname : ''; } catch (e) {}
    if (ref !== location.hostname) {
      var src = !ref ? 'direct'
        : /(^|\.)google\./.test(ref) ? 'google'
        : /bing\.|duckduckgo|ecosia|qwant|yahoo/.test(ref) ? 'autre-moteur'
        : /facebook\.|fb\.|messenger/.test(ref) ? 'facebook'
        : /instagram\./.test(ref) ? 'instagram'
        : 'autre-site';
      cles.push('s-' + src);
    }
    cles = cles.map(function (c) { return prefixe + c; });
    var d = new Date();
    var jour = new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels' }).format(d);
    var base = 'projects/' + PROJET + '/databases/(default)/documents/stats_vues/';
    var writes = cles.map(function (c) {
      return {
        update: { name: base + jour + '__' + c, fields: { jour: { stringValue: jour }, cle: { stringValue: c } } },
        updateMask: { fieldPaths: ['jour', 'cle'] },
        updateTransforms: [{ fieldPath: 'n', increment: { integerValue: '1' } }]
      };
    });
    fetch('https://firestore.googleapis.com/v1/projects/' + PROJET + '/databases/(default)/documents:commit?key=' + CLE_API, {
      method: 'POST', keepalive: true, credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ writes: writes })
    }).catch(function () {});
  } catch (e) {}
})();
