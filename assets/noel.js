/* Habillage de Noël : actif jusqu'au dimanche 3 janvier 2027 à 23 h (heure belge), puis plus rien.
   Lancé dans le <head> : la classe est posée avant le premier affichage (aucun saut).
   Flocons dessinés en CSS (pas d'émoji), aucun si l'appareil demande moins d'animations. */
(function () {
  var FIN = Date.UTC(2027, 0, 3, 22, 0, 0); /* 03/01/2027 23:00 à Bruxelles (UTC+1) */
  if (Date.now() >= FIN) return;
  var html = document.documentElement;
  html.classList.add('noel');
  function neige() {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (document.querySelector('.noel-neige')) return;
    var zone = document.createElement('div');
    zone.className = 'noel-neige';
    zone.setAttribute('aria-hidden', 'true');
    var n = window.innerWidth < 700 ? 10 : 18;
    for (var i = 0; i < n; i++) {
      var f = document.createElement('span');
      f.className = 'noel-flocon';
      var t = 4 + Math.random() * 6;
      f.style.left = (Math.random() * 100).toFixed(1) + '%';
      f.style.width = f.style.height = t.toFixed(1) + 'px';
      f.style.animationDuration = (11 + Math.random() * 9).toFixed(1) + 's, ' + (3 + Math.random() * 3).toFixed(1) + 's';
      f.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's, 0s';
      f.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
      zone.appendChild(f);
    }
    document.body.appendChild(zone);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', neige); else neige();
  setTimeout(function () { if (Date.now() >= FIN) { html.classList.remove('noel'); var z = document.querySelector('.noel-neige'); if (z) z.remove(); } }, Math.min(FIN - Date.now(), 2147483000));
})();
