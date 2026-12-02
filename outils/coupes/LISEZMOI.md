# Extraction des coupes Forster → `data/coupes.json`

Les coupes de l'application reprennent les contours exacts des profils des plans Forster Pro (PDF « …_DET.pdf »).

1. `pdftocairo -svg plan.pdf /tmp/coupes/xg.svg` (une page par fichier : `-f N -l N`)
2. `python3 outils/coupes/segs.py /tmp/coupes/xg.svg /tmp/coupes/xg.json` : segments vectoriels (coordonnées page, pt).
3. `python3 outils/coupes/vue.py /tmp/coupes/xg.json x0,y0,x1,y1 vue.png 4 10` : aperçu d'une zone avec grille, pour repérer
   les coupures du verre (limites des nœuds) et l'axe du verre.
4. Renseigner les limites dans `extraire.py`, puis `python3 outils/coupes/extraire.py`.

Un nœud = morceau de coupe entre deux coupures du verre ; coordonnées en mm réels (plan au 1:5) :
u le long de la coupe, v profondeur depuis l'axe du verre. L'application assemble les nœuds bout à bout
(mur, jonctions T|Z / Z|T, jambage ; haut, traverses, bas), en miroir pour le côté droit et retournés en intérieur.

Sources (02/12/2026) : XG61202A Pos 002 (Presto corps 50, A-A et C-C), UP Pos 001 / 002 (Unico 50, A-A).
Manquent : Presto corps 20 / 20-50, Unico 30 / 50+30, coupe horizontale Unico (jonction 533752 / 533753).
