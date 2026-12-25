// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-065
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Contenu du site sous la responsabilité de Katia Renard (LES BEAUX CABOTS SRL).

import {
  auth, db, onAuthStateChanged, signOut,
  doc, getDoc, getDocAvecReessai, setDoc, getDocs, collection, addDoc, updateDoc, deleteDoc, query, orderBy, where, serverTimestamp, onSnapshot,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider, identifiantVersEmail, enregistrerMotDePasse,
  verifyBeforeUpdateEmail, estEmailTechnique
} from "./firebase-config.js?v=V10-065";
import { meteoPour, alerteMeteo, iconeCode } from "./meteo.js?v=V10-065";
import { BANNIERES_DU_JOUR_ACTIVES } from "./version.js?v=V10-065";
import { estCompteDemo, estEnEssai, champsManquantsEssai, ficheEssaiComplete, prenomInitiale, doitDemanderAvis,
  lienHttpsValide, LIEN_AVIS_GOOGLE_DEFAUT, AVIS_TEXTE_MIN, AVIS_TEXTE_MAX, etoilesHtml, dateCourte } from "./regles-club.js?v=V10-065";

// Ajoute automatiquement une croix de fermeture en haut à droite de chaque
// fenêtre modale qui s'ouvre (en plus du bouton "Fermer/Annuler" existant en
// bas) — utile quand le contenu de la modale dépasse la hauteur de l'écran.
new MutationObserver((mutations) => {
  mutations.forEach(mutation => {
    mutation.addedNodes.forEach(node => {
      if (node.nodeType !== 1) return;
      const overlays = node.classList?.contains('modal-overlay') ? [node] : Array.from(node.querySelectorAll?.('.modal-overlay') || []);
      overlays.forEach(overlay => {
        _modifNonSauvee = false; // nouvelle modale : on repart d'un état "propre"
        const box = overlay.querySelector('.modal-box');
        if (!box || box.querySelector('.modal-close-x')) return;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'modal-close-x';
        btn.setAttribute('aria-label', 'Fermer');
        btn.innerHTML = '&times;';
        btn.onclick = () => overlay.remove();
        box.prepend(btn);
      });
    });
  });
}).observe(document.body, { childList: true, subtree: true });

// --- Avertissement avant de quitter une page/modale sans sauvegarder ---
// _modifNonSauvee passe à true dès qu'un champ est modifié dans une modale ou
// un panneau de saisie ("Mon profil", "Mon chien", etc.), et repasse à false
// dès qu'un bouton de sauvegarde est cliqué. Les champs de recherche/filtre
// (id commençant par "recherche") sont ignorés pour éviter les faux positifs.
let _modifNonSauvee = false;
const MOTS_SAUVEGARDE = /enregistr|sauveg|valider|créer|confirmer|ajouter|chang|envoyer/i;
const MESSAGE_QUITTER_SANS_SAUVER = 'Voulez-vous quitter sans sauvegarder vos modifications ?';

function _marqueModifieSiPertinent(e) {
  if (e.target?.id?.startsWith('recherche')) return;
  if (e.target?.closest?.('.modal-box, .app-panel')) _modifNonSauvee = true;
}
document.addEventListener('input', _marqueModifieSiPertinent, true);
document.addEventListener('change', _marqueModifieSiPertinent, true);

// Fermeture réelle de la page (onglet fermé, rafraîchi, ou navigation vers
// une autre URL comme "Retour au site") : avertissement natif du navigateur
// (son texte exact est imposé par le navigateur, pas personnalisable).
window.addEventListener('beforeunload', (e) => {
  if (_modifNonSauvee) { e.preventDefault(); e.returnValue = ''; }
});

// Fermeture d'une modale (croix, "Fermer"/"Annuler") ou changement d'onglet
// sans avoir sauvegardé : demande confirmation avant de poursuivre.
document.addEventListener('click', (e) => {
  const cible = e.target.closest('button, a, .tab-btn');
  if (!cible) return;
  const texte = (cible.textContent || '').trim();
  if (MOTS_SAUVEGARDE.test(texte)) { _modifNonSauvee = false; return; }
  if (!_modifNonSauvee) return;
  const onclickAttr = cible.getAttribute('data-on-click') || ''; // V10-022 : ex-onclick
  const estFermeture = cible.classList.contains('modal-close-x')
    || cible.classList.contains('tab-btn')
    || onclickAttr.includes('fermerModal')
    || onclickAttr.includes('.remove()');
  if (!estFermeture) return;
  if (!confirm(MESSAGE_QUITTER_SANS_SAUVER)) {
    e.preventDefault();
    e.stopImmediatePropagation();
  } else {
    _modifNonSauvee = false;
  }
}, true);

const JOURS = ["dimanche","lundi","mardi","mercredi","jeudi","vendredi","samedi"];

// IMPORTANT : ne jamais utiliser Date.toISOString() pour obtenir la date du
// jour — ça convertit en UTC et décale d'un jour selon l'heure (surtout le
// soir en Belgique, UTC+2 l'été). Cette fonction reste sur l'heure locale.
function dateISOLocale(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const j = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${j}`;
}
const JOURS_MAJ = { lundi:"Lundi", mardi:"Mardi", mercredi:"Mercredi", jeudi:"Jeudi", vendredi:"Vendredi", samedi:"Samedi", dimanche:"Dimanche" };

const ENTREPRISE_IBAN = 'BE58 7320 5129 6479';
const ENTREPRISE_BIC = 'CREGBEBB';
const TAUX_ACOMPTE_DOGSITTING_MEMBRE = 0.30;

let membreData = null;
let membreUid = null;
let groupesData = [];

// Un chien peut suivre plusieurs groupes (ex: 2 cours/semaine). Rétrocompatible
// avec les fiches qui n'ont que l'ancien champ groupeId (membre créé avant
// l'introduction du champ groupeIds).
function groupeIdsDuMembre(m) {
  if (Array.isArray(m?.groupeIds)) return m.groupeIds.filter(Boolean);
  return m?.groupeId ? [m.groupeId] : [];
}

onAuthStateChanged(auth, async (user) => {
  if (!user) { window.location.href = 'connexion.html'; return; }
  const mDoc = await getDocAvecReessai(doc(db, 'membres', user.uid));
  if (!mDoc.exists() || mDoc.data().role !== 'membre') {
    window.location.href = 'connexion.html';
    return;
  }
  membreUid = user.uid;
  membreData = mDoc.data();
  // V10-065 : catégorie « membre » pour les statistiques de pages (voir
  // assets/nav.js), sans écraser celle d'un Admin ou du Super Admin.
  try { if (!/^[ax]$/.test(localStorage.getItem('cabots_stats_categorie') || '')) localStorage.setItem('cabots_stats_categorie', 'm'); } catch (e) {}
  setTimeout(afficherEtatEmailConnexion, 0); // V10-006 : état de l'adresse e-mail de connexion
  activerBlocsRepliables();

  // Message de sécurité affiché une seule fois, juste après la toute
  // première connexion du membre (voir connexion.html qui pose ce
  // marqueur). sessionStorage s'efface tout seul à la fermeture de l'onglet
  // — largement suffisant pour ne le montrer qu'à ce moment précis.
  if (sessionStorage.getItem('cabots_premiere_connexion') === '1') {
    sessionStorage.removeItem('cabots_premiere_connexion');
    document.getElementById('blocPremiereConnexion')?.classList.remove('hidden');
  }
  document.getElementById('btnFermerPremiereConnexion')?.addEventListener('click', () => {
    document.getElementById('blocPremiereConnexion').classList.add('hidden');
  });

  // Alerte bien visible sur l'accueil si le règlement n'a pas encore été
  // approuvé — reste affichée tant que ce n'est pas fait (pas de bouton
  // pour la fermer sans agir).
  if (!membreData.reglementApprouve) {
    document.getElementById('blocRoiNonSigne')?.classList.remove('hidden');
  }
  document.getElementById('btnAllerAuReglement')?.addEventListener('click', () => {
    document.querySelector('.tab-btn[data-tab="reglement"]')?.click();
  });

  // Changement de mot de passe trimestriel obligatoire (1er janvier, avril,
  // juillet, octobre) — pour tous les membres, sans exception.
  const derniereMajMdp = membreData.dateDernierChangementMdp ? new Date(membreData.dateDernierChangementMdp) : null;
  if (!derniereMajMdp || derniereMajMdp < dateLimiteMdpActuelle()) {
    ouvrirModalMdpObligatoireMembre();
  } else {
    // Avertissement préventif (non bloquant) dans les 7 jours avant la
    // prochaine échéance, pour éviter d'être pris au dépourvu le jour J.
    const prochaine = prochaineDateLimiteMdp();
    const joursRestants = Math.ceil((prochaine - new Date()) / (1000 * 60 * 60 * 24));
    if (joursRestants <= 7) {
      document.getElementById('dateLimiteMdpAffichee').textContent = prochaine.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' });
      document.getElementById('blocAvertissementMdp')?.classList.remove('hidden');
    }
  }

  // Bannières Noël / Nouvel An, visibles de tous les membres : 24→25
  // décembre inclus (V10-002, avant : dès le 20), puis 28 décembre→2
  // janvier inclus (la 2e période
  // chevauche le changement d'année, d'où le OR sur mois 11/jour>=28 ou
  // mois 0/jour<=2). Voir espace-membre.html pour les divs correspondantes.
  // Protégé par try/catch (comme le bloc équivalent côté admin) : purement
  // décoratif, ça ne doit jamais pouvoir bloquer le reste de la page.
  // V10-006 : plus aucune bannière côté membres. Le code et les images
  // sont conservés : repasser BANNIERES_DU_JOUR_ACTIVES à true dans
  // version.js pour les réactiver.
  if (BANNIERES_DU_JOUR_ACTIVES) try {
    const aujourdhui = new Date();
    const mois = aujourdhui.getMonth();
    const jour = aujourdhui.getDate();
    if (mois === 11 && jour >= 24 && jour <= 25) {
      document.getElementById('banniereNoelMembre')?.classList.remove('hidden');
    }
    if ((mois === 11 && jour >= 28) || (mois === 0 && jour <= 2)) {
      document.getElementById('banniereNouvelAnMembre')?.classList.remove('hidden');
    }
    // Journée mondiale contre l'abandon des animaux de compagnie : dernier
    // samedi de juin, recalculé chaque année (27/06 en 2026, mais ce n'est
    // pas une date fixe — ex: 28/06 en 2025, 26/06 en 2027...). On part du
    // 30 juin et on recule jusqu'au premier samedi rencontré.
    const finJuin = new Date(aujourdhui.getFullYear(), 5, 30); // juin = mois 5 (0-indexé)
    finJuin.setDate(finJuin.getDate() - ((finJuin.getDay() + 1) % 7)); // getDay(): dimanche=0..samedi=6
    if (mois === finJuin.getMonth() && jour === finJuin.getDate()) {
      document.getElementById('banniereAbandonAnimauxMembre')?.classList.remove('hidden');
    }
    if (mois === 6 && jour === 21) { // 6 = juillet — Fête nationale belge
      document.getElementById('banniere21JuilletFeteNatMembre')?.classList.remove('hidden');
    }
  } catch (err) {
    console.error('Erreur dans l\'affichage des bannières du jour (sans impact sur le reste de la page) :', err);
  }

  // Dernière activité : mise à jour à chaque ouverture de page (pas
  // seulement à la connexion), y compris quand la session était déjà
  // ouverte depuis avant. Silencieux, sans impact sur rien d'autre.
  updateDoc(doc(db, 'membres', membreUid), { derniereActivite: new Date().toISOString() }).catch(() => {});

  // Chantier refonte membres : accès Cours / Dog Sitting / Boutique
  // indépendants. Un membre déjà existant sans champ accesCours/accesBoutique
  // (pas encore touché par la migration) est considéré y avoir accès par
  // défaut — même logique de sécurité que côté admin.
  const aAccesCours = membreData.accesCours !== undefined ? !!membreData.accesCours : true;
  const aAccesBoutique = membreData.accesBoutique !== undefined ? !!membreData.accesBoutique : true;

  if (membreData.archive) {
    // Ancien membre (compte archivé) : accès restreint à la Boutique et,
    // si autorisé, au Dog Sitting uniquement (et seulement si le membre y a
    // encore droit) — tout le reste (cours, profil, blog, messages,
    // règlement...) reste masqué.
    document.querySelectorAll('.tab-btn').forEach(btn => {
      const garder = (btn.dataset.tab === 'boutique' && aAccesBoutique) || (btn.dataset.tab === 'dogsitting' && membreData.accesDogSitting);
      btn.classList.toggle('hidden', !garder);
      btn.classList.remove('active');
    });
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.add('hidden'));
    const premierOnglet = aAccesBoutique ? 'boutique' : (membreData.accesDogSitting ? 'dogsitting' : null);
    if (premierOnglet) {
      document.querySelector(`.tab-btn[data-tab="${premierOnglet}"]`)?.classList.add('active');
      document.getElementById('panel-' + premierOnglet)?.classList.remove('hidden');
    }
    if (aAccesBoutique) chargerBoutiqueMembre();
    if (membreData.accesDogSitting) {
      document.getElementById('tabDogSittingBtn')?.classList.remove('hidden');
      chargerDogSittingMembre();
    }
    return;
  }

  // Onglets/panneaux dont la visibilité dépend du profil d'accès.
  document.getElementById('tabReglementBtn')?.classList.toggle('hidden', !aAccesCours);
  document.getElementById('tabBlogBtn')?.classList.toggle('hidden', !aAccesCours);
  document.getElementById('tabBoutiqueBtn')?.classList.toggle('hidden', !aAccesBoutique);
  document.getElementById('panelHistoriquePresencesWrap')?.classList.toggle('hidden', !aAccesCours);
  if (!aAccesCours) document.getElementById('tabAbonnementBtn')?.classList.add('hidden');

  afficherAccueil();
  // V10-014 : bandeau du cours d'essai et demande d'avis.
  try { renderEssaiMembre(); initAvisMembre(); } catch (err) { console.error('Essai / avis :', err); }

  const idsGroupesMembre = groupeIdsDuMembre(membreData);
  if (idsGroupesMembre.length > 0) {
    const docsGroupes = await Promise.all(idsGroupesMembre.map(id => getDoc(doc(db, 'groupes', id))));
    groupesData = docsGroupes.filter(d => d.exists()).map(d => ({ id: d.id, ...d.data() }));
  }
  if (groupesData.length > 0) {
    afficherGroupe();
    // Protégé par try/catch : cette fonction est l'init la plus "lourde"
    // de la page (plusieurs lectures Firestore + écritures d'absences
    // automatiques) — avant ce correctif, le moindre souci ici (réseau,
    // permissions...) faisait planter cet appel `await` non protégé,
    // ce qui interrompait TOUT le reste de l'initialisation de l'espace
    // membre (onglets, abonnement, bannières, etc.), puisque rien
    // n'englobe onAuthStateChanged dans un try/catch global.
    try {
      await afficherProchainsCours();
    } catch (err) {
      console.error('Erreur lors du chargement de "Mes prochains cours" :', err);
    }
  } else {
    // Pas (encore) de groupe hebdo précis assigné : les panneaux "Mon
    // groupe" et "Mes prochains cours" n'ont pas de sens tant qu'aucun
    // créneau n'est choisi (indépendant de l'accès Cours lui-même, qui peut
    // déjà être activé — voir "Mon abonnement" juste en dessous).
    document.getElementById('panelGroupeWrap').classList.add('hidden');
    document.getElementById('panelCoursWrap').classList.add('hidden');
  }

  document.getElementById('panelAbonnementWrap').classList.toggle('hidden', !aAccesCours);
  if (aAccesBoutique && !aAccesCours) {
    document.getElementById('blocBoutiqueEnAvant').classList.remove('hidden');
    afficherApercuBoutique();
  } else {
    document.getElementById('blocBoutiqueEnAvant').classList.add('hidden');
  }

  chargerServicesMembre();
  chargerRdv();
  chargerChat();
  afficherAlerteMessage();
  afficherSurpriseAnniversaireKatia();
  chargerVideosMembre();
  chargerBlogMembre();
  chargerHistoriquePresencesMembre();
  if (aAccesCours) chargerCarteAbonnementMembre();
  chargerRoiMembre();
  chargerEnqueteAnonyme();
  initNotifications();
});

document.getElementById('chatSendMembre').addEventListener('click', envoyerMessageMembre);
document.getElementById('chatInputMembre').addEventListener('keydown', (e) => {
  if (e.key === 'Enter') envoyerMessageMembre();
});

document.getElementById('logoutBtn').addEventListener('click', () => signOut(auth).then(() => window.location.href = 'connexion.html'));

const REGEX_MOT_DE_PASSE = /^[A-Za-z0-9]+$/;
function motDePasseValide(valeur) { return REGEX_MOT_DE_PASSE.test(valeur || ''); }
const MESSAGE_MDP_INVALIDE = "Le mot de passe ne peut contenir que des lettres et des chiffres (pas de caractère spécial, espace ou accent).";

// Trimestre en cours : le 1er janvier, avril, juillet et octobre. Si le mot
// de passe n'a jamais été changé depuis la dernière de ces dates, un
// changement est imposé à la connexion (voir onAuthStateChanged plus haut).
function dateLimiteMdpActuelle() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const bornes = [new Date(annee, 0, 1), new Date(annee, 3, 1), new Date(annee, 6, 1), new Date(annee, 9, 1)];
  let derniere = new Date(annee - 1, 9, 1);
  for (const b of bornes) { if (b <= maintenant) derniere = b; }
  return derniere;
}

// Prochaine échéance (toujours dans le futur, contrairement à
// dateLimiteMdpActuelle qui donne la dernière déjà passée) — sert
// uniquement à prévenir à l'avance, pas à déclencher le blocage.
function prochaineDateLimiteMdp() {
  const maintenant = new Date();
  const annee = maintenant.getFullYear();
  const bornes = [new Date(annee, 0, 1), new Date(annee, 3, 1), new Date(annee, 6, 1), new Date(annee, 9, 1), new Date(annee + 1, 0, 1)];
  for (const b of bornes) { if (b > maintenant) return b; }
  return bornes[bornes.length - 1];
}

async function executerChangementMdpMembre(mdpActuel, mdpNouveau, mdpConfirmer, statutEl) {
  statutEl.style.color = 'var(--slate)';

  if (!mdpActuel || !mdpNouveau || !mdpConfirmer) {
    statutEl.style.color = '#B3432B';
    statutEl.textContent = 'Merci de remplir les 3 champs.';
    return false;
  }
  if (mdpNouveau.length < 10) {
    statutEl.style.color = '#B3432B';
    statutEl.textContent = 'Le nouveau mot de passe doit faire au moins 10 caractères.';
    return false;
  }
  if (!motDePasseValide(mdpNouveau)) {
    statutEl.style.color = '#B3432B';
    statutEl.textContent = MESSAGE_MDP_INVALIDE;
    return false;
  }
  if (mdpNouveau !== mdpConfirmer) {
    statutEl.style.color = '#B3432B';
    statutEl.textContent = 'Les deux nouveaux mots de passe ne correspondent pas.';
    return false;
  }

  statutEl.style.color = 'var(--slate)';
  statutEl.textContent = 'Modification en cours...';
  try {
    // Firebase exige une ré-authentification récente pour un changement de
    // mot de passe — on revalide donc l'ancien mot de passe juste avant.
    // V10-006 : adresse réelle de connexion (identifiant technique, ou
    // e-mail lié par le membre).
    const credential = EmailAuthProvider.credential(auth.currentUser.email || identifiantVersEmail(membreData.identifiant), mdpActuel);
    await reauthenticateWithCredential(auth.currentUser, credential);
    await updatePassword(auth.currentUser, mdpNouveau);
    // Garde la référence du mot de passe à jour pour le Super Admin SEUL
    // (collection "mots_de_passe", jamais lisible par Katia — V10-001), et
    // note la date pour le changement trimestriel obligatoire.
    await enregistrerMotDePasse(membreUid, mdpNouveau);
    await updateDoc(doc(db, 'membres', membreUid), {
      dateDernierChangementMdp: new Date().toISOString()
    });
    membreData.dateDernierChangementMdp = new Date().toISOString();
    statutEl.style.color = '#2F6B4F';
    statutEl.textContent = 'Mot de passe changé avec succès. Utilisez-le à votre prochaine connexion.';
    return true;
  } catch (err) {
    statutEl.style.color = '#B3432B';
    statutEl.textContent = err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password'
      ? 'Le mot de passe actuel saisi est incorrect.'
      : 'Erreur : ' + (err.code || err.message || err);
    return false;
  }
}

function ouvrirModalMdpObligatoireMembre() {
  const html = `
    <div class="modal-overlay" id="modalOverlayMdpOblige">
      <div class="modal-box">
        <h3><i class="ico ico-lock" aria-hidden="true"></i> Changement de mot de passe requis</h3>
        <p style="color:var(--ink);">Pour la sécurité de tous, le club impose de changer son mot de passe chaque trimestre (1er janvier, 1er avril, 1er juillet, 1er octobre). Merci de définir un nouveau mot de passe pour continuer.</p>
        <ol style="font-size:0.88rem; color:var(--slate); padding-left:20px; margin-bottom:14px;">
          <li>Entrez votre mot de passe actuel</li>
          <li>Choisissez un nouveau mot de passe (lettres/chiffres, min. 10 caractères)</li>
          <li>Confirmez-le puis cliquez sur "Changer mon mot de passe"</li>
        </ol>
        <div class="field"><label>Mot de passe actuel</label><input type="password" id="mdpo-actuel" autocomplete="current-password"></div>
        <div class="form-grid">
          <div class="field"><label>Nouveau mot de passe</label><input type="password" id="mdpo-nouveau" autocomplete="new-password"></div>
          <div class="field"><label>Confirmer</label><input type="password" id="mdpo-confirmer" autocomplete="new-password"></div>
        </div>
        <button class="btn-sm primary" id="mdpo-save">Changer mon mot de passe</button>
        <p id="mdpo-statut" style="font-size:0.85rem; margin-top:8px;"></p>
        <p style="font-size:0.82rem; color:var(--slate); margin-top:14px; padding-top:12px; border-top:1px solid #E3E7EB;">
          Vous ne vous souvenez plus de votre mot de passe actuel ?
          <a href="https://wa.me/32494051796" target="_blank" rel="noopener">Contactez Katia sur WhatsApp</a>
          ou appelez le <a href="tel:+32494051796">0032 494 05 17 96</a> — elle pourra vous en attribuer un nouveau.
        </p>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('mdpo-save').addEventListener('click', async () => {
    const statutEl = document.getElementById('mdpo-statut');
    const ok = await executerChangementMdpMembre(
      document.getElementById('mdpo-actuel').value,
      document.getElementById('mdpo-nouveau').value,
      document.getElementById('mdpo-confirmer').value,
      statutEl
    );
    if (ok) setTimeout(() => document.getElementById('modalOverlayMdpOblige')?.remove(), 1200);
  });
}

