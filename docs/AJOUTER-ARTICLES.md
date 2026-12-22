# Ajouter des articles au blog public

1. Faire rédiger les articles avec le prompt `docs/PROMPT-REDACTION-ARTICLES.md` (format SLUG / DATE / TITRE / DESC / ENBREF / --- / texte).
2. Si le texte vient d'ailleurs, le réécrire d'abord avec la skill « réécriture sans motifs d'IA », puis le mettre à ce format.
3. Rythme : un article par semaine, le lundi. Une fête (Saint-Valentin, Pâques…) peut paraître le jour même ; l'annonce de fin d'article commence par « La semaine prochaine : ».
4. `python3 outils/ajouter_articles.py articles.txt` : vérification (titre 60, description 155, date, liens internes, mots et tournures d'IA interdits).
5. `python3 outils/ajouter_articles.py articles.txt --ecrire` : crée les pages `blog-xxx.html` et les ajoute à `assets/blog-programme.js`.
6. Monter la version, noter dans `docs/HISTORIQUE.md`, lancer `outils/controle_site.py`, tester la veille et le jour de parution (horloge simulée), publier.
7. Les articles s'importent ensuite dans l'admin (Blog > Blog public > « Importer les articles ») pour être modifiables par Katia et Hélène. Katia relit avant parution (articles signés « par Katia »).
