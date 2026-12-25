// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-062
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-022 — ACTIONS DES BOUTONS SANS SCRIPT DANS LE HTML
// --------------------------------------------------------------------------
// La règle de sécurité (CSP) interdit les attributs onclick : un pirate qui
// réussirait à glisser du HTML dans une page ne pourrait plus y lancer de
// code. Les boutons fabriqués par app-admin.js et app-membre.js portent
// donc data-on-click="window.fonction('a', 2)" (ou data-on-change,
// data-on-input). Ce fichier lit cette instruction et l'exécute SANS eval :
// seules ces formes sont acceptées, tout le reste est refusé.
//   window.nom(arguments)          (ou nom(arguments))
//   document.getElementById('id').remove()
//   event.stopPropagation()
// Arguments permis : 'texte', "texte", nombre, true, false, null,
// this, this.checked, this.value, event. Plusieurs instructions : séparées
// par « ; ».
// Testé hors navigateur par outils/test_actions.mjs.
// ==========================================================================
(function (racine) {
  const NOM = /^[A-Za-z_$][\w$]*$/;
  const INTERDITES = new Set(['eval', 'Function', 'fetch', 'setTimeout', 'setInterval', 'alert', 'confirm', 'prompt',
    'open', 'postMessage', 'importScripts', 'XMLHttpRequest', 'queueMicrotask', 'requestAnimationFrame']);

  function lireChaine(s, i) {
    const q = s[i]; let out = ''; i++;
    while (i < s.length && s[i] !== q) {
      if (s[i] === '\\') {
        const c = s[i + 1];
        const simples = { n: '\n', r: '\r', t: '\t', b: '\b', f: '\f', v: '\v', '0': '\0' };
        if (c === 'u') { out += String.fromCharCode(parseInt(s.substr(i + 2, 4), 16)); i += 6; continue; }
        if (c === 'x') { out += String.fromCharCode(parseInt(s.substr(i + 2, 2), 16)); i += 4; continue; }
        out += (c in simples) ? simples[c] : c; i += 2; continue;
      }
      out += s[i]; i++;
    }
    if (s[i] !== q) throw new Error('texte non fermé');
    return [out, i + 1];
  }

  // Découpe "a, 'b,c', 3" en jetons bruts, en respectant les guillemets.
  function decouper(s, sep) {
    const parts = []; let cur = ''; let i = 0;
    while (i < s.length) {
      const c = s[i];
      if (c === '\'' || c === '"') { const debut = i; const [, fin] = lireChaine(s, i); cur += s.slice(debut, fin); i = fin; continue; }
      if (c === sep) { parts.push(cur); cur = ''; i++; continue; }
      cur += c; i++;
    }
    parts.push(cur);
    return parts.map(p => p.trim()).filter(p => p !== '');
  }

  function valeur(jeton, el, ev) {
    if (jeton[0] === '\'' || jeton[0] === '"') {
      const [v, fin] = lireChaine(jeton, 0);
      if (fin !== jeton.length) throw new Error('argument mal formé : ' + jeton);
      return v;
    }
    if (/^-?\d+(\.\d+)?$/.test(jeton)) return Number(jeton);
    const fixes = { true: true, false: false, null: null, undefined: undefined };
    if (jeton in fixes) return fixes[jeton];
    if (jeton === 'this') return el;
    if (jeton === 'this.checked') return el.checked;
    if (jeton === 'this.value') return el.value;
    if (jeton === 'event') return ev;
    throw new Error('argument refusé : ' + jeton);
  }

  // Analyse une instruction et renvoie une fonction prête à lancer (ou une erreur).
  function analyser(instr) {
    let m = instr.match(/^document\.getElementById\(\s*(['"].*['"])\s*\)\.remove\(\)$/);
    if (m) return (el, ev) => { const id = valeur(m[1], el, ev); const x = document.getElementById(id); if (x) x.remove(); };
    if (/^event\.stopPropagation\(\)$/.test(instr)) return (el, ev) => { ev.stopPropagation(); ev.__arrete = true; };
    m = instr.match(/^(?:window\.)?([A-Za-z_$][\w$]*)\(([\s\S]*)\)$/);
    if (!m || !NOM.test(m[1])) throw new Error('instruction refusée : ' + instr);
    const nom = m[1];
    const f = racine[nom];
    // Seulement les fonctions écrites par le site : jamais une fonction du
    // navigateur (eval, fetch, alert, setTimeout, Function…).
    if (INTERDITES.has(nom) || typeof f !== 'function' || /\[native code\]/.test(Function.prototype.toString.call(f))) {
      throw new Error('fonction refusée : ' + nom);
    }
    const jetons = m[2].trim() === '' ? [] : decouper(m[2], ',');
    return (el, ev) => f.apply(racine, jetons.map(j => valeur(j, el, ev)));
  }

  function executer(code, el, ev) {
    const instructions = decouper(code, ';');
    const etapes = instructions.map(analyser); // tout est vérifié avant de lancer quoi que ce soit
    for (const etape of etapes) etape(el, ev);
  }

  function brancher(type) {
    const attr = 'data-on-' + type;
    document.addEventListener(type, (ev) => {
      let el = ev.target instanceof Element ? ev.target.closest('[' + attr + ']') : null;
      while (el) {
        try { executer(el.getAttribute(attr), el, ev); }
        catch (e) { console.error('Action refusée :', e.message); }
        if (ev.__arrete) break;
        el = el.parentElement ? el.parentElement.closest('[' + attr + ']') : null;
      }
    });
  }

  if (typeof document !== 'undefined') ['click', 'change', 'input'].forEach(brancher);
  racine.__actionsSecurisees = { executer, analyser };
})(typeof window !== 'undefined' ? window : globalThis);
