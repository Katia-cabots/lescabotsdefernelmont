// Test hors navigateur : archivage automatique après 3 mois sans connexion (V10-063).
// Lancer : node outils/test_inactivite.mjs
import { aArchiverPourInactivite, derniereTrace } from '../assets/regles-club.js';
const now = new Date('2027-04-15T10:00:00Z');
const il = (j) => new Date(now.getTime() - j * 864e5).toISOString();
let ok = 0, ko = 0; const t = (n, c) => { if (c) ok++; else { ko++; console.log('ECHEC :', n); } };
t('membre inactif depuis 100 jours : archivé', aArchiverPourInactivite({ role: 'membre', derniereConnexion: il(100) }, now));
t('membre connecté il y a 30 jours : gardé', !aArchiverPourInactivite({ role: 'membre', derniereConnexion: il(30) }, now));
t('activité récente compte même sans connexion récente', !aArchiverPourInactivite({ role: 'membre', derniereConnexion: il(200), derniereActivite: il(5) }, now));
t('jamais connecté, créé il y a 4 mois : archivé', aArchiverPourInactivite({ role: 'membre', dateInscription: { toMillis: () => now.getTime() - 125 * 864e5 } }, now));
t('jamais connecté, créé il y a 1 mois : gardé', !aArchiverPourInactivite({ role: 'membre', dateInscription: { seconds: (now.getTime() - 30 * 864e5) / 1000 } }, now));
t('réactivé il y a 10 jours : gardé', !aArchiverPourInactivite({ role: 'membre', derniereConnexion: il(300), dateReactivation: il(10) }, now));
t('admin jamais archivé', !aArchiverPourInactivite({ role: 'admin', derniereConnexion: il(400) }, now));
t('super admin jamais archivé', !aArchiverPourInactivite({ role: 'admin', identifiant: 'HeleneL', derniereConnexion: il(400) }, now));
t('compte démo Hexelya jamais archivé', !aArchiverPourInactivite({ role: 'membre', identifiant: 'Hexelya', derniereConnexion: il(400) }, now));
t('déjà archivé : rien à faire', !aArchiverPourInactivite({ role: 'membre', archive: true, derniereConnexion: il(400) }, now));
t('aucune date connue : on ne touche à rien', !aArchiverPourInactivite({ role: 'membre' }, now));
t('date illisible ignorée', derniereTrace({ derniereConnexion: 'n/importe quoi' }) === 0);
console.log(ko ? `GLOBAL ECHEC ${ko}` : `GLOBAL OK ${ok}`); process.exit(ko ? 1 : 0);
