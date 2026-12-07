import json
# Parcloses Unico (tableau Forster unico 6.7.3 « vitrage à sec », V1.0 02-26)
parcloses = {}
# Parclose inox retirée de la configuration (consigne du 04/12/2026) : 901547, 901546, 901528, 901527, 901526
fam = {'acier': ('901247','901246','901228','901227','901226'),
       'alu':   ('901336','901335','901328','901327','901326')}
nom = {'acier':'PARCLOSE ACIER','alu':'PARCLOSE ALUMINIUM'}
for mat, refs in fam.items():
    for b, ref in zip((35,30,25,20,15), refs):
        parcloses[ref] = {'b': b, 'matiere': mat, 'designation': '%s %dX20MM' % (nom[mat], b)}
jext = {'985302': {'a1':5,'designation':'JOINT DE VITRAGE EXTERIEUR (a1 = 5 mm)'},
        '905812': {'a1':2,'designation':'JOINT DE VITRAGE EXTERIEUR (a1 = 2 mm)'}}
jint = {'905884': {'a2':[3,4],'designation':'JOINT DE VITRAGE INTERIEUR 3 A 4 MM'},
        '905385': {'a2':[5,6],'designation':'JOINT DE VITRAGE INTERIEUR 5 A 6 MM'},
        '905386': {'a2':[7,8],'designation':'JOINT DE VITRAGE INTERIEUR 7 A 8 MM'},
        '905387': {'a2':[9,10],'designation':'JOINT DE VITRAGE INTERIEUR 9 A 10 MM'}}
tab = []
for ref, p in parcloses.items():
    for je, e in jext.items():
        for ji, i in jint.items():
            for a2 in i['a2']:
                y = 67 - e['a1'] - p['b'] - a2
                if 20 <= y <= 47: tab.append([y, ref, je, ji, a2])
tab.sort(key=lambda l: (l[0], l[1], l[2]))
# contrôle sur le tableau imprimé (acier)
imp = {35:{2:range(20,28),5:range(20,25)},30:{2:range(25,33),5:range(22,30)},25:{2:range(30,38),5:range(27,35)},20:{2:range(35,43),5:range(32,40)},15:{2:range(40,48),5:range(37,45)}}
for b,d in imp.items():
    for a1,ys in d.items():
        ref=[r for r,p in parcloses.items() if p['b']==b and p['matiere']=='acier'][0]
        je='905812' if a1==2 else '985302'
        got=sorted(l[0] for l in tab if l[1]==ref and l[2]==je)
        assert got==sorted(ys),(b,a1,got)
parclosage = {
  'source': 'Forster unico 6.7.3 « Vitrage à sec » (parclosage_unico.pdf, V1.0 02-26), vitrage à sec seulement (choix Forster du 19/11/2026) ; parclose inox retirée le 04/12/2026',
  'remarque': 'Tableau théorique valable pour des parcloses affleurées. Chaque ligne : [épaisseur y, parclose, joint extérieur, joint intérieur, a2]. Vérifié : y + a1 + a2 + b = 67. Par défaut : joint extérieur 985302 (a1 = 5) d\'abord, puis la parclose la plus étroite (consigne du 19/11/2026) – redonne 901246 + 985302 + 905386 à 24 mm comme le dossier Forster Pro.',
  'epaisseurMin': 20, 'epaisseurMax': 47,
  'matieres': {'acier':'Acier','alu':'Aluminium'},
  'parcloses': parcloses, 'jointsExterieurs': jext, 'jointsInterieurs': jint,
  'priorite': {'jointsExterieurs':['985302','905812'], 'jointsInterieurs':['905884','905385','905386','905387'], 'parclose':'etroite'},
  'pontsFeuillure': [
     {'max':27,'ref':'986701','designation':'PONT FEUILLURE POUR VERRE, FIN 25X100X3MM'},
     {'max':47,'ref':'986702','designation':'PONT FEUILLURE POUR VERRE 986702'}],
  'tableau': tab}
