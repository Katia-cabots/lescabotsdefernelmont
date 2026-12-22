# Rôles, mots de passe et sécurité

Version du site : **V10-013** (22/12/2026)

## 1. Les trois types de comptes

| Compte | Qui | Ce qu'il peut faire |
|---|---|---|
| **Super Admin** | Hélène (identifiant `HeleneL`) | Tout. Seul compte qui voit les mots de passe, l'onglet « Mots de passe », l'onglet « Maintenance » et le numéro de version |
| **Admin** | Katia | Gérer le club : membres, cours, présences, paiements, blog, boutique, Dog Sitting… **Ne voit aucun mot de passe** |
| **Membre** | Les membres du club | Son espace membre uniquement : ses cours, sa carte, ses messages, ses commandes |

### Qui peut devenir Super Admin ?

Personne d'autre qu'Hélène. Firebase reconnaît le Super Admin à l'identifiant `HeleneL` dans sa fiche. Depuis la V10-001, les règles Firestore empêchent un Admin :

- de modifier, archiver ou supprimer une fiche de rôle « admin » (dont la sienne et celle d'Hélène) ;
- de donner le rôle « admin » à quelqu'un ;
- de donner l'identifiant `HeleneL` à une fiche, à la création comme en modification.

Avant la V10-001, Katia pouvait techniquement renommer sa propre fiche en `HeleneL` et devenir Super Admin.

Un membre ne peut modifier que certains champs de sa propre fiche (coordonnées, chiens, dates de connexion…), jamais son rôle ni son identifiant.

## 2. Les mots de passe

Les mots de passe de connexion sont gérés par Firebase Authentication (chiffrés, illisibles par tout le monde, y compris Hélène).

Le site garde **en plus** une copie lisible de chaque mot de passe, pour dépanner un membre qui l'a oublié. C'est un choix volontaire d'Hélène.

| | Avant V10-001 | Depuis V10-001 |
|---|---|---|
| Où est la copie | Dans la fiche membre (`membres/{uid}`, champ `motDePasseInitial`) | Dans une collection séparée : `mots_de_passe/{uid}` (champ `motDePasse`) |
| Qui peut la lire | Hélène **et Katia** (et tout admin) | **Hélène seule** |
| Qui peut l'écrire | Admin, membre, Hélène | Le membre (à la connexion et quand il change son mot de passe), Katia (seulement à la création d'un compte membre), Hélène |

Conséquences pour Katia :

- Elle choisit encore le mot de passe initial quand elle crée un membre (elle le connaît donc à ce moment-là), mais elle ne peut plus le relire ensuite.
- Elle ne peut plus changer le mot de passe d'un membre. Le membre doit le changer lui-même depuis son espace.
- Sa fiche membre n'affiche aucun champ « Mot de passe » ni aucune mention du Super Admin (V10-002) : le Super Admin reste invisible des membres et de l'Admin.

### Migration automatique

À la **première connexion d'Hélène à l'admin** après la mise en ligne de la V10-001, le site :

1. copie chaque ancien `motDePasseInitial` vers `mots_de_passe/{uid}` ;
2. efface le champ `motDePasseInitial` de la fiche.

C'est automatique et sans effet ensuite. Tant que cette connexion n'a pas eu lieu, les anciens mots de passe restent dans les fiches.

### Risque à connaître

Garder des mots de passe lisibles reste un risque (RGPD, NIS2) : si le compte Super Admin est piraté, tous les mots de passe le sont aussi. Il faut donc protéger particulièrement le compte `HeleneL` : mot de passe long et unique, jamais partagé, jamais utilisé sur un autre site.

## 3. Ce que Firebase contrôle (règles Firestore)

Le fichier `firestore.rules` est la vraie barrière de sécurité : tout le code du site est lisible par n'importe quel visiteur, donc l'écran seul ne protège rien.

Contrôles ajoutés en V10-001 :

