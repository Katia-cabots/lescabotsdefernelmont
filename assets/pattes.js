// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-046
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-023 — PISTE DE PATTES QUI « MARCHE » dans les bandeaux du haut
// --------------------------------------------------------------------------
// Les 9 empreintes s'allument une par une, du bas vers le haut, comme un
// chien qui avance, puis s'effacent et la marche recommence (animation CSS,
// classe .piste-pattes dans style.css). Sans JavaScript, ou si le visiteur
// a demandé moins d'animations à son appareil, la piste reste fixe.
// ==========================================================================
(function () {
  const PAS = [[40, 330, 20], [85, 300, 30], [95, 250, 22], [140, 225, 32], [150, 175, 24],
    [195, 150, 34], [205, 100, 26], [250, 75, 36], [262, 28, 28]];
  const PATTE = '<ellipse cx="0" cy="6" rx="9" ry="7.5"/><ellipse cx="-9" cy="-5" rx="3.4" ry="4.4"/>' +
    '<ellipse cx="-3" cy="-11" rx="3.4" ry="4.6"/><ellipse cx="4" cy="-11" rx="3.4" ry="4.6"/>' +
    '<ellipse cx="10" cy="-5" rx="3.4" ry="4.4"/>';
  const svg = '<svg class="piste-pattes" viewBox="0 0 300 360" aria-hidden="true" focusable="false">' +
    PAS.map(([x, y, r], i) =>
      `<g transform="translate(${x} ${y}) rotate(${r})"><g class="patte patte-${i + 1}">${PATTE}</g></g>`).join('') +
    '</svg>';
  document.querySelectorAll('.hero, .page-hero').forEach(bandeau => {
    bandeau.insertAdjacentHTML('beforeend', svg);
    bandeau.classList.add('pattes-vivantes');
  });
})();
