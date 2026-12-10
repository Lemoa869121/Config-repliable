/*
 * Config-repliable – moteur de calcul
 * Fonctions pures : aucune dépendance au navigateur, utilisables aussi sous Node (tests).
 *
 * Notations : L = largeur de baie, H = hauteur de baie, n = nombre de vantaux,
 * k = vantaux repliés à gauche, m = vantaux repliés à droite (n = k + m).
 */
(function (racine) {
  'use strict';

  /* ---------- Arrondis ---------- */
  function arrondi(x, decimales) {
    var f = Math.pow(10, decimales || 0);
    return Math.round(x * f + (x >= 0 ? 1e-6 : -1e-6)) / f;
  }

  /* ---------- Din de chaque vantail ----------
   * Extérieur (A 3+2 = L R L R R confirmé le 10/11/2026) : alternance L, R, L… depuis la gauche ;
   *   s'il y a au moins un vantail à droite, le dernier vantail est toujours R ; tout à droite : miroir.
   * Intérieur : groupe gauche depuis le mur L, R, L… ; groupe droit depuis le mur R, L, R… ; puis tout inversé
   *   (Unico I 2+2 EZZSG = R L R L, conforme).
   * Extérieur, porte paire des deux côtés (2+2, 2+4…) : groupe gauche L, groupe droit R (XG60330A, A 2+2 = L L R R).
   */
  function dinVantaux(k, m, sens) {
    var res = [], i, n = k + m;
    function inv(d) { return d === 'L' ? 'R' : 'L'; }
    if (sens === 'int') {
      for (i = 0; i < k; i++) res.push(i % 2 === 0 ? 'L' : 'R');
      var droite = [];
      for (i = 0; i < m; i++) droite.push(i % 2 === 0 ? 'R' : 'L');
      return res.concat(droite.reverse()).map(inv);
    }
    // Porte paire des deux côtés (XG60330A, Presto A 2+2 = L L R R) : groupe gauche en L, groupe droit en R
    if (k >= 2 && m >= 2 && k % 2 === 0 && m % 2 === 0) {
      for (i = 0; i < n; i++) res.push(i < k ? 'L' : 'R');
      return res;
    }
    if (k === 0) return dinVantaux(m, 0, 'ext').reverse().map(inv);
    for (i = 0; i < n; i++) res.push(i % 2 === 0 ? 'L' : 'R');
    if (m >= 1) res[n - 1] = 'R';
    return res;
  }

  /* ---------- Montants T / Z ----------
   * Règle générale : jamais T face à T ni Z face à Z.
   * Positions confirmées par Forster le 10/11/2026 : A 3+2 = TT ZZ TT ZT ZT ; I 3+2 = ZZ TT ZZ TT ZZ.
   * L'intérieur n'est donc PAS le simple inverse de l'extérieur.
   */
  function inverserTZ(s) {
    return s.split('').map(function (c) { return c === 'T' ? 'Z' : 'T'; }).join('');
  }
  function oppose(x) { return x === 'T' ? 'Z' : 'T'; }

  /* Extérieur – par jonctions. 'TZ' = montant droit du vantail de gauche en T, montant gauche du suivant en Z.
   *  - montants contre le dormant : T ;
   *  - groupe gauche depuis le mur : T|Z, Z|T, T|Z… ;
   *  - 1 vantail à droite : rencontre Z|T ; 2 ou plus : rencontre T|Z si le groupe gauche est impair,
   *    Z|T s'il est pair (4+3 = TT ZZ TT ZZ TT ZZ TT), puis T|Z, Z|T… depuis la rencontre ;
   *  - tout à droite : miroir de « tout à gauche ».
   */
  function jonctionsExterieur(k, m) {
    var j = [], i;
    for (i = 0; i < k - 1; i++) j.push(i % 2 === 0 ? 'TZ' : 'ZT');
    if (m === 0) return j;
    if (m === 1) { j.push('ZT'); return j; }
    // Rencontre : groupe gauche impair → T|Z (3+2, 3+3) ; pair → on continue l'alternance, Z|T (4+3) – Forster 13/11/2026
    j.push(k % 2 === 1 ? 'TZ' : 'ZT');
    for (i = 0; i < m - 1; i++) j.push(i % 2 === 0 ? 'TZ' : 'ZT');
    return j;
  }

  function montantsExterieur(k, m) {
    var n = k + m;
    var jonctions = k === 0
      ? jonctionsExterieur(m, 0).reverse().map(function (s) { return s[1] + s[0]; })
      : jonctionsExterieur(k, m);
    var v = [], i;
    for (i = 0; i < n; i++) v.push({ g: 'T', d: 'T' });
    for (i = 0; i < n - 1; i++) { v[i].d = jonctions[i][0]; v[i + 1].g = jonctions[i][1]; }
    return v;
  }

  /* Intérieur – par groupes, profils inversés (montants contre le dormant en Z) :
   *  - chaque groupe alterne ZZ, TT, ZZ… en partant de son mur ;
   *  - en cas de conflit à la rencontre, un seul vantail mixte (le dernier du groupe gauche
   *    s'il n'y a qu'un vantail à droite, sinon le premier du groupe droit).
   */
  function montantsInterieur(k, m) {
    var n = k + m, v = [], i;
    for (i = 0; i < k; i++) { var a = i % 2 === 0 ? 'T' : 'Z'; v.push({ g: a, d: a }); }
    var droite = [];
    for (i = 0; i < m; i++) { var b = i % 2 === 0 ? 'T' : 'Z'; droite.push({ g: b, d: b }); }
    v = v.concat(droite.reverse());
    v[0].g = 'T'; v[n - 1].d = 'T';
    if (k >= 1 && m >= 1 && v[k - 1].d === v[k].g) {
      if (m === 1) v[k - 1].d = oppose(v[k].g);
      else v[k].g = oppose(v[k - 1].d);
    }
    return v.map(function (x) { return { g: inverserTZ(x.g), d: inverserTZ(x.d) }; });
  }

  /* Montant « profil serrure » (option corps 20 + profil serrure en 50) – règle Forster du 13/11/2026 :
   * 1 seul vantail d'un côté → montant de ce vantail côté rencontre ; sinon dernier vantail du groupe gauche
   * côté rencontre ; tout d'un côté → montant du dernier vantail, côté dormant opposé. */
  function positionProfilSerrure(k, m) {
    var n = k + m;
    if (m === 0) return { vantail: n, cote: 'd' };
    if (k === 0) return { vantail: 1, cote: 'g' };
    if (m === 1) return { vantail: n, cote: 'g' };
    if (k === 1) return { vantail: 1, cote: 'd' };
    return { vantail: k, cote: 'd' };
  }

  /* Profil (T ou Z) des montants gauche / droit de chaque vantail */
  function montantsVantaux(k, m, sens, paire) {
    if (paire && k >= 2 && m >= 2 && k % 2 === 0 && m % 2 === 0) return montantsPaire(k, m, sens);
    return sens === 'int' ? montantsInterieur(k, m) : montantsExterieur(k, m);
  }

  /* Porte paire des deux côtés (2+2, 2+4, 4+4…) : deux portes n + 0 qui se rencontrent au centre.
   * Chaque groupe depuis son mur : ZZ, TT, ZZ… ; montants contre le dormant en Z (int.) ou en T (ext.).
   * Relevé sur XG60330A (Presto A 2+2 : TZ | T· | ·T | ZT) et EZZSG (Unico I 2+2 : ZZ | T· | ·T | ZZ),
   * les deux montants du centre (·) étant des montants de jambage (32851 / 531751). */
  function montantsPaire(k, m, sens) {
    var v = [], i, a;
    for (i = 0; i < k; i++) { a = i % 2 === 0 ? 'Z' : 'T'; v.push({ g: a, d: a }); }
    var droite = [];
    for (i = 0; i < m; i++) { a = i % 2 === 0 ? 'Z' : 'T'; droite.push({ g: a, d: a }); }
    v = v.concat(droite.reverse());
    if (sens !== 'int') { v[0].g = 'T'; v[v.length - 1].d = 'T'; }
    return v;
  }

  /* ---------- Coupe d'une pièce trop longue sur les axes des vantaux ---------- */
  function decouperSurAxes(axes, longueurUtile) {
    // axes : largeurs d'axe successives (somme = longueur totale)
    var total = axes.reduce(function (a, b) { return a + b; }, 0);
    if (total <= longueurUtile + 1e-9) return [total];
    var bornes = [], cumul = 0, i;
    for (i = 0; i < axes.length - 1; i++) { cumul += axes[i]; bornes.push(cumul); }
    var meilleur = null;
    // Nombre minimal de morceaux, puis morceaux les plus équilibrés (plus grand morceau le plus petit)
    for (var nb = 2; nb <= axes.length && !meilleur; nb++) {
      combinaisons(bornes.length, nb - 1).forEach(function (choix) {
        var pts = [0].concat(choix.map(function (c) { return bornes[c]; }), [total]);
        var morceaux = [];
        for (var p = 0; p < pts.length - 1; p++) morceaux.push(pts[p + 1] - pts[p]);
        var maxi = Math.max.apply(null, morceaux);
        if (maxi > longueurUtile + 1e-9) return;
        var mini = Math.min.apply(null, morceaux);
        if (!meilleur || maxi < meilleur.maxi - 1e-9 ||
            (Math.abs(maxi - meilleur.maxi) < 1e-9 && mini > meilleur.mini + 1e-9)) {
          meilleur = { morceaux: morceaux, maxi: maxi, mini: mini };
        }
      });
    }
    return meilleur ? meilleur.morceaux : null; // null : impossible (un axe dépasse la barre)
  }

  function combinaisons(n, p) {
    var res = [];
    (function rec(debut, courant) {
      if (courant.length === p) { res.push(courant.slice()); return; }
      for (var i = debut; i < n; i++) { courant.push(i); rec(i + 1, courant); courant.pop(); }
    })(0, []);
    return res;
  }

  /* ---------- Optimisation des barres (premier ajustement décroissant) ---------- */
  function optimiserBarres(longueurs, longueurUtile, traitDeScie) {
    var pieces = longueurs.slice().sort(function (a, b) { return b - a; });
    var barres = [];
    pieces.forEach(function (l) {
      var place = false;
      for (var i = 0; i < barres.length; i++) {
        var besoin = l + (barres[i].pieces.length ? traitDeScie : 0);
        if (barres[i].reste + 1e-9 >= besoin) {
          barres[i].pieces.push(l); barres[i].reste -= besoin; place = true; break;
        }
      }
      if (!place) barres.push({ pieces: [l], reste: longueurUtile - l });
    });
    var net = longueurs.reduce(function (a, b) { return a + b; }, 0);
    var brut = barres.length * longueurUtile;
    return {
      barres: barres,
      nombre: barres.length,
      netMm: net,
      chutePct: brut ? arrondi((brut - net) / brut * 100, 1) : 0
    };
  }

  /* ---------- Quincaillerie FMF 150 (Mantion OPENTEC) ----------
   * Règles vérifiées sur les 40 devis Slidsoft (20 configurations × repli intérieur / extérieur) :
   *  - paumelles : par groupe de g vantaux, floor(g/2) + 1 sets ; groupe gauche 1 HOL + reste HOR,
   *    groupe droit reste HOL + 1 HOR (intérieur) ; extérieur : HOL <-> HOR ;
   *  - montures : floor((n - 1)/2) ; une EH remplace une IH si les deux côtés ont des vantaux en nombres
   *    de parités différentes (intérieur : EHL si le côté pair est à gauche ; extérieur : inversé) ;
   *  - aimants floor(n/2) + 1 ; pênes bas floor(n/2) ;
   * Règles Forster (10/11/2026) :
   *  - rail, profil bas, joint, seuil : barres de 6000 mm → arrondi supérieur de L / 6000 ;
   *  - supports : 1 à chaque bout + 1 tous les 500 mm → ceil(L / 500) + 1 supports, par sets de 4.
   */
  function montagesFMF150(k, m, sens) {
    var n = k + m;
    function sets(g) { return g > 0 ? Math.floor(g / 2) + 1 : 0; }
    var hol = (k > 0 ? 1 : 0) + (m > 0 ? sets(m) - 1 : 0);
    var hor = (k > 0 ? sets(k) - 1 : 0) + (m > 0 ? 1 : 0);
    if (sens === 'ext') { var t = hol; hol = hor; hor = t; }
    // Montures (nomenclature Forster « Le repliable » p. 14-17, 02/12/2026) : par groupe de g vantaux,
    // floor((g − 1) / 2) montures intermédiaires + 1 monture d'extrémité si g est pair.
    // Intérieur : groupe gauche pair → EHL, groupe droit pair → EHR ; extérieur : inversé.
    // (Avant le 02/12/2026 : une seule EH quand les deux côtés avaient des parités différentes ;
    // identique sauf quand les deux côtés sont pairs ou pour n + 0 pair.)
    var montures = Math.floor(k / 2) + Math.floor(m / 2);
    var ehGauche = k > 0 && k % 2 === 0 ? 1 : 0, ehDroite = m > 0 && m % 2 === 0 ? 1 : 0;
    var ehl = sens === 'int' ? ehGauche : ehDroite, ehr = sens === 'int' ? ehDroite : ehGauche;
    return { hol: hol, hor: hor, montures: montures, ehl: ehl, ehr: ehr };
  }

  function quincaillerieFMF150(k, m, sens, largeur, q) {
    var n = k + m, a = q.articles, mt = montagesFMF150(k, m, sens);
    var hol = mt.hol, hor = mt.hor, montures = mt.montures, ehl = mt.ehl, ehr = mt.ehr;
    var barres = Math.ceil(largeur / q.barres.longueur - 1e-9);
    var nbSupports = Math.ceil(largeur / q.supports.entraxe - 1e-9) + 1;
    var lignes = [
      [a.rail, barres], [a.profilBas, barres], [a.joint, barres], [a.seuil, barres],
      [a.montureIntermediaire, montures - ehl - ehr], [a.montureExtremiteGauche, ehl], [a.montureExtremiteDroite, ehr],
      [a.paumellesGauche, hol], [a.paumellesDroite, hor],
      [a.supports, Math.ceil(nbSupports / q.supports.parSet)],
      [a.aimant, Math.floor(n / 2) + 1], [a.pene, Math.floor(n / 2)],
      [a.emballage, 1], [a.notice, 1]
    ];
    return lignes.filter(function (l) { return l[1] > 0; }).map(function (l) {
      return { ref: l[0].ref, designation: l[0].designation, qte: l[1], unite: 'Pce' };
    });
  }

  /* ---------- Kit de gabarit (consigne du 07/12/2026) ----------
   * Toujours présent avec une quincaillerie, selon la quincaillerie choisie ; 1 de chaque article lorsque nécessaire :
   * paumelles (toujours), montures (s'il y en a), paumelles intermédiaires (FMF 100 : à partir de 3 vantaux d'un côté),
   * joint cache-poussière (toujours, perçage pour le passage des pènes). */
  function kitGabarit(q, k, m, sens, fmf100) {
    var kit = q && q.kitGabarit;
    if (!kit) return null;
    var montures = fmf100 ? Math.floor((k + m) / 2) : montagesFMF150(k, m, sens).montures;
    var besoin = { paumelles: true, montures: montures > 0, paumellesIntermediaires: Math.max(k, m) >= 3, joint: true };
    return { libelle: kit.libelle, lignes: kit.articles.filter(function (a) { return besoin[a.condition] !== false; }).map(function (a) {
      return { ref: a.ref, designation: a.designation, qte: 1, unite: 'Pce' };
    }) };
  }

  /* ---------- Quincaillerie FMF 150 en Unico (dossier Forster Pro du 19/11/2026) ----------
   *  - rail et bandeau : longueur L ; profil bas, joint et seuil : L − déduction (100 en 50, 60 en 30) ;
   *    pièces de plus de 6000 mm coupées en morceaux égaux ;
   *  - supports équerre GJ10530B et supports de bandeau GJ10530BP : ceil((L − 50) / 500) + 1 chacun
   *    (le dossier donne 8 pour 3350, 12 pour 5510, 15 pour 6590, 21 pour 9830) ; embouts GJ10530EN : 2 ;
   *  - montures et paumelles : règles FMF 150 (montagesFMF150), identiques au dossier.
   * Renvoie les pièces à débiter (famille « fmf ») et les articles à la pièce.
   */
  function quincaillerieFMFUnico(k, m, sens, largeur, deduction, q) {
    var a = q.articles, mt = montagesFMF150(k, m, sens), maxi = q.barres.longueur;
    var pieces = [];
    function profil(article, longueur, element) {
      var nb = Math.ceil(longueur / maxi - 1e-9);
      for (var i = 0; i < nb; i++) {
        pieces.push({ famille: 'fmf', ref: article.ref, designation: article.designation, longueur: arrondi(longueur / nb, 1),
          coupe: '90° / 90°', element: element + (nb > 1 ? ' (morceau ' + (i + 1) + '/' + nb + ')' : ''), vantail: null });
      }
    }
    profil(a.rail, largeur, 'Rail');
    profil(a.bandeau, largeur, 'Bandeau');
    profil(a.profilBas, largeur - deduction, 'Profil bas');
    profil(a.joint, largeur - deduction, 'Joint cache-poussière');
    profil(a.seuil, largeur - deduction, 'Seuil');
    var supports = Math.ceil((largeur - q.supports.retrait) / q.supports.entraxe - 1e-9) + 1;
    var lignes = [
      [a.supports, supports], [a.supportsBandeau, supports], [a.emboutsBandeau, q.embouts],
      [a.montureIntermediaire, mt.montures - mt.ehl - mt.ehr], [a.montureExtremiteGauche, mt.ehl], [a.montureExtremiteDroite, mt.ehr],
      [a.paumellesGauche, mt.hol], [a.paumellesDroite, mt.hor]
    ].filter(function (l) { return l[1] > 0; }).map(function (l) {
      return { ref: l[0].ref, designation: l[0].designation, qte: l[1], unite: 'Pce' };
    });
    return { pieces: pieces, lignes: lignes };
  }

  /* ---------- Quincaillerie FMF 100 (Mantion OPENTEC) ----------
   * Règles vérifiées sur les 80 devis Slidsoft (20 configurations × intérieur / extérieur × murale / plafond) :
   *  - aucun article gauche / droite : intérieur = extérieur ;
   *  - montures : floor((n - 1)/2) ; une GJ10430EH remplace une IH si les deux côtés ont des vantaux
   *    en nombres de parités différentes ;
   *  - 1512SOM12 = montures ; 1512SOG = 2 × n + 2 × côtés équipés + EH ;
   *  - GHLK-01 = montures ; GHLK-02 = nombre de côtés ayant un nombre impair de vantaux ≥ 3 ;
   *  - emballage (GH10430L en murale, GH10430LSB en plafond) seulement si les deux côtés ont des vantaux ;
   *  - fixation murale seulement : bandeau, équerres, supports et embouts de bandeau ;
   *    supports de bandeau : arrondi supérieur de L / 2500 (relevé Slidsoft, à confirmer).
   * Règles Forster (comme le FMF 150) : rail, bandeau, profil bas, joint, seuil en barres de 6000 mm ;
   *  équerres : 1 à chaque bout + 1 tous les 500 mm, par sets de 4.
   */
  function quincaillerieFMF100(k, m, largeur, fixation, q) {
    var n = k + m, a = q.articles, murale = fixation !== 'plafond';
    var montures = Math.floor((n - 1) / 2);
    var eh = (k > 0 && m > 0 && (k % 2) !== (m % 2) && montures > 0) ? 1 : 0;
    var cotes = (k > 0 ? 1 : 0) + (m > 0 ? 1 : 0);
    var impairs3 = [k, m].filter(function (g) { return g >= 3 && g % 2 === 1; }).length;
    var barres = Math.ceil(largeur / q.barres.longueur - 1e-9);
    var equerres = Math.ceil((Math.ceil(largeur / q.equerres.entraxe - 1e-9) + 1) / q.equerres.parSet);
    var emballage = (k > 0 && m > 0) ? 1 : 0;
    var lignes = [
      [a.rail, barres],
      [a.bandeau, murale ? barres : 0],
      [a.equerres, murale ? equerres : 0],
      [a.supportsBandeau, murale ? Math.ceil(largeur / q.supportsBandeau.largeurParSet - 1e-9) : 0],
      [a.emboutsBandeau, murale ? 1 : 0],
      [a.profilBas, barres], [a.joint, barres], [a.seuil, barres],
      [a.montureIntermediaire, montures - eh], [a.montureExtremite, eh],
      [a.charniereM12, montures], [a.charniereGraisseur, 2 * n + 2 * cotes + eh],
      [a.aimant26, montures], [a.aimant60, impairs3],
      [murale ? a.emballageMural : a.emballagePlafond, emballage],
      [a.notice, 1]
    ];
    return lignes.filter(function (l) { return l[1] > 0; }).map(function (l) {
      return { ref: l[0].ref, designation: l[0].designation, qte: l[1], unite: 'Pce' };
    });
  }

  /* ---------- Fermeture : serrure, crémone, pièces de paumelle (consignes Forster du 13/11/2026) ----------
   *  - serrure sur toutes les portes : 1 point ou 3 points ;
   *  - crémone seulement si le nombre de vantaux est impair des deux côtés (3+1, 5+1, 3+3…) ;
   *  - pièces de paumelle FFR.065F à FFR.069F : 1, 2, 1, 2, 1 par paire de vantaux repliés,
   *    soit × (floor(k/2) + floor(m/2)), quelle que soit la quincaillerie (consigne du 13/11/2026).
   * Les articles identiques (ex. F19.3976.41 de la serrure 3 points et de la crémone) sont additionnés.
   */
  function avecCremone(k, m) { return k % 2 === 1 && m % 2 === 1; }
  /* Paires de vantaux repliés : floor(k/2) + floor(m/2) (3+1 → 1, 5+1 → 2, 4+3 → 3, 5+4 → 4…) */
  function pairesRepliees(k, m) { return Math.floor(k / 2) + Math.floor(m / 2); }

  /* ---------- Kits WSS (consignes Forster du 02/12/2026), Presto et Unico ----------
   * Porte « paire » : nombre pair de vantaux des deux côtés (2+0, 4+0, 2+2, 2+4…).
   * Kits crémone = floor(k/2) + floor(m/2) (1+2 → 1, 3+2 → 2, 5+5 → 4, 2+0 → 1, 4+0 → 2, 2+4 → 3, 6+0 → 3).
   * Porte paire : 1 kit serrure WSS par côté équipé (à la place de la serrure de la gamme), avec FFR.051F (Din L)
   * ou FFR.052F (Din R) selon le Din du vantail principal du côté (vantail à la rencontre, ou au jambage en n + 0).
   * FFR.057F, FFR.087F et 987.081 : Unico seulement (jamais en Presto, consigne du 02/12/2026) ; Unico : kits complets.
   * Renvoie { paire, kitsSerrure, kitsCremone, lignes }. */
  function portePaire(k, m) { return k % 2 === 0 && m % 2 === 0; }
  function kitsWSS(cfg, w, gamme) {
    var k = cfg.gauche, m = cfg.droite, paire = portePaire(k, m), unico = gamme === 'unico';
    var din = dinVantaux(k, m, cfg.sens);
    var principaux = [];
    if (paire) {
      if (k > 0) principaux.push(din[k - 1]);
      if (m > 0) principaux.push(din[k]);
    }
    var nbCremone = pairesRepliees(k, m), lignes = [];
    principaux.forEach(function (d) {
      w.kitSerrure.articles.forEach(function (a) {
        if (a.din && a.din !== d) return;
        if (a.unicoSeulement && !unico) return;
        lignes.push({ article: a, qte: a.qte, groupe: w.kitSerrure.libelle });
      });
    });
    if (nbCremone > 0) {
      w.kitCremone.articles.forEach(function (a) {
        if (a.unicoSeulement && !unico) return;
        lignes.push({ article: a, qte: a.qte * nbCremone, groupe: w.kitCremone.libelle });
      });
    }
    return { paire: paire, kitsSerrure: principaux.length, kitsCremone: nbCremone, dinPrincipaux: principaux, lignes: lignes };
  }

  function fermeture(cfg, f, quincaillerie) {
    var lignes = [], index = {};
    function ajouter(a, qte, groupe) {
      if (!(qte > 0)) return;
      if (index[a.ref]) { index[a.ref].qte += qte; return; }
      index[a.ref] = { ref: a.ref, designation: a.designation, qte: qte, unite: 'Pce', groupe: groupe };
      lignes.push(index[a.ref]);
    }
    // Presto (02/12/2026) : serrure 1 ou 3 points seulement sur les portes impaires ; porte paire → kits serrure WSS
    var kw = f.wss ? kitsWSS(cfg, f.wss, 'presto') : null;
    var serrure = null;
    if (!kw || !kw.paire) {
      serrure = f.serrures[cfg.serrure] || f.serrures['1pt'];
      serrure.articles.forEach(function (a) { ajouter(a, a.qte, 'Serrure'); });
    }
    var cremone = null;
    if (avecCremone(cfg.gauche, cfg.droite)) {
      cremone = f.cremones[cfg.cremone] || f.cremones.levier;
      cremone.articles.forEach(function (a) { ajouter(a, a.qte, 'Crémone'); });
    }
    var paires = pairesRepliees(cfg.gauche, cfg.droite);
    if (kw) kw.lignes.forEach(function (l) { ajouter(l.article, l.qte, l.groupe); });
    else f.piecesPaumelle.articles.forEach(function (a) { ajouter(a, a.parPaire * paires, 'Pièces de paumelle'); });
    return { lignes: lignes, serrure: serrure ? serrure.libelle : kw.kitsSerrure + ' kit(s) serrure WSS (porte paire)',
      cremone: cremone ? cremone.libelle : null, paires: paires, wss: kw };
  }

  /* ---------- Ferrure Unico (dossier Forster Pro du 19/11/2026) ----------
   * Quantité = fixe + parPaire × P, avec P = floor(n / 2). Pas de choix serrure / crémone en Unico. */
  /* Choix de serrure Unico (07/12/2026) : sans / 1 point / 3 points selon le corps (data/fermeture-unico.json « serrures ») */
  function serrureUnico(cfg, f) {
    var liste = f.serrures && f.serrures[f.ferrureParCorps[cfg.corps]];
    if (!liste) return null;
    return liste.filter(function (o) { return o.cle === cfg.serrureUnico; })[0] || liste.filter(function (o) { return o.defaut; })[0];
  }

  function fermetureUnico(cfg, f) {
    var fe = f.ferrures[f.ferrureParCorps[cfg.corps]];
    var P = Math.floor((cfg.gauche + cfg.droite) / 2);
    var kw = f.kitsWSS ? kitsWSS(cfg, f.kitsWSS, 'unico') : null;
    var su = serrureUnico(cfg, f);
    // Sans serrure (hors porte paire) : ni serrure, ni verrouillage des vantaux, ni kits crémone WSS
    var sans = su && su.sansVerrouillage && !(kw && kw.paire);
    var lignes = [], index = {};
    function ajouter(ref, designation, qte, groupe, aConfirmer) {
      if (!(qte > 0)) return;
      if (index[ref]) { index[ref].qte += qte; return; }
      index[ref] = { ref: ref, designation: designation, qte: qte, unite: 'Pce', groupe: groupe, aConfirmer: aConfirmer || null };
      lignes.push(index[ref]);
    }
    fe.articles.forEach(function (a) {
      if (su && a.groupe === 'Serrure') return;  // remplacée par la serrure choisie
      if (sans && a.groupe === 'Verrouillage des vantaux') return;
      // Porte paire : kits serrure WSS à la place de la serrure du dossier ; pièces WSS provisoires (XA…) remplacées par les kits crémone
      if (kw && kw.paire && a.groupe === 'Serrure') return;
      if (kw && /^XA\d+/.test(a.ref)) return;
      // 987081 : fourni par les kits crémone (« le paquet de 10 », consigne du 02/12/2026) au lieu de 2 × P pièces du dossier
      if (kw && kw.kitsCremone > 0 && a.ref === '987081') return;
      ajouter(a.ref, a.designation, (a.fixe || 0) + (a.parPaire || 0) * P, a.groupe, a.aConfirmer);
    });
    if (su && !(kw && kw.paire)) su.articles.forEach(function (a) { ajouter(a.ref, a.designation, a.fixe || 1, a.groupe, a.aConfirmer); });
    if (kw && !sans) kw.lignes.forEach(function (l) { ajouter(l.article.ref, l.article.designation, l.qte, l.groupe); });
    var libelle = kw && kw.paire ? kw.kitsSerrure + ' kit(s) serrure WSS (porte paire) – ' + fe.libelle.replace(/ \(.*\)$/, '')
      : su ? 'Unico ' + cfg.corps + ' – ' + su.libelle : fe.libelle;
    return { lignes: lignes, serrure: libelle, cremone: null, paires: P, unico: true, wss: kw };
  }


  /* ---------- Parclosage (tableau Forster Presto VP 3.8.22 / 3.8.23) ----------
   * Pour une épaisseur de remplissage y, liste des combinaisons parclose + joint extérieur + joint intérieur
   * possibles, triées par préférence : joint extérieur 905312 avant 905314 ; joint intérieur 905316,
   * puis 905315, puis 905317 ; à égalité, parclose la plus large.
   */
  /* Unico (tableau 6.7.3, consigne du 19/11/2026) : matière de parclose au choix (acier, inox, aluminium) ;
   * joint extérieur 985302 avant 905812, puis parclose la plus étroite. */
  function combinaisonsParclosage(y, p, matiere) {
    var pe = p.priorite.jointsExterieurs, pi = p.priorite.jointsInterieurs, etroite = p.priorite.parclose === 'etroite';
    if (p.matieres && !p.matieres[matiere]) matiere = Object.keys(p.matieres)[0];
    return p.tableau.filter(function (l) {
      return l[0] === y && (!p.matieres || p.parcloses[l[1]].matiere === matiere);
    }).map(function (l) {
      return { cle: l[1] + '|' + l[2] + '|' + l[3], epaisseur: l[0], parclose: l[1], jointExterieur: l[2], jointInterieur: l[3], a2: l[4],
        b: p.parcloses[l[1]].b };
    }).sort(function (x, z) {
      if (etroite) return pe.indexOf(x.jointExterieur) - pe.indexOf(z.jointExterieur) || x.b - z.b;
      return pe.indexOf(x.jointExterieur) - pe.indexOf(z.jointExterieur) ||
        pi.indexOf(x.jointInterieur) - pi.indexOf(z.jointInterieur) || z.b - x.b;
    });
  }

  /* ---------- Contrôle des saisies ---------- */
  function controler(cfg, data) {
    var erreurs = [], alertes = [];
    var lim = data.limites || {};
    var n = cfg.gauche + cfg.droite;
    // Parclose inox retirée de la configuration (04/12/2026) : une ancienne saisie inox est calculée en acier
    if (data.parclosage && data.parclosage.matieres && cfg.matiereParclose && !data.parclosage.matieres[cfg.matiereParclose])
      alertes.push('Parclose « ' + cfg.matiereParclose + ' » plus proposée : calcul en ' + data.parclosage.matieres[Object.keys(data.parclosage.matieres)[0]].toLowerCase() + '.');
    if (!(cfg.largeur > 0)) erreurs.push('Indiquez la largeur de baie.');
    if (!(cfg.hauteur > 0)) erreurs.push('Indiquez la hauteur de baie.');
    if (n < (lim.vantauxMin || 2)) erreurs.push('Il faut au moins ' + (lim.vantauxMin || 2) + ' vantaux.');
    if (lim.vantauxMax && n > lim.vantauxMax) erreurs.push('Maximum ' + lim.vantauxMax + ' vantaux.');
    if (!data.corps[cfg.corps]) erreurs.push('Épaisseur de profil non disponible pour le moment.');
    var pc = data.parclosage, ep = Number(cfg.remplissage);
    if (!(ep > 0)) erreurs.push('Indiquez l\'épaisseur du remplissage.');
    else if (Math.round(ep) !== ep) erreurs.push('Épaisseur du remplissage : nombre entier de millimètres (tableau de parclosage).');
    else if (ep < pc.epaisseurMin || ep > pc.epaisseurMax) {
      erreurs.push('Épaisseur du remplissage hors tableau de parclosage : ' + pc.epaisseurMin + ' à ' + pc.epaisseurMax + ' mm.');
    } else if (!combinaisonsParclosage(ep, pc, cfg.matiereParclose).length) erreurs.push('Aucune parclose ne convient pour ' + ep + ' mm.');
    if (n >= 1 && cfg.largeur > 0) {
      var cs = data.corps[cfg.corps], parLv = lim.controleLargeur === 'vantail' && cs;
      // Presto : baie ÷ n ; Unico : largeur réelle du vantail Lv = (L − dormant) / n + recouvrement
      var D = parLv ? cs.cotes.dormantLargeur : 0, rc = parLv ? cs.cotes.recouvrementOuvrant : 0;
      var parVantail = (cfg.largeur - D) / n + rc;
      var libLarg = parLv ? 'Largeur de vantail' : 'Largeur par vantail';
      if (lim.largeurParVantailMax && parVantail > lim.largeurParVantailMax + 1e-9) {
        erreurs.push(libLarg + ' trop grande : ' + arrondi(parVantail, 1) + ' mm (maximum ' + lim.largeurParVantailMax +
          ' mm). Il faut au moins ' + Math.ceil((cfg.largeur - D) / (lim.largeurParVantailMax - rc) - 1e-9) + ' vantaux.');
      }
      if (lim.largeurParVantailMin && parVantail < lim.largeurParVantailMin - 1e-9) {
        erreurs.push(libLarg + ' trop petite : ' + arrondi(parVantail, 1) + ' mm (minimum ' + lim.largeurParVantailMin +
          ' mm). Au plus ' + Math.floor((cfg.largeur - D) / (lim.largeurParVantailMin - rc) + 1e-9) + ' vantaux.');
      }
    }
    if (cfg.quincaillerie && cfg.quincaillerie !== 'aucune') {
      var qc = data.quincailleries && data.quincailleries[cfg.quincaillerie];
      if (data.quincailleriesBloquees && data.quincailleriesBloquees[cfg.quincaillerie]) {
        erreurs.push(data.quincailleriesBloquees[cfg.quincaillerie]);
      } else if (!qc) {
        erreurs.push(data.gamme === 'unico' ? 'Quincaillerie non disponible en Unico (seul le FMF 150 du dossier Forster Pro est prévu).'
          : 'Quincaillerie non disponible pour le moment.');
      } else if (qc.limites) {
        var lq = qc.limites, nomQ = qc.libelle.replace(/ \(.*\)$/, '');
        if (lq.vantauxMin && n < lq.vantauxMin) erreurs.push(nomQ + ' : au moins ' + lq.vantauxMin + ' vantaux.');
        if (lq.vantauxMax && n > lq.vantauxMax) erreurs.push(nomQ + ' : ' + lq.vantauxMax + ' vantaux maximum.');
        if (lq.largeurMax && cfg.largeur > lq.largeurMax) erreurs.push(nomQ + ' : largeur maximum ' + lq.largeurMax + ' mm.');
        if (lq.hauteurMax && cfg.hauteur > lq.hauteurMax) erreurs.push(nomQ + ' : hauteur maximum ' + lq.hauteurMax + ' mm.');
        if (lq.pairPairInterdit && cfg.gauche % 2 === 0 && cfg.droite % 2 === 0) {
          erreurs.push(nomQ + ' : répartition ' + cfg.gauche + ' + ' + cfg.droite +
            ' impossible (nombre pair de vantaux des deux côtés).');
        }
      }
    }
    ['largeur', 'hauteur'].forEach(function (c) {
      var min = lim[c + 'Min'], max = lim[c + 'Max'];
      if (min && cfg[c] < min) alertes.push('La ' + c + ' est inférieure au minimum (' + min + ' mm).');
      if (max && cfg[c] > max) alertes.push('La ' + c + ' dépasse le maximum (' + max + ' mm).');
    });
    var listes = data.configurationsVerifiees || {};
    var verifiee = (listes[cfg.sens] || []).some(function (c) {
      return c[0] === cfg.gauche && c[1] === cfg.droite;
    });
    if (!verifiee && n >= 2) {
      alertes.push('Répartition ' + cfg.gauche + ' à gauche / ' + cfg.droite +
        ' à droite en ouverture ' + (cfg.sens === 'int' ? 'intérieure' : 'extérieure') +
        ' non vérifiée sur un exemple Forster : contrôlez les T / Z et les Din sur le schéma.');
    }
    if ((cfg.traverses || []).filter(Boolean).length && data.corps[cfg.corps]) {
      if (!data.corps[cfg.corps].traverses) erreurs.push('Traverses : profils à fournir pour cette épaisseur de profils.');
      else if (cfg.hauteur > 0) {
        var chv = champsVitres(cfg, data.corps[cfg.corps], cfg.hauteur - data.corps[cfg.corps].cotes.dormantHauteur);
        chv.erreurs.forEach(function (e) { erreurs.push(e); });
      }
    }
    return { erreurs: erreurs, alertes: alertes };
  }

  /* ---------- Traverses intermédiaires (objets XG61202A et UP du 02/12/2026) ----------
   * cfg.traverses : articles de traverse, de bas en haut (mêmes sur tous les vantaux).
   * cfg.cotesTraverses : cotes Forster (consigne du 02/12/2026) – [sol → axe de la traverse 1, entraxe 1 → 2, entraxe 2 → 3] ;
   * facultatives : les traverses sans cote se répartissent pour donner des champs égaux.
   * Le bas du vantail est au sol ; vue du cadre bas jusqu'à la parclose = cotes.basVisible (Presto 50 : 90, mesuré
   * sur XG61202A : axe 32852 à 500 = 90 + 365 + 45) ; vue du haut = déduction parclose verticale − basVisible.
   * Parclose d'un champ = distance entre les vues ; verre = parclose + (déduction parclose − déduction verre). */
  function champsVitres(cfg, corps, Hv) {
    var c = corps.cotes, liste = (cfg.traverses || []).filter(Boolean);
    var types = corps.traverses || {};
    var vHd = c.verreHauteur || c.verre;
    var delta = c.parcloseVerticale - vHd;
    var bas = c.basVisible != null ? c.basVisible : c.parcloseVerticale / 2;
    var haut = c.parcloseVerticale - bas;
    var res = { traverses: [], parcloses: [], verres: [], axes: [], entraxes: [], erreurs: [], basVisible: bas };
    if (!liste.length) { res.parcloses = [Hv - c.parcloseVerticale]; res.verres = [Hv - vHd]; return res; }
    liste.forEach(function (ref) {
      var t = types[ref];
      if (!t) { res.erreurs.push('Traverse ' + ref + ' non disponible pour cette épaisseur de profils.'); return; }
      res.traverses.push(t);
    });
    if (res.erreurs.length) return res;
    var T = res.traverses, nb = T.length;
    var cotes = (cfg.cotesTraverses || []).slice(0, nb).map(Number);
    // nombre de cotes données : les premières non vides
    var nDonnees = 0;
    while (nDonnees < cotes.length && cotes[nDonnees] > 0) nDonnees++;
    var axes = [], a = 0;
    for (var i = 0; i < nDonnees; i++) { a += cotes[i]; axes.push(a); }
    // Traverses sans cote : champs égaux entre la dernière traverse cotée (ou le cadre bas) et le cadre haut
    var depart = nDonnees ? axes[nDonnees - 1] + T[nDonnees - 1].vue / 2 : bas;
    var fin = Hv - haut;
    var vuesRestantes = 0;
    for (i = nDonnees; i < nb; i++) vuesRestantes += T[i].vue;
    var champsLibres = nb - nDonnees + 1;
    var part = (fin - depart - vuesRestantes) / champsLibres;
    var y = depart;
    for (i = nDonnees; i < nb; i++) { y += part; axes.push(y + T[i].vue / 2); y += T[i].vue; }
    // Parcloses des champs, de bas en haut
    var hp = [], bord = bas;
    for (i = 0; i < nb; i++) { hp.push(axes[i] - T[i].vue / 2 - bord); bord = axes[i] + T[i].vue / 2; }
    hp.push(fin - bord);
    if (hp.some(function (x) { return !(x > 0); })) {
      res.erreurs.push('Cotes des traverses impossibles : champs de ' + hp.map(function (x) { return arrondi(x, 1); }).join(' / ') +
        ' mm (vantail de ' + arrondi(Hv, 1) + ' mm, cadre bas ' + bas + ' mm, cadre haut ' + haut + ' mm).');
      return res;
    }
    res.axes = axes.map(function (x) { return arrondi(x, 1); });
    res.entraxes = res.axes.map(function (x, k) { return k ? arrondi(x - res.axes[k - 1], 1) : x; });
    res.parcloses = hp.map(function (x) { return arrondi(x, 1); });
    res.verres = hp.map(function (x) { return x + delta; });
    return res;
  }

  /* ---------- Dessin de l'ouverture (plans Forster, vue de l'extérieur) ----------
   * Pointe du V vers le centre : à droite pour un vantail replié à gauche, à gauche pour un vantail replié à droite.
   * Trait plein si le Din est du côté du repli (Din G à gauche, Din D à droite), pointillé sinon.
   * Relevé sur les positions A 3+1, A 3+2, I 3+1, I 3+2 de la liste Presto et sur l'objet XG61202A. */
  function traitOuverture(cote, din) {
    var aGauche = cote === 'gauche';
    return { pointe: aGauche ? 'd' : 'g', plein: aGauche ? din === 'L' : din === 'R' };
  }

  /* ---------- Jambage sans dormant (Presto n + 0 pair) ----------
   * Tous les vantaux d'un côté et en nombre pair : le côté opposé n'a pas de montant de dormant.
   * Le dernier vantail reçoit un montant 32851 (H − 70) et un tube RR50502 (H) remplace le dormant.
   * Lv = (L − 120) / n + 30 ; cote d'axe côté jambage Lv + 35. Relevé sur l'objet XG61202A (4+0).
   * Unico (consigne du 04/12/2026) : dernier montant 531751 (50) / 531731 (30) de hauteur Hv, jeu de 20 / 30 mm,
   * jambage fixe 531750Z / 531730Z de hauteur H ; Lv = (L − 135) / n + 20 (50) ou (L − 105) / n + 20 (30).
   * Unico 50+30 : version 50 (531751 + jeu 20 + 531750Z) à la place du profil serrure, Lv = (L − 115) / n + 20. */
  function jambage(cfg, corps) {
    var j = corps.jambage, k = cfg.gauche, m = cfg.droite, n = k + m;
    if (!j || n < 2 || n % 2 !== 0 || (k !== 0 && m !== 0)) return null;
    return { cote: m === 0 ? 'd' : 'g', vantail: m === 0 ? n : 1, profil: j.profil, tube: j.tube,
      familleTube: j.familleTube || 'tube', libelleTube: j.libelleTube || 'Tube', largeurTube: j.largeurTube || 50,
      deductionHauteur: j.deductionHauteur, dormantLargeur: j.dormantLargeur, axeExtreme: j.axeExtreme };
  }

  /* ---------- Centre d'une porte paire des deux côtés (04/12/2026) ----------
   * Presto 50 (XG60330A) : 32851 + 32851 à H − 70, vantaux du centre 10 mm plus étroits, Lv inchangé.
   * Unico 50 (EZZSG) : 531751 + 531751 à H − 70, jeu de 10 mm, vantaux égaux Lv = (L − D − 10)/n + 20. */
  function centrePaire(cfg, corps) {
    var p = corps.paire, k = cfg.gauche, m = cfg.droite;
    if (!p || k < 2 || m < 2 || k % 2 !== 0 || m % 2 !== 0) return null;
    var verifiee = ((p.verifiees || {})[cfg.sens] || []).some(function (x) { return x[0] === k && x[1] === m; });
    return { vantaux: [k, k + 1], profil: p.profil, deductionHauteur: p.deductionHauteur, jeuCentre: p.jeuCentre || 0,
      reductionCentre: p.reductionCentre || 0, verifiee: verifiee, source: p.source };
  }

  /* ---------- Calcul complet ---------- */
  function calculer(cfg, data) {
    var ctl = controler(cfg, data);
    if (ctl.erreurs.length) return { ok: false, erreurs: ctl.erreurs, alertes: ctl.alertes };

    var unico = data.gamme === 'unico';
    var corps = data.corps[cfg.corps];
    var c = corps.cotes, art = corps.articles;
    // Coupes : Presto en 45°, Unico en 135° (notation Forster Pro)
    var cp = data.coupes || { angle: 45, dormantMontant: '45° haut / 90° bas', traverseHaute: '45° / 45°', montant: '45° haut / 90° bas' };
    var pcl = data.parclosage, epaisseur = Number(cfg.remplissage);
    var combinaisons = combinaisonsParclosage(epaisseur, pcl, cfg.matiereParclose);
    var choixParclosage = combinaisons.filter(function (x) { return x.cle === cfg.parclosage; })[0] || combinaisons[0];
    var parclose = { ref: choixParclosage.parclose, designation: pcl.parcloses[choixParclosage.parclose].designation };
    var jointExt = { ref: choixParclosage.jointExterieur, designation: pcl.jointsExterieurs[choixParclosage.jointExterieur].designation };
    var jointInt = { ref: choixParclosage.jointInterieur, designation: pcl.jointsInterieurs[choixParclosage.jointInterieur].designation };
    var acc = data.accessoires;
    var barresCfg = data.barres;
    var k = cfg.gauche, m = cfg.droite, n = k + m;
    var L = cfg.largeur, H = cfg.hauteur;

    // Presto n + 0 pair (4+0, 6+0… et 0+4…) : pas de dormant côté fermeture, jambage 32851 sur le dernier vantail
    // et tube RR50502 (objet XG61202A, Forster le 02/12/2026 : « cas standard de vantaux égaux »).
    var jb = jambage(cfg, corps);
    var pc = centrePaire(cfg, corps);
    var LvBrut = (L - (jb ? jb.dormantLargeur : c.dormantLargeur) - (pc ? pc.jeuCentre : 0)) / n + c.recouvrementOuvrant;
    var Lv = arrondi(LvBrut, 1);
    var LvNominal = arrondi((L - c.dormantLargeur) / n + c.recouvrementOuvrant, 1); // joint de battue
    var Hv = arrondi(H - c.dormantHauteur, 1);
    // Largeurs d'axe (cotes du schéma) : valeurs exactes pour les calculs, arrondies pour l'affichage
    var axesBruts = [];
    for (var i = 0; i < n; i++) {
      var ext = i === 0 || i === n - 1;
      var coteJambage = jb && ((jb.cote === 'd' && i === n - 1) || (jb.cote === 'g' && i === 0));
      axesBruts.push(LvBrut + (coteJambage ? jb.axeExtreme : ext ? c.axeExtreme : c.axeCourant));
    }
    // Porte paire : le jeu du centre est partagé entre les deux vantaux du centre (Unico : 735 / 685 / 685 / 735)
    if (pc) {
      var ecart = (L - axesBruts.reduce(function (s, x) { return s + x; }, 0)) / 2;
      axesBruts[pc.vantaux[0] - 1] += ecart; axesBruts[pc.vantaux[1] - 1] += ecart;
    }
    var axes = axesBruts.map(function (x) { return arrondi(x, 1); });

    var din = dinVantaux(k, m, cfg.sens);
    var montants = montantsVantaux(k, m, cfg.sens, !!pc);
    var profilTraverseHaute = cfg.sens === 'int' ? 'Z' : 'T';

    var pieces = []; // { famille, ref, designation, longueur, coupe, element, vantail }
    function ajouter(famille, article, longueur, coupe, element, vantail) {
      pieces.push({ famille: famille, ref: article.ref, designation: article.designation,
        longueur: arrondi(longueur, 1), coupe: coupe, element: element, vantail: vantail || null });
    }

    // Dormant
    var morceauxHaut = decouperSurAxes(axesBruts, barresCfg.longueurUtile);
    var alertes = ctl.alertes.slice();
    if (pc && !pc.verifiee) alertes.push('Porte paire ' + k + ' + ' + m + ' (' + (cfg.sens === 'int' ? 'int.' : 'ext.') +
      ') : règle du centre (' + pc.profil.ref + ' face à face) étendue depuis ' + (unico ? 'l\'objet EZZSG (Unico I 2+2)' : 'l\'objet XG60330A (Presto A 2+2)') +
      ', à contrôler sur un dossier Forster Pro.');
    if (!morceauxHaut) {
      morceauxHaut = [L];
      alertes.push('Le dormant haut ne peut pas être coupé sur un axe de vantail en morceaux de ' +
        barresCfg.longueurUtile + ' mm maximum.');
    }
    morceauxHaut.forEach(function (lg, idx) {
      var gauche = idx === 0 && !(jb && jb.cote === 'g') ? cp.angle + '°' : '90°';
      var droite = idx === morceauxHaut.length - 1 && !(jb && jb.cote === 'd') ? cp.angle + '°' : '90°';
      ajouter('profil', art.dormant, lg, gauche + ' / ' + droite,
        morceauxHaut.length > 1 ? 'Dormant haut (morceau ' + (idx + 1) + '/' + morceauxHaut.length + ')' : 'Dormant haut');
    });
    if (!(jb && jb.cote === 'g')) ajouter('profil', art.dormant, H, cp.dormantMontant, 'Dormant gauche');
    if (!(jb && jb.cote === 'd')) ajouter('profil', art.dormant, H, cp.dormantMontant, 'Dormant droit');
    // Presto : tube RR50502 (non Forster) ; Unico : jambage fixe 531750Z / 531730Z (consigne du 04/12/2026)
    if (jb) ajouter(jb.familleTube, jb.tube, H, '90° / 90°', jb.libelleTube + (jb.cote === 'd' ? ' côté droit' : ' côté gauche') + ' (à la place du dormant)');
    if (H > barresCfg.longueurUtile) {
      alertes.push('Les montants de dormant dépassent ' + barresCfg.longueurUtile + ' mm : cas non prévu.');
    }

    // Ouvrants
    var ps = corps.profilSerrure ? positionProfilSerrure(k, m) : null;
    var champs = champsVitres(cfg, corps, Hv);
    var largeursVantaux = [], reductionsRemplissage = [];
    for (var v = 1; v <= n; v++) {
      var centreIci = pc && pc.vantaux.indexOf(v) >= 0 ? (v === pc.vantaux[0] ? 'd' : 'g') : null;
      // Porte paire : le montant de jambage du centre remplace le profil serrure (Unico 50+30)
      var serrureIci = ps && ps.vantail === v && !centreIci;
      var Lvv = serrureIci ? Lv - (corps.profilSerrure.reductionLargeurVantail || 0) : Lv;
      if (centreIci) Lvv = arrondi(Lv - pc.reductionCentre, 1);
      // Unico 50+30 : remplissage, traverse basse et parcloses horizontales du vantail serrure réduits de 20 mm
      // (porte paire 50+30 : les deux vantaux du centre ont un montant de 50)
      var red = serrureIci || (centreIci && unico && corps.profilSerrure) ? (corps.profilSerrure.reductionRemplissage || 0) : 0;
      largeursVantaux.push(Lvv); reductionsRemplissage.push(red);
      // Unico 50+30 n + 0 pair : le montant de jambage 531751 (coupé 90°) remplace le profil serrure,
      // la traverse haute reste donc à Lv en coupe normale (pas de + 10 / 149°)
      var jambageIci = jb && jb.vantail === v;
      if (serrureIci && corps.profilSerrure.ajoutTraverseHaute && !jambageIci) {
        ajouter('profil', art[profilTraverseHaute], Lvv + corps.profilSerrure.ajoutTraverseHaute, corps.profilSerrure.coupeTraverseHaute,
          'Traverse haute (vantail serrure)', v);
      } else {
        ajouter('profil', art[profilTraverseHaute], Lvv, cp.traverseHaute, 'Traverse haute', v);
      }
      ['g', 'd'].forEach(function (cote) {
        var nom = cote === 'g' ? 'Montant gauche' : 'Montant droit';
        if (jb && jb.vantail === v && jb.cote === cote) {
          ajouter('profil', jb.profil, H - jb.deductionHauteur, '90° / 90°', nom + ' (jambage)', v);
        } else if (centreIci === cote) {
          ajouter('profil', pc.profil, H - pc.deductionHauteur, '90° / 90°', nom + ' (centre porte paire)', v);
        } else if (serrureIci && ps.cote === cote) {
          var pS = corps.profilSerrure;
          // Presto 20-50 : montant serrure à la hauteur H ; Unico 50+30 : Hv − 6, coupe 121°
          var lgS = pS.reductionMontant != null ? Hv - pS.reductionMontant : H;
          ajouter('profil', pS[montants[v - 1][cote]], lgS, pS.coupeMontant || cp.montant, nom + ' (profil serrure)', v);
        } else {
          ajouter('profil', art[montants[v - 1][cote]], Hv, cp.montant, nom, v);
        }
      });
      ajouter('profil', art.traverseBasse, Lvv - c.traverseBasse - red, '90° / 90°', 'Traverse basse', v);
      // Traverses intermédiaires : même longueur que la traverse basse (largeur entre montants)
      champs.traverses.forEach(function (t) {
        ajouter('profil', t, Lvv - c.traverseBasse - red, '90° / 90°', 'Traverse intermédiaire', v);
      });
      champs.parcloses.forEach(function (hp) {
        for (var p = 0; p < 2; p++) ajouter('parclose', parclose, Lvv - c.parcloseHorizontale - red, 'droite', 'Parclose horizontale', v);
        for (p = 0; p < 2; p++) ajouter('parclose', parclose, hp, 'droite', 'Parclose verticale', v);
      });
    }

    // Quincaillerie
    var quincaillerie = [], libelleQuincaillerie = null;
    if (cfg.quincaillerie === 'fmf150' && unico) {
      var qu = data.quincailleries.fmf150;
      var fu = quincaillerieFMFUnico(k, m, cfg.sens, L, c.deductionSeuil, qu);
      quincaillerie = fu.lignes;
      fu.pieces.forEach(function (x) { pieces.push(x); });
      libelleQuincaillerie = qu.libelle;
    } else if (cfg.quincaillerie === 'fmf150') {
      var q = data.quincailleries.fmf150;
      quincaillerie = quincaillerieFMF150(k, m, cfg.sens, L, q);
      libelleQuincaillerie = q.libelle;
    } else if (cfg.quincaillerie === 'fmf100') {
      var q100 = data.quincailleries.fmf100;
      quincaillerie = quincaillerieFMF100(k, m, L, cfg.fixation, q100);
      libelleQuincaillerie = q100.libelle + ' – fixation ' + (cfg.fixation === 'plafond' ? 'plafond' : 'murale');
    }

    var gabarit = cfg.quincaillerie && cfg.quincaillerie !== 'aucune' && data.quincailleries ?
      kitGabarit(data.quincailleries[cfg.quincaillerie], k, m, cfg.sens, cfg.quincaillerie === 'fmf100') : null;

    // Quantité de portes identiques (10/12/2026) : débit et barres optimisés sur l'ensemble des portes ;
    // accessoires, serrurerie, quincaillerie et verres multipliés ; le kit de gabarit (outillage) reste à 1
    var qtePortes = Math.max(1, Math.floor(+cfg.quantite || 1));
    var piecesPorte = pieces;
    if (qtePortes > 1) {
      pieces = [];
      for (var qp = 0; qp < qtePortes; qp++) piecesPorte.forEach(function (x) { pieces.push(x); });
    }

    // Débit regroupé (article + longueur + coupe)
    var debit = [];
    pieces.forEach(function (pc) {
      var elt = pc.element.replace(/ \(morceau.*\)/, '');
      var cle = pc.famille + '|' + pc.ref + '|' + pc.longueur + '|' + pc.coupe + '|' + elt;
      var ligne = debit.filter(function (d) { return d.cle === cle; })[0];
      if (!ligne) {
        ligne = { cle: cle, famille: pc.famille, ref: pc.ref, designation: pc.designation, longueur: pc.longueur,
          coupe: pc.coupe, element: elt, qte: 0, vantaux: [] };
        debit.push(ligne);
      }
      ligne.qte++;
      if (pc.vantail && ligne.vantaux.indexOf(pc.vantail) < 0) ligne.vantaux.push(pc.vantail);
    });
    debit.sort(function (a, b) {
      return a.famille.localeCompare(b.famille) || a.ref.localeCompare(b.ref) || b.longueur - a.longueur;
    });

    // Barres par article (profilés Mantion du FMF Unico : barres de 6000 mm)
    var parArticle = {};
    pieces.forEach(function (pc) {
      (parArticle[pc.ref] = parArticle[pc.ref] || { ref: pc.ref, designation: pc.designation, famille: pc.famille, longueurs: [] })
        .longueurs.push(pc.longueur);
    });
    var barres = Object.keys(parArticle).sort().map(function (ref) {
      var a = parArticle[ref];
      var lu = a.famille === 'fmf' ? data.quincailleries.fmf150.barres.longueur : barresCfg.longueurUtile;
      var opt = optimiserBarres(a.longueurs, lu, a.famille === 'fmf' ? 0 : barresCfg.traitDeScie);
      return { ref: ref, designation: a.designation, famille: a.famille, pieces: a.longueurs.length, longueurBarre: lu,
        ml: arrondi(opt.netMm / 1000, 2), barres: opt.nombre, chutePct: opt.chutePct, detail: opt.barres };
    });

    // Accessoires
    var mlParclose = arrondi(piecesPorte.filter(function (x) { return x.famille === 'parclose'; })
      .reduce(function (s, x) { return s + x.longueur; }, 0) / 1000, 2);
    var fH = c.feuillureHauteur || c.feuillure, vHd = c.verreHauteur || c.verre;
    var feuillureL = Lv - (c.feuillure || 0), feuillureH = Hv - (fH || 0);
    var accessoires;
    if (unico) {
      // Unico (dossier Forster Pro du 19/11/2026) – longueurs en mm, constantes par épaisseur (corps.joints)
      var cj = corps.joints, ja = acc.joints;
      // Périmètre des verres : un verre par champ quand il y a des traverses (objet UP du 02/12/2026 : 6,64 m = Σ verres + 128)
      var perimVerres = largeursVantaux.reduce(function (s, lv, idx) {
        var lg = lv - c.verre - reductionsRemplissage[idx];
        return s + champs.verres.reduce(function (t, hg) { return t + 2 * (lg + hg); }, 0);
      }, 0);
      var perimVantaux = largeursVantaux.reduce(function (s, lv) { return s + 2 * (lv + Hv); }, 0);
      var ml = function (mm) { return arrondi(mm / 1000, 2); };
      // Vantail serrure en 50 (Unico 50+30) : écarts relevés sur le dossier (985301 + 20 mm, 985304 − 20 mm)
      var aj0 = (ps && corps.profilSerrure.ajustementsJoints) || {}, fj = pc ? 2 : 1, aj = {};
      Object.keys(aj0).forEach(function (r) { aj[r] = aj0[r] * fj; });
      var mlVitrage = ml(perimVerres + n * cj.vitrageParVantail);
      var pont = pcl.pontsFeuillure.filter(function (x) { return epaisseur <= x.max; })[0];
      accessoires = [
        { ref: jointExt.ref, designation: jointExt.designation, qte: mlVitrage, unite: 'ML' },
        { ref: jointInt.ref, designation: jointInt.designation, qte: mlVitrage, unite: 'ML' },
        { ref: '985301', designation: ja['985301'].designation, qte: ml(perimVantaux + n * cj['985301ParVantail'] + 2 * Hv + cj['985301Fixe'] + (aj['985301'] || 0)), unite: 'ML' },
        { ref: '985304', designation: ja['985304'].designation + ' – dormant', qte: ml(L + 2 * H + n * cj['985304Dormant'].parVantail + cj['985304Dormant'].fixe), unite: 'ML' },
        { ref: '985304', designation: ja['985304'].designation + ' – ouvrants', qte: ml(perimVantaux + n * cj['985304Ouvrant'] + (aj['985304'] || 0)), unite: 'ML' },
        { ref: '985305', designation: ja['985305'].designation, qte: ml(perimVerres + n * cj['985305']), unite: 'ML' },
        { ref: acc.boutonParclose.ref, designation: acc.boutonParclose.designation, qte: acc.boutonParclose.parVantail * n, unite: 'Pce' },
        { ref: pont.ref, designation: pont.designation, qte: acc.pontsParVantail * n, unite: 'Pce' }
      ];
      // Les deux lignes 985304 sont additionnées pour la commande (affichées séparément pour le contrôle)
    } else {
      // Joint vitrage : périmètre de feuillure de chaque vantail (largeur réelle, y compris vantail à profil serrure)
      // Avec traverses : périmètre de feuillure de chaque champ (hauteur = parclose du champ + 40 mm)
      var ajoutH = feuillureH - (Hv - c.parcloseVerticale);
      var mlJointVitrage = arrondi(largeursVantaux.reduce(function (s, lv) {
        return s + champs.parcloses.reduce(function (t, hp) { return t + 2 * ((lv - c.feuillure) + hp + ajoutH); }, 0);
      }, 0) / 1000, 2);
      // Largeur nominale (sans profil serrure ni jambage) : 48,08 m sur l'objet XG61202A (4+0, 2830 × 2720)
      var mlJointBattue = arrondi(n * (2 * LvNominal + 4 * Hv - c.jointBattueConstante) / 1000, 2);
      accessoires = [
        { ref: acc.jointBattue.ref, designation: acc.jointBattue.designation, qte: mlJointBattue, unite: 'ML' },
        { ref: jointExt.ref, designation: jointExt.designation, qte: mlJointVitrage, unite: 'ML' },
        { ref: jointInt.ref, designation: jointInt.designation, qte: mlJointVitrage, unite: 'ML' },
        { ref: acc.boutonParclose.ref, designation: acc.boutonParclose.designation,
          qte: Math.floor(mlParclose / acc.boutonParclose.pasMetres + 0.5), unite: 'Pce' }
      ];
      acc.piecesAngle.forEach(function (a) {
        accessoires.push({ ref: a.ref, designation: a.designation, qte: a.parVantail * n, unite: 'Pce' });
      });
    }

    // Verres
    // Presto : arrondi au mm le plus proche ; Unico : arrondi inférieur (comme Forster Pro : 2869,5 → 2869)
    var arr = data.arrondiVerre === 'inferieur' ? function (x) { return Math.floor(x + 1e-6); } : function (x) { return Math.floor(x + 0.5); };
    var vH = arr(Hv - vHd), verres = [];
    var hauteursVerre = champs.traverses.length ? champs.verres.map(arr) : [vH];
    largeursVantaux.forEach(function (lv, idx) {
      var vL = arr(lv - c.verre - reductionsRemplissage[idx]);
      hauteursVerre.forEach(function (hv) {
        var g = verres.filter(function (x) { return x.largeur === vL && x.hauteur === hv; })[0];
        if (g) { g.qte++; return; }
        verres.push({ libelle: 'Remplissage ' + epaisseur + ' mm', qte: 1, largeur: vL, hauteur: hv, m2Unitaire: arrondi(vL * hv / 1e6, 2) });
      });
    });
    verres.forEach(function (x) { x.m2Total = arrondi(x.qte * x.largeur * x.hauteur / 1e6, 2); });

    var ferm = null;
    if (data.fermeture) ferm = unico ? fermetureUnico(cfg, data.fermeture) : fermeture(cfg, data.fermeture, quincaillerie);

    if (qtePortes > 1) {
      var fois = function (l) { l.qte = arrondi(l.qte * qtePortes, 2); };
      accessoires.forEach(fois); quincaillerie.forEach(fois);
      if (ferm) ferm.lignes.forEach(fois);
      verres.forEach(function (x) { x.qte *= qtePortes; x.m2Total = arrondi(x.qte * x.largeur * x.hauteur / 1e6, 2); });
    }

    // Texte d'explication du chiffrage (lots F / G, 07/12/2026) : quelques lignes qui disent ce qui a été chiffré
    var nf = function (x) { return String(arrondi(x, 1)).replace('.', ','); };
    var explication = [];
    var libCorps = corps.libelle.replace(/^Tout en corps de/, 'corps de');
    explication.push('Porte repliable ' + (libCorps.indexOf(data.libelle) === 0 ? libCorps : data.libelle + ' – ' + libCorps) +
      ', ouverture ' + (cfg.sens === 'int' ? 'intérieure' : 'extérieure') + ', ' + n + ' vantaux (' + k + ' repliés à gauche + ' + m +
      ' à droite) pour une baie de ' + nf(L) + ' × ' + nf(H) + ' mm' +
      (qtePortes > 1 ? ', ' + qtePortes + ' portes identiques (quantités totales, barres optimisées sur l\'ensemble ; kit de gabarit compté une fois)' : '') + '.');
    var D = (jb ? jb.dormantLargeur : c.dormantLargeur) + (pc ? pc.jeuCentre : 0);
    explication.push('Vantaux : Lv = (' + nf(L) + ' − ' + nf(D) + ') / ' + n + ' + ' + nf(c.recouvrementOuvrant) + ' = ' + nf(Lv) +
      ' mm ; Hv = ' + nf(H) + ' − ' + nf(c.dormantHauteur) + ' = ' + nf(Hv) + ' mm' +
      (pc && pc.reductionCentre ? ' (vantaux du centre : ' + nf(Lv - pc.reductionCentre) + ' mm)' : '') + '.');
    if (jb) explication.push('Nombre pair de vantaux d\'un seul côté : montant ' + jb.profil.ref + ' et ' + jb.libelleTube.toLowerCase() + ' ' +
      jb.tube.ref + ' côté ' + (jb.cote === 'd' ? 'droit' : 'gauche') + ', à la place du dormant.');
    if (pc) explication.push('Porte paire des deux côtés : deux montants ' + pc.profil.ref + ' face à face au centre (H − ' + nf(pc.deductionHauteur) + ').');
    if (champs.traverses.length) explication.push(champs.traverses.length + ' traverse(s) par vantail (' +
      champs.traverses.map(function (t) { return t.ref; }).join(', ') + '), cotées du sol à l\'axe puis d\'axe en axe : ' +
      champs.entraxes.map(nf).join(' / ') + ' mm ; un verre par champ.');
    explication.push('Remplissage ' + epaisseur + ' mm : ' + verres.map(function (v) { return v.qte + ' × ' + v.largeur + ' × ' + v.hauteur; }).join(', ') +
      ' mm' + (choixParclosage ? ' ; parclose ' + choixParclosage.parclose + ', joints ' + choixParclosage.jointExterieur + ' / ' + choixParclosage.jointInterieur : '') + '.');
    explication.push('Profilés : ' + barres.filter(function (b) { return b.famille !== 'fmf'; }).reduce(function (s, b) { return s + b.pieces; }, 0) +
      ' pièces débitées sur ' + barres.filter(function (b) { return b.famille !== 'fmf'; }).reduce(function (s, b) { return s + b.barres; }, 0) +
      ' barres ; accessoires et joints selon les règles Forster.');
    if (ferm) explication.push('Serrurerie : ' + ferm.serrure + (ferm.cremone ? ' + ' + ferm.cremone : '') + '.');
    explication.push(libelleQuincaillerie ? 'Quincaillerie : ' + libelleQuincaillerie + (gabarit ? ', avec le ' + gabarit.libelle.replace(/^Kit/, 'kit') : '') + '.'
      : 'Sans quincaillerie (ni rail, ni montures, ni kit de gabarit).');
    if (alertes.length) explication.push('À contrôler : ' + alertes.join(' ; '));

    return {
      ok: true,
      gamme: data.gamme,
      alertes: alertes,
      aConfirmer: data.aConfirmer || [],
      entree: cfg,
      cotes: { n: n, Lv: Lv, Hv: Hv, axes: axes, feuillure: [arrondi(feuillureL, 1), feuillureH] },
      vantaux: din.map(function (d, idx) {
        return { numero: idx + 1, din: d, montantGauche: montants[idx].g, montantDroit: montants[idx].d,
          traverseHaute: profilTraverseHaute, cote: idx < k ? 'gauche' : 'droite',
          profilSerrure: ps && ps.vantail === idx + 1 && !(pc && pc.vantaux.indexOf(idx + 1) >= 0) ? ps.cote : null,
          centre: pc ? (idx + 1 === pc.vantaux[0] ? 'd' : idx + 1 === pc.vantaux[1] ? 'g' : null) : null };
      }),
      vantailPrincipal: positionProfilSerrure(k, m),
      paire: pc ? { vantaux: pc.vantaux, ref: pc.profil.ref, verifiee: pc.verifiee } : null,
      jambage: jb ? { cote: jb.cote, vantail: jb.vantail, largeur: jb.largeurTube, libelle: jb.libelleTube, ref: jb.tube.ref } : null,
      champs: { traverses: champs.traverses.map(function (t) { return { ref: t.ref, vue: t.vue }; }), parcloses: champs.parcloses,
        verres: champs.verres.map(arr), axes: champs.axes, entraxes: champs.entraxes, deductionParcloseVerticale: c.parcloseVerticale },
      pieces: pieces,
      debit: debit,
      barres: barres,
      accessoires: accessoires,
      quincaillerie: quincaillerie,
      gabarit: gabarit,
      explication: explication,
      quantite: qtePortes,
      libelleQuincaillerie: libelleQuincaillerie,
      fermeture: ferm,
      parclosage: { choix: choixParclosage, combinaisons: combinaisons },
      verres: verres
    };
  }

  var api = {
    calculer: calculer,
    dinVantaux: dinVantaux,
    montantsVantaux: montantsVantaux,
    kitGabarit: kitGabarit,
    serrureUnico: serrureUnico,
    centrePaire: centrePaire,
    decouperSurAxes: decouperSurAxes,
    quincaillerieFMF150: quincaillerieFMF150,
    quincaillerieFMF100: quincaillerieFMF100,
    quincaillerieFMFUnico: quincaillerieFMFUnico,
    montagesFMF150: montagesFMF150,
    jambage: jambage,
    champsVitres: champsVitres,
    traitOuverture: traitOuverture,
    fermetureUnico: fermetureUnico,
    kitsWSS: kitsWSS,
    portePaire: portePaire,
    fermeture: fermeture,
    combinaisonsParclosage: combinaisonsParclosage,
    positionProfilSerrure: positionProfilSerrure,
    avecCremone: avecCremone,
    pairesRepliees: pairesRepliees,
    optimiserBarres: optimiserBarres,
    arrondi: arrondi
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else racine.Calcul = api;
})(typeof window !== 'undefined' ? window : this);
