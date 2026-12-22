# Mettre une version en ligne

Le site a deux parties qui se mettent en ligne séparément :

| Partie | Où | Comment |
|---|---|---|
| Pages et code (HTML, JS, CSS, images) | GitHub Pages, dépôt `Katia-cabots/lescabotsdefernelmont`, branche `main` | Dépôt sur `main`. En ligne après 1 à 10 minutes |
| Règles de sécurité (`firestore.rules`) | Firebase, projet `cabots-de-fernelmont-901ee` | **Copier-coller à la main** dans la console Firebase → Firestore → Règles → Publier |

Il n'y a pas de fichier `firebase.json` : les règles ne sont jamais déployées automatiquement.

## Ordre à respecter

1. **D'abord le code** (dépôt sur `main`).
2. Attendre une dizaine de minutes (cache de GitHub Pages).
3. **Ensuite les règles** : copier tout le contenu de `firestore.rules` dans la console Firebase et cliquer sur « Publier ».
4. Vérifier (voir plus bas).

Pourquoi cet ordre : les nouvelles règles refusent ce que faisait l'ancien code (par exemple écrire un mot de passe dans la fiche membre). Si on publie les règles d'abord, la création de membre par Katia échoue pendant quelques minutes.

En cas de problème après la publication des règles : la console Firebase garde l'historique des règles publiées. On peut republier l'ancienne version en un clic.

## Spécifique à la V10-001

Après les étapes 1 à 3 :

5. Hélène se connecte à l'admin. La migration des mots de passe se fait toute seule (voir `ROLES-ET-SECURITE.md`). Dans l'onglet « Mots de passe », les mots de passe doivent toujours s'afficher.
6. Tests à faire dans le « Rules Playground » de la console Firebase (onglet Règles), ou en vrai avec le compte démo Hexelya :

| Test | Résultat attendu |
|---|---|
| Katia (admin) lit `mots_de_passe/{uid d'un membre}` | Refusé |
| Hélène lit `mots_de_passe/{uid d'un membre}` | Autorisé |
| Katia modifie sa fiche avec `identifiant: "HeleneL"` | Refusé |
| Un membre répond « présent » à un cours dans 3 jours | Autorisé |
| Un membre répond « présent » à un cours dans 10 heures | Refusé |
| Un membre passe sa présence en `absent-justifie` | Refusé |
| Un membre avec 0 cours restant répond à un cours | Refusé |
| Un membre crée une réponse de RDV avec un faux montant | Refusé |
| Envoi du formulaire de contact normal | Autorisé |

Les règles n'ont pas pu être testées automatiquement avant livraison (l'émulateur Firebase n'est pas accessible depuis l'environnement de développement). Ces tests sont donc **obligatoires** avant de considérer la version comme validée.

## Numéro de version

Voir `CONVENTION-VERSIONS.md`. Le numéro est dans `assets/version.js` et en tête de chaque fichier. Les imports internes (`?v=V10-001`) servent à forcer les navigateurs à recharger le code : ils doivent changer à chaque version.

## Pages Google à chaque mise à jour (V10-013)

### Sitemap

- `sitemap.xml` à la racine, cité dans `robots.txt`. Adresses absolues en https, `lastmod` = date de dernière modification réelle du fichier.
- Pages privées jamais dans le sitemap et en `noindex` : `admin.html`, `espace-membre.html`, `connexion.html`, `404.html`, `corps-mail-invitation.html`. Le fichier `googlefc7eedc1f91416d4.html` (vérification Search Console) ne doit **jamais** être supprimé ni modifié.
- Article de blog programmé : l'ajouter le jour de sa publication (voir `BLOG-PROGRAMME.md`).
- Après publication : chaque adresse du sitemap doit répondre 200.

### Google Search Console

Propriété « préfixe d'URL » `https://katia-cabots.github.io/lescabotsdefernelmont/`, compte helene2406@gmail.com.

1. Sitemaps > saisir `sitemap.xml` (sans barre au début) > Envoyer.
2. Relever l'état : « Réussite » et nombre de pages découvertes. « Impossible de récupérer » juste après l'envoi est normal tant que « Dernière lecture » est vide : revenir le lendemain.
3. Pages nouvelles ou importantes : outil d'inspection d'URL > « Demander une indexation ».

### Fiche Google Business

Fiche gérée par Hélène (cid 3806592043858755854). Vérifier que le nom, l'adresse, le téléphone et l'adresse du site sont identiques sur le site et sur la fiche :

| Champ | Valeur |
|---|---|
| Nom | Les beaux cabots - Andenne (nom de la fiche, gardé : décision d'Hélène du 22/12/2026). Le site garde « Les Cabots de Fernelmont » et cite le nom de la fiche dans ses données structurées (`alternateName`) |
| Adresse | Rue de la Faïence, 5300 Andenne (sans numéro) |
| Téléphone | 0494 05 17 96 (+32 494 05 17 96) |
| Site web | https://katia-cabots.github.io/lescabotsdefernelmont/ |
| Catégorie | École de dressage pour chiens / éducation canine |

Ne jamais publier de post ou d'offre sans accord d'Hélène, ne jamais répondre à un avis à la place de Katia ou d'Hélène.

État relevé le 22/12/2026 (fiche validée, compte helene2406) : adresse « Rue de la Faïence, 5300 Andenne », téléphone 0494 05 17 96, site web et page Facebook corrects ; catégories « Dresseur pour chiens » (principale) et « Pension pour chiens ». **Nom de la fiche : « Les beaux cabots - Andenne »**, différent du nom du site (« Les Cabots de Fernelmont ») : gardé tel quel (décision d'Hélène du 22/12/2026) ; il figure dans les données structurées du site (`alternateName`). Une deuxième fiche « Les beaux Cabots » (Rue Grande 26, Wasseiges) est marquée « Établissement en double » dans le gestionnaire.

Search Console le 22/12/2026 : `sitemap.xml` renvoyé (adresse complète vérifiée : `https://katia-cabots.github.io/lescabotsdefernelmont/sitemap.xml`, 20 adresses, toutes en 200). État « Impossible de récupérer » avec « Dernière lecture » vide : Google ne l'a pas encore lu. Indexation demandée pour l'accueil (déjà indexé), `tarifs.html` et `livre-or.html` (pas encore indexés).

### Parcours des avis (rappel)

Le membre écrit son avis dans son espace → enregistré sur le site (collection `avis`) → texte copié → page d'avis Google ouverte → le membre colle, choisit ses étoiles et publie lui-même. Le site ne lit jamais les avis Google (API payante) et n'affiche pas de note moyenne en données structurées (interdit par Google pour ses propres avis).

## Consignes de contenu (à ne pas publier telles quelles)

- **Adresse** : il n'y a pas de numéro de rue. Toujours écrire « Rue de la Faïence, 5300 Andenne », partout (pied de page, contact, données structurées, fiche Google).
- **Ne jamais écrire sur le site que les cours ont lieu dans un parc public.**
- Pas d'avis, de prix ni de chiffres inventés. Les prix viennent uniquement de l'onglet « Services » de l'admin.