document.getElementById('btnChangerMdpMembre').addEventListener('click', async () => {
  const statutEl = document.getElementById('mp-mdpStatut');
  const ok = await executerChangementMdpMembre(
    document.getElementById('mp-mdpActuel').value,
    document.getElementById('mp-mdpNouveau').value,
    document.getElementById('mp-mdpConfirmer').value,
    statutEl
  );
  if (ok) {
    document.getElementById('mp-mdpActuel').value = '';
    document.getElementById('mp-mdpNouveau').value = '';
    document.getElementById('mp-mdpConfirmer').value = '';
  }
});

function nomsChiensActifs() {
  return (membreData.chiens || []).filter(c => !c.archive).map(c => c.nom).filter(Boolean).join(', ');
}

function afficherAccueil() {
  document.getElementById('membreNom').textContent = membreData.nomMaitre || '';
  document.getElementById('chienNom').textContent = nomsChiensActifs();
  const badgeAbo = membreData.abonnementPaye
    ? `<span class="badge badge-ok">${membreData.coursRestants ?? 0} cours restants</span>`
    : `<span class="badge badge-danger">Abonnement non payé</span>`;
  const badgeCotis = membreData.cotisationPayee
    ? `<span class="badge badge-ok">Cotisation à jour</span>`
    : `<span class="badge badge-warn">Cotisation à régler</span>`;
  document.getElementById('badgesAbo').innerHTML = badgeAbo + ' ' + badgeCotis;
  afficherRappelAbonnement();
  afficherRappelCotisation();
  preremplirMonProfil();
  afficherMesChiens();
  chargerHistoriquePaiementsMembre();
  chargerBoutiqueMembre();
  chargerCampagnesMembre();
  document.getElementById('tabDogSittingBtn')?.classList.toggle('hidden', !membreData.accesDogSitting);
  if (membreData.accesDogSitting) chargerDogSittingMembre();
}

function afficherRappelAbonnement() {
  const zone = document.getElementById('zoneAbonnementRappel');
  const reste = membreData.coursRestants ?? 0;

  if (reste > 2) { zone.innerHTML = ''; return; }

  if (reste <= 0) {
    zone.innerHTML = `<div class="banner-alert" style="background:#FBEAEA; border-color:#E3B4B4; color:#8A2E2E;">Votre abonnement est épuisé, vous ne pouvez plus vous inscrire à un cours. Contactez Katia pour renouveler.</div>`;
    return;
  }

  if (membreData.abonnementRenouvellement) {
    zone.innerHTML = `<div class="banner-alert">Il vous reste ${reste} cours — vous avez indiqué : <strong>${membreData.abonnementRenouvellement === 'oui' ? 'je souhaite renouveler' : 'je ne souhaite pas renouveler'}</strong>. Katia s'en occupe.</div>`;
    return;
  }

  // La demande interactive (boutons Oui/Non) reste affichée tant que le
  // membre n'a pas répondu, à 2 comme à 1 cours restant — pas de nouvelle
  // demande séparée, juste la même qui continue jusqu'à réponse ou jusqu'à
  // l'abonnement épuisé (0 cours, où on bloque les réservations à la place).
  zone.innerHTML = `
    <div class="banner-alert">
      Il vous reste ${reste} cours sur votre abonnement. Souhaitez-vous le renouveler (11 cours) ?
      <div class="presence-btns">
        <button class="btn-sm primary" data-on-click="window.repondreAbonnement('oui')">Oui, je renouvelle</button>
        <button class="btn-sm" data-on-click="window.repondreAbonnement('non')">Non, pas pour l'instant</button>
      </div>
    </div>`;
}

window.repondreAbonnement = async (reponse) => {
  await updateDoc(doc(db, 'membres', membreUid), { abonnementRenouvellement: reponse });
  membreData.abonnementRenouvellement = reponse;
  afficherRappelAbonnement();

  // Prévient Katia par message (comme un message de chat normal, donc
  // visible avec le point rouge habituel sur l'onglet Messages) pour
  // qu'elle sache si elle peut préparer la facture d'abonnement (11 cours)
  // ou non.
  const reste = membreData.coursRestants ?? 0;
  const texteAuto = reponse === 'oui'
    ? `Renouvellement d'abonnement : je souhaite renouveler pour 11 cours (il me reste ${reste} cours actuellement).`
    : `Renouvellement d'abonnement : je ne souhaite pas renouveler pour l'instant (il me reste ${reste} cours actuellement).`;
  await addDoc(collection(db, 'conversations', membreUid, 'messages'), {
    texte: texteAuto, expediteur: 'membre', dateEnvoi: new Date().toISOString(), lu: false
  });
  await setDoc(doc(db, 'conversations', membreUid), {
    dernierMessage: texteAuto, dateDernierMessage: new Date().toISOString(), nonLuAdmin: true
  }, { merge: true });
  chargerChat();
};

function afficherRappelCotisation() {
  const zone = document.getElementById('zoneCotisation');
  if (!membreData.cotisationDateEcheance) { zone.innerHTML = ''; return; }
  const aujourdhui = new Date(); aujourdhui.setHours(0,0,0,0);
  const dansUnMois = new Date(aujourdhui); dansUnMois.setMonth(aujourdhui.getMonth() + 1);
  const echeance = new Date(membreData.cotisationDateEcheance + 'T00:00:00');
  const dateLabel = echeance.toLocaleDateString('fr-BE', { day: 'numeric', month: 'long', year: 'numeric' });

  const infoDate = `<p style="font-size:0.85rem; color:var(--slate); margin:0 0 8px;">Vous êtes en ordre de cotisation jusqu'au <strong>${dateLabel}</strong>.</p>`;

  if (echeance > dansUnMois) { zone.innerHTML = infoDate; return; }

  if (membreData.cotisationRenouvellement) {
    zone.innerHTML = infoDate + `<div class="banner-alert">Cotisation jusqu'au ${dateLabel} — vous avez indiqué : <strong>${membreData.cotisationRenouvellement === 'oui' ? 'je souhaite renouveler' : 'je ne souhaite pas renouveler'}</strong>. Katia s'en occupe.</div>`;
    return;
  }

  zone.innerHTML = infoDate + `
    <div class="banner-alert">
      Votre cotisation arrive à échéance le ${dateLabel}. Souhaitez-vous la renouveler ?
      <div class="presence-btns">
        <button class="btn-sm primary" data-on-click="window.repondreCotisation('oui')">Oui, je renouvelle</button>
        <button class="btn-sm" data-on-click="window.repondreCotisation('non')">Non, pas cette année</button>
      </div>
    </div>`;
}

window.repondreCotisation = async (reponse) => {
  await updateDoc(doc(db, 'membres', membreUid), { cotisationRenouvellement: reponse });
  membreData.cotisationRenouvellement = reponse;
  afficherRappelCotisation();
};

function afficherGroupe() {
  document.getElementById('zoneGroupe').innerHTML = groupesData.map(g => `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(g.nom)}</div>
        <div class="data-sub">Jour et horaire : ${JOURS_MAJ[g.jour]}, ${g.heureDebut}–${g.heureFin}</div>
      </div>
    </div>`).join('');
}

function prochainesOccurrences(jourGroupe, nombre) {
  const indexJour = JOURS.indexOf(jourGroupe);
  const dates = [];
  let d = new Date();
  d.setHours(0,0,0,0);
  while (dates.length < nombre) {
    if (d.getDay() === indexJour) dates.push(new Date(d));
    d.setDate(d.getDate() + 1);
  }
  return dates;
}

