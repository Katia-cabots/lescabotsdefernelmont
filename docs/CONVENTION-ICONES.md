# Icônes du site (pas d'émoji)

Version du site : **V10-013** (22/12/2026)

## Règle

Aucun émoji dans le code : pages, admin, espace membre, messages créés par le JavaScript, PDF, e-mails. Toujours une icône dessinée aux couleurs du site, ou rien si l'icône n'apporte rien. Dans un e-mail ou un texte enregistré dans Firestore (message à un membre, alerte du navigateur), rien. Les flèches typographiques (→) restent permises. Les textes écrits par les membres ou par Katia ne sont jamais modifiés.

## Jeu d'icônes

- **Lucide** (licence ISC, `assets/icons/LICENSE-lucide.txt`), source : paquet npm `lucide-static`.
- Une seule taille : 16 px. Même trait : 1,8. Couleur : celle du texte voisin (`currentColor`), ou l'or du site avec la classe `ico-or`.
- Le dessin est dans `assets/style.css`, bloc « V10-013 — ICÔNES » : une classe `.ico-NOM` par icône (SVG en masque CSS). Rien n'est chargé depuis un CDN.
- Les tuiles des onglets (admin, espace membre) gardent leurs SVG intégrés (V10-011, V10-012).

## Utilisation

```html
<i class="ico ico-calendar" aria-hidden="true"></i> Texte
```

En JavaScript : `icone('calendar')` (`assets/icones.js`) renvoie la même balise.

## Ajouter une icône

1. `npm pack lucide-static`, prendre le SVG voulu dans `package/icons/`.
2. Ajouter une ligne `.ico-NOM { --ico: url("data:image/svg+xml,…"); }` dans le bloc des icônes de `assets/style.css` : SVG avec `stroke='black'`, `stroke-width='1.8'`, guillemets simples, caractères `<`, `>`, `#`, `%` encodés (`%3C`, `%3E`, `%23`, `%25`).

## Contrôle avant chaque publication

Chercher les émojis (plages Unicode U+1F300 à U+1FAFF, U+2600 à U+27BF, et U+FE0F) dans tous les fichiers sauf `assets/vendor/` : il ne doit en rester aucun.
