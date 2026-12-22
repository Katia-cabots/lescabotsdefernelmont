// Projet : Les Cabots de Fernelmont — V10-022
// Test hors navigateur de assets/actions-securisees.js : les formes permises
// marchent, tout le reste est refusé (aucun eval possible).
// Lancer : node outils/test_actions.mjs
import { readFileSync } from 'node:fs';
const code = readFileSync(new URL('../assets/actions-securisees.js', import.meta.url), 'utf8');
const appels = [];
globalThis.fermerModal = () => appels.push(['fermerModal']);
globalThis.editerMembre = (id) => appels.push(['editerMembre', id]);
globalThis.ajouter = (...a) => appels.push(['ajouter', ...a]);
globalThis.document = undefined;
new Function(code)();
const { executer } = globalThis.__actionsSecurisees;
let ok = 0, ko = 0;
const t = (nom, cond) => { if (cond) ok++; else { ko++; console.log('ECHEC :', nom); } };
const el = { checked: true, value: 'v1' }; const ev = { stopPropagation() { this.s = true; } };
executer("window.fermerModal(); window.editerMembre('abc123')", el, ev);
t('deux instructions', JSON.stringify(appels.splice(0)) === '[["fermerModal"],["editerMembre","abc123"]]');
executer("window.ajouter('a,b', 12, -3.5, true, null, this.checked, this.value, 'l\\'été', \"x\")", el, ev);
const r = appels.splice(0)[0];
t('arguments variés', JSON.stringify(r) === JSON.stringify(['ajouter', 'a,b', 12, -3.5, true, null, true, 'v1', "l'été", 'x']));
executer("ajouter(this, event)", el, ev); const r2 = appels.splice(0)[0];
t('this et event', r2[1] === el && r2[2] === ev);
executer("event.stopPropagation()", el, ev); t('stopPropagation', ev.s === true && ev.__arrete === true);
const refuse = (c) => { try { executer(c, el, ev); return false; } catch (e) { return true; } };
t('alert refusé (fonction inconnue)', refuse("alert(1)"));
t('fetch refusé', refuse("fetch('https://pirate.example')"));
t('eval refusé', refuse("eval('1')"));
t('Function refusé', refuse("Function('return 1')"));
t('setTimeout refusé', refuse("setTimeout('1')"));
t('expression refusée', refuse("window.ajouter(1+1)"));
t('propriété refusée', refuse("window.ajouter(document.cookie)"));
t('appel imbriqué refusé', refuse("window.ajouter(window.fermerModal())"));
t('accès par crochets refusé', refuse("window['ajouter'](1)"));
t('instruction à moitié bonne : rien ne part', (() => { appels.length = 0; refuse("window.fermerModal(); eval('1')"); return appels.length === 0; })());
console.log(`${ok} réussis, ${ko} échoués`); process.exit(ko ? 1 : 0);