async function afficherProchainsCours() {
  const annulSnap = await getDocs(collection(db, 'annulations'));
  const annulations = {};
  annulSnap.forEach(d => { annulations[d.id] = d.data(); });

  const confirmSnap = await getDocs(collection(db, 'confirmations'));
  const confirmations = {};
  confirmSnap.forEach(d => { confirmations[d.id] = d.data(); });

  const exceptionsSnap = await getDocs(collection(db, 'exceptions_horaire'));
  const exceptionsHoraire = {};
  exceptionsSnap.forEach(d => { exceptionsHoraire[d.id] = d.data(); });

  const presSnap = await getDocs(query(collection(db, 'presences'), where('uid', '==', membreUid)));
  const presences = {};
  presSnap.forEach(d => { presences[d.id] = d.data(); });

  const wrap = document.getElementById('zoneCours');

  // Un chien peut suivre plusieurs groupes : on calcule les prochaines
  // occurrences de CHAQUE groupe, puis on fusionne et on trie par date
  // avant l'affichage, pour obtenir une liste unique "Mes prochains cours"
  // mélangeant tous les groupes du membre.
  const lignesAvecDate = [];
  for (const groupeData of groupesData) {
    const dates = prochainesOccurrences(groupeData.jour, 2);

    // Si un cours a été déplacé vers une autre date (pluie, chaleur...), on
    // affiche directement la nouvelle date à la place de l'ancienne — la
    // date d'origine est gardée juste pour l'indiquer au membre.
    const occurrencesEffectives = dates.map(d => {
      const dateISO = dateISOLocale(d);
      const ex = exceptionsHoraire[`${groupeData.id}_${dateISO}`];
      if (ex && ex.nouvelleDateISO && ex.nouvelleDateISO !== dateISO) {
        return { date: new Date(ex.nouvelleDateISO + 'T00:00:00'), dateISOOriginal: dateISO };
      }
      return { date: d, dateISOOriginal: null };
    });

    const lignesDuGroupe = await Promise.all(occurrencesEffectives.map(async ({ date: d, dateISOOriginal }) => {
    const dateISO = dateISOLocale(d);
    const dateLabel = d.toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' });
    const cleAnnul = `${groupeData.id}_${dateISO}`;
    const clePres = `${groupeData.id}_${dateISO}_${membreUid}`;
    const annule = annulations[cleAnnul];
    const confirme = confirmations[cleAnnul];
    const exceptionH = exceptionsHoraire[cleAnnul];
    const heureDebutEffective = exceptionH ? exceptionH.nouvelleHeureDebut : groupeData.heureDebut;
    const heureFinEffective = exceptionH ? exceptionH.nouvelleHeureFin : groupeData.heureFin;
    const presence = presences[clePres];
    const m = await meteoPour(dateISO, heureDebutEffective);
    const alerte = alerteMeteo(m);
    const meteoBadge = m ? `<span class="badge badge-neutral">${iconeCode(m.code)} ${m.temperature}°C · pluie ${m.pluie}%</span>` : '<span class="badge badge-neutral">Météo indisponible</span>';
    const confirmeBadge = confirme && !annule ? '<span class="badge badge-ok"><i class="ico ico-circle-check" aria-hidden="true"></i> Confirmé par Katia</span>' : '';
    const deplaceBadge = dateISOOriginal ? `<span class="badge badge-warn"><i class="ico ico-shuffle" aria-hidden="true"></i> Déplacé depuis le ${new Date(dateISOOriginal + 'T00:00:00').toLocaleDateString('fr-BE', { day: 'numeric', month: 'long' })}</span>` : '';

    if (annule) {
      return { date: d, html: `
      <div class="data-row">
        <div class="data-main">
          <div class="data-title">${capitalize(dateLabel)} — ${heureDebutEffective}${groupesData.length > 1 ? ` (${escapeHtml(groupeData.nom)})` : ''}</div>
          <div class="data-sub"><span class="badge badge-danger">Cours annulé — ${escapeHtml(annule.motif)}</span> ${meteoBadge}</div>
        </div>
      </div>` };
    }

    let statutHtml;
    const heureCours = new Date(`${dateISO}T${heureDebutEffective}:00`);
    const delaiDepasse = new Date() >= new Date(heureCours.getTime() - 24 * 60 * 60 * 1000);

    if (presence) {
      if (presence.statut === 'present') {
        const heureLimiteAnnul = new Date(heureCours.getTime() - 60 * 60 * 1000); // 1h avant le cours
        const encoreTemps = new Date() < heureLimiteAnnul;

        if (!delaiDepasse && (membreData.coursRestants ?? 0) <= 0) {
          // V10-001 : carte épuisée → plus de réponse possible (pas de dette).
          statutHtml = `<span class="badge badge-ok">Présence confirmée</span><br>
            <span class="badge badge-danger" style="margin-top:4px;">Abonnement épuisé — contactez Katia</span>`;
        } else if (!delaiDepasse) {
          // Plus de 24h avant le cours : changement d'avis totalement libre,
          // sans justificatif ni validation admin.
          statutHtml = `<span class="badge badge-ok">Présence confirmée</span>
            <button class="btn-sm" style="margin-top:6px; display:block;" data-on-click="window.repondrePresence('${dateISO}','absent','${groupeData.id}')">Changer pour absent</button>
            <p style="font-size:0.76rem; color:var(--slate-light); margin-top:4px;">Vous pouvez encore changer d'avis librement jusqu'à 24h avant le cours.</p>`;
        } else if (presence.demandeAnnulationStatut === 'attente') {
          statutHtml = `<span class="badge badge-warn">Présence confirmée</span><br>
            <span class="badge badge-neutral" style="margin-top:4px;">Demande d'annulation envoyée — en attente de validation par Katia</span>`;
        } else if (presence.demandeAnnulationStatut === 'refusee') {
          statutHtml = `<span class="badge badge-ok">Présence confirmée</span><br>
            <span style="font-size:0.78rem; color:var(--slate); display:block; margin-top:4px;">Votre demande d'annulation a été refusée par Katia — ce cours compte dans votre abonnement.</span>`;
        } else if (encoreTemps) {
          statutHtml = `<span class="badge badge-ok">Présence confirmée</span>
            <button class="btn-sm" style="margin-top:6px; display:block;" data-on-click="window.ouvrirDemandeAnnulation('${dateISO}','${groupeData.id}')">Annuler ma présence (avec justificatif)</button>
            <p style="font-size:0.76rem; color:var(--slate-light); margin-top:4px;">Possible jusqu'à 1h avant le cours. Katia doit valider pour que le cours ne compte pas dans votre abonnement.</p>`;
        } else {
          statutHtml = '<span class="badge badge-ok">Présence confirmée</span>';
        }
      } else if (presence.statut === 'absent-auto' && presence.horsAbonnement) {
        statutHtml = '<span class="badge badge-neutral">Pas de réponse — non décompté (abonnement épuisé)</span>';
      } else if (presence.statut === 'absent-auto') {
        statutHtml = '<span class="badge badge-warn">Pas de réponse dans les délais — comptabilisé(e) absent(e), ce cours compte dans votre abonnement.</span>';
      } else if (!delaiDepasse && (membreData.coursRestants ?? 0) <= 0) {
        // V10-001 : carte épuisée → plus de réponse possible (pas de dette).
        statutHtml = '<span class="badge badge-neutral">Absence signalée</span> <span class="badge badge-danger">Abonnement épuisé — contactez Katia</span>';
      } else if (!delaiDepasse) {
        // Absence signalée volontairement, mais on est encore à plus de 24h
        // du cours : le membre peut librement revenir sur sa décision.
        statutHtml = `<span class="badge badge-neutral">Absence signalée</span>
          <button class="btn-sm primary" style="margin-top:6px; display:block;" data-on-click="window.repondrePresence('${dateISO}','present','${groupeData.id}')">Changer pour présent</button>
          <p style="font-size:0.76rem; color:var(--slate-light); margin-top:4px;">Vous pouvez encore changer d'avis librement jusqu'à 24h avant le cours.</p>`;
      } else {
        statutHtml = '<span class="badge badge-neutral">Absence signalée</span>';
      }
    } else if (delaiDepasse) {
      // Le délai de 24h avant le cours est dépassé sans réponse : absence automatique.
      // "compteAbonnement" n'est plus écrit ici volontairement (voir
      // firestore.rules) : c'est traiterAbsencesAutomatiques(), côté admin,
      // qui le met à true et décompte réellement l'abonnement — un membre
      // ne doit jamais pouvoir écrire ce champ lui-même.
      // Protégé par try/catch : cette écriture est dans un Promise.all avec
      // toutes les autres dates affichées (voir plus haut) — sans ce
      // try/catch, un échec sur CETTE date (réseau, etc.) aurait fait
      // échouer le Promise.all entier et empêché l'affichage de TOUTES les
      // dates du panneau "Mes prochains cours", pas seulement celle-ci.
      // L'admin rattrape de toute façon ce cas le lendemain via
      // detecterAbsencesNonRepondues() côté admin.
      try {
        await setDoc(doc(db, 'presences', clePres), {
          groupeId: groupeData.id, uid: membreUid, dateISO, statut: 'absent-auto',
          repondu: new Date().toISOString()
        });
      } catch (err) {
        console.error(`Erreur lors de l'enregistrement de l'absence automatique du ${dateISO} :`, err);
      }
      statutHtml = '<span class="badge badge-warn">Pas de réponse dans les délais — comptabilisé(e) absent(e), ce cours compte dans votre abonnement.</span>';
    } else if ((membreData.coursRestants ?? 0) <= 0) {
      statutHtml = '<span class="badge badge-danger">Abonnement épuisé — contactez Katia</span>';
    } else {
      statutHtml = `
        <div class="presence-btns">
          <button class="btn-sm primary" data-on-click="window.repondrePresence('${dateISO}','present','${groupeData.id}')">Je serai présent</button>
          <button class="btn-sm" data-on-click="window.repondrePresence('${dateISO}','absent','${groupeData.id}')">Je serai absent</button>
        </div>
        <p style="font-size:0.76rem; color:var(--slate-light); margin-top:4px;">À confirmer au plus tard 24h avant le cours.</p>`;
    }

    return { date: d, html: `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${capitalize(dateLabel)} — ${heureDebutEffective}${groupesData.length > 1 ? ` (${escapeHtml(groupeData.nom)})` : ''}</div>
        <div class="data-sub">${meteoBadge} ${confirmeBadge} ${deplaceBadge}${!deplaceBadge && exceptionH ? `<span class="badge badge-warn"><i class="ico ico-clock" aria-hidden="true"></i> Horaire exceptionnel (habituellement ${groupeData.heureDebut}–${groupeData.heureFin})</span>` : ''}</div>
        ${exceptionH ? `<p style="font-size:0.8rem; color:var(--slate); font-style:italic; margin-top:4px;">Motif : ${escapeHtml(exceptionH.motif)}</p>` : ''}
        ${alerte ? `<div class="banner-alert" style="margin-top:8px; padding:8px 12px;"><i class="ico ico-triangle-alert" aria-hidden="true"></i> ${alerte.texte}, une annulation est possible.</div>` : ''}
        ${statutHtml}
      </div>
    </div>` };
    }));

    lignesAvecDate.push(...lignesDuGroupe);
  }

  const lignes = lignesAvecDate
    .sort((a, b) => a.date.getTime() - b.date.getTime())
    .map(l => l.html);

  // Cours exceptionnels dans un AUTRE groupe (ajoutés par Katia depuis
  // "Membres" d'un cours) : sans ça, le membre ne voyait ce changement que
  // dans le message de chat automatique, jamais dans sa propre liste de
  // cours à venir — on les affiche donc ici aussi, en plus des cours de son
  // groupe habituel.
  const aujourdhuiPourExceptions = dateISOLocale(new Date());
  const idsGroupesHabituels = groupesData.map(g => g.id);
  const presencesExceptionnelles = Object.values(presences).filter(p =>
    p.exceptionnel && !idsGroupesHabituels.includes(p.groupeId) && p.dateISO >= aujourdhuiPourExceptions
  );
  const lignesExceptionnelles = await Promise.all(presencesExceptionnelles.map(async (p) => {
    const gDoc = await getDoc(doc(db, 'groupes', p.groupeId));
    const g = gDoc.exists() ? gDoc.data() : null;
    const cleAnnul = `${p.groupeId}_${p.dateISO}`;
    const annule = annulations[cleAnnul];
    const dateLabel = new Date(p.dateISO + 'T00:00:00').toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' });

    if (annule) {
      return `
      <div class="data-row">
        <div class="data-main">
          <div class="data-title">${capitalize(dateLabel)} — ${g ? escapeHtml(g.nom) : 'Cours exceptionnel'}</div>
          <div class="data-sub"><span class="badge badge-danger">Cours annulé — ${escapeHtml(annule.motif)}</span></div>
        </div>
      </div>`;
    }

    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${capitalize(dateLabel)} — ${g ? escapeHtml(g.nom) : 'Cours exceptionnel'}${g ? ` (${g.heureDebut}–${g.heureFin})` : ''}</div>
        <div class="data-sub">
          <span class="badge badge-warn"><i class="ico ico-repeat" aria-hidden="true"></i> Ajout exceptionnel dans ce groupe</span>
          <span class="badge badge-ok">Présence confirmée</span>
        </div>
      </div>
    </div>`;
  }));

  wrap.innerHTML = lignes.join('') + lignesExceptionnelles.join('');
}

window.repondrePresence = async (dateISO, statut, groupeId) => {
  // V10-001 : carte épuisée → le membre ne peut plus répondre du tout
  // (ni présent, ni absent). Aucune dette : les cours sans réponse ne sont
  // pas décomptés tant que la carte n'est pas renouvelée.
  if ((membreData.coursRestants ?? 0) <= 0) {
    alert('Votre abonnement est épuisé. Contactez Katia pour le renouveler avant de vous inscrire à un cours.');
    return;
  }
  const cle = `${groupeId}_${dateISO}_${membreUid}`;
  try {
    // merge:true (et non un setDoc classique qui réécrit tout le document) :
    // si ce cours a déjà été décompté entre-temps côté admin
    // (compteAbonnement:true), un setDoc complet effacerait ce champ en
    // l'absence de merge — un champ qu'un membre n'a pas le droit de
    // toucher (voir firestore.rules) — et Firestore refuserait toute
    // l'écriture, laissant le changement d'avis du membre sans effet
    // visible. Avec merge:true, seuls les champs listés ici sont touchés.
    await setDoc(doc(db, 'presences', cle), {
      groupeId, uid: membreUid, dateISO, statut,
      repondu: new Date().toISOString()
    }, { merge: true });
  } catch (err) {
    // Avant ce correctif, un échec ici restait totalement invisible pour le
    // membre : le clic ne semblait "rien faire". On l'affiche clairement
    // maintenant pour qu'il sache que ça n'a pas marché et puisse réessayer
    // ou contacter Katia, au lieu de croire (à tort) avoir changé d'avis.
    console.error('Erreur lors de l\'enregistrement de la réponse de présence :', err);
    alert('Votre réponse n\'a pas pu être enregistrée (problème de connexion ou de permissions). Merci de réessayer, ou de contacter Katia si ça persiste.');
    return;
  }
  afficherProchainsCours();
};

function formaterPoids(poids, unite) {
  return unite === 'kg' ? Number(poids).toFixed(2) : poids;
}

function escapeHtml(str) {
  if (str === null || str === undefined || str === false) return ''; // V10-009 : accepte aussi les nombres (0 compris)
  return String(str).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
}
// Blocs de fiche repliables : tout <h3 class="bloc-titre"> ouvre/ferme le
// <div class="bloc-contenu"> qui le suit directement (arrow ▾ / ▸).
function activerBlocsRepliables(conteneur) {
  (conteneur || document).querySelectorAll('.bloc-titre').forEach(titre => {
    if (titre.dataset.repliableInit) return;
    titre.dataset.repliableInit = '1';
    const contenu = titre.nextElementSibling;
    if (!contenu || !contenu.classList.contains('bloc-contenu')) return;
    titre.addEventListener('click', () => {
      const seFerme = !contenu.classList.contains('replie');
      contenu.classList.toggle('replie', seFerme);
      titre.classList.toggle('replie', seFerme);
    });
  });
}

function texteAvecLiens(str) {
  const echappe = escapeHtml(str);
  return echappe.replace(/(https?:\/\/[^\s<]+)/g, url =>
    `<a href="${url}" target="_blank" rel="noopener noreferrer">${url}</a>`);
}
function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// ==========================================================================
// TARIFS (lecture seule)
// ==========================================================================
function libellePrixMembre(s) {
  if (s.prixTexte) return s.prixTexte;
  if (typeof s.prix === 'number') return `${s.prix.toFixed(2)} €${s.unite ? ' — ' + s.unite : ''}`;
  return '—';
}

async function chargerServicesMembre() {
  const wrap = document.getElementById('zoneServices');
  const snap = await getDocs(collection(db, 'services'));
  const services = [];
  snap.forEach(d => services.push(d.data()));

  if (services.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun service publié pour l\'instant.</div>';
    return;
  }

  const categories = [...new Set(services.map(s => s.categorie || 'Autres'))];
  wrap.innerHTML = categories.map(cat => `
    <h3 style="margin-top:14px;">${escapeHtml(cat)}</h3>
    <div class="data-list">
      ${services.filter(s => (s.categorie || 'Autres') === cat).map(s => `
        <div class="data-row">
          <div class="data-main">
            <div class="data-title">${escapeHtml(s.nom)}</div>
            ${s.conditions ? `<div class="data-sub">${escapeHtml(s.conditions)}</div>` : ''}
          </div>
          <div class="data-actions">
            <span class="badge badge-neutral">${escapeHtml(libellePrixMembre(s))}</span>
            ${s.prixFutur ? `<span class="badge badge-warn">${Number(s.prixFutur).toFixed(2)} € dès le ${escapeHtml(s.dateFutur)}</span>` : ''}
          </div>
        </div>`).join('')}
    </div>`).join('') + '<p style="color:var(--slate); font-size:0.8rem; margin-top:10px;">Prix TTC, TVA 21% incluse.</p>';
}

// ==========================================================================
// RDV — filtré par destinataires, prix par personne, paiement par virement
// ==========================================================================
async function estInviteAuRdv(rdv) {
  if (!rdv.destinataires || rdv.destinataires.type === 'tous') return { invite: true, dateAjout: null };
  if (rdv.destinataires.type === 'groupe') return { invite: groupeIdsDuMembre(membreData).includes(rdv.destinataires.groupeId), dateAjout: null };
  if (rdv.destinataires.type === 'individuel') {
    // Vérifie SA PROPRE invitation via un marqueur dédié (rdv_cibles) —
    // jamais une liste partagée des autres membres invités.
    const cibleDoc = await getDoc(doc(db, 'rdv_cibles', `${rdv.id}_${membreUid}`));
    return { invite: cibleDoc.exists(), dateAjout: cibleDoc.exists() ? (cibleDoc.data().dateAjout || null) : null };
  }
  return { invite: false, dateAjout: null };
}

async function chargerRdv() {
  const snap = await getDocs(collection(db, 'rdv'));
  let rdvs = [];
  snap.forEach(d => rdvs.push({ id: d.id, ...d.data() }));
  const invitations = await Promise.all(rdvs.map(estInviteAuRdv));
  rdvs = rdvs
    .map((r, i) => ({ ...r, dateAjout: invitations[i].dateAjout }))
    .filter((r, i) => invitations[i].invite);
  rdvs.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

  const wrap = document.getElementById('zoneRdv');
  if (rdvs.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun RDV prévu pour l\'instant.</div>';
    return;
  }

  const paramDoc = await getDoc(doc(db, 'parametres', 'bancaire'));
  const iban = paramDoc.exists() ? (paramDoc.data().iban || '') : '';

  const reponseSnap = await getDocs(query(collection(db, 'rdv_reponses'), where('uid', '==', membreUid)));
  const mesReponses = {};
  reponseSnap.forEach(d => {
    const r = d.data();
    if (r.uid === membreUid) mesReponses[r.rdvId] = { id: d.id, ...r };
  });

  const nomChien = (membreData.chiens || []).find(c => !c.archive)?.nom || '';

  wrap.innerHTML = rdvs.map(rdv => {
    const dateLabel = rdv.date ? new Date(rdv.date + 'T00:00:00').toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' }) : '';
    const maReponse = mesReponses[rdv.id];
    let statutHtml;

    if (maReponse) {
      if (maReponse.statut === 'present') {
        const communication = `${rdv.titre} ${nomChien} ${rdv.date}`;
        statutHtml = `<span class="badge badge-ok">Vous serez présent(e)${maReponse.nombrePersonnes > 1 ? ` (${maReponse.nombrePersonnes} pers.)` : ''}${rdv.uniteNom && maReponse.quantiteUnite ? ` — ${maReponse.quantiteUnite} ${escapeHtml(rdv.uniteNom)}${maReponse.quantiteUnite > 1 ? 's' : ''}` : ''}</span>`;
        if (rdv.prixParPersonne || rdv.unitePrix) {
          statutHtml += `
            <div class="banner-alert" style="margin-top:8px;">
              Montant à payer : <strong>${Number(maReponse.montant || 0).toFixed(2)} €</strong><br>
              ${iban ? `À payer sur le compte de <strong>LES BEAUX CABOTS SRL</strong> : <strong>${escapeHtml(iban)}</strong><br>` : ''}
              Communication : <strong>${escapeHtml(communication)}</strong>
              <div class="presence-btns" style="margin-top:8px;">
                ${maReponse.paye
                  ? '<span class="badge badge-ok">Vous avez indiqué avoir payé</span>' + (maReponse.paiementValide ? ' <span class="badge badge-ok">Validé par Katia</span>' : ' <span class="badge badge-warn">En attente de validation</span>')
                  : `<button class="btn-sm primary" data-on-click="window.signalerPaiementRdv('${maReponse.id}')">J'ai payé</button>`}
              </div>
            </div>`;
        }
      } else {
        statutHtml = '<span class="badge badge-neutral">Absence signalée</span>';
      }
    } else {
      statutHtml = `
        <div class="form-grid">
          <div class="field" style="max-width:160px;">
            <label>Nombre de personnes</label>
            <input type="number" min="1" value="1" id="rd-nb-${rdv.id}" style="width:100%;">
          </div>
          ${rdv.uniteNom ? `
          <div class="field" style="max-width:200px;">
            <label>Nombre de ${escapeHtml(rdv.uniteNom)}${rdv.unitePrix ? ` (${Number(rdv.unitePrix).toFixed(2)} €/unité)` : ''}</label>
            <input type="number" min="0" value="0" id="rd-unite-${rdv.id}" style="width:100%;">
          </div>` : ''}
        </div>
        <div class="presence-btns">
          <button class="btn-sm primary" data-on-click="window.repondreRdv('${rdv.id}','present')">Je serai présent(e)</button>
          <button class="btn-sm" data-on-click="window.repondreRdv('${rdv.id}','absent')">Je ne pourrai pas venir</button>
        </div>`;
    }
    return `
    <div class="data-row">
      <div class="data-main">
        ${rdv.photoURL ? `<img src="${escapeHtml(rdv.photoURL)}" alt="" style="width:100%; max-height:220px; object-fit:cover; border-radius:6px; margin-bottom:10px; display:block;">` : ''}
        <div class="data-title">${escapeHtml(rdv.titre)}</div>
        <div class="data-sub">${capitalize(dateLabel)} ${rdv.heure || ''} · ${escapeHtml(rdv.lieu || '')}</div>
        ${rdv.modalite ? `<div class="data-sub" style="white-space:pre-wrap;">${escapeHtml(rdv.modalite)}</div>` : ''}
        ${rdv.prixParPersonne ? `<div class="data-sub">${Number(rdv.prixParPersonne).toFixed(2)} € / personne</div>` : ''}
        ${rdv.uniteNom && rdv.unitePrix ? `<div class="data-sub">${Number(rdv.unitePrix).toFixed(2)} € / ${escapeHtml(rdv.uniteNom)}</div>` : ''}
        <div style="margin-top:8px;">${statutHtml}</div>
      </div>
    </div>`;
  }).join('');

  // Point rouge sur l'onglet RDV si un RDV a été créé, OU si on vient
  // d'y être ajouté (RDV à membres spécifiques, ajout après coup), depuis
  // la dernière visite de cet onglet (même principe que pour le Blog).
  const dernierRdvCree = rdvs.reduce((max, r) => {
    const isoCreation = r.dateCreation?.toDate ? dateISOLocale(r.dateCreation.toDate()) : '';
    const isoAjout = r.dateAjout ? dateISOLocale(new Date(r.dateAjout)) : '';
    const iso = isoAjout > isoCreation ? isoAjout : isoCreation;
    return iso > max ? iso : max;
  }, '');
  const dernierVu = membreData.dernierRdvVu || '';
  document.getElementById('tabRdvBtn')?.classList.toggle('has-unread', dernierRdvCree > dernierVu);
}

window.marquerRdvVu = async () => {
  const aujourdhui = dateISOLocale(new Date());
  await updateDoc(doc(db, 'membres', membreUid), { dernierRdvVu: aujourdhui });
  membreData.dernierRdvVu = aujourdhui;
  document.getElementById('tabRdvBtn')?.classList.remove('has-unread');
};

window.repondreRdv = async (rdvId, statut) => {
  const rdv = (await getDoc(doc(db, 'rdv', rdvId))).data();
  const nombrePersonnes = statut === 'present' ? (parseInt(document.getElementById('rd-nb-' + rdvId)?.value, 10) || 1) : 1;
  const quantiteUnite = statut === 'present' ? (parseInt(document.getElementById('rd-unite-' + rdvId)?.value, 10) || 0) : 0;
  const montant = (rdv.prixParPersonne ? rdv.prixParPersonne * nombrePersonnes : 0) + (rdv.unitePrix ? rdv.unitePrix * quantiteUnite : 0);
  const cle = `${rdvId}_${membreUid}`;
  await setDoc(doc(db, 'rdv_reponses', cle), {
    rdvId, uid: membreUid, statut, nombrePersonnes, quantiteUnite, montant, paye: false, paiementValide: false,
    dateReponse: new Date().toISOString()
  });
  chargerRdv();
};

window.signalerPaiementRdv = async (reponseId) => {
  await updateDoc(doc(db, 'rdv_reponses', reponseId), { paye: true });
  chargerRdv();
};

// ==========================================================================
// CHAT avec Katia
// ==========================================================================
async function chargerChat() {
  const msgsSnap = await getDocs(collection(db, 'conversations', membreUid, 'messages'));
  const msgs = [];
  msgsSnap.forEach(d => msgs.push({ id: d.id, ...d.data() }));
  msgs.sort((a, b) => (a.dateEnvoi || '').localeCompare(b.dateEnvoi || ''));

  const wrap = document.getElementById('chatThreadMembre');
  wrap.innerHTML = msgs.map(m => bulleMessage(m)).join('') || '<div class="empty-state">Aucun message pour l\'instant. Dites bonjour à Katia !</div>';
  wrap.scrollTop = 999999;
}

async function marquerChatLu() {
  const msgsSnap = await getDocs(collection(db, 'conversations', membreUid, 'messages'));
  const nonLus = [];
  msgsSnap.forEach(d => {
    const m = d.data();
    if (m.expediteur === 'admin' && !m.lu) nonLus.push(d.id);
  });
  if (nonLus.length > 0) {
    await Promise.all(nonLus.map(id => updateDoc(doc(db, 'conversations', membreUid, 'messages', id), { lu: true })));
    await setDoc(doc(db, 'conversations', membreUid), { nonLuMembre: false }, { merge: true });
  }
  document.getElementById('zoneAlerteMessage').innerHTML = '';
  document.getElementById('tabMessagesBtn')?.classList.remove('has-unread');
  chargerChat();
}

async function afficherAlerteMessage() {
  const convDoc = await getDoc(doc(db, 'conversations', membreUid));
  const zone = document.getElementById('zoneAlerteMessage');
  const nonLu = convDoc.exists() && convDoc.data().nonLuMembre;
  document.getElementById('tabMessagesBtn')?.classList.toggle('has-unread', !!nonLu);
  if (nonLu) {
    zone.innerHTML = `
      <div class="alerte-message" data-on-click="window.ouvrirMessagesEtLire()">
        <i class="ico ico-message-circle" aria-hidden="true"></i> Vous avez un nouveau message de Katia — cliquez pour le lire
      </div>`;
  } else {
    zone.innerHTML = '';
  }
}

window.ouvrirMessagesEtLire = () => {
  document.querySelector('.tab-btn[data-tab="messages"]').click();
  marquerChatLu();
};

window.marquerMessagesLusDepuisAccordeon = () => marquerChatLu();

async function envoyerMessageMembre() {
  const input = document.getElementById('chatInputMembre');
  const texte = input.value.trim();
  if (!texte) return;
  input.value = '';
  const maintenant = new Date().toISOString();
  await addDoc(collection(db, 'conversations', membreUid, 'messages'), {
    texte, expediteur: 'membre', dateEnvoi: maintenant, lu: false
  });
  await setDoc(doc(db, 'conversations', membreUid), {
    dernierMessage: texte, dateDernierMessage: maintenant, nonLuAdmin: true
  }, { merge: true });
  chargerChat();
}

function bulleMessage(m) {
  const estMoi = m.expediteur === 'membre';
  const heure = m.dateEnvoi ? new Date(m.dateEnvoi).toLocaleTimeString('fr-BE', { hour: '2-digit', minute: '2-digit' }) : '';
  const coche = estMoi ? `<span class="chat-check ${m.lu ? 'lu' : ''}">${m.lu ? '<i class="ico ico-check-check" aria-hidden="true"></i>' : '<i class="ico ico-check" aria-hidden="true"></i>'}</span>` : '';
  return `
    <div class="chat-bubble ${estMoi ? 'moi' : 'autre'}">
      ${escapeHtml(m.texte)}
      <div class="chat-meta">${heure} ${coche}</div>
    </div>`;
}

// ==========================================================================
// VIDÉOS D'APPRENTISSAGE + COMMENTAIRES
// ==========================================================================
function idYoutube(url) {
  const m = url.match(/(?:youtu\.be\/|v=|embed\/)([A-Za-z0-9_-]{11})/);
  return m ? m[1] : null;
}

async function chargerVideosMembre() {
  const snap = await getDocs(collection(db, 'videos'));
  const videos = [];
  snap.forEach(d => videos.push({ id: d.id, ...d.data() }));

  const wrap = document.getElementById('zoneVideos');
  if (videos.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune vidéo pour l\'instant.</div>';
    return;
  }

  const blocs = await Promise.all(videos.map(async (v) => {
    const yid = idYoutube(v.url || '');
    const commentsSnap = await getDocs(collection(db, 'videos', v.id, 'commentaires'));
    const comments = [];
    commentsSnap.forEach(d => comments.push(d.data()));
    comments.sort((a, b) => (a.date || '').localeCompare(b.date || ''));

    return `
    <div class="app-panel" style="margin-bottom:0;">
      <h3>${escapeHtml(v.titre)}</h3>
      ${yid ? `<div class="video-embed"><iframe src="https://www.youtube.com/embed/${yid}" title="${escapeHtml(v.titre)}" allowfullscreen></iframe></div>` : `<p><a href="${escapeHtml(v.url)}" target="_blank" rel="noopener">Voir la vidéo</a></p>`}
      ${v.texte ? `<p style="white-space:pre-wrap;">${escapeHtml(v.texte)}</p>` : ''}
      <div style="margin-top:14px;">
        <div id="comments-${v.id}">
          ${comments.map(c => `<div class="comment-item"><span class="comment-auteur">${escapeHtml(c.auteur)}</span>${escapeHtml(c.texte)}</div>`).join('') || '<p style="color:var(--slate); font-size:0.85rem;">Aucun commentaire pour l\'instant.</p>'}
        </div>
        <div class="comment-input-row">
          <input type="text" id="comment-input-${v.id}" placeholder="Ajouter un commentaire...">
          <button class="btn-sm primary" data-on-click="window.ajouterCommentaire('${v.id}')">Envoyer</button>
        </div>
      </div>
    </div>`;
  }));

  wrap.innerHTML = blocs.join('<div style="height:16px;"></div>');
}

window.ajouterCommentaire = async (videoId) => {
  const input = document.getElementById('comment-input-' + videoId);
  const texte = input.value.trim();
  if (!texte) return;
  input.value = '';
  await addDoc(collection(db, 'videos', videoId, 'commentaires'), {
    texte, auteur: membreData.nomMaitre || 'Membre', uid: membreUid,
    date: new Date().toISOString()
  });
  chargerVideosMembre();
};

// ==========================================================================
// MON PROFIL — le membre encode/modifie ses propres infos
// ==========================================================================
function preremplirMonProfil() {
  const rc = membreData.assuranceRC || {};

  document.getElementById('mp-gsm').value = membreData.gsm || '';
  document.getElementById('mp-email').value = membreData.email || '';
  document.getElementById('mp-adresse').value = membreData.adressePostale || '';
  document.getElementById('mp-anniversaire').value = membreData.dateAnniversaire || '';
  document.getElementById('mp-trouveVia').value = membreData.trouveVia || '';
  document.getElementById('mp-trouveViaDetail').value = membreData.trouveViaDetail || '';
  document.getElementById('mp-conducteurNom').value = membreData.conducteurNom || '';
  document.getElementById('mp-conducteurGsm').value = membreData.conducteurGsm || '';
  document.getElementById('mp-conducteurEmail').value = membreData.conducteurEmail || '';

  document.getElementById('mp-rcCompagnie').value = rc.compagnie || '';
  document.getElementById('mp-rcNumero').value = rc.numeroPolice || '';
  document.getElementById('mp-rcEcheance').value = rc.dateEcheance || '';

  // Champs liés aux cours (conducteur du chien, assurance RC) : masqués si
  // le membre n'a pas l'accès Cours. Comme côté admin, un membre déjà
  // existant sans champ accesCours (pas encore migré) est considéré comme y
  // ayant accès par défaut.
  const aAccesCours = membreData.accesCours !== undefined ? !!membreData.accesCours : true;
  document.querySelectorAll('.mp-groupeCours').forEach(bloc => bloc.classList.toggle('hidden', !aAccesCours));

  // Si une demande de suppression est déjà en cours, on affiche son statut
  // à la place du formulaire plutôt que de permettre une nouvelle demande.
  if (membreData.demandeSuppression) {
    document.getElementById('mp-suppressionActive').classList.remove('hidden');
    document.getElementById('mp-suppressionFormulaire').classList.add('hidden');
    const dateLabel = membreData.dateDemandeSuppression ? new Date(membreData.dateDemandeSuppression).toLocaleDateString('fr-BE') : '';
    document.getElementById('mp-dateDemandeSuppression').textContent = dateLabel;
  }
}

document.getElementById('mp-demanderSuppression').addEventListener('click', async () => {
  const motif = document.getElementById('mp-motifSuppression').value.trim();
  if (!motif) { alert('Merci d\'indiquer un motif.'); return; }
  if (!confirm('Confirmer la demande de suppression de votre compte ? Une fois validée par Katia, vous ne pourrez plus vous connecter.')) return;
  const btn = document.getElementById('mp-demanderSuppression');
  btn.disabled = true;
  const maintenant = new Date().toISOString();
  await updateDoc(doc(db, 'membres', membreUid), {
    demandeSuppression: true, motifSuppression: motif, dateDemandeSuppression: maintenant
  });
  membreData.demandeSuppression = true;
  membreData.dateDemandeSuppression = maintenant;
  document.getElementById('mp-suppressionActive').classList.remove('hidden');
  document.getElementById('mp-suppressionFormulaire').classList.add('hidden');
  document.getElementById('mp-dateDemandeSuppression').textContent = new Date(maintenant).toLocaleDateString('fr-BE');
  btn.disabled = false;
});

document.getElementById('mp-enregistrer').addEventListener('click', async () => {
  const btn = document.getElementById('mp-enregistrer');
  const statut = document.getElementById('mp-statut');
  btn.disabled = true;
  statut.textContent = 'Enregistrement...';

  const data = {
    gsm: document.getElementById('mp-gsm').value.trim(),
    email: document.getElementById('mp-email').value.trim(),
    adressePostale: document.getElementById('mp-adresse').value.trim(),
    dateAnniversaire: document.getElementById('mp-anniversaire').value,
    trouveVia: document.getElementById('mp-trouveVia').value,
    trouveViaDetail: document.getElementById('mp-trouveViaDetail').value.trim(),
    conducteurNom: document.getElementById('mp-conducteurNom').value.trim(),
    conducteurGsm: document.getElementById('mp-conducteurGsm').value.trim(),
    conducteurEmail: document.getElementById('mp-conducteurEmail').value.trim(),
    assuranceRC: {
      compagnie: document.getElementById('mp-rcCompagnie').value.trim(),
      numeroPolice: document.getElementById('mp-rcNumero').value.trim(),
      dateEcheance: document.getElementById('mp-rcEcheance').value
    }
  };

  try {
    await updateDoc(doc(db, 'membres', membreUid), data);
    membreData = { ...membreData, ...data };
    document.getElementById('membreNom').textContent = membreData.nomMaitre || '';
    statut.textContent = 'Profil enregistré';
    renderEssaiMembre();
  } catch (e) {
    statut.textContent = 'Erreur : ' + e.message;
  }
  btn.disabled = false;
});

// ==========================================================================
// MES CHIENS — plusieurs chiens possibles, archivage individuel (ex: décès)
// ==========================================================================
function optionsMarqueVaccinMembre(valeurActuelle) {
  return ['', 'Eurican', 'Versican', 'Nobivac', 'Autres'].map(m =>
    `<option value="${m}" ${valeurActuelle === m ? 'selected' : ''}>${m || '—'}</option>`
  ).join('');
}

function afficherMesChiens() {
  const chiens = (membreData.chiens || []).filter(c => !c.archive);
  const wrap = document.getElementById('mc-liste');
  if (chiens.length === 0) {
    wrap.innerHTML = '<p style="color:var(--slate); font-size:0.85rem;">Aucun chien enregistré pour l\'instant.</p>';
    return;
  }
  wrap.innerHTML = chiens.map(c => {
    const alertesVaccins = alerteVaccinsChien(c);
    return `
    <div class="dog-card">
      <div class="dog-card-head">
        <div>
          <div class="dog-title">${escapeHtml(c.nom || 'Sans nom')} ${c.race ? '— ' + escapeHtml(c.race) : ''}</div>
          <div class="dog-sub">${c.pedigree ? 'Pedigree · ' : ''}${c.puce ? 'Puce ' + escapeHtml(c.puce) : 'Puce non renseignée'}</div>
        </div>
        <div class="data-actions">
          <button class="btn-sm" type="button" data-on-click="window.ouvrirFormChien('${c.id}')">Modifier</button>
          <button class="btn-sm danger" type="button" data-on-click="window.archiverMonChien('${c.id}')">Archiver</button>
        </div>
      </div>
      ${alertesVaccins.length ? `<div class="banner-alert" style="margin-top:10px; padding:8px 12px;"><i class="ico ico-syringe" aria-hidden="true"></i> ${alertesVaccins.join(', ')}</div>` : ''}
    </div>`;
  }).join('');
}

document.getElementById('mc-ajouter').addEventListener('click', () => window.ouvrirFormChien(null));

window.ouvrirFormChien = (chienId) => {
  const chien = chienId ? (membreData.chiens || []).find(c => c.id === chienId) : null;
  const v = chien?.vaccins || {};

  const html = `
    <div class="modal-overlay" id="modalOverlayChien">
      <div class="modal-box" style="max-width:520px;">
        <h3>${chien ? 'Modifier le chien' : 'Ajouter un chien'}</h3>
        <div class="form-grid">
          <div class="field"><label>Nom du chien</label><input id="fc-nom" value="${chien ? escapeHtml(chien.nom||'') : ''}"></div>
          <div class="field"><label>Race</label><input id="fc-race" value="${chien ? escapeHtml(chien.race||'') : ''}"></div>
          <div class="field"><label>Date de naissance</label><input type="date" id="fc-naissance" value="${chien ? (chien.naissance||'') : ''}"></div>
          <div class="field"><label>Sexe</label>
            <select id="fc-sexe">
              <option value="male" ${chien?.sexe==='male' ? 'selected':''}>Mâle</option>
              <option value="femelle" ${chien?.sexe==='femelle' ? 'selected':''}>Femelle</option>
            </select>
          </div>
          <div class="field"><label>Castré / Stérilisée</label>
            <select id="fc-sterilise">
              <option value="non" ${!chien?.sterilise ? 'selected':''}>Non</option>
              <option value="oui" ${chien?.sterilise ? 'selected':''}>Oui</option>
            </select>
          </div>
          <div class="field"><label>Date (si oui)</label><input type="date" id="fc-dateSterilisation" value="${chien ? (chien.dateSterilisation||'') : ''}"></div>
          <div class="field"><label>N° de puce</label><input id="fc-puce" value="${chien ? escapeHtml(chien.puce||'') : ''}"></div>
          <div class="field"><label>N° de passeport</label><input id="fc-passeport" value="${chien ? escapeHtml(chien.passeport||'') : ''}"></div>
          <div class="field"><label>Pedigree</label>
            <select id="fc-pedigree">
              <option value="non" ${!chien?.pedigree ? 'selected':''}>Non</option>
              <option value="oui" ${chien?.pedigree ? 'selected':''}>Oui</option>
            </select>
          </div>
        </div>

        <div class="form-grid">
          <div class="field"><label>Origine</label>
            <select id="fc-origine">
              <option value="" ${!chien?.origine ? 'selected':''}>—</option>
              <option value="Elevage familial" ${chien?.origine==='Elevage familial' ? 'selected':''}>Élevage familial</option>
              <option value="Petshop" ${chien?.origine==='Petshop' ? 'selected':''}>Petshop</option>
              <option value="Refuge" ${chien?.origine==='Refuge' ? 'selected':''}>Refuge</option>
              <option value="Autre" ${chien?.origine==='Autre' ? 'selected':''}>Autre</option>
            </select>
          </div>
          <div class="field"><label>Nom et lieu de l'origine</label><input id="fc-origineDetail" value="${chien ? escapeHtml(chien.origineDetail||'') : ''}" placeholder="ex: Élevage du Bois Joli, Andenne"></div>
        </div>

        <h3 style="margin-top:16px;">Vaccins</h3>
        <div class="form-grid">
          <div class="field"><label>Leptospirose — marque</label><select id="fc-vaxLepto-marque">${optionsMarqueVaccinMembre(v.leptospirose?.marque)}</select></div>
          <div class="field"><label>Leptospirose — date</label><input type="date" id="fc-vaxLepto-date" value="${v.leptospirose?.date||''}"></div>
          <div class="field"><label>Parvovirose — marque</label><select id="fc-vaxParvo-marque">${optionsMarqueVaccinMembre(v.parvovirose?.marque)}</select></div>
          <div class="field"><label>Parvovirose — date</label><input type="date" id="fc-vaxParvo-date" value="${v.parvovirose?.date||''}"></div>
          <div class="field"><label>Toux du chenil — marque</label><select id="fc-vaxToux-marque">${optionsMarqueVaccinMembre(v.touxChenils?.marque)}</select></div>
          <div class="field"><label>Toux du chenil — date</label><input type="date" id="fc-vaxToux-date" value="${v.touxChenils?.date||''}"></div>
          <div class="field"><label>Rage — date</label><input type="date" id="fc-vaxRage-date" value="${v.rage?.date||''}"></div>
        </div>

        <div class="modal-actions">
          <button class="btn-sm" type="button" data-on-click="document.getElementById('modalOverlayChien').remove()">Annuler</button>
          <button class="btn-sm primary" type="button" id="fc-save">Enregistrer</button>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('fc-save').addEventListener('click', async () => {
    const nouveauChien = {
      id: chien ? chien.id : 'chien-' + Date.now(),
      nom: document.getElementById('fc-nom').value.trim(),
      race: document.getElementById('fc-race').value.trim(),
      naissance: document.getElementById('fc-naissance').value,
      sexe: document.getElementById('fc-sexe').value,
      sterilise: document.getElementById('fc-sterilise').value === 'oui',
      dateSterilisation: document.getElementById('fc-dateSterilisation').value,
      puce: document.getElementById('fc-puce').value.trim(),
      passeport: document.getElementById('fc-passeport').value.trim(),
      pedigree: document.getElementById('fc-pedigree').value === 'oui',
      origine: document.getElementById('fc-origine').value,
      origineDetail: document.getElementById('fc-origineDetail').value.trim(),
      archive: false,
      vaccins: {
        leptospirose: { marque: document.getElementById('fc-vaxLepto-marque').value, date: document.getElementById('fc-vaxLepto-date').value },
        parvovirose: { marque: document.getElementById('fc-vaxParvo-marque').value, date: document.getElementById('fc-vaxParvo-date').value },
        touxChenils: { marque: document.getElementById('fc-vaxToux-marque').value, date: document.getElementById('fc-vaxToux-date').value },
        rage: { date: document.getElementById('fc-vaxRage-date').value }
      }
    };
    if (!nouveauChien.nom) { alert('Merci d\'indiquer le nom du chien.'); return; }

    const chiensActuels = membreData.chiens || [];
    const nouveauxChiens = chien
      ? chiensActuels.map(c => c.id === chien.id ? nouveauChien : c)
      : [...chiensActuels, nouveauChien];

    await updateDoc(doc(db, 'membres', membreUid), { chiens: nouveauxChiens });
    membreData.chiens = nouveauxChiens;
    document.getElementById('modalOverlayChien').remove();
    afficherMesChiens();
    document.getElementById('chienNom').textContent = nomsChiensActifs();
    renderEssaiMembre();
  });
};

window.archiverMonChien = async (chienId) => {
  if (!confirm('Archiver ce chien ? (par ex. en cas de décès) Ses informations resteront conservées.')) return;
  const nouveauxChiens = (membreData.chiens || []).map(c => c.id === chienId ? { ...c, archive: true } : c);
  await updateDoc(doc(db, 'membres', membreUid), { chiens: nouveauxChiens });
  membreData.chiens = nouveauxChiens;
  afficherMesChiens();
  document.getElementById('chienNom').textContent = nomsChiensActifs();
};

// ==========================================================================
// HISTORIQUE DE MES PAIEMENTS (lecture seule)
// ==========================================================================
async function chargerHistoriquePaiementsMembre() {
  const zone = document.getElementById('zonePaiements');
  const snap = await getDocs(query(collection(db, 'paiements'), where('membreId', '==', membreUid)));
  const paiements = [];
  snap.forEach(d => paiements.push(d.data()));
  paiements.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

  if (paiements.length === 0) {
    zone.innerHTML = '<div class="empty-state">Aucun paiement enregistré pour l\'instant.</div>';
    return;
  }
  zone.innerHTML = paiements.map(p => `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(p.type)} — ${Number(p.montant).toFixed(2)} € TTC</div>
        <div class="data-sub">${p.date || ''}${p.note ? ' · ' + escapeHtml(p.note) : ''}</div>
        ${p.numeroFacture ? `<div class="data-sub">Facture n° <strong>${escapeHtml(p.numeroFacture)}</strong></div>` : ''}
      </div>
      <div class="data-actions">
        ${p.numeroFacture ? `<button class="btn-sm" data-on-click="window.telechargerMaFacture('${p.numeroFacture}')">Télécharger ma facture</button>` : ''}
      </div>
    </div>`).join('');
}

// ==========================================================================
// VACCINS — échéances calculées à 1 an après la dernière date indiquée
// ==========================================================================
const LABELS_VACCINS_MEMBRE = { leptospirose: 'Leptospirose', parvovirose: 'Parvovirose', touxChenils: 'Toux du chenil', rage: 'Rage' };
const DUREE_VALIDITE_ANNEES_VACCINS_MEMBRE = { rage: 3 };
const FENETRE_RAPPEL_JOURS_VACCINS_MEMBRE = { rage: 90 };

function alerteVaccinsChien(chien) {
  const aujourdhui = new Date(); aujourdhui.setHours(0,0,0,0);
  const v = chien.vaccins || {};
  const alertes = [];
  Object.keys(LABELS_VACCINS_MEMBRE).forEach(cle => {
    const date = v[cle]?.date;
    if (!date) return;
    const echeance = new Date(date + 'T00:00:00');
    echeance.setFullYear(echeance.getFullYear() + (DUREE_VALIDITE_ANNEES_VACCINS_MEMBRE[cle] || 1));
    const fenetreRappelJours = FENETRE_RAPPEL_JOURS_VACCINS_MEMBRE[cle] || 30;
    const dateRappel = new Date(aujourdhui); dateRappel.setDate(aujourdhui.getDate() + fenetreRappelJours);
    if (echeance <= dateRappel) {
      const enRetard = echeance < aujourdhui;
      alertes.push(`${LABELS_VACCINS_MEMBRE[cle]}${enRetard ? ' en retard' : ' à renouveler bientôt'}`);
    }
  });
  return alertes;
}

// ==========================================================================
// BOUTIQUE — panier local puis commande à valider par l'admin
// ==========================================================================
let panierLocal = [];
let mesDemandesDogSittingIds = [];
let mesDemandesDogSittingCache = [];

async function chargerBoutiqueMembre() {
  const wrap = document.getElementById('zoneArticlesBoutique');
  try {
    const snap = await getDocs(query(collection(db, 'articles_boutique'), where('actif', '==', true)));
    const articles = [];
    snap.forEach(d => articles.push({ id: d.id, ...d.data() }));
    articles.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

    if (articles.length === 0) {
      wrap.innerHTML = '<div class="empty-state">Aucun article disponible pour l\'instant.</div>';
    } else {
      wrap.innerHTML = articles.map(a => `
        <div class="data-row">
          <div class="data-row-left">
            ${a.photoURL ? `<img class="data-thumb" src="${escapeHtml(a.photoURL)}">` : ''}
            <div class="data-main">
              <div class="data-title">${escapeHtml(a.nom)}</div>
              <div class="data-sub">${a.poids ? `${formaterPoids(a.poids, a.poidsUnite)} ${a.poidsUnite || 'g'} · ` : ''}${Number(a.prix).toFixed(2)} € TTC · ${a.stock > 0 ? `${a.stock} en stock` : '<span class="badge badge-danger">Rupture de stock</span>'}</div>
              ${a.infoDescription ? `<div class="data-sub" style="white-space:pre-wrap;">${texteAvecLiens(a.infoDescription)}</div>` : ''}
            </div>
          </div>
          <div class="data-actions">
            <button class="btn-sm primary" ${a.stock <= 0 ? 'disabled' : ''} data-on-click="window.ajouterAuPanier('${a.id}', '${escapeHtml(a.nom)}', ${a.prix}, ${a.stock})">Ajouter au panier</button>
          </div>
        </div>`).join('');
    }
  } catch (err) {
    wrap.innerHTML = `<div class="banner-alert" style="background:#FBEAEA; border-color:#E3B4B4; color:#8A2E2E;">Erreur : ${escapeHtml(err.code || '')} — ${escapeHtml(err.message || String(err))}</div>`;
    return;
  }

  afficherPanier();
  chargerMesCommandes();
}

// Aperçu simplifié de quelques articles, pour la page d'accueil des membres
// qui ne sont rattachés à aucun groupe (Dog Sitting / Boutique uniquement).
async function afficherApercuBoutique() {
  const wrap = document.getElementById('zoneApercuBoutique');
  if (!wrap) return;
  const snap = await getDocs(query(collection(db, 'articles_boutique'), where('actif', '==', true)));
  const articles = [];
  snap.forEach(d => articles.push({ id: d.id, ...d.data() }));
  articles.sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

  if (articles.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun article disponible pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = articles.slice(0, 4).map(a => `
    <div class="data-row">
      <div class="data-row-left">
        ${a.photoURL ? `<img class="data-thumb" src="${escapeHtml(a.photoURL)}">` : ''}
        <div class="data-main">
          <div class="data-title">${escapeHtml(a.nom)}</div>
          <div class="data-sub">${Number(a.prix).toFixed(2)} € TTC</div>
        </div>
      </div>
    </div>`).join('');
}

window.ajouterAuPanier = (articleId, nom, prix, stock) => {
  const existant = panierLocal.find(l => l.articleId === articleId);
  if (existant) {
    if (existant.quantite >= stock) { alert('Stock insuffisant.'); return; }
    existant.quantite++;
  } else {
    panierLocal.push({ articleId, nom, prix, quantite: 1 });
  }
  afficherPanier();
};

window.retirerDuPanier = (articleId) => {
  panierLocal = panierLocal.filter(l => l.articleId !== articleId);
  afficherPanier();
};

function afficherPanier() {
  const wrap = document.getElementById('zonePanier');
  const totalEl = document.getElementById('panierTotal');
  if (panierLocal.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Panier vide.</div>';
    totalEl.textContent = '';
    return;
  }
  wrap.innerHTML = panierLocal.map(l => `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${l.quantite} × ${escapeHtml(l.nom)}</div>
        <div class="data-sub">${(l.prix * l.quantite).toFixed(2)} € TTC</div>
      </div>
      <div class="data-actions">
        <button class="btn-sm danger" data-on-click="window.retirerDuPanier('${l.articleId}')">Retirer</button>
      </div>
    </div>`).join('');
  const total = panierLocal.reduce((s, l) => s + l.prix * l.quantite, 0);
  totalEl.textContent = `Total : ${total.toFixed(2)} € TTC`;
}

document.getElementById('btnValiderPanier').addEventListener('click', async () => {
  if (panierLocal.length === 0) { alert('Votre panier est vide.'); return; }
  const total = panierLocal.reduce((s, l) => s + l.prix * l.quantite, 0);
  await addDoc(collection(db, 'commandes'), {
    membreId: membreUid,
    lignes: panierLocal.map(l => ({ articleId: l.articleId, nom: l.nom, prixUnitaire: l.prix, quantite: l.quantite })),
    total,
    statut: 'en_attente',
    dateCreation: serverTimestamp()
  });
  panierLocal = [];
  afficherPanier();
  alert('Commande envoyée à Katia pour validation.');
  chargerMesCommandes();
});

async function chargerMesCommandes() {
  const snap = await getDocs(query(collection(db, 'commandes'), where('membreId', '==', membreUid)));
  const commandes = [];
  snap.forEach(d => commandes.push({ id: d.id, ...d.data() }));
  commandes.sort((a, b) => (b.dateCreation?.toMillis?.() || 0) - (a.dateCreation?.toMillis?.() || 0));

  const wrap = document.getElementById('zoneMesCommandes');
  if (commandes.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune commande pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = commandes.map(c => {
    const detail = (c.lignes || []).map(l => `${l.quantite} × ${escapeHtml(l.nom)}`).join(', ');
    const badge = c.statut === 'validee' ? '<span class="badge badge-ok">Validée</span>'
      : c.statut === 'annulee' ? '<span class="badge badge-danger">Annulée</span>'
      : '<span class="badge badge-warn">En attente</span>';
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${Number(c.total).toFixed(2)} € TTC ${badge}</div>
        <div class="data-sub">${detail}</div>
        ${c.numeroFacture ? `<div class="data-sub">Facture n° <strong>${escapeHtml(c.numeroFacture)}</strong></div>` : ''}
      </div>
      <div class="data-actions">
        ${c.numeroFacture ? `<button class="btn-sm" data-on-click="window.telechargerMaFacture('${c.numeroFacture}')">Télécharger ma facture</button>` : ''}
      </div>
    </div>`;
  }).join('');
}

// ==========================================================================
// Filet de sécurité : si une zone reste bloquée sur "..." après un moment,
// c'est qu'un chargement a échoué silencieusement — on le dit clairement.
// ==========================================================================
setTimeout(() => {
  document.querySelectorAll('.empty-state').forEach(el => {
    if (el.textContent.trim() === '...') {
      el.textContent = 'Page vide — une erreur a peut-être empêché le chargement. Rechargez la page (Ctrl+F5).';
    }
  });
}, 7000);

// ==========================================================================
// BLOG — lecture seule, avec point rouge sur l'onglet si nouvel article
// ==========================================================================
async function chargerBlogMembre() {
  const snap = await getDocs(collection(db, 'articles'));
  const articles = [];
  snap.forEach(d => { const a = { id: d.id, ...d.data() }; if (!a.archive) articles.push(a); });
  articles.sort((a, b) => (b.datePublication || '').localeCompare(a.datePublication || ''));

  const wrap = document.getElementById('zoneBlog');
  if (articles.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucun article publié pour l\'instant.</div>';
  } else {
    wrap.innerHTML = articles.map(a => `
      <div class="app-panel" style="margin-bottom:14px;">
        ${a.image ? `<img src="${escapeHtml(a.image)}" alt="${escapeHtml(a.titre)}" style="width:100%; max-height:260px; object-fit:cover; border-radius:6px; margin-bottom:14px;">` : ''}
        <h3 style="font-size:1.15rem;">${escapeHtml(a.titre)}</h3>
        <p style="color:var(--slate); font-size:0.8rem; margin-bottom:10px;">${a.datePublication || ''}</p>
        <p style="white-space:pre-wrap;">${texteAvecLiens(a.contenu)}</p>
        ${a.lien ? `<a href="${escapeHtml(a.lien)}" target="_blank" rel="noopener noreferrer" class="btn-sm" style="display:inline-block; text-decoration:none; margin-top:10px;"><i class="ico ico-link" aria-hidden="true"></i> En savoir plus</a>` : ''}
      </div>`).join('');
  }

  // Un article republié (modifié par l'admin après sa publication initiale)
  // doit, lui aussi, redéclencher le point rouge — pas seulement une toute
  // nouvelle publication. On compare donc, pour chaque article, sa date de
  // publication ET sa date de dernière modification (si plus récente), et
  // on garde la plus récente des deux parmi tous les articles.
  const dernierArticle = articles.reduce((plusRecente, a) => {
    const dateEffective = (a.dateModification && a.dateModification > a.datePublication) ? a.dateModification : a.datePublication;
    return (dateEffective || '') > plusRecente ? (dateEffective || '') : plusRecente;
  }, '');
  const dernierVu = membreData.dernierBlogVu || '';
  // V10-035 : le point rouge tient aussi compte du blog public (articles
  // parus depuis la dernière visite de l'onglet Blog), avec un encart
  // « Nouveau sur le blog » qui donne envie d'aller lire.
  const nouveauxPublics = await nouveautesBlogPublic(dernierVu);
  const dernierPublic = nouveauxPublics.length ? nouveauxPublics[0].date : '';
  afficherEncartNouveautes(nouveauxPublics);
  document.getElementById('tabBlogBtn')?.classList.toggle('has-unread', dernierArticle > dernierVu || dernierPublic > dernierVu);
}

// V10-035 — Articles du blog public parus après la dernière visite du membre.
// Sources : les articles publiés dans l'éditeur (Firebase) + les pages
// programmées dans le code pas encore importées. Un article retiré du site
// (statut « supprime ») n'est jamais signalé.
async function nouveautesBlogPublic(dernierVu) {
  const BP = window.BlogProgramme;
  if (!BP) return [];
  const parPage = new Map();
  BP.articlesPublies().forEach(a => parPage.set(a.fichier, { titre: a.titre, resume: a.resume, date: a.date, page: a.fichier }));
  try {
    const snap = await getDocs(query(collection(db, 'blog_public'), where('statut', 'in', ['publie', 'supprime'])));
    snap.forEach(d => {
      const a = d.data();
      const page = a.page || ('article.html?a=' + d.id);
      if (a.statut === 'supprime') { parPage.delete(page); return; }
      if (a.datePublication && BP.estPublie(a.datePublication)) {
        parPage.set(page, { titre: a.titre, resume: a.resume, date: a.datePublication, page });
      }
    });
  } catch (e) { /* hors ligne : on garde la liste du code */ }
  return [...parPage.values()]
    .filter(a => !dernierVu || a.date > dernierVu)
    .sort((a, b) => b.date.localeCompare(a.date))
    // Premier passage d'un membre : seulement ce qui est paru depuis 14 jours
    .filter(a => dernierVu || a.date >= dateISOLocale(new Date(Date.now() - 14 * 864e5)));
}

function afficherEncartNouveautes(liste) {
  document.getElementById('encartNouveautesBlog')?.remove();
  if (!liste.length) return;
  const wrap = document.getElementById('zoneBlog');
  if (!wrap) return;
  const [premier, ...autres] = liste;
  const encart = document.createElement('div');
  encart.id = 'encartNouveautesBlog';
  encart.className = 'encart-nouveau-blog';
  encart.innerHTML = `
    <span class="etiquette-nouveau">Nouveau</span>
    <h3>${escapeHtml(premier.titre)}</h3>
    <p>${escapeHtml(premier.resume || '')}</p>
    <a class="btn-sm primary" href="${escapeHtml(premier.page)}">Lire l'article</a>
    ${autres.length ? `<p class="encart-autres">Aussi paru depuis votre dernière visite : ${autres.slice(0, 3).map(a => `<a href="${escapeHtml(a.page)}">${escapeHtml(a.titre)}</a>`).join(', ')}</p>` : ''}`;
  wrap.before(encart);
}

window.marquerBlogLu = async () => {
  const aujourdhui = dateISOLocale(new Date());
  await updateDoc(doc(db, 'membres', membreUid), { dernierBlogVu: aujourdhui });
  membreData.dernierBlogVu = aujourdhui;
  document.getElementById('tabBlogBtn')?.classList.remove('has-unread');
};

// ==========================================================================
// HISTORIQUE DE MES PRÉSENCES
// ==========================================================================
async function chargerHistoriquePresencesMembre() {
  const snap = await getDocs(query(collection(db, 'presences'), where('uid', '==', membreUid)));
  const presences = [];
  snap.forEach(d => presences.push(d.data()));
  presences.sort((a, b) => (b.dateISO || '').localeCompare(a.dateISO || ''));

  const wrap = document.getElementById('zonePresences');
  // V10-014 : le cours d'essai gratuit apparaît dans l'historique, jamais décompté.
  const ligneEssai = essaiOffertDate() ? `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(essaiOffertDate())}</div>
        <div class="data-sub"><span class="badge badge-ok"><i class="ico ico-gift" aria-hidden="true"></i> Cours d'essai : offert</span> <span class="badge badge-neutral">Non décompté</span></div>
      </div>
    </div>` : '';
  if (presences.length === 0) {
    wrap.innerHTML = ligneEssai || '<div class="empty-state">Aucun historique pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = presences.map(p => {
    let badge;
    if (p.statut === 'present') badge = '<span class="badge badge-ok">Présent(e)</span>';
    else if (p.statut === 'absent-auto') badge = '<span class="badge badge-warn">Non répondu — décompté</span>';
    else if (p.statut === 'absent-justifie') badge = '<span class="badge badge-neutral">Absent(e) justifié(e) — non décompté</span>';
    else badge = '<span class="badge badge-neutral">Absent(e) (signalé)</span>';
    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${p.dateISO || ''}</div>
        <div class="data-sub">${badge}</div>
      </div>
    </div>`;
  }).join('') + ligneEssai;
}

// ==========================================================================
// CARTE D'ABONNEMENT — reprend l'ancienne carte papier. Chaque cycle est un
// document "abonnements" géré par Katia (auto-rempli au fil des cours pour
// l'abonnement en cours, ou à la main pour les anciens abonnements non
// suivis par le site). L'abonnement n°1 de chaque membre comporte un cours
// d'essai gratuit en plus (12 cases : 1 essai + 10 payants + 1 gratuit) ;
// les suivants restent au format classique (11 cases : 10 + 1 gratuit).
// ==========================================================================
function nbSeancesAbonnementMembre(numero) {
  return numero === 1 ? 12 : 11;
}
let abonnementsMembreCache = [];

async function chargerCarteAbonnementMembre() {
  const tabBtn = document.getElementById('tabAbonnementBtn');
  const selecteur = document.getElementById('ca-selecteur');
  if (!selecteur) return;

  const snap = await getDocs(query(collection(db, 'abonnements'), where('membreId', '==', membreUid)));
  abonnementsMembreCache = [];
  snap.forEach(d => abonnementsMembreCache.push({ id: d.id, ...d.data() }));
  abonnementsMembreCache.sort((a, b) => (b.numero || 0) - (a.numero || 0));

  if (abonnementsMembreCache.length === 0) {
    tabBtn?.classList.add('hidden'); // rien à montrer tant que Katia n'a pas créé de cycle suivi
    return;
  }
  tabBtn?.classList.remove('hidden');

  selecteur.innerHTML = abonnementsMembreCache.map(c =>
    `<option value="${c.numero}">Abonnement n°${c.numero}${c.actif ? ' — en cours' : ''}</option>`
  ).join('');
  const actif = abonnementsMembreCache.find(c => c.actif);
  selecteur.value = actif ? actif.numero : abonnementsMembreCache[0].numero;

  afficherCarteAbonnement();
  selecteur.onchange = afficherCarteAbonnement;
}

function afficherCarteAbonnement() {
  const selecteur = document.getElementById('ca-selecteur');
  const zone = document.getElementById('ca-carte');
  if (!selecteur || !zone) return;
  const numero = parseInt(selecteur.value, 10);
  const cycle = abonnementsMembreCache.find(c => c.numero === numero);
  if (!cycle) { zone.innerHTML = ''; return; }

  const total = nbSeancesAbonnementMembre(cycle.numero);
  const seances = Array.isArray(cycle.seances) && cycle.seances.length === total
    ? cycle.seances : Array.from({ length: total }, () => null);

  const stamps = seances.map((s, i) => {
    const estGratuite = i === total - 1;
    const estEssai = cycle.numero === 1 && i === 0;
    const classes = ['stamp'];
    let icone = '';
    let dateHtml = '';
    if (estGratuite) classes.push('gratuit');
    if (estEssai) classes.push('essai');
    if (s && s.dateISO && s.statut === 'P') { classes.push('rempli-p'); icone = '<i class="ico ico-circle-check" aria-hidden="true"></i>'; dateHtml = `<div class="stamp-date">${s.dateISO}</div>`; }
    else if (s && s.dateISO && s.statut === 'NR') { classes.push('rempli-nr'); icone = '<i class="ico ico-timer" aria-hidden="true"></i>'; dateHtml = `<div class="stamp-date">${s.dateISO}</div>`; }
    else {
      if (estGratuite) { classes.push('vide'); icone = '<i class="ico ico-gift" aria-hidden="true"></i>'; }
      else if (estEssai && essaiOffertDate()) { classes.push('rempli-p'); icone = '<i class="ico ico-gift" aria-hidden="true"></i>'; dateHtml = `<div class="stamp-date">${escapeHtml(essaiOffertDate())}</div><div class="stamp-date">Offert</div>`; }
      else if (estEssai) { classes.push('vide'); icone = '<i class="ico ico-sparkles" aria-hidden="true"></i>'; }
    }
    return `
    <div class="${classes.join(' ')}">
      <div class="stamp-num">${estEssai ? 'Essai' : estGratuite ? 'Gratuit' : i + 1}</div>
      ${icone ? `<div class="stamp-icone">${icone}</div>` : ''}
      ${dateHtml}
    </div>`;
  }).join('');

  zone.innerHTML = `
    <div class="carte-abonnement">
      <div class="carte-abonnement-entete">
        <h3><i class="ico ico-paw-print" aria-hidden="true"></i> Les Cabots de Fernelmont</h3>
        <span class="carte-abonnement-statut">Abonnement n°${cycle.numero}${cycle.actif ? ' — en cours' : ' — terminé'}</span>
      </div>
      <div class="carte-stamps" style="--stamps-total:${total};">${stamps}</div>
      <div class="carte-abonnement-legende">
        <span><i class="ico ico-circle-check" aria-hidden="true"></i> Présent (P)</span>
        <span><i class="ico ico-timer" aria-hidden="true"></i> Non répondu (NR)</span>
        ${cycle.numero === 1 ? '<span><i class="ico ico-sparkles" aria-hidden="true"></i> Cours d\'essai</span>' : ''}
        <span><i class="ico ico-gift" aria-hidden="true"></i> Cours gratuit</span>
      </div>
    </div>`;
}

// ==========================================================================
// DOG SITTING — visible uniquement si l'admin a donné l'accès. Un seul
// chien accueilli à la fois : si la période chevauche une réservation déjà
// validée, la demande part "en attente" et Katia doit valider elle-même.
// ==========================================================================
async function chargerDogSittingMembre() {
  const selectChien = document.getElementById('ds-chien');
  const chiensActifs = (membreData.chiens || []).filter(c => !c.archive);
  selectChien.innerHTML = chiensActifs.map(c => `<option value="${escapeHtml(c.nom)}">${escapeHtml(c.nom)}</option>`).join('')
    || '<option value="">Ajoutez d\'abord un chien dans "Mon chien"</option>';

  await chargerMesDemandesDogSitting();
}

async function tarifsDogSittingParNuit() {
  const snap = await getDocs(query(collection(db, 'services'), where('categorie', '==', 'Dog Sitting')));
  let membre = 22, nonMembre = 25; // valeurs par défaut si le service n'a pas encore été configuré
  snap.forEach(d => {
    if (typeof d.data().prix === 'number') membre = d.data().prix;
    if (typeof d.data().prixNonMembre === 'number') nonMembre = d.data().prixNonMembre;
  });
  return { membre, nonMembre };
}

// Nombre de nuits facturées : le nombre de nuits entre l'arrivée et le
// départ, +1 nuit si arrivée avant 14h, +1 nuit si départ après 12h —
// arrivée à partir de 14h et départ avant 12h ne coûtent jamais de
// supplément.
function calculerNuitsDogSitting(dateDebut, dateFin, heureArrivee, heureDepart) {
  const d1 = new Date(dateDebut + 'T00:00:00');
  const d2 = new Date(dateFin + 'T00:00:00');
  let nuits = Math.max(1, Math.round((d2 - d1) / (1000 * 60 * 60 * 24)));
  if (heureArrivee && heureArrivee < '14:00') nuits += 1;
  if (heureDepart && heureDepart > '12:00') nuits += 1;
  return nuits;
}

async function chargerMesDemandesDogSitting() {
  const snap = await getDocs(query(collection(db, 'dogsitting'), where('membreId', '==', membreUid)));
  const demandes = [];
  snap.forEach(d => demandes.push({ id: d.id, ...d.data() }));
  demandes.sort((a, b) => (b.dateDebut || '').localeCompare(a.dateDebut || ''));

  const nonVues = demandes.filter(r => r.vuParMembre === false);
  mesDemandesDogSittingIds = demandes.map(r => r.id);
  mesDemandesDogSittingCache = demandes;
  document.getElementById('tabDogSittingBtn')?.classList.toggle('has-unread', nonVues.length > 0);

  const wrap = document.getElementById('zoneDogSitting');
  if (demandes.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune demande pour l\'instant.</div>';
    return;
  }
  wrap.innerHTML = demandes.map(r => {
    const badge = r.statut === 'validee' ? '<span class="badge badge-ok">Validée</span>'
      : r.statut === 'refusee' ? '<span class="badge badge-danger">Refusée</span>'
      : r.statut === 'annulee' ? '<span class="badge badge-danger">Annulée par Katia</span>'
      : '<span class="badge badge-warn">En attente de validation (dates déjà réservées)</span>';

    let blocAcompte = '';
    if (r.statut === 'annulee' && r.motifAnnulation) {
      blocAcompte = `<div class="banner-alert" style="margin-top:8px;">Motif : ${escapeHtml(r.motifAnnulation)}</div>`;
    } else if (r.statut === 'validee' && r.acompte) {
      const communication = `Dog Sitting ${r.chienNom} ${r.dateDebut}`;
      if (r.acompteValide) {
        const montantPaye = r.montantAcomptePaye ?? r.acompte;
        blocAcompte = `<div style="margin-top:8px;"><span class="badge badge-ok"><i class="ico ico-circle-check" aria-hidden="true"></i> Date bloquée — acompte reçu et validé</span></div>
          <div class="data-sub" style="margin-top:4px;">Montant de l'acompte payé : <strong>${montantPaye.toFixed(2)} €</strong></div>`;
      } else {
        blocAcompte = `
          <div class="banner-alert" style="margin-top:8px;">
            Un acompte de <strong>30%</strong> est requis pour bloquer définitivement ces dates : <strong>${r.acompte.toFixed(2)} €</strong> (sur un total estimé de ${r.total.toFixed(2)} €).<br>
            À verser sur : <strong>${ENTREPRISE_IBAN}</strong> (BIC ${ENTREPRISE_BIC})<br>
            Communication : <strong>${escapeHtml(communication)}</strong>
            <div class="presence-btns" style="margin-top:8px;">
              ${r.acomptePaye
                ? '<span class="badge badge-ok">Vous avez indiqué avoir payé</span> <span class="badge badge-warn">En attente de validation par Katia</span>'
                : `<button class="btn-sm primary" data-on-click="window.signalerAcomptePaye('${r.id}')">J'ai payé l'acompte</button>`}
            </div>
          </div>`;
      }
    }

    // Demande de modification de dates : uniquement possible sur une période
    // déjà validée (pas en attente, refusée ou annulée) — soumise à
    // l'approbation de Katia, comme la demande d'annulation de présence.
    let blocModifDates = '';
    if (r.statut === 'validee') {
      if (r.demandeModifStatut === 'attente') {
        blocModifDates = `
          <div class="banner-alert" style="margin-top:8px;">
            <i class="ico ico-bell" aria-hidden="true"></i> Demande de modification envoyée — en attente de validation par Katia.<br>
            Nouvelles dates demandées : du <strong>${r.demandeModifDateDebut}</strong> ${r.demandeModifHeureArrivee || ''} au <strong>${r.demandeModifDateFin}</strong> ${r.demandeModifHeureDepart || ''}<br>
            Motif : <em>${escapeHtml(r.demandeModifMotif || '')}</em>
          </div>`;
      } else {
        let infoDerniereDemande = '';
        if (r.demandeModifStatut === 'refusee') {
          infoDerniereDemande = `<div class="data-sub" style="margin-top:4px;">Votre dernière demande de modification a été refusée${r.demandeModifMotifRefus ? ` — motif : <em>${escapeHtml(r.demandeModifMotifRefus)}</em>` : ''}.</div>`;
        }
        blocModifDates = `
          ${infoDerniereDemande}
          <button class="btn-sm" style="margin-top:8px;" data-on-click="window.ouvrirDemandeModifDogSitting('${r.id}')"><i class="ico ico-pen-line" aria-hidden="true"></i> Demander une modification de dates (avec justificatif)</button>`;
      }
    }

    return `
    <div class="data-row">
      <div class="data-main">
        <div class="data-title">${escapeHtml(r.chienNom)} ${badge}</div>
        <div class="data-sub">Du ${r.dateDebut} ${r.heureArrivee || ''} au ${r.dateFin} ${r.heureDepart || ''}${r.total != null ? ` · <strong>Total : ${r.total.toFixed(2)} € TTC</strong>${r.nbNuits ? ` (${r.nbNuits} nuit${r.nbNuits > 1 ? 's' : ''})` : ''}` : ''}</div>
        ${blocAcompte}
        ${blocModifDates}
      </div>
    </div>`;
  }).join('');
}

window.ouvrirDemandeModifDogSitting = (reservationId) => {
  const resa = mesDemandesDogSittingCache.find(x => x.id === reservationId);
  if (!resa) return;
  const html = `
    <div class="modal-overlay" id="modalOverlayModifDS">
      <div class="modal-box">
        <h3><i class="ico ico-pen-line" aria-hidden="true"></i> Demander une modification de dates</h3>
        <p style="color:var(--slate); font-size:0.85rem;">Katia doit valider votre demande. Tant qu'elle n'a pas validé, les dates actuelles restent en vigueur. Le prix sera automatiquement recalculé si la demande est acceptée.</p>
        <p style="color:var(--slate); font-size:0.85rem;">Dates actuelles : du <strong>${resa.dateDebut}</strong> ${resa.heureArrivee || ''} au <strong>${resa.dateFin}</strong> ${resa.heureDepart || ''}</p>
        <div class="form-grid">
          <div class="field"><label>Nouvelle date d'arrivée</label><input type="date" id="moddS-dateDebut" value="${resa.dateDebut || ''}"></div>
          <div class="field"><label>Nouvelle date de départ</label><input type="date" id="moddS-dateFin" value="${resa.dateFin || ''}"></div>
        </div>
        <div class="form-grid">
          <div class="field"><label>Nouvelle heure d'arrivée</label><input type="time" id="moddS-heureArrivee" value="${resa.heureArrivee || ''}"></div>
          <div class="field"><label>Nouvelle heure de départ</label><input type="time" id="moddS-heureDepart" value="${resa.heureDepart || ''}"></div>
        </div>
        <div class="field"><label>Motif / justificatif (obligatoire)</label><textarea id="moddS-motif" rows="3" style="width:100%; box-sizing:border-box; resize:vertical;" placeholder="ex: changement de dates de vacances, imprévu familial..."></textarea></div>
        <div class="modal-actions">
          <button class="btn-sm" data-on-click="document.getElementById('modalOverlayModifDS').remove()">Annuler</button>
          <button class="btn-sm primary" id="moddS-envoyer">Envoyer la demande</button>
        </div>
        <p id="moddS-statut" style="font-size:0.85rem; color:var(--slate); margin-top:8px;"></p>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('moddS-envoyer').addEventListener('click', async () => {
    const statutEl = document.getElementById('moddS-statut');
    const dateDebut = document.getElementById('moddS-dateDebut').value;
    const dateFin = document.getElementById('moddS-dateFin').value;
    const heureArrivee = document.getElementById('moddS-heureArrivee').value;
    const heureDepart = document.getElementById('moddS-heureDepart').value;
    const motif = document.getElementById('moddS-motif').value.trim();

    if (!dateDebut || !dateFin) { statutEl.textContent = 'Merci de renseigner les deux dates.'; return; }
    if (dateFin < dateDebut) { statutEl.textContent = 'La date de départ doit être après la date d\'arrivée.'; return; }
    if (!motif) { statutEl.textContent = 'Merci d\'indiquer un motif/justificatif.'; return; }

    try {
      await updateDoc(doc(db, 'dogsitting', reservationId), {
        demandeModifDateDebut: dateDebut, demandeModifDateFin: dateFin,
        demandeModifHeureArrivee: heureArrivee, demandeModifHeureDepart: heureDepart,
        demandeModifMotif: motif, demandeModifStatut: 'attente', demandeModifDate: serverTimestamp(),
        vuParAdmin: false
      });

      // Même mécanisme que les autres notifications du site : message
      // automatique dans le chat, sans quoi Katia n'a aucun moyen de savoir
      // qu'une demande de modification existe tant qu'elle ne rouvre pas
      // l'onglet Dog Sitting par hasard.
      const texteAuto = `Demande de modification de dates Dog Sitting : je souhaite déplacer ma réservation du ${resa.dateDebut} au ${dateDebut}–${dateFin} (motif : ${motif}). À valider ou refuser depuis l'onglet "Dog Sitting".`;
      await addDoc(collection(db, 'conversations', membreUid, 'messages'), {
        texte: texteAuto, expediteur: 'membre', dateEnvoi: new Date().toISOString(), lu: false
      });
      await setDoc(doc(db, 'conversations', membreUid), {
        dernierMessage: texteAuto, dateDernierMessage: new Date().toISOString(), nonLuAdmin: true
      }, { merge: true });
      chargerChat();

      document.getElementById('modalOverlayModifDS').remove();
      chargerMesDemandesDogSitting();
    } catch (err) {
      statutEl.textContent = 'Erreur : ' + (err.message || err);
    }
  });
};

window.signalerAcomptePaye = async (reservationId) => {
  await updateDoc(doc(db, 'dogsitting', reservationId), { acomptePaye: true });
  chargerMesDemandesDogSitting();
};

document.getElementById('ds-envoyer').addEventListener('click', async () => {
  const statutEl = document.getElementById('ds-statut');
  const chienNom = document.getElementById('ds-chien').value;
  const dateDebut = document.getElementById('ds-dateDebut').value;
  const dateFin = document.getElementById('ds-dateFin').value;
  const heureArrivee = document.getElementById('ds-heureArrivee').value;
  const heureDepart = document.getElementById('ds-heureDepart').value;

  if (!chienNom || !dateDebut || !dateFin) { statutEl.textContent = 'Merci de remplir le chien et les deux dates.'; return; }
  if (dateFin < dateDebut) { statutEl.textContent = 'La date de départ doit être après la date d\'arrivée.'; return; }
  if (!document.getElementById('ds-consentement').checked) { statutEl.textContent = 'Merci de confirmer avoir pris connaissance des conditions (case à cocher en bas du formulaire).'; return; }

  const apporte = {
    carnet: document.getElementById('ds-apporte-carnet').checked,
    couche: document.getElementById('ds-apporte-couche').checked,
    gamelle: document.getElementById('ds-apporte-gamelle').checked,
    nourriture: document.getElementById('ds-apporte-nourriture').checked
  };
  const servicesDemandes = {
    domicile: document.getElementById('ds-service-domicile').checked,
    balades: document.getElementById('ds-service-balades').checked,
    reeducation: document.getElementById('ds-service-reeducation').checked,
    toilettage: document.getElementById('ds-service-toilettage').value
  };
  const habitudesDeVie = document.getElementById('ds-habitudes').value.trim();

  statutEl.textContent = 'Envoi en cours...';

  try {
    // Vérifie s'il y a chevauchement avec une réservation déjà validée
    // (tous membres confondus) : un seul chien à la fois par défaut.
    // Utilise le miroir "dogsitting_dates" (dates + statut UNIQUEMENT,
    // jamais de nom de membre/chien/notes) pour ne jamais exposer les
    // données personnelles des autres membres pendant cette vérification.
    const snap = await getDocs(query(collection(db, 'dogsitting_dates'), where('statut', '==', 'validee')));
    let chevauchement = false;
    snap.forEach(d => {
      const r = d.data();
      if (dateDebut <= r.dateFin && r.dateDebut <= dateFin) chevauchement = true;
    });

    const tarifs = await tarifsDogSittingParNuit();
    const tarifNuit = membreData.accesCours ? tarifs.membre : tarifs.nonMembre;
    const nbNuits = calculerNuitsDogSitting(dateDebut, dateFin, heureArrivee, heureDepart);
    const total = tarifNuit * nbNuits;
    const acompte = Math.round(total * TAUX_ACOMPTE_DOGSITTING_MEMBRE * 100) / 100;
    const statutDemande = chevauchement ? 'attente' : 'validee';

    const refDemande = await addDoc(collection(db, 'dogsitting'), {
      membreId: membreUid, chienNom, dateDebut, dateFin, heureArrivee, heureDepart,
      apporte, servicesDemandes, habitudesDeVie,
      statut: statutDemande,
      tarifNuit, nbNuits, reductionDemiNuits: 0,
      total, acompte, acomptePaye: false, acompteValide: false, vuParMembre: true, vuParAdmin: false,
      dateCreation: serverTimestamp()
    });
    await setDoc(doc(db, 'dogsitting_dates', refDemande.id), { dateDebut, dateFin, statut: statutDemande });

    statutEl.textContent = chevauchement
      ? 'Ces dates chevauchent une réservation existante : votre demande est en attente de validation par Katia.'
      : 'Demande envoyée et validée automatiquement (aucun autre chien sur ces dates) !';
    chargerMesDemandesDogSitting();
  } catch (err) {
    statutEl.textContent = 'Erreur : ' + (err.code || '') + ' — ' + (err.message || err);
  }
});

// ==========================================================================
// COMMANDES GROUPÉES (précommandes) — ex: commande groupée de croquettes.
// Modifiable tant que la date limite n'est pas dépassée et que Katia n'a
// pas clôturé la commande groupée.
// ==========================================================================
async function chargerCampagnesMembre() {
  const snap = await getDocs(collection(db, 'campagnes'));
  let campagnes = [];
  snap.forEach(d => campagnes.push({ id: d.id, ...d.data() }));
  const aujourdhuiISO = dateISOLocale(new Date());
  campagnes = campagnes.filter(c => c.statut !== 'cloturee' && c.dateLimite >= aujourdhuiISO);
  campagnes.sort((a, b) => (a.dateLimite || '').localeCompare(b.dateLimite || ''));

  const wrap = document.getElementById('zoneCampagnes');
  if (campagnes.length === 0) {
    wrap.innerHTML = '<div class="empty-state">Aucune commande groupée en cours.</div>';
    return;
  }

  const precSnap = await getDocs(query(collection(db, 'precommandes'), where('membreId', '==', membreUid)));
  const mesPrecommandes = {};
  precSnap.forEach(d => { mesPrecommandes[d.data().campagneId] = { id: d.id, ...d.data() }; });

  wrap.innerHTML = campagnes.map(c => {
    const dateLimiteLabel = new Date(c.dateLimite + 'T00:00:00').toLocaleDateString('fr-BE');
    const maPrecommande = mesPrecommandes[c.id];
    const quantitesActuelles = {};
    (maPrecommande?.lignes || []).forEach(l => { quantitesActuelles[l.articleId] = l.quantite; });

    return `
    <div class="app-panel" style="margin-bottom:14px;">
      <h3>${escapeHtml(c.titre)}</h3>
      <p style="color:var(--slate); font-size:0.85rem;">${c.description ? escapeHtml(c.description) + ' — ' : ''}À commander avant le <strong>${dateLimiteLabel}</strong></p>
      <div class="form-grid" style="margin-top:10px;">
        ${(c.articles || []).map(a => `
          <div class="field">
            <label>${escapeHtml(a.nom)} (${a.prix.toFixed(2)} € TTC)</label>
            <input type="number" min="0" value="${quantitesActuelles[a.articleId] || 0}" id="camp-${c.id}-${a.articleId}" data-prix="${a.prix}" data-on-input="window.recalculerTotalPrecommande('${c.id}')">
          </div>`).join('')}
      </div>
      <p id="camp-total-${c.id}" style="font-weight:600; color:var(--navy-dark); margin-top:10px;"></p>
      <button class="btn-sm primary" style="margin-top:4px;" data-on-click="window.envoyerPrecommande('${c.id}')">
        ${maPrecommande ? 'Mettre à jour ma précommande' : 'Envoyer ma précommande'}
      </button>
      <p id="camp-statut-${c.id}" style="font-size:0.85rem; color:var(--slate); margin-top:6px;"></p>
    </div>`;
  }).join('');

  // Affiche le total initial (précommande déjà envoyée ou tout à 0).
  campagnes.forEach(c => window.recalculerTotalPrecommande(c.id));
}

window.recalculerTotalPrecommande = (campagneId) => {
  const el = document.getElementById(`camp-total-${campagneId}`);
  if (!el) return;
  const inputs = document.querySelectorAll(`input[id^="camp-${campagneId}-"]`);
  let total = 0;
  inputs.forEach(input => {
    const qte = parseInt(input.value, 10) || 0;
    const prix = parseFloat(input.dataset.prix) || 0;
    total += qte * prix;
  });
  el.textContent = `Total à payer : ${total.toFixed(2)} € TTC`;
};

window.envoyerPrecommande = async (campagneId) => {
  const snap = await getDoc(doc(db, 'campagnes', campagneId));
  const campagne = { id: campagneId, ...snap.data() };
  const statutEl = document.getElementById(`camp-statut-${campagneId}`);

  const lignes = [];
  (campagne.articles || []).forEach(a => {
    const qte = parseInt(document.getElementById(`camp-${campagneId}-${a.articleId}`).value, 10) || 0;
    if (qte > 0) lignes.push({ articleId: a.articleId, nom: a.nom, prix: a.prix, quantite: qte });
  });

  if (lignes.length === 0) { statutEl.textContent = 'Indiquez au moins une quantité.'; return; }

  const total = lignes.reduce((s, l) => s + l.prix * l.quantite, 0);

  // Le membre doit valider explicitement le prix avant l'envoi.
  const recap = lignes.map(l => `${l.quantite} × ${l.nom} = ${(l.prix * l.quantite).toFixed(2)} €`).join('\n');
  const confirme = confirm(`Confirmer votre précommande ?\n\n${recap}\n\nTotal à payer : ${total.toFixed(2)} € TTC`);
  if (!confirme) return;

  await setDoc(doc(db, 'precommandes', `${campagneId}_${membreUid}`), {
    campagneId, membreId: membreUid, lignes, total, dateCommande: serverTimestamp(), vu: false
  });
  statutEl.textContent = `Précommande envoyée (${total.toFixed(2)} € TTC)`;
};

// ==========================================================================
// Petite surprise annuelle — visible UNIQUEMENT côté membre, jamais dans
// l'admin, pour que Katia ne découvre pas le pot aux roses elle-même.
// Rappelle son anniversaire (18 novembre) aux membres, du 10 au 18 novembre
// inclus (bannière image, remplace l'ancien encart texte).
// ==========================================================================
function afficherSurpriseAnniversaireKatia() {
  if (!BANNIERES_DU_JOUR_ACTIVES) return; // V10-006 : bannières désactivées côté membres
  const aujourdhui = new Date();
  const annee = aujourdhui.getFullYear();
  const anniversaire = new Date(annee, 10, 18); // mois 10 = novembre (0-indexé)
  anniversaire.setHours(0, 0, 0, 0);
  const auj = new Date(aujourdhui); auj.setHours(0, 0, 0, 0);

  const joursRestants = Math.round((anniversaire - auj) / (1000 * 60 * 60 * 24));
  if (joursRestants < 0 || joursRestants > 8) return; // hors fenêtre (10 au 18 novembre), rien à afficher

  document.getElementById('banniereAnniversaireKatiaMembre')?.classList.remove('hidden');
}

// ==========================================================================
// TÉLÉCHARGER MA FACTURE — régénère le même PDF que l'admin, à partir des
// données déjà stockées dans 'factures' (aucun nouvel envoi de mail requis :
// le membre a directement accès à ses propres factures depuis son espace).
// ==========================================================================
const ENTREPRISE_MEMBRE = {
  nom: 'LES BEAUX CABOTS SRL',
  adresse: 'Rue Grande 26',
  codePostal: '4219',
  ville: 'Wasseiges (Meeffe)',
  tva: 'BE0729593814',
  email: 'cabotsdefernelmont@gmail.com',
  tel: '0032 494 05 17 96',
  iban: ENTREPRISE_IBAN,
  bic: ENTREPRISE_BIC
};
const TAUX_TVA_MEMBRE = 21;

window.telechargerMaFacture = async (numeroFacture) => {
  // Filtre à la fois par numéro ET par son propre membreId : garantit qu'un
  // membre ne peut jamais récupérer la facture d'un autre, même en théorie.
  const snap = await getDocs(query(collection(db, 'factures'), where('numero', '==', numeroFacture), where('membreId', '==', membreUid)));
  if (snap.empty) { alert('Facture introuvable.'); return; }
  const facture = snap.docs[0].data();

  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF();
  let y = 20;

  pdf.setFontSize(16); pdf.setFont(undefined, 'bold');
  pdf.text(ENTREPRISE_MEMBRE.nom, 15, y);
  pdf.setFontSize(10); pdf.setFont(undefined, 'normal');
  y += 6; pdf.text('Les Cabots de Fernelmont', 15, y);
  y += 5; pdf.text(`${ENTREPRISE_MEMBRE.adresse}, ${ENTREPRISE_MEMBRE.codePostal} ${ENTREPRISE_MEMBRE.ville}`, 15, y);
  y += 5; pdf.text(`TVA ${ENTREPRISE_MEMBRE.tva}`, 15, y);
  y += 5; pdf.text(`${ENTREPRISE_MEMBRE.email} — ${ENTREPRISE_MEMBRE.tel}`, 15, y);

  pdf.setFontSize(14); pdf.setFont(undefined, 'bold');
  pdf.text('FACTURE', 150, 20);
  pdf.setFontSize(10); pdf.setFont(undefined, 'normal');
  pdf.text(`N° ${facture.numero}`, 150, 27);
  pdf.text(`Date : ${new Date(facture.dateEmission + 'T00:00:00').toLocaleDateString('fr-BE')}`, 150, 32);

  y = 55;
  pdf.setFont(undefined, 'bold'); pdf.text('Client', 15, y); pdf.setFont(undefined, 'normal');
  y += 6; pdf.text(membreData.nomMaitre || '', 15, y);
  if (membreData.adressePostale) { y += 5; pdf.text(membreData.adressePostale, 15, y); }
  if (membreData.email) { y += 5; pdf.text(membreData.email, 15, y); }

  y += 12;
  pdf.setFillColor(27, 58, 92);
  pdf.rect(15, y, 180, 8, 'F');
  pdf.setTextColor(255, 255, 255); pdf.setFont(undefined, 'bold'); pdf.setFontSize(9);
  pdf.text('Description', 18, y + 5.5);
  pdf.text('Qté', 120, y + 5.5);
  pdf.text('PU TTC', 140, y + 5.5);
  pdf.text('Total TTC', 168, y + 5.5);
  pdf.setTextColor(0, 0, 0); pdf.setFont(undefined, 'normal');
  y += 8;

  (facture.lignes || []).forEach(l => {
    y += 8;
    pdf.text(String(l.description).slice(0, 55), 18, y);
    pdf.text(String(l.quantite), 120, y);
    pdf.text(l.prixUnitaireTTC.toFixed(2) + ' €', 140, y);
    pdf.text(l.totalTTC.toFixed(2) + ' €', 168, y);
  });

  y += 14;
  pdf.line(120, y, 195, y);
  y += 6;
  pdf.text('Total HT :', 140, y); pdf.text(facture.totalHT.toFixed(2) + ' €', 168, y);
  y += 6;
  pdf.text(`TVA ${TAUX_TVA_MEMBRE}% :`, 140, y); pdf.text(facture.totalTVA.toFixed(2) + ' €', 168, y);
  y += 6;
  pdf.setFont(undefined, 'bold');
  pdf.text('Total TTC :', 140, y); pdf.text(facture.totalTTC.toFixed(2) + ' €', 168, y);
  pdf.setFont(undefined, 'normal');

  y += 14;
  pdf.setFontSize(9);
  pdf.text(`À payer sur le compte ${ENTREPRISE_MEMBRE.iban} (BIC ${ENTREPRISE_MEMBRE.bic}) — communication : ${facture.numero}`, 15, y);

  y += 14;
  pdf.setFontSize(8); pdf.setTextColor(90, 100, 110);
  pdf.text('Facture soumise aux Conditions Générales de Vente disponibles sur le site du club.', 15, y);
  y += 10;
  pdf.text(`${ENTREPRISE_MEMBRE.nom} — TVA ${ENTREPRISE_MEMBRE.tva} — ${ENTREPRISE_MEMBRE.adresse}, ${ENTREPRISE_MEMBRE.codePostal} ${ENTREPRISE_MEMBRE.ville}`, 15, y);

  pdf.save(`Facture_${facture.numero}.pdf`);
};

// ==========================================================================
// NOTIFICATIONS NAVIGATEUR — pas de vraies notifications "push" façon appli
// mobile (ça demanderait un service payant), mais tant que cette page reste
// ouverte dans un onglet (même en arrière-plan), on peut alerter le membre
// en temps réel pour un nouveau message ou un nouvel article.
// ==========================================================================
let notifsActives = false;
let premierChargementArticles = true;
let dernierNbArticlesConnu = null;

function initNotifications() {
  const btn = document.getElementById('btnActiverNotifs');
  const statutEl = document.getElementById('notifsStatut');
  if (!btn) return;

  if (!('Notification' in window)) {
    statutEl.textContent = 'Votre navigateur ne prend pas en charge les notifications.';
    btn.disabled = true;
    return;
  }

  if (Notification.permission === 'granted') {
    activerEcouteNotifications();
    btn.textContent = 'Notifications activées';
    btn.disabled = true;
  } else if (Notification.permission === 'denied') {
    statutEl.textContent = 'Les notifications sont bloquées pour ce site — activez-les dans les réglages de votre navigateur si vous changez d\'avis.';
  }

  btn.addEventListener('click', async () => {
    const permission = await Notification.requestPermission();
    if (permission === 'granted') {
      activerEcouteNotifications();
      btn.textContent = 'Notifications activées';
      btn.disabled = true;
      statutEl.textContent = '';
    } else {
      statutEl.textContent = 'Notifications refusées. Vous pouvez réessayer en cliquant à nouveau, ou les activer depuis les réglages du navigateur.';
    }
  });
}

function activerEcouteNotifications() {
  if (notifsActives) return;
  notifsActives = true;

  // Nouveau message de Katia
  onSnapshot(doc(db, 'conversations', membreUid), (snap) => {
    if (snap.exists() && snap.data().nonLuMembre) {
      new Notification('Les Beaux Cabots', {
        body: 'Nouveau message de Katia !',
        icon: 'assets/083-logo.png'
      });
    }
  });

  // Nouvel article sur le blog
  onSnapshot(collection(db, 'articles'), (snap) => {
    if (premierChargementArticles) {
      premierChargementArticles = false;
      dernierNbArticlesConnu = snap.size;
      return;
    }
    if (dernierNbArticlesConnu !== null && snap.size > dernierNbArticlesConnu) {
      new Notification('Les Beaux Cabots', {
        body: 'Un nouvel article a été publié sur le blog du club !',
        icon: 'assets/083-logo.png'
      });
    }
    dernierNbArticlesConnu = snap.size;
  });
}

window.marquerDogSittingVu = async () => {
  if (mesDemandesDogSittingIds.length === 0) return;
  await Promise.all(mesDemandesDogSittingIds.map(id =>
    updateDoc(doc(db, 'dogsitting', id), { vuParMembre: true })
  ));
  document.getElementById('tabDogSittingBtn')?.classList.remove('has-unread');
};

// ==========================================================================
// RÈGLEMENT D'ORDRE INTÉRIEUR (ROI) — lecture + approbation obligatoire.
// ==========================================================================
async function chargerRoiMembre() {
  const snap = await getDoc(doc(db, 'reglement', 'roi'));
  const version = snap.exists() ? snap.data().version : 1;
  const texte = snap.exists() ? snap.data().texte : '';

  document.getElementById('roi-zoneTexte').textContent = texte || 'Le règlement sera bientôt disponible ici.';

  const dejaApprouve = (membreData.reglementVersionApprouvee || 0) >= version;
  document.getElementById('tabReglementBtn')?.classList.toggle('has-unread', !!texte && !dejaApprouve);

  const zoneApprobation = document.getElementById('roi-zoneApprobation');
  if (!texte) {
    zoneApprobation.innerHTML = '';
  } else if (dejaApprouve) {
    const dateLabel = membreData.reglementApprouveLe ? new Date(membreData.reglementApprouveLe + 'T00:00:00').toLocaleDateString('fr-BE') : '';
    zoneApprobation.innerHTML = `<span class="badge badge-ok"><i class="ico ico-circle-check" aria-hidden="true"></i> Vous avez approuvé ce règlement (version ${version})${dateLabel ? ' le ' + dateLabel : ''}</span>`;
  } else {
    zoneApprobation.innerHTML = `
      <label class="membre-check-row">
        <input type="checkbox" id="roi-checkbox">
        <span>Je déclare avoir lu et j'approuve le Règlement d'Ordre Intérieur ci-dessus.</span>
      </label>
      <button class="btn-sm primary" id="roi-valider" style="margin-top:10px;">Valider mon approbation</button>
      <p id="roi-statutMembre" style="font-size:0.85rem; color:var(--slate); margin-top:6px;"></p>`;

    document.getElementById('roi-valider').addEventListener('click', async () => {
      const statutEl = document.getElementById('roi-statutMembre');
      if (!document.getElementById('roi-checkbox').checked) { statutEl.textContent = 'Merci de cocher la case avant de valider.'; return; }
      const aujourdhui = dateISOLocale(new Date());
      await updateDoc(doc(db, 'membres', membreUid), {
        reglementApprouve: true, reglementApprouveLe: aujourdhui, reglementVersionApprouvee: version
      });
      membreData.reglementApprouve = true;
      membreData.reglementApprouveLe = aujourdhui;
      membreData.reglementVersionApprouvee = version;
      document.getElementById('blocRoiNonSigne')?.classList.add('hidden');
      chargerRoiMembre();
    });
  }
}

// ==========================================================================
// FICHE DE RENSEIGNEMENTS — questionnaire anonyme (aucun lien avec le
// compte du membre dans les réponses elles-mêmes).
// ==========================================================================
function chargerEnqueteAnonyme() {
  const wrap = document.getElementById('enquete-form');
  if (!wrap) return;

  if (membreData.enqueteRenseignementsSoumise) {
    wrap.innerHTML = '<div class="empty-state">Merci, vous avez déjà répondu à ce questionnaire.</div>';
    return;
  }

  const chiensActifs = (membreData.chiens || []).filter(c => !c.archive);

  wrap.innerHTML = `
    <div class="banner-alert" style="margin-bottom:14px;">
      Par défaut, votre identifiant et le nom de votre chien sont joints à vos réponses (utile pour Katia). Vous pouvez cocher la case ci-dessous pour les retirer et répondre anonymement.
    </div>
    <label class="membre-check-row" style="margin-bottom:14px;">
      <input type="checkbox" id="eq-anonymiser">
      <span>Je préfère répondre anonymement (retire mon identifiant et le nom de mon chien)</span>
    </label>

    <div class="form-grid" id="eq-identiteWrap">
      <div class="field"><label>Identifiant</label><input id="eq-identifiant" value="${escapeHtml(membreData.identifiant || '')}" disabled></div>
      <div class="field"><label>Chien concerné</label>
        <select id="eq-chienNom">
          ${chiensActifs.map(c => `<option value="${escapeHtml(c.nom)}">${escapeHtml(c.nom)}</option>`).join('') || '<option value="">—</option>'}
        </select>
      </div>
    </div>

    <div class="field"><label>Tranche d'âge du maître</label>
      <select id="eq-age">
        <option value="20-30 ans">20-30 ans</option>
        <option value="30-40 ans">30-40 ans</option>
        <option value="40-50 ans">40-50 ans</option>
        <option value="50-60 ans">50-60 ans</option>
        <option value="60 ans et plus">60 ans et plus</option>
      </select>
    </div>
    <div class="form-grid">
      <div class="field"><label>Race du chien</label><input id="eq-race"></div>
      <div class="field"><label>Sexe</label>
        <select id="eq-sexe"><option value="Mâle">Mâle</option><option value="Femelle">Femelle</option></select>
      </div>
    </div>
    <div class="field"><label>Élevage (nom, si connu)</label><input id="eq-elevage"></div>
    <div class="field"><label>Âge du retrait du chiot (en semaines)</label><input type="number" id="eq-ageRetrait"></div>
    <div class="form-grid">
      <div class="field"><label>Avez-vous pu voir le chiot régulièrement chez l'éleveur ?</label>
        <select id="eq-vuRegulierement"><option value="Oui">Oui</option><option value="Non">Non</option></select>
      </div>
      <div class="field"><label>L'avez-vous choisi vous-même ?</label>
        <select id="eq-choisiSoiMeme"><option value="Oui">Oui, moi-même</option><option value="Non">Non, imposé par l'éleveur</option></select>
      </div>
    </div>
    <div class="field"><label>Si choisi vous-même, sur quels critères ?</label><input id="eq-criteres"></div>
    <div class="field"><label>Est-ce votre premier chien ?</label>
      <select id="eq-premierChien"><option value="Oui">Oui</option><option value="Non">Non</option></select>
    </div>
    <div class="field"><label>Avez-vous cherché longtemps pour trouver cette race/cet élevage ?</label><input id="eq-recherche"></div>
    <div class="field"><label>Pourquoi un mâle ? Pourquoi une femelle ?</label><input id="eq-pourquoiSexe"></div>
    <div class="field"><label>Avez-vous des enfants ? Si oui, combien et de quel âge ?</label><input id="eq-enfants"></div>
    <div class="field"><label>Connaissez-vous bien cette race ?</label><input id="eq-connaissanceRace"></div>
    <div class="field"><label>Quelles sont les raisons qui vous ont mené à ce choix de race ?</label><textarea id="eq-raisonsChoix" rows="2" style="width:100%; box-sizing:border-box; resize:vertical;"></textarea></div>
    <div class="field"><label>Comment se sont passées les premières semaines à la maison ?</label><textarea id="eq-premieresSemaines" rows="3" style="width:100%; box-sizing:border-box; resize:vertical;"></textarea></div>

    <button class="btn-sm primary" id="eq-envoyer" style="margin-top:10px;">Envoyer mes réponses</button>
    <p id="eq-statut" style="font-size:0.85rem; color:var(--slate); margin-top:8px;"></p>`;

  document.getElementById('eq-anonymiser').addEventListener('change', (e) => {
    document.getElementById('eq-identiteWrap').classList.toggle('hidden', e.target.checked);
  });

  document.getElementById('eq-envoyer').addEventListener('click', async () => {
    const statutEl = document.getElementById('eq-statut');
    statutEl.textContent = 'Envoi en cours...';
    const anonymiser = document.getElementById('eq-anonymiser').checked;
    try {
      await addDoc(collection(db, 'enquetes_renseignements'), {
        identifiant: anonymiser ? null : (membreData.identifiant || null),
        chienNom: anonymiser ? null : (document.getElementById('eq-chienNom').value || null),
        age: document.getElementById('eq-age').value,
        race: document.getElementById('eq-race').value.trim(),
        sexe: document.getElementById('eq-sexe').value,
        elevage: document.getElementById('eq-elevage').value.trim(),
        ageRetrait: document.getElementById('eq-ageRetrait').value,
        vuRegulierement: document.getElementById('eq-vuRegulierement').value,
        choisiSoiMeme: document.getElementById('eq-choisiSoiMeme').value,
        criteres: document.getElementById('eq-criteres').value.trim(),
        premierChien: document.getElementById('eq-premierChien').value,
        recherche: document.getElementById('eq-recherche').value.trim(),
        pourquoiSexe: document.getElementById('eq-pourquoiSexe').value.trim(),
        enfants: document.getElementById('eq-enfants').value.trim(),
        connaissanceRace: document.getElementById('eq-connaissanceRace').value.trim(),
        raisonsChoix: document.getElementById('eq-raisonsChoix').value.trim(),
        premieresSemaines: document.getElementById('eq-premieresSemaines').value.trim(),
        dateEnvoi: serverTimestamp()
      });
      await updateDoc(doc(db, 'membres', membreUid), { enqueteRenseignementsSoumise: true });
      membreData.enqueteRenseignementsSoumise = true;
      chargerEnqueteAnonyme();
    } catch (err) {
      statutEl.textContent = 'Erreur : ' + (err.message || err);
    }
  });
}

// ==========================================================================
// ANNULATION TARDIVE D'UNE PRÉSENCE DÉJÀ VALIDÉE — possible jusqu'à 1h
// avant le cours, avec justificatif obligatoire. Katia doit valider pour
// que le cours ne soit pas décompté de l'abonnement.
// ==========================================================================
window.ouvrirDemandeAnnulation = (dateISO, groupeId) => {
  const html = `
    <div class="modal-overlay" id="modalOverlayAnnulPresence">
      <div class="modal-box">
        <h3>Annuler ma présence</h3>
        <p style="color:var(--slate); font-size:0.85rem;">Katia doit valider votre demande pour que ce cours ne compte pas dans votre abonnement. Sans validation, il reste décompté normalement.</p>
        <div class="field"><label>Motif (obligatoire)</label><textarea id="annulpres-motif" rows="3" style="width:100%; box-sizing:border-box; resize:vertical;" placeholder="ex: mon chien est malade, empêchement de dernière minute..."></textarea></div>
        <div class="modal-actions">
          <button class="btn-sm" data-on-click="document.getElementById('modalOverlayAnnulPresence').remove()">Retour</button>
          <button class="btn-sm primary" id="annulpres-envoyer">Envoyer la demande</button>
        </div>
        <p id="annulpres-statut" style="font-size:0.85rem; color:var(--slate); margin-top:8px;"></p>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);

  document.getElementById('annulpres-envoyer').addEventListener('click', async () => {
    const statutEl = document.getElementById('annulpres-statut');
    const motif = document.getElementById('annulpres-motif').value.trim();
    if (!motif) { statutEl.textContent = 'Merci d\'indiquer un motif.'; return; }

    const clePres = `${groupeId}_${dateISO}_${membreUid}`;
    try {
      await updateDoc(doc(db, 'presences', clePres), {
        demandeAnnulationMotif: motif,
        demandeAnnulationStatut: 'attente',
        demandeAnnulationDate: serverTimestamp()
      });

      // Sans ça, Katia n'avait AUCUN moyen de savoir qu'une demande
      // existait tant qu'elle ne rouvrait pas l'onglet "Ce soir" par
      // hasard — on envoie donc un message automatique (même mécanisme
      // que les autres notifications du site : point rouge sur l'onglet
      // Messages) en plus de l'enregistrement de la demande elle-même.
      const dateLabel = new Date(dateISO + 'T00:00:00').toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long' });
      const texteAuto = `Demande d'annulation tardive : je souhaite annuler ma présence au cours du ${dateLabel} (motif : ${motif}). À valider ou refuser depuis "Ce soir" > "Demandes d'annulation tardive".`;
      await addDoc(collection(db, 'conversations', membreUid, 'messages'), {
        texte: texteAuto, expediteur: 'membre', dateEnvoi: new Date().toISOString(), lu: false
      });
      await setDoc(doc(db, 'conversations', membreUid), {
        dernierMessage: texteAuto, dateDernierMessage: new Date().toISOString(), nonLuAdmin: true
      }, { merge: true });
      chargerChat();

      document.getElementById('modalOverlayAnnulPresence').remove();
      afficherProchainsCours();
    } catch (err) {
      statutEl.textContent = 'Erreur : ' + (err.message || err);
    }
  });
};


