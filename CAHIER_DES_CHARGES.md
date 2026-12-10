# Cahier des charges – Configurateur repliable

*Référence fonctionnelle. Version 1 du 10/11/2026. Ce document fait foi en cas de doute sur une règle.*

## 1. Objectif

Sortir la liste matière d'une porte repliable Forster : articles, quantités, longueurs de débit, coupes,
nombre de barres, accessoires et remplissages.

## 2. Sources

- Liste de débit Forster « PRESTO repliables » (objet KDI-PRR), version corrigée du 10/11/2026.
- Règles données par Xavier Guiraud le 10/11/2026.
- Unico : dossier de fabrication Forster Pro « FFR Unico Repliable » du 19/11/2026 (22 positions) et tableau Forster unico 6.7.3 « Vitrage à sec » (V1.0 02-26).

## 3. Saisies

Gamme · sens d'ouverture (extérieur / intérieur) · vantaux repliés à gauche / à droite · largeur et hauteur
de baie · épaisseur des profils · remplissage · traverses · quincaillerie.
V1 : voir le tableau du README (options non documentées affichées « à venir »).

## 4. Règles générales

1. Seuls comptent les repères présents dans la liste matière ; un numéro du schéma absent de la liste est ignoré.
2. Le plat de soudage 917017 est ignoré.
3. Barres : longueur utile **5900 mm**. Une pièce plus longue est coupée en morceaux.
4. Serrurerie : voir §8 ter (consignes du 13/11/2026 ; remplace « pas de serrure » du 10/11/2026).
5. À chaque jonction entre deux vantaux : **jamais un T face à un T, jamais un Z face à un Z**.
6. Pièces intercalaires : **2 × 916320 + 2 × 916322 par vantail**, quel que soit le Din
   (les 985631 / 985632 sont remplacées par les 916320 / 916322).

## 5. Formules Presto corps 50

L = largeur baie, H = hauteur baie, n = nombre de vantaux.

| Élément | Article | Pièces | Longueur | Coupe |
|---|---|---|---|---|
| Dormant haut | 32800 | 1 (coupé si > 5900) | L | 45° / 45° |
| Dormant gauche et droit | 32800 | 2 | H | 45° haut / 90° bas |
| Largeur ouvrant Lv | – | – | (L − 110) / n + 30 | – |
| Hauteur ouvrant Hv | – | – | H − 50 | – |
| Axes (cotes du schéma) | – | – | extrêmes Lv + 25, courants Lv − 30 | – |
| Traverse haute | 32803 T (ext.) / 32805 Z (int.) | 1 / vantail | Lv | 45° / 45° |
| Montants | 32803 T ou 32805 Z | 2 / vantail | Hv | 45° haut / 90° bas |
| Traverse basse | 32855 | 1 / vantail | Lv − 140 | 90° / 90° |
| Parclose horizontale | selon le parclosage (§5 bis) | 2 / vantail | Lv − 140 | droite |
| Parclose verticale | idem | 2 / vantail | Hv − 180 | droite |
| Verre | – | 1 / vantail | (Lv − 156) × (Hv − 156) | – |
| Joint vitrage ext. / int. | selon le parclosage (§5 bis) | – | n × 2 × ((Lv − 140) + (Hv − 140)) | – |
| Joint de battue | 905306 | – | n × (2 Lv + 4 Hv − 80) — validée par Forster le 13/11/2026 | – |
| Bouton de parclose | 906579 | arrondi(ml de parclose ÷ 0,20) | – | – |

Arrondis : Lv au dixième ; verres au millimètre.

## 5 ter. Corps 20 et mixte « corps 20, profil serrure en 50 »

**Libellé : « Presto 25 » depuis le 04/12/2026** (« Tout en corps de 25 », « Corps de 25, profil serrure en 50 ») ; seul le terme
change, le code interne reste « 20 » et les calculs sont identiques.

Source : liste de débit Forster corps 20 / mixte du 13/11/2026 (6 positions) et règles Forster du même jour.
Articles corps 20 : dormant 32818 (L 44 BT50), T 32807, Z 32808 (T/Z 65), traverse basse 05535 (NORM H 60).
Parcloses et joints : même tableau que le corps 50 (§5 bis).

| Élément | Corps 20 |
|---|---|
| Largeur ouvrant Lv | (L + 30 × (n − 2)) ÷ n — **ouvrants égaux** (cotes d'axe d'extrémité = Lv, courantes = Lv − 30) |
| Hauteur ouvrant Hv | H − 25 |
| Traverse basse, parcloses horizontales | Lv − 90 |
| Parcloses verticales | Hv − 125 |
| Verre | (Lv − 106) × (Hv − 101) |
| Joint vitrage | Σ 2 × ((Lv − 90) + (Hv − 85)) |
| Joint de battue | n × (2 Lv + 4 Hv − 80) (même formule que le corps 50, confirmée ici à 4 hauteurs) |
| Dormant | 1 × L + 2 × H (comme le corps 50) |

**Mixte** : un seul montant en profil 50 (T 32803 ou Z 32805, selon la règle T/Z), de longueur H. Le vantail qui le porte
a une largeur réduite de 25 mm (traverses, parcloses horizontales, verre, joint vitrage) ; le joint de battue reste calculé
sur la largeur nominale. Position : 1 seul vantail d'un côté → montant de ce vantail côté rencontre ; sinon dernier vantail
du groupe gauche côté rencontre ; tout d'un côté → montant du dernier vantail côté dormant opposé.

