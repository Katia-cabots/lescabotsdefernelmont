/* Habillage de Noël : actif jusqu'au dimanche 3 janvier 2027 à 23 h (heure belge), puis plus rien.
   Lancé dans le <head> : la classe est posée avant le premier affichage (aucun saut).
   Décor dessiné en SVG/CSS (aucun émoji) : guirlande lumineuse, sapin, boules, neige.
   Tout est en position fixe et ne capte jamais les clics. Intensité réglée par --noel-fan (1 = site de Céline). */
(function () {
  var FIN = Date.UTC(2027, 0, 3, 22, 0, 0); /* 03/01/2027 23:00 à Bruxelles (UTC+1) */
  if (Date.now() >= FIN) return;
  var html = document.documentElement;
  html.classList.add('noel');
  var NS = 'http://www.w3.org/2000/svg';
  var COUL = ['#D7263D', '#F2C14E', '#2F9E5B', '#3A86FF', '#F2C14E'];
  function el(tag, attrs, parent) {
    var e = document.createElementNS(NS, tag);
    for (var k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function svg(cls, vb, parent) {
    var s = el('svg', { viewBox: vb, 'class': cls, 'aria-hidden': 'true', focusable: 'false' });
    parent.appendChild(s); return s;
  }
  var calme = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var fan = 0, zone;

  function guirlande() {
    var ancien = zone.querySelector('.noel-guirlande'); if (ancien) ancien.remove();
    var w = Math.max(window.innerWidth, 320), pas = fan ? 38 : 46, n = Math.ceil(w / pas) + 1;
    var s = svg('noel-guirlande', '0 0 ' + (n * pas) + ' 26', zone);
    s.setAttribute('preserveAspectRatio', 'xMinYMin slice');
    var d = 'M0 4';
    for (var i = 0; i < n; i++) d += ' Q' + (i * pas + pas / 2) + ' 14 ' + ((i + 1) * pas) + ' 4';
    el('path', { d: d, fill: 'none', stroke: '#2B3A2E', 'stroke-width': '1.6' }, s);
    for (var j = 0; j < n; j++) {
      var x = j * pas + pas / 2, g = el('g', { 'class': 'noel-ampoule', transform: 'translate(' + x + ' 9)' }, s);
      g.style.animationDelay = ((j % 5) * 0.35).toFixed(2) + 's';
      el('rect', { x: '-2.2', y: '0', width: '4.4', height: '3.4', rx: '0.8', fill: '#55604F' }, g);
      el('ellipse', { cx: '0', cy: '8.2', rx: '3.8', ry: '5.6', fill: COUL[j % COUL.length] }, g);
      el('ellipse', { cx: '-1.2', cy: '6.4', rx: '1', ry: '1.8', fill: '#fff', opacity: '.55' }, g);
    }
  }

  function boule(x, longueur, coul, rayon, delai) {
    var b = document.createElement('div');
    b.className = 'noel-boule';
    b.style.left = x; b.style.height = (longueur + rayon * 2 + 8) + 'px'; b.style.animationDelay = delai + 's';
    var s = svg('', '0 0 ' + (rayon * 2 + 4) + ' ' + (longueur + rayon * 2 + 8), b);
    s.setAttribute('width', rayon * 2 + 4); s.setAttribute('height', longueur + rayon * 2 + 8);
    var c = rayon + 2;
    el('line', { x1: c, y1: 0, x2: c, y2: longueur, stroke: '#8A7A55', 'stroke-width': '1' }, s);
    el('rect', { x: c - 3, y: longueur, width: 6, height: 5, rx: 1, fill: '#C9A13B' }, s);
    el('circle', { cx: c, cy: longueur + 5 + rayon, r: rayon, fill: coul }, s);
    el('path', { d: 'M' + (c - rayon + 2) + ' ' + (longueur + 5 + rayon) + ' Q' + c + ' ' + (longueur + 5 + rayon + 4) + ' ' + (c + rayon - 2) + ' ' + (longueur + 5 + rayon), fill: 'none', stroke: '#F2C14E', 'stroke-width': '1.4', opacity: '.8' }, s);
    el('circle', { cx: c - rayon * 0.35, cy: longueur + 5 + rayon * 0.6, r: rayon * 0.28, fill: '#fff', opacity: '.45' }, s);
    zone.appendChild(b);
  }

  function sapin() {
    var s = svg('noel-sapin', '0 0 100 128', zone);
    el('rect', { x: '43', y: '106', width: '14', height: '16', rx: '2', fill: '#6B4A2E' }, s);
    el('path', { d: 'M50 14 L80 52 H66 L88 80 H72 L94 108 H6 L28 80 H12 L34 52 H20 Z', fill: '#1F6B3A' }, s);
    el('path', { d: 'M50 14 L80 52 H66 L88 80 H72 L94 108 H50 Z', fill: '#185A30' }, s);
    el('path', { d: 'M26 60 Q52 70 74 56 M18 88 Q50 100 82 84', fill: 'none', stroke: '#F2C14E', 'stroke-width': '1.6', opacity: '.85' }, s);
    var pts = [[34, 58], [50, 64], [66, 56], [24, 86], [42, 94], [58, 92], [76, 86], [50, 40], [30, 100], [70, 100]];
    pts.forEach(function (p, i) {
      var c = el('circle', { cx: p[0], cy: p[1], r: i % 3 ? 3 : 4.2, fill: COUL[i % COUL.length], 'class': i % 2 ? 'noel-lumiere' : '' }, s);
      c.style.animationDelay = (i * 0.27).toFixed(2) + 's';
    });
    var etoile = el('path', { d: 'M50 2 L53.5 10.5 L62.5 11 L55.5 16.8 L57.8 25.5 L50 20.6 L42.2 25.5 L44.5 16.8 L37.5 11 L46.5 10.5 Z', fill: '#F2C14E', 'class': 'noel-etoile' }, s);
    etoile.setAttribute('stroke', '#C9A13B');
  }

  function neige() {
    var n = (window.innerWidth < 700 ? 10 : 18) + (fan ? 10 : 0);
    for (var i = 0; i < n; i++) {
      var f = document.createElement('span');
      f.className = 'noel-flocon';
      var t = 4 + Math.random() * 6;
      f.style.left = (Math.random() * 100).toFixed(1) + '%';
      f.style.width = f.style.height = t.toFixed(1) + 'px';
      f.style.animationDuration = (11 + Math.random() * 9).toFixed(1) + 's, ' + (3 + Math.random() * 3).toFixed(1) + 's';
      f.style.animationDelay = (-Math.random() * 20).toFixed(1) + 's, 0s';
      f.style.opacity = (0.55 + Math.random() * 0.4).toFixed(2);
      zone.appendChild(f);
    }
  }

  function decor() {
    if (document.querySelector('.noel-decor')) return;
    fan = parseFloat(getComputedStyle(html).getPropertyValue('--noel-fan')) || 0;
    zone = document.createElement('div');
    zone.className = 'noel-decor' + (fan ? ' noel-fan' : '');
    zone.setAttribute('aria-hidden', 'true');
    guirlande();
    var boules = fan ? [['4px', 40, '#D7263D', 12, 0], ['30px', 86, '#F2C14E', 9, 0.8], ['52px', 24, '#2F9E5B', 8, 0.4],
                         ['calc(100% - 32px)', 36, '#2F9E5B', 12, 0.6], ['calc(100% - 54px)', 90, '#D7263D', 9, 0.2], ['calc(100% - 74px)', 20, '#F2C14E', 7, 1]]
                     : [['6px', 40, '#D7263D', 11, 0], ['32px', 80, '#F2C14E', 8, 0.7],
                        ['calc(100% - 32px)', 36, '#2F9E5B', 11, 0.5], ['calc(100% - 56px)', 76, '#D7263D', 8, 0.2]];
    boules.forEach(function (b) { boule(b[0], b[1], b[2], b[3], b[4]); });
    sapin();
    if (!calme) neige();
    document.body.appendChild(zone);
    var t; window.addEventListener('resize', function () { clearTimeout(t); t = setTimeout(guirlande, 250); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', decor); else decor();
  setTimeout(function () {
    if (Date.now() >= FIN) { html.classList.remove('noel'); var z = document.querySelector('.noel-decor'); if (z) z.remove(); }
  }, Math.min(FIN - Date.now(), 2147483000));
})();
