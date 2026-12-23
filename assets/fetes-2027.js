/* Bannière « Joyeux Noël et bonne année 2027 » : retirée d'elle-même le 03/01/2027 à 23 h (heure belge).
   Lancé dans le <head>, avant l'affichage : aucun saut. */
(function () { if (Date.now() >= Date.UTC(2027, 0, 3, 22, 0, 0)) document.documentElement.classList.add('fin-fetes'); })();
