// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-051
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-020 — SAUVEGARDE COMPLÈTE CHIFFRÉE ET RESTAURATION (Super Admin seul)
// --------------------------------------------------------------------------
// L'offre gratuite de Firebase ne sauvegarde rien. L'export Excel sert à
// consulter les données, mais il ne permet pas de les remettre en place.
// Ici :
// 1. SAUVEGARDER : lit toutes les collections (sauf "mots_de_passe", qui
//    ne doit jamais sortir de Firebase) et les sous-collections (messages,
//    commentaires des vidéos), puis télécharge un fichier chiffré
//    (.cabots). Sans la phrase de passe, il est illisible.
// 2. VÉRIFIER UNE SAUVEGARDE : ouvre le fichier, le déchiffre et compare
//    avec la base actuelle (nombre d'éléments, éléments disparus). Ne
//    modifie rien. C'est le "test de restauration" du mois.
// 3. RESTAURER LES ÉLÉMENTS DISPARUS : recrée uniquement les éléments qui
//    n'existent plus. Ce qui existe n'est JAMAIS écrasé.
// Les comptes de connexion (Firebase Authentication) ne sont pas dans
// Firestore : un compte supprimé doit être recréé depuis l'onglet Membres.
// Règles Firestore : bloc "RESTAURATION" (création réservée au Super Admin).
// ==========================================================================
import {
  db, doc, getDoc, setDoc, collection, getDocs, serverTimestamp, Timestamp
} from "./firebase-config.js?v=V10-051";
import { versJson, depuisJson, chiffrer, dechiffrer, LONGUEUR_MIN_PHRASE } from "./sauvegarde-coeur.js?v=V10-051";
import { VERSION_SITE } from "./version.js?v=V10-051";

export const COLLECTIONS_SAUVEGARDE = [
  'membres', 'groupes', 'presences', 'abonnements', 'annulations', 'confirmations', 'exceptions_horaire',
  'paiements', 'factures', 'notes_credit', 'services', 'articles_boutique', 'commandes', 'campagnes',
  'precommandes', 'dogsitting', 'dogsitting_dates', 'rdv', 'rdv_admin', 'rdv_cibles', 'rdv_reponses',
  'conversations', 'articles', 'videos', 'partenaires', 'demandes_info', 'livre_or', 'enquetes_renseignements',
  'reglement', 'contenu_site', 'parametres', 'contrat_versions', 'contrat_acceptations', 'avis', 'demandes_essai',
  'blog_public' // V10-025
];
// Sous-collections : [collection parente, sous-collection]
export const SOUS_COLLECTIONS = [['conversations', 'messages'], ['videos', 'commentaires']];