unico = {
 'version': 1, 'gamme': 'unico', 'libelle': 'Unico',
 'source': 'Dossier de fabrication Forster Pro « FFR Unico Repliable » du 19/11/2026 (22 positions : 50, 30 et 50+30, intérieur et extérieur)',
 'corps': {
  '50': {'libelle': 'Unico 50',
    'articles': {'dormant':{'ref':'533751','designation':'FORSTER UNICO DORMANT 533.751'},
                 'T':{'ref':'533752','designation':'FORSTER UNICO OUVRANT 533.752'},
                 'Z':{'ref':'533753','designation':'FORSTER UNICO OUVRANT 533.753'},
                 'traverseBasse':{'ref':'531755','designation':'FORSTER UNICO TRAVERSE BASSE 531.755'}},
    'cotes': {'dormantLargeur':110,'recouvrementOuvrant':20,'dormantHauteur':56.5,'axeExtreme':35,'axeCourant':-20,
              'traverseBasse':130,'parcloseHorizontale':130,'parcloseVerticale':175,'verre':146,'verreHauteur':150.5,
              'deductionSeuil':100},
    'joints': {'vitrageParVantail':128,'985305':293,'985304Ouvrant':111,'985301ParVantail':245,'985301Fixe':185,'985304Dormant':{'parVantail':33,'fixe':322}},
    'source': 'Positions Int 50mm 01 à 12, Ext 50mm 01 et 12'},
  '30': {'libelle': 'Unico 30',
    'articles': {'dormant':{'ref':'533731','designation':'FORSTER UNICO DORMANT 533.731'},
                 'T':{'ref':'533732','designation':'FORSTER UNICO OUVRANT 533.732'},
                 'Z':{'ref':'533733','designation':'FORSTER UNICO OUVRANT 533.733'},
                 'traverseBasse':{'ref':'531755','designation':'FORSTER UNICO TRAVERSE BASSE 531.755'}},
    'cotes': {'dormantLargeur':70,'recouvrementOuvrant':20,'dormantHauteur':36.5,'axeExtreme':15,'axeCourant':-20,
              'traverseBasse':90,'parcloseHorizontale':90,'parcloseVerticale':155,'verre':106,'verreHauteur':130.5,
              'deductionSeuil':60},
    'joints': {'vitrageParVantail':131,'985305':296,'985304Ouvrant':152,'985301ParVantail':245,'985301Fixe':182,'985304Dormant':{'parVantail':33,'fixe':358}},
    'source': 'Positions Int / Ext 30mm 01 et 12'},
 },
 'accessoires': {
   'joints': {
     '985301': {'designation':'JOINT POUR PORTES UNICO'},
     '985304': {'designation':'RECOUVREMENT DE FEUILLURE EPDM 985.304'},
     '985305': {'designation':'RECOUVREMENT DE FEUILLURE EPDM 985.305'}},
   'boutonParclose': {'ref':'906579','designation':'BOUTONS AUTOTARAUDEURS','parVantail':30},
   'pontsParVantail': 4},
 'barres': {'longueurUtile': 5900, 'traitDeScie': 0},
 'aConfirmer': [
   'Unico : longueurs de joints (985301, 985304, 985305, vitrage) et boutons 906579 déduites du dossier Forster Pro, où tous les vantaux font 1090 à 1100 × 3000 mm. À recontrôler sur un dossier avec une autre taille de vantail.']
}
c30 = json.loads(json.dumps(unico['corps']['30']))
c30['libelle'] = 'Unico 30, profil serrure en 50 (50+30)'
c30['source'] = 'Positions Int / Ext 50+30mm 01 et 12'
c30['profilSerrure'] = {'T':{'ref':'533752','designation':'FORSTER UNICO OUVRANT 533.752 (PROFIL SERRURE 50)'},
                        'Z':{'ref':'533753','designation':'FORSTER UNICO OUVRANT 533.753 (PROFIL SERRURE 50)'},
                        'reductionLargeurVantail':0,'reductionMontant':6,'coupeMontant':'121° haut / 90° bas',
                        'ajoutTraverseHaute':10,'coupeTraverseHaute':'135° / 149°','reductionRemplissage':20,'ajustementsJoints':{'985301':20,'985304':-20}}
unico['corps']['50+30'] = c30
presto = json.load(open('/home/claude/config-repliable/data/presto.json'))
unico['limites'] = presto['limites']
cv = {s: sorted({tuple(x) for x in presto['configurationsVerifiees'][s]} | set(map(tuple, extra))) for s, extra in
      {'ext':[(2,1),(8,1)], 'int':[(2,1),(2,2),(3,0),(3,1),(3,3),(4,1),(5,0),(5,1),(6,1),(7,0),(7,1),(8,1)]}.items()}
unico['configurationsVerifiees'] = {s:[list(x) for x in v] for s,v in cv.items()}
unico['parclosage'] = parclosage
unico['corps']['50']['jambage'] = {'source': 'Consigne Forster du 04/12/2026 (détail CAO : 531751 + jeu 20 + 531750Z, cotes 50 / 20 / 50 et 70 / 20 / 50)', 'profil': {'ref': '531751', 'designation': 'UNICO MONTANT DE JAMBAGE 531.751'}, 'tube': {'ref': '531750Z', 'designation': 'UNICO JAMBAGE FIXE 531.750Z'}, 'familleTube': 'profil', 'libelleTube': 'Jambage fixe', 'largeurTube': 50, 'deductionHauteur': 70, 'dormantLargeur': 135, 'axeExtreme': 60}
unico['corps']['30']['jambage'] = {'source': 'Consigne Forster du 04/12/2026 (détail CAO : 531731 + jeu 30 + 531730Z, cotes 30 / 30 / 30 et 50 / 30 / 30)', 'profil': {'ref': '531731', 'designation': 'UNICO MONTANT DE JAMBAGE 531.731'}, 'tube': {'ref': '531730Z', 'designation': 'UNICO JAMBAGE FIXE 531.730Z'}, 'familleTube': 'profil', 'libelleTube': 'Jambage fixe', 'largeurTube': 30, 'deductionHauteur': 36.5, 'dormantLargeur': 105, 'axeExtreme': 50}
# Unico 50+30 n + 0 pair : jambage « version 50 » (consigne du 04/12/2026) à la place du profil serrure 533752 / 533753.
# Côté jambage = jambage 50 + jeu 20 + 10 (comme en 50) = 80 mm ; côté opposé = dormant 30 (35 mm) -> 115 ; axe 15 + 45 = 60.
unico['corps']['50+30']['jambage'] = dict(unico['corps']['50']['jambage'],
    source='Consigne Forster du 04/12/2026 : Unico 50+30 n + 0 pair = version 50 (531751 + jeu 20 + 531750Z). Hauteur du montant Hv (H − 36,5) et largeurs déduites, à confirmer sur un premier dossier Forster Pro.',
    deductionHauteur=36.5, dormantLargeur=115, axeExtreme=60)
