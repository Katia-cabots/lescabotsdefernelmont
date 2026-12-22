// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-031
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page espace-membre.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
      btn.classList.add('active');
      document.getElementById('panel-' + btn.dataset.tab).classList.remove('hidden');
      if (btn.dataset.tab === 'messages' && window.marquerMessagesLusDepuisAccordeon) {
        window.marquerMessagesLusDepuisAccordeon();
      }
      if (btn.dataset.tab === 'blog' && window.marquerBlogLu) {
        window.marquerBlogLu();
      }
      if (btn.dataset.tab === 'dogsitting' && window.marquerDogSittingVu) {
        window.marquerDogSittingVu();
      }
      if (btn.dataset.tab === 'rdv' && window.marquerRdvVu) {
        window.marquerRdvVu();
      }
    });
  });

  document.getElementById('ds-conditions-toggle').addEventListener('click', () => {
    const texte = document.getElementById('ds-conditions-texte');
    const chevron = document.getElementById('ds-conditions-chevron');
    texte.classList.toggle('hidden');
    chevron.textContent = texte.classList.contains('hidden') ? '▾' : '▴';
  });

  document.getElementById('btnVoirBoutiqueComplete')?.addEventListener('click', () => {
    document.querySelector('.tab-btn[data-tab="boutique"]').click();
  });