const $ = id => document.getElementById(id);
function dateFichier() {
  const d = new Date();
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

async function lireTout(statut) {
  const contenu = { collections: {}, sous: {} };
  const erreurs = [];
  for (const nom of COLLECTIONS_SAUVEGARDE) {
    statut(`Lecture : ${nom}…`);
    try {
      const snap = await getDocs(collection(db, nom));
      const docs = {};
      snap.docs.forEach(d => { docs[d.id] = versJson(d.data()); });
      contenu.collections[nom] = docs;
    } catch (e) { erreurs.push(nom); }
  }
  for (const [parent, sous] of SOUS_COLLECTIONS) {
    statut(`Lecture : ${parent} / ${sous}…`);
    const cle = `${parent}/${sous}`;
    contenu.sous[cle] = {};
    for (const idParent of Object.keys(contenu.collections[parent] || {})) {
      try {
        const snap = await getDocs(collection(db, parent, idParent, sous));
        if (snap.empty) continue;
        const docs = {};
        snap.docs.forEach(d => { docs[d.id] = versJson(d.data()); });
        contenu.sous[cle][idParent] = docs;
      } catch (e) { if (!erreurs.includes(cle)) erreurs.push(cle); }
    }
  }
  return { contenu, erreurs };
}

function compter(contenu) {
  let n = 0;
  Object.values(contenu.collections).forEach(c => { n += Object.keys(c).length; });
  Object.values(contenu.sous).forEach(p => Object.values(p).forEach(c => { n += Object.keys(c).length; }));
  return n;
}

let sauvegardeOuverte = null; // { entete, contenu } après "Vérifier"

async function sauvegarder() {
  const statut = t => { $('sauvegardeStatut').textContent = t; };
  const phrase = $('phraseSauvegarde').value;
  if (phrase.length < LONGUEUR_MIN_PHRASE) { statut(`Phrase de passe : ${LONGUEUR_MIN_PHRASE} caractères minimum.`); return; }
  if (phrase !== $('phraseSauvegarde2').value) { statut('Les deux phrases de passe ne sont pas identiques.'); return; }
  $('btnSauvegarderTout').disabled = true;
  try {
    const { contenu, erreurs } = await lireTout(statut);
    statut('Chiffrement…');
    const nb = compter(contenu);
    const texte = await chiffrer(contenu, phrase, { date: new Date().toISOString(), versionSite: VERSION_SITE, elements: nb });
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(new Blob([texte], { type: 'application/octet-stream' }));
    lien.download = `Sauvegarde-Cabots-${dateFichier()}.cabots`;
    document.body.appendChild(lien); lien.click(); lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 5000);
    await setDoc(doc(db, 'parametres', 'sauvegarde'), { dernierExport: serverTimestamp(), derniereSauvegardeComplete: serverTimestamp() }, { merge: true }).catch(() => {});
    $('phraseSauvegarde').value = ''; $('phraseSauvegarde2').value = '';
    statut(`Sauvegarde téléchargée : ${nb} éléments.` + (erreurs.length ? `\nNon lus : ${erreurs.join(', ')}` : '') +
      '\nRangez le fichier hors de l\'ordinateur (clé USB, cloud) et notez la phrase de passe à part : sans elle, le fichier est inutilisable.');
  } catch (e) {
    statut('Sauvegarde impossible : ' + (e.message || e));
  }
  $('btnSauvegarderTout').disabled = false;
}

async function idsExistants(chemin) {
  const snap = await getDocs(collection(db, ...chemin));
  return new Set(snap.docs.map(d => d.id));
}

async function verifier() {
  const statut = t => { $('restaurationStatut').textContent = t; };
  const fichier = $('fichierSauvegarde').files[0];
  $('btnRestaurerManquants').classList.add('hidden');
  sauvegardeOuverte = null;
  if (!fichier) { statut('Choisissez d\'abord un fichier .cabots.'); return; }
  $('btnVerifierSauvegarde').disabled = true;
  try {
    statut('Déchiffrement…');
    const ouvert = await dechiffrer(await fichier.text(), $('phraseRestauration').value);
    const { contenu, entete } = ouvert;
    const lignes = [];
    let manquantsTotal = 0;
    for (const [nom, docs] of Object.entries(contenu.collections)) {
      statut(`Comparaison : ${nom}…`);
      const ids = Object.keys(docs);
      let manquants = 0;
      try { const ex = await idsExistants([nom]); manquants = ids.filter(id => !ex.has(id)).length; } catch (e) { manquants = '?'; }
      if (typeof manquants === 'number') manquantsTotal += manquants;
      if (ids.length || manquants) lignes.push(`${nom} : ${ids.length}` + (manquants ? ` (dont ${manquants} disparus)` : ''));
    }
    for (const [cle, parents] of Object.entries(contenu.sous)) {
      const [parent, sous] = cle.split('/');
      let total = 0, manquants = 0;
      for (const [idParent, docs] of Object.entries(parents)) {
        const ids = Object.keys(docs); total += ids.length;
        try { const ex = await idsExistants([parent, idParent, sous]); manquants += ids.filter(id => !ex.has(id)).length; } catch (e) { /* ignoré */ }
      }
      manquantsTotal += manquants;
      if (total) lignes.push(`${cle} : ${total}` + (manquants ? ` (dont ${manquants} disparus)` : ''));
    }
    sauvegardeOuverte = ouvert;
    const quand = entete.date ? new Date(entete.date).toLocaleString('fr-BE') : '?';
    statut(`Sauvegarde valide du ${quand} (version ${entete.versionSite || '?'}), ${compter(contenu)} éléments.\n` +
      lignes.join('\n') + `\n\n` + (manquantsTotal ? `${manquantsTotal} élément(s) n'existent plus dans la base actuelle.` : 'Rien n\'a disparu depuis cette sauvegarde.'));
    if (manquantsTotal) $('btnRestaurerManquants').classList.remove('hidden');
    await setDoc(doc(db, 'parametres', 'sauvegarde'), { dernierTestRestauration: serverTimestamp() }, { merge: true }).catch(() => {});
  } catch (e) {
    statut(e.message || String(e));
  }
  $('btnVerifierSauvegarde').disabled = false;
}

