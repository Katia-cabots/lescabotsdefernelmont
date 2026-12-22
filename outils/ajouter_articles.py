# Projet : Les Cabots de Fernelmont — V10-034
# Ajoute des articles au blog public à partir d'un fichier texte au format du
# « Prompt rédaction articles blog Cabots » (SLUG / DATE / TITRE / DESC /
# ENBREF / --- / texte en mise en forme simple). Plusieurs articles par
# fichier : chaque article commence par une ligne « SLUG: ».
#
#   python3 outils/ajouter_articles.py articles.txt            (vérifie seulement)
#   python3 outils/ajouter_articles.py articles.txt --ecrire   (crée les pages)
#
# Pour chaque article : contrôle (titre 60, description 155, date, liens
# internes autorisés, mots et tournures d'IA interdits), page blog-xxx.html
# créée à partir d'un article existant, ajout dans assets/blog-programme.js.
# Ensuite : monter la version, docs/HISTORIQUE.md, outils/controle_site.py,
# tests, publication (voir la skill de publication des articles).
import html, json, os, re, sys

MODELE = 'blog-consoler-chien-qui-a-peur.html'
BASE = 'https://katia-cabots.github.io/lescabotsdefernelmont/'
MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août',
        'septembre', 'octobre', 'novembre', 'décembre']
INTERDITS = ['—', 'constitue', 'essentiel', 'crucial', 'primordial', 'incontournable', 'véritable',
             'renforc', 'favoris', 'optimis', 'valoris', 'au cœur de', 'dans un monde où',
             'il est important de noter', "n'hésitez", 'découvrez', 'en résumé', 'en conclusion',
             "il ne s'agit pas", 'non seulement', 'compagnon', 'dimanche prochain']
LIEN_OK = re.compile(r'(activites|contact|tarifs|blog-[a-z0-9-]+)\.html(#[\w-]+)?')


def esc(t):
    return html.escape(t, quote=True)


def en_ligne(t):
    h = esc(t)
    h = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', h)
    def lien(m):
        url = html.unescape(m.group(2))
        if not LIEN_OK.fullmatch(url):
            raise ValueError('lien non autorisé : ' + url)
        if url.startswith('blog-') and not os.path.exists(url.split('#')[0]) and url not in NOUVELLES:
            raise ValueError('article lié introuvable : ' + url)
        return f'<a href="{esc(url)}">{m.group(1)}</a>'
    return re.sub(r'\[([^\]]+)\]\(([^)\s]+)\)', lien, h)


def vers_html(txt):
    out, para, liste = [], [], None
    def fin_para():
        nonlocal para
        if para:
            out.append(f'<p>{en_ligne(" ".join(para))}</p>'); para = []
    def fin_liste():
        nonlocal liste
        if liste:
            out.append(f'<{liste[0]}>' + ''.join(f'<li>{en_ligne(i)}</li>' for i in liste[1]) + f'</{liste[0]}>'); liste = None
    for l in txt.split('\n'):
        l = l.strip()
        if not l:
            fin_para(); fin_liste(); continue
        m = re.match(r'^(#{2,3})\s+(.+)$', l)
        if m:
            fin_para(); fin_liste(); n = len(m.group(1)); out.append(f'<h{n}>{en_ligne(m.group(2))}</h{n}>'); continue
        m = re.match(r'^[-*]\s+(.+)$', l) or re.match(r'^\d+[.)]\s+(.+)$', l)
        if m:
            fin_para(); genre = 'ul' if l[0] in '-*' else 'ol'
            if liste and liste[0] != genre: fin_liste()
            liste = liste or [genre, []]; liste[1].append(m.group(1)); continue
        fin_liste(); para.append(l)
    fin_para(); fin_liste()
    return '\n'.join(out)


def lire(fichier):
    brut = open(fichier, encoding='utf-8').read().replace('\r\n', '\n')
    blocs = re.split(r'\n(?=SLUG: )', '\n' + brut)
    arts = []
    for b in blocs:
        if not b.strip().startswith('SLUG:'):
            continue
        tete, corps = b.strip().split('\n---\n', 1)
        m = dict(re.findall(r'^(\w+): (.*)$', tete, re.M))
        m['CORPS'] = corps.strip()
        arts.append(m)
    return arts


def verifier(a):
    err = []
    if not re.fullmatch(r'blog-[a-z0-9-]{3,80}', a.get('SLUG', '')): err.append('SLUG invalide')
    try:
        from datetime import date as _d
        _d.fromisoformat(a.get('DATE', ''))
    except ValueError:
        err.append('DATE invalide')
    for url in re.findall(r'\]\(([^)\s]+)\)', a.get('CORPS', '')):
        if not LIEN_OK.fullmatch(url): err.append('lien non autorisé : ' + url)
    if not a.get('TITRE') or len(a['TITRE']) > 60: err.append(f"TITRE de {len(a.get('TITRE', ''))} caractères (60 max)")
    if not a.get('DESC') or len(a['DESC']) > 155: err.append(f"DESC de {len(a.get('DESC', ''))} caractères (155 max)")
    if not a.get('ENBREF'): err.append('ENBREF manquant')
    texte = (a.get('CORPS', '') + ' ' + a.get('DESC', '') + ' ' + a.get('ENBREF', '')).lower()
    trouves = [w for w in INTERDITS if w.lower() in texte]
    if trouves: err.append('mots ou tournures interdits : ' + ', '.join(trouves))
    if os.path.exists(a.get('SLUG', '') + '.html'): err.append('la page existe déjà')
    return err


