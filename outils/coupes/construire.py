"""Construit data/coupes.json (v2) à partir des plans Forster convertis (voir LISEZMOI.md).
Nœuds classés par gamme-corps, sens et position (mur / jonction / jambage ; haut / bas / traverse)."""
import json, sys, subprocess, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from pages import decouper
from extraire import noeud
DEPOT = '/home/claude/config-repliable'
C2 = '/tmp/c2'; C1 = '/tmp/coupes'

def config(k, m, sens, gamme, corps):
    js = """const C=require('%s/js/calcul.js');const fs=require('fs');
const d=JSON.parse(fs.readFileSync('%s/data/%s.json'));const c=d.corps['%s'];
const cfg={gauche:%d,droite:%d,sens:'%s'};
console.log(JSON.stringify({mont:C.montantsVantaux(%d,%d,'%s'),ps:c.profilSerrure?C.positionProfilSerrure(%d,%d):null,jb:C.jambage(cfg,c)}));""" % (
        DEPOT, DEPOT, gamme, corps, k, m, sens, k, m, sens, k, m)
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, text=True, check=True).stdout)

def cles_h(k, m, sens, gamme, corps):
    c = config(k, m, sens, gamme, corps); n = k + m
    mt, ps, jb = c['mont'], c['ps'], c['jb']
    def l(v, cote):  # lettre + '5' si profil serrure en 50
        return mt[v - 1][cote] + ('5' if ps and ps['vantail'] == v and ps['cote'] == cote else '')
    cles = ['jambage-g' if jb and jb['cote'] == 'g' else 'mur-g-' + l(1, 'g')]
    for i in range(1, n): cles.append('jonction-' + l(i, 'd') + l(i + 1, 'g'))
    cles.append('jambage-d' if jb and jb['cote'] == 'd' else 'mur-d-' + l(n, 'd'))
    return cles

# Vantail dessiné sans verre (KDI-UNR A 2+1, 3e vantail) : coupure ajoutée au milieu du vide
COUPURES = {'unr1': (786.0,)}
# Nœuds sans verre (3e vantail non vitré sur KDI-UNR A 2+1) : ignorés, remplacés par le miroir de leur symétrique
IGNORER = {('unr1', 'jonction-ZT'), ('unr1', 'mur-d-T')}
PAGES = [  # fichier, gamme, corps, sens, k, m, source
    ('prr1', 'presto', '50', 'ext', 2, 0, 'KDI-PRR A 2+0'), ('prr2', 'presto', '50', 'ext', 2, 1, 'KDI-PRR A 2+1'),
    ('prr4', 'presto', '50', 'ext', 3, 0, 'KDI-PRR A 3'), ('prr5', 'presto', '50', 'ext', 3, 1, 'KDI-PRR A 3+1'),
    ('prr7', 'presto', '50', 'int', 2, 0, 'KDI-PRR I 2+0'), ('prr8', 'presto', '50', 'int', 2, 1, 'KDI-PRR I 2+1'),
    ('prr9', 'presto', '50', 'int', 3, 0, 'KDI-PRR I 3'),
    ('prr3', 'presto', '20', 'ext', 2, 1, 'KDI-PRR A 2+1 corps 20'),
    ('prr10', 'presto', '20-50', 'int', 3, 3, 'KDI-PRR I 3+3 corps 20 / 50'),
    ('unr1', 'unico', '50', 'ext', 2, 1, 'KDI-UNR A 2+1'), ('unr3', 'unico', '50', 'int', 3, 0, 'KDI-UNR I 3'),
    ('unr4', 'unico', '50', 'int', 5, 1, 'KDI-UNR I 5+1'),
    ('ui20', 'unico', '50', 'int', 2, 0, 'KDI-UNR I 2+0 (jambage 531751 / 531750Z, plan au 1:7)'),
]
ECHELLES = {'ui20': 7}
res = {'version': 2,
       'source': 'Plans Forster Pro (02/12/2026) : KDI-PRR (Presto), KDI-UNR (Unico), UP (Unico 50 / 30, traverses), XG61202A (traverses Presto). Extraction : outils/coupes/.',
       'unite': "mm réels ; u le long de la coupe, v profondeur depuis l'axe du verre ; nœuds découpés au milieu des coupures du verre",
       'jeux': {}}
