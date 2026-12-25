// Les Cabots de Fernelmont — tests automatiques des règles Firestore (émulateur, aucune vraie donnée).
import { initializeTestEnvironment, assertSucceeds as ok, assertFails as non } from '@firebase/rules-unit-testing';
import { readFileSync } from 'node:fs';
import { doc, getDoc, setDoc, updateDoc, getDocs, collection, addDoc, deleteDoc, serverTimestamp, setLogLevel } from 'firebase/firestore';
setLogLevel('silent');
const env = await initializeTestEnvironment({ projectId:'demo-cabots', firestore:{ host:'127.0.0.1', port:8080, rules: readFileSync('firestore.rules','utf8') } });
const ctx=(id,prov='password')=>env.authenticatedContext(id,{ firebase:{sign_in_provider:prov} }).firestore();
const H='a'.repeat(64);
await env.withSecurityRulesDisabled(async c=>{ const d=c.firestore();
  await setDoc(doc(d,'membres/sup'),{role:'admin',identifiant:'HeleneL'});
  await setDoc(doc(d,'membres/kat'),{role:'admin',identifiant:'Katia'});
  await setDoc(doc(d,'membres/m1'),{role:'membre',identifiant:'Anne'});
  await setDoc(doc(d,'membres/m2'),{role:'membre',identifiant:'Bob'});
  await setDoc(doc(d,'membres/demo'),{role:'membre',identifiant:'Hexelya'});
  await setDoc(doc(d,'mots_de_passe/m1'),{motDePasse:'x',dateMaj:'2026'});
  await setDoc(doc(d,'mots_de_passe/sup'),{motDePasse:'x',dateMaj:'2026'});
  await setDoc(doc(d,'contrat_versions/v1'),{numero:1,texte:'x'.repeat(60),empreinte:H});
  await setDoc(doc(d,'blog_public/paru'),{statut:'publie',titre:'t'});
  await setDoc(doc(d,'blog_public/brou'),{statut:'brouillon',titre:'t'});
  await setDoc(doc(d,'livre_or/ok'),{approuve:true,nom:'x'});
  await setDoc(doc(d,'livre_or/att'),{approuve:false,nom:'x'});
  await setDoc(doc(d,'factures/f1'),{membreId:'m1',montant:10});
  await setDoc(doc(d,'conversations/m1/messages/a'),{texte:'x'});
});
const pub=env.unauthenticatedContext().firestore(), sup=ctx('sup'), kat=ctx('kat'), m1=ctx('m1'), m2=ctx('m2');
const T=[
['coffre : lu par le super admin',()=>ok(getDocs(collection(sup,'mots_de_passe')))],
['coffre : lu par Katia refusé',()=>non(getDocs(collection(kat,'mots_de_passe')))],
['coffre : un membre ne relit pas son mot de passe',()=>non(getDoc(doc(m1,'mots_de_passe/m1')))],
['coffre : le membre dépose son nouveau mot de passe',()=>ok(setDoc(doc(m1,'mots_de_passe/m1'),{motDePasse:'nouveau1234',dateMaj:'x'}))],
['coffre : le membre n’écrit pas celui d’un autre',()=>non(setDoc(doc(m1,'mots_de_passe/m2'),{motDePasse:'x',dateMaj:'x'}))],
['coffre : Katia n’écrit pas celui du super admin',()=>non(setDoc(doc(kat,'mots_de_passe/sup'),{motDePasse:'x',dateMaj:'x'}))],
['coffre : Katia n’écrit pas celui du compte démo',()=>non(setDoc(doc(kat,'mots_de_passe/demo'),{motDePasse:'x',dateMaj:'x'}))],
['coffre : jamais restauré par la sauvegarde',()=>non(setDoc(doc(sup,'mots_de_passe/neuf'),{autre:'x'}))],
['fiche du super admin invisible pour Katia',()=>non(getDoc(doc(kat,'membres/sup')))],
['membre lit sa fiche',()=>ok(getDoc(doc(m1,'membres/m1')))],
['membre lit une autre fiche : refusé',()=>non(getDoc(doc(m1,'membres/m2')))],
['membre liste les membres : refusé',()=>non(getDocs(collection(m1,'membres')))],
['membre se nomme admin : refusé',()=>non(updateDoc(doc(m1,'membres/m1'),{role:'admin'}))],
['membre change son GSM',()=>ok(updateDoc(doc(m1,'membres/m1'),{gsm:'0470'}))],
['Katia se renomme HeleneL : refusé',()=>non(updateDoc(doc(kat,'membres/kat'),{identifiant:'HeleneL'}))],
['Katia crée un admin : refusé',()=>non(setDoc(doc(kat,'membres/x'),{role:'admin',identifiant:'X'}))],
['Katia crée un membre',()=>ok(setDoc(doc(kat,'membres/x'),{role:'membre',identifiant:'Xavier'}))],
['mot de passe dans une fiche : refusé',()=>non(setDoc(doc(kat,'membres/y'),{role:'membre',identifiant:'Y',motDePasseInitial:'x'}))],
['compte démo Hexelya : Katia ne l’archive pas',()=>non(updateDoc(doc(kat,'membres/demo'),{archive:true}))],
['compte démo Hexelya : Katia ne le supprime pas',()=>non(deleteDoc(doc(kat,'membres/demo')))],
['compte démo Hexelya : le super admin le modifie',()=>ok(updateDoc(doc(sup,'membres/demo'),{prenom:'Hexelya'}))],
['Google non lié : refusé',()=>non(getDoc(doc(ctx('m1','google.com'),'membres/m1')))],
['Google du super admin : accepté',()=>ok(getDocs(collection(ctx('sup','google.com'),'mots_de_passe')))],
['factures : un membre lit les siennes',()=>ok(getDoc(doc(m1,'factures/f1')))],
['factures : un autre membre refusé',()=>non(getDoc(doc(m2,'factures/f1')))],
['factures : un membre ne crée pas',()=>non(setDoc(doc(m1,'factures/f2'),{membreId:'m1',montant:0}))],
['commande déjà validée : refusée',()=>non(addDoc(collection(m1,'commandes'),{membreId:'m1',statut:'validee'}))],
['messagerie : conversation d’un autre refusée',()=>non(getDoc(doc(m2,'conversations/m1/messages/a')))],
['blog : article publié lisible',()=>ok(getDoc(doc(pub,'blog_public/paru')))],
['blog : brouillon caché',()=>non(getDoc(doc(pub,'blog_public/brou')))],
['blog : titre Google trop long refusé',()=>non(setDoc(doc(kat,'blog_public/neuf'),{titre:'t',resume:'r',contenu:'c',statut:'brouillon',datePublication:'2027-01-04',page:'neuf.html',titreSeo:'x'.repeat(61)}))],
['blog : Katia écrit un article',()=>ok(setDoc(doc(kat,'blog_public/neuf'),{titre:'t',resume:'r',contenu:'c',statut:'brouillon',datePublication:'2027-01-04',page:'neuf.html'}))],
['blog : un membre n’écrit pas',()=>non(setDoc(doc(m1,'blog_public/x'),{titre:'t',resume:'r',contenu:'c',statut:'publie',datePublication:'2027-01-04',page:'x.html'}))],
['livre d’or : message approuvé visible',()=>ok(getDoc(doc(pub,'livre_or/ok')))],
['livre d’or : message en attente caché',()=>non(getDoc(doc(pub,'livre_or/att')))],
['livre d’or : visiteur ne s’approuve pas',()=>non(addDoc(collection(pub,'livre_or'),{nom:'x',prenom:'y',message:'z',approuve:true,dateEnvoi:serverTimestamp()}))],
['convention : Katia ne la modifie pas',()=>non(updateDoc(doc(kat,'contrat_versions/v1'),{texte:'autre'.repeat(20)}))],
['convention : personne ne la supprime',()=>non(deleteDoc(doc(sup,'contrat_versions/v1')))],
['convention : Katia signe avec la bonne empreinte',()=>ok(setDoc(doc(kat,'contrat_acceptations/v1'),{versionId:'v1',numero:1,empreinte:H,nomRepresentant:'Katia R',qualite:'Administratrice',uid:'kat',navigateur:'test',dateAcceptation:serverTimestamp()}))],
['convention : signature avec une autre empreinte refusée',()=>non(setDoc(doc(kat,'contrat_acceptations/v1'),{versionId:'v1',numero:1,empreinte:'b'.repeat(64),nomRepresentant:'Katia R',qualite:'x',uid:'kat',navigateur:'t',dateAcceptation:serverTimestamp()}))],
['convention : le super admin ne signe pas pour le club',()=>non(setDoc(doc(sup,'contrat_acceptations/v1'),{versionId:'v1',numero:1,empreinte:H,nomRepresentant:'Hélène',qualite:'x',uid:'sup',navigateur:'t',dateAcceptation:serverTimestamp()}))],
['statistiques : lues par le super admin seul',async()=>{await ok(getDocs(collection(sup,'stats_vues'))); await non(getDocs(collection(kat,'stats_vues')));}],
['veille admin : date lisible par tous',async()=>{await env.withSecurityRulesDisabled(async c=>{await setDoc(doc(c.firestore(),'public/activite_admin'),{derniere:serverTimestamp()});}); await ok(getDoc(doc(pub,'public/activite_admin')));}],
['veille admin : Katia note sa connexion',()=>ok(setDoc(doc(kat,'public/activite_admin'),{derniere:serverTimestamp()}))],
['veille admin : un membre ne peut pas la changer',()=>non(setDoc(doc(m1,'public/activite_admin'),{derniere:serverTimestamp()}))],
['veille admin : date choisie à la main refusée',()=>non(setDoc(doc(kat,'public/activite_admin'),{derniere:new Date('2030-01-01')}))],
['veille admin : autre document public refusé',()=>non(getDoc(doc(pub,'public/autre')))],
];
let ko=0; for(const [n,f] of T){ try{ await f(); console.log('OK   ',n);}catch(e){ko++;console.log('ECHEC',n,e.message.slice(0,120)); console.log('::error::'+n);} }
console.log(ko?'GLOBAL ECHEC '+ko:'GLOBAL OK '+T.length); await env.cleanup(); process.exit(ko?1:0);
