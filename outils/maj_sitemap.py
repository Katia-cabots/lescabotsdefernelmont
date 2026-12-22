# Projet : Les Cabots de Fernelmont — V10-033
# Met le sitemap à jour avec les articles du blog public.
# Lancé chaque jour par GitHub Actions (.github/workflows/sitemap-blog.yml).
# V10-025 : les articles sont lus dans Firebase (collection blog_public,
# modifiable dans l'admin), lecture publique sans connexion :
#   - article "publie" dont la date est passée : ajouté s'il manque ;
#   - article "supprime" (retiré du site) : enlevé du sitemap.
# Si Firebase ne répond pas, retour à la liste de secours de
# assets/blog-programme.js (ajouts seulement). Ne touche qu'à sitemap.xml.
import json, re, sys, urllib.request
from datetime import datetime
from zoneinfo import ZoneInfo

BASE = "https://katia-cabots.github.io/lescabotsdefernelmont/"
PROJET = "cabots-de-fernelmont-901ee"
aujourdhui = datetime.now(ZoneInfo("Europe/Brussels")).date().isoformat()


def lire_firebase():
    url = f"https://firestore.googleapis.com/v1/projects/{PROJET}/databases/(default)/documents:runQuery"
    corps = {"structuredQuery": {
        "from": [{"collectionId": "blog_public"}],
        "where": {"fieldFilter": {"field": {"fieldPath": "statut"}, "op": "IN",
                                  "value": {"arrayValue": {"values": [{"stringValue": "publie"}, {"stringValue": "supprime"}]}}}}}}
    req = urllib.request.Request(url, data=json.dumps(corps).encode(), headers={"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        reponses = json.load(r)
    articles = []
    for rep in reponses:
        d = rep.get("document")
        if not d:
            continue
        f = d.get("fields", {})
        val = lambda k: f.get(k, {}).get("stringValue", "")
        articles.append({"page": val("page"), "date": val("datePublication"), "statut": val("statut")})
    return articles


def lire_secours():
    js = open("assets/blog-programme.js", encoding="utf-8").read()
    lignes = re.findall(r'^\s*(\{"fichier":.*\})\s*,?\s*$', js, re.M)
    return [{"page": a["fichier"], "date": a["date"], "statut": "publie"} for a in map(json.loads, lignes)]


try:
    articles = lire_firebase()
    source = "Firebase"
    if not articles:
        raise ValueError("aucun article")
except Exception as e:
    print("Firebase indisponible (" + str(e) + "), liste de secours.")
    articles, source = lire_secours(), "secours"

sm = open("sitemap.xml", encoding="utf-8").read()
avant = sm
ajouts = retraits = 0
for a in sorted(articles, key=lambda a: a["date"]):
    adresse = BASE + a["page"].replace("&", "&amp;")
    if not re.fullmatch(r"[\w-]+\.html(\?a=[\w-]+)?", a["page"]) or not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a["date"]):
        continue
    present = f"<loc>{adresse}</loc>" in sm
    if a["statut"] == "publie" and a["date"] <= aujourdhui and not present:
        sm = sm.replace("</urlset>", f'  <url><loc>{adresse}</loc><lastmod>{a["date"]}</lastmod>'
                        '<changefreq>monthly</changefreq><priority>0.6</priority></url>\n</urlset>')
        ajouts += 1
    elif a["statut"] == "supprime" and present:
        sm = re.sub(r"\s*<url><loc>" + re.escape(adresse) + r"</loc>.*?</url>", "", sm, count=1, flags=re.S)
        retraits += 1

if sm != avant:
    open("sitemap.xml", "w", encoding="utf-8").write(sm)
print(f"Source : {source}. {ajouts} article(s) ajouté(s), {retraits} retiré(s).")
sys.exit(0)