// ==========================================================================
// V10-006 — ADRESSE E-MAIL DE CONNEXION (facultative)
// --------------------------------------------------------------------------
// Le membre lie une vraie adresse à son compte Firebase. Firebase envoie un
// e-mail de confirmation ; l'adresse ne remplace l'identifiant technique
// qu'après le clic sur le lien. Ensuite : connexion avec cette adresse, et
// "Mot de passe oublié ?" disponible sur la page de connexion.
// Réservé aux membres : la page admin ne propose jamais cette option.
// ==========================================================================
function afficherEtatEmailConnexion() {
  const etat = document.getElementById('me-etat');
  if (!etat || !auth.currentUser) return;
  const email = auth.currentUser.email || '';
  if (estEmailTechnique(email)) {
    etat.innerHTML = 'Aucune adresse liée : vous vous connectez avec votre identifiant <strong>' + escapeHtml(membreData?.identifiant || '') + '</strong>.';
    const champ = document.getElementById('me-email');
    if (champ && !champ.value && membreData?.email) champ.value = membreData.email;
  } else {
    etat.innerHTML = '<i class="ico ico-circle-check" aria-hidden="true"></i> Adresse liée : <strong>' + escapeHtml(email) + '</strong>. Connectez-vous avec cette adresse.';
  }
}

