"""Extrait les « nœuds » de coupe des plans Forster (PDF → SVG pdftocairo) vers data/coupes.json.
Chaque nœud : morceau de coupe entre deux coupures du verre ; coordonnées en mm réels (échelle 1:5) :
u = le long de la coupe depuis la coupure de début, v = profondeur depuis l'axe du verre.
Usage : python3 extraire.py  (lit /tmp/coupes/*.json produits par segs.py)"""
import json, sys
sys.path.insert(0, '/home/claude/outils/coupes')
K = 25.4 / 72 * 5          # pt → mm réels (plan au 1:5)

def clip(p, q, x0, y0, x1, y1):
    (ax, ay), (bx, by) = p, q
    t0, t1 = 0.0, 1.0
    dx, dy = bx - ax, by - ay
    for pp, qq in ((-dx, ax - x0), (dx, x1 - ax), (-dy, ay - y0), (dy, y1 - ay)):
        if pp == 0:
            if qq < 0: return None
        else:
            r = qq / pp
            if pp < 0:
                if r > t1: return None
                t0 = max(t0, r)
            else:
                if r < t0: return None
                t1 = min(t1, r)
    return (ax + t0 * dx, ay + t0 * dy), (ax + t1 * dx, ay + t1 * dy)

def noeud(segs, sens, a0, a1, d0, d1, dref):
    """sens 'h' : coupe horizontale (u = x page, v = y page) ; 'v' : coupe verticale (u = y page, v = x page)."""
    if sens == 'h': x0, y0, x1, y1 = a0, d0, a1, d1
    else: x0, y0, x1, y1 = d0, a0, d1, a1
    polys = []
    for s in segs:
        pts = s['pts']; cur = None
        for i in range(len(pts) - 1):
            c = clip(pts[i], pts[i + 1], x0, y0, x1, y1)
            if not c: cur = None; continue
            a, b = c
            if abs(a[0] - b[0]) < 1e-4 and abs(a[1] - b[1]) < 1e-4: continue
            if cur is not None and abs(cur[-1][0] - a[0]) < 1e-3 and abs(cur[-1][1] - a[1]) < 1e-3:
                cur.append(b)
            else:
                cur = [a, b]; polys.append(cur)
    def uv(p):
        x, y = p
        return ((x - a0) * K, (y - dref) * K) if sens == 'h' else ((y - a0) * K, (x - dref) * K)
    d = []
    for pl in polys:
        q = [uv(p) for p in pl]
        # simplification : points trop proches supprimés (0,05 mm)
        r = [q[0]]
        for pt in q[1:-1]:
            if abs(pt[0] - r[-1][0]) + abs(pt[1] - r[-1][1]) >= 0.05: r.append(pt)
        r.append(q[-1])
        d.append('M' + ' '.join('%.1f %.1f' % p for p in r))
    return {'longueur': round((a1 - a0) * K, 2), 'd': ''.join(d)}

xg = json.load(open('/tmp/coupes/xg.json'))
up1 = json.load(open('/tmp/coupes/up1.json'))
up2 = json.load(open('/tmp/coupes/up2.json'))
CC = dict(sens='h', d0=657.0, d1=693.0, dref=683.44)
AA = dict(sens='v', d0=83.0, d1=128.5, dref=95.98)
AU = dict(sens='v', d0=82.0, d1=138.0, dref=101.99)
res = {
  'source': 'Plans Forster Pro : objet XG61202A Pos 002 (Presto corps 50, coupes A-A et C-C) et objet UP Pos 001 / 002 (Unico 50, coupe A-A), 02/12/2026. Extraction : outils/coupes/extraire.py (hors dépôt).',
  'unite': 'mm réels ; u le long de la coupe, v profondeur depuis l\'axe du verre ; nœuds découpés au milieu des coupures du verre',
  'presto-50': {
    'horizontale': {
      'mur-T': noeud(xg, a0=296.0, a1=403.81, **CC),
      'jonction-TZ': noeud(xg, a0=403.81, a1=554.425, **CC),
      'jonction-ZT': noeud(xg, a0=554.425, a1=705.395, **CC),
      'jambage': noeud(xg, a0=856.125, a1=951.5, **CC)
    },
    'verticale': {
      'haut': noeud(xg, a0=83.0, a1=191.46, **AA),
      'traverse-02535': noeud(xg, a0=191.46, a1=291.18, **AA),
      'traverse-32852': noeud(xg, a0=291.18, a1=423.18, **AA),
      'bas': noeud(xg, a0=423.18, a1=523.5, **AA)
    }
  },
  'unico-50': {
    'verticale': {
      'haut': noeud(up1, a0=82.0, a1=191.58, **AU),
      'traverse-531752': noeud(up1, a0=191.58, a1=323.34, **AU),
      'traverse-531732': noeud(up2, a0=191.58, a1=312.1, **AU),
      'bas': noeud(up1, a0=323.34, a1=431.0, **AU)
    }
  }
}
json.dump(res, open('/home/claude/config-repliable/data/coupes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
import os
print(os.path.getsize('/home/claude/config-repliable/data/coupes.json'))
for g in ('presto-50', 'unico-50'):
    for s, nn in res[g].items():
        for k, n in nn.items(): print(g, s, k, n['longueur'], len(n['d']))
