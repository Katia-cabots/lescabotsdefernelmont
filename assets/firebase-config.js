// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-055
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Contenu du site sous la responsabilité de Katia Renard (LES BEAUX CABOTS SRL).

// ==========================================================================
// Configuration Firebase — Les Cabots de Fernelmont
// ==========================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app.js";
import {
  getAuth,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  sendPasswordResetEmail,
  verifyBeforeUpdateEmail,
  GoogleAuthProvider, signInWithPopup, linkWithPopup
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-auth.js";
import {
  getFirestore,
  doc, getDoc, getDocFromServer, setDoc, updateDoc, deleteDoc, increment,
  collection, collectionGroup, addDoc, getDocs, query, where, orderBy,
  serverTimestamp, onSnapshot, runTransaction, deleteField, Timestamp
} from "https://www.gstatic.com/firebasejs/10.13.0/firebase-firestore.js";
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from "https://www.gstatic.com/firebasejs/10.13.0/firebase-app-check.js";

const firebaseConfig = {
  apiKey: "AIzaSyC29dcTbC4PZ_zc5tF6fovc0s_3BZeupXU",
  authDomain: "cabots-de-fernelmont-901ee.firebaseapp.com",
  projectId: "cabots-de-fernelmont-901ee",
  storageBucket: "cabots-de-fernelmont-901ee.firebasestorage.app",
  messagingSenderId: "183891864365",
  appId: "1:183891864365:web:7d08f8c12abf918f5341a4"
};

const app = initializeApp(firebaseConfig);

// ==========================================================================
// V10-014 — ANTI-SPAM : Firebase App Check avec reCAPTCHA (score v3,
// fournisseur "Fraud Defense", anciennement reCAPTCHA Enterprise). Sans
// frais jusqu'à 10 000 évaluations par mois, sans carte de crédit. L'ancien
// fournisseur "reCAPTCHA v3 classique" ne s'enregistre plus dans Firebase.
// --------------------------------------------------------------------------
// Chaque page obtient un jeton App Check (renouvelé automatiquement) qui
// prouve que la requête vient bien du site. App Check est en MODE
// SURVEILLANCE : Firestore n'exige pas encore ce jeton (pas d'application
// stricte). Voir docs/ROLES-ET-SECURITE.md pour l'activation plus tard.
// La clé de site reCAPTCHA est publique par nature (comme la clé Firebase).
// Actif seulement sur le vrai domaine (pas en test local).
// ==========================================================================
const CLE_SITE_RECAPTCHA = '6LfuQE4uAAAAALPvH0QrzMzgcMb5Itqckc8BqFQv';
if (CLE_SITE_RECAPTCHA && location.hostname === 'katia-cabots.github.io') {
  try {
    initializeAppCheck(app, {
      provider: new ReCaptchaEnterpriseProvider(CLE_SITE_RECAPTCHA),
      isTokenAutoRefreshEnabled: true
    });
  } catch (err) {
    console.error('App Check non initialisé :', err);
  }
}
export const auth = getAuth(app);
export const db = getFirestore(app);

export {
  signInWithEmailAndPassword, signOut, onAuthStateChanged,
  updatePassword, reauthenticateWithCredential, EmailAuthProvider,
  sendPasswordResetEmail, verifyBeforeUpdateEmail,
  GoogleAuthProvider, signInWithPopup, linkWithPopup,
  doc, getDoc, getDocFromServer, setDoc, updateDoc, deleteDoc, increment,
  collection, collectionGroup, addDoc, getDocs, query, where, orderBy,
  serverTimestamp, onSnapshot, runTransaction, deleteField, Timestamp
};

// ==========================================================================
// MOTS DE PASSE DE RÉFÉRENCE (V10-001)
// --------------------------------------------------------------------------
// Les mots de passe de référence ne sont PLUS rangés dans la fiche membre
// (collection "membres", lisible par Katia), mais dans une collection à
// part : "mots_de_passe/{uid}".
//   - Lecture : Super Admin (HeleneL) UNIQUEMENT (voir firestore.rules).
//   - Écriture : le membre lui-même (connexion, changement de mot de passe),
//     l'Admin (création d'un compte membre) et le Super Admin.
// Katia peut donc encore ENREGISTRER un mot de passe (à la création d'un
// membre), mais ne peut plus jamais en RELIRE un.
// ==========================================================================
export async function enregistrerMotDePasse(uid, motDePasse) {
  await setDoc(doc(db, 'mots_de_passe', uid), {
    motDePasse,
    dateMaj: new Date().toISOString()
  });
}

// Les identifiants membres/admin ne sont pas de vraies adresses e-mail.
// On les transforme en "faux e-mail" pour pouvoir utiliser
// l'authentification Firebase par e-mail/mot de passe avec un simple
// identifiant (ex: "Katia" -> "katia@membres.cabots-de-fernelmont.local").
export function identifiantVersEmail(identifiant) {
  return identifiant.trim().toLowerCase() + "@membres.cabots-de-fernelmont.local";
}

// V10-006 : un membre peut lier une vraie adresse e-mail à son compte (pour
// "mot de passe oublié"). À la connexion, on accepte donc soit un
// identifiant (transformé en faux e-mail ci-dessus), soit cette adresse.
export function saisieVersEmailConnexion(saisie) {
  const v = (saisie || '').trim();
  return v.includes('@') ? v.toLowerCase() : identifiantVersEmail(v);
}
export function estEmailTechnique(email) {
  return (email || '').toLowerCase().endsWith('@membres.cabots-de-fernelmont.local');
}

// Lecture d'un document avec plusieurs tentatives (absorbe un éventuel
// petit délai de propagation Firestore juste après une modification).
export async function getDocAvecReessai(refDoc, maxEssais = 3, delaiMs = 900) {
  let d = null;
  for (let i = 0; i < maxEssais; i++) {
    d = await getDoc(refDoc);
    if (d.exists()) return d;
    if (i < maxEssais - 1) await new Promise(r => setTimeout(r, delaiMs));
  }
  return d;
}