journal = []
def jeu(g, c):
    return res['jeux'].setdefault(g + '-' + c, {'ext': {'horizontale': {}, 'verticale': {}}, 'int': {'horizontale': {}, 'verticale': {}}, 'traverses': {}, 'sources': []})
for f, g, c, sens, k, m, src in PAGES:
    segs = json.load(open('%s/%s.json' % (C2, f)))
    J = jeu(g, c); J['sources'].append(src)
    h = decouper(segs, 'h', COUPURES.get(f, ()), ECHELLES.get(f, 5)); cles = cles_h(k, m, sens, g, c)
    assert len(cles) == len(h['noeuds']), (f, cles, len(h['noeuds']))
    for cle, nd in zip(cles, h['noeuds']):
        if (f, cle) in IGNORER: continue
        dst = J[sens]['horizontale']
        if cle in dst:
            if abs(dst[cle]['longueur'] - nd['longueur']) > 1.5: journal.append('écart %s %s %s : %.1f / %.1f' % (f, sens, cle, dst[cle]['longueur'], nd['longueur']))
            continue
        nd['source'] = src; dst[cle] = nd
    v = decouper(segs, 'v', (), ECHELLES.get(f, 5))
    assert len(v['noeuds']) == 2, (f, len(v['noeuds']))
    for cle, nd in zip(('haut', 'bas'), v['noeuds']):
        if cle not in J[sens]['verticale']: nd['source'] = src; J[sens]['verticale'][cle] = nd
# Traverses (même dessin en extérieur et en intérieur : seul le haut change)
xg = json.load(open(C1 + '/xg.json'))
AA = dict(sens='v', d0=89.5, d1=124.0, dref=95.98)
jeu('presto', '50')['traverses'] = {
    '02535': dict(noeud(xg, a0=191.46, a1=291.18, **AA), source='XG61202A Pos 002'),
    '32852': dict(noeud(xg, a0=291.18, a1=423.18, **AA), source='XG61202A Pos 002')}
up1 = json.load(open(C2 + '/up1.json')); upo2 = json.load(open(C1 + '/up2.json'))
AU = dict(sens='v', d0=90.0, d1=131.0, dref=101.99)
jeu('unico', '50')['traverses'] = {
    '531752': dict(noeud(up1, a0=191.58, a1=323.34, **AU), source='UP Pos 001'),
    '531732': dict(noeud(upo2, a0=191.58, a1=312.1, **AU), source='UP Pos 002 (1re version, Unico 50)')}
# Unico 30 : porte UP Pos 002 (extérieur) et Pos 003 (intérieur) – coupe verticale seulement
for f, sens, src in (('up2', 'ext', 'UP Pos 002 (Unico 30)'), ('up3', 'int', 'UP Pos 003 (Unico 30)')):
    segs = json.load(open('%s/%s.json' % (C2, f)))
    v = decouper(segs, 'v'); J = jeu('unico', '30'); J['sources'].append(src)
    assert len(v['noeuds']) == 3, (f, len(v['noeuds']))
    J[sens]['verticale']['haut'] = dict(v['noeuds'][0], source=src)
    J[sens]['verticale']['bas'] = dict(v['noeuds'][2], source=src)
    J['traverses'].setdefault('531732', dict(v['noeuds'][1], source=src))
json.dump(res, open(DEPOT + '/data/coupes.json', 'w'), ensure_ascii=False, separators=(',', ':'))
print(os.path.getsize(DEPOT + '/data/coupes.json'), 'octets')
for k, J in res['jeux'].items():
    print(k, {s: {t: sorted(J[s][t]) for t in ('horizontale', 'verticale')} for s in ('ext', 'int')}, 'traverses', sorted(J['traverses']))
print('\n'.join(journal))
