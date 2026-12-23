// Projet : Les Cabots de Fernelmont (cabots-de-fernelmont-901ee) — V10-054
// © 2026 Hélène Laruelle. Tous droits réservés.
// Ce code ne peut être utilisé, copié ou modifié sans autorisation
// écrite d'Hélène Laruelle — voir LICENSE.txt à la racine du dépôt.

// ==========================================================================
// BLOG — liste des articles et publication programmée
// --------------------------------------------------------------------------
// V10-001 : publication programmée. Chaque article n'apparaît qu'à partir
// de sa date (heure de Belgique, dès minuit). Avant, sa page renvoie vers
// "Blog".
// V10-003 : TOUS les articles du blog sont dans la liste ci-dessous (les
// anciens aussi). La page "Blog" les affiche l'un sous l'autre,
// du plus récent au plus ancien, avec leur date. Un clic sur un article
// déplie son texte complet sur place (chargé depuis sa page), un second
// clic le replie.
// Aucun serveur, aucun coût : tout se fait dans le navigateur du visiteur.
//
// AJOUTER UN ARTICLE : voir docs/BLOG-PROGRAMME.md.
// ==========================================================================
(function () {
  // V10-025 : liste de SECOURS. Les articles sont désormais dans Firebase
  // (collection blog_public, modifiables dans l'admin) ; blog-public.js
  // remplace cette liste par celle de Firebase dès qu'elle est chargée
  // (utiliser()). Sans Firebase, le site retombe sur cette liste.
  let ARTICLES = [
    {"fichier": "blog-feux-artifice-preparer-chien.html", "date": "2026-12-21", "titre": "Feux d'artifice du Nouvel An : préparer son chien dès maintenant", "resume": "Il reste dix jours avant le réveillon. C'est assez pour aider votre chien à mieux vivre la soirée."},
    {"fichier": "blog-reveillon-chien-pendant-feux.html", "date": "2026-12-28", "titre": "Le soir du réveillon : comment aider son chien pendant les feux d'artifice", "resume": "La sortie avant la nuit, le refuge, le bruit de fond, et le droit de le consoler : le guide du 31 décembre."},
    {"fichier": "blog-apres-fetes-chien-peur-bruits.html", "date": "2027-01-04", "titre": "Après les fêtes : mon chien a encore peur des bruits, que faire ?", "resume": "Il refuse de sortir, sursaute au moindre bruit, ne lâche plus vos pieds ? Voici comment l'aider à retrouver son calme."},
    {"fichier": "blog-desensibiliser-chien-bruits.html", "date": "2027-01-11", "titre": "Habituer son chien aux bruits forts, pas à pas", "resume": "La méthode de désensibilisation, expliquée simplement, pour préparer dès maintenant les orages et le prochain Nouvel An."},
    {"fichier": "blog-consoler-chien-qui-a-peur.html", "date": "2027-01-18", "titre": "Faut-il consoler un chien qui a peur ?", "resume": "« Si tu le rassures, tu renforces sa peur. » Cette phrase revient souvent. Elle est fausse, et voici pourquoi."},
    {"fichier": "blog-signaux-stress-chien.html", "date": "2027-01-25", "titre": "Les signaux de stress du chien : apprendre à les lire", "resume": "Bâillement, léchage de truffe, regard détourné : votre chien vous parle bien avant de trembler ou de fuir."},
    {"fichier": "blog-occuper-chien-hiver.html", "date": "2027-02-01", "titre": "Mon chien s'ennuie en hiver : comment l'occuper ?", "resume": "Pluie, froid, nuits longues : des jeux de flair, des tours à apprendre et des sorties plus courtes pour occuper votre chien en hiver, sans vous épuiser."},
    {"fichier": "blog-carnaval-bien-etre-chien.html", "date": "2027-02-08", "titre": "Carnaval : et si on laissait notre chien tranquille ?", "resume": "Déguisement, cortège, confettis et sucreries par terre : comment vivre le Carnaval avec votre chien en respectant son confort et sa sécurité."},
    {"fichier": "blog-saint-valentin-amour-chien.html", "date": "2027-02-14", "titre": "Saint-Valentin : mon chien, cet amour inconditionnel", "resume": "Pas de fleurs ni de restaurant, mais une vraie complicité. Pour la Saint-Valentin, comment aimer votre chien comme il en a besoin, au quotidien."},
    {"fichier": "blog-apprendre-rappel-chien.html", "date": "2027-02-22", "titre": "Pourquoi mon chien ne revient-il pas quand je l'appelle ?", "resume": "Votre chien ne revient pas quand vous l'appelez ? Pourquoi, et comment travailler le rappel étape par étape, avec patience, récompenses et une longe."},
    {"fichier": "blog-accompagner-chien-senior.html", "date": "2027-03-01", "titre": "Mon chien vieillit, mais notre histoire continue", "resume": "Museau blanchi, siestes plus longues : comment adapter les promenades, les jeux et la maison pour que votre chien âgé reste actif et à l'aise."},
    {"fichier": "blog-reprise-activites-chien-printemps.html", "date": "2027-03-08", "titre": "Reprendre les activités avec son chien au printemps", "resume": "Après un hiver plus calme, comment reprendre les longues balades et le sport avec votre chien sans le blesser : durées, signes de fatigue, équipement."},
    {"fichier": "blog-education-chiot-premieres-habitudes.html", "date": "2027-03-15", "titre": "Éduquer son chiot : les bonnes habitudes dès le début", "resume": "Propreté, mordillements, règles de la maison, socialisation : les premières habitudes à donner à votre chiot, avec patience et sans punition."},
    {"fichier": "blog-dangers-printemps-chien.html", "date": "2027-03-22", "titre": "Printemps et chien : les dangers à ne pas sous-estimer", "resume": "Bulbes et plantes toxiques, tiques, produits de jardin, faune sauvage, guêpes : les dangers du printemps pour votre chien et les bons réflexes."},
    {"fichier": "blog-paques-avec-son-chien.html", "date": "2027-03-28", "titre": "Pâques avec son chien : une fête sans mauvaise surprise", "resume": "Chocolat, chasse aux œufs et repas de famille : comment fêter Pâques avec votre chien en protégeant sa santé, et lui offrir sa propre chasse."},
    {"fichier": "blog-comprendre-langage-corporel-chien.html", "date": "2027-04-05", "titre": "Comprendre son chien : quand son corps nous parle", "resume": "Queue, oreilles, bâillements, grognements : apprenez à lire le langage du corps de votre chien pour mieux comprendre ce qu'il ressent."},
    {"fichier": "blog-chien-tire-laisse.html", "date": "2026-11-23", "titre": "Pourquoi mon chien tire-t-il en laisse ?", "resume": "Comprendre pourquoi un chien tire et comment y remédier pas à pas, sans bras de fer."},
    {"fichier": "blog-chien-aboie.html", "date": "2026-11-30", "titre": "Mon chien aboie sans arrêt : pourquoi, et que faire ?", "resume": "Les 4 grandes causes d'aboiement et des pistes concrètes selon la cause."},
    {"fichier": "blog-socialiser-chiot.html", "date": "2026-11-16", "titre": "Comment bien socialiser son chiot : le guide étape par étape", "resume": "La période sensible, ce qu'il faut lui faire rencontrer, et les erreurs à éviter."},
    {"fichier": "blog-chien-a-peur.html", "date": "2026-12-07", "titre": "Mon chien a peur des autres chiens ou des gens", "resume": "Reconnaître les signaux de peur et la méthode de désensibilisation progressive."},
    {"fichier": "blog-education-positive.html", "date": "2026-11-02", "titre": "Éducation positive : pourquoi ça marche mieux ?", "resume": "Ce que dit la science du comportement, et ce que ça change concrètement pour votre chien."},
    {"fichier": "blog-importance-education.html", "date": "2026-10-26", "titre": "Pourquoi bien éduquer son chien est aussi important qu'on le pense", "resume": "Sécurité, sérénité, relation de confiance : ce que l'éducation canine change vraiment."},
    {"fichier": "blog-cours-individuel-comportement.html", "date": "2026-12-14", "titre": "Cours individuel de comportement : pourquoi ça peut tout changer", "resume": "Comment un accompagnement individuel réduit le risque d'accident et prévient l'abandon."},
    {"fichier": "blog-vie-famille-heureuse.html", "date": "2026-11-09", "titre": "Une vie de famille heureuse avec un chien bien éduqué", "resume": "Moins de stress, plus de complicité : ce que ça change vraiment au quotidien."},
    {"fichier": "blog-regles-education-chien-famille.html", "date": "2027-04-12", "titre": "Éducation canine : toute la famille doit jouer le jeu", "resume": "Votre chien reçoit des consignes différentes selon qui lui parle ? Comment fixer des règles communes en famille : canapé, repas, mots à utiliser."},
    {"fichier": "blog-chien-creuse-trous-jardin.html", "date": "2027-04-19", "titre": "Pourquoi mon chien creuse-t-il des trous au jardin ?", "resume": "Votre chien transforme le jardin en chantier ? Comprenez pourquoi il creuse et testez des solutions pour préserver votre pelouse et vos plantations."},
    {"fichier": "blog-rencontres-chiens-promenade.html", "date": "2027-04-26", "titre": "Rencontres entre chiens : faut-il toujours dire bonjour ?", "resume": "Votre chien doit-il saluer tous les chiens qu'il croise ? Comment organiser des rencontres sereines et repérer les signes de malaise."},
    {"fichier": "blog-apprendre-chien-attendre.html", "date": "2027-05-03", "titre": "Comment apprendre à votre chien à attendre calmement ?", "resume": "Votre chien s'impatiente devant sa gamelle, une porte ou un jouet ? Des exercices courts et progressifs pour lui apprendre à attendre calmement."},
    {"fichier": "blog-promenade-laisse-detendue.html", "date": "2027-05-10", "titre": "Promener son chien sans se faire emmener en traction", "resume": "Votre chien tire sur sa laisse pendant les promenades ? Des exercices pratiques pour retrouver une marche détendue, sans matériel coercitif."},
    {"fichier": "blog-chien-se-roule-mauvaises-odeurs.html", "date": "2027-05-17", "titre": "Pourquoi votre chien adore se rouler dans la boue", "resume": "Votre chien se roule dans la boue et les pires odeurs ? Pourquoi il le fait, comment l'arrêter à temps et quand s'inquiéter, sans gâcher sa balade."},
    {"fichier": "blog-adolescence-chien-comportement.html", "date": "2027-05-24", "titre": "L'adolescence du chien : où est passé mon adorable chiot ?", "resume": "Votre chien adolescent semble avoir tout oublié ? Ce qui change à cet âge et comment adapter rappel, promenades et exercices sans perdre patience."},
    {"fichier": "blog-apprendre-chien-rester-seul.html", "date": "2027-05-31", "titre": "Apprendre à votre chien à rester seul sereinement", "resume": "Votre chien supporte mal vos absences ? Comment préparer vos départs et lui apprendre à rester seul pas à pas, en respectant ses limites."},
    {"fichier": "blog-proteger-chien-premieres-chaleurs.html", "date": "2027-06-07", "titre": "Premières chaleurs : comment protéger votre chien ?", "resume": "Premières chaleurs : horaires de promenade, eau, sol brûlant, voiture et signes du coup de chaleur pour protéger votre chien dès le printemps."},
    {"fichier": "blog-jeux-flair-chien-initiation.html", "date": "2027-06-14", "titre": "Jeux de flair : votre chien a un talent caché", "resume": "Trois jeux de flair faciles à faire à la maison et au jardin, du débutant au chien expérimenté, pour occuper la tête de votre chien."},
    {"fichier": "blog-chien-aboie-moindre-bruit.html", "date": "2027-06-21", "titre": "Mon chien aboie au moindre bruit : que faire ?", "resume": "Votre chien aboie à chaque bruit ? Identifiez les déclencheurs et travaillez ses réactions avec des exercices progressifs, sans punition."},
    {"fichier": "blog-baignade-chien-securite-ete.html", "date": "2027-06-28", "titre": "Baignade avec votre chien : plaisir et sécurité", "resume": "Votre chien aime se baigner ? Préparez ses sorties aquatiques, apprenez-lui à sortir de l'eau et repérez les situations dangereuses."},
    {"fichier": "blog-voyager-chien-voiture-vacances.html", "date": "2027-07-05", "titre": "Partir en vacances avec son chien : réussir le trajet", "resume": "Préparez votre chien aux longs trajets en voiture, organisez les pauses et apprenez à reconnaître les signes d'inconfort pendant le voyage."},
    {"fichier": "blog-enfants-chiens-vacances-scolaires.html", "date": "2027-07-12", "titre": "Enfants et chiens : des vacances heureuses ensemble", "resume": "Pendant les vacances scolaires, apprenez aux enfants à respecter le chien, à reconnaître ses limites et à partager des activités sécurisées."},
    {"fichier": "blog-chien-calme-terrasse-restaurant.html", "date": "2027-07-26", "titre": "Emmener son chien en terrasse sans stress", "resume": "Apprenez à votre chien à rester tranquille en terrasse grâce à des exercices progressifs et choisissez un environnement adapté à ses besoins."},
    {"fichier": "blog-chien-peur-feux-artifice.html", "date": "2027-07-19", "titre": "Feux d'artifice : aider votre chien à surmonter sa peur", "resume": "Votre chien redoute les feux d'artifice ? Préparez la soirée du 21 juillet et apprenez à l'accompagner lorsqu'il entend des détonations."},
    {"fichier": "blog-chien-peur-orages-ete.html", "date": "2027-08-02", "titre": "Pourquoi votre chien a-t-il si peur des orages ?", "resume": "Votre chien anticipe les orages et cherche à se cacher ? Comprenez ses réactions et aménagez son environnement pour l'aider à retrouver son calme."},
    {"fichier": "blog-chien-protection-ressources.html", "date": "2027-08-09", "titre": "Mon chien protège ses jouets : comment réagir ?", "resume": "Votre chien protège sa gamelle, ses jouets ou ses objets ? Comprenez la protection des ressources et adoptez des réactions sécurisées."},
    {"fichier": "blog-chien-saute-sur-visiteurs.html", "date": "2027-08-16", "titre": "Mon chien saute sur les visiteurs : que faire ?", "resume": "Votre chien saute sur vos invités ? Apprenez-lui une autre manière de les accueillir avec des exercices progressifs et des règles simples."},
    {"fichier": "blog-chien-poursuit-velos-joggeurs.html", "date": "2027-08-30", "titre": "Pourquoi votre chien poursuit les vélos et les joggeurs", "resume": "Votre chien réagit aux vélos ou aux joggeurs ? Comprenez ses motivations et travaillez progressivement pour sécuriser vos promenades."},
    {"fichier": "blog-rentree-chien-changement-rythme.html", "date": "2027-08-23", "titre": "La rentrée approche : préparez aussi votre chien", "resume": "La rentrée modifie les habitudes de votre chien. Préparez progressivement les nouvelles journées, les absences et les horaires de promenade."},
    {"fichier": "blog-chien-obeissance-distractions.html", "date": "2027-09-06", "titre": "Pourquoi votre chien vous écoute moins à l'extérieur", "resume": "Votre chien réussit ses exercices à la maison mais vous ignore dehors ? Apprenez à travailler les distractions et à adapter vos demandes."},
    {"fichier": "blog-chien-reclame-attention-permanence.html", "date": "2027-09-13", "titre": "Mon chien réclame constamment mon attention", "resume": "Votre chien vous sollicite sans arrêt ? Identifiez ses besoins et apprenez-lui progressivement à profiter des moments où vous êtes occupé."},
    {"fichier": "blog-chien-refuse-avancer-promenade.html", "date": "2027-09-20", "titre": "Pourquoi votre chien refuse-t-il parfois d'avancer ?", "resume": "Votre chien s'arrête pendant ses promenades ? Identifiez les causes possibles et adaptez vos sorties sans tirer sur sa laisse."},
    {"fichier": "blog-jeu-balle-chien-excitation.html", "date": "2027-09-27", "titre": "Jeux de balle : pourquoi votre chien ne s'arrête jamais", "resume": "Votre chien réclame sa balle sans arrêt ? Comprenez les effets des jeux de poursuite et apprenez à organiser des séances plus équilibrées."},
    {"fichier": "blog-chien-accepter-brossage-soins.html", "date": "2027-10-04", "titre": "Apprendre à votre chien à accepter les soins", "resume": "Votre chien évite la brosse ou les manipulations ? Initiez-le aux soins coopératifs avec des exercices courts qui respectent ses réactions."},
    {"fichier": "blog-chien-mange-tout-promenade.html", "date": "2027-10-11", "titre": "Mon chien mange tout ce qu'il trouve en promenade", "resume": "Votre chien ramasse des déchets ou des restes alimentaires dehors ? Sécurisez ses sorties et apprenez-lui à renoncer progressivement."},
    {"fichier": "blog-promenades-automne-chien.html", "date": "2027-10-18", "titre": "Promenades d'automne : profitez-en avec votre chien", "resume": "Préparez vos promenades d'automne avec votre chien, variez les activités olfactives et adaptez vos sorties aux journées plus courtes."},
    {"fichier": "blog-halloween-chien-conseils-securite.html", "date": "2027-10-25", "titre": "Halloween avec votre chien : évitez les frayeurs", "resume": "Préparez Halloween avec votre chien : visiteurs déguisés, chocolats et bruits inhabituels demandent quelques précautions faciles à organiser."},
    {"fichier": "blog-jalousie-chien-autres-animaux.html", "date": "2027-11-01", "titre": "Votre chien peut-il réellement être jaloux ?", "resume": "Votre chien s'interpose lorsque vous caressez un autre animal ? Comprenez ces réactions et organisez des interactions plus sereines."},
    {"fichier": "blog-saint-nicolas-chien-enfants.html", "date": "2027-12-06", "titre": "Saint-Nicolas et votre chien : les précautions à prendre", "resume": "Saint-Nicolas apporte des jouets et des gourmandises. Préparez votre chien à cette journée animée et évitez les accidents domestiques."},
    {"fichier": "blog-chien-neige-verglas-promenade.html", "date": "2027-12-13", "titre": "Chien et neige : comment protéger ses pattes en hiver ?", "resume": "Neige, verglas et sel de déneigement modifient les promenades hivernales. Protégez les pattes de votre chien et adaptez ses activités."},
    {"fichier": "blog-noel-chien-repas-sapin-invites.html", "date": "2027-12-20", "titre": "Noël avec votre chien : les dangers à éviter", "resume": "Préparez Noël avec votre chien : sécurisez le sapin, organisez les repas et aménagez un espace tranquille pendant les visites familiales."},
    {"fichier": "blog-reveillon-nouvel-an-chien-securite.html", "date": "2027-12-27", "titre": "Nouvel An : comment rassurer votre chien pendant la fête ?", "resume": "Préparez le réveillon du Nouvel An avec votre chien : bruits, visiteurs et changements d'habitudes demandent une organisation adaptée."},
    {"fichier": "blog-bonnes-resolutions-education-chien.html", "date": "2028-01-03", "titre": "Éducation canine : 5 bonnes résolutions pour 2028", "resume": "Commencez l'année avec cinq objectifs éducatifs concrets pour votre chien, des promenades aux apprentissages, en passant par les moments de repos."},
    {"fichier": "blog-promenades-nuit-chien-securite.html", "date": "2027-11-08", "titre": "Promenades à la nuit tombée : sécurité et sérénité", "resume": "Les journées raccourcissent. Rendez votre chien visible, choisissez vos itinéraires et gardez des sorties agréables quand il fait noir."},
    {"fichier": "blog-chien-grogne-avertissement.html", "date": "2027-11-15", "titre": "Mon chien grogne : faut-il le gronder ?", "resume": "Le grognement est un avertissement utile. Voyez ce qu'il signale, comment réagir sur le moment et pourquoi le punir peut rendre le chien plus dangereux."},
    {"fichier": "blog-habituer-chien-visite-veterinaire.html", "date": "2027-11-22", "titre": "Préparer votre chien aux visites chez le vétérinaire", "resume": "Votre chien tremble dans la salle d'attente ? Des exercices courts à la maison et quelques réglages le jour J rendent la visite plus facile."},
    {"fichier": "blog-chien-machonne-objets-maison.html", "date": "2027-11-29", "titre": "Pourquoi votre chien mâchonne tout dans la maison", "resume": "Chaussures, coussins, pieds de chaise : votre chien mâchonne tout ? Voyez pourquoi et comment lui offrir de bonnes choses à mâcher."},
  ];

  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  // Date du jour en Belgique (AAAA-MM-JJ), quel que soit le fuseau du visiteur.
  function aujourdhuiBelgique() {
    try {
      return new Intl.DateTimeFormat('fr-CA', { timeZone: 'Europe/Brussels', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
    } catch (e) {
      const d = new Date();
      return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
    }
  }

  function estPublie(dateISO) {
    return dateISO <= aujourdhuiBelgique();
  }

  function dateLisible(dateISO) {
    const [a, m, j] = dateISO.split('-').map(Number);
    return `${j} ${MOIS[m - 1]} ${a}`;
  }

  function echapper(s) {
    return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }

  // Articles publiés, du plus récent au plus ancien. À date égale, l'ordre
  // de la liste ci-dessus est gardé.
  function articlesPublies() {
    return ARTICLES
      .map((a, i) => ({ ...a, ordre: i }))
      .filter(a => estPublie(a.date))
      .sort((a, b) => b.date.localeCompare(a.date) || a.ordre - b.ordre);
  }

  // Charge le texte complet d'un article depuis sa page (même site) et ne
  // garde que le corps de l'article (sans la ligne "Publié le...").
  async function chargerCorps(fichier) {
    // V10-025 : texte venant de Firebase, mis en forme sans aller chercher la page.
    const a = ARTICLES.find(x => x.fichier === fichier);
    if (a && a.contenu !== undefined && window.BlogRendu) {
      return (a.image ? `<figure class="article-illustration"><img src="${echapper(a.image)}" alt="${echapper(a.imageAlt || '')}" loading="lazy" decoding="async">${a.imageCredit ? `<figcaption>${window.BlogRendu.enLigne(a.imageCredit)}</figcaption>` : ''}</figure>` : '')
        + window.BlogRendu.versHtml(a.contenu);
    }
    const reponse = await fetch(fichier, { cache: 'no-cache' });
    if (!reponse.ok) throw new Error('HTTP ' + reponse.status);
    const page = new DOMParser().parseFromString(await reponse.text(), 'text/html');
    const corps = page.querySelector('.article-body');
    if (!corps) throw new Error('corps introuvable');
    corps.querySelectorAll('.article-date, .a-lire-aussi, script').forEach(n => n.remove());
    return corps.innerHTML;
  }

  // Page "Blog" : liste dépliable des articles publiés.
  function afficherListe(conteneur) {
    if (!conteneur) return;
    const publies = articlesPublies();
    conteneur.innerHTML = publies.map((a, i) => `
      <article class="blog-item" id="article-${i}">
        <button type="button" class="blog-item-tete" aria-expanded="false" aria-controls="article-corps-${i}" data-fichier="${echapper(a.fichier)}">
          <span class="blog-item-date">${dateLisible(a.date)}</span>
          <span class="blog-item-titre">${echapper(a.titre)}</span>
          <span class="blog-item-resume">${echapper(a.resume)}</span>
          <span class="blog-item-action"><span class="blog-item-libelle">Lire l'article</span> <span class="blog-item-fleche" aria-hidden="true">▾</span></span>
        </button>
        <div class="blog-item-corps article-body" id="article-corps-${i}" hidden></div>
      </article>`).join('');

    conteneur.querySelectorAll('.blog-item-tete').forEach(bouton => {
      bouton.addEventListener('click', async () => {
        const article = bouton.closest('.blog-item');
        const corps = article.querySelector('.blog-item-corps');
        const libelle = bouton.querySelector('.blog-item-libelle');
        const ouvert = bouton.getAttribute('aria-expanded') === 'true';
        if (ouvert) {
          corps.hidden = true;
          bouton.setAttribute('aria-expanded', 'false');
          article.classList.remove('ouvert');
          libelle.textContent = "Lire l'article";
          return;
        }
        if (!corps.dataset.charge) {
          corps.innerHTML = '<p class="blog-item-chargement">Chargement…</p>';
          corps.hidden = false;
          try {
            corps.innerHTML = await chargerCorps(bouton.dataset.fichier)
              + `<p class="blog-item-lien"><a href="${echapper(bouton.dataset.fichier)}">Ouvrir l'article sur sa propre page</a></p>`;
            corps.dataset.charge = '1';
          } catch (e) {
            corps.innerHTML = `<p>L'article n'a pas pu être chargé. <a href="${echapper(bouton.dataset.fichier)}">Ouvrir l'article</a></p>`;
          }
        }
        corps.hidden = false;
        bouton.setAttribute('aria-expanded', 'true');
        article.classList.add('ouvert');
        libelle.textContent = 'Replier';
      });
    });
  }

  // Page d'un article programmé : si sa date n'est pas encore arrivée, on
  // renvoie vers la liste des articles.
  function protegerArticle() {
    const date = document.body.getAttribute('data-publication');
    if (date && !estPublie(date)) {
      window.location.replace('infos-canines.html');
    }
  }

  // V10-006 : bloc "À lire aussi" en bas de chaque article. La page liste
  // les articles du même thème (data-articles) ; seuls les 3 premiers déjà
  // publiés s'affichent, pour ne jamais pointer vers un article programmé.
  function afficherALireAussi() {
    const bloc = document.querySelector('.a-lire-aussi');
    if (!bloc) return;
    const fichiers = (bloc.dataset.articles || '').split(',').filter(Boolean);
    // V10-025 : les nouveaux articles ont une adresse article.html?a=xxx
    const nomPage = (location.pathname.split('/').pop() || '');
    const page = nomPage === 'article.html' ? nomPage + '?a=' + (new URLSearchParams(location.search).get('a') || '') : nomPage;
    const choisis = fichiers
      .map(f => ARTICLES.find(a => a.fichier === f))
      .filter(a => a && estPublie(a.date))
      .slice(0, 3);
    // Moins de 3 articles publiés dans le même thème : on complète avec les
    // articles publiés les plus récents (jamais la page en cours).
    articlesPublies().forEach(a => {
      if (choisis.length < 3 && a.fichier !== page && !choisis.some(c => c.fichier === a.fichier)) choisis.push(a);
    });
    if (!choisis.length) return;
    bloc.querySelector('ul').innerHTML = choisis.map(a =>
      `<li><a href="${echapper(a.fichier)}">${echapper(a.titre)}</a><br><span>${echapper(a.resume)}</span></li>`).join('');
    bloc.hidden = false;
  }

  // V10-025 : remplace la liste de secours par celle de Firebase.
  function utiliser(liste) {
    ARTICLES = liste;
    window.BlogProgramme.ARTICLES = liste;
  }

  const ARTICLES_ORIGINE = ARTICLES.slice(); // pages blog-xxx.html d'origine (import dans l'admin)
  // V10-043 : page Blog, la liste mise en forme s'affiche tout de suite
  // (articles programmés dans le code), sans attendre Firebase. blog-public.js
  // ne la redessine ensuite que si Firebase apporte un changement.
  const listeImmediate = document.getElementById('blogListe');
  if (listeImmediate) afficherListe(listeImmediate);

  window.BlogProgramme = { afficherListe, protegerArticle, afficherALireAussi, estPublie, articlesPublies, utiliser, ARTICLES, ARTICLES_ORIGINE };
})();
