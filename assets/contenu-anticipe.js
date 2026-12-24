// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-055
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// AFFICHAGE SANS « SAUT » (règle d'Hélène, en dur sur tous ses sites)
// --------------------------------------------------------------------------
// Les textes modifiables par l'admin (data-contenu-id) et les cartes
// d'activités ne doivent jamais apparaître d'abord dans leur ancienne version,
// puis changer sous les yeux du visiteur quand Firebase répond.
// 1. Ce script, chargé dans <head>, masque ces zones (sans décaler la page).
// 2. Dès que la page est lue, il applique la dernière version connue
//    (copie gardée dans ce navigateur) et les montre aussitôt.
// 3. contenu-dynamique.js applique ensuite la version Firebase et met la
//    copie à jour. Au plus tard après 1,5 s, tout est montré quoi qu'il arrive.
// Données gardées : uniquement les textes publics du site (aucune donnée
// personnelle), dans le navigateur du visiteur.
// ==========================================================================
(function () {
  var CLE = 'cabots_contenu_site_v1';
  var racine = document.documentElement;
  racine.classList.add('contenu-en-attente');
  var montrer = function () { racine.classList.remove('contenu-en-attente'); };
  setTimeout(montrer, 1500);

  function renumeroter() {
    var n = 0;
    document.querySelectorAll('.activity-card').forEach(function (carte) {
      if (carte.style.display === 'none') return;
      n += 1;
      var el = carte.querySelector('.num-index');
      if (el) el.textContent = String(n).padStart(2, '0');
    });
  }

  // contenu = { textes: { id: texte }, visibilite: { id: true|false } }
  function appliquer(contenu) {
    document.querySelectorAll('[data-contenu-id]').forEach(function (el) {
      if (!el.hasAttribute('data-contenu-defaut')) el.setAttribute('data-contenu-defaut', el.textContent);
      var id = el.getAttribute('data-contenu-id');
      var texte = contenu.textes && contenu.textes[id];
      el.textContent = texte ? texte : el.getAttribute('data-contenu-defaut');
    });
    Object.keys(contenu.visibilite || {}).forEach(function (id) {
      var carte = document.getElementById(id + '-carte');
      if (carte) carte.style.display = contenu.visibilite[id] === false ? 'none' : '';
    });
    renumeroter();
  }

  function lire() { try { return JSON.parse(localStorage.getItem(CLE) || 'null'); } catch (e) { return null; } }
  function garder(contenu) { try { localStorage.setItem(CLE, JSON.stringify(contenu)); } catch (e) { /* stockage refusé */ } }

  window.ContenuSite = { appliquer: appliquer, garder: garder, montrer: montrer, renumeroter: renumeroter };

  // « interactive » arrive dès que la page est lue, AVANT le chargement de
  // Firebase (DOMContentLoaded, lui, attend les modules et donc Firebase).
  var dejaFait = false;
  function auPlusTot() {
    if (dejaFait || document.readyState === 'loading') return;
    dejaFait = true;
    var copie = lire();
    if (copie) { appliquer(copie); montrer(); }
  }
  document.addEventListener('readystatechange', auPlusTot);
  document.addEventListener('DOMContentLoaded', auPlusTot);
})();
