// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-043
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page index.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  import { afficherAvis } from "./avis-public.js?v=V10-043";
  afficherAvis(document.getElementById('avis-accueil'), 3, document.getElementById('blocAvisAccueil'));
