// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-062
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page tarifs.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  // V10-014 : tarifs lus dans la liste "Services" gérée par Katia dans
  // l'admin (onglet Services). Aucun prix n'est écrit dans cette page.
  import { db, collection, getDocs } from "./firebase-config.js?v=V10-062";
  import { echapper } from "./regles-club.js?v=V10-062";

  const aujourdhui = new Date().toISOString().slice(0, 10);
  const euro = n => Number(n).toFixed(2).replace('.', ',') + ' €';
  const dateFr = iso => /^\d{4}-\d{2}-\d{2}$/.test(iso || '') ? iso.split('-').reverse().join('/') : '';

  function prixHtml(s) {
    const futurActif = typeof s.prixFutur === 'number' && s.dateFutur && s.dateFutur <= aujourdhui;
    const prix = futurActif ? s.prixFutur : s.prix;
    let html = '';
    if (s.prixTexte) html = `<span class="tarif-prix">${echapper(s.prixTexte)}</span>`;
    else if (typeof prix === 'number') html = `<span class="tarif-prix">${euro(prix)}</span>`;
    else html = '<span class="tarif-prix">Sur demande</span>';
    if (s.unite) html += `<span class="tarif-unite">${echapper(s.unite)}</span>`;
    if (typeof s.prixNonMembre === 'number') html += `<span class="tarif-unite">Non-membre : ${euro(s.prixNonMembre)}</span>`;
    if (!futurActif && typeof s.prixFutur === 'number' && dateFr(s.dateFutur)) {
      html += `<span class="tarif-futur">${euro(s.prixFutur)} à partir du ${dateFr(s.dateFutur)}</span>`;
    }
    return html;
  }

  async function chargerTarifs() {
    const wrap = document.getElementById('tarifs-liste');
    try {
      const snap = await getDocs(collection(db, 'services'));
      const services = [];
      snap.forEach(d => services.push(d.data()));
      if (services.length === 0) {
        wrap.innerHTML = '<p style="color:var(--slate);">Les tarifs seront bientôt affichés ici. En attendant, <a href="contact.html">contactez-nous</a>.</p>';
        return;
      }
      const categories = [...new Set(services.map(s => s.categorie || 'Autres'))];
      wrap.innerHTML = categories.map(cat => `
        <div class="tarifs-categorie">
          <h2>${echapper(cat)}</h2>
          <div class="tarifs-grille">
            ${services.filter(s => (s.categorie || 'Autres') === cat).map(s => `
              <article class="tarif-carte">
                <h3>${echapper(s.nom || '')}</h3>
                <div class="tarif-montant">${prixHtml(s)}</div>
                ${s.conditions ? `<p class="tarif-conditions">${echapper(s.conditions)}</p>` : ''}
              </article>`).join('')}
          </div>
        </div>`).join('');
    } catch (e) {
      wrap.innerHTML = '<p style="color:var(--slate);">Impossible d\'afficher les tarifs pour le moment. <a href="contact.html">Contactez-nous</a>.</p>';
    }
  }
  chargerTarifs();