| Zone | Contrôle |
|---|---|
| Mots de passe | Lecture réservée au Super Admin |
| Rôles | Seul le Super Admin peut créer ou modifier un compte admin |
| Présences | Délai de 24h, statuts autorisés au membre (présent, absent), carte non épuisée, demande d'annulation jusqu'à 1h avant, aucune modification d'une présence déjà décomptée. Voir `REGLES-ABONNEMENT.md` |
| Réponses aux RDV | Un membre ne peut plus écraser la réponse d'un autre, ni annuler un paiement validé, ni choisir son montant (calculé à partir du prix du RDV) |
| Précommandes | Un membre ne peut plus écraser la précommande d'un autre |
| Dog Sitting | À la création : aucun champ réservé à Katia, total = tarif × nuits, acompte = 30 %. Katia voit une alerte « Prix à vérifier » si le tarif ou le nombre de nuits ne correspond pas |
| Calendrier Dog Sitting | Un membre ne peut créer que le miroir de sa propre demande |
| Commentaires vidéo | Signés de son propre compte, 1 000 caractères maximum |
| Formulaire de contact et livre d'or | Tailles maximales sur chaque champ (anti-remplissage de la base gratuite) |

## 4. Ce qui n'est pas protégé (limites connues)

- Le code du site est public : c'est normal pour un site web, et la clé Firebase visible dans `assets/firebase-config.js` est prévue pour l'être. La sécurité repose sur les règles Firestore.
- Le statut « validée » d'une demande de Dog Sitting est choisi par la page du membre (s'il n'y a pas de chevauchement). Firebase ne peut pas vérifier les chevauchements. Katia garde la main dans l'admin.
- App Check est installé (V10-013) mais en mode surveillance : tant que l'application stricte n'est pas activée, un robot peut encore écrire dans les formulaires publics (tailles limitées par les règles).
- Bibliothèques : jsPDF 4.2.1 et qrcode-generator hébergés dans `assets/vendor/`. Depuis V10-015, SheetJS est remplacé par un petit écrivain Excel maison (`assets/vendor/export-xlsx-hla.js`), qui écrit des fichiers et n'en lit jamais. Polices hébergées sur le site (`assets/fonts/polices.css`), plus aucun appel à Google Fonts.
- Compte démo « Hexelya » : depuis V10-015, aucun mot de passe n'est écrit dans le code. Le Super Admin le tape à la création. L'ancien mot de passe « hexelya » reste visible dans l'historique public du dépôt : il doit être changé (il l'est de toute façon au changement trimestriel du 1er janvier).

## 5. Ajouts de la V10-013

### Nouvelles règles Firestore

| Zone | Contrôle |
|---|---|
| `avis/{uid}` | Création par le membre lui-même seulement (uid = identifiant du document), champs et tailles contrôlés (prénom + initiale 2 à 40 caractères, note entière 1 à 5, texte 20 à 1 000), `date == request.time`, `visible == true`, `consentement == true`. Refusée pour le compte démo « Hexelya », un membre archivé ou un membre en essai (sauf `converti`). Lecture : avis visibles pour tous, le sien, tout pour Katia et le Super Admin. Modification : Katia et le Super Admin, champ `visible` seulement. Suppression : l'auteur, Katia, le Super Admin |
| `membres` | Le membre peut écrire en plus `avisGoogle` (statut `fait`/`plus_tard`, date, `nbReports` de 0 à 3). Les champs `essai` restent réservés à Katia et au Super Admin |
| `demandes_essai` | Création publique seule : champs prévus, tailles limitées, e-mail au bon format, consentement obligatoire, `lu` et `traitee` à false, `dateEnvoi == request.time`. Lecture, suppression : Katia et le Super Admin. Modification : `lu`, `traitee`, `membreUid` seulement |
| `parametres/avis` | Lecture publique. Écriture Katia et Super Admin, `lienGoogle` en https:// obligatoire |
| `services` | Lecture publique (page Tarifs) |
| `partenaires` | Téléphone facultatif, format `+32 …` contrôlé. Partenaire « Hexelya » toujours modifiable par le Super Admin seul |

Limite connue : l'identifiant d'un avis est l'uid Firebase de son auteur. Il est lisible publiquement (code technique, pas un nom). Le prénom + initiale est calculé par la page du membre : les règles contrôlent la taille, pas le contenu ; Katia peut masquer un avis.

### Anti-spam : Firebase App Check + reCAPTCHA (score v3, fournisseur « Fraud Defense »)

