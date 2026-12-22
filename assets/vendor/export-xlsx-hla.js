/* =========================================================================
   export-xlsx-hla.js — V10-015
   Petit écrivain de fichiers Excel (.xlsx), écrit pour le site, sans
   bibliothèque extérieure. Il remplace SheetJS 0.18.5 (failles connues,
   version corrigée non disponible sur npm).

   Il reproduit seulement ce que le site utilise :
     XLSX.utils.json_to_sheet(lignes)
     XLSX.utils.book_new()
     XLSX.utils.book_append_sheet(classeur, feuille, nom)
     feuille['!cols'] = [{ wch: 24 }, ...]   (largeur des colonnes)
     XLSX.writeFile(classeur, 'nom.xlsx')
   Il n'écrit que des fichiers : il ne lit jamais de fichier Excel (c'est la
   lecture qui posait problème dans SheetJS).

   Format : fichier ZIP non compressé (méthode « store ») contenant le XML
   Office Open XML minimal. Textes en « inlineStr » (pas de table partagée).
   ========================================================================= */
(function () {
  'use strict';

  // --- CRC32 (obligatoire dans le format ZIP) ---------------------------
  const TABLE_CRC = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = (c & 1) ? (0xEDB88320 ^ (c >>> 1)) : (c >>> 1);
      t[n] = c >>> 0;
    }
    return t;
  })();
  function crc32(octets) {
    let c = 0xFFFFFFFF;
    for (let i = 0; i < octets.length; i++) c = TABLE_CRC[(c ^ octets[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  // --- ZIP « store » (sans compression) ----------------------------------
  function zipStore(fichiers) {
    const enc = new TextEncoder();
    const morceaux = [];
    const central = [];
    let decalage = 0;
    const u16 = (v) => [v & 0xFF, (v >>> 8) & 0xFF];
    const u32 = (v) => [v & 0xFF, (v >>> 8) & 0xFF, (v >>> 16) & 0xFF, (v >>> 24) & 0xFF];
    for (const f of fichiers) {
      const nom = enc.encode(f.nom);
      const data = enc.encode(f.contenu);
      const crc = crc32(data);
      const entete = new Uint8Array([
        ...u32(0x04034b50), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nom.length), ...u16(0)
      ]);
      morceaux.push(entete, nom, data);
      central.push(new Uint8Array([
        ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(0x0800), ...u16(0), ...u16(0), ...u16(0x21),
        ...u32(crc), ...u32(data.length), ...u32(data.length), ...u16(nom.length), ...u16(0), ...u16(0),
        ...u16(0), ...u16(0), ...u32(0), ...u32(decalage)
      ]), nom);
      decalage += entete.length + nom.length + data.length;
    }
    const tailleCentral = central.reduce((s, m) => s + m.length, 0);
    const fin = new Uint8Array([
      ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(fichiers.length), ...u16(fichiers.length),
      ...u32(tailleCentral), ...u32(decalage), ...u16(0)
    ]);
    return new Blob([...morceaux, ...central, fin], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
  }

  // --- Utilitaires XML ----------------------------------------------------
  const echapperXml = (s) => String(s)
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

  function lettreColonne(i) {
    let s = '';
    i += 1;
    while (i > 0) { const r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  function cellule(ref, v) {
    if (v === null || v === undefined || v === '') return '';
    if (typeof v === 'number' && Number.isFinite(v)) return `<c r="${ref}"><v>${v}</v></c>`;
    if (typeof v === 'boolean') return `<c r="${ref}" t="b"><v>${v ? 1 : 0}</v></c>`;
    let texte;
    if (v instanceof Date) texte = isNaN(v) ? '' : v.toLocaleString('fr-BE');
    else if (typeof v === 'object') texte = (typeof v.toDate === 'function') ? v.toDate().toLocaleString('fr-BE') : JSON.stringify(v);
    else texte = String(v);
    // Limite d'Excel : 32 767 caractères par cellule.
    if (texte.length > 32767) texte = texte.slice(0, 32767);
    return `<c r="${ref}" t="inlineStr"><is><t xml:space="preserve">${echapperXml(texte)}</t></is></c>`;
  }

  // --- API compatible avec ce que le site utilisait ----------------------
  function json_to_sheet(lignes) {
    const entetes = [];
    for (const l of (lignes || [])) for (const k of Object.keys(l || {})) if (!entetes.includes(k)) entetes.push(k);
    return { __entetes: entetes, __lignes: (lignes || []).slice() };
  }
  function book_new() { return { feuilles: [] }; }
  function book_append_sheet(classeur, feuille, nom) {
    let n = String(nom || ('Feuille' + (classeur.feuilles.length + 1))).replace(/[\\/?*[\]:]/g, ' ').slice(0, 31) || 'Feuille';
    // Noms de feuilles uniques (exigence d'Excel).
    let base = n, i = 2;
    while (classeur.feuilles.some(f => f.nom.toLowerCase() === n.toLowerCase())) { n = (base.slice(0, 28) + ' ' + i++); }
    classeur.feuilles.push({ nom: n, feuille });
  }

  function xmlFeuille(feuille) {
    const ent = feuille.__entetes;
    const lignes = [ent, ...feuille.__lignes.map(l => ent.map(k => (l || {})[k]))];
    const cols = Array.isArray(feuille['!cols']) && feuille['!cols'].length
      ? '<cols>' + feuille['!cols'].map((c, i) => `<col min="${i + 1}" max="${i + 1}" width="${Number(c && c.wch) || 10}" customWidth="1"/>`).join('') + '</cols>'
      : '';
    const corps = lignes.map((vals, r) => `<row r="${r + 1}">` + vals.map((v, c) => cellule(lettreColonne(c) + (r + 1), v)).join('') + '</row>').join('');
    return '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      cols + `<sheetData>${corps}</sheetData></worksheet>`;
  }

  function writeFile(classeur, nomFichier) {
    const feuilles = classeur.feuilles.length ? classeur.feuilles : [{ nom: 'Feuille1', feuille: json_to_sheet([]) }];
    const fichiers = [
      { nom: '[Content_Types].xml', contenu: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
        feuilles.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('') + '</Types>' },
      { nom: '_rels/.rels', contenu: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>' },
      { nom: 'xl/workbook.xml', contenu: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>' +
        feuilles.map((f, i) => `<sheet name="${echapperXml(f.nom)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('') + '</sheets></workbook>' },
      { nom: 'xl/_rels/workbook.xml.rels', contenu: '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
        feuilles.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('') + '</Relationships>' },
      ...feuilles.map((f, i) => ({ nom: `xl/worksheets/sheet${i + 1}.xml`, contenu: xmlFeuille(f.feuille) }))
    ];
    const blob = zipStore(fichiers);
    const lien = document.createElement('a');
    lien.href = URL.createObjectURL(blob);
    lien.download = nomFichier || 'export.xlsx';
    document.body.appendChild(lien);
    lien.click();
    setTimeout(() => { URL.revokeObjectURL(lien.href); lien.remove(); }, 1000);
  }

  window.XLSX = { utils: { json_to_sheet, book_new, book_append_sheet }, writeFile, __hla: true };
})();
