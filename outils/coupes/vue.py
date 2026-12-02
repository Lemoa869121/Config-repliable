import json, sys, subprocess
def vue(segs, bbox, sortie, echelle=6, grille=None):
    x0, y0, x1, y1 = bbox
    W, H = (x1 - x0) * echelle, (y1 - y0) * echelle
    out = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="%f %f %f %f"><rect x="%f" y="%f" width="%f" height="%f" fill="white"/>' % (W, H, x0, y0, x1 - x0, y1 - y0, x0, y0, x1-x0, y1-y0)]
    if grille:
        g = grille; x = (x0 // g) * g
        while x < x1: out.append('<line x1="%f" y1="%f" x2="%f" y2="%f" stroke="#f99" stroke-width="0.05"/><text x="%f" y="%f" font-size="1.5" fill="red">%g</text>' % (x, y0, x, y1, x+0.2, y0+2, x)); x += g
        y = (y0 // g) * g
        while y < y1: out.append('<line x1="%f" y1="%f" x2="%f" y2="%f" stroke="#99f" stroke-width="0.05"/><text x="%f" y="%f" font-size="1.5" fill="blue">%g</text>' % (x0, y, x1, y, x0+0.2, y-0.2, y)); y += g
    for s in segs:
        p = s['pts']
        if all(not (x0 <= x <= x1 and y0 <= y <= y1) for x, y in p): continue
        d = 'M' + ' L'.join('%.3f %.3f' % tuple(q) for q in p)
        f = s['fill'] if s['fill'] != 'none' else 'none'
        out.append('<path d="%s" fill="%s" stroke="black" stroke-width="0.08"/>' % (d, f if f.startswith('rgb(8') else 'none'))
    out.append('</svg>')
    open('/tmp/v.svg', 'w').write(''.join(out))
    subprocess.run(['rsvg-convert', '/tmp/v.svg', '-o', sortie], check=True)
if __name__ == '__main__':
    segs = json.load(open(sys.argv[1])); bb = [float(x) for x in sys.argv[2].split(',')]
    vue(segs, bb, sys.argv[3], float(sys.argv[4]) if len(sys.argv) > 4 else 6, float(sys.argv[5]) if len(sys.argv) > 5 else None)