def generer(a, version):
    titre, desc, date, F = a['TITRE'], a['DESC'], a['DATE'], a['SLUG'] + '.html'
    p = open(MODELE, encoding='utf-8').read()
    p = re.sub(r'<title>.*?</title>', lambda _: f'<title>{esc(titre)}</title>', p, count=1)
    p = re.sub(r'<meta name="description" content="[^"]*">', lambda _: f'<meta name="description" content="{esc(desc)}">', p, count=1)
    p = re.sub(r'<meta property="og:title" content="[^"]*">', lambda _: f'<meta property="og:title" content="{esc(titre)}">', p, count=1)
    p = re.sub(r'<meta property="og:description" content="[^"]*"', lambda _: f'<meta property="og:description" content="{esc(desc)}"', p, count=1)
    p = p.replace(MODELE, F)
    p = re.sub(r'(<meta property="og:image" content=")[^"]*', r'\g<1>' + BASE + 'assets/083-logo.png', p, count=1)
    p = re.sub(r'(<meta name="twitter:image" content=")[^"]*', r'\g<1>' + BASE + 'assets/083-logo.png', p, count=1)
    p = re.sub(r'("@type": "Article",\s*"headline": )"[^"]*"(,\s*"image": )"[^"]*"(,\s*"description": )"[^"]*"',
               lambda m: m.group(1) + json.dumps(titre, ensure_ascii=False) + m.group(2) + json.dumps(BASE + 'assets/083-logo.png') + m.group(3) + json.dumps(desc, ensure_ascii=False), p)
    p = re.sub(r'("@type": "ListItem", "position": 3, "name": )"[^"]*"', lambda m: m.group(1) + json.dumps(titre, ensure_ascii=False), p)
    p = re.sub(r'"datePublished": "[^"]*"', f'"datePublished": "{date}"', p)
    p = re.sub(r'"dateModified": "[^"]*"', f'"dateModified": "{date}"', p)
    p = re.sub(r'<body data-publication="[^"]*">', f'<body data-publication="{date}">', p, count=1)
    p = re.sub(r'(<section class="page-hero">.*?<h1>).*?(</h1>)', lambda m: m.group(1) + html.escape(titre, quote=False) + m.group(2), p, count=1, flags=re.S)
    a0, b0 = p.index('<div class="article-body">'), p.index('<aside class="a-lire-aussi"')
    j, mo, an = int(date[8:]), MOIS[int(date[5:7]) - 1], date[:4]
    corps = f'<p><strong>En bref :</strong> {en_ligne(a["ENBREF"])}</p>\n' + vers_html(a['CORPS'])
    p = p[:a0] + f'<div class="article-body">\n<p class="article-date">Publié le {j} {mo} {an} · par Katia</p>\n\n{corps}\n\n' + p[b0:]
    liens = [u for u in dict.fromkeys(re.findall(r'\]\((blog-[a-z0-9-]+\.html)\)', a['CORPS']))][:4] or ['blog-signaux-stress-chien.html', 'blog-education-positive.html']
    p = re.sub(r'<aside class="a-lire-aussi" data-articles="[^"]*"', f'<aside class="a-lire-aussi" data-articles="{",".join(liens)}"', p, count=1)
    p = re.sub(r'— V10-\d+ -->', f'— {version} -->', p, count=1)
    open(F, 'w', encoding='utf-8').write(p)
    return {"fichier": F, "date": date, "titre": titre, "resume": desc}


if __name__ == '__main__':
    if len(sys.argv) < 2:
        sys.exit(__doc__ if __doc__ else 'usage : ajouter_articles.py fichier.txt [--ecrire]')
    arts = lire(sys.argv[1])
    NOUVELLES = {a['SLUG'] + '.html' for a in arts}
    total = 0
    for a in arts:
        e = verifier(a)
        total += len(e)
        print(('OK   ' if not e else 'ERR  ') + a.get('SLUG', '?') + ' ' + a.get('DATE', '') + ('' if not e else ' -> ' + ' ; '.join(e)))
    if total or '--ecrire' not in sys.argv:
        sys.exit(1 if total else 0)
    version = re.search(r"VERSION_SITE = '([^']+)'", open('assets/version.js', encoding='utf-8').read()).group(1)
    ajoutes = [generer(a, version) for a in sorted(arts, key=lambda x: x['DATE'])]
    js = open('assets/blog-programme.js', encoding='utf-8').read()
    lignes = re.findall(r'^\s*\{"fichier":.*\},?\s*$', js, re.M)
    fin = js.index(lignes[-1]) + len(lignes[-1])
    if not lignes[-1].rstrip().endswith(','):
        js = js[:fin] + ',' + js[fin:]; fin += 1
    js = js[:fin] + ''.join('\n    ' + json.dumps(x, ensure_ascii=False) + ',' for x in ajoutes) + js[fin:]
    open('assets/blog-programme.js', 'w', encoding='utf-8').write(js)
    for x in ajoutes:
        print('créé :', x['fichier'], x['date'])
