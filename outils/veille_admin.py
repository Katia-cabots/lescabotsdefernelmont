"""RÈGLE FIXE D'HÉLÈNE (tous ses sites) : si ni l'admin ni le super admin ne se sont
connectés depuis 6 mois, le site est mis hors ligne sur GitHub (GitHub Pages désactivé :
rien n'est supprimé, le dépôt et les données restent intacts). Alerte un mois avant.
Lancé chaque mois par .github/workflows/veille-admin.yml. La date lue est publique et ne
contient rien d'autre (document public/activite_admin, écrit à chaque connexion admin)."""
import json, os, sys, urllib.request, urllib.error, datetime

PROJET = os.environ['PROJET']
REPO = os.environ['GITHUB_REPOSITORY']
GH = os.environ.get('GITHUB_TOKEN', '')
PAGES = os.environ.get('PAGES_TOKEN', '')
maintenant = datetime.datetime.now(datetime.timezone.utc)

def mois_avant(d, n):
    m = d.month - n; a = d.year + (m - 1) // 12; m = (m - 1) % 12 + 1
    return d.replace(year=a, month=m, day=min(d.day, 28))

def gh(methode, chemin, jeton, corps=None):
    req = urllib.request.Request('https://api.github.com' + chemin, method=methode,
        data=json.dumps(corps).encode() if corps is not None else None,
        headers={'Authorization': 'Bearer ' + jeton, 'Accept': 'application/vnd.github+json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            t = r.read(); return r.status, (json.loads(t) if t else {})
    except urllib.error.HTTPError as e:
        return e.code, {}

def ticket(titre, texte):
    code, liste = gh('GET', f'/repos/{REPO}/issues?state=open&per_page=100', GH)
    if code == 200 and any(i.get('title') == titre for i in liste):
        return
    gh('POST', f'/repos/{REPO}/issues', GH, {'title': titre, 'body': texte})

def etat(texte, derniere):
    os.makedirs('outils', exist_ok=True)
    with open('outils/veille-admin.json', 'w', encoding='utf-8') as f:
        json.dump({'derniereVerification': maintenant.strftime('%Y-%m-%d'), 'derniereConnexionAdmin': derniere, 'etat': texte}, f, ensure_ascii=False, indent=1)
    print(texte)

def controle_jeton():
    """Vérifie, sans rien modifier, que PAGES_TOKEN est présent et accepté par GitHub pour ce dépôt."""
    if not PAGES:
        print('::warning::Secret PAGES_TOKEN absent : la mise hors ligne après 6 mois ne pourra pas se faire.')
        return False
    code, _ = gh('GET', f'/repos/{REPO}/pages', PAGES)
    if code == 200:
        print('Jeton PAGES_TOKEN reconnu par GitHub pour ce dépôt (accès Pages).')
        return True
    print(f'::warning::Jeton PAGES_TOKEN refusé ({code}) : vérifier le dépôt choisi et les droits Pages + Administration.')
    return False

JETON_OK = controle_jeton()

url = f'https://firestore.googleapis.com/v1/projects/{PROJET}/databases/(default)/documents/public/activite_admin'
try:
    with urllib.request.urlopen(url, timeout=30) as r:
        doc = json.load(r)
except urllib.error.HTTPError as e:
    if e.code == 404:
        etat('Aucune connexion admin enregistrée pour l’instant : rien à faire.', None); sys.exit(0)
    print(f'::error::Lecture impossible ({e.code}) : les règles Firestore publiées ne permettent pas de lire public/activite_admin.'); sys.exit(1)

derniere = datetime.datetime.fromisoformat(doc['fields']['derniere']['timestampValue'].replace('Z', '+00:00'))
jour = derniere.strftime('%Y-%m-%d')
if derniere > mois_avant(maintenant, 5):
    etat(f'Site actif : dernière connexion admin le {jour}.', jour); sys.exit(0)
if derniere > mois_avant(maintenant, 6):
    ticket('Site bientôt hors ligne : aucune connexion admin depuis 5 mois',
           f'Dernière connexion de l’admin ou du super admin : {jour}. Sans connexion avant 6 mois, le site sera mis hors ligne sur GitHub (rien n’est supprimé). Il suffit de se connecter à l’espace admin pour l’éviter.')
    etat(f'Alerte : aucune connexion admin depuis 5 mois (dernière le {jour}).', jour); sys.exit(0)
if not PAGES:
    ticket('Mise hors ligne impossible : jeton PAGES_TOKEN manquant',
           f'Aucune connexion admin depuis 6 mois (dernière le {jour}). Le site devait être mis hors ligne, mais le secret PAGES_TOKEN n’existe pas dans ce dépôt.')
    etat(f'Hors ligne demandé mais impossible (jeton manquant). Dernière connexion admin le {jour}.', jour)
    print('::error::Secret PAGES_TOKEN manquant'); sys.exit(1)
code, _ = gh('DELETE', f'/repos/{REPO}/pages', PAGES)
if code in (204, 404):
    ticket('Site mis hors ligne : aucune connexion admin depuis 6 mois',
           f'Dernière connexion admin le {jour}. GitHub Pages a été désactivé : le site n’est plus visible sur internet, mais rien n’est supprimé. Pour le remettre en ligne : Settings > Pages > Source « Deploy from a branch », branche main, dossier racine.')
    etat(f'Site mis hors ligne (GitHub Pages désactivé). Dernière connexion admin le {jour}.', jour); sys.exit(0)
print(f'::error::Désactivation de GitHub Pages refusée ({code}) : vérifier les droits du jeton PAGES_TOKEN.'); sys.exit(1)