Remarques sur la liste de référence : en intérieur, VG / VD sont lus depuis l'intérieur ; A 3+1 et A 3+2 y ont gardé la
répartition du corps 50 (Forster a retenu les ouvrants égaux).

## 5 bis. Parclosage (épaisseur de remplissage libre)

Source : Forster Presto, Verarbeitung VP 3.8.22 / 3.8.23, « Variantes de vitrages – vitrage à sec (EPDM), 1 parclose »
(acier, 01/21). Tableau théorique pour parcloses affleurées ; pas autorisé pour coupe-feu.
Saisie : épaisseur y de 4 à 27 mm (entier). Les 80 combinaisons du tableau sont dans `data/presto.json` (`parclosage.tableau`)
et vérifient y + a1 + a2 + b = 47.

| Parclose | b | Épaisseurs |
|---|---|---|
| 901247 | 35 | 4 à 7 |
| 901246 | 30 | 4 à 12 |
| 901228 | 25 | 9 à 17 |
| 901227 | 20 | 14 à 22 |
| 901226 | 15 | 19 à 27 |

Joints extérieurs : 905312 (a1 = 2) ou 905314 (a1 = 5). Joints intérieurs : 905315 (a2 3–5), 905316 (a2 4–6), 905317 (a2 6–8).

Plusieurs combinaisons conviennent souvent : le configurateur les liste et propose par défaut la première selon
l'ordre de préférence **joint extérieur 905312 puis 905314 ; joint intérieur 905316, puis 905315, puis 905317 ;
à égalité, parclose la plus large**. L'utilisateur peut en choisir une autre. Ex. 9 mm → 901246 + 905312 + 905316 ;
24 mm → 901226 + 905312 + 905316 (identiques à la liste de débit de référence).

Les longueurs de parcloses, les dimensions de verre et les métrages de joints ne changent pas (profondeur de parclose 20 mm partout).

## 5 quater. Presto n + 0 pair : jambage sans dormant (02/12/2026)

Source : objet XG61202A (Presto I 4+0, 2830 × 2720) ; Forster le 02/12/2026 : cas standard.
Quand tous les vantaux sont d'un côté et en nombre pair (2+0, 4+0, 6+0… et 0+2, 0+4…), corps 50 :
- pas de montant de dormant côté fermeture ; dormant haut de longueur L, coupé 90° côté jambage ;
- montant extérieur du dernier vantail : 32851 (H − 70), coupe 90° / 90° (à confirmer) ;
- tube RR50502 (non Forster) de hauteur H à la place du dormant ;
- Lv = (L − 120)/n + 30 ; cote d'axe côté jambage Lv + 35 (côté mur Lv + 25, courants Lv − 30) ;
- joint de battue sur la largeur nominale (L − 110)/n + 30 (48,08 m sur XG61202A) ;
- traverses hautes en Z en ouverture intérieure (l'objet XG61202A les met en T : erreur confirmée) ;
- 916320 / 916322 : 2 + 2 par vantail (maintenu, l'objet en compte 1 + 1).
n + 0 impair (3+0, 5+0…) : dormant complet, comme la liste de débit. Corps 20 : non traité.

**Unico n + 0 pair (consigne du 04/12/2026, détails CAO)** : pas de dormant côté fermeture.
- Unico 50 : dernier montant **531751** (vue 50, 70 avec la feuillure) de hauteur **H − 70** (objet EZZSG, validé le 04/12/2026), jeu de 20 mm, **jambage fixe 531750Z** (50 mm)
  de hauteur H ; Lv = (L − 135)/n + 20 ; cote d'axe côté jambage Lv + 60.
- Unico 30 : dernier montant **531731** (vue 30, 50 avec la feuillure) de hauteur Hv, jeu de 30 mm, **jambage fixe 531730Z** (30 mm)
  de hauteur H ; Lv = (L − 105)/n + 20 ; cote d'axe côté jambage Lv + 50.
- Coupes 90° / 90° ; verre et parcloses du dernier vantail comme les autres ; dormant haut L, coupé 90° côté jambage ;
  jambage fixe exporté en profilé, Location Right / Left.
- Unico 50+30 (consigne du 04/12/2026) : **version 50** (531751 + jeu 20 + 531750Z) à la place du profil serrure 533752 / 533753 ;
  Lv = (L − 115)/n + 20 (côté jambage 50 + 20 + 10 = 80, côté opposé dormant 30) ; cote d'axe côté jambage Lv + 60 ;
  montant 531751 à Hv (H − 36,5), coupé 90° ; traverse haute du vantail à Lv en coupe normale (pas de + 10 / 149°) ;
  remplissage − 20 et écarts de joints 985301 / 985304 du montant 50 conservés. Hauteur du montant et largeurs déduites : à confirmer
  sur un premier dossier Forster Pro.
- Joint 985304 du dormant : formule inchangée (confirmé le 04/12/2026).
- Presto inchangé (32851 + tube RR50502).

## 5 quater bis. Porte paire des deux côtés : 2+2, 2+4, 4+4… (04/12/2026)

Deux portes n + 0 qui se rencontrent au centre, sans jambage fixe : les deux montants du centre sont des montants de jambage
face à face, coupés 90° / 90°, à **H − 70**. Validé par Forster le 04/12/2026 pour toutes les répartitions paires des deux côtés.
- **Presto 50** (objet XG60330A, A 2+2, 3330 × 2805) : **32851 + 32851** (2735) ; Lv inchangé (835), les deux vantaux du centre
  **10 mm plus étroits** (traverse haute 825, traverse basse et parcloses horizontales 685, verre 669) ; axes 860 / 805 / 805 / 860.
  Presto corps 20 et 20/50 : non traités.
- **Unico 50** (objet EZZSG, I 2+2, 2840 × 2495) : **531751 + 531751** (2425) ; jeu de 10 mm au centre, vantaux égaux
  Lv = (L − 120)/n + 20 = 700 ; axes 735 / 685 / 685 / 735 (le jeu est partagé entre les deux vantaux du centre).
  Hors règle : l'objet EZZSG (« vitrage fixe » galvanisé) a Hv = H − 55 et d'autres joints ; on garde Hv = H − 56,5 et les joints Unico.
- Unico 30 (531731) et 50+30 (version 50, 531751 à la place du profil serrure, remplissage − 20 sur les deux vantaux du centre,
  écarts de joints × 2) : montant à Hv, jeu de 10 mm, déduits, à confirmer.
- Montants T / Z par groupe depuis le mur : ZZ, TT, ZZ… ; montants contre le dormant en Z (int.) ou T (ext.) :
  A 2+2 = TZ | T· | ·T | ZT, I 2+2 = ZZ | T· | ·T | ZZ.
- Din : intérieur inchangé (I 2+2 = R L R L) ; extérieur groupe gauche L, groupe droit R (A 2+2 = L L R R), d'où des traits pleins.
- Répartitions autres que A 2+2 Presto et I 2+2 Unico : alerte « règle étendue, à contrôler ».
- Coupe : nœud « jonction-paire » relevé sur XG60330A (Presto ext.) et EZZSG (Unico int.) ; Presto int. et Unico ext. : dessin manquant.

## 5 octies. Texte « ce qui a été chiffré » (07/12/2026)

Quelques lignes générées par le calcul, en tête des résultats, à l'impression et dans le CSV : configuration (gamme, corps,
sens, répartition, baie) ; formules Lv et Hv avec les valeurs ; particularités (jambage, porte paire, traverses et leurs cotes) ;
remplissage (verres, parclose, joints) ; nombre de pièces et de barres ; serrurerie ; quincaillerie et kit de gabarit ;
points à contrôler (alertes). Le schéma n'affiche plus de poignée en Unico sans serrure.

## 5 nonies. Quantité de portes identiques (10/12/2026)

Champ « Quantité » (1 à 99) : débit, barres, accessoires, joints, serrurerie, quincaillerie et verres sont multipliés ;
les barres sont optimisées sur l'ensemble des pièces de toutes les portes (ex. 3+2 Presto 4500 × 2400 : 40 barres pour
3 portes au lieu de 3 × 14). Le kit de gabarit (outillage) reste à 1. Affiché dans les tuiles, le texte « ce qui a été chiffré »,
le CSV et l'export Excel.