document.getElementById('btnLierEmail')?.addEventListener('click', async () => {
  const statut = document.getElementById('me-statut');
  const email = document.getElementById('me-email').value.trim().toLowerCase();
  const mdp = document.getElementById('me-mdp').value;
  statut.style.color = '#B3432B';
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || estEmailTechnique(email)) { statut.textContent = 'Merci d\'indiquer une adresse e-mail valide.'; return; }
  if (!mdp) { statut.textContent = 'Merci d\'indiquer votre mot de passe actuel.'; return; }
  if (email === (auth.currentUser.email || '').toLowerCase()) { statut.textContent = 'Cette adresse est déjà liée à votre compte.'; return; }
  const btn = document.getElementById('btnLierEmail');
  btn.disabled = true;
  statut.style.color = 'var(--slate)';
  statut.textContent = 'Envoi en cours...';
  try {
    const credential = EmailAuthProvider.credential(auth.currentUser.email, mdp);
    await reauthenticateWithCredential(auth.currentUser, credential);
    auth.languageCode = 'fr';
    await verifyBeforeUpdateEmail(auth.currentUser, email);
    document.getElementById('me-mdp').value = '';
    statut.style.color = '#2F6B4F';
    statut.textContent = `E-mail de confirmation envoyé à ${email}. Cliquez sur le lien qu'il contient (pensez aux courriers indésirables), puis reconnectez-vous avec cette adresse.`;
  } catch (err) {
    statut.style.color = '#B3432B';
    statut.textContent = (err.code === 'auth/wrong-password' || err.code === 'auth/invalid-credential')
      ? 'Mot de passe actuel incorrect.'
      : (err.code === 'auth/email-already-in-use' ? 'Cette adresse est déjà utilisée par un autre compte.' : 'Erreur : ' + (err.message || err));
  }
  btn.disabled = false;
});


