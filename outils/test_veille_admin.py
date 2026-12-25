import json, sys, io, os, datetime, runpy, urllib.request, urllib.error
def run(derniere_jours, pages=''):
    os.environ.update(PROJET='p', GITHUB_REPOSITORY='o/r', GITHUB_TOKEN='g', PAGES_TOKEN=pages)
    appels=[]
    class R(io.BytesIO):
        status=200
        def __enter__(s): return s
        def __exit__(s,*a): pass
    def fake(req, timeout=0):
        u = req if isinstance(req,str) else req.full_url
        m = 'GET' if isinstance(req,str) else req.get_method()
        appels.append((m,u))
        if 'firestore' in u:
            if derniere_jours is None: raise urllib.error.HTTPError(u,404,'',{},None)
            d=(datetime.datetime.now(datetime.timezone.utc)-datetime.timedelta(days=derniere_jours)).isoformat().replace('+00:00','Z')
            return R(json.dumps({'fields':{'derniere':{'timestampValue':d}}}).encode())
        if m=='DELETE': r=R(b''); r.status=204; return r
        return R(b'[]')
    urllib.request.urlopen=fake
    try: runpy.run_path('veille_admin.py'); code=0
    except SystemExit as e: code=e.code
    return code, [a for a in appels if 'firestore' not in a[1]]
os.chdir(os.path.dirname(os.path.abspath(__file__)))
ok=0
def t(n,c):
    global ok
    print(('OK  ' if c else 'ECHEC ')+n); ok+= c
c,a=run(30); t('actif : rien', c==0 and not a)
c,a=run(160); t('5 mois : alerte', c==0 and ('POST','https://api.github.com/repos/o/r/issues') in a and not any(m=='DELETE' for m,_ in a))
c,a=run(200); t('6 mois sans jeton : échec + ticket', c==1 and not any(m=='DELETE' for m,_ in a))
c,a=run(200,'x'); t('6 mois avec jeton : Pages désactivé', c==0 and ('DELETE','https://api.github.com/repos/o/r/pages') in a)
c,a=run(None); t('aucune trace : rien', c==0 and not a)
c,a=run(30,'x'); t('actif avec jeton : contrôle du jeton seulement', c==0 and a==[('GET','https://api.github.com/repos/o/r/pages')])
print('GLOBAL', ok, '/6')
