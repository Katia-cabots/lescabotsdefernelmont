// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-036
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// V10-025 — BLOG PUBLIC : mise en forme du texte des articles
// --------------------------------------------------------------------------
// Katia et Hélène écrivent les articles du blog public dans l'admin avec
// une mise en forme simple (pas de HTML) :
//   ## Titre de partie          ### Sous-titre
//   - élément de liste          1. élément numéroté
//   **texte en gras**           [texte du lien](https://adresse)
//   [[image adresse | description | légende]]
//   [[video adresse-de-la-video.mp4 | adresse-de-l-image | légende]]
//   Une ligne vide sépare deux paragraphes.
// versHtml() transforme ce texte en HTML SÛR : tout est d'abord échappé,
// puis seules ces formes sont reconnues. Aucun HTML tapé n'est exécuté.
// depuisHtml() fait l'inverse (import des articles déjà écrits en HTML).
// ==========================================================================
(function (racine) {
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Adresse permise dans un lien : web (http/https), e-mail, téléphone, ou
  // page du site (ex. contact.html, article.html?a=xxx, tarifs.html#essai).
  function lienSur(url) {
    const u = String(url || '').trim();
    if (/^https?:\/\/[^\s"'<>]+$/i.test(u)) return { url: u, externe: true };
    if (/^(mailto:[^\s"'<>]+|tel:\+?[0-9 ]+)$/i.test(u)) return { url: u, externe: false };
    if (/^[\w-]+\.html(\?a=[\w-]+)?(#[\w-]+)?$/.test(u)) return { url: u, externe: false };
    return null;
  }
  // Adresse permise pour une image ou une vidéo : https ou fichier du site.
  function mediaSur(url, video) {
    const u = String(url || '').trim();
    if (/^https:\/\/[^\s"'<>]+$/i.test(u)) return u;
    const ext = video ? '(mp4|webm)' : '(webp|jpg|jpeg|png|gif|avif)';
    if (new RegExp('^assets/[\\w.-]+\\.' + ext + '$', 'i').test(u)) return u;
    return null;
  }

  // Mise en forme dans une ligne : gras et liens.
  function enLigne(texte) {
    let h = esc(texte);
    h = h.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    h = h.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (tout, lib, url) => {
      const brut = url.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
      const l = lienSur(brut);
      if (!l) return lib;
      return `<a href="${esc(l.url)}"${l.externe ? ' target="_blank" rel="noopener"' : ''}>${lib}</a>`;
    });
    return h;
  }

  function bloc(ligne) {
    const g = ligne.match(/^\[\[(image|video)\s+(.*)\]\]$/i);
    if (!g) return null;
    const p = g[2].split('|').map(x => x.trim());
    const m = [null, g[1], p[0], p[1] || '', p.slice(2).join('|')];
    if (m[1].toLowerCase() === 'image') {
      const src = mediaSur(m[2]);
      if (!src) return '';
      return `<figure class="article-illustration"><img src="${esc(src)}" alt="${esc(m[3] || '')}" loading="lazy" decoding="async">` +
        (m[4] ? `<figcaption>${enLigne(m[4])}</figcaption>` : '') + '</figure>';
    }
    const src = mediaSur(m[2], true);
    if (!src) return '';
    const affiche = m[3] ? mediaSur(m[3]) : null;
    return `<div class="article-video"><video controls preload="none"${affiche ? ` poster="${esc(affiche)}"` : ''}>` +
      `<source src="${esc(src)}" type="video/${src.toLowerCase().endsWith('.webm') ? 'webm' : 'mp4'}">` +
      'Votre navigateur ne permet pas la lecture de cette vidéo.</video>' +
      (m[4] ? `<p class="article-video-legende">${enLigne(m[4])}</p>` : '') + '</div>';
  }

  function versHtml(texte) {
    const lignes = String(texte || '').replace(/\r\n?/g, '\n').split('\n');
    const out = [];
    let para = [];
    let liste = null; // { type: 'ul'|'ol', items: [] }
    const finirPara = () => { if (para.length) { out.push(`<p>${enLigne(para.join(' '))}</p>`); para = []; } };
    const finirListe = () => { if (liste) { out.push(`<${liste.type}>${liste.items.map(i => `<li>${enLigne(i)}</li>`).join('')}</${liste.type}>`); liste = null; } };
    for (const brute of lignes) {
      const l = brute.trim();
      if (!l) { finirPara(); finirListe(); continue; }
      let m;
      if ((m = l.match(/^(#{2,3})\s+(.+)$/))) { finirPara(); finirListe(); out.push(`<h${m[1].length}>${enLigne(m[2])}</h${m[1].length}>`); continue; }
      if ((m = l.match(/^[-*]\s+(.+)$/))) { finirPara(); if (liste && liste.type !== 'ul') finirListe(); liste = liste || { type: 'ul', items: [] }; liste.items.push(m[1]); continue; }
      if ((m = l.match(/^\d+[.)]\s+(.+)$/))) { finirPara(); if (liste && liste.type !== 'ol') finirListe(); liste = liste || { type: 'ol', items: [] }; liste.items.push(m[1]); continue; }
      const b = bloc(l);
      if (b !== null) { finirPara(); finirListe(); if (b) out.push(b); continue; }
      finirListe();
      para.push(l);
    }
    finirPara(); finirListe();
    return out.join('\n');
  }

  // --- Import : HTML existant -> mise en forme simple (navigateur seulement)
  function enLigneDepuis(noeud) {
    let s = '';
    noeud.childNodes.forEach(n => {
      if (n.nodeType === 3) { s += n.textContent.replace(/\s+/g, ' '); return; }
      if (n.nodeType !== 1) return;
      const t = n.tagName.toLowerCase();
      if (t === 'strong' || t === 'b') s += '**' + enLigneDepuis(n).trim() + '**';
      else if (t === 'a') s += '[' + enLigneDepuis(n).trim() + '](' + (n.getAttribute('href') || '') + ')';
      else if (t === 'br') s += ' ';
      else s += enLigneDepuis(n);
    });
    return s;
  }

  // corps : élément .article-body d'une page d'article.
  // Renvoie { contenu, image, imageAlt, imageCredit }.
  function depuisHtml(corps) {
    const res = { contenu: '', image: '', imageAlt: '', imageCredit: '' };
    const blocs = [];
    let premiereImage = true;
    Array.from(corps.children).forEach(el => {
      const t = el.tagName.toLowerCase();
      if (el.classList.contains('article-date') || el.classList.contains('a-lire-aussi') || t === 'script' || t === 'aside') return;
      if (t === 'h2' || t === 'h3') { blocs.push((t === 'h2' ? '## ' : '### ') + enLigneDepuis(el).trim()); return; }
      if (t === 'ul' || t === 'ol') {
        blocs.push(Array.from(el.children).map((li, i) => (t === 'ul' ? '- ' : (i + 1) + '. ') + enLigneDepuis(li).trim()).join('\n'));
        return;
      }
      if (t === 'figure') {
        const img = el.querySelector('img');
        const leg = el.querySelector('figcaption');
        if (!img) return;
        if (premiereImage) {
          premiereImage = false;
          res.image = img.getAttribute('src') || '';
          res.imageAlt = img.getAttribute('alt') || '';
          res.imageCredit = leg ? enLigneDepuis(leg).trim() : '';
        } else {
          blocs.push(`[[image ${img.getAttribute('src')} | ${img.getAttribute('alt') || ''} | ${leg ? enLigneDepuis(leg).trim() : ''}]]`);
        }
        return;
      }
      const video = el.querySelector && el.querySelector('video');
      if (video) {
        const src = (video.querySelector('source') || video).getAttribute('src') || '';
        const leg = el.querySelector('p');
        blocs.push(`[[video ${src} | ${video.getAttribute('poster') || ''} | ${leg ? enLigneDepuis(leg).trim() : ''}]]`);
        return;
      }
      const txt = enLigneDepuis(el).trim();
      if (txt) blocs.push(txt);
    });
    res.contenu = blocs.join('\n\n');
    return res;
  }

  // Adresse courte tirée du titre : "Mon chien tire !" -> "mon-chien-tire"
  function slugifier(titre) {
    return String(titre || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 70).replace(/-+$/, '') || 'article';
  }

  function dateLisible(iso) {
    const [a, m, j] = String(iso || '').split('-').map(Number);
    if (!a) return '';
    const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
    return `${j} ${mois[m - 1]} ${a}`;
  }

  // Aujourd'hui en Belgique (AAAA-MM-JJ).
  function aujourdhui() {
    return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
  }

  racine.BlogRendu = { versHtml, depuisHtml, enLigne, slugifier, dateLisible, aujourdhui, lienSur, mediaSur, esc };
})(typeof window !== 'undefined' ? window : globalThis);