// ==========================================================================
// V10-014 — COURS D'ESSAI GRATUIT (côté membre)
// --------------------------------------------------------------------------
// Le membre en essai complète lui-même sa fiche et celle de son chien. Tant
// que la fiche est incomplète, un bandeau l'y invite et Katia ne peut pas
// planifier l'essai. Ensuite il voit l'horaire validé par Katia, ou
// l'annulation / le déplacement avec le motif. Les champs "essai" ne sont
// modifiables que par Katia et le Super Admin (règles Firestore).
// ==========================================================================
function essaiOffertDate() {
  const e = membreData?.essai;
  if (!e || !e.date || estCompteDemo(membreData)) return '';
  if (e.statut !== 'converti' && !(e.statut === 'planifie' && e.date <= dateISOLocale(new Date()))) return '';
  return e.date;
}

function renderEssaiMembre() {
  const bloc = document.getElementById('blocEssai');
  const zone = document.getElementById('zoneEssai');
  if (!bloc || !zone) return;
  const e = membreData?.essai;
  if (!e || !estEnEssai(membreData) || estCompteDemo(membreData)) { bloc.classList.add('hidden'); return; }
  bloc.classList.remove('hidden');
  const dateLabel = e.date ? new Date(e.date + 'T00:00:00').toLocaleDateString('fr-BE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) : '';
  const manquants = champsManquantsEssai(membreData);
  if (e.statut === 'fiche_a_completer' && manquants.length) {
    zone.innerHTML = `
      <p style="margin-bottom:8px;">Bienvenue ! Avant votre cours d'essai, merci de compléter votre fiche et celle de votre chien. Katia pourra ensuite vous proposer une date.</p>
      <p style="font-size:0.88rem; color:var(--slate); margin-bottom:10px;">Encore à compléter : ${escapeHtml(manquants.join(', '))}.</p>
      <div style="display:flex; gap:8px; flex-wrap:wrap;">
        <button class="btn-sm primary" type="button" data-aller-onglet="profil">Compléter ma fiche</button>
        <button class="btn-sm" type="button" data-aller-onglet="chien">Compléter la fiche de mon chien</button>
      </div>`;
  } else if (e.statut === 'fiche_a_completer') {
    zone.innerHTML = '<p>Merci, votre fiche est complète. Katia va choisir la date et le groupe de votre cours d\'essai. Vous verrez l\'horaire ici.</p>';
  } else if (e.statut === 'planifie') {
    zone.innerHTML = `
      ${e.motif ? `<p class="banner-alert" style="margin-bottom:10px;"><i class="ico ico-triangle-alert" aria-hidden="true"></i> Votre cours d'essai a été déplacé. Motif : ${escapeHtml(e.motif)}</p>` : ''}
      <p><strong>${escapeHtml(dateLabel)}${e.heure ? ' à ' + escapeHtml(e.heure) : ''}</strong>${e.groupeNom ? ' — groupe ' + escapeHtml(e.groupeNom) : ''}</p>
      <p style="font-size:0.88rem; color:var(--slate); margin-top:6px;">Lieu : Rue de la Faïence, 5300 Andenne. Le cours d'essai est gratuit.</p>`;
  } else if (e.statut === 'annule') {
    zone.innerHTML = `
      <p class="banner-alert"><i class="ico ico-calendar-x" aria-hidden="true"></i> Votre cours d'essai${dateLabel ? ' du ' + escapeHtml(dateLabel) : ''} est annulé.${e.motif ? ' Motif : ' + escapeHtml(e.motif) + '.' : ''}</p>
      <p style="font-size:0.88rem; color:var(--slate); margin-top:6px;">Katia vous proposera une nouvelle date.</p>`;
  }
  zone.querySelectorAll('[data-aller-onglet]').forEach(b => b.addEventListener('click', () => {
    document.querySelector(`.tab-btn[data-tab="${b.dataset.allerOnglet}"]`)?.click();
  }));
}

// ==========================================================================
// V10-014 — AVIS DU MEMBRE : publié sur le site, puis collé sur Google
// --------------------------------------------------------------------------
// Google ne permet pas de publier un avis à la place de quelqu'un : le site
// enregistre l'avis, copie le texte et ouvre la page d'avis Google, où le
// membre colle son texte, choisit ses étoiles et publie lui-même.
// Jamais pour le compte démo "Hexelya", ni pour un membre en essai.
// ==========================================================================
let lienAvisGoogle = LIEN_AVIS_GOOGLE_DEFAUT;
let monAvis = null;

function membrePeutDonnerAvis() {
  return membreData && !membreData.archive && !estCompteDemo(membreData) && !estEnEssai(membreData);
}

async function chargerLienAvisGoogle() {
  try {
    const p = await getDoc(doc(db, 'parametres', 'avis'));
    if (p.exists() && lienHttpsValide(p.data().lienGoogle)) lienAvisGoogle = p.data().lienGoogle;
  } catch (e) { /* valeur par défaut */ }
}

async function initAvisMembre() {
  const bloc = document.getElementById('blocAvisGoogle');
  if (!membrePeutDonnerAvis()) { bloc?.classList.add('hidden'); return; }
  bloc?.classList.remove('hidden');
  await chargerLienAvisGoogle();
  try {
    const d = await getDoc(doc(db, 'avis', membreUid));
    monAvis = d.exists() ? d.data() : null;
  } catch (e) { monAvis = null; }
  afficherMonAvis();
  // Fenêtre à la connexion : pas si une autre fenêtre (mot de passe
  // trimestriel obligatoire…) est déjà ouverte, pas si un avis existe.
  if (!monAvis && doitDemanderAvis(membreData) && !document.querySelector('.modal-overlay')) {
    ouvrirFenetreAvis(false);
  }
}

function afficherMonAvis() {
  const zone = document.getElementById('zoneMonAvis');
  if (!zone) return;
  if (!monAvis) {
    zone.innerHTML = `
      <p style="color:var(--slate); font-size:0.9rem; margin-bottom:12px;">Votre avis aide le club à se faire connaître auprès d'autres maîtres de la région. Il est publié sur le site et vous pouvez le coller ensuite sur Google.</p>
      <button class="btn-sm primary" type="button" id="btnDonnerAvis">Donner mon avis</button>`;
    document.getElementById('btnDonnerAvis').addEventListener('click', () => ouvrirFenetreAvis(true));
    return;
  }
  zone.innerHTML = `
    <p style="margin-bottom:6px;"><strong>Votre avis</strong> ${etoilesHtml(monAvis.note)} ${monAvis.visible === false ? '<span class="badge badge-neutral">Masqué par le club</span>' : ''}</p>
    <p style="white-space:pre-wrap; margin-bottom:6px;">${escapeHtml(monAvis.texte || '')}</p>
    <p style="font-size:0.82rem; color:var(--slate); margin-bottom:10px;">Publié sous le nom « ${escapeHtml(monAvis.prenomInitiale || '')} »${monAvis.date ? ', le ' + escapeHtml(dateCourte(monAvis.date)) : ''}.</p>
    <div style="display:flex; gap:8px; flex-wrap:wrap;">
      <button class="btn-sm" type="button" id="btnCopierAvisGoogle"><i class="ico ico-copy" aria-hidden="true"></i> Copier et ouvrir Google</button>
      <button class="btn-sm danger" type="button" id="btnSupprimerMonAvis"><i class="ico ico-trash-2" aria-hidden="true"></i> Retirer mon avis du site</button>
    </div>
    <p id="monAvisStatut" style="font-size:0.85rem; color:var(--slate); margin-top:8px;"></p>`;
  document.getElementById('btnCopierAvisGoogle').addEventListener('click', () => {
    copierTexte(monAvis.texte || '');
    window.open(lienAvisGoogle, '_blank', 'noopener');
    document.getElementById('monAvisStatut').textContent = 'Votre texte est copié : collez-le dans Google, choisissez vos étoiles et publiez.';
  });
  document.getElementById('btnSupprimerMonAvis').addEventListener('click', async () => {
    if (!confirm('Retirer votre avis du site ? (Un avis publié sur Google se retire depuis Google.)')) return;
    try {
      await deleteDoc(doc(db, 'avis', membreUid));
      monAvis = null;
      afficherMonAvis();
    } catch (e) {
      document.getElementById('monAvisStatut').textContent = 'Suppression impossible : ' + e.message;
    }
  });
}

// Copie dans le presse-papiers (avec repli pour les anciens navigateurs).
function copierTexte(texte) {
  try {
    if (navigator.clipboard?.writeText) return navigator.clipboard.writeText(texte).catch(() => copierTexteRepli(texte));
  } catch (e) { /* repli ci-dessous */ }
  copierTexteRepli(texte);
  return Promise.resolve();
}
function copierTexteRepli(texte) {
  const zone = document.createElement('textarea');
  zone.value = texte;
  zone.setAttribute('readonly', '');
  zone.style.position = 'fixed'; zone.style.opacity = '0';
  document.body.appendChild(zone);
  zone.select();
  try { document.execCommand('copy'); } catch (e) { /* rien */ }
  zone.remove();
}

function ouvrirFenetreAvis(directFormulaire) {
  if (!membrePeutDonnerAvis()) return;
  document.getElementById('modalAvis')?.remove();
  const nomPublic = prenomInitiale(membreData.nomMaitre);
  const html = `
    <div class="modal-overlay" id="modalAvis">
      <div class="modal-box" style="max-width:520px;" role="dialog" aria-labelledby="avisTitre">
        <h3 id="avisTitre"><i class="ico ico-star ico-or" aria-hidden="true"></i> Donnez-nous votre avis</h3>
        <div id="avisEtape1" class="${directFormulaire ? 'hidden' : ''}">
          <p style="margin-bottom:12px;">Vous suivez les cours du club : votre avis aide d'autres maîtres à nous trouver. Il sera publié sur le site, puis vous pourrez le coller sur Google en un clic.</p>
          <div class="modal-actions">
            <button class="btn-sm" type="button" id="avisPlusTard">Plus tard</button>
            <button class="btn-sm primary" type="button" id="avisMaintenant">Donner mon avis maintenant</button>
          </div>
        </div>
        <div id="avisEtape2" class="${directFormulaire ? '' : 'hidden'}">
          <div class="field">
            <label id="avisNoteLabel">Votre note</label>
            <div class="avis-etoiles" role="radiogroup" aria-labelledby="avisNoteLabel">
              ${[1, 2, 3, 4, 5].map(n => `<button type="button" class="avis-etoile" role="radio" aria-checked="false" data-note="${n}" aria-label="${n} étoile${n > 1 ? 's' : ''} sur 5"><i class="ico ico-star" aria-hidden="true"></i></button>`).join('')}
            </div>
          </div>
          <div class="field">
            <label for="avisTexte">Votre avis (${AVIS_TEXTE_MIN} à ${AVIS_TEXTE_MAX} caractères)</label>
            <textarea id="avisTexte" rows="5" maxlength="${AVIS_TEXTE_MAX}" spellcheck="true" lang="fr" style="resize:vertical;"></textarea>
            <div id="avisCompteur" style="font-size:0.8rem; color:var(--slate); text-align:right;">0 / ${AVIS_TEXTE_MAX}</div>
          </div>
          <label class="membre-check-row" style="align-items:flex-start;"><input type="checkbox" id="avisConsentement"><span>J'accepte que mon avis soit publié sur le site avec mon prénom et l'initiale de mon nom${nomPublic ? ` (« ${escapeHtml(nomPublic)} »)` : ''}.</span></label>
          <p id="avisStatut" style="font-size:0.88rem; color:#8A2E2E; margin-top:8px;" aria-live="polite"></p>
          <div class="modal-actions">
            <button class="btn-sm" type="button" id="avisAnnuler">Fermer</button>
            <button class="btn-sm primary" type="button" id="avisPublier">Publier sur le site et sur Google</button>
          </div>
        </div>
        <div id="avisEtape3" class="hidden">
          <p style="margin-bottom:10px;"><strong>Merci !</strong> Votre avis est publié sur le site.</p>
          <p class="banner-alert" style="margin-bottom:10px;"><i class="ico ico-copy" aria-hidden="true"></i> Votre texte est copié : collez-le dans Google, choisissez vos étoiles et publiez.</p>
          <p style="font-size:0.88rem; color:var(--slate); margin-bottom:10px;">La page Google ne s'est pas ouverte ? <a href="${escapeHtml(lienAvisGoogle)}" target="_blank" rel="noopener">Ouvrir la page d'avis Google</a>.</p>
          <div class="modal-actions">
            <button class="btn-sm primary" type="button" id="avisTerminer">Terminer</button>
          </div>
        </div>
      </div>
    </div>`;
  document.body.insertAdjacentHTML('beforeend', html);
  let note = 0;
  const fermer = () => document.getElementById('modalAvis')?.remove();
  const statut = document.getElementById('avisStatut');
  const zoneTexte = document.getElementById('avisTexte');
  document.querySelectorAll('.avis-etoile').forEach(b => b.addEventListener('click', () => {
    note = parseInt(b.dataset.note, 10);
    document.querySelectorAll('.avis-etoile').forEach(e => {
      const n = parseInt(e.dataset.note, 10);
      e.setAttribute('aria-checked', n === note ? 'true' : 'false');
      e.querySelector('.ico').className = 'ico ' + (n <= note ? 'ico-star-plein' : 'ico-star');
    });
  }));
  zoneTexte.addEventListener('input', () => {
    document.getElementById('avisCompteur').textContent = `${zoneTexte.value.trim().length} / ${AVIS_TEXTE_MAX}`;
  });
  document.getElementById('avisMaintenant').addEventListener('click', () => {
    document.getElementById('avisEtape1').classList.add('hidden');
    document.getElementById('avisEtape2').classList.remove('hidden');
    zoneTexte.focus();
  });
  document.getElementById('avisPlusTard').addEventListener('click', async () => {
    const nb = (Number(membreData.avisGoogle?.nbReports) || 0) + 1;
    const avisGoogle = { statut: 'plus_tard', date: new Date().toISOString(), nbReports: Math.min(nb, 3) };
    fermer();
    try {
      await updateDoc(doc(db, 'membres', membreUid), { avisGoogle });
      membreData.avisGoogle = avisGoogle;
    } catch (e) { console.error('Avis : report non enregistré', e); }
  });
  document.getElementById('avisAnnuler').addEventListener('click', fermer);
  document.getElementById('avisTerminer').addEventListener('click', fermer);
  document.getElementById('avisPublier').addEventListener('click', async () => {
    const texte = zoneTexte.value.trim();
    const consent = document.getElementById('avisConsentement').checked;
    if (note < 1 || note > 5) { statut.textContent = 'Choisissez une note de 1 à 5 étoiles.'; return; }
    if (texte.length < AVIS_TEXTE_MIN) { statut.textContent = `Votre avis doit faire au moins ${AVIS_TEXTE_MIN} caractères.`; return; }
    if (texte.length > AVIS_TEXTE_MAX) { statut.textContent = `Votre avis ne peut pas dépasser ${AVIS_TEXTE_MAX} caractères.`; return; }
    if (!consent) { statut.textContent = 'Cochez la case pour accepter la publication de votre avis sur le site.'; return; }
    if (!nomPublic) { statut.textContent = 'Votre nom est absent de votre fiche : contactez Katia.'; return; }
    const btn = document.getElementById('avisPublier');
    btn.disabled = true;
    statut.textContent = 'Publication...';
    // Copie et ouverture de Google tout de suite (dans le clic) : sinon
    // les navigateurs bloquent la copie et la nouvelle fenêtre.
    copierTexte(texte);
    window.open(lienAvisGoogle, '_blank', 'noopener');
    try {
      await setDoc(doc(db, 'avis', membreUid), {
        prenomInitiale: nomPublic.slice(0, 40), note, texte, date: serverTimestamp(), visible: true, consentement: true
      });
      const avisGoogle = { statut: 'fait', date: new Date().toISOString(), nbReports: Math.min(Number(membreData.avisGoogle?.nbReports) || 0, 3) };
      await updateDoc(doc(db, 'membres', membreUid), { avisGoogle }).catch(() => {});
      membreData.avisGoogle = avisGoogle;
      monAvis = { prenomInitiale: nomPublic, note, texte, date: { seconds: Math.floor(Date.now() / 1000) }, visible: true };
      afficherMonAvis();
      document.getElementById('avisEtape2').classList.add('hidden');
      document.getElementById('avisEtape3').classList.remove('hidden');
    } catch (e) {
      statut.textContent = 'Votre avis n\'a pas pu être enregistré sur le site. Votre texte est copié : vous pouvez quand même le coller sur Google.';
      btn.disabled = false;
    }
  });
}
