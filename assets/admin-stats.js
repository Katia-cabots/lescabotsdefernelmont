// Projet : Lar-allegria — Version V01-084
// Onglet Paramètres > Statistiques (super admin) : lecture du compteur de
// pages sans cookie (collection stats_vues, voir assets/nav.js).
import { auth, db, doc, getDoc, getDocs, collection, query, where, onAuthStateChanged } from './firebase-config.js';

const zone = document.getElementById('statsZone');
const periode = document.getElementById('statsPeriode');
const NOMS = {
  index: 'Accueil', club: 'Le club', katia: 'Katia', activites: 'Activités', tarifs: 'Tarifs', 'infos-canines': 'Infos canines',
  partenaires: 'Partenaires', 'livre-or': "Livre d'or", contact: 'Contact', blog: 'Blog (liste)',
  '404': 'Page introuvable (404)', cgv: 'CGV', confidentialite: 'Confidentialité'
};
const SOURCES = { google: 'Google', 'autre-moteur': 'Autre moteur de recherche', facebook: 'Facebook',
  instagram: 'Instagram', 'autre-site': 'Autre site', direct: 'Accès direct (lien, favori, adresse tapée)' };
const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nomPage = c => NOMS[c] || (c.startsWith('blog-') ? 'Article : ' + c.slice(5).replace(/-/g, ' ') : c);
const jourBxl = d => new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels' }).format(d);
let estSuper = false, charge = false;

function tableau(titre, lignes, total) {
  if (!lignes.length) return `<h3>${esc(titre)}</h3><p class="muted">Pas encore de chiffres.</p>`;
  const max = Math.max(...lignes.map(l => l[1]));
  return `<h3>${esc(titre)}</h3><table class="stats-table"><thead><tr><th scope="col">Élément</th><th scope="col">Vues</th><th scope="col">Part</th></tr></thead><tbody>` +
    lignes.map(([nom, n]) => `<tr><td>${esc(nom)}</td><td><span class="stats-barre" style="--l:${Math.round(n / max * 100)}%"></span>${n}</td><td>${total ? Math.round(n / total * 100) : 0}&nbsp;%</td></tr>`).join('') +
    '</tbody></table>';
}

async function charger() {
  if (!estSuper) return;
  charge = true;
  zone.innerHTML = '<p class="muted">Chargement…</p>';
  const jours = Number(periode.value) || 30;
  const debut = jourBxl(new Date(Date.now() - (jours - 1) * 864e5));
  try {
    const snap = await getDocs(query(collection(db, 'stats_vues'), where('jour', '>=', debut)));
    // V10-065 : vues séparées par catégorie. Sans préfixe = visiteur ;
    // « m- » = membre ; « a- » = admin. Les vues du Super Admin ne sont
    // jamais comptées. Les tableaux détaillés montrent les visiteurs seuls.
    const pages = {}, sources = {}, parJour = {};
    const parCat = { v: 0, m: 0, a: 0 };
    const pagesCat = {};
    snap.forEach(d => {
      const { cle, n, jour } = d.data();
      if (typeof cle !== 'string' || typeof n !== 'number') return;
      const m = /^(?:([ma])-)?([ps])-(.+)$/.exec(cle);
      if (!m) return;
      const cat = m[1] || 'v', type = m[2], c = m[3];
      if (type === 'p') {
        parCat[cat] += n;
        (pagesCat[c] = pagesCat[c] || { v: 0, m: 0, a: 0 })[cat] += n;
        if (cat === 'v') { pages[c] = (pages[c] || 0) + n; parJour[jour] = (parJour[jour] || 0) + n; }
      } else if (cat === 'v') {
        sources[c] = (sources[c] || 0) + n;
      }
    });
    const total = Object.values(pages).reduce((a, b) => a + b, 0);
    const arrivees = Object.values(sources).reduce((a, b) => a + b, 0);
    const tri = o => Object.entries(o).sort((a, b) => b[1] - a[1]);
    const lp = tri(pages).map(([c, n]) => [nomPage(c), n]);
    const la = lp.filter(l => l[0].startsWith('Article : '));
    const ls = tri(sources).map(([c, n]) => [SOURCES[c] || c, n]);
    const lj = Object.keys(parJour).sort().reverse().map(j => [j.split('-').reverse().join('/'), parJour[j]]);
    const tousCat = parCat.v + parCat.m + parCat.a;
    const lignesCat = Object.entries(pagesCat).sort((x, y) => (y[1].v + y[1].m + y[1].a) - (x[1].v + x[1].m + x[1].a)).slice(0, 25);
    const tableCat = lignesCat.length
      ? '<h3>Qui regarde quelle page</h3><table class="stats-table"><thead><tr><th scope="col">Page</th><th scope="col">Visiteurs</th><th scope="col">Membres</th><th scope="col">Admin</th></tr></thead><tbody>' +
        lignesCat.map(([c, o]) => `<tr><td>${esc(nomPage(c))}</td><td>${o.v}</td><td>${o.m}</td><td>${o.a}</td></tr>`).join('') + '</tbody></table>'
      : '';
    zone.innerHTML = `<div class="stats-chiffres"><div><strong>${parCat.v}</strong><span>vues de visiteurs (hors membres)</span></div><div><strong>${parCat.m}</strong><span>vues de membres</span></div><div><strong>${parCat.a}</strong><span>vues de l'admin</span></div><div><strong>${tousCat ? Math.round(parCat.v / tousCat * 100) : 0}&nbsp;%</strong><span>part des visiteurs</span></div></div>` +
      `<div class="stats-chiffres"><div><strong>${arrivees}</strong><span>arrivées de visiteurs</span></div><div><strong>${total && arrivees ? (total / arrivees).toFixed(1).replace('.', ',') : '0'}</strong><span>pages par arrivée</span></div></div>` +
      '<p class="muted">Vos propres vues (Super Admin) ne sont pas comptées. Un membre ou l\'admin est reconnu sur les appareils où il s\'est déjà connecté ; ailleurs, il compte comme visiteur. Les vues d\'avant le 25/12/2026 sont toutes comptées comme visiteurs.</p>' +
      tableau('Pages les plus vues par les visiteurs', lp.slice(0, 25), total) +
      tableau("D'où viennent les visiteurs", ls, arrivees) +
      tableau('Articles du blog les plus lus par les visiteurs', la.slice(0, 15), total) +
      tableau('Vues de visiteurs par jour', lj, total) +
      tableCat;
  } catch (e) {
    zone.innerHTML = '<p class="muted">Statistiques indisponibles pour le moment.</p>';
  }
}

periode.addEventListener('change', charger);
document.getElementById('sousOngletStatsBtn')?.addEventListener('click', () => { if (!charge) charger(); }); // V10-054 : sous-onglet de « Contenu du site »
onAuthStateChanged(auth, async user => {
  if (!user) return;
  const m = await getDoc(doc(db, 'membres', user.uid));
  estSuper = m.exists() && m.data().role === 'admin' && m.data().identifiant === 'HeleneL';
});