async function restaurerManquants() {
  if (!sauvegardeOuverte) return;
  const statut = t => { $('restaurationStatut').textContent = t; };
  if (!confirm('Recréer les éléments disparus à partir de la sauvegarde ? Les éléments qui existent encore ne seront pas touchés.')) return;
  $('btnRestaurerManquants').disabled = true;
  const fabrique = (s, ns) => new Timestamp(s, ns);
  let ok = 0; const echecs = [];
  const { contenu } = sauvegardeOuverte;
  try {
    for (const [nom, docs] of Object.entries(contenu.collections)) {
      const ex = await idsExistants([nom]);
      for (const [id, data] of Object.entries(docs)) {
        if (ex.has(id)) continue;
        statut(`Restauration : ${nom}/${id}…`);
        try { await setDoc(doc(db, nom, id), depuisJson(data, fabrique)); ok++; } catch (e) { echecs.push(`${nom}/${id}`); }
      }
    }
    for (const [cle, parents] of Object.entries(contenu.sous)) {
      const [parent, sous] = cle.split('/');
      for (const [idParent, docs] of Object.entries(parents)) {
        const ex = await idsExistants([parent, idParent, sous]);
        for (const [id, data] of Object.entries(docs)) {
          if (ex.has(id)) continue;
          try { await setDoc(doc(db, parent, idParent, sous, id), depuisJson(data, fabrique)); ok++; } catch (e) { echecs.push(`${cle}/${id}`); }
        }
      }
    }
    statut(`Restauration terminée : ${ok} élément(s) recréé(s).` + (echecs.length ? `\nRefusés (${echecs.length}) : ${echecs.slice(0, 10).join(', ')}${echecs.length > 10 ? '…' : ''}` : ''));
    $('btnRestaurerManquants').classList.add('hidden');
  } catch (e) {
    statut('Restauration interrompue : ' + (e.message || e));
  }
  $('btnRestaurerManquants').disabled = false;
}

export async function initialiserSauvegarde() {
  if (!$('btnSauvegarderTout')) return;
  $('btnSauvegarderTout').addEventListener('click', sauvegarder);
  $('btnVerifierSauvegarde').addEventListener('click', verifier);
  $('btnRestaurerManquants').addEventListener('click', restaurerManquants);
  try {
    const snap = await getDoc(doc(db, 'parametres', 'sauvegarde'));
    const d = snap.exists() ? snap.data() : {};
    const f = t => (t && t.toDate ? t.toDate().toLocaleDateString('fr-BE') : 'jamais');
    $('sauvegardeDates').textContent = `Dernière sauvegarde complète : ${f(d.derniereSauvegardeComplete)} — dernier test de restauration : ${f(d.dernierTestRestauration)}.`;
  } catch (e) { /* sans importance */ }
}
