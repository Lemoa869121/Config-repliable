"""Découpe automatique des coupes de chaque page en nœuds (verre interrompu)."""
import json, sys
sys.path.insert(0, '/home/claude/outils/coupes')
from auto import verres
from extraire import noeud, K

def bande(segs, orient, c, lo, hi, gap=2.5, lmax=45):
    """Profondeur occupée par les profils autour de l'axe du verre c (coordonnée transversale)."""
    iv = []
    for s in segs:
        p = s['pts']
        xs = [q[0] for q in p]; ys = [q[1] for q in p]
        if orient == 'h':
            if max(xs) < lo or min(xs) > hi: continue
            a, b = min(ys), max(ys)
            if max(xs) - min(xs) > lmax and b - a < 0.01: continue
        else:
            if max(ys) < lo or min(ys) > hi: continue
            a, b = min(xs), max(xs)
            if max(ys) - min(ys) > lmax and b - a < 0.01: continue
        if b - a > lmax: continue
        iv.append((a, b))
    iv.sort()
    # union autour de c
    lo_d, hi_d = c - 1, c + 1
    changed = True
    while changed:
        changed = False
        for a, b in iv:
            if b >= lo_d - gap and a <= hi_d + gap and (a < lo_d or b > hi_d):
                lo_d, hi_d = min(lo_d, a), max(hi_d, b); changed = True
    return lo_d, hi_d

def etendue(segs, orient, d0, d1, lo, hi, lmax=45):
    vals = []
    for s in segs:
        p = s['pts']
        xs = [q[0] for q in p]; ys = [q[1] for q in p]
        if orient == 'h':
            if min(ys) < d0 - 0.01 or max(ys) > d1 + 0.01 or max(xs) < lo or min(xs) > hi: continue
            if max(xs) - min(xs) > lmax: continue
            vals += xs
        else:
            if min(xs) < d0 - 0.01 or max(xs) > d1 + 0.01 or max(ys) < lo or min(ys) > hi: continue
            if max(ys) - min(ys) > lmax: continue
            vals += ys
    return min(vals), max(vals)

def decouper(segs, orient, coupuresEnPlus=(), echelle=5):
    g = verres(segs, orient)
    groupes = {}
    for c1, c2, a, b in g: groupes.setdefault((c1, c2), []).append((a, b))
    (c1, c2), iv = max(groupes.items(), key=lambda kv: len(kv[1]))
    iv = sorted(set((round(a, 3), round(b, 3)) for a, b in iv))
    c = (c1 + c2) / 2
    lo, hi = iv[0][0] - 120, iv[-1][1] + 120 + (200 if coupuresEnPlus else 0)
    d0, d1 = bande(segs, orient, c, lo, hi)
    e0, e1 = etendue(segs, orient, d0, d1, lo, hi)
    coupures = [(iv[i][1] + iv[i + 1][0]) / 2 for i in range(len(iv) - 1) if iv[i + 1][0] - iv[i][1] < 4]
    bornes = [e0 - 0.5] + sorted(coupures + list(coupuresEnPlus)) + [e1 + 0.5]
    sens = 'h' if orient == 'h' else 'v'
    noeuds = [noeud(segs, sens, bornes[i], bornes[i + 1], d0 - 0.6, d1 + 0.6, c, echelle) for i in range(len(bornes) - 1)]
    return {'axe': c, 'bande': (d0, d1), 'bornes': bornes, 'noeuds': noeuds, 'epaisseurVerre': round((c2 - c1) * 25.4 / 72 * echelle, 1)}

if __name__ == '__main__':
    segs = json.load(open(sys.argv[1]))
    for o in ('h', 'v'):
        try:
            r = decouper(segs, o)
            print(o, 'axe %.2f bande %.2f..%.2f (%.1f..%.1f mm)' % (r['axe'], r['bande'][0], r['bande'][1], (r['bande'][0]-r['axe'])*K, (r['bande'][1]-r['axe'])*K),
                  'bornes', [round(b, 1) for b in r['bornes']], [n['longueur'] for n in r['noeuds']])
        except ValueError as e:
            print(o, 'aucune coupe', e)
