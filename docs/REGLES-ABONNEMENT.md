# Règles des abonnements (cartes de cours)

Version du site : **V10-014** (22/12/2026)

Ce document décrit ce que le site fait réellement. Il sert de référence pour Katia, pour Hélène et pour toute personne qui reprend le code.

## 1. La carte

| Carte | Nombre de cours | Détail |
|---|---|---|
| Abonnement n°1 (premier abonnement du membre) | 12 | 1 cours d'essai gratuit + 10 payants + 1 gratuit |
| Renouvellements | 11 | 10 payants + 1 gratuit |

Le compteur « Cours restants » (`coursRestants` dans la fiche du membre) est la référence. La carte « papier » affichée (collection `abonnements`) reprend les cours un par un, case par case.

### Nouvelle carte (décision du 21/12/2026)

La nouvelle carte **s'ajoute** aux cours restants.

- Exemple : il reste 2 cours, Katia crée une carte de 11 → le compteur passe à **13**.
- Un ancien compteur négatif (avant la V10-001) repart de 0 : il n'est jamais repris.
- La carte en cours compte 11 cases. Les cours restants en plus (les 2 de l'exemple) ne s'affichent pas sur la carte, mais ils sont bien comptés.

### Cours d'essai gratuit (V10-013)

> **Règle confirmée par Katia le 22/12/2026.**

- Le cours d'essai est **gratuit et jamais décompté**. Le compte créé à partir d'une demande d'essai a 0 cours restant et n'est dans aucun groupe : aucune présence ne peut donc être décomptée.
- Si le membre continue après l'essai, Katia clique sur « Essai fait : devient membre » (statut `converti`). Le cours d'essai devient alors **le cours offert de son premier abonnement** : la case « Essai » de la carte n°1 affiche « Offert » avec la date, et l'historique affiche « Cours d'essai : offert — non décompté ». Aucun débit.
- La carte n°1 garde ses 12 cases (1 essai + 10 payants + 1 gratuit).

Champs obligatoires de la fiche avant de planifier l'essai (`champsManquantsEssai` dans `assets/regles-club.js`, liste validée par Hélène et Katia le 22/12/2026, V10-014) :

| Membre | Chien (le premier chien actif) |
|---|---|
| Nom et prénom, téléphone, e-mail | Race, stérilisé ou non, mâle ou femelle, date de naissance |

Le sexe et la stérilisation comptent comme remplis seulement après que le membre a enregistré la fiche de son chien (onglet « Mon chien »). Les autres champs de la fiche (adresse, assurance, puce, vaccins…) restent facultatifs pour l'essai.

Étapes : demande (`demandes_essai`) → compte créé par Katia (`essai.statut = fiche_a_completer`) → fiche complétée par le membre → Katia planifie (`planifie`, date + groupe + heure) → déplacement (motif) ou annulation (`annule`, motif) possibles → `converti` si le membre continue.

## 2. Répondre à un cours

| Moment | Ce que le membre peut faire |
|---|---|
| Plus de 24h avant le début du cours | Répondre « présent » ou « absent », et changer d'avis librement |
| Moins de 24h avant, sans réponse | Il est automatiquement noté « absent – non répondu » |
| Moins de 24h avant, déjà noté « présent » | Il peut demander une annulation avec justificatif, jusqu'à 1h avant le cours. Katia valide ou refuse |
| Carte épuisée (0 cours restant) | Il ne peut plus répondre du tout. Message « Abonnement épuisé — contactez Katia » |

L'heure de début prise en compte est l'heure exceptionnelle si Katia a changé l'horaire de ce cours, sinon l'heure habituelle du groupe.

**Depuis la V10-001, ces délais sont aussi contrôlés par Firebase (règles Firestore)**, pas seulement par l'écran. Un membre ne peut donc plus contourner le délai de 24h depuis son navigateur.

> Limite connue : Firebase ne connaît pas l'heure d'été exacte. Le site compte +2h d'avril à octobre et +1h le reste de l'année. La semaine du changement d'heure (fin mars, fin octobre), le délai peut être décalé d'une heure.

## 3. Ce qui est décompté

| Statut | Décompté ? |
|---|---|
| Présent | Oui |
| Absent – non répondu (`absent-auto`) | Oui |
| Absent signalé à temps | Non |
| Absent justifié (annulation tardive validée par Katia, ou choix de Katia) | Non |
| Cours annulé par le club (pluie, chaleur, pas assez de participants…) | Non, et remboursé s'il avait déjà été décompté |
| Carte épuisée au moment du décompte | **Non : pas de dette** (décision du 21/12/2026). La présence est marquée « Carte épuisée — non décompté » et ne sera jamais décomptée plus tard, même après une nouvelle carte |

## 4. Quand le décompte a lieu

Le site est gratuit et n'a pas de serveur. Le décompte est donc fait **par la page admin**, à l'ouverture de l'admin par Katia ou par Hélène.

- Un cours est décompté **à la première ouverture de l'admin après le délai de 24h**.
- Si personne n'ouvre l'admin pendant plusieurs jours, le décompte attend. Rien n'est perdu : tout est rattrapé à la connexion suivante (60 jours en arrière au maximum).
- Le compteur affiché au membre peut donc être en retard de quelques jours sur la réalité.

Le décompte se fait une seule fois par cours, dans une transaction Firestore. Deux admins connectés en même temps ne peuvent pas décompter deux fois le même cours.

## 5. Ce que fait Katia à la main

| Action | Effet sur le compteur |
|---|---|
| Marquer un membre présent / absent depuis « Ce soir » ou l'historique | Si le nouveau statut ne compte pas et que le cours avait été décompté : remboursé tout de suite. Si le nouveau statut compte : décompté selon les mêmes règles que le décompte automatique (délai, cours annulé, carte épuisée), et la case de la carte est remplie |
| Supprimer une présence | Remboursée si elle avait été décomptée |
| Annuler un cours | Tous les membres décomptés pour ce cours sont remboursés. En cas d'échec, un message d'alerte s'affiche |
| Valider une annulation tardive | Remboursé si déjà décompté. Un double clic ne rembourse qu'une fois |
| Refuser une annulation tardive | Le cours reste décompté |
| Ajouter un membre d'un autre groupe à titre exceptionnel | Le cours compte. Le cours habituel du membre **n'est pas modifié** (décision du 21/12/2026) : il doit y répondre comme d'habitude |

Tous les remboursements passent par une transaction : le +1 sur le compteur et la remise à zéro du marqueur « décompté » se font ensemble, ou pas du tout.

## 6. Où c'est dans le code

| Règle | Fichier | Fonction |
|---|---|---|
| Statuts décomptés | `assets/app-admin.js` | `presenceEstDecomptee` |
| Décompte automatique, pas de dette | `assets/app-admin.js` | `traiterAbsencesAutomatiques` |
| Absences sans réponse | `assets/app-admin.js` | `detecterAbsencesNonRepondues` |
| Changement de statut et remboursement | `assets/app-admin.js` | `appliquerStatutPresence`, `suiteChangementStatut`, `supprimerPresenceAvecRemboursement`, `rembourserPresenceSiDecomptee` |
| Nouvelle carte | `assets/app-admin.js` | bouton « Créer » de la fenêtre « Nouvel abonnement » |
| Réponse du membre | `assets/app-membre.js` | `afficherProchainsCours`, `repondrePresence` |
| Contrôle Firebase des délais | `firestore.rules` | `debutCours`, `avantDelai24h`, `avantDelai1h`, bloc `match /presences/{id}` |

## 7. Ce qui reste à décider ou à surveiller

- Les CGV (article 4) ne parlent pas de l'annulation tardive avec justificatif (jusqu'à 1h avant), ni de la règle « carte épuisée = plus de réponse, pas de dette ». À ajouter si Katia le souhaite.
- Les outils de maintenance « Purge » et « Rembourser les cours annulés mal décomptés » remboursent encore en plusieurs écritures séparées. À passer en transaction lors d'une prochaine version.