# Unico 50 : 531751 à H − 70 (objet EZZSG du 04/12/2026, 2425 pour H 2495 ; validé le 04/12/2026 pour le jambage aussi)
# Porte paire des deux côtés (2+2, 2+4…) : deux montants de jambage face à face au centre, jeu de 10 mm, vantaux égaux
_src = "Objet EZZSG (Unico I 2+2, 2840 × 2495, 04/12/2026) : deux 531751 face à face au centre (H − 70), vantaux égaux de 700 = (L − 120)/4 + 20"
unico['corps']['50']['paire'] = {'source': _src, 'profil': unico['corps']['50']['jambage']['profil'], 'deductionHauteur': 70,
    'jeuCentre': 10, 'reductionCentre': 0, 'verifiees': {'int': [[2, 2]]}}
unico['corps']['30']['paire'] = {'source': 'Déduit de l\'Unico 50 (EZZSG) avec le montant 531731 à Hv : à confirmer', 'profil': unico['corps']['30']['jambage']['profil'],
    'deductionHauteur': 36.5, 'jeuCentre': 10, 'reductionCentre': 0, 'verifiees': {}}
unico['corps']['50+30']['paire'] = {'source': 'Déduit de l\'Unico 50 (EZZSG), version 50 (531751) à Hv à la place du profil serrure : à confirmer', 'profil': unico['corps']['50']['jambage']['profil'],
    'deductionHauteur': 36.5, 'jeuCentre': 10, 'reductionCentre': 0, 'verifiees': {}}
for _k in unico['corps']:
    unico['corps'][_k]['cotes']['basVisible'] = 90
    unico['corps'][_k]['traverses'] = {'531752': {'ref': '531752', 'designation': 'UNICO T 90MM (70MM)', 'vue': 90, 'libelle': '531752 – Unico T 90 mm, vue 90 mm'}, '531732': {'ref': '531732', 'designation': 'UNICO T 70MM (70MM)', 'vue': 70, 'libelle': '531732 – Unico T 70 mm, vue 70 mm'}}
    unico['corps'][_k]['traversesSource'] = 'Objet UP (Forster Pro, 02/12/2026) : porte Unico 50 1 vantail 1000 × 2000, traverses 531752 et 531732 ; vues déduites des parcloses (2 × 840 + 90 = 2 × 850 + 70 = Hv − 175)'
# Traverses fines (consigne du 07/12/2026) : toujours en ZM, ailettes toujours côté extérieur ; vue = largeur des ailettes
for _k in unico['corps']:
    unico['corps'][_k]['traverses']['522702ZM'] = {'ref': '522702ZM', 'designation': 'UNICO T 48MM AME 8MM ZM', 'vue': 48,
        'libelle': '522702ZM – Unico T 48 (âme de 8), vue 48 mm, ailettes côté extérieur',
        'source': 'Croquis Forster du 04/12/2026 (20 / 8 / 20 = 48) ; ZM obligatoire, ailettes à l\'extérieur (07/12/2026) ; corps à confirmer'}
    unico['corps'][_k]['traverses']['530712ZM'] = {'ref': '530712ZM', 'designation': 'UNICO T 50X70MM AME 10MM ZM', 'vue': 50,
        'libelle': '530712ZM – Unico T 50 × 70 (âme de 10), vue 50 mm, ailettes côté extérieur',
        'source': 'Croquis Forster du 04/12/2026 (20 / 10 / 20 = 50, hauteur 70) ; ZM obligatoire, ailettes à l\'extérieur (07/12/2026) ; corps à confirmer'}
unico['arrondiVerre'] = 'inferieur'
unico['limites'] = {k:v for k,v in unico['limites'].items() if v is not None}
unico['limites']['controleLargeur']='vantail'
unico['limites']['remarque']="Unico : la largeur maximale de 1100 mm est contrôlée sur la largeur réelle du vantail Lv (dossier Forster Pro : vantaux de 1100 mm pour 3350 / 3 = 1116,7 mm de baie par vantail)."
unico['coupes']={'angle':135,'dormantMontant':'135° haut / 90° bas','traverseHaute':'135° / 135°','montant':'135° haut / 90° bas'}
json.dump(unico, open('/home/claude/config-repliable/data/unico.json','w'), ensure_ascii=False, indent=2)
print(len(tab), 'lignes parclosage')
