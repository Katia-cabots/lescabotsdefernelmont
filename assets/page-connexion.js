// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-065
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page connexion.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  import { auth, GoogleAuthProvider, signInWithPopup, linkWithPopup, signInWithEmailAndPassword, onAuthStateChanged, identifiantVersEmail, db, doc, getDocFromServer, collection, getDocs, query, where, updateDoc, enregistrerMotDePasse, sendPasswordResetEmail, saisieVersEmailConnexion, estEmailTechnique }
    from "./firebase-config.js?v=V10-065";

  const form = document.getElementById('loginForm');
  const errorBox = document.getElementById('loginError');
  const loginBtn = document.getElementById('loginBtn');
  const pwInput = document.getElementById('motdepasse');
  const togglePw = document.getElementById('togglePw');

  togglePw.addEventListener('click', () => {
    const isPw = pwInput.type === 'password';
    pwInput.type = isPw ? 'text' : 'password';
    togglePw.textContent = isPw ? 'Masquer' : 'Afficher';
  });

  // Se souvenir du dernier identifiant utilisé (jamais du mot de passe)
  const savedUser = localStorage.getItem('cabots_dernier_identifiant');
  if (savedUser) document.getElementById('identifiant').value = savedUser;

  document.getElementById('lienMdpOublie').addEventListener('click', (e) => {
    e.preventDefault();
    document.getElementById('zoneMdpOublie').classList.toggle('hidden');
    const saisie = document.getElementById('identifiant').value.trim();
    if (saisie.includes('@')) document.getElementById('emailMdpOublie').value = saisie;
  });
  document.getElementById('btnMdpOublie').addEventListener('click', async () => {
    const statut = document.getElementById('statutMdpOublie');
    const email = document.getElementById('emailMdpOublie').value.trim().toLowerCase();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || estEmailTechnique(email)) {
      statut.textContent = 'Merci d\'indiquer une adresse e-mail valide.';
      return;
    }
    const btn = document.getElementById('btnMdpOublie');
    btn.disabled = true;
    try {
      auth.languageCode = 'fr';
      await sendPasswordResetEmail(auth, email);
    } catch (err) {
      // Volontairement silencieux : on ne révèle jamais si une adresse
      // existe ou non (protection contre la recherche de comptes).
      console.warn('Réinitialisation :', err.code);
    }
    statut.textContent = "Si un compte est lié à cette adresse, un e-mail vient d'être envoyé. Pensez à vérifier vos courriers indésirables.";
    setTimeout(() => { btn.disabled = false; }, 30000);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    errorBox.classList.remove('show');
    loginBtn.disabled = true;
    loginBtn.textContent = 'Connexion...';

    let identifiant = document.getElementById('identifiant').value.trim();
    // Le premier caractère doit être en majuscule (identifiant uniquement,
    // jamais une adresse e-mail)
    if (!identifiant.includes('@')) identifiant = identifiant.charAt(0).toUpperCase() + identifiant.slice(1);
    const motdepasse = pwInput.value;

    let cred;
    try {
      const email = saisieVersEmailConnexion(identifiant);
      cred = await signInWithEmailAndPassword(auth, email, motdepasse);
      localStorage.setItem('cabots_dernier_identifiant', identifiant);
    } catch (err) {
      errorBox.textContent = "Identifiant ou mot de passe incorrect. (" + err.code + ")";
      errorBox.classList.add('show');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Se connecter';
      return;
    }

    try {
      // On force le rafraîchissement du jeton d'authentification, puis on
      // réessaie plusieurs fois avec un court délai : certains délais de
      // propagation Firestore font qu'un document tout juste modifié
      // n'est pas immédiatement lisible par toutes les requêtes.
      await cred.user.getIdToken(true);

      let membreDoc = null;
      const maxEssais = 4;
      for (let essai = 1; essai <= maxEssais; essai++) {
        membreDoc = await getDocFromServer(doc(db, 'membres', cred.user.uid));
        if (membreDoc.exists()) break;
        if (essai < maxEssais) {
          loginBtn.textContent = `Connexion... (tentative ${essai + 1}/${maxEssais})`;
          await new Promise(r => setTimeout(r, 1200));
        }
      }

      if (!membreDoc.exists()) {
        errorBox.textContent = "Compte non configuré. UID recherché : " + cred.user.uid + " (après " + maxEssais + " tentatives)";
        errorBox.classList.add('show');
        loginBtn.disabled = false;
        loginBtn.textContent = 'Se connecter';
        return;
      }
      const role = membreDoc.data().role;

      // Garde toujours une référence à jour du mot de passe actuel — utile
      // au Super Admin pour dépanner quelqu'un qui l'oublie. Depuis la
      // V10-001, cette référence est rangée dans "mots_de_passe/{uid}",
      // lisible par le Super Admin SEUL (plus jamais dans la fiche membre
      // que Katia peut lire). Écriture seule : impossible de relire
      // l'ancienne valeur pour comparer, on réécrit donc à chaque connexion.
      const estPremiereConnexion = !membreDoc.data().derniereConnexion;
      enregistrerMotDePasse(cred.user.uid, motdepasse).catch(() => {});
      const majConnexion = { derniereConnexion: new Date().toISOString() };
      // V10-006 : adresse de connexion réelle (si le membre en a lié une),
      // utile au Super Admin pour un changement de mot de passe.
      if (!estEmailTechnique(cred.user.email) && membreDoc.data().emailConnexion !== cred.user.email) {
        majConnexion.emailConnexion = cred.user.email;
      }
      updateDoc(doc(db, 'membres', cred.user.uid), majConnexion).catch(() => {});

      if (role !== 'admin' && estPremiereConnexion) {
        sessionStorage.setItem('cabots_premiere_connexion', '1');
      }
      window.location.href = role === 'admin' ? 'admin.html' : 'espace-membre.html';
    } catch (err) {
      errorBox.textContent = "Erreur Firestore : " + err.code + " — " + err.message;
      errorBox.classList.add('show');
      loginBtn.disabled = false;
      loginBtn.textContent = 'Se connecter';
    }
  });

  // V10-054 — « Accès Hexelya » : connexion Google réservée au Super Admin (HeleneL).
  // Première fois : saisir l'identifiant et le mot de passe habituels, puis toucher « Accès Hexelya »
  // pour lier le compte Google au compte HeleneL. Ensuite, le lien seul suffit.
  // Le compte HeleneL et son mot de passe restent en place (accès de secours).
  // Un compte Google non lié est supprimé tout de suite : il n'ouvre rien.
  document.getElementById('btnHexelya').addEventListener('click', async () => {
    errorBox.classList.remove('show');
    const fournisseur = new GoogleAuthProvider();
    fournisseur.setCustomParameters({ prompt: 'select_account' });
    const superEmail = identifiantVersEmail('HeleneL');
    const id = document.getElementById('identifiant').value.trim();
    const mdp = pwInput.value;
    const erreur = (t) => { errorBox.textContent = t; errorBox.classList.add('show'); };
    try {
      if (id && mdp) {
        const cred = await signInWithEmailAndPassword(auth, saisieVersEmailConnexion(id.charAt(0).toUpperCase() + id.slice(1)), mdp);
        if (cred.user.email !== superEmail) { await auth.signOut(); erreur("Cet accès est réservé à la développeuse du site."); return; }
        try { await linkWithPopup(cred.user, fournisseur); }
        catch (e) { if (e.code !== 'auth/provider-already-linked') throw e; }
      } else {
        const res = await signInWithPopup(auth, fournisseur);
        if (res.user.email !== superEmail) {
          await res.user.delete().catch(() => auth.signOut());
          erreur("Compte Google pas encore lié. Saisissez une fois votre identifiant et votre mot de passe, puis touchez « Accès Hexelya ».");
          return;
        }
      }
      sessionStorage.setItem('cabots_connexion_google', '1');
      updateDoc(doc(db, 'membres', auth.currentUser.uid), { derniereConnexion: new Date().toISOString() }).catch(() => {});
      window.location.href = 'admin.html';
    } catch (e) {
      if (e && (e.code === 'auth/popup-closed-by-user' || e.code === 'auth/cancelled-popup-request')) return;
      erreur("Connexion Google impossible (" + (e && e.code || 'erreur') + ").");
    }
  });