## 5 quinquies. Traverses intermédiaires (Presto, 02/12/2026)

**07/12/2026** : traverses 32852 (vue 90) et 02535 (vue 60) aussi en **Presto 25 et 25/50** ; en Unico, en plus de 531752 / 531732,
**522702ZM** (T 48, âme de 8, vue 48) et **530712ZM** (T 50 × 70, âme de 10, vue 50), toujours en ZM, ailettes toujours côté
extérieur, proposées dans les trois corps Unico (corps à confirmer) ; pas encore de coupe Forster pour ces deux traverses.

Source : objet XG61202A Pos 002 (I 4+0, 2830 × 2720, traverses 32852 et 02535) et consigne Forster du 02/12/2026
(« la traverse fait la largeur entre les profils ouvrants, les parcloses font 2 fois la longueur de la traverse, les joints aussi »).
- Saisie : nombre de traverses par vantail (0 à 3, même disposition sur tous les vantaux), article de chaque traverse de bas en haut,
  et cotes Forster (consigne du 02/12/2026) : **du sol à l'axe de la traverse 1, puis d'axe en axe** (entraxe 1 → 2, entraxe 2 → 3).
  Cotes facultatives : les traverses sans cote donnent des champs égaux au-dessus de la dernière traverse cotée.
- Bas du vantail au sol ; cadre bas visible jusqu'à la parclose (`cotes.basVisible`) : Presto 50 : 90 (XG61202A : axe 32852 à
  500 = 90 + 365 + 45), Presto 20 et 20/50 : 60, Unico 50 : 90 (mesurés sur les coupes KDI-PRR / KDI-UNR), Unico 30 et 50+30 : 90
  (à confirmer : la porte UP en Unico 30 donne 70 avec la traverse basse 531735). Cadre haut = déduction parclose verticale − cadre bas.
- Affichage : chaîne de cotes sur le schéma (sol → axe, entraxes) et sur la coupe verticale ; cotes obtenues sous la saisie.
- Traverse : longueur = traverse basse (Lv − 140 en corps 50), coupe 90° / 90°.
- Parcloses : par champ, 2 horizontales (Lv − 140) + 2 verticales (hauteur du champ).
  Hauteur de parclose disponible = Hv − 180 − Σ vues (32852 : 90 mm ; 02535 : 60 mm, déduites de 365 + 90 + 987,5 + 60 + 987,5 = 2490).
- Verre d'un champ = parclose du champ + 24 mm.
- Joints de vitrage : périmètre de feuillure de chaque champ, 2 × (largeur + hauteur de parclose + 40) ; boutons au pas de 0,2 m de parclose.
- Joint de battue inchangé.
Résultat sur XG61202A : parcloses 365 / 987,5 / 987,5, verres 389 / 1012 / 1012 comme Forster ; joints 33,30 m et 162 boutons
(Forster 33,48 et 163 avec un vantail côté tube de 737,5 ; 707,5 confirmé par Forster le 02/12/2026).
Corps 20 et mixte 20/50 : profils de traverse à fournir.

