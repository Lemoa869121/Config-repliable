"""Extraction des segments vectoriels d'un SVG produit par pdftocairo (coordonnées page, y vers le bas)."""
import re, json, sys
NUM = r'-?\d+(?:\.\d+)?'
def segments(fichier):
    s = open(fichier).read()
    body = s[s.index('</defs>'):]
    out = []
    for m in re.finditer(r'<path([^>]*)>', body):
        a = m.group(1)
        d = re.search(r' d="([^"]*)"', a)
        if not d: continue
        t = re.search(r'transform="matrix\(([^)]*)\)"', a)
        mat = [float(x) for x in t.group(1).split(',')] if t else [1, 0, 0, 1, 0, 0]
        fill = re.search(r'fill="([^"]*)"', a); fill = fill.group(1) if fill else ''
        sw = re.search(r'stroke-width="([^"]*)"', a); sw = float(sw.group(1)) if sw else 0
        toks = re.findall(r'[MLCZ]|' + NUM, d.group(1))
        def tr(x, y):
            return (mat[0] * x + mat[2] * y + mat[4], mat[1] * x + mat[3] * y + mat[5])
        cur = None; start = None; i = 0; poly = []
        while i < len(toks):
            c = toks[i]
            if c == 'M':
                cur = tr(float(toks[i+1]), float(toks[i+2])); start = cur; poly.append([cur]); i += 3
            elif c == 'L':
                p = tr(float(toks[i+1]), float(toks[i+2])); poly[-1].append(p); cur = p; i += 3
            elif c == 'C':
                p = tr(float(toks[i+5]), float(toks[i+6])); poly[-1].append(p); cur = p; i += 7
            elif c == 'Z':
                if start: poly[-1].append(start)
                i += 1
            else: i += 1
        for pl in poly:
            if len(pl) > 1: out.append({'pts': pl, 'fill': fill, 'sw': sw})
    return out
if __name__ == '__main__':
    segs = segments(sys.argv[1])
    json.dump(segs, open(sys.argv[2], 'w'))
    print(len(segs), set(s['fill'] for s in segs), sorted(set(s['sw'] for s in segs)))
