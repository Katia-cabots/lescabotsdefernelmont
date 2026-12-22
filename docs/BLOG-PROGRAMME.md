> **V10-025 : ce document est dépassé pour l'ajout d'articles.** Les articles du blog public s'ajoutent et se modifient maintenant dans l'admin (onglet Blog > Blog public). La liste de `assets/blog-programme.js` ne sert plus que de secours si Firebase ne répond pas.

# Blog programmé (publication automatique)

Version du site : **V10-003** (21/12/2026)

## Principe

Les articles du blog public (page « Blog ») peuvent être écrits à l'avance. Chacun porte une date de publication. Il apparaît tout seul sur le site **à partir de cette date, dès minuit (heure de Belgique)**.

- Aucun serveur, aucun coût : le tri est fait dans le navigateur du visiteur.
- Avant sa date, un article n'apparaît pas dans la liste, et sa page renvoie vers « Blog ».
- Depuis la V10-003, **tous** les articles (anciens et nouveaux) sont dans la liste de `assets/blog-programme.js`. Les anciens ont la date du 15/11/2026.

## Affichage sur la page « Blog » (V10-003)

- Les articles sont affichés **l'un sous l'autre**, du plus récent au plus ancien.
- Chaque article est un cadre avec sa **date**, son **titre** et **une ligne de résumé**.
- Un clic sur le cadre **déplie l'article complet** sur place, un second clic le replie. Le texte est lu depuis la page de l'article : il n'y a qu'un seul endroit à modifier.
- Chaque article garde sa propre page (lien en bas du texte déplié), utile pour Google et pour partager un article.
- Si JavaScript est désactivé, une simple liste de liens s'affiche à la place.

Ce blog public est différent du blog de l'espace membre (onglet « Blog », géré par Katia depuis l'admin et stocké dans Firebase).

## Articles programmés en V10-001

Thème : la peur chez le chien, les fêtes et les feux d'artifice. Un article par semaine, le lundi.

| Date | Article | Fichier |
|---|---|---|
| 21/12/2026 | Feux d'artifice du Nouvel An : préparer son chien dès maintenant | `blog-feux-artifice-preparer-chien.html` |
| 28/12/2026 | Le soir du réveillon : comment aider son chien pendant les feux d'artifice | `blog-reveillon-chien-pendant-feux.html` |
| 04/01/2027 | Après les fêtes : mon chien a encore peur des bruits, que faire ? | `blog-apres-fetes-chien-peur-bruits.html` |
| 11/01/2027 | Habituer son chien aux bruits forts, pas à pas | `blog-desensibiliser-chien-bruits.html` |
| 18/01/2027 | Faut-il consoler un chien qui a peur ? | `blog-consoler-chien-qui-a-peur.html` |
| 25/01/2027 | Les signaux de stress du chien : apprendre à les lire | `blog-signaux-stress-chien.html` |

Après le 25/01/2027, il n'y a plus d'article programmé. Il faut en ajouter une nouvelle série.

## Ajouter un article

1. Copier une page d'article programmé existante (par exemple `blog-signaux-stress-chien.html`) sous un nouveau nom `blog-xxx.html`.
2. Dans cette copie, changer : le titre (`<title>`, `og:title`, `<h1>`, fil d'Ariane), la description, les adresses (`canonical`, `og:url`), les dates (`datePublished`, `dateModified`, ligne « Publié le… ») et le texte de l'article.
3. Mettre la date de publication dans `<body data-publication="AAAA-MM-JJ">`.
3 bis. **Toujours une image** (V10-006) : une photo libre de droits (Unsplash, licence libre) dans le bloc `<figure class="article-illustration">` sous la date, la même adresse dans `og:image`, `twitter:image` et `"image"` des données structurées (format 1200×630 pour le partage). Garder le crédit « Photo : Unsplash ».
3 ter. Mettre à jour la liste `data-articles` du bloc « À lire aussi » (articles du même thème) en bas de l'article.
4. Ajouter une ligne dans la liste `ARTICLES` de `assets/blog-programme.js` : fichier, date, titre, résumé (une phrase). L'ordre d'affichage se fait tout seul par date.
5. Ajouter l'adresse dans `sitemap.xml` **le jour de sa publication seulement** (pas avant : Google signalerait une page qui renvoie vers « Blog »), avec `<lastmod>` = date de publication. Puis renvoyer le sitemap dans Google Search Console (voir `MISE-EN-LIGNE.md`). Depuis la V10-013, seuls les articles déjà publiés sont dans le sitemap : au 22/12/2026, `blog-feux-artifice-preparer-chien.html` (21/12/2026). À ajouter à leur date : 28/12/2026, 04/01/2027, 11/01/2027, 18/01/2027, 25/01/2027 (voir le tableau plus haut).
6. Changer le numéro de version (voir `CONVENTION-VERSIONS.md`).

## Fichiers concernés

| Fichier | Rôle |
|---|---|
| `assets/blog-programme.js` | Liste de tous les articles, affichage dépliable dans la page « Blog », protection des pages avant leur date |
| `assets/style.css` | Styles `.blog-liste` et `.blog-item…` |
| `assets/style.css` (V10-006) | `.article-illustration`, `.a-lire-aussi` |
| `infos-canines.html` | Appelle `BlogProgramme.afficherListe(...)` sur `#blogListe` |
| `blog-*.html` programmés | Portent `data-publication` et appellent `BlogProgramme.protegerArticle()` |

## Limite

La page d'un article programmé existe déjà sur GitHub avant sa date. Une personne qui lit le code du dépôt ou qui désactive JavaScript peut donc la lire en avance. Ce n'est pas gênant pour des conseils publics, mais il ne faut pas y mettre une annonce confidentielle.