**Unico (objet UP du 02/12/2026, porte Unico 50 1 vantail 1000 × 2000)** : traverses 531752 (Unico T 90, vue 90) et 531732
(Unico T 70, vue 70), proposées en Unico 50, 30 et 50+30. Mêmes règles : longueur = traverse basse (Lv − 130 en 50, Lv − 90 en 30),
parcloses par champ (Hv − 175 − vues en 50), verre = parclose + 24,5 arrondi inférieur (UP : parcloses 840 / 850, verres 864 / 874).
Joints de vitrage et 985305 : Σ des périmètres des verres de tous les champs + constante par vantail (UP : 6,64 m = Σ verres + 128).
À confirmer : constante du 985305 avec traverses (UP : + 208 au lieu de + 293, mais c'est une porte battante) et usage de la 531752 en Unico 30.

## 5 sexies. Dessin des ouvertures sur le schéma (02/12/2026)

Comme les plans Forster (positions A / I 3+1 et 3+2 de la liste Presto, objet XG61202A) :
- pointe du V vers le centre : à droite pour les vantaux repliés à gauche, à gauche pour ceux repliés à droite ;
- trait plein si le Din est du côté du repli (Din G pour un vantail replié à gauche, Din D pour un vantail replié à droite), pointillé sinon.

## 5 septies. Coupes verticale (A-A) et horizontale (C-C) (02/12/2026)

Affichées sous le schéma et imprimées. Contours exacts des profils repris des plans Forster Pro (`data/coupes.json` v2,
extraction : `outils/coupes/`), longueurs hors échelle (verre interrompu, comme les plans Forster).
- Les nœuds sont relevés **séparément en extérieur et en intérieur** (plans KDI-PRR et KDI-UNR) : sur les plans, la coupe n'est pas
  retournée en intérieur ; seuls le haut (dormant + traverse haute) et les montants changent ; le bas et les traverses sont identiques.
- Coupe horizontale : mur-g, une jonction par paire de vantaux voisins (T|Z ou Z|T, « 5 » = profil serrure en 50), mur-d ou jambage
  (32851 + tube). Un nœud absent est remplacé par le miroir de son symétrique ; sinon la coupe affiche les dessins manquants.
- Coupe verticale : haut, traverses de bas en haut (32852, 02535 ; 531752, 531732), bas ; textes : verre et parclose de chaque champ.
- Couverture : Presto corps 50 et Unico 50 complets (ext. et int.), jambage Unico 50 en intérieur seulement (plan KDI-UNR I 2+0
  au 1:7, outils avec paramètre d'échelle ; jambage ext. en attente d'un plan A 2+0) ; Presto corps 20 en extérieur ; Presto corps 20/50 en intérieur
  (répartitions dont la jonction serrure est Z5|T, ex. 3+3) ; Unico 30 coupe verticale (porte UP).
- Remarques : verre dessiné à l'épaisseur du plan (9 mm Presto, 24 mm Unico) ; Unico 30 : le plan UP met une traverse basse 531735
  alors que le dossier Forster Pro repliable met 531755 (à confirmer).

## 6. Répartition des vantaux

k = vantaux repliés à gauche, m = à droite. « 3 » seul = 3 à gauche, 0 à droite.

**Din (extérieur)** : alternance L, R, L… depuis la gauche ; s'il y a au moins un vantail à droite, le dernier est toujours R
(A 3+2 = L R L R R, confirmé le 10/11/2026) ; tout à droite : miroir.
**Din (intérieur)** : groupe gauche depuis le mur L, R, L… ; groupe droit depuis le mur R, L, R… ; puis tout inversé (I 3+2 = R L R R L).

**T / Z** – règle générale : jamais T face à T ni Z face à Z. L'intérieur n'est **pas** le simple inverse de
l'extérieur (confirmé par Forster le 10/11/2026 : A 3+2 = TT ZZ TT ZT ZT, I 3+2 = ZZ TT ZZ TT ZZ).

*Extérieur* (par jonctions ; « T|Z » = montant droit du vantail de gauche en T, montant gauche du suivant en Z) :
- montants contre le dormant : T ;
- groupe gauche depuis le mur : T|Z, Z|T, T|Z… ;
- 1 vantail à droite : rencontre Z|T ; 2 vantaux ou plus : rencontre T|Z si le groupe gauche est impair, Z|T s'il est pair
  (4+3 = TT ZZ TT ZZ TT ZZ TT, Forster 13/11/2026), puis T|Z, Z|T… depuis la rencontre ;
- tout à droite : miroir de « tout à gauche ».
Ex. 3+1 = TT ZZ TZ TT · 3+2 = TT ZZ TT ZT ZT · 3+3 = TT ZZ TT ZT ZZ TT.

*Intérieur* (par groupes) :
- chaque groupe alterne ZZ, TT, ZZ… en partant de son mur (montants contre le dormant en Z) ; traverse haute en Z ;
- en cas de conflit à la rencontre, un seul vantail mixte (dernier du groupe gauche si un seul vantail à droite,
  sinon premier du groupe droit).
Ex. 3+2 = ZZ TT ZZ TT ZZ · 3+1 = ZZ TT ZT ZZ · 3+3 = ZZ TT ZZ TZ TT ZZ · 5+1 = ZZ TT ZZ TT ZT ZZ (confirmés le 10/11/2026).

Répartitions vérifiées sur un exemple Forster : extérieur 2+1, 3, 3+1, 3+2, 3+3, 4+1, 5, 5+1, 6+1, 7, 7+1 ; intérieur 2+1, 3, 3+1, 3+2, 3+3, 4+1, 5, 5+1.
Les autres affichent une alerte « non vérifiée ».

## 7. Coupe du dormant haut

Si L > 5900 : coupe sur un axe de vantail, nombre minimal de morceaux, morceaux les plus équilibrés possible.
Coupe droite à la jonction, 45° aux angles.

## 8. Quincaillerie FMF 150 (Mantion OPENTEC)

Source : 40 devis Slidsoft (20 configurations × repli intérieur / extérieur) relevés le 10/11/2026 et règles Forster
du même jour. Les cotes Slidsoft ne sont qu'indicatives : seules comptent les quantités liées au nombre de vantaux.
Le « repli intérieur » Slidsoft correspond à l'ouverture intérieure du configurateur.
k = vantaux à gauche, m = à droite, n = k + m, L = largeur de baie.

| Article | Règle |
|---|---|
| GJ10530HOL / HOR (sets de 3 paumelles) | Par groupe de g vantaux : floor(g/2) + 1 sets. Groupe gauche : 1 HOL + le reste en HOR ; groupe droit : le reste en HOL + 1 HOR (intérieur). Extérieur : HOL ↔ HOR |
| GJ10530IH / EHL / EHR (montures) | Par groupe de g vantaux : floor((g − 1)/2) IH + 1 EH si g est pair (total floor(k/2) + floor(m/2)). Intérieur : groupe gauche pair → EHL, groupe droit pair → EHR ; extérieur inversé. Source : nomenclature Forster « Le repliable » p. 14-17 (02/12/2026), 24 configurations ; remplace la règle « une EH si parités différentes » (identique sauf deux côtés pairs ou n + 0 pair) |
| GHLK-02 (aimants) | floor(n/2) + 1 |
| GJ10530FO (pênes bas) | floor(n/2) |
| 10500A/600, GH10430R, GH10430DC, GHPG16 | barres de 6000 mm : arrondi supérieur de L / 6000 |
| GJ10530B (sets de 4 supports) | 1 support à chaque bout + 1 tous les 500 mm = ceil(L / 500) + 1 supports → arrondi supérieur ÷ 4 |
| GH10430LSB, NM_FMF15_001 | 1 chacun (le GJ10530GS-6 passe dans le kit de gabarit, §8 quinquies) |

Vérification : les quantités dépendant du nombre de vantaux redonnent les 40 devis Slidsoft.

## 8 bis. Quincaillerie FMF 100 (Mantion OPENTEC)

Source : 80 devis Slidsoft (20 configurations × repli intérieur / extérieur × fixation murale / plafond) relevés le
10/11/2026. Mêmes principes que le FMF 150 : cotes Slidsoft indicatives, barres de 6000 mm, équerres tous les 500 mm.
Saisie supplémentaire : **fixation du rail** (murale ou plafond). Aucun article gauche / droite : intérieur = extérieur.

| Article | Règle |
|---|---|
| GJ10430IH / GJ10430EH (montures) | Total floor((n − 1)/2) ; une EH remplace une IH si k ≥ 1 et m ≥ 1 sont de parités différentes |
| 1512SOM12 (charnières M12) | = nombre de montures |
| 1512SOG (charnières à graisseur) | 2 × n + 2 × nombre de côtés équipés + nombre de EH |
| GHLK-01 (aimants 26 mm) | = nombre de montures |
| GHLK-02 (aimants 60 mm) | nombre de côtés ayant un nombre impair de vantaux ≥ 3 |
| 10400A/600, GH10430R, GH10430DC, GHPG16 | arrondi supérieur de L / 6000 |
| GH10430P (bandeau) | murale : arrondi supérieur de L / 6000 ; plafond : aucun |
| GH10430B (sets de 4 équerres) | murale : (ceil(L / 500) + 1) supports ÷ 4, arrondi supérieur ; plafond : aucun |
| GH10430BP (sets de supports de bandeau) | murale : arrondi supérieur de L / 2500 (relevé Slidsoft, à confirmer) ; plafond : aucun |
| GH10430EN (embouts de bandeau) | murale : 1 ; plafond : aucun |
| GH10430L / GH10430LSB (emballage) | 1 seulement si les deux côtés ont des vantaux (L en murale, LSB en plafond) – à confirmer |
| GJ10430GS-4, NM_FMF10_001 | 1 chacun |

Limites propres au FMF 100 (fiche Slidsoft), bloquantes : 3 à 8 vantaux, largeur ≤ 6000 mm, hauteur ≤ 2400 mm,
pas de nombre pair de vantaux des deux côtés (4+2, 2+2, 6+0…).

Vérification : 80 / 80 devis Slidsoft retrouvés (hors barres de 3 m que Slidsoft utilise jusqu'à 3000 mm).

## 8 bis-2. Choix de la quincaillerie par gamme (07/12/2026)

- **Presto : FMF 150 interdit** (consigne Forster) – le choix est grisé, FMF 100 par défaut ; une ancienne saisie FMF 150
  est refusée avec un message. Les règles FMF 150 Presto restent dans le code et dans les tests (réactivables).
  Conséquence : en Presto, les répartitions hors FMF 100 (moins de 3 ou plus de 8 vantaux, pair des deux côtés : 2+0, 2+2, 4+0…)
  ne peuvent être chiffrées qu'en « sans quincaillerie ».
- Unico : FMF 150 (dossier Forster Pro) ou **FMF 100 avec les mêmes paramètres que le Presto** (consigne du 10/12/2026) :
  mêmes articles et règles (`data/fmf100.json`), fixation murale ou plafond, kit de gabarit FMF 100, mêmes limites
  (3 à 8 vantaux, L ≤ 6000, H ≤ 2400, pas de nombre pair des deux côtés).

## 8 quinquies. Kit de gabarit (07/12/2026)

Toujours présent avec une quincaillerie, selon la quincaillerie choisie, **1 de chaque lorsque nécessaire** ; bloc à part
« Kit de gabarit » à l'écran, dans le CSV et dans l'export Excel (absent en « sans quincaillerie »).
- FMF 150 (Presto et Unico) : GJ10530GS-1 (paumelles), GJ10530GS-2 (montures, s'il y en a), GJ10530GS-6 (perçage du joint).
  Désignations GS-1 / GS-2 à confirmer.
- FMF 100 (notice NM_FMF10_001 p. 16) : GJ10430GS-1 (paumelles du 1er vantail), GJ10430GS-2 (montures EH / IH),
  GJ10430GS-3 (paumelles intermédiaires, dès 3 vantaux d'un côté), GJ10530GS-6 (perçage du joint pour les pènes).
  Remplace le GJ10430GS-4 compté jusque-là.

## 8 ter. Serrurerie (Presto standard)

Source : application Serrure STD (Presto, protection Standard) et consignes Forster du 13/11/2026.
Référence article = **code F19** (export Forster Pro). Fichier : `data/fermeture-presto.json`.

| Élément | Quand | Articles |
|---|---|---|
| Serrure 1 point | toujours (choix 1 point) | F19.3969.41 (FFR042FND) + F19.3973.41 (FFR046FND) |
| Serrure 3 points | toujours (choix 3 points) | F19.3974.41 (FFR047FND) + F19.3973.41 + F19.3976.41 (FFR049FND) + F19.3977.41 (FFR050FND) + F19.3913.41 (FFR019FND kit n°1) |
| Crémone à levier / à cylindre | seulement si k et m sont tous les deux impairs (3+1, 5+1, 7+1, 3+3, 5+3…) | F19.3972.41 (FFR.045F.ND.A) ou F19.3975.41 (FFR.048F.ND.A) + F19.3976.41 + F19.3977.41 |
| Pièces de paumelle | toujours, × nombre de paires de vantaux repliés = floor(k/2) + floor(m/2) (3+1 → 1 ; 4+1, 5+1, 3+2, 3+3 → 2 ; 6+1, 7+1, 4+2, 4+3, 5+2, 5+3 → 3 ; 8+1, 4+4, 5+4 → 4 ; 4 vantaux pairs 4+0, 2+2 → 2, confirmé le 02/12/2026 sur l'objet XG61202A), quelle que soit la quincaillerie (consigne du 13/11/2026) | F19.3985.41 ×1, F19.3986.41 ×2, F19.3987.41 ×1, F19.3983.41 ×2, F19.3989.41 ×1 (FFR.065F à FFR.069F) |

Les articles communs (F19.3976.41, F19.3977.41 en serrure 3 points + crémone) sont additionnés.

Correspondance des pièces de paumelle (02/12/2026) : FFR.065F = WSS 07.344.0000.426 = F19.3985.41 ; FFR.066F = WSS 10.763.0003.505 = F19.3986.41 ;
FFR.067F = WSS 02.242.1225.112a = F19.3987.41 ; FFR.068F = WSS 02.820.1120.010 = F19.3983.41 ; FFR.069F = WSS 07.210.2000.010 = F19.3989.41.
Ce sont les mêmes pièces que les références provisoires XA00001 à XA00005 du dossier Unico 30.

## 13. Gamme Unico (dossier Forster Pro du 19/11/2026)

Répartition T / Z, Din et position du profil serrure : **mêmes règles que Presto** (§6). Correspondance :
533.752 / 533.732 = T, 533.753 / 533.733 = Z. Vérifié sur les 21 positions exploitables du dossier
(la position « Int 50mm 04 », libellée 3+2, est une copie de la 3+1 : écartée).

### 13.1 Profils et cotes

| | Unico 50 | Unico 30 |
|---|---|---|
| Dormant (haut L, montants H, coupes 135° / 90°) | 533751 | 533731 |
| Ouvrants T / Z | 533752 / 533753 | 533732 / 533733 |
| Traverse basse | 531755 | 531755 |
| Largeur vantail Lv | (L − 110) / n + 20 | (L − 70) / n + 20 |
| Hauteur vantail Hv (montants, coupe 135° haut / 90° bas) | H − 56,5 | H − 36,5 |
| Traverse haute (coupe 135° / 135°) | Lv | Lv |
| Traverse basse, parcloses horizontales | Lv − 130 | Lv − 90 |
| Parcloses verticales | Hv − 175 | Hv − 155 |
| Verre (arrondi inférieur, comme Forster Pro) | (Lv − 146) × (Hv − 150,5) | (Lv − 106) × (Hv − 130,5) |

Traverse haute : Z en ouverture intérieure, T en extérieure. Cotes d'axe du schéma (calculées) : extrémités Lv + 35 (50) ou
Lv + 15 (30), vantaux courants Lv − 20 ; leur somme vaut L.

**50+30** = Unico 30 avec le montant serrure en 50 (533752 / 533753), à la place du profil serrure (§5 ter) :
montant Hv − 6 coupé 121° / 90° ; traverse haute Lv + 10 coupée 135° / 149° ; traverse basse, parcloses horizontales
et verre réduits de 20 mm ; même largeur de vantail.

### 13.2 Parclosage (tableau 6.7.3, vitrage à sec seulement)

y + a1 + a2 + b = 67, y de 20 à 47 mm. Joint extérieur 905812 (a1 = 2) ou 985302 (a1 = 5) ; joint intérieur
905884 (a2 3–4), 905385 (5–6), 905386 (7–8), 905387 (9–10). Parclose au choix : acier 901247 / 901246 / 901228 /
901227 / 901226 ou aluminium 901336 / 901335 / 901328 / 901327 / 901326
(b = 35 / 30 / 25 / 20 / 15) ; **parclose inox retirée le 04/12/2026** (une ancienne saisie inox est calculée en acier, avec une alerte). Par défaut : 985302 d'abord, puis la parclose la plus étroite (24 mm → 901246 + 985302
+ 905386, comme le dossier). Ponts de feuillure : 4 par vantail, 986701 jusqu'à 27 mm, 986702 au-delà.

### 13.3 Joints et boutons (en mm, déduits du dossier)

Pv = périmètre de chaque vantail 2 (Lv + Hv) ; Pg = périmètre de chaque verre.

| Article | Unico 50 | Unico 30 / 50+30 |
|---|---|---|
| Joints de vitrage ext. et int. | Σ Pg + 128 n | Σ Pg + 131 n |
| 985305 | Σ Pg + 293 n | Σ Pg + 296 n |
| 985304 ouvrants | Σ Pv + 111 n | Σ Pv + 152 n (− 20 en 50+30) |
| 985304 dormant | L + 2 H + 33 n + 322 | L + 2 H + 33 n + 358 |
| 985301 | Σ Pv + 245 n + 2 Hv + 185 | Σ Pv + 245 n + 2 Hv + 182 (+ 20 en 50+30) |
| Boutons 906579 | 30 par vantail | 30 par vantail |

À recontrôler : tous les vantaux du dossier font 1090 à 1100 × 3000 mm, la part largeur / hauteur ne peut pas être séparée.

### 13.4 Ferrure (P = floor(n / 2))

- Unico 50 et 50+30 : FFR018FND × 1, FFR019FND (kit n°1) × 1 – jamais 907350 / 907353 avec la FFR018FND, incompatibles (consigne du 02/12/2026 ; le dossier Forster Pro les mettait) ; 987010, 987011, 987454, 987702 × P ; 987072 × 3P ; 987081 × 2P.
- Unico 30 : 987499 × 1, 907327 × 2, 907337 × 2, 987009 × 1 ; 987071 × (4 + 2P) (à confirmer : n + 3 donne les mêmes valeurs
  sur le dossier) ; XA00001, XA00003, XA00004 × P ; XA00002, XA00005 × 2P (références provisoires du dossier).
- Pas de choix serrure / crémone en Unico.
- Kits WSS (serrure sur porte paire, crémone sur toutes les portes) : voir §8 quater ; remplacent les pièces WSS « Le repliable ».

### 13.5 Quincaillerie FMF 150 en Unico

Rail 10500A/600 et bandeau GJ10530P : L ; profil bas GH10430R, joint GH10430DC, seuil GHPG16 : L − 100 (50) ou L − 60 (30, 50+30),
en morceaux égaux de 6000 mm maximum. Supports GJ10530B et GJ10530BP : ceil((L − 50) / 500) + 1 chacun (le dossier n'est
compatible qu'avec un retrait entre 10 et 90 mm) ; embouts GJ10530EN : 2 ; montures et paumelles : règles du §8.
Pas d'aimants, pênes bas, gabarit, emballage ni notice (absents du dossier). FMF 100 non prévu en Unico.

### 13 bis. Serrure Unico au choix (07/12/2026)

Bloc « Serrure » en Unico (articles de l'application Serrure STD, série Unico standard) :
- corps 50 et 50+30 : sans serrure ; 1 point à mortaiser 987408 + gâche 987009 ; 1 point à rouleau 987404 + 987008 ;
  3 points FFR018FND + kit FFR019FND (par défaut, comme le dossier) ; 3 points à rouleau Stremler FFR017FND ;
- corps 30 : sans serrure ; 1 point 987499 (+ 907327 × 2, 907337 × 2, 987009, par défaut, comme le dossier) ; pas de 3 points ;
- sans serrure : ni serrure, ni verrouillage des vantaux (plaques 987010 / 987011, attaches 987072, 987454, 987702, 987081,
  987071, XA…), ni kits crémone WSS ;
- porte paire : kits serrure WSS à la place de la serrure choisie (choix grisé).
À confirmer : poignée / rosace avec les 1 point du corps 50 (aucune n'est ajoutée) ; désignation du 987008.

## 8 quater. Kits WSS – Presto et Unico (consignes Forster du 02/12/2026, `data/wss.json`)

- Porte **paire** : nombre pair de vantaux des deux côtés (2+0, 4+0, 2+2, 2+4…). Sinon porte **impaire** (1+2, 3+2, 5+5…).
- **Kits crémone WSS** = floor(k/2) + floor(m/2) (1+2 → 1 ; 3+2 → 2 ; 5+5 → 4 ; 2+0 → 1 ; 4+0 → 2 ; 2+4 → 3 ; 6+0 → 3).
  Contenu par kit : F19.3985.41 (FFR.065F) × 1, F19.3986.41 (066F) × 2, F19.3987.41 (067F) × 1, F19.3983.41 (068F) × 2,
  F19.3989.41 (069F) × 1, FFR.087F.ND.A (cache de têtière L202, sans code F19) × 1, 987081 (paquet de 10) × 1.
  Remplace les « pièces de paumelle » Presto (mêmes F19.39xx × paires) et les références provisoires XA00001 à XA00005 de l'Unico 30.
- **Porte impaire** : serrure de la gamme (Presto 1 ou 3 points, crémone Presto si impair des deux côtés ; Unico : ferrure du dossier)
  + kits crémone.
- **Porte paire** : 1 **kit serrure WSS** par côté équipé, à la place de la serrure de la gamme : F19.3979.41 (FFR.051F, Din L) ou
  F19.3980.41 (FFR.052F, Din R) selon le Din du vantail principal du côté (à la rencontre, ou au jambage en n + 0), F19.3981.41 (053F),
  F19.3982.41 (054F), F19.3983.41 (055F), F19.3984.41 (056F), FFR.057F.ND.A (cache de têtière L266, sans code F19) ; + kits crémone.
- **FFR.057F, FFR.087F et 987.081 : Unico seulement**, jamais en Presto (porte paire ou impaire ; consigne du 02/12/2026, 17 h 37). **Unico** : kits complets.
- F19.3983.41 : commun au kit serrure (FFR.055F) et au kit crémone (FFR.068F) → quantités additionnées. F19.3982.41 (054F) et
  F19.3987.41 (067F) restent deux articles distincts. Articles sans code F19 : référence FFR et quantité.
- Unico : la ligne 987081 du dossier (2 × P plaques) est remplacée par le 987.081 des kits crémone (à confirmer).
- Les pièces WSS « Le repliable » (option ajoutée le 02/12/2026 à 15 h) sont remplacées par ces kits.

## 9. Limites

Largeur par vantail (largeur de baie ÷ nombre de vantaux) : 500 à 1100 mm (maximum porté de 1000 à 1100 mm le 13/11/2026), bloquant. 2 à 13 vantaux.
Unico : la même plage est contrôlée sur la largeur réelle du vantail Lv (le dossier Forster Pro a des vantaux de 1100 mm pour 1116,7 mm de baie par vantail).

## 10. Export Excel (fichier d'import)

Bouton « Excel Forster Pro », fichier `export_excel_FP_<chantier>_<sens>_<k>+<m>_<L>x<H>.xlsx`. Format du fichier « export_excel_FP.xlsx » / « 2020 - Import - EN - Zusatzartikel.xlsx » fourni par Forster (feuille Tabelle1, listes de choix
de la feuille Tabelle2 conservées). Une ligne par pièce identique (article, longueur, coupes, emplacement).

| Colonne | Profilés et parcloses | Joints (au mètre) | Accessoires à la pièce |
|---|---|---|---|
| Article Number | référence | référence | référence |
| Lenght [mm] | longueur de débit | longueur totale en mm | 0 |
| Quantity | nombre de pièces | 1 | nombre de pièces |
| Formula | Fixed Length | Fixed Length | Fixed Length |
| Location | Top (dormant haut), Left (dormant gauche), Right (dormant droit), Free (le reste) | Free | Free |
| Primary Angles 1 / 2 | angle de coupe à chaque bout (Presto 45 / 90 ; Unico 135 / 90, 121 et 149 comme Forster Pro) | vide | vide |
| Secondary Angles 1 / 2 | 90 / 90 | vide | vide |
| Per Meter, Extension, Colour, Price, Formula 2, Length 2, Assembly Name | vides | vides | vides |

La quincaillerie est exportée comme les accessoires à la pièce (Lenght = 0). En Unico, les profilés Mantion (rail, bandeau, profil bas, joint, seuil) sont exportés comme des profilés (longueur réelle, 90 / 90, Free).

Les remplissages (pas de référence article) ne sont pas exportés.

**Longueurs de plus de 6 m (02/12/2026, Presto et Unico)** : toute ligne de profilé de plus de 6000 mm est exportée
en deux lignes (les joints au mètre restent en une seule ligne, longueur totale, quantité 1 – consigne du 02/12/2026) : une ligne de 6000 mm avec le nombre de barres entières, une ligne avec la longueur restante (quantité 1).
Ex. 15,99 m → 2 × 6000 + 1 × 3990 ; 24,17 m → 4 × 6000 + 1 × 170 ; 12 m → 2 × 6000. Forster Pro fait l'optimisation.
L'écran et l'export CSV ne changent pas.

## 11. Écarts connus avec la liste de débit de référence

- A 8+1 (Din, T/Z), I 6+1 (Din) : non conformes aux règles retenues.
- I 3+1, I 3+3, I 5+1, I 6+1 : T face à T ou Z face à Z dans le PDF → erreurs du PDF (corrigées par la règle intérieure, confirmée).
- Dormant haut > 5900 : coupé par le configurateur (le PDF ne coupe pas toujours).

## 12. Questions ouvertes

limites de hauteur ·
bas de porte · autres remplissages · traverses corps 20 / 20-50 et épaisseur 10 (profils à fournir) · Unico : joints sur une autre taille de vantail, 987071, références XA00001 à XA00005, quantité des supports GJ10530B / BP (sets de 4 ?), aimants / pênes / notice absents du dossier, FMF 100.
