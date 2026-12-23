// Projet : Les Cabots de Fernelmont — V10-042
// Test hors navigateur de la mise en forme des articles du blog public
// (assets/blog-rendu.js) : rendu correct ET aucun HTML ou script accepté.
// Lancer : node outils/test_blog_rendu.mjs
import { readFileSync } from 'node:fs';
new Function(readFileSync(new URL('../assets/blog-rendu.js', import.meta.url), 'utf8'))();
const { versHtml, slugifier, dateLisible } = globalThis.BlogRendu;
let ok = 0, ko = 0;
const t = (nom, c) => { if (c) ok++; else { ko++; console.log('ECHEC :', nom); } };
const h = versHtml("Intro **forte** et [contact](contact.html).\nSuite.\n\n## Partie\n- un\n- deux\n\n1. a\n2. b\n\n### Sous\n[[image https://images.unsplash.com/x.jpg | Un chien | Photo : [Unsplash](https://unsplash.com/)]]\n[[video assets/086-video.mp4 | assets/087-poster.webp | Résumé]]");
t('paragraphe + gras + lien interne', h.includes('<p>Intro <strong>forte</strong> et <a href="contact.html">contact</a>. Suite.</p>'));
t('titres', h.includes('<h2>Partie</h2>') && h.includes('<h3>Sous</h3>'));
t('listes', h.includes('<ul><li>un</li><li>deux</li></ul>') && h.includes('<ol><li>a</li><li>b</li></ol>'));
t('image', h.includes('<img src="https://images.unsplash.com/x.jpg" alt="Un chien"') && h.includes('target="_blank" rel="noopener">Unsplash</a>'));
t('vidéo', h.includes('<source src="assets/086-video.mp4" type="video/mp4">') && h.includes('poster="assets/087-poster.webp"'));
const pir = versHtml('<script>alert(1)</script> <img src=x onerror=alert(1)> [x](javascript:alert(1)) [y](https://a.be/"onmouseover="z) [[image javascript:alert(1) | a]] [[video https://pirate/x.exe]]');
t('aucune balise injectée', !/<script|<img src=x|<[a-z]+[^>]*\son[a-z]+=|href="javascript|src="javascript|\.exe"/i.test(pir) && !pir.includes('onmouseover'));
t('texte échappé visible', pir.includes('&lt;script&gt;'));
t('lien http externe', versHtml('[a](https://ex.be/p?q=1&r=2)').includes('href="https://ex.be/p?q=1&amp;r=2" target="_blank" rel="noopener"'));
t('slug', slugifier("Mon chien tire-t-il en laisse ? Éé!") === 'mon-chien-tire-t-il-en-laisse-ee');
t('date lisible', dateLisible('2026-12-21') === '21 décembre 2026');
console.log(`${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
