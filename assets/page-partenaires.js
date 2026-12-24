// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-055
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page partenaires.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  import { db, collection, getDocs } from "./firebase-config.js?v=V10-055";
  import { lienTelephone } from "./regles-club.js?v=V10-055";
  // V10-014 : liens et images acceptés seulement en https (ou images du site).
  const lienSur = u => /^https?:\/\//i.test(u || '') ? u : '';
  const imageSure = u => /^(https:\/\/|assets\/)/i.test(u || '') ? u : '';

  window.toggleDetailPartenaire = (i) => {
    const detail = document.getElementById(`pt-detail-${i}`);
    const fleche = document.getElementById(`pt-fleche-${i}`);
    const lienPlus = document.getElementById(`pt-plus-${i}`);
    const ouvert = detail.classList.toggle('ouvert');
    fleche.classList.toggle('ouvert', ouvert);
    if (lienPlus) lienPlus.textContent = ouvert ? 'Réduire' : 'Cliquer ici pour en savoir plus';
  };

  function echapper(str) {
    if (str === null || str === undefined) return '';
    return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  async function chargerPartenaires() {
    const wrap = document.getElementById('pt-liste');
    try {
      const snap = await getDocs(collection(db, 'partenaires'));
      const partenaires = [];
      snap.forEach(d => partenaires.push(d.data()));
      partenaires.sort((a, b) => (a.nom || '').localeCompare(b.nom || '', 'fr'));

      if (partenaires.length === 0) {
        wrap.innerHTML = '<p style="color:var(--slate);">Aucun partenaire à afficher pour l\'instant.</p>';
        return;
      }
      wrap.innerHTML = partenaires.map((p, i) => `
        <div class="partenaire-row" id="pt-row-${i}" data-partenaire="${i}">
          ${imageSure(p.photoURL) ? `<div class="partenaire-row-photo"><img src="${echapper(imageSure(p.photoURL))}" alt="${echapper(p.nom)}"></div>` : ''}
          <div class="partenaire-row-body">
            <h3>${echapper(p.nom)}</h3>
            ${p.apercu ? `<p class="partenaire-apercu">${echapper(p.apercu)}</p>` : ''}
            <span class="partenaire-lien-plus" id="pt-plus-${i}">Cliquer ici pour en savoir plus</span>
            <div class="partenaire-row-detail" id="pt-detail-${i}">
              ${p.adresse ? `<p class="partenaire-adresse"><i class="ico ico-map-pin" aria-hidden="true"></i> ${echapper(p.adresse)}</p>` : ''}
              ${lienTelephone(p.telephone) ? `<p class="partenaire-adresse"><i class="ico ico-phone" aria-hidden="true"></i> <a href="${lienTelephone(p.telephone)}" data-sans-depli="1">${echapper(p.telephone)}</a></p>` : ''}
              ${p.description ? `<p class="partenaire-desc">${echapper(p.description)}</p>` : ''}
              ${lienSur(p.lien) ? `<a class="btn btn-primary" href="${echapper(lienSur(p.lien))}" target="_blank" rel="noopener" data-sans-depli="1">Visiter le site</a>` : ''}
            </div>
          </div>
          <span class="partenaire-fleche" id="pt-fleche-${i}">▾</span>
        </div>`).join('');
    } catch (e) {
      wrap.innerHTML = '<p style="color:var(--slate);">Impossible de charger les partenaires pour le moment.</p>';
    }
  }
  // V10-021 : clic géré ici (plus de onclick dans le HTML, interdit par la CSP).
  document.getElementById('pt-liste')?.addEventListener('click', (e) => {
    if (e.target.closest('[data-sans-depli]')) return;
    const ligne = e.target.closest('[data-partenaire]');
    if (ligne) window.toggleDetailPartenaire(Number(ligne.dataset.partenaire));
  });
  chargerPartenaires();
