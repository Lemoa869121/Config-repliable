# Extraction des coupes Forster → `data/coupes.json` (version 2)

Les coupes de l'application reprennent les contours exacts des profils des plans Forster Pro (PDF « …_DET.pdf »).

1. Convertir chaque page en SVG : `pdftocairo -svg -f N -l N plan.pdf /tmp/c2/prrN.svg`
2. Segments : `python3 outils/coupes/segs.py /tmp/c2/prrN.svg /tmp/c2/prrN.json`
3. Contrôle d'une page : `python3 outils/coupes/pages.py /tmp/c2/prrN.json` (axe du verre, profondeur, coupures, longueurs des nœuds)
   et aperçu d'une zone : `python3 outils/coupes/vue.py /tmp/c2/prrN.json x0,y0,x1,y1 vue.png 4 10`
4. Déclarer la page dans `PAGES` de `construire.py` (gamme, corps, sens, répartition), puis `python3 outils/coupes/construire.py`.

Fonctionnement :
- `auto.py` trouve le verre (paires de lignes à 9 ou 24 mm d'écart) et ses coupures ; `pages.py` coupe la coupe au milieu de chaque
  coupure → un nœud par morceau (coupe horizontale : mur, jonctions, mur ou jambage ; coupe verticale : haut, bas).
- `construire.py` nomme chaque nœud d'après la répartition calculée par `js/calcul.js` (lettres T / Z des montants, « 5 » = profil
  serrure en 50, jambage) et l'enregistre par gamme-corps et par sens. Les traverses (même dessin dans les deux sens) viennent de
  XG61202A (Presto 50) et UP (Unico).
- Coordonnées en mm réels (plans au 1:5 ; échelle réglable : `ECHELLES` dans construire.py, ex. KDI-UNR I 2+0 au 1:7), u le long de la coupe, v profondeur depuis l'axe du verre ; tracés simplifiés
  (Douglas-Peucker 0,08 mm) et chaînés.

Sources (02/12/2026) : KDI-PRR (Presto 50 ext. / int., corps 20 ext., corps 20/50 int.), KDI-UNR (Unico 50 ext. / int.),
UP (Unico 50 traverses ; Unico 30 coupe verticale, porte battante), XG61202A (traverses Presto).
Manquent : Presto corps 20 int., corps 20/50 ext. (et répartitions avec le profil serrure ailleurs qu'en 3+3), Unico 30 coupe horizontale, Unico 50+30.
