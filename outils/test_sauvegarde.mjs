// Projet : Les Cabots de Fernelmont — V10-043
// Test hors navigateur du cœur de la sauvegarde : aller-retour sans perte,
// mauvaise phrase refusée, fichier altéré refusé, phrase trop courte refusée.
// Lancer : node outils/test_sauvegarde.mjs
import { versJson, depuisJson, chiffrer, dechiffrer } from '../assets/sauvegarde-coeur.js';
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) { ok++; } else { ko++; console.log('ECHEC :', nom); } };
class TS { constructor(s, ns) { this.seconds = s; this.nanoseconds = ns; } toDate() { return new Date(this.seconds * 1000); } }
const donnees = { collections: { membres: { a1: versJson({ nom: 'Démo', chiens: [{ nom: 'Rex', ne: new TS(1700000000, 5) }], actif: true, n: 3, vide: null, carte: { reste: 7 } }) } }, sous: { 'conversations/messages': { a1: { m1: versJson({ texte: 'Bonjour é à', date: new TS(1, 2) }) } } } };
const fichier = await chiffrer(donnees, 'une phrase assez longue', { date: '2026-12-22' });
t('fichier ne contient pas les données en clair', !fichier.includes('Rex') && !fichier.includes('Démo'));
const { contenu, entete } = await dechiffrer(fichier, 'une phrase assez longue');
t('aller-retour identique', JSON.stringify(contenu) === JSON.stringify(donnees));
t('en-tête lisible', entete.date === '2026-12-22');
const m = depuisJson(contenu.collections.membres.a1, (s, ns) => new TS(s, ns));
t('date restaurée en Timestamp', m.chiens[0].ne instanceof TS && m.chiens[0].ne.seconds === 1700000000 && m.chiens[0].ne.nanoseconds === 5);
t('types conservés', m.actif === true && m.n === 3 && m.vide === null && m.carte.reste === 7);
let refus = false; try { await dechiffrer(fichier, 'mauvaise phrase de passe'); } catch (e) { refus = /incorrecte/.test(e.message); }
t('mauvaise phrase refusée', refus);
const f = JSON.parse(fichier); const d = f.donnees; f.donnees = (d[0] === 'A' ? 'B' : 'A') + d.slice(1);
refus = false; try { await dechiffrer(JSON.stringify(f), 'une phrase assez longue'); } catch (e) { refus = true; }
t('fichier altéré refusé', refus);
refus = false; try { await chiffrer(donnees, 'court'); } catch (e) { refus = true; }
t('phrase trop courte refusée', refus);
refus = false; try { await dechiffrer('{"a":1}', 'x'); } catch (e) { refus = /pas une sauvegarde/.test(e.message); }
t('autre fichier refusé', refus);
console.log(`${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
