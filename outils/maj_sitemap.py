# Projet : Les Cabots de Fernelmont — V10-022
# Ajoute au sitemap les articles du blog dont la date de parution est passée.
# Lancé chaque lundi par GitHub Actions (.github/workflows/sitemap-blog.yml).
# Lecture seule sur tout le reste : ne touche qu'à sitemap.xml.
import json, re, sys
from datetime import datetime
from zoneinfo import ZoneInfo

BASE = "https://katia-cabots.github.io/lescabotsdefernelmont/"
aujourdhui = datetime.now(ZoneInfo("Europe/Brussels")).date().isoformat()

js = open("assets/blog-programme.js", encoding="utf-8").read()
articles = [json.loads(l) for l in re.findall(r'^\s*(\{"fichier":.*\})\s*,?\s*$', js, re.M)]
sm = open("sitemap.xml", encoding="utf-8").read()

ajouts = []
for a in sorted(articles, key=lambda a: a["date"]):
    if a["date"] <= aujourdhui and (BASE + a["fichier"]) not in sm:
        ajouts.append(f'  <url><loc>{BASE}{a["fichier"]}</loc><lastmod>{a["date"]}</lastmod>'
                      '<changefreq>monthly</changefreq><priority>0.6</priority></url>\n')

if not ajouts:
    print("Aucun nouvel article à ajouter.")
    sys.exit(0)
sm = sm.replace("</urlset>", "".join(ajouts) + "</urlset>")
open("sitemap.xml", "w", encoding="utf-8").write(sm)
print(f"{len(ajouts)} article(s) ajouté(s) au sitemap.")
