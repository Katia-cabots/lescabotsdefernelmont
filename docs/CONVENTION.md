# Convention d'utilisation du site (contrat Développeuse – Club)

Version du site : **V10-004** (21/12/2026)

## Principe

Le site est la propriété de la Développeuse (Super Admin), qui le met gratuitement à disposition de LES BEAUX CABOTS SRL (le Club), représentée par son administratrice (compte Admin). Leur accord est formalisé par une **convention d'utilisation**, signée électroniquement par l'administratrice depuis l'admin du site.

**Le texte de la convention n'est jamais dans le dépôt GitHub** (public). Il est stocké uniquement dans Firebase, lisible par l'Admin et le Super Admin.

## Où la trouver

Admin → **Contenu du site** → sous-onglet **Convention d'utilisation**.

Le « Contenu du site » est organisé en 4 sous-onglets, identiques pour l'Admin et le Super Admin :

1. Modifier les textes du site
2. ROI
3. Fiche de renseignements — réponses
4. Convention d'utilisation (+ export des données du club)

## Cycle de vie

| Étape | Qui | Comment |
|---|---|---|
| Rédiger / modifier | Super Admin | Zone « Publier une nouvelle version » (visible pour le Super Admin seul). Mise en forme : `## ` titre, `- ` puce, `**gras**` |
| Publier | Super Admin | « Publier comme nouvelle version » : crée la version N+1, **définitive** (non modifiable, non supprimable) |
| Signer | Admin | Depuis la V10-059 : 15 jours après l'entrée en vigueur, avec un bandeau de décompte et une fenêtre de signature que l'on peut fermer (« Plus tard »). Après 15 jours : fenêtre bloquante (nom, qualité, case « J'accepte », « Valider et signer », « Exporter mes données », « Me déconnecter ») |
| Programmer | Super Admin | Ligne « Date d'entrée en vigueur : JJ/MM/AAAA à HH:MM (heure belge). » dans le texte : la version reste invisible pour l'Admin jusqu'à cette date (V10-059) |
| Consulter | Admin et Super Admin | Texte en vigueur, statut de signature, « Imprimer / PDF ». La date de signature n'est affichée qu'au Super Admin ; l'Admin voit seulement « Convention signée » (V10-005) |
| Historique | Super Admin | Toutes les versions, date de publication, signature, empreinte |

Le Super Admin ne signe jamais pour le Club (refusé par les règles Firestore).

## Ce qui est enregistré à la signature

Collection `contrat_acceptations`, document `v{N}` (même identifiant que la version) :

| Champ | Contenu |
|---|---|
| `versionId`, `numero` | Version signée |
| `empreinte` | Empreinte SHA-256 du texte signé, obligatoirement identique à celle de la version (contrôlé par Firebase) |
| `nomRepresentant`, `qualite` | Nom et qualité saisis par la signataire |
| `uid` | Compte qui a signé (obligatoirement le compte connecté) |
| `navigateur` | Navigateur utilisé (aide à la preuve) |
| `dateAcceptation` | Date et heure **du serveur** Firebase (impossible à antidater) |

Une signature ne peut être ni modifiée ni supprimée, par personne.

Les versions sont dans `contrat_versions/v{N}` : `numero`, `texte`, `empreinte` (SHA-256 du texte), `datePublication` (heure serveur).

## Export des données du club

Sous la convention : bouton **« Exporter toutes les données (Excel) »**, pour l'Admin comme pour le Super Admin.

- Un onglet par type de données (membres, groupes, présences, cartes, paiements, factures, boutique, Dog Sitting, RDV, messages, blog, livre d'or, textes du site, convention…) et un onglet « Sommaire ».
- **Jamais exportés** : les mots de passe et les fiches des comptes administrateurs.
- Listes et objets écrits en texte JSON, dates au format ISO.
- Le fichier contient des données personnelles : à conserver en lieu sûr.

C'est l'outil prévu par la convention (export à tout moment et à la fin du contrat).

## Fichiers concernés

| Fichier | Rôle |
|---|---|
| `admin.html` | Sous-onglets du « Contenu du site », panneau de la convention et de l'export |
| `assets/app-admin.js` | Sections « V10-004 » : sous-onglets, convention (affichage, publication, signature, impression), export Excel |
| `assets/app.css` | Styles `.sous-onglet…` et `.convention-texte` |
| `firestore.rules` | Blocs `contrat_versions` et `contrat_acceptations` |

## Projet « version 2027 » (NON publié)

Demandé par Hélène le 21/12/2026, à publier seulement avec son accord, en 2027 :

- **Art. 3.2** reformulé : le Site est aussi un outil publicitaire et une vitrine du savoir-faire de la Développeuse (mention, page Partenaires, liens, présentation du Site et captures d'écran comme référence, sans aucune donnée de membre).
- **Art. 3.2** : promotion de ses propres sites aussi, notamment dans la page Partenaires (ajout du 21/12/2026).
- **Art. 3.3** nouveau : compte membre de démonstration possible, avec des données fictives seulement, sans accès à aucune donnée du club ni des membres (anciens 3.3 à 3.5 renumérotés 3.4 à 3.6).
- **Art. 5.2** nouveau : la Développeuse peut faire évoluer le Site au fur et à mesure de ses connaissances (fonctions, design, techniques), gratuitement, sans supprimer les données du Club ni retirer une fonction utilisée sans prévenir.
- **Art. 6 bis** nouveau (ajout du 22/12/2026) : respect et courtoisie dans tous les échanges entre les parties ; un manquement permet à la partie qui le subit de mettre fin à la convention avec effet immédiat, sans préavis ni mise en demeure, par e-mail (l'export et la suppression des données de l'art. 11.5 restent dus). **Art. 11.4** adapté en conséquence.

Le texte complet du projet est conservé hors du dépôt (dépôt public). Publication : onglet Contenu du site > Convention, par le Super Admin uniquement ; Katia signera à sa connexion suivante.
