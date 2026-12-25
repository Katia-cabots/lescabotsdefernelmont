// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-062
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.
// Script de la page contact.html.
// V10-021 : sorti de la page HTML pour que la règle de sécurité (CSP)
// puisse interdire tout script écrit directement dans les pages.
  import { db, collection, addDoc, serverTimestamp } from "./firebase-config.js?v=V10-062";
  import { appliquerLienAvisGoogle } from "./avis-public.js?v=V10-062";
  appliquerLienAvisGoogle();

  // V10-014 : demande de cours d'essai gratuit
  const blocEssai = document.getElementById('essai');
  const btnEssai = document.getElementById('btnEssai');
  function ouvrirEssai(defiler) {
    blocEssai.hidden = false;
    btnEssai.setAttribute('aria-expanded', 'true');
    if (defiler) blocEssai.scrollIntoView({ behavior: 'smooth', block: 'start' });
    document.getElementById('es-prenomNom').focus({ preventScroll: true });
  }
  btnEssai.addEventListener('click', () => {
    if (blocEssai.hidden) ouvrirEssai(true);
    else { blocEssai.hidden = true; btnEssai.setAttribute('aria-expanded', 'false'); }
  });
  if (location.hash === '#essai') ouvrirEssai(true);
  document.getElementById('formEssai').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statutEl = document.getElementById('es-statut');
    const btn = document.getElementById('es-submit');
    const val = id => document.getElementById(id).value.trim();
    const donnees = {
      prenomNom: val('es-prenomNom'), telephone: val('es-telephone'), email: val('es-email'),
      nomChien: val('es-nomChien'), message: val('es-message')
    };
    statutEl.className = 'cf-statut err';
    if (donnees.prenomNom.length < 3) { statutEl.textContent = 'Indiquez votre prénom et votre nom.'; return; }
    if (!/^[+0-9 ./()-]{6,30}$/.test(donnees.telephone)) { statutEl.textContent = 'Indiquez un numéro de téléphone valable.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(donnees.email)) { statutEl.textContent = 'Indiquez une adresse e-mail valable.'; return; }
    if (!donnees.nomChien) { statutEl.textContent = 'Indiquez le nom de votre chien.'; return; }
    if (!document.getElementById('es-consentement').checked) { statutEl.textContent = 'Cochez la case de consentement pour envoyer votre demande.'; return; }
    btn.disabled = true;
    statutEl.className = 'cf-statut';
    statutEl.textContent = 'Envoi en cours...';
    try {
      await addDoc(collection(db, 'demandes_essai'), {
        ...donnees, consentement: true, lu: false, traitee: false, dateEnvoi: serverTimestamp()
      });
      document.getElementById('formEssai').reset();
      statutEl.className = 'cf-statut ok';
      statutEl.textContent = 'Merci ! Votre demande est bien envoyée. Katia vous recontacte rapidement.';
    } catch (err) {
      statutEl.className = 'cf-statut err';
      statutEl.textContent = 'Une erreur est survenue. Merci de réessayer ou de nous appeler.';
    }
    btn.disabled = false;
  });

  document.getElementById('cfToggle').addEventListener('click', () => {
    const body = document.getElementById('cfBody');
    const arrow = document.getElementById('cfArrow');
    const estOuvert = body.style.display !== 'none';
    body.style.display = estOuvert ? 'none' : '';
    arrow.classList.toggle('cf-toggle-arrow-fermee', estOuvert);
  });

  document.getElementById('formDemandeInfo').addEventListener('submit', async (e) => {
    e.preventDefault();
    const statutEl = document.getElementById('cf-statut');
    const btn = document.getElementById('cf-submit');
    btn.disabled = true;
    statutEl.className = 'cf-statut';
    statutEl.textContent = 'Envoi en cours...';
    try {
      await addDoc(collection(db, 'demandes_info'), {
        nom: document.getElementById('cf-nom').value.trim(),
        prenom: document.getElementById('cf-prenom').value.trim(),
        email: document.getElementById('cf-email').value.trim(),
        gsm: document.getElementById('cf-gsm').value.trim(),
        ville: document.getElementById('cf-ville').value.trim(),
        raceChien: document.getElementById('cf-race').value.trim(),
        ageChien: document.getElementById('cf-age').value.trim(),
        sterilise: document.getElementById('cf-sterilise').value,
        demande: document.getElementById('cf-demande').value.trim(),
        lu: false,
        dateEnvoi: serverTimestamp()
      });
      document.getElementById('formDemandeInfo').reset();
      statutEl.classList.add('ok');
      statutEl.textContent = 'Merci ! Votre demande a bien été envoyée, Katia vous recontactera rapidement.';
    } catch (err) {
      statutEl.classList.add('err');
      statutEl.textContent = "Une erreur est survenue, merci de réessayer ou de nous appeler directement.";
    }
    btn.disabled = false;
  });
