# Historique des versions

## V10-065 — 25/12/2026 — Statistiques : visiteurs, membres, admin

- Les vues sont séparées par catégorie, sans aucun nom : visiteur (hors membres), membre, admin. Les vues du Super Admin ne sont plus comptées du tout.
- Fonctionnement : à la connexion, l'espace membre ou l'admin note seulement la catégorie dans le navigateur (localStorage « cabots_stats_categorie » : m, a ou x). Le compteur (assets/nav.js) ajoute alors un préfixe à la clé (« m-… », « a-… ») ou ne compte rien (x). Rien n'est écrit pour un visiteur.
- Écran Contenu du site > Statistiques : chiffres par catégorie, part des visiteurs, tableaux détaillés sur les visiteurs seuls, tableau « Qui regarde quelle page ».
- Limite : la catégorie dépend de l'appareil. Un membre sur un appareil où il ne s'est jamais connecté compte comme visiteur. Les vues d'avant le 25/12/2026 sont toutes comptées comme visiteurs.
- Règles Firestore : la clé accepte le préfixe « m- » ou « a- ». Politique de confidentialité (article 8) complétée.

## V10-064 — 25/12/2026 — Onglet Membres : sous-onglets « Membres » et « Demandes »

- L'onglet Membres de l'admin a deux sous-onglets : « Membres » (liste, recherche, ajout, import groupé, membres archivés) et « Demandes » (demandes d'information, cours d'essai, avis des membres, demandes de suppression de compte, livre d'or).
- Point rouge sur l'onglet Membres et sur le sous-onglet « Demandes » dès qu'une demande est nouvelle (même règle qu'avant : demande d'information non lue, livre d'or à approuver, suppression ou cours d'essai en attente).
- Aucun changement de données ni de règles Firestore.

## V10-063 — Veille : site hors ligne après 6 mois sans connexion admin

- Règle fixe d'Hélène : si ni Katia ni le super admin ne se sont connectés depuis 6 mois, le site est mis hors ligne sur GitHub (GitHub Pages désactivé, rien n'est supprimé). Alerte (ticket GitHub) à 5 mois.
- Chaque ouverture de l'administration écrit la date dans public/activite_admin (une date, rien d'autre, lisible par tous). Automate mensuel .github/workflows/veille-admin.yml + outils/veille_admin.py (5 cas testés, contre-épreuve faite).
- La désactivation demande un secret PAGES_TOKEN (jeton du compte Katia-cabots) ; sans lui, l'automate ouvre un ticket et passe au rouge.
- Règles Firestore : bloc public/activite_admin (5 tests ajoutés).

## V10-062 — Archivage automatique des membres inactifs

- Règle fixe d'Hélène : un membre (jamais Katia, le super admin ni le compte démo Hexelya) qui ne s'est pas connecté depuis 3 mois est archivé automatiquement à la prochaine ouverture de l'administration. Archivage seulement, aucune suppression.
- Dernière trace : la plus récente des dates connues (connexion, activité, inscription, réactivation). Une fiche sans aucune date n'est pas touchée.
- « Remettre actif » note la date de réactivation, pour que le membre ne soit pas réarchivé aussitôt.
- Test : outils/test_inactivite.mjs (12 cas, contre-épreuve faite). Règles Firestore inchangées.

## V10-061 — 25/12/2026 — Search Console : second compte propriétaire

- Ajout du fichier de validation Google `googleba32b5e5b6a34871.html` : le compte site.helene2406@gmail.com devient aussi propriétaire de la Search Console des Cabots (en plus de helene2406@gmail.com, fichier `googlefc7eedc1f91416d4.html`). Comme pour Lar'Allegria.
- Ne jamais supprimer ces deux fichiers : sinon le compte concerné perd l'accès.

## V10-060 — 25/12/2026 — Mots de passe : 10 caractères minimum

