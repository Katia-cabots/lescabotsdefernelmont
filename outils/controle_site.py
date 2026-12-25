# Projet : Les Cabots de Fernelmont — V10-044
# Contrôles « en dur » lancés par GitHub Actions à chaque publication
# (.github/workflows/controle-site.yml). Échec = croix rouge sur GitHub.
# 1. Images : toute image du site est en WebP. Seules exceptions : favicons,
#    icône Apple et logo PNG (réseaux sociaux, PDF, notifications).
# 2. Tout fichier d'image cité dans le code existe.
# 3. Chaque page publique contient la règle de sécurité (CSP), sans 'unsafe-inline'
#    pour les scripts (V10-022).
# 4. Aucun onclick/onchange/oninput dans les pages ni dans le code (V10-022) :
#    utiliser data-on-click (assets/actions-securisees.js).
import glob, re, sys, os
EXCEPTIONS = {'073-favicon-32x32.png', '071-favicon-16x16.png', '068-apple-touch-icon.png', '083-logo.png'}
# Images déjà absentes avant la V10-020 (à fournir un jour), tolérées :
ABSENTES_CONNUES = {'anniv-25mars-gaufres-admin.jpg', 'anniv-31juillet-weshflemme-admin.jpg', 'anniv-compte-JN.jpg'}
erreurs = []
textes = [p for p in glob.glob('*.html') + glob.glob('assets/*.js') + glob.glob('assets/*.css') if '/vendor/' not in p]
for p in textes:
    s = open(p, encoding='utf-8').read()
    for m in re.finditer(r'assets/([0-9A-Za-z_-]+\.(jpe?g|png|webp|gif))', s):
        nom = m.group(1)
        if nom.endswith(('.jpg', '.jpeg', '.png', '.gif')) and nom not in EXCEPTIONS and nom not in ABSENTES_CONNUES:
            erreurs.append(f'{p} : {nom} doit être en WebP')
        if not os.path.exists('assets/' + nom) and nom not in ABSENTES_CONNUES:
            erreurs.append(f'{p} : fichier introuvable assets/{nom}')
for p in glob.glob('*.html'):
    if p.startswith('google') or p == 'corps-mail-invitation.html':
        continue
    contenu = open(p, encoding='utf-8').read()
    if 'Content-Security-Policy' not in contenu:
        erreurs.append(f'{p} : règle de sécurité (CSP) absente')
    elif "script-src 'self' 'unsafe-inline'" in contenu:
        erreurs.append(f'{p} : la CSP accepte encore les scripts écrits dans la page')
    if re.search(r'<script(?![^>]*\bsrc=)(?![^>]*ld\+json)[^>]*>\s*\S', contenu):
        erreurs.append(f'{p} : script écrit dans la page (à mettre dans un fichier .js)')
for p in textes:
    for m in re.finditer(r'\son(click|change|input|submit|load|error|keydown|keyup|focus|blur)\s*=\s*\\?["\']', open(p, encoding='utf-8').read()):
        erreurs.append(f'{p} : attribut on{m.group(1)}= interdit (utiliser data-on-{m.group(1)})')
# 5. Référencement (V10-027, étendu en V10-056 à toutes les pages indexées) :
#    titre pour Google 60 caractères maximum, description 155 maximum,
#    adresse canonique présente. Pages en « noindex » et fichier de
#    validation Google exclus.
import html as _html
for p in glob.glob('*.html'):
    contenu = open(p, encoding='utf-8').read()
    if 'noindex' in contenu.lower() or p.startswith('google') or p == 'article.html':
        continue
    if 'rel="canonical"' not in contenu:
        erreurs.append(f'{p} : adresse canonique absente')
    t = re.search(r'<title>(.*?)</title>', contenu, re.S)
    d = re.search(r'<meta name="description" content="([^"]*)"', contenu)
    if not t or len(_html.unescape(t.group(1)).strip()) > 60:
        erreurs.append(f'{p} : titre pour Google absent ou de plus de 60 caractères')
    if not d or len(_html.unescape(d.group(1))) > 155:
        erreurs.append(f'{p} : description pour Google absente ou de plus de 155 caractères')
# 6. Vidéos (V10-065) : uploadDate avec date, heure et fuseau horaire
#    (ex. 2026-11-23T08:00:00+01:00), sinon Search Console signale une erreur.
for p in glob.glob('*.html'):
    for m in re.finditer(r'"uploadDate"\s*:\s*"([^"]*)"', open(p, encoding='utf-8').read()):
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?([+-]\d{2}:\d{2}|Z)', m.group(1)):
            erreurs.append(f'{p} : uploadDate « {m.group(1)} » sans heure ni fuseau horaire')
# Logo HL d'Hélène (lien vers hexelya.web.app) obligatoire sur toutes les pages publiques — règle « en dur ».
PAGES_PRIVEES = {'admin.html', 'super.html', 'membre.html', 'espace-membre.html', 'corps-mail-invitation.html'}
for p in sorted(glob.glob('*.html') + glob.glob('blog/*.html')):
    nom = os.path.basename(p)
    if nom in PAGES_PRIVEES or nom.startswith('google'):
        continue
    s = open(p, encoding='utf-8').read()
    if not re.search(r'<a href="https://hexelya\.web\.app/index\.html"[^>]*>\s*<img[^>]*(badge-hl|badge-helene)', s):
        erreurs.append(f'{p} : logo HL (lien Hexelya) absent de cette page publique')
if erreurs:
    print('\n'.join(sorted(set(erreurs))))
    sys.exit(1)
print('Contrôle du site : OK')
