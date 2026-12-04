"""Détection automatique des coupes (verre interrompu) dans un plan Forster converti en segments."""
import json, sys
K = 25.4 / 72 * 5
def lignes(segs, orient, lmin=12):
    out = []
    for s in segs:
        p = s['pts']
        for i in range(len(p) - 1):
            (x1, y1), (x2, y2) = p[i], p[i + 1]
            if orient == 'h' and abs(y1 - y2) < 0.01 and abs(x2 - x1) >= lmin:
                out.append((round(y1, 2), min(x1, x2), max(x1, x2)))
            if orient == 'v' and abs(x1 - x2) < 0.01 and abs(y2 - y1) >= lmin:
                out.append((round(x1, 2), min(y1, y2), max(y1, y2)))
    return out
def verres(segs, orient, epaisseurs=(5.12, 5.16, 13.58, 13.6, 9.7), tol=0.12):
    L = lignes(segs, orient)
    par = {}
    for c, a, b in L: par.setdefault(c, []).append((a, b))
    res = []
    cs = sorted(par)
    for c1 in cs:
        for c2 in cs:
            e = c2 - c1
            if any(abs(e - t) < tol for t in epaisseurs):
                for a, b in par[c1]:
                    for a2, b2 in par[c2]:
                        if abs(a - a2) < 0.05 and abs(b - b2) < 0.05:
                            res.append((c1, c2, a, b))
    return res
if __name__ == '__main__':
    segs = json.load(open(sys.argv[1]))
    for o in ('h', 'v'):
        g = verres(segs, o)
        groupes = {}
        for c1, c2, a, b in g: groupes.setdefault((c1, c2), []).append((round(a, 2), round(b, 2)))
        for k, v in sorted(groupes.items()):
            if len(v) >= 2: print(o, k, round((k[1]-k[0])*K, 1), sorted(v))