- Clé reCAPTCHA créée le 22/12/2026 (console reCAPTCHA, compte helene2406, projet Google Cloud `cabots-de-fernelmont`, domaine `katia-cabots.github.io`, type score v3).
- Firebase n'accepte plus l'ancien fournisseur « reCAPTCHA v3 classique » : l'application web `site-cabots` est enregistrée dans App Check avec le fournisseur **« Fraud Defense (anciennement reCAPTCHA Enterprise) »**, qui ne demande que la clé **du site** (publique). La clé **secrète** n'est jamais utilisée par le site et ne doit jamais être copiée dans le code ni dans App Check.
- Clé du site dans `assets/firebase-config.js`, constante `CLE_SITE_RECAPTCHA`, fournisseur `ReCaptchaEnterpriseProvider`. Actif seulement sur `katia-cabots.github.io`.
- Le jeton App Check est renouvelé automatiquement (`isTokenAutoRefreshEnabled`).
- **Mode surveillance** : Firestore accepte encore les requêtes sans jeton.
- **À faire après quelques jours** : console Firebase > App Check > API > Cloud Firestore > regarder les métriques. Si presque toutes les requêtes sont « vérifiées », cliquer sur « Appliquer ». À partir de là, toute requête sans jeton valide est refusée. Attention : un navigateur qui bloque reCAPTCHA ne pourra plus utiliser le site.
- La création des comptes membres par l'admin passe par une seconde instance Firebase (Authentication seulement) : elle n'est pas concernée par App Check sur Firestore.
- Coût : selon Google, sans frais jusqu'à 10 000 évaluations par mois, sans carte de crédit (chaque jeton App Check compte comme une évaluation ; jeton valable 1 heure). App Check est gratuit sur l'offre Spark. À surveiller dans la console reCAPTCHA (onglet Analytics) si la fréquentation augmente.


## Règles de sécurité du navigateur (CSP) — V10-018

Chaque page contient une balise `<meta http-equiv="Content-Security-Policy">` (même contenu partout). Pour ajouter un nouveau service extérieur (script, iframe, appel réseau), il faut l'ajouter dans cette balise sur toutes les pages, sinon le navigateur le bloque. Hôtes autorisés : www.gstatic.com, www.google.com, apis.google.com (scripts) ; *.googleapis.com, www.google.com, www.gstatic.com, api.open-meteo.com (connexions) ; www.google.com, recaptcha.google.com, maps.google.com, YouTube, cabots-de-fernelmont-901ee.firebaseapp.com (cadres). Images : site, data:, blob:, toute adresse https (photos des partenaires). `frame-ancestors` n'est pas possible dans une balise meta (limite de GitHub Pages).


## Sauvegarde et restauration — V10-020

Super Admin uniquement, onglet Maintenance. Une fois par mois : télécharger la sauvegarde complète (fichier `.cabots` chiffré), puis la vérifier aussitôt (test de restauration). Ranger le fichier hors de l'ordinateur et la phrase de passe à part. Les mots de passe des membres ne sont jamais sauvegardés. Les comptes de connexion (Authentication) ne sont pas dans la sauvegarde : un compte supprimé se recrée depuis l'onglet Membres. Restauration : seulement les éléments disparus, jamais d'écrasement (règle Firestore « RESTAURATION », création seule).


## Boutons sans script dans le HTML — V10-022

Ne jamais écrire `onclick="…"` (ni `onchange`, `oninput`…) : la règle de sécurité le bloque et le contrôle automatique refuse la publication. Écrire `data-on-click="window.maFonction('id', 2)"` : `assets/actions-securisees.js` l'exécute sans `eval`, seulement pour une fonction définie par le site sur `window`. Arguments permis : texte entre guillemets, nombre, true, false, null, this, this.checked, this.value, event.


## Blog public — V10-025

Admin et Super Admin : onglet Blog > « Blog public ». Ajouter, modifier, retirer, remettre en ligne, supprimer (nouveaux articles seulement). Collection `blog_public` : lecture publique des articles `publie` et `supprime`, brouillons lisibles seulement par l'Admin et le Super Admin. Texte en mise en forme simple, jamais de HTML (`assets/blog-rendu.js`). Les membres et le compte démo n'y ont aucun accès en écriture.