- Règle commune aux 3 sites (Cabots, Céline, Lar'Allegria) : tout mot de passe de compte fait au moins 10 caractères (avant : 6, et 8 pour le compte démo Hexelya).
- Contrôlé partout où un mot de passe est choisi : création de membre (une par une et en lot), mot de passe initial, changement par le membre, changement par l'admin, changement trimestriel, compte démo Hexelya. Textes d'aide mis à jour.
- Les mots de passe actuels plus courts restent valables pour se connecter ; la règle s'applique au prochain changement (changement trimestriel du 1er janvier).
- La phrase de passe des sauvegardes reste à 12 caractères minimum.

## V10-059 — 25/12/2026 — Convention : 15 jours pour signer, entrée en vigueur programmée

- Délai de lecture de 15 jours (article 12 de la convention V02.03) : après l'entrée en vigueur d'une version, Katia continue d'utiliser le site. Un bandeau en haut de l'admin affiche le décompte (jours, puis heures le dernier jour), la date limite, « Lire la convention » (Contenu du site > Convention d'utilisation) et « Signer » (fenêtre avec « Plus tard »).
- Après 15 jours sans signature : fenêtre de signature bloquante, avec « Me déconnecter » et « Exporter mes données ».
- Entrée en vigueur programmée : si le texte contient la ligne « Date d'entrée en vigueur : JJ/MM/AAAA à HH:MM (heure belge). », la version reste invisible pour Katia jusqu'à cette date. Le Super Admin la voit « programmée ». La date fait partie du texte, donc de son empreinte SHA-256. Règles Firestore inchangées.
- Testé (faux Firebase, 360 px et 1280 px) : version programmée invisible, 14 jours restants, dernières heures, délai dépassé (bloquant + export), version signée, vue Super Admin.

## V10-058 — 25/12/2026 — Vidéo : date de mise en ligne pour Google

- Search Console signalait 2 problèmes non critiques sur la vidéo de l'article « Éducation positive » : fuseau horaire manquant et valeur incorrecte pour `uploadDate`.
- `uploadDate` passe de « 2026-11-23 » à « 2026-11-23T08:00:00+01:00 » (date, heure et fuseau horaire). Seule vidéo du site.
- `outils/controle_site.py` vérifie désormais ce format sur toutes les vidéos.

## V10-057 — 24/12/2026 — Page Katia en mode Noël

- Photo de Katia au bonnet de Père Noël (fournie par Hélène, `assets/094-katia-noel.webp`, 1000×1000, 40 Ko) à la place du portrait habituel, entière (format carré) sur ordinateur et smartphone.
- Retour automatique au portrait habituel le 03/01/2027 à 23 h, heure belge, avec le même réglage que la bannière de fin d'année (`fetes-2027.js` / `fetes-2027.css`). Aucun saut d'image au chargement.

## V10-056 — 24/12/2026 — Référencement : contrôle complet

- Titres pour Google raccourcis sous 60 caractères : accueil, Activités, Partenaires, Contact, Katia. Descriptions sous 155 caractères : accueil, Activités, Blog. Partage (Open Graph, Twitter) mis à jour en même temps.
- Adresse canonique ajoutée sur CGV et Confidentialité.
- `outils/controle_site.py` : les limites 60/155 et l'adresse canonique sont désormais vérifiées sur toutes les pages indexées (plus seulement le blog). Une page trop longue bloque la publication.
- Vérifié sans changement : aucun titre ni description en double, un seul H1 par page, langue déclarée, 135 blocs de données structurées valides (fiche du club, articles, fil d'Ariane, FAQ, vidéo), toutes les images ont un texte alternatif, pages privées en « noindex » et hors sitemap, articles futurs absents du sitemap.

## V10-055 — 24/12/2026 — Allègement

- « Photo d'illustration » retiré sous les 5 images de la page Activités et sous l'image de l'article de la Saint-Valentin : la mention est déjà écrite sur la photo, bien lisible sur smartphone.
- Espace de Katia : la bannière fine « Objectif du jour » est supprimée (ne servait plus), avec ses 4 images (088-banniere-objectif-du-jour-admin…). Les bannières des jours spéciaux, déjà désactivées, restent dans le code.

## V10-054 — 23/12/2026 — Accès Hexelya (connexion Google du Super Admin)

- Lien discret « Accès Hexelya » sous le bouton de connexion. Première fois : saisir l'identifiant HeleneL et son mot de passe, puis toucher « Accès Hexelya » pour lier le compte Google. Ensuite, le lien seul suffit.
- Le compte HeleneL et son mot de passe restent en place : accès de secours, avec le changement trimestriel. Pendant une connexion Google, la fenêtre de changement trimestriel ne s'ouvre pas.
- Règles : une connexion Google ne compte que pour le compte HeleneL ; tout autre compte Google est traité comme non connecté. Un compte Google non lié est supprimé tout de suite.

## V10-053 — 23/12/2026 — Bannière de fin d'année

- Bannière « Joyeux Noël et bonne année 2027 » (image fournie par Hélène) sur l'accueil, sous le menu, et en haut de la page de connexion des membres. Image entière sur ordinateur, partie texte sur téléphone et dans la carte de connexion (WebP). Retrait automatique le 03/01/2027 à 23 h, heure belge (assets/fetes-2027.js).

## V10-052 — 23/12/2026 — Retour au site de base

- Règle en dur : logo HL (lien vers hexelya.web.app) sur toutes les pages publiques ; contrôle automatique à chaque publication (croix rouge sur GitHub si une page publique n'a pas le logo). Logo ajouté sur la page Connexion.
- Retour au site de base : habillage de Noël retiré (couleurs, guirlande, neige, boules, carte de vœux, chapeaux). Les fichiers noel.js, noel.css et chapeau-noel.svg sont supprimés.

## V10-051 — 23/12/2026 — Vœux de Noël et chapeau de Père Noël

- Carte de vœux sous le menu de l'accueil (visible jusqu'au 03/01/2027 23 h) avec guirlande lumineuse, boules et cadeaux dessinés ; chapeau de Père Noël sur le logo ; sapin flottant retiré.
- Message : Katia, Olga, Cookie et Pistache souhaitent de belles fêtes et une belle année 2027 ; bouton « Voir les activités ».

## V10-050 — 23/12/2026 — Noël renforcé

- Noël renforcé : guirlande lumineuse qui clignote, sapin illuminé avec étoile, boules qui se balancent, plus de neige. Sapin et boules sur grand écran seulement (dans les marges, rien ne cache le texte ni les boutons) ; sur téléphone : guirlande, neige et couleurs. Arrêt automatique le 03/01/2027 à 23 h.

## V10-049 — 23/12/2026 — Habillage de Noël jusqu'au 03/01/2027 à 23 h

- `assets/noel.js` et `assets/noel.css` sur toutes les pages : couleurs de Noël (rouge, vert sapin, or), guirlande fine en haut de l'écran, neige légère dessinée en CSS.
- Arrêt automatique le dimanche 3 janvier 2027 à 23 h, heure belge, sans nouvelle publication. Pas de neige si l'appareil demande moins d'animations.
- Tests : 320, 375 et 1280 px sans débordement ni erreur ; après la date de fin, couleurs d'origine et aucun flocon.

## V10-048 — 23/12/2026 — Blog public : filtres au-dessus de la liste

- Admin et Super Admin, onglet Blog > Blog public : recherche dans le titre (sans tenir compte des accents), filtre par statut (non planifiés = brouillons, programmés, en ligne) et par mois de parution, bouton « Effacer les filtres ».
- Compteur : articles affichés et total par statut. Le filtre reste en place quand la liste se recharge après une modification.
- Tests : filtres, rechargement, texte piégé échappé, 360 et 1280 px sans erreur.

## V10-047 — 23/12/2026 — Admin : Statistiques et Maintenance réorganisés

- « Statistiques » quitte la barre de tuiles et devient un sous-onglet de « Contenu du site », visible uniquement par le Super Admin (jamais par Katia).
- « Maintenance » (Super Admin) regroupe 4 sous-onglets : MDP (ouvert par défaut ; ancien onglet « Mots de passe »), Maintenance (outils techniques, compte démo Hexelya…), Sauvegarde (sauvegarde chiffrée et vérification), Publication (texte Google Business de la semaine).
- Les bandeaux « Faire la sauvegarde » et « Voir le texte » ouvrent directement le bon sous-onglet.
- Super Admin : 14 tuiles au lieu de 16. Tests : Super Admin et Admin, 1280 et 375 px, sans erreur.

## V10-046 — 23/12/2026 — Onglets de rubrique dans le prolongement du menu (choix A)

- La bande crème avec pastilles est remplacée par des liens soulignés, dans le bleu du menu : onglet actif en blanc souligné ocre, survol avec demi-trait animé.
- Rubriques : Le club / Katia / Livre d'or / Partenaires et Activités / Tarifs.
- Tests : 6 pages, 1280 et 360 px, onglets sur une ligne, aucun débordement, aucune erreur.

## V10-045 — 23/12/2026 — Compteur de pages sans cookie et onglet Statistiques

- Chaque page publique ajoute +1 au compteur du jour (collection `stats_vues`, documents `AAAA-MM-JJ__cle`, champs `n`, `jour`, `cle`). À l'arrivée, +1 aussi pour la provenance (Google, autre moteur, Facebook, Instagram, autre site, accès direct).
- Aucun cookie, aucun stockage sur l'appareil, ni IP ni identifiant : pas de bandeau de consentement. Code en fin de `assets/nav.js` (appel REST Firestore, sans charger Firebase).
- Pages non comptées : admin, espace membre, connexion. Pas de comptage en local.
- Règles : un visiteur peut seulement ajouter +1 ; lecture réservée au super admin (HeleneL).
- Lecture : admin > onglet Statistiques (visible par le super admin seul), sur 7, 30 ou 90 jours. Rapport mensuel le 5 du mois.

## V10-044 — 23/12/2026 — Plus de « saut » des textes (Activités, Accueil, Le club, Katia)

- Avant : ces pages montraient d'abord les textes d'origine et toutes les cartes d'activités, puis, quand Firebase répondait, les textes modifiés par Katia et les cartes masquées disparaissaient.
- `assets/contenu-anticipe.js` (chargé dans <head>) : masque les textes modifiables et les cartes d'activités (la place est gardée), applique dès la lecture de la page la dernière version connue (copie gardée dans le navigateur, uniquement des textes publics), puis montre. Sécurité : tout est montré au plus tard après 1,5 s.
- `assets/contenu-dynamique.js` : applique la version Firebase, met la copie à jour, renumérote les cartes.
- Règle d'Hélène, en dur sur tous ses sites : jamais d'affichage provisoire qui change sous les yeux du visiteur.
- Tests (affichage image par image) : 2e visite, bonne version visible en 0,06 à 0,1 s ; 1re visite avec Firebase à 1 s, zones masquées puis bonne version, sans étape intermédiaire. 4 pages, 375 et 1280 px, sans erreur ni débordement.

## V10-043 — 23/12/2026 — Page Blog : plus de liste « brute » au chargement

- Avant : la page Blog montrait quelques secondes la liste de secours (simples liens) en attendant Firebase, puis les cartes.
- Maintenant : `blog-programme.js` affiche les cartes tout de suite à partir du programme du code ; `blog-public.js` ne redessine la liste après Firebase que si un titre, une date, un résumé ou un article change (empreinte comparée).
- La liste de liens reste dans la page pour les navigateurs sans JavaScript et pour Google.
- Tests : Firebase ralenti de 3 s, cartes présentes après 0,3 s, aucune liste brute ; tests du blog 47/47.

## V10-042 — 23/12/2026 — Menu sur une seule ligne sur ordinateur

- Menu principal : 6 liens (Accueil, Le club, Activités et tarifs, Blog, Nous contacter, Connexion), sur une seule ligne dès 1001 px de large (vérifié à 1024, 1100, 1280, 1366 et 1920 px). En dessous de 1000 px, menu hamburger (avant : 2 lignes entre 701 et 1000 px).
- « Livre d'or » et « Partenaires » rejoignent le groupe « Le club » : barre d'onglets Le club / Katia / Livre d'or / Partenaires sur ces 4 pages. Pages et adresses inchangées.
- Carte de l'accueil « Le club » : mentionne Katia, le livre d'or et les partenaires.

## V10-041 — 23/12/2026 — Menu allégé

- Menu principal de toutes les pages publiques : 10 boutons → 8. « Le Club » + « Katia » deviennent « Le club et Katia » (club.html) ; « Activités » + « Tarifs » deviennent « Activités et tarifs » (activites.html). Le bouton reste allumé sur les deux pages du groupe.
- Les 4 pages restent séparées (référencement Google et liens existants conservés) ; une petite barre d'onglets en haut de ces pages permet de passer de l'une à l'autre (Le club / Katia, Activités / Tarifs).
- Accueil : les cartes « Le Club » et « Katia » fusionnées ; carte « Activités et tarifs ». 3 cartes au lieu de 4.
- Pied de page inchangé (plan complet du site).
- Tests : ordinateur et smartphone, menu ouvert, aucun débordement.

## V10-040 — 23/12/2026 — Programme 2027 complet (une parution chaque semaine)

- 4 articles écrits pour combler novembre (demande d'Hélène, même style que les autres) :
  - 08/11 : « Promenades à la nuit tombée : sécurité et sérénité » (annoncé à la fin de l'article jalousie) ;
  - 15/11 : « Mon chien grogne : faut-il le gronder ? » ;
  - 22/11 : « Préparer votre chien aux visites chez le vétérinaire » ;
  - 29/11 : « Pourquoi votre chien mâchonne tout dans la maison » (annonce Saint-Nicolas).
- Contrôle : chaque semaine de 2027 a désormais un article (du 04/01 au 27/12), programme prolongé jusqu'au 03/01/2028.
- Tests : 4 articles cachés la veille, visibles le jour même, 360 px sans débordement (8/8).

## V10-039 — 23/12/2026 — Titres des articles des fêtes choisis par Hélène

- 06/12 « Saint-Nicolas et votre chien : les précautions à prendre » ; 13/12 « Chien et neige : comment protéger ses pattes en hiver ? » ; 20/12 « Noël avec votre chien : les dangers à éviter » ; 27/12 « Nouvel An : comment rassurer votre chien pendant la fête ? » ; 03/01/2028 « Éducation canine : 5 bonnes résolutions pour 2028 ». Tous sous 60 caractères. Changés dans la page (titre Google, titre visible, partage, données structurées) et dans le programme.

## V10-038 — 23/12/2026 — Articles des fêtes de fin d'année 2027

- 5 articles aux dates prévues (lundis libres) : 06/12 Saint-Nicolas ; 13/12 neige et verglas ; 20/12 Noël ; 27/12 Nouvel An ; 03/01/2028 bonnes résolutions.
- Trou dans le programme : rien entre le 01/11 (jalousie) et le 06/12. Les articles 41 à 45 (dont celui sur l'obscurité, annoncé à la fin de l'article jalousie) restent à fournir.
- Passe anti-tics : également, particulièrement, davantage, constitue et « découvrez » retirés.
- Tests : 5 articles cachés la veille, visibles le jour même, 360 px sans débordement (10/10).

## V10-037 — 23/12/2026 — Articles de la rentrée à la Toussaint 2027

- 10 articles : 23/08 rentrée ; 06/09 écoute à l'extérieur (distractions) ; 13/09 attention permanente ; 20/09 refus d'avancer ; 27/09 jeux de balle ; 04/10 accepter les soins ; 11/10 mange tout en promenade ; 18/10 promenades d'automne ; 25/10 Halloween ; 01/11 jalousie.
- Rentrée au 23/08 (avant la reprise scolaire) : l'article vélos passe du 23/08 au 30/08. Halloween avancé au 25/10 (avant le 31/10), jalousie après. Annonces de fin réalignées (visiteurs → rentrée → vélos → distractions ; automne → Halloween → jalousie → obscurité).
- Adresse sans accent : blog-chien-obeissance-distractions.
- Passe anti-tics : également, particulièrement, davantage, véritable, constitue, compagnon, « découvrez » retirés ; chute de l'article balle revue.
- Tests : 11 articles cachés la veille, visibles le jour même, 360 px sans débordement (22/22).

## V10-036 — 23/12/2026 — Articles de juillet-août 2027

- 5 articles :
  - 19/07 : « Feux d'artifice : aider votre chien à surmonter sa peur » (avant la fête nationale du 21/07) ;
  - 02/08 : « Pourquoi votre chien a-t-il si peur des orages ? » ;
  - 09/08 : « Mon chien protège ses jouets : comment réagir ? » ;
  - 16/08 : « Mon chien saute sur les visiteurs : que faire ? » ;
  - 23/08 : « Pourquoi votre chien poursuit les vélos et les joggeurs ».
- L'article sur la terrasse passe du 19/07 au 26/07 pour laisser la place aux feux d'artifice avant le 21/07. Annonces de fin réalignées : enfants (12/07) → feux d'artifice ; feux → terrasse ; terrasse → orages.
- Passe anti-tics : « également » (16), « particulièrement » (11), « davantage » (5), « véritable » (2) et « compagnon » retirés.
- Tests : chaque article caché la veille, visible le jour même, 360 px sans débordement (12/12).

## V10-035 — 23/12/2026 — Point rouge « nouvel article » pour les membres

- Espace membre : le point rouge de l'onglet Blog s'allume aussi quand un article du blog public est paru depuis la dernière visite de l'onglet (avant : seulement les infos membres). Sources : articles publiés dans l'éditeur (Firebase) et pages programmées pas encore importées ; un article retiré n'est jamais signalé. Premier passage d'un membre : seulement les 14 derniers jours.
- Le point rouge pulse doucement (désactivé si l'appareil demande moins d'animations).
- Encart « Nouveau » en haut de l'onglet Blog : titre, résumé, bouton « Lire l'article », et la liste des autres articles parus depuis la dernière visite.
- Aucune nouvelle donnée personnelle : on réutilise la date `dernierBlogVu` déjà enregistrée sur la fiche du membre.
- Tests : 360 px et 1280 px, point allumé si article plus récent, éteint sinon.

## V10-034 — 23/12/2026 — Articles de juin-juillet 2027

- 5 articles, décalés d'une semaine (le 14/06 était déjà pris par les jeux de flair) :
  - 21/06 : « Mon chien aboie au moindre bruit : que faire ? » ;
  - 28/06 : « Baignade avec votre chien : plaisir et sécurité » ;
  - 05/07 : « Partir en vacances avec son chien : réussir le trajet » ;
  - 12/07 : « Enfants et chiens : des vacances heureuses ensemble » ;
  - 19/07 : « Emmener son chien en terrasse sans stress ».
- Passe anti-tics (« également », « particulièrement », « davantage » retirés), intertitres rétablis, liens internes ajoutés (articles existants, activités, contact).
- Dernière annonce : le 19/07 tombe deux jours avant la fête nationale ; au lieu d'annoncer un article qui paraîtrait après le 21/07, la fin renvoie vers l'article existant sur les feux d'artifice.
- Tests : chaque article caché la veille, visible le jour même, 360 px sans débordement (10/10).

## V10-033 — 22/12/2026 — Une semaine différente pour chaque ancien article

- Les 8 articles d'origine datés du même jour (15/11/2026) reçoivent chacun un lundi différent, comme s'ils étaient parus une semaine après l'autre : 26/10 importance de l'éducation, 02/11 éducation positive, 09/11 vie de famille, 16/11 socialiser son chiot, 23/11 tirer en laisse, 30/11 aboiements, 07/12 chien qui a peur, 14/12 cours individuel. Modifié dans `assets/blog-programme.js` et dans les données structurées des pages.
- Éditeur du blog public : bandeau « Mettre les dates à jour » (Admin et Super Admin) quand la date d'un article d'origine dans l'éditeur ne correspond plus à celle du site. Un clic réaligne ; rien ne change sans ce clic. Les nouveaux articles écrits dans l'admin ne sont jamais touchés.

## V10-032 — 22/12/2026 — Articles de mai-juin 2027

- 5 articles (rédigés avec le prompt du club, passe anti-tics : « particulièrement » 16 fois, « également » 14, « davantage » 9 retirés ; descriptions sans « Apprenez / Comprenez / Initiez » ; dates décalées d'une semaine, le 10/05 étant déjà pris) :
  - 17/05 : « Pourquoi votre chien adore se rouler dans la boue » ;
  - 24/05 : « L'adolescence du chien : où est passé mon adorable chiot ? » ;
  - 31/05 : « Apprendre à votre chien à rester seul sereinement » ;
  - 07/06 : « Premières chaleurs : comment protéger votre chien ? » ;
  - 14/06 : « Jeux de flair : votre chien a un talent caché ».
- Créés avec `outils/ajouter_articles.py` ; chaque article caché la veille et visible le jour même (horloge simulée), 360 px sans débordement.

## V10-031 — 22/12/2026 — Alerte de fin d'articles aussi pour l'Admin

- Le bandeau « plus que N articles programmés » s'affiche maintenant pour l'Admin (Katia) ET le Super Admin (choix d'Hélène : ne pas tout gérer seule). Testé à 375 px, sans débordement.

## V10-030 — 22/12/2026 — Articles d'avril-mai, alerte de fin de stock

- **5 nouveaux articles** (rédigés par l'autre IA avec le prompt `docs/PROMPT-REDACTION-ARTICLES.md`, légère passe anti-tics : « également », « davantage », « progressivement », « Apprenez à » réduits ; dates décalées d'une semaine car le 05/04 était déjà pris) :
  - 12/04 : « Éducation canine : toute la famille doit jouer le jeu » ;
  - 19/04 : « Pourquoi mon chien creuse-t-il des trous au jardin ? » ;
  - 26/04 : « Rencontres entre chiens : faut-il toujours dire bonjour ? » ;
  - 03/05 : « Comment apprendre à votre chien à attendre calmement ? » ;
  - 10/05 : « Promener son chien sans se faire emmener en traction ».
  Créés avec `outils/ajouter_articles.py`.
- **Liste du blog** : les articles ajoutés dans le code mais pas encore importés dans l'éditeur s'affichent aussi (avant, seuls ceux de Firebase apparaissaient une fois l'import fait) ; un article retiré dans l'admin n'est jamais repris.
- **Alerte « bientôt plus d'articles »** (règle d'Hélène pour tous ses sites) : bandeau pour le Super Admin quand le dernier article programmé paraît dans moins de 4 semaines, ou qu'il n'y en a plus. Testé à plusieurs dates (horloge simulée) ; jamais affiché à l'Admin.
- Tests : 47 contrôles du blog public au vert.

## V10-029 — 22/12/2026 — 5 articles de mars 2027

- Textes fournis par Hélène, réécrits avec sa skill « réécriture sans motifs d'IA » (mêmes sujets, même humour, conseils concrets ajoutés, 2 à 3 liens internes par article), un article par semaine :
  - lundi 08/03 : « Reprendre les activités avec son chien au printemps » ;
  - lundi 15/03 : « Éduquer son chiot : les bonnes habitudes dès le début » ;
  - lundi 22/03 : « Printemps et chien : les dangers à ne pas sous-estimer » ;
  - dimanche 28/03 : « Pâques avec son chien : une fête sans mauvaise surprise » (jour de Pâques 2027) ;
  - lundi 05/04 : « Comprendre son chien : quand son corps nous parle ».
- Ordre et annonces de fin d'article adaptés au rythme hebdomadaire (le langage du corps passe après Pâques). Pas d'image (à ajouter dans l'éditeur).
- Tests : les 10 articles de février-mars cachés la veille et visibles le jour même, aucun débordement à 360 px.

## V10-028 — 22/12/2026 — Articles de février réécrits sans tics d'IA

- Les 5 articles de février 2027 sont réécrits avec la skill d'Hélène « réécriture sans motifs d'IA » : mêmes sujets, même humour, mêmes dates. Retirés : « constitue », « il ne s'agit pas de… », énumérations par trois systématiques, paragraphes d'une phrase en rafale, morales de fin de paragraphe, « votre compagnon » répété. Ajoutés : conseils concrets (durées de séance, rappel en 5 étapes, règles d'or, sel de déneigement, xylitol, test de la caresse, aménagements pour chien âgé) et 3 à 5 liens internes par article (cours, cours d'essai offert, contact, articles liés). Descriptions Google réécrites (sans « Découvrez »), 155 caractères maximum.

## V10-027 — 22/12/2026 — 5 articles de février 2027, limites Google en dur

- **5 nouveaux articles du blog public** (textes fournis par Hélène, repris tels quels) :
  - lundi 01/02/2027 : « Mon chien s'ennuie en hiver : comment l'occuper ? » (`blog-occuper-chien-hiver.html`) ;
  - lundi 08/02/2027 : « Carnaval : et si on laissait notre chien tranquille ? » (`blog-carnaval-bien-etre-chien.html`, la veille du Mardi gras) ;
  - dimanche 14/02/2027 : « Saint-Valentin : mon chien, cet amour inconditionnel » (`blog-saint-valentin-amour-chien.html`, le jour même ; remplace la page provisoire de V10-026) ;
  - lundi 22/02/2027 : « Pourquoi mon chien ne revient-il pas quand je l'appelle ? » (`blog-apprendre-rappel-chien.html`) ;
  - lundi 01/03/2027 : « Mon chien vieillit, mais notre histoire continue » (`blog-accompagner-chien-senior.html`).
  Titres pour Google et descriptions repris des métadonnées fournies. Seul changement aux textes : « Dimanche prochain » devient « La semaine prochaine » dans deux annonces (les articles paraissent le lundi). Pas d'image, sauf la Saint-Valentin (illustration du site, « Photo d'illustration ») ; les photos s'ajoutent dans l'éditeur du blog public.
- **Limites Google en dur** (règle d'Hélène) : titre pour Google 60 caractères maximum, description 155 maximum, dans l'éditeur (nouveau champ « Titre pour Google », compteurs), dans les règles Firestore (`titreSeo`, `resume`) et dans le contrôle automatique des pages `blog-*.html`. Les 8 titres d'articles de plus de 60 caractères sont raccourcis (« | Cabots de Fernelmont » devient « | Andenne »).
- Tests : chaque article est caché la veille et visible le jour même (horloge simulée), aucun débordement à 360 px ; 47 contrôles du blog public toujours au vert.

## V10-026 — 22/12/2026 — Article « Saint-Valentin : mon chien, cet amour inconditionnel »

- Nouvel article du blog public, texte fourni par Hélène, programmé le **lundi 8 février 2027** (dernier lundi avant la Saint-Valentin, rythme d'un article par semaine). Page `blog-saint-valentin-chien-amour.html` (données structurées Article et fil d'Ariane, image d'illustration du site 093 avec la mention « Photo d'illustration », « À lire aussi » : signaux de stress, vie de famille, éducation positive, importance de l'éducation). Ajouté à la liste `assets/blog-programme.js` : il s'importera dans l'éditeur du blog public avec les 14 autres (bouton « Importer les articles »).
- Seul changement au texte : « Dimanche prochain » devient « La semaine prochaine » (les articles paraissent le lundi).
- Tests : redirigé vers le blog avant le 08/02/2027, affiché à partir de cette date (horloge simulée), aucun débordement à 360 px.

## V10-025 — 22/12/2026 — Blog public modifiable dans l'admin (deux sous-onglets)

- **Onglet Blog de l'admin (Admin ET Super Admin) : deux sous-onglets** (règle d'Hélène pour tous ses sites) :
  - « Infos membres » : l'ancien blog réservé aux membres connectés (inchangé) ;
  - « Blog public » : les articles visibles sans connexion, que l'Admin et le Super Admin peuvent ajouter, modifier (titre, résumé, date de parution, image, texte), voir en aperçu, retirer du site, remettre en ligne et supprimer.
- Articles rangés dans Firebase (collection `blog_public`, une fiche par article). Les 14 articles d'origine s'importent une fois avec le bouton « Importer les articles » (texte, titres, listes, gras, liens, image et vidéo repris fidèlement, contrôlé article par article) ; leur page `blog-xxx.html` garde son adresse et affiche ensuite le texte de Firebase. Un article d'origine ne peut pas être effacé, seulement retiré du site (sa page renvoie alors vers le blog). Les nouveaux articles ont une page `article.html?a=adresse`.
- Mise en forme simple, sans HTML (`assets/blog-rendu.js`) : `##` titre, `-` liste, `**gras**`, `[lien](adresse)`, `[[image …]]`, `[[video …]]`. Tout est échappé : aucun HTML ni script tapé n'est exécuté (test `outils/test_blog_rendu.mjs`, 10 contrôles).
- Règles Firestore `blog_public` : lecture publique des articles publiés ou retirés, brouillons réservés à l'Admin et au Super Admin, écriture Admin et Super Admin avec contrôle des champs, effacement seulement pour les nouveaux articles.
- Page Blog, « À lire aussi », publication Google Business de la semaine et sauvegarde complète tiennent compte des articles de Firebase. Liste de secours (`assets/blog-programme.js`) si Firebase ne répond pas.
- Sitemap : l'automate passe à **chaque jour** (au lieu du lundi) et lit Firebase : il ajoute les articles parus et enlève les articles retirés.
- Tests : 47 contrôles (liste, pages d'origine et nouvelles, article programmé, brouillon, retiré, inexistant, import, création, modification, retrait, suppression, en Admin et en Super Admin), aucun débordement à 320 px, aucune erreur.

## V10-024 — 22/12/2026 — Effets 3D, micro-animations, vouvoiement partout

- **Effets 3D** (`assets/effets.js` + bloc V10-024 de `assets/style.css`, 26 pages publiques) : les cartes (accueil, activités, blog, tarifs, partenaires, contact, avis) s'inclinent vers la souris avec un reflet de lumière (6° au plus) ; titres et cartes apparaissent au défilement en montant et en se redressant, les uns après les autres ; dans le bandeau du haut, la piste de pattes et le titre bougent légèrement avec la souris (effet de profondeur).
- **Micro-animations** : la pastille d'icône des cartes de l'accueil fait un tour sur elle-même au survol ; le logo remue comme une queue de chien au survol.
- Pas de relief au doigt (téléphone) : seulement l'apparition au défilement. Rien du tout si le visiteur a demandé moins d'animations.
- **Vouvoiement partout** (règle d'Hélène) : tous les textes de l'admin, de l'espace membre et de l'aide à l'invitation passent du « tu » au « vous » (une trentaine de messages, alertes et consignes). Seule exception voulue : la phrase citée entre guillemets dans le résumé d'un article du blog (« Si tu le rassures… »).
- Tests : aucune erreur ni blocage sur 30 pages, aucun contenu resté caché après défilement, aucun débordement sur téléphone (320 px).

## V10-023 — 22/12/2026 — Pattes qui « marchent »

- Dans le bandeau du haut des 26 pages, les 9 empreintes s'allument une par une (toutes les 0,45 s, avec un léger rebond), restent visibles puis s'effacent ; la marche recommence (cycle de 6,3 s). `assets/pattes.js` + bloc V10-023 de `assets/style.css`. Piste fixe si le visiteur a demandé moins d'animations, ou sans JavaScript.
- Validé par Hélène sur aperçu animé.

## V10-022 — 22/12/2026 — Plus aucun script dans les pages, sur tout le site

- Les 171 boutons fabriqués par `app-admin.js` (144) et `app-membre.js` (27) n'utilisent plus `onclick`/`onchange`/`oninput` mais `data-on-click`/`data-on-change`/`data-on-input`, lus par `assets/actions-securisees.js`. Ce lecteur n'utilise jamais `eval` : il n'accepte que `window.fonction(arguments simples)`, `document.getElementById('…').remove()` et `event.stopPropagation()`, uniquement pour les fonctions écrites par le site (jamais eval, fetch, alert, setTimeout, Function, ni aucune fonction du navigateur). Une instruction refusée n'exécute rien, même en partie.
- **La règle de sécurité (CSP) n'accepte plus aucun script écrit dans la page sur les 29 pages**, admin et espace membre compris.
- Contrôle automatique étendu (`outils/controle_site.py`) : refuse tout `onclick`/`on…=`, tout script écrit dans une page et toute CSP qui accepterait encore `'unsafe-inline'` pour les scripts. Contre-épreuve faite. Test `outils/test_actions.mjs` (14 contrôles) lancé aussi à chaque publication.
- Tests : toutes les instructions présentes dans l'admin (Super Admin et Admin) et l'espace membre analysées sans refus (53 + 5 formes) ; boutons réellement cliqués (groupes, services, partenaires : fenêtre ouverte puis fermée) ; aucune erreur de sécurité.

## V10-021 — 22/12/2026 — Scripts sortis des pages, publication Google Business

- **Sécurité des pages renforcée** : tous les scripts écrits dans les pages sont sortis dans des fichiers (`assets/nav.js`, `assets/blog-a-lire.js`, `assets/blog-proteger.js`, `assets/blog-liste.js`, `assets/page-*.js`). Sur les 27 pages publiques, la règle de sécurité (CSP) n'accepte plus aucun script écrit dans la page (`'unsafe-inline'` retiré de `script-src`). Les clics des partenaires passent par un écouteur (plus de `onclick`).
- Limite restante : `admin.html` et `espace-membre.html` gardent `'unsafe-inline'`, car `app-admin.js` (144) et `app-membre.js` (27) fabriquent encore des boutons avec `onclick`. À traiter dans un chantier dédié.
- **Publication Google Business de la semaine** (Super Admin, onglet Maintenance ; `assets/google-business.js`) : texte prêt à coller, tiré du dernier article paru du blog (titre, résumé, lien, rappel du cours d'essai offert), bouton « Copier », lien vers Google Business, bouton « C'est publié » (`parametres/googleBusiness`). Bandeau de rappel tant que l'article du jour n'est pas publié sur la fiche.
- Contraste : boutons terracotta et bulles de discussion en texte blanc.
- Tests : 32 pages sans erreur ni blocage (copie locale), menu du téléphone, dépli des partenaires, liste du blog, panneau Google Business.

## V10-020 — 22/12/2026 — Couleurs chaudes, images WebP, sauvegarde chiffrée

- **Palette chaude** validée par Hélène : bleu nuit (ancre), terracotta #B9552E (boutons, liens, onglet actif ; texte blanc lisible), ocre miel #D9A441 (pattes, étoiles, petits titres sur fond bleu), vert sauge #6B8F71 (sous-titres, pastilles d'icônes), fond crème #FAF6EE, texte brun-noir #2A2420. Variables dans `assets/style.css` (bloc V10-020). Flyer PDF et e-mail d'invitation alignés.
- **Images en WebP** (règle « en dur ») : 103 images converties (15,9 Mo → 11,2 Mo), toutes les références du code passent en .webp. Les originaux restent dans le dépôt (au cas où une adresse serait enregistrée dans la base). Restent en PNG : favicons, icône Apple, logo 083 (réseaux sociaux, PDF, notifications).
- **Contrôle automatique à chaque publication** (`outils/controle_site.py` + `.github/workflows/controle-site.yml`) : refuse toute image JPG/PNG ajoutée au code (hors exceptions), toute image citée mais absente, toute page sans règle de sécurité ; lance aussi le test de la sauvegarde. Contre-épreuve faite (une image .jpg ajoutée → échec).
- **Sauvegarde complète chiffrée et restauration** (Super Admin, onglet Maintenance ; `assets/sauvegarde.js`, `assets/sauvegarde-coeur.js`) : toutes les collections et sous-collections (sauf `mots_de_passe`), fichier `.cabots` chiffré AES-GCM 256 bits (clé PBKDF2-SHA-256, 600 000 tours, phrase de passe de 12 caractères min., jamais envoyée). « Vérifier » ouvre le fichier et compare avec la base sans rien modifier (test de restauration mensuel) ; « Recréer les éléments disparus » ne fait que des créations, jamais d'écrasement. Le bandeau de rappel mensuel suit désormais la sauvegarde complète. Tests : `outils/test_sauvegarde.mjs` (9 contrôles, contre-épreuve faite) + parcours complet dans la page admin (copie locale).
- **Règles Firestore** : bloc « RESTAURATION » (création seule, Super Admin seul, jamais `mots_de_passe`).
- Images absentes depuis avant cette version, signalées : `anniv-25mars-gaufres-admin.jpg`, `anniv-31juillet-weshflemme-admin.jpg` (bannières à fournir).

## V10-019 — 22/12/2026 — Nouveau numéro pour vider le cache

- L'habillage plus chaleureux et la page 404 corrigée (décrits en V10-018) ont été publiés après la première mise en ligne de V10-018 : les navigateurs gardaient l'ancienne feuille de style. Nouveau numéro de version pour forcer le rechargement.

## V10-018 — 22/12/2026 — Page 404 et règles de sécurité du navigateur

- **Page 404** avec une pointe d'humour belge (règle d'Hélène pour tous ses sites) : « Cette page a filé sans sa laisse », lien pour signaler un lien cassé. Toujours en `noindex`.
- **Règles de sécurité du navigateur (CSP)** dans les 29 pages (balise `<meta http-equiv="Content-Security-Policy">`, GitHub Pages ne permettant pas d'en-têtes) : scripts limités au site, à Firebase et à reCAPTCHA ; connexions limitées au site, aux services Google (Firebase, App Check) et à Open-Meteo ; cadres limités à reCAPTCHA, Google Maps, YouTube et au domaine Firebase ; polices du site uniquement ; aucun plugin (`object-src 'none'`) ; formulaires vers le site seulement ; `base-uri 'self'` ; passage forcé en https.
- Limite connue : `'unsafe-inline'` reste nécessaire pour les scripts, car le site utilise encore des scripts dans les pages et des `onclick`. Le retirer demanderait de déplacer ce code dans des fichiers .js (chantier possible plus tard).
- **Habillage plus chaleureux** (même charte bleu nuit + laiton) : coins plus ronds (12 px), boutons en forme de pilule, fond légèrement crème, bandeaux du haut arrondis en bas avec une piste de pattes dessinée en laiton, petite patte devant les sous-titres, pastilles d'icônes sur les 4 cartes de l'accueil, liseré laiton au survol des cartes, avis avec étoiles en or, motif de pattes très discret dans le pied de page. Toujours sans émoji ni photo sur l'accueil. Testé à 320, 375 et 1280 px : aucun débordement.
- **Page 404** : ajout des polices du site et d'une adresse de base (`<base>`), pour que la page s'affiche bien même sur une adresse inexistante à plusieurs niveaux ; bouton « Voir le blog » lisible sur fond clair.
- **Sitemap automatique du blog** : chaque lundi à 6 h, GitHub Actions (gratuit) lance `outils/maj_sitemap.py`, qui ajoute à `sitemap.xml` les articles dont la date de parution est passée (date de parution = `lastmod`). Lancement manuel possible dans l'onglet Actions. Testé avec une date simulée au 12/01/2027 : 3 articles ajoutés.
- Test : aucune violation sur les 29 pages et les espaces admin et membre (copie locale), puis contrôle sur le site en ligne.

## V10-017 — 22/12/2026 — Les 5 cartes de la page Activités illustrées

- Trois nouvelles images fournies par Hélène (créées par IA, mention « Photo d'illustration » incrustée et en légende) : **Socialisation** (`091-illustration-socialisation.jpg`, deux chiens en laisse qui se reniflent), **Confiance au chien** (`092-illustration-confiance.jpg`, chien craintif qui approche une main tendue), **Rapport chien-maître** (`093-illustration-rapport-chien-maitre.jpg`, chien assis qui regarde son maître, personne non reconnaissable). 900×675, métadonnées retirées.

## V10-016 — 22/12/2026 — Illustrations de la page Activités

- Deux images fournies par Hélène (créées par IA, chiens seuls, mention « Photos d'illustration » incrustée) en haut des cartes **Obéissance** (`assets/089-illustration-obeissance.jpg`) et **Agility** (`assets/090-illustration-agility.jpg`), 900×675, environ 120 Ko chacune, métadonnées retirées à l'enregistrement.
- Mention « Photo d'illustration » ajoutée aussi en texte sous chaque image (lisible même quand l'image est petite). Règle : toute image créée par IA porte cette mention.
- Texte alternatif descriptif sur chaque image. Pas d'image sur l'accueil (choix d'Hélène).

## V10-015 — 22/12/2026 — Corrections de l'audit minimum

- **Compte démo « Hexelya »** : le mot de passe n'est plus écrit dans le code public. Maintenance > Compte de démonstration : le Super Admin tape le mot de passe (8 caractères minimum) avant de créer le compte. L'ancien mot de passe reste lisible dans l'historique du dépôt public : à changer.
- **Export Excel** : SheetJS 0.18.5 (failles connues, version corrigée absente de npm) est retiré. Remplacé par `assets/vendor/export-xlsx-hla.js`, petit écrivain .xlsx écrit pour le site (aucune dépendance, écriture seule, mêmes appels `XLSX.utils.json_to_sheet / book_new / book_append_sheet`, `XLSX.writeFile`, largeurs `!cols`). Fichier testé : ouvert sans erreur par openpyxl, accents, caractères spéciaux, colonnes en plus, noms de feuilles en double ou interdits.
- **Polices** : plus aucun appel à Google Fonts (l'adresse IP des visiteurs n'est plus envoyée à Google pour les polices). Fraunces, Source Sans 3 et Great Vibes sont hébergées dans `assets/fonts/` (woff2 @fontsource, licence OFL), déclarées dans `assets/fonts/polices.css`, chargé par les 28 pages. Page Confidentialité mise à jour (Google Fonts retiré des sous-traitants).
- Règles Firestore inchangées (restent en V10-014).

## V10-014 — 22/12/2026 — Décisions d'Hélène et de Katia

- Fiche d'essai : champs obligatoires réduits à ceux choisis par Hélène et Katia : nom et prénom, téléphone, e-mail ; pour le chien : race, stérilisé ou non, mâle ou femelle, date de naissance. Le bandeau du membre en essai et la liste « Membres en essai » de l'admin suivent cette liste.
- Règle « le cours d'essai devient le cours offert de la première carte » confirmée par Katia.
- Fiche Google Business : le nom « Les beaux cabots - Andenne » est gardé. Il est ajouté aux données structurées du site (`alternateName`, accueil et contact) pour que Google relie bien le site et la fiche.
- Règles Firestore : seul le numéro de version change.

## V10-013 — 22/12/2026 — Avis, cours d'essai, tarifs, flyer, anti-spam, icônes

**Avis des membres (site + Google)**
- À la connexion, un membre (pas Katia, pas le Super Admin, pas un membre en essai, pas le compte démo « Hexelya ») voit la fenêtre « Donnez-nous votre avis » : « Donner mon avis maintenant » ou « Plus tard ».
- L'avis (note de 1 à 5 étoiles, texte de 20 à 1 000 caractères, case de consentement non cochée par défaut) est enregistré dans la collection `avis` (un avis par membre, identifiant = uid). Le texte est copié et la page d'avis Google s'ouvre : le membre colle son texte et publie lui-même sur Google (Google ne permet pas de publier à sa place, et l'API des avis est payante).
- Avis visibles sur la page Livre d'or et sur l'accueil (3 derniers), avec prénom + initiale, note et date. Katia et le Super Admin masquent ou réaffichent un avis (Membres > Avis des membres). Le membre retire le sien depuis son accueil.
- Suivi sur la fiche membre : `avisGoogle { statut: 'fait'|'plus_tard', date, nbReports }`. « Plus tard » : redemandé après 14 jours, 3 fois au maximum.
- Lien Google réglable par Katia et le Super Admin (`parametres/avis`, champ `lienGoogle`, https:// obligatoire). Utilisé aussi par les pages Livre d'or et Contact.
- Livre d'or public existant (`livre_or`) conservé tel quel : il sert aux visiteurs non membres, avec validation avant publication. Les avis des membres ont des règles différentes (auteur connecté, note, consentement), d'où une collection séparée.

**Cours d'essai gratuit**
- Page Contact : bouton « Cours d'essai gratuit » et court formulaire (collection `demandes_essai`). Lien direct : `contact.html#essai` (QR code du flyer).
- Admin > Membres > Cours d'essai gratuit : demandes reçues (pastille « non lu »), « Créer le compte » (fiche pré-remplie, statut essai, 0 cours), liste des membres en essai.
- Le membre en essai complète lui-même sa fiche (bandeau tant qu'elle est incomplète). Katia ne peut planifier qu'une fiche complète, choisit date et groupe, peut déplacer ou annuler avec un motif. Le membre voit tout dans son accueil.
- Essai gratuit, jamais décompté. Membre qui continue (« Essai fait : devient membre ») : « Cours d'essai : offert » dans l'historique et sur la case Essai de la première carte. Règle confirmée par Katia en V10-014 (voir `REGLES-ABONNEMENT.md`).
- Demandes non suivies supprimées automatiquement après 6 mois (à l'ouverture de l'admin).

**Autres**
- Page publique **Tarifs** (`tarifs.html`), construite à partir de l'onglet « Services » de l'admin (lecture publique de `services`). Aucun prix écrit dans la page. Lien dans le menu et le sitemap.
- Partenaires : champ téléphone (saisie libre, enregistré `+32 470 12 34 56`, numéro invalide refusé), lien `tel:` cliquable sur la page publique. Liens et photos des partenaires acceptés seulement en https.
- Contenu du site > **Flyer** : PDF A5 (2 par A4) ou A6 (4 par A4) avec traits de coupe, couleurs et polices du site, logo, QR code vers le formulaire d'essai (bibliothèque qrcode-generator, MIT, dans `assets/vendor/`). Polices en TTF dans `assets/fonts/` (licence OFL).
- Anti-spam : Firebase App Check avec reCAPTCHA score v3, fournisseur « Fraud Defense » (ancien reCAPTCHA Enterprise), `assets/firebase-config.js`, en mode surveillance (pas d'application stricte).
- **Plus aucun émoji** dans le code : ~260 émojis remplacés par des icônes Lucide (classes `.ico ico-NOM` dans `assets/style.css`, fonction `icone()` dans `assets/icones.js`), ou supprimés quand l'icône n'apportait rien (messages enregistrés, alertes, e-mail). Voir `docs/CONVENTION-ICONES.md`.
- Sitemap : `lastmod`, page Tarifs, CGV et confidentialité ajoutées, articles de blog pas encore publiés retirés. `noindex` ajouté au modèle d'e-mail.
- Données structurées du club aussi sur la page Contact.
- Katia ne tente plus le décompte automatique du compte démo (refusé par les règles, il provoquait des erreurs).
- Code commun : `assets/regles-club.js` (compte démo, fiche d'essai complète, téléphone belge, demande d'avis, étoiles), `assets/avis-public.js`.

**Tests et audit minimum (22/12/2026)** : 111 tests automatiques verts (faux Firebase, données fictives, texte piégé), 2 contre-épreuves au rouge comme attendu, aucun débordement à 320, 360, 375 et 1280 px, aucune erreur JavaScript. Verdict : **ALERTE** (points déjà présents avant cette version) : pas d'en-têtes de sécurité possibles sur GitHub Pages (pas de CSP), SheetJS 0.18.5 avec failles connues, polices Google Fonts chargées depuis Google, mot de passe du compte démo écrit dans le code public. Règles Firestore relues ligne par ligne (émulateur indisponible).

**Champs Firestore ajoutés** : `membres.avisGoogle`, `membres.essai { statut, demandeId, date, groupeId, groupeNom, heure, motif, dateMaj }`, `partenaires.telephone`, collections `avis` et `demandes_essai`, document `parametres/avis`.

## V10-012 — 21/12/2026 — Tuiles compactes, admin et espace membre

- Tuiles beaucoup plus petites (46 px de haut au lieu de 96, icône de 18 px à gauche du texte) : 5 par ligne sur ordinateur, 4 sur tablette, 3 sur téléphone (icône de 16 px au-dessus du texte). Les 15 onglets de l'admin tiennent sur 3 lignes.
- Espace membre : mêmes tuiles. Icônes choisies d'après le modèle d'Hélène : maison (Accueil), personne et engrenage (Mon profil), chien (Mon chien), balance (Règlement), ticket coché (Abonnement), horloge avec flèche (Historique). L'émoji de l'onglet Abonnement est retiré.

## V10-011 — 21/12/2026 — Onglets admin en tuiles

- Les onglets de l'admin (Ce soir, Groupes…) deviennent des tuiles bleu nuit avec une vague dorée, un éclat doré et une icône au trait (dégradé blanc vers or), d'après le modèle fourni par Hélène.
- Icônes : jeu Lucide (licence ISC, `assets/icons/LICENSE-lucide.txt`), dessinées en SVG directement dans `admin.html` (aucun chargement extérieur). Le nom de l'onglet reste du vrai texte (lisible, accessible).
- Les émojis des onglets Maintenance et Mots de passe sont retirés.
- Onglet ouvert : cadre et texte dorés. Pastille rouge « non lu » conservée.
- Espace membre inchangé (les tuiles ne s'appliquent qu'à `.tab-bar.tuiles`).

## V10-010 — 21/12/2026 — Finitions du design

Audit fait avec les compétences de design Emil Kowalski, Impeccable, Taste et Unslop. Seules les corrections simples et légères ont été faites (choix d'Hélène). Pas de photo sur l'accueil (refus d'Hélène). Les émojis utilisés comme icônes restent pour l'instant : la règle « jamais d'émoji comme icône » est ajoutée à la procédure des sites privés.

- Téléphone : les effets de survol (carte ou bouton qui se soulève) ne restent plus « collés » après un appui. Ils ne jouent qu'avec une souris.
- Boutons : léger enfoncement quand on appuie (public, admin, espace membre).
- Petits titres au-dessus des titres : plus de majuscules espacées, écriture normale.
- Cartes de l'accueil : plus de barre dorée en haut, cadre fin.
- Encadré Boutique : plus d'italique ni de trait séparateur.
- Haut de l'accueil sur téléphone : logo et menu sur la même ligne, cercle décoratif retiré.
- Projet de convention 2027 préparé (non publié), voir `CONVENTION.md`.

## V10-009 — 21/12/2026 — Affichage smartphone

Constat : sur smartphone, plusieurs écrans « sortaient du cadre » (la page glissait de côté).

Causes trouvées et corrigées :
- **Zoom automatique de l'iPhone** : tous les champs de saisie étaient en 13 à 15 px. Sous 16 px, l'iPhone zoome dès qu'on touche un champ et ne dézoome pas. Tous les champs passent en 16 px sur smartphone (admin, espace membre, connexion, contact, livre d'or).
- **Barre du haut de l'admin** (Bonjour Katia / Mon compte / Déconnexion / ⌂) : trop large sur les petits écrans (320 px), elle élargissait toute la page. Elle passe maintenant sur deux lignes si besoin.
- **Carte de contact** (accueil et page Contact) : l'adresse e-mail élargissait la carte, coupée à droite. Corrigé.
- **Vidéos (membre)** : le bouton « Envoyer » des commentaires sortait de son cadre. Corrigé.
- Règles de sécurité générales sur smartphone : longs textes (e-mails, liens, IBAN) coupés proprement, tableaux qui défilent dans leur cadre, rangées de boutons qui passent à la ligne, fenêtres adaptées.
- Robustesse : la fonction d'affichage `escapeHtml` acceptait seulement du texte. Un nombre (ex. un téléphone enregistré comme nombre) pouvait bloquer l'affichage d'une liste. Elle accepte maintenant aussi les nombres.

Contrôle : tous les onglets de l'admin (15) et de l'espace membre (13), 26 fenêtres de l'admin et les 29 pages publiques, testés à 320, 360 et 375 px de large avec des données fictives longues (outil de test hors dépôt, aucune donnée réelle).

## V10-008 — 21/12/2026

- Bannière « Objectif du jour » refaite en bandeau fin, placée juste au-dessus des onglets (Ce soir, Groupes…) et de la même largeur. Toujours visible uniquement pour Katia.
- Deux images : `088-banniere-objectif-du-jour-admin.jpg` (ordinateur, 1600×200) et `088-banniere-objectif-du-jour-admin-mobile.jpg` (smartphone, 900×225, plus haute pour garder le texte lisible). Le navigateur choisit seul selon la largeur d'écran (≤ 600 px = version smartphone).

## V10-007 — 21/12/2026

- Bannière « Objectif du jour » réduite (520 px de large maximum) et affichée **uniquement pour Katia** (compte Admin). Le Super Admin ne voit plus de bannière.
- Correction : deux blocs portaient le même identifiant `banniereParDefautAdmin`. L'ancienne bannière « I love you » s'appelle maintenant `banniereILoveYouAdmin` (conservée, non affichée).
- Menu et page : « Infos canines » devient « Blog » (menus, titre de page, fil d'Ariane Google). L'adresse de la page reste `infos-canines.html` pour ne pas casser les liens ni le référencement.

## V10-006 — 21/12/2026

**Membres**
- « Mot de passe oublié ? » sur la page de connexion, pour les membres qui ont lié une adresse e-mail à leur compte (espace membre → Mon profil → Adresse e-mail de connexion). Connexion possible avec l'identifiant ou cette adresse. L'Admin (Katia) n'a pas cette option : elle passe par le Super Admin.
- Plus aucune bannière « du jour » côté membres.

**Admin**
- Bannière par défaut « Objectif du jour : une journée fantastique » chaque jour. Les bannières « du jour » sont conservées dans le code et les images, mais désactivées (`BANNIERES_DU_JOUR_ACTIVES = false` dans `assets/version.js`).
- Suppression de la fraise à côté du prénom de Katia.
- Rappel de sauvegarde mensuelle (Super Admin) si le dernier export Excel date de plus de 30 jours.

**Sécurité, RGPD**
- jsPDF 4.2.1 et SheetJS 0.18.5 hébergés dans `assets/vendor/` (plus de CDN externe). SheetJS n'est utilisé qu'en écriture : ses failles connues (lecture de fichiers) ne s'appliquent pas.
- CGV (article 4) : réponse libre jusqu'à 24h, annulation tardive avec justificatif jusqu'à 1h avant, carte épuisée = plus de réponse ni de décompte, nouvelle carte qui s'ajoute.
- Page Confidentialité : prestataire technique, sous-traitants (Google Firebase, reCAPTCHA, Fonts, GitHub, Unsplash), durées de conservation, adresse e-mail de connexion.
- Règles Firestore : champ `emailConnexion` autorisé pour le membre.

**SEO**
- Lieu des cours (Rue de la Faïence, 5300 Andenne) dans les données structurées et le pied de page. Le siège (domicile) ne figure plus que dans les CGV et la page Confidentialité (mentions légales).
- Titres des articles ≤ 65 caractères, descriptions ≤ 155 caractères.
- Une photo libre de droits (Unsplash) par article, aussi utilisée pour le partage (Facebook, données structurées).
- Bloc « À lire aussi » en bas de chaque article (3 articles publiés, même thème d'abord).
- Fichier de validation Google Search Console.

**Performance**
- 56 images allégées (largeur max 1600 px) : 24,7 Mo → 11,6 Mo.

## V10-005 — 21/12/2026

- Convention : la date et l'heure de signature ne sont affichées qu'au Super Admin (statut, impression, export Excel). L'Admin voit seulement « Convention signée (version N) ».

## V10-004 — 21/12/2026

- « Contenu du site » réorganisé en 4 sous-onglets : Modifier les textes du site, ROI, Fiche de renseignements — réponses, Convention d'utilisation.
- Convention d'utilisation du site entre la Développeuse et LES BEAUX CABOTS SRL : texte stocké dans Firebase uniquement, versions publiées par le Super Admin, signature électronique de l'Admin obligatoire à la connexion suivante, impression / PDF, historique. Voir `docs/CONVENTION.md`.
- Export Excel de toutes les données du club (hors mots de passe et comptes administrateurs), pour l'Admin et le Super Admin.
- Règles Firestore : collections `contrat_versions` et `contrat_acceptations` (définitives, non modifiables).
- Correctif règles : les champs `identifiant` et `role` des fiches sont lus avec une valeur par défaut. Une fiche admin sans champ `identifiant` faisait échouer la signature de la convention (« Missing or insufficient permissions »).

## V10-003 — 21/12/2026

- Blog « Infos canines » : articles affichés l'un sous l'autre, du plus récent au plus ancien, avec leur date. Chaque article est un cadre (date, titre, une ligne de résumé) qui se déplie au clic pour afficher le texte complet. Tous les articles, anciens compris, sont gérés par `assets/blog-programme.js`.

## V10-002 — 21/12/2026

- Bannière « Joyeux Noël » (admin de Katia et espace membre) affichée le 24 et le 25 décembre seulement, au lieu du 20 au 25 décembre. La bannière du Nouvel An reste du 28 décembre au 2 janvier.
- Fiche membre côté Admin : plus aucun champ « Mot de passe » ni mention du Super Admin. Le champ reste visible pour le Super Admin seul.
- Plus aucun contact personnel du Super Admin sur le site : le lien WhatsApp (mot de passe oublié, admin de Katia) devient « Mot de passe oublié ? Contactez le support du site. », et le contact « bug du site » de l'espace membre renvoie vers l'adresse du club.

## V10-001 — 21/12/2026

**Sécurité**

- Mots de passe de référence déplacés hors des fiches membres, dans `mots_de_passe/{uid}`, lisible par le Super Admin seul. Katia ne voit plus aucun mot de passe. Migration automatique à la première connexion d'Hélène.
- Changement du mot de passe d'un membre depuis l'admin réservé au Super Admin.
- Plus personne ne peut devenir Super Admin à part Hélène (rôle et identifiant `HeleneL` protégés dans les règles).
- Règles Firestore : délai de 24h et statuts des présences contrôlés par Firebase ; réponses RDV et précommandes protégées contre l'écrasement par un autre membre ; montant des RDV vérifié ; création Dog Sitting verrouillée (champs admin, cohérence du prix) ; miroir du calendrier Dog Sitting limité à sa propre demande ; commentaires vidéo signés et limités ; tailles maximales sur le contact et le livre d'or.
- Admin : alerte « Prix à vérifier » sur une demande Dog Sitting au tarif ou au nombre de nuits incohérent.

**Abonnements**

- Pas de dette : une carte épuisée n'est plus décomptée en négatif, et le membre ne peut plus répondre aux cours.
- Nouvelle carte : les cours s'ajoutent aux cours restants (2 + 11 = 13).
- Remboursements (cours annulé, présence supprimée ou modifiée, annulation tardive validée) faits dans une transaction : plus de cours perdu ni de double remboursement.
- Annulation d'un cours : liste des présences relue en base au moment de l'annulation, erreurs affichées.
- Présence marquée à la main par Katia : décompte aux mêmes conditions que le décompte automatique (délai, cours annulé, carte épuisée), case de la carte remplie.
- Ajout exceptionnel : le message ne dit plus « à la place de votre cours habituel ».

**Blog**

- Publication programmée des articles du blog public (`assets/blog-programme.js`).
- 6 articles sur la peur chez le chien, les fêtes et les feux d'artifice, du 21/12/2026 au 25/01/2027.

**Nettoyage du dépôt**

- Supprimés : les copies en double à la racine (code, styles, 37 images), les anciennes pages V04-001 et l'ancien `firestore.rules` du dossier `assets/`, 101 images non numérotées en double de leur version numérotée, le dossier `node_modules`.
- Ajoutés : `.gitignore`, dossier `docs/`.
- Organisation : pages HTML et `firestore.rules` à la racine, code, styles et images dans `assets/`.

**Points connus non traités**

- Deux images appelées par l'admin n'existent pas : `assets/anniv-25mars-gaufres-admin.jpg` et `assets/anniv-31juillet-weshflemme-admin.jpg` (bannières du 25 mars et du 31 juillet).
- 8 images numérotées ne sont utilisées nulle part (`050`, `059` à `061`, `072`, `074`, `079`, `080`). Gardées en attendant de savoir si elles servent.
- Mise à jour de jsPDF et SheetJS à prévoir.
