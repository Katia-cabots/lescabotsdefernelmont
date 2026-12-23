// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-049
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-024 — EFFETS 3D ET MICRO-ANIMATIONS (règle d'Hélène pour ses sites)
// --------------------------------------------------------------------------
// 1. Cartes en relief : au survol à la souris, la carte s'incline vers le
//    pointeur (perspective 3D, 6° au plus) avec un reflet de lumière.
// 2. Apparition au défilement : titres et cartes montent doucement en se
//    redressant (léger basculement 3D), les uns après les autres.
// 3. Profondeur dans le bandeau du haut : la piste de pattes glisse un peu
//    à l'opposé de la souris, comme si elle était plus loin.
// Rien de tout ça si le visiteur a demandé moins d'animations, et pas de
// relief au doigt (téléphone) : seulement l'apparition au défilement.
// Styles : bloc V10-024 de assets/style.css.
// ==========================================================================
(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const souris = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  // 1. Cartes en relief
  const CARTES = '.link-card, .activity-card, .blog-card, .tarif-carte, .marque-card, .contact-card, .avis-carte';
  if (souris) {
    document.addEventListener('pointermove', (e) => {
      const c = e.target instanceof Element ? e.target.closest(CARTES) : null;
      if (!c) return;
      const r = c.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width;   // 0 à 1
      const y = (e.clientY - r.top) / r.height;
      c.classList.add('relief-actif');
      c.style.setProperty('--ry', ((x - 0.5) * 12).toFixed(2) + 'deg');
      c.style.setProperty('--rx', ((0.5 - y) * 10).toFixed(2) + 'deg');
      c.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
      c.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    document.addEventListener('pointerout', (e) => {
      const c = e.target instanceof Element ? e.target.closest(CARTES) : null;
      if (c && !c.contains(e.relatedTarget)) {
        c.classList.remove('relief-actif');
        c.style.removeProperty('--rx'); c.style.removeProperty('--ry');
      }
    });
  }

  // 2. Apparition au défilement
  if ('IntersectionObserver' in window) {
    const cibles = document.querySelectorAll(
      'main h2, .section-title-row, ' + CARTES + ', .avis-accueil, .boutique-promo, .cta-section .container');
    const vu = new IntersectionObserver((entrees) => {
      entrees.forEach(en => {
        if (en.isIntersecting) { en.target.classList.add('apparu'); vu.unobserve(en.target); }
      });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    const parParent = new Map();
    cibles.forEach(el => {
      if (el.closest('.hero, .page-hero, .modal, header, footer')) return;
      const p = el.parentElement;
      const i = parParent.get(p) || 0; parParent.set(p, i + 1);
      el.style.setProperty('--delai', Math.min(i, 5) * 90 + 'ms');
      el.classList.add('apparition');
      vu.observe(el);
    });
  }

  // 3. Profondeur dans le bandeau du haut
  if (souris) {
    document.querySelectorAll('.hero, .page-hero').forEach(b => {
      b.addEventListener('pointermove', (e) => {
        const r = b.getBoundingClientRect();
        b.style.setProperty('--px', ((e.clientX - r.left) / r.width - 0.5).toFixed(3));
        b.style.setProperty('--py', ((e.clientY - r.top) / r.height - 0.5).toFixed(3));
      });
      b.addEventListener('pointerleave', () => { b.style.setProperty('--px', 0); b.style.setProperty('--py', 0); });
    });
  }
})();
