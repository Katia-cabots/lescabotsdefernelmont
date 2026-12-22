// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-031
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page livre-or.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  import { db, collection, addDoc, getDocs, query, where, serverTimestamp } from "./firebase-config.js?v=V10-031";

  function echapper(str) {
    if (!str) return '';
    return str.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  }

  async function chargerLivreOr() {
    const wrap = document.getElementById('lo-liste');
    try {
      const snap = await getDocs(query(collection(db, 'livre_or'), where('approuve', '==', true)));
      const messages = [];
      snap.forEach(d => messages.push(d.data()));
      messages.sort((a, b) => (b.dateEnvoi?.seconds || 0) - (a.dateEnvoi?.seconds || 0));

      if (messages.length === 0) {
        wrap.innerHTML = '<p style="color:var(--slate);">Soyez le premier à laisser un mot !</p>';
        return;
      }
      wrap.innerHTML = messages.map(m => `
        <div style="border-top:1px solid #E3E7EB; padding:14px 0;">
          <strong style="color:var(--navy-dark);">${echapper(m.prenom)} ${echapper(m.nom)}</strong>
          ${m.message ? `<p style="margin:6px 0 0; color:var(--ink); white-space:pre-wrap;">${echapper(m.message)}</p>` : ''}
        </div>`).join('');
    } catch (e) {
      wrap.innerHTML = '<p style="color:var(--slate);">Impossible de charger les messages pour le moment.</p>';
    }
  }
  chargerLivreOr();
  // V10-014 : avis des membres et lien Google réglé dans l'admin.
  import("./avis-public.js?v=V10-031").then(m => {
    m.afficherAvis(document.getElementById('avis-liste'));
    m.appliquerLienAvisGoogle();
  });

  document.getElementById('formLivreOr').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statutEl = document.getElementById('lo-statut');
    const btn = document.getElementById('lo-submit');
    const nom = document.getElementById('lo-nom').value.trim();
    const prenom = document.getElementById('lo-prenom').value.trim();
    const message = document.getElementById('lo-message').value.trim();

    if (!nom || !prenom) {
      statutEl.className = 'cf-statut err';
      statutEl.textContent = 'Le nom et le prénom sont obligatoires.';
      return;
    }

    btn.disabled = true;
    statutEl.className = 'cf-statut';
    statutEl.textContent = 'Envoi en cours...';
    try {
      await addDoc(collection(db, 'livre_or'), {
        nom, prenom, message, approuve: false, dateEnvoi: serverTimestamp()
      });
      document.getElementById('formLivreOr').reset();
      statutEl.classList.add('ok');
      statutEl.textContent = 'Merci pour votre message ! Il apparaîtra ici dès sa validation par Katia.';
    } catch (err) {
      statutEl.classList.add('err');
      statutEl.textContent = "Une erreur est survenue, merci de réessayer plus tard.";
    }
    btn.disabled = false;
  });
