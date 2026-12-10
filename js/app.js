/* Config-repliable – interface (formulaire, affichage, export) */
(function () {
  'use strict';

  var CLE_STOCKAGE = 'config-repliable-v1';
  var form = document.getElementById('formulaire');
  var contenu = document.getElementById('contenu');
  var message = document.getElementById('message');
  var data = null;            // données de la gamme choisie
  var donnees = {};           // { presto, unico }
  var gammeAffichee = 'presto';
  var coupesForster = null;    // contours exacts des profils (data/coupes.json)
  var dernier = null;

  /* ---------- Outils ---------- */
  function nf(x, dec) {
    return Number(x).toLocaleString('fr-FR', { minimumFractionDigits: dec || 0, maximumFractionDigits: dec || 0 });
  }
  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; });
  }
  function lireStockage() { try { return JSON.parse(localStorage.getItem(CLE_STOCKAGE) || 'null'); } catch (e) { return null; } }
  function ecrireStockage(v) { try { localStorage.setItem(CLE_STOCKAGE, JSON.stringify(v)); } catch (e) { /* stockage indisponible */ } }

  function lireFormulaire() {
    var f = new FormData(form);
    return {
      chantier: (f.get('chantier') || '').trim(),
      quantite: Math.max(1, parseInt(f.get('quantite'), 10) || 1),
      gamme: f.get('gamme') || 'presto',
      sens: f.get('sens') || 'ext',
      gauche: parseInt(f.get('gauche'), 10) || 0,
      droite: parseInt(f.get('droite'), 10) || 0,
      largeur: parseFloat(f.get('largeur')) || 0,
      hauteur: parseFloat(f.get('hauteur')) || 0,
      corps: f.get('corps') || '50',
      remplissage: f.get('remplissage') || '9',
      matiereParclose: f.get('matiereParclose') || 'acier',
      nbTraverses: f.get('nbTraverses') || '0',
      traverse1: f.get('traverse1') || '', traverse2: f.get('traverse2') || '', traverse3: f.get('traverse3') || '',
      coteTraverse1: f.get('coteTraverse1') || '', coteTraverse2: f.get('coteTraverse2') || '', coteTraverse3: f.get('coteTraverse3') || '',
      parclosage: f.get('parclosage') || '',
      quincaillerie: f.get('quincaillerie') || 'aucune',
      fixation: f.get('fixation') || 'murale',
      serrure: f.get('serrure') || '1pt',
      serrureUnico: f.get('serrureUnico') || '',
      cremone: (form.querySelector('input[name=cremone]:checked') || {}).value || 'levier'
    };
  }

  function remplirFormulaire(v) {
    if (!v) return;
    Object.keys(v).forEach(function (nom) {
      var champs = form.elements[nom];
      if (!champs) return;
      if (champs instanceof RadioNodeList) {
        Array.prototype.forEach.call(champs, function (r) { if (!r.disabled) r.checked = (r.value === String(v[nom])); });
      } else if (champs.type === 'checkbox') {
        champs.checked = v[nom] !== false;
      } else if (!champs.disabled) {
        champs.value = v[nom];
      }
    });
  }

  /* ---------- Schéma (style des plans Forster Pro Unico, pour toutes les gammes) ----------
   * Vue de l'extérieur : vitrage bleu clair, étiquette hexagonale 1.1, 1.2… (numérotation de gauche à droite),
   * lignes d'ouverture en V (pointe côté paumelles), flèche de repli en pointillé, « S » sur le vantail semi-fixe
   * (vantail qui reçoit le vantail principal), poignée sur le profil serrure, cotes d'axe, largeur et hauteur
   * (+ rail de 67 mm quand une quincaillerie est choisie). */
  var RAIL = 67;
  function vantailSemiFixe(r) {
    var p = r.vantailPrincipal, n = r.vantaux.length;
    if (!p) return null;
    var s = p.cote === 'g' ? p.vantail - 1 : p.vantail + 1;
    return s >= 1 && s <= n ? s : null;
  }

  function schema(r) {
    var e = r.entree, L = e.largeur, H = e.hauteur;
    var rail = e.quincaillerie && e.quincaillerie !== 'aucune' ? RAIL : 0;
    var u = Math.max(L, H + rail) / 100;     // unité de dessin
    var marge = 9 * u, fs = 2.4 * u;
    var avecCotesT = r.champs && r.champs.axes && r.champs.axes.length;
    var W = L + 2 * marge + (avecCotesT ? 22 : 10) * u, Ht = H + rail + 2.6 * marge;
    var axesDessin = [];   // ordonnées des axes de traverse dessinées (1er vantail)
    var oyRail = 1.3 * marge, oy = oyRail + rail;   // haut du rail, haut de la baie
    var bleu = '#003C75', bleu2 = '#0F4196', encre = '#051939';
    var semiFixe = vantailSemiFixe(r), princ = r.vantailPrincipal;
    // Unico sans serrure (07/12/2026) : pas de poignée sur le schéma
    if (r.gamme === 'unico' && r.entree.serrureUnico === 'aucune' && !r.paire) princ = null;
    var s = [];
    s.push('<svg viewBox="0 0 ' + W + ' ' + Ht + '" xmlns="http://www.w3.org/2000/svg" font-family="Faktum, sans-serif" role="img" aria-label="Schéma de la porte, vue de l\'extérieur">');
    s.push('<defs><marker id="fl" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse">' +
      '<path d="M0,0 L10,5 L0,10" fill="none" stroke="' + bleu2 + '" stroke-width="1.4"/></marker></defs>');
    // Cotes générales
    s.push(ligneCote(marge, oyRail - 4 * u, marge + L, oyRail - 4 * u, nf(L), fs, u));
    var xc = marge + L + 3 * u;
    s.push(coteVerticale(xc, oy, oy + H, nf(H), fs, u));
    if (rail) {
      s.push(coteVerticale(xc, oyRail, oy, String(RAIL), fs * 0.75, u));
      s.push(coteVerticale(xc + 5 * u, oyRail, oy + H, nf(H + RAIL), fs, u));
      s.push('<rect x="' + marge + '" y="' + oyRail + '" width="' + L + '" height="' + rail + '" fill="#fff" stroke="' + bleu + '" stroke-width="' + 0.15 * u + '"/>');
    }
    // Dormant
    var ep = 1.2 * u;
    s.push('<rect x="' + marge + '" y="' + oy + '" width="' + L + '" height="' + H + '" fill="#fff" stroke="' + bleu + '" stroke-width="' + 0.3 * u + '"/>');
    s.push('<rect x="' + (marge + ep) + '" y="' + (oy + ep) + '" width="' + (L - 2 * ep) + '" height="' + (H - ep) + '" fill="none" stroke="' + bleu + '" stroke-width="' + 0.1 * u + '"/>');
    if (r.jambage) {
      // Presto n + 0 pair : tube de 50 mm à la place du montant de dormant
      var lt = r.jambage.largeur || 50, tx = r.jambage.cote === 'd' ? marge + L - lt : marge;
      s.push('<rect x="' + tx + '" y="' + oy + '" width="' + lt + '" height="' + H + '" fill="#DDE2E9" stroke="' + bleu + '" stroke-width="' + 0.15 * u + '"/>');
      s.push('<text x="' + (tx + lt / 2) + '" y="' + (oy + H / 2) + '" font-size="' + fs * 0.7 + '" fill="' + encre + '" text-anchor="middle" transform="rotate(-90 ' + (tx + lt / 2) + ' ' + (oy + H / 2) + ')" dy="' + fs * 0.25 + '">' + (r.jambage.libelle === 'Tube' ? 'tube' : r.jambage.ref) + '</text>');
    }
    // Vantaux
    var x = marge, n = r.vantaux.length;
    r.vantaux.forEach(function (v, i) {
      var la = r.cotes.axes[i];
      var vx = x + (i === 0 ? ep : 0.3 * u), vw = la - (i === 0 || i === n - 1 ? ep : 0) - 0.6 * u;
      if (i === n - 1) vw = marge + L - ep - vx;
      var vy = oy + ep, vh = H - ep - 0.3 * u, cadre = 2.2 * u;
      s.push('<rect x="' + vx + '" y="' + vy + '" width="' + vw + '" height="' + vh + '" fill="#fff" stroke="' + bleu + '" stroke-width="' + 0.25 * u + '"/>');
      var gx = vx + cadre, gy = vy + cadre, gw = vw - 2 * cadre, gh = vh - 2 * cadre;
      s.push('<rect x="' + gx + '" y="' + gy + '" width="' + gw + '" height="' + gh + '" fill="#CFE0F2" stroke="' + bleu + '" stroke-width="' + 0.12 * u + '"/>');
      // Traverses intermédiaires, à l'échelle des champs vitrés (de bas en haut)
      if (r.champs && r.champs.traverses.length) {
        var tot = r.champs.parcloses.reduce(function (t, x) { return t + x; }, 0) + r.champs.traverses.reduce(function (t, x) { return t + x.vue; }, 0);
        var ech = gh / tot, yb = gy + gh;
        r.champs.traverses.forEach(function (t, it) {
          yb -= r.champs.parcloses[it] * ech;
          var th = Math.max(t.vue * ech, 0.8 * u);
          s.push('<rect x="' + gx + '" y="' + (yb - th) + '" width="' + gw + '" height="' + th + '" fill="#fff" stroke="' + bleu + '" stroke-width="' + 0.12 * u + '"/>');
          if (i === 0) axesDessin.push(yb - th / 2);
          yb -= t.vue * ech;
        });
      }
      // Lignes d'ouverture en V, comme les plans Forster (positions A / I 3+1, 3+2, XG61202A) :
      // pointe vers le centre (à droite pour les vantaux repliés à gauche, à gauche pour ceux repliés à droite) ;
      // trait plein si le Din est du côté du repli (Din G à gauche, Din D à droite), pointillé sinon.
      var tr = Calcul.traitOuverture(v.cote, v.din), plein = tr.plein;
      var pivot = tr.pointe === 'd' ? gx + gw : gx, oppose = tr.pointe === 'd' ? gx : gx + gw;
      s.push('<polyline points="' + oppose + ',' + gy + ' ' + pivot + ',' + (gy + gh / 2) + ' ' + oppose + ',' + (gy + gh) + '" fill="none" stroke="' + encre + '" stroke-width="' + (plein ? 0.12 : 0.14) * u + '"' +
        (plein ? '' : ' stroke-dasharray="' + 0.7 * u + ' ' + 0.5 * u + '"') + '/>');
      var cx = gx + gw / 2, cy = gy + gh * 0.36;
      // Étiquette hexagonale
      var hw = 3.6 * u, hh = 1.7 * u, pt = 1.1 * u;
      s.push('<polygon points="' + [[cx - hw - pt, cy], [cx - hw, cy - hh], [cx + hw, cy - hh], [cx + hw + pt, cy], [cx + hw, cy + hh], [cx - hw, cy + hh]].map(function (p) { return p.join(','); }).join(' ') +
        '" fill="#fff" stroke="' + encre + '" stroke-width="' + 0.14 * u + '"/>');
      s.push('<text x="' + cx + '" y="' + cy + '" font-size="' + fs + '" fill="' + encre + '" text-anchor="middle" dominant-baseline="central" font-weight="500">1.' + v.numero + '</text>');
      s.push('<text x="' + cx + '" y="' + (cy + 4.2 * u) + '" font-size="' + fs * 0.8 + '" fill="' + bleu2 + '" text-anchor="middle">Din ' + (v.din === 'L' ? 'G' : 'D') + '</text>');
      if (semiFixe === v.numero) s.push('<text x="' + cx + '" y="' + (gy + gh * 0.55) + '" font-size="' + fs + '" fill="' + encre + '" text-anchor="middle" dominant-baseline="central">S</text>');
      // Flèche de repli (pointillés) vers le côté où le vantail se replie
      var fy = gy + gh * 0.68, fl = Math.min(gw * 0.35, 9 * u), versGauche = v.cote === 'gauche';
      var x1 = versGauche ? cx + fl / 2 : cx - fl / 2, x2 = versGauche ? cx - fl / 2 : cx + fl / 2;
      s.push('<line x1="' + x1 + '" y1="' + fy + '" x2="' + x2 + '" y2="' + fy + '" stroke="' + bleu2 + '" stroke-width="' + 0.14 * u + '" stroke-dasharray="' + 0.9 * u + ' ' + 0.6 * u + '" marker-end="url(#fl)"/>');
      // Poignée sur le profil serrure (vantail principal)
      if (princ && princ.vantail === v.numero) {
        var px = princ.cote === 'g' ? vx + 0.9 * u : vx + vw - 0.9 * u, py = vy + vh * 0.62;
        s.push('<rect x="' + (px - 0.45 * u) + '" y="' + (py - 2.4 * u) + '" width="' + 0.9 * u + '" height="' + 4.8 * u + '" rx="' + 0.3 * u + '" fill="' + bleu + '"/>');
      }
      // T / Z : profil des montants (⁵⁰ : profil serrure en 50)
      var ty = vy + 1.6 * u, tf = fs * 0.7;
      var jbG = (r.jambage && r.jambage.vantail === v.numero && r.jambage.cote === 'g') || v.centre === 'g',
        jbD = (r.jambage && r.jambage.vantail === v.numero && r.jambage.cote === 'd') || v.centre === 'd';
      s.push('<text x="' + (vx + 0.5 * u) + '" y="' + ty + '" font-size="' + tf + '" fill="' + bleu2 + '" dominant-baseline="central">' + (jbG ? 'J' : v.montantGauche + (v.profilSerrure === 'g' ? '⁵⁰' : '')) + '</text>');
      s.push('<text x="' + (vx + vw - 0.5 * u) + '" y="' + ty + '" font-size="' + tf + '" fill="' + bleu2 + '" text-anchor="end" dominant-baseline="central">' + (jbD ? 'J' : v.montantDroit + (v.profilSerrure === 'd' ? '⁵⁰' : '')) + '</text>');
      s.push('<text x="' + (vx + vw / 2) + '" y="' + ty + '" font-size="' + tf + '" fill="' + bleu2 + '" text-anchor="middle" dominant-baseline="central">' + v.traverseHaute + '</text>');
      // Cote d'axe
      s.push(ligneCote(x, oy + H + 4 * u, x + la, oy + H + 4 * u, nf(la, 1), fs * 0.85, u));
      x += la;
    });
    // Cotes des traverses (Forster) : du sol à l'axe de la 1re, puis d'axe en axe
    if (avecCotesT && axesDessin.length === r.champs.axes.length) {
      var xt = marge + L + (rail ? 16 : 10) * u, yPrec = oy + H;
      r.champs.axes.forEach(function (a, it) {
        s.push(coteVerticale(xt, axesDessin[it], yPrec, nf(r.champs.entraxes[it], r.champs.entraxes[it] % 1 ? 1 : 0), fs * 0.75, u));
        s.push('<line x1="' + (marge + L) + '" y1="' + axesDessin[it] + '" x2="' + (xt + u) + '" y2="' + axesDessin[it] + '" stroke="#051939" stroke-width="' + 0.08 * u + '" stroke-dasharray="' + 0.6 * u + ' ' + 0.4 * u + '"/>');
        yPrec = axesDessin[it];
      });
    }
    // Sens de repli
    var k = e.gauche, m = e.droite;
    if (k) s.push('<text x="' + marge + '" y="' + (oy + H + 9 * u) + '" font-size="' + fs * 0.85 + '" fill="' + encre + '">◀ ' + k + ' replié' + (k > 1 ? 's' : '') + ' à gauche</text>');
    if (m) s.push('<text x="' + (marge + L) + '" y="' + (oy + H + 9 * u) + '" font-size="' + fs * 0.85 + '" fill="' + encre + '" text-anchor="end">' + m + ' replié' + (m > 1 ? 's' : '') + ' à droite ▶</text>');
    s.push('</svg>');
    return s.join('');
  }

  /* ---------- Coupes verticale (A-A) et horizontale (C-C) ----------
   * Contours exacts repris des plans Forster (data/coupes.json, version 2) : chaque « nœud » est un morceau
   * de coupe entre deux coupures du verre, comme sur les plans (verre interrompu, hors échelle en longueur).
   * Nœuds extérieur et intérieur relevés séparément sur les plans (KDI-PRR, KDI-UNR, UP).
   * Coupe horizontale : mur-g-X, jonction-AB (une par paire de vantaux voisins ; « 5 » = profil serrure en 50),
   * mur-d-X ou jambage ; un nœud absent est remplacé par le miroir de son symétrique (mur-g ↔ mur-d,
   * jonction-AB ↔ jonction-BA, jambage-g ↔ jambage-d).
   * Coupe verticale : haut (selon le sens), traverses (même dessin dans les deux sens), bas. */
  function jeuCoupes(r) {
    var e = r.entree;
    return coupesForster && coupesForster.jeux ? coupesForster.jeux[e.gamme + '-' + e.corps] : null;
  }

  function noeudsHorizontaux(r, jeu) {
    var e = r.entree, n = r.vantaux.length, H = jeu[e.sens].horizontale;
    function l(v, cote) { return v[cote === 'g' ? 'montantGauche' : 'montantDroit'] + (v.profilSerrure === cote ? '5' : ''); }
    var cles = [r.jambage && r.jambage.cote === 'g' ? 'jambage-g' : 'mur-g-' + l(r.vantaux[0], 'g')];
    // Porte paire des deux côtés : nœud « jonction-paire » (deux montants de jambage face à face, symétrique)
    for (var i = 0; i < n - 1; i++) cles.push(r.vantaux[i].centre === 'd' ? 'jonction-paire' : 'jonction-' + l(r.vantaux[i], 'd') + l(r.vantaux[i + 1], 'g'));
    cles.push(r.jambage && r.jambage.cote === 'd' ? 'jambage-d' : 'mur-d-' + l(r.vantaux[n - 1], 'd'));
    var manque = [];
    var seq = cles.map(function (cle) {
      if (H[cle]) return { noeud: H[cle] };
      var sym = null, m;
      if ((m = /^mur-([gd])-(.+)$/.exec(cle))) sym = 'mur-' + (m[1] === 'g' ? 'd' : 'g') + '-' + m[2];
      else if ((m = /^jambage-([gd])$/.exec(cle))) sym = 'jambage-' + (m[1] === 'g' ? 'd' : 'g');
      else if ((m = /^jonction-([TZ]5?)([TZ]5?)$/.exec(cle))) sym = 'jonction-' + m[2] + m[1];
      if (sym && H[sym]) return { noeud: H[sym], miroir: true };
      manque.push(cle);
      return null;
    });
    return { seq: seq, manque: manque };
  }

  function coupeHorizontale(r, jeu) {
    var e = r.entree, res = noeudsHorizontaux(r, jeu);
    if (res.manque.length) return { erreur: 'Coupe horizontale non disponible pour cette configuration (dessin Forster manquant : ' + res.manque.join(', ') + ').' };
    var seq = res.seq;
    var total = seq.reduce(function (t, x) { return t + x.noeud.longueur; }, 0);
    var haut = 66, bas = 36, marge = 4;   // profondeur des profils : environ −50 à +20 mm autour du verre
    var s = ['<svg class="coupe-h" viewBox="' + (-marge) + ' ' + (-haut) + ' ' + (total + 2 * marge) + ' ' + (haut + bas + 14) + '" width="' + Math.round((total + 2 * marge) * 1.1) + '" xmlns="http://www.w3.org/2000/svg" font-family="Faktum, sans-serif">'];
    var off = 0;
    seq.forEach(function (x, k) {
      var L = x.noeud.longueur, t = 'translate(' + off + ' 0)' + (x.miroir ? ' translate(' + L + ' 0) scale(-1 1)' : '');
      s.push('<path transform="' + t + '" d="' + x.noeud.d + '" fill="none" stroke="#051939" stroke-width="0.18" stroke-linejoin="round"/>');
      off += L;
      if (k < seq.length - 1) {
        var v = r.vantaux[k];
        var th = r.pieces.filter(function (p) { return p.vantail === v.numero && p.element.indexOf('Traverse haute') === 0; })[0];
        var larg = Math.floor((th ? th.longueur : r.cotes.Lv) - (data.corps[e.corps].cotes.verre || 0) + (data.arrondiVerre === 'inferieur' ? 1e-6 : 0.5));
        s.push('<text x="' + off + '" y="' + (-haut + 8) + '" font-size="7" fill="#003C75" text-anchor="middle" font-weight="500">1.' + v.numero + '</text>');
        s.push('<text x="' + off + '" y="' + (-haut + 15) + '" font-size="5.5" fill="#051939" text-anchor="middle">axe ' + nf(r.cotes.axes[k], 1) + '</text>');
        s.push('<text x="' + off + '" y="' + (bas - 4) + '" font-size="5.5" fill="#051939" text-anchor="middle">verre ' + nf(larg) + '</text>');
      }
    });
    s.push('<text x="' + (total / 2) + '" y="' + (bas + 9) + '" font-size="6" fill="#051939" text-anchor="middle">largeur ' + nf(e.largeur) + ' mm – ' + (e.sens === 'int' ? 'ouverture intérieure' : 'ouverture extérieure') + '</text>');
    s.push('</svg>');
    return { svg: s.join('') };
  }

  function coupeVerticale(r, jeu) {
    var e = r.entree, V = jeu[e.sens].verticale;
    if (!V.haut || !V.bas) return { erreur: 'Coupe verticale non disponible en ouverture ' + (e.sens === 'int' ? 'intérieure' : 'extérieure') + ' pour cette épaisseur (dessin Forster manquant).' };
    var seq = [{ noeud: V.haut }];
    var trav = (r.champs && r.champs.traverses) || [];
    for (var i = trav.length - 1; i >= 0; i--) {
      var nd = jeu.traverses[trav[i].ref];
      if (!nd) return { erreur: 'Traverse ' + trav[i].ref + ' : dessin Forster manquant pour la coupe.' };
      seq.push({ noeud: nd });
    }
    seq.push({ noeud: V.bas });
    var total = seq.reduce(function (t, x) { return t + x.noeud.longueur; }, 0);
    var g = 40, d = 110;   // profondeur : environ −20 à +50 mm ; textes à droite
    var s = ['<svg class="coupe-v" viewBox="' + (-g) + ' -4 ' + (g + d) + ' ' + (total + 8) + '" height="' + Math.round((total + 8) * 0.85) + '" xmlns="http://www.w3.org/2000/svg" font-family="Faktum, sans-serif">'];
    var verres = (r.champs && r.champs.verres && r.champs.verres.length > 1 ? r.champs.verres.slice() : [r.verres[0].hauteur]).reverse();
    var parcl = (r.champs && r.champs.parcloses ? r.champs.parcloses.slice() : []).reverse();
    var off = 0, ax = (r.champs && r.champs.axes) || [], ex = (r.champs && r.champs.entraxes) || [];
    seq.forEach(function (x, k) {
      s.push('<path transform="translate(0 ' + off + ') matrix(0 1 1 0 0 0)" d="' + x.noeud.d + '" fill="none" stroke="#051939" stroke-width="0.18" stroke-linejoin="round"/>');
      if (k > 0 && k < seq.length - 1) {
        var it = trav.length - k;   // indice de la traverse (de bas en haut)
        var lib = it === 0 ? 'sol → axe ' + nf(ax[0], ax[0] % 1 ? 1 : 0) : 'entraxe ' + nf(ex[it], ex[it] % 1 ? 1 : 0);
        s.push('<text x="' + (d - 2) + '" y="' + (off + x.noeud.longueur / 2 + 2) + '" font-size="6.5" fill="#003C75" text-anchor="end" font-weight="500">' + lib + '</text>');
      }
      off += x.noeud.longueur;
      if (k < seq.length - 1) {
        s.push('<text x="' + (d - 2) + '" y="' + (off - 2) + '" font-size="7" fill="#051939" text-anchor="end">verre ' + nf(verres[k] || 0) + '</text>');
        if (parcl[k]) s.push('<text x="' + (d - 2) + '" y="' + (off + 7) + '" font-size="5.5" fill="#0F4196" text-anchor="end">parclose ' + nf(parcl[k], 1) + '</text>');
      }
    });
    s.push('<text x="' + (-g + 2) + '" y="' + (total / 2) + '" font-size="7" fill="#051939" transform="rotate(-90 ' + (-g + 2) + ' ' + (total / 2) + ')" text-anchor="middle" dy="3">hauteur ' + nf(e.hauteur) + ' – vantail ' + nf(r.cotes.Hv, r.cotes.Hv % 1 ? 1 : 0) + '</text>');
    s.push('</svg>');
    return { svg: s.join('') };
  }

  function sectionCoupes(r) {
    var jeu = jeuCoupes(r), corps;
    if (!jeu) {
      corps = '<p class="note-coupes">Coupes non disponibles pour cette épaisseur (plan Forster avec coupes à fournir).</p>';
    } else {
      var ch = coupeHorizontale(r, jeu), cv = coupeVerticale(r, jeu);
      corps = '<div class="coupes">' +
        '<figure class="large"><figcaption>Coupe horizontale C-C <span class="note">de gauche à droite comme le schéma</span></figcaption>' + (ch.svg || '<p class="note-coupes">' + esc(ch.erreur) + '</p>') + '</figure>' +
        '<figure><figcaption>Coupe verticale A-A</figcaption>' + (cv.svg || '<p class="note-coupes">' + esc(cv.erreur) + '</p>') + '</figure></div>';
    }
    return '<section class="section section-coupes"><div class="bandeau">Coupes <span class="note">contours des profils repris des plans Forster ; longueurs hors échelle (verre interrompu)</span></div>' + corps + '</section>';
  }

  function coteVerticale(x, y1, y2, texte, fs, u) {
    var t = 0.12 * u, ym = (y1 + y2) / 2;
    return '<g stroke="#051939" stroke-width="' + t + '">' +
      '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '"/>' +
      '<line x1="' + (x - u) + '" y1="' + y1 + '" x2="' + (x + u) + '" y2="' + y1 + '"/>' +
      '<line x1="' + (x - u) + '" y1="' + y2 + '" x2="' + (x + u) + '" y2="' + y2 + '"/></g>' +
      '<text x="' + (x + 1.2 * u) + '" y="' + ym + '" font-size="' + fs + '" fill="#051939" dominant-baseline="middle" transform="rotate(-90 ' + (x + 1.2 * u) + ' ' + ym + ')" text-anchor="middle" dy="' + 0.9 * fs + '">' + texte + '</text>';
  }

  function ligneCote(x1, y, x2, y2, texte, fs, u) {
    var t = 0.12 * u;
    return '<g stroke="#051939" stroke-width="' + t + '">' +
      '<line x1="' + x1 + '" y1="' + y + '" x2="' + x2 + '" y2="' + y2 + '"/>' +
      '<line x1="' + x1 + '" y1="' + (y - u) + '" x2="' + x1 + '" y2="' + (y + u) + '"/>' +
      '<line x1="' + x2 + '" y1="' + (y - u) + '" x2="' + x2 + '" y2="' + (y + u) + '"/></g>' +
      '<text x="' + (x1 + x2) / 2 + '" y="' + (y - 0.8 * u) + '" font-size="' + fs + '" fill="#051939" text-anchor="middle">' + texte + '</text>';
  }

  /* ---------- Rendu ---------- */
  function rendre(r) {
    var e = r.entree;
    var html = [];
    var alertes = r.alertes.concat(r.aConfirmer);
    if (alertes.length) {
      html.push('<div class="alertes"><ul>' + alertes.map(function (a) { return '<li>' + esc(a) + '</li>'; }).join('') + '</ul></div>');
    }
    html.push('<div class="synthese">' +
      tuile('Gamme', data.corps[e.corps].libelle.replace(/^Tout en corps/, 'Presto corps').replace(/^Corps de 25, profil serrure en 50$/, 'Presto 25 / 50')) +
      tuile('Configuration', (e.sens === 'ext' ? 'Ext.' : 'Int.') + ' ' + e.gauche + ' + ' + e.droite) +
      tuile('Vantaux', r.cotes.n) + (r.quantite > 1 ? tuile('Quantité', r.quantite + ' portes') : '') +
      tuile('Baie', nf(e.largeur) + ' × ' + nf(e.hauteur)) +
      tuile('Ouvrant (Lv × Hv)', nf(r.cotes.Lv, 1) + ' × ' + nf(r.cotes.Hv, r.cotes.Hv % 1 ? 1 : 0)) +
      tuile('Verre', nf(r.verres[0].largeur) + ' × ' + (r.champs && r.champs.verres.length > 1 ? r.champs.verres.map(function (x) { return nf(x); }).join(' / ') : nf(r.verres[0].hauteur))) +
      tuile('Parclose', r.parclosage.choix.parclose + ' · ' + r.parclosage.choix.jointExterieur + ' / ' + r.parclosage.choix.jointInterieur) +
      '</div>');

    if (r.explication && r.explication.length) {
      html.push('<section class="section explication"><div class="bandeau">Ce qui a été chiffré</div><div class="texte-explication">' +
        r.explication.map(function (l) { return '<p>' + esc(l) + '</p>'; }).join('') + '</div></section>');
    }
    html.push('<section class="section"><div class="bandeau">Schéma <span class="note">vue de l\'extérieur – vantaux 1.1, 1.2… de gauche à droite ; ouverture en trait plein ou pointillé comme les plans Forster ; S : vantail semi-fixe ; ▮ : poignée (vantail principal) ; T / Z : profil des montants et de la traverse haute ; J : montant de jambage (32851 / 531751 / 531731), aussi au centre d\'une porte paire ; ⁵⁰ : profil serrure en 50</span></div><div class="schema">' + schema(r) + '</div></section>');
    html.push(sectionCoupes(r));

    // Débit
    var lignes = '';
    [['profil', 'Profilés'], ['parclose', 'Parcloses'], ['tube', 'Tube (non Forster, à la place du dormant)'], ['fmf', 'Profilés de quincaillerie (Mantion, longueur réelle)']].forEach(function (fam) {
      var rows = r.debit.filter(function (d) { return d.famille === fam[0]; });
      if (!rows.length) return;
      lignes += '<tr class="sous-titre"><td colspan="7">' + fam[1] + '</td></tr>';
      rows.forEach(function (d) {
        lignes += '<tr><td class="ref">' + d.ref + '</td><td>' + esc(d.designation) + '</td><td>' + esc(d.element) +
          '</td><td class="n">' + d.qte + '</td><td class="n">' + nf(d.longueur, 1) + '</td><td>' + esc(d.coupe) +
          '</td><td>' + (d.vantaux.length ? d.vantaux.join(', ') : '–') + '</td></tr>';
      });
    });
    html.push('<section class="section"><div class="bandeau">Liste de débit <span class="note">longueurs en mm</span></div>' +
      '<table><thead><tr><th>Réf.</th><th>Désignation</th><th>Élément</th><th class="n">Qté</th><th class="n">Longueur</th><th>Coupe</th><th>Vantaux</th></tr></thead><tbody>' +
      lignes + '</tbody></table></section>');

    // Barres
    html.push('<section class="section"><div class="bandeau">Barres <span class="note">longueur utile ' + nf(data.barres.longueurUtile) + ' mm' +
      (r.barres.some(function (b) { return b.famille === 'fmf'; }) ? ' ; profilés Mantion : barres de 6000 mm' : '') + '</span></div>' +
      '<table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Pièces</th><th class="n">Total (ml)</th><th class="n">Barres</th><th class="n">Chute</th></tr></thead><tbody>' +
      r.barres.map(function (b) {
        return '<tr><td class="ref">' + esc(b.ref) + '</td><td>' + esc(b.designation) + '</td><td class="n">' + b.pieces +
          '</td><td class="n">' + nf(b.ml, 2) + '</td><td class="n">' + b.barres + (b.famille === 'fmf' ? ' × 6 m' : '') + '</td><td class="n">' + nf(b.chutePct, 1) + ' %</td></tr>';
      }).join('') + '</tbody></table></section>');

    // Accessoires
    html.push('<section class="section"><div class="bandeau">Accessoires</div>' +
      '<table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Qté</th><th>Unité</th></tr></thead><tbody>' +
      r.accessoires.map(function (a) {
        return '<tr><td class="ref">' + a.ref + '</td><td>' + esc(a.designation) +
          (a.aConfirmer ? ' <span class="a-confirmer">formule à confirmer</span>' : '') +
          '</td><td class="n">' + (a.unite === 'ML' ? nf(a.qte, 2) : nf(a.qte)) + '</td><td>' + a.unite + '</td></tr>';
      }).join('') + '</tbody></table></section>');

    // Fermeture (serrure, crémone, pièces de paumelle)
    if (r.fermeture && r.fermeture.lignes.length) {
      var note = r.fermeture.unico ? r.fermeture.serrure + ' – dossier Forster Pro'
        : r.fermeture.serrure + (r.fermeture.cremone ? ' + ' + r.fermeture.cremone : ' – sans crémone');
      var groupes = ['Serrure', 'Crémone', 'Kit serrure WSS', 'Kit crémone WSS', 'Pièces de paumelle', 'Verrouillage des vantaux'];
      var corps = '';
      groupes.forEach(function (g) {
        var rows = r.fermeture.lignes.filter(function (l) { return l.groupe === g; });
        if (!rows.length) return;
        corps += '<tr class="sous-titre"><td colspan="4">' + g +
          (g === 'Pièces de paumelle' ? ' (× ' + r.fermeture.paires + ' : paire' + (r.fermeture.paires > 1 ? 's' : '') + ' de vantaux repliés)' : '') +
          (g === 'Verrouillage des vantaux' ? ' (P = ' + r.fermeture.paires + ' paire' + (r.fermeture.paires > 1 ? 's' : '') + ' de vantaux)' : '') +
          (g === 'Kit serrure WSS' && r.fermeture.wss ? ' (× ' + r.fermeture.wss.kitsSerrure + ' : porte paire, 1 par côté – Din ' + r.fermeture.wss.dinPrincipaux.map(function (d) { return d === 'L' ? 'G' : 'D'; }).join(' / ') + ' du vantail principal)' : '') +
          (g === 'Kit crémone WSS' && r.fermeture.wss ? ' (× ' + r.fermeture.wss.kitsCremone + ' : floor(k/2) + floor(m/2)' + (r.entree.gamme !== 'unico' ? ', sans FFR.087F ni 987.081 (Unico seulement)' : '') + ')' : '') + '</td></tr>';
        rows.forEach(function (a) {
          corps += '<tr><td class="ref">' + esc(a.ref) + '</td><td>' + esc(a.designation) +
            (a.aConfirmer ? ' <span class="a-confirmer">' + esc(a.aConfirmer) + '</span>' : '') +
            '</td><td class="n">' + nf(a.qte) + '</td><td>' + a.unite + '</td></tr>';
        });
      });
      html.push('<section class="section"><div class="bandeau">Serrurerie <span class="note">' + esc(note) + '</span></div>' +
        '<table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Qté</th><th>Unité</th></tr></thead><tbody>' + corps + '</tbody></table></section>');
    }

    // Quincaillerie
    if (r.quincaillerie.length) {
      html.push('<section class="section"><div class="bandeau">Quincaillerie <span class="note">' + esc(r.libelleQuincaillerie) + '</span></div>' +
        '<table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Qté</th><th>Unité</th></tr></thead><tbody>' +
        r.quincaillerie.map(function (a) {
          return '<tr><td class="ref">' + esc(a.ref) + '</td><td>' + esc(a.designation) + '</td><td class="n">' + nf(a.qte) +
            '</td><td>' + a.unite + '</td></tr>';
        }).join('') + '</tbody></table></section>');
    }

    // Kit de gabarit (toujours présent avec une quincaillerie, selon la quincaillerie choisie)
    if (r.gabarit && r.gabarit.lignes.length) {
      html.push('<section class="section"><div class="bandeau">Kit de gabarit <span class="note">' + esc(r.gabarit.libelle) + ' – 1 de chaque lorsque nécessaire</span></div>' +
        '<table><thead><tr><th>Réf.</th><th>Désignation</th><th class="n">Qté</th><th>Unité</th></tr></thead><tbody>' +
        r.gabarit.lignes.map(function (a) {
          return '<tr><td class="ref">' + esc(a.ref) + '</td><td>' + esc(a.designation) + '</td><td class="n">' + nf(a.qte) +
            '</td><td>' + a.unite + '</td></tr>';
        }).join('') + '</tbody></table></section>');
    }

    // Verres
    html.push('<section class="section"><div class="bandeau">Remplissage</div>' +
      '<table><thead><tr><th>Remplissage</th><th class="n">Qté</th><th class="n">Largeur</th><th class="n">Hauteur</th><th class="n">m² / pièce</th><th class="n">m² total</th></tr></thead><tbody>' +
      r.verres.map(function (v) {
        return '<tr><td>' + esc(v.libelle) + '</td><td class="n">' + v.qte + '</td><td class="n">' + nf(v.largeur) +
          '</td><td class="n">' + nf(v.hauteur) + '</td><td class="n">' + nf(v.m2Unitaire, 2) + '</td><td class="n">' + nf(v.m2Total, 2) + '</td></tr>';
      }).join('') + '</tbody></table></section>');

    contenu.innerHTML = html.join('');
  }

  function tuile(t, v) { return '<div class="tuile"><div class="t">' + esc(t) + '</div><div class="v">' + esc(v) + '</div></div>'; }

  /* ---------- Export ---------- */
  function tableau(r) {
    var e = r.entree, lignes = [];
    lignes.push(['Configurateur repliable Forster – liste matière (calcul non contractuel)']);
    if (e.chantier) lignes.push(['Chantier', e.chantier]);
    if (r.quantite > 1) lignes.push(['Quantité', r.quantite + ' portes identiques (quantités totales)']);
    if (r.champs && r.champs.traverses.length) lignes.push(['Traverses', r.champs.traverses.map(function (t) { return t.ref; }).join(' + ') + ' (de bas en haut, par vantail)']);
    lignes.push(['Gamme', data.libelle + (e.gamme === 'unico' ? ' – parclose ' + data.parclosage.matieres[e.matiereParclose || 'acier'] : ''), 'Sens', e.sens === 'ext' ? 'Extérieur' : 'Intérieur', 'Vantaux', e.gauche + ' à gauche + ' + e.droite + ' à droite']);
    lignes.push(['Largeur', e.largeur, 'Hauteur', e.hauteur, 'Corps', data.corps[e.corps].libelle, 'Remplissage', e.remplissage + ' mm', 'Parclose', r.parclosage.choix.parclose,
      'Quincaillerie', r.libelleQuincaillerie || 'Sans']);
    if (r.explication && r.explication.length) {
      lignes.push([]);
      lignes.push(['CE QUI A ÉTÉ CHIFFRÉ']);
      r.explication.forEach(function (l) { lignes.push([l]); });
    }
    lignes.push([]);
    lignes.push(['LISTE DE DÉBIT']);
    lignes.push(['Réf.', 'Désignation', 'Élément', 'Qté', 'Longueur (mm)', 'Coupe', 'Vantaux']);
    r.debit.forEach(function (d) { lignes.push([d.ref, d.designation, d.element, d.qte, d.longueur, d.coupe, d.vantaux.join(' ')]); });
    lignes.push([]);
    lignes.push(['BARRES (longueur utile ' + data.barres.longueurUtile + ' mm)']);
    lignes.push(['Réf.', 'Désignation', 'Pièces', 'Total (ml)', 'Barres', 'Chute (%)']);
    r.barres.forEach(function (b) { lignes.push([b.ref, b.designation, b.pieces, b.ml, b.barres, b.chutePct]); });
    lignes.push([]);
    lignes.push(['ACCESSOIRES']);
    lignes.push(['Réf.', 'Désignation', 'Qté', 'Unité']);
    r.accessoires.forEach(function (a) { lignes.push([a.ref, a.designation, a.qte, a.unite]); });
    if (r.fermeture && r.fermeture.lignes.length) {
      lignes.push([]);
      lignes.push(['SERRURERIE – ' + r.fermeture.serrure + (r.fermeture.cremone ? ' + ' + r.fermeture.cremone : '')]);
      lignes.push(['Réf.', 'Désignation', 'Qté', 'Unité']);
      r.fermeture.lignes.forEach(function (a) { lignes.push([a.ref, a.designation, a.qte, a.unite]); });
    }
    if (r.quincaillerie.length) {
      lignes.push([]);
      lignes.push(['QUINCAILLERIE – ' + r.libelleQuincaillerie]);
      lignes.push(['Réf.', 'Désignation', 'Qté', 'Unité']);
      r.quincaillerie.forEach(function (a) { lignes.push([a.ref, a.designation, a.qte, a.unite]); });
    }
    if (r.gabarit && r.gabarit.lignes.length) {
      lignes.push([]);
      lignes.push(['KIT DE GABARIT – ' + r.gabarit.libelle]);
      lignes.push(['Réf.', 'Désignation', 'Qté', 'Unité']);
      r.gabarit.lignes.forEach(function (a) { lignes.push([a.ref, a.designation, a.qte, a.unite]); });
    }
    lignes.push([]);
    lignes.push(['REMPLISSAGE']);
    lignes.push(['Remplissage', 'Qté', 'Largeur', 'Hauteur', 'm² total']);
    r.verres.forEach(function (v) { lignes.push([v.libelle, v.qte, v.largeur, v.hauteur, v.m2Total]); });
    return lignes;
  }

  function enTexte(lignes, sep) {
    return lignes.map(function (l) {
      return l.map(function (c) {
        var s = typeof c === 'number' ? String(c).replace('.', ',') : String(c);
        return /[";\n\t]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
      }).join(sep);
    }).join('\r\n');
  }

  function exporterCsv() {
    if (!dernier || !dernier.ok) return;
    telecharger(new Blob(['\ufeff' + enTexte(tableau(dernier), ';')], { type: 'text/csv;charset=utf-8' }), nomFichier('csv'));
  }

  function nomFichier(ext, prefixe) {
    var e = dernier.entree;
    return (prefixe || 'repliable_') + (e.gamme === 'unico' ? 'unico_' : '') + (e.chantier ? e.chantier.replace(/[^\w\-]+/g, '_') + '_' : '') +
      (e.sens === 'ext' ? 'ext' : 'int') + '_' + e.gauche + '+' + e.droite + '_' + e.largeur + 'x' + e.hauteur + '.' + ext;
  }

  function telecharger(blob, nom) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = nom;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  }

  function exporterExcel() {
    if (!dernier || !dernier.ok) return;
    var octets = ExportExcel.classeur(dernier);
    telecharger(new Blob([octets], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), nomFichier('xlsx', 'export_excel_FP_'));
  }

  function copier() {
    if (!dernier || !dernier.ok) return;
    var texte = enTexte(tableau(dernier), '\t');
    var bouton = document.getElementById('btnCopier');
    function ok() { bouton.textContent = 'Copié ✓'; setTimeout(function () { bouton.textContent = 'Copier'; }, 1500); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(texte).then(ok, function () { secours(texte); ok(); });
    } else { secours(texte); ok(); }
  }
  function secours(texte) {
    var t = document.createElement('textarea'); t.value = texte; document.body.appendChild(t); t.select();
    try { document.execCommand('copy'); } catch (e) { /* rien */ } t.remove();
  }

  /* ---------- Cycle ---------- */
  function majTotal(v) {
    var n = v.gauche + v.droite;
    document.getElementById('totalVantaux').textContent = 'Total : ' + n + ' vantaux' +
      (n && v.largeur ? (data.limites.controleLargeur === 'vantail' && data.corps[v.corps]
        ? ' – vantail de ' + nf((v.largeur - data.corps[v.corps].cotes.dormantLargeur) / n + data.corps[v.corps].cotes.recouvrementOuvrant, 1) + ' mm'
        : ' – ' + nf(v.largeur / n, 0) + ' mm par vantail') + ' (' +
        nf(data.limites.largeurParVantailMin) + ' à ' + nf(data.limites.largeurParVantailMax) + ')' : '');
  }

  /* Liste des parcloses et joints possibles pour l'épaisseur saisie (tableau Forster) */
  function majParclosage(v) {
    var sel = document.getElementById('parclosage');
    var y = Number(v.remplissage);
    var combis = (y > 0 && Math.round(y) === y) ? Calcul.combinaisonsParclosage(y, data.parclosage, v.matiereParclose) : [];
    var cle = data.gamme + ':' + combis.map(function (c) { return c.cle; }).join(',');
    if (sel.dataset.cle !== cle) {
      var garder = v.parclosage || (lireStockage() || {}).parclosage;
      sel.innerHTML = combis.map(function (c, i) {
        var p = data.parclosage;
        return '<option value="' + c.cle + '">' + c.parclose + ' (' + c.b + ' mm) · ext. ' + c.jointExterieur +
          ' (a1 ' + p.jointsExterieurs[c.jointExterieur].a1 + ') · int. ' + c.jointInterieur + ' (a2 ' + c.a2 + ')' +
          (i === 0 ? ' – recommandé' : '') + '</option>';
      }).join('');
      sel.dataset.cle = cle;
      if (combis.some(function (c) { return c.cle === garder; })) sel.value = garder;
    }
    sel.disabled = !combis.length;
    var nomTableau = data.gamme === 'unico' ? 'tableau Forster Unico « vitrage à sec »' : 'tableau Forster Presto « vitrage à sec, 1 parclose »';
    document.getElementById('aideParclosage').textContent = combis.length
      ? combis.length + ' combinaison' + (combis.length > 1 ? 's' : '') + ' possible' + (combis.length > 1 ? 's' : '') + ' pour ' + y + ' mm (' + nomTableau + ').'
      : nomTableau.charAt(0).toUpperCase() + nomTableau.slice(1) + ' : ' + data.parclosage.epaisseurMin + ' à ' + data.parclosage.epaisseurMax + ' mm, nombre entier.';
  }

  /* Changement de gamme : épaisseurs de profils, bornes du remplissage, ferrure, quincaillerie */
  function majGamme(gamme) {
    data = donnees[gamme] || donnees.presto;
    gammeAffichee = gamme;
    var unico = gamme === 'unico';
    var bloc = document.getElementById('blocCorps');
    var actuel = (form.querySelector('input[name=corps]:checked') || {}).value;
    // Ordre d'affichage fixe (les clés numériques d'un objet JSON sont réordonnées par le navigateur)
    var cles = (unico ? ['50', '30', '50+30'] : ['50', '20', '20-50']).filter(function (c) { return data.corps[c]; });
    bloc.innerHTML = '<legend class="libelle">Épaisseur des profils</legend>' + cles.map(function (c) {
      var lib = unico ? data.corps[c].libelle : { '50': 'Tout en corps de 50', '20': 'Tout en corps de 25', '20-50': 'Corps de 25, profil serrure en 50' }[c] || data.corps[c].libelle;
      return '<label class="choix"><input type="radio" name="corps" value="' + esc(c) + '"' + ((cles.indexOf(actuel) >= 0 ? c === actuel : c === cles[0]) ? ' checked' : '') + '> ' + esc(lib) + '</label>';
    }).join('');
    var rp = form.elements.remplissage, pc = data.parclosage;
    rp.min = pc.epaisseurMin; rp.max = pc.epaisseurMax;
    var y = Number(rp.value);
    if (!(y >= pc.epaisseurMin && y <= pc.epaisseurMax)) rp.value = unico ? 24 : 9;
    document.getElementById('blocMatiere').hidden = !pc.matieres;
    document.getElementById('blocSerrure').hidden = unico;
    document.getElementById('blocCremone').hidden = unico;
    document.getElementById('blocFerrureUnico').hidden = !unico;
    // Unico : FMF 150 ou FMF 100 (mêmes paramètres que le Presto, consigne du 10/12/2026) ;
    // Presto : FMF 150 interdit (consigne du 04/12/2026), FMF 100 seulement
    var r100 = form.querySelector('input[name=quincaillerie][value=fmf100]'),
        r150 = form.querySelector('input[name=quincaillerie][value=fmf150]');
    r100.disabled = false; r150.disabled = !unico;
    document.getElementById('choixFmf100').classList.remove('inactif');
    document.getElementById('choixFmf150').classList.toggle('inactif', !unico);
    if (!unico && r150.checked) r100.checked = true;
    document.getElementById('aideQuincaillerie').textContent = unico
      ? 'Unico : FMF 150 selon le dossier Forster Pro, ou FMF 100 avec les mêmes paramètres que le Presto (3 à 8 vantaux, L ≤ 6000, H ≤ 2400, pas de nombre pair des deux côtés).'
      : 'Presto : FMF 150 interdit. FMF 100 : 3 à 8 vantaux, pas de nombre pair des deux côtés (2+0, 2+2…) – sinon « sans quincaillerie ».';
    document.getElementById('aideQuincaillerie').hidden = false;
  }

  /* Traverses : liste des articles (de bas en haut) et hauteurs de verre imposées */
  function majTraverses(v) {
    var corps = data.corps[v.corps], types = corps && corps.traverses;
    var dispo = !!types;
    var sel = document.getElementById('nbTraverses');
    sel.disabled = !dispo;
    if (!dispo) sel.value = '0';
    var nb = Number(sel.value);
    document.getElementById('aideTraverses').textContent = dispo
      ? 'Même disposition sur tous les vantaux. Traverse à la largeur entre montants ; parcloses, joints et verres par champ.'
      : 'Traverses : profils à fournir pour cette épaisseur.';
    [1, 2, 3].forEach(function (i) {
      var lab = document.querySelector('[data-traverse="' + i + '"]'), s2 = lab.querySelector('select');
      lab.hidden = !dispo || i > nb;
      var cles = types ? Object.keys(types) : [];
      var sig = cles.join(',');
      if (s2.dataset.sig !== sig) {
        var memo = lireStockage() || {};
        var ancien = s2.value || memo['traverse' + i];
        s2.innerHTML = cles.map(function (c) { return '<option value="' + esc(c) + '">' + esc(types[c].libelle || c) + '</option>'; }).join('');
        if (cles.indexOf(ancien) >= 0) s2.value = ancien;
        s2.dataset.sig = sig;
      }
    });
    document.getElementById('champCotes').hidden = !dispo || nb === 0;
    [1, 2, 3].forEach(function (i) { document.querySelector('[data-cote="' + i + '"]').hidden = i > nb; });
    var liste = [];
    for (var i = 1; i <= (dispo ? nb : 0); i++) liste.push(form.elements['traverse' + i].value);
    return {
      traverses: liste,
      cotesTraverses: [1, 2, 3].slice(0, dispo ? nb : 0).map(function (i) { return Number(String(v['coteTraverse' + i] || '').replace(',', '.')) || 0; })
    };
  }

  function recalculer() {
    var g0 = lireFormulaire().gamme;
    if (g0 !== gammeAffichee || !data) majGamme(g0);
    var v = lireFormulaire();
    if (v.gamme === 'unico') {
      // Serrure Unico au choix (07/12/2026) : sans / 1 point / 3 points selon le corps (pas de 3 points en corps 30)
      var cleF = data.fermeture.ferrureParCorps[v.corps], opts = (data.fermeture.serrures || {})[cleF] || [];
      var zone = document.getElementById('choixSerrureUnico');
      if (zone.dataset.sig !== cleF) {
        var memoS = v.serrureUnico || (lireStockage() || {}).serrureUnico;
        var choisi = opts.some(function (o) { return o.cle === memoS; }) ? memoS : (opts.filter(function (o) { return o.defaut; })[0] || {}).cle;
        zone.innerHTML = opts.map(function (o) {
          return '<label class="choix"><input type="radio" name="serrureUnico" value="' + esc(o.cle) + '"' + (o.cle === choisi ? ' checked' : '') + '> ' + esc(o.libelle) + '</label>';
        }).join('');
        zone.dataset.sig = cleF;
        v.serrureUnico = choisi;
      }
      var paireU = Calcul.portePaire(v.gauche, v.droite) && v.gauche + v.droite > 0;
      zone.classList.toggle('inactif', paireU);
      document.getElementById('aideFerrureUnico').textContent = paireU
        ? 'Porte paire : kits serrure WSS à la place de la serrure choisie.'
        : 'Sans serrure : ni serrure, ni verrouillage des vantaux. 3 points impossible en corps 30.';
    }
    document.getElementById('blocFixation').hidden = v.quincaillerie !== 'fmf100';
    majParclosage(v);
    v.parclosage = document.getElementById('parclosage').value;
    var tr = majTraverses(v);
    v.nbTraverses = form.elements.nbTraverses.value;
    [1, 2, 3].forEach(function (i) { v['traverse' + i] = form.elements['traverse' + i].value; });
    // Porte paire (Presto) : serrure 1 / 3 points remplacée par les kits serrure WSS
    var paire = Calcul.portePaire(v.gauche, v.droite) && v.gauche + v.droite > 0;
    document.getElementById('blocSerrure').classList.toggle('inactif', paire);
    document.getElementById('aideSerrurePaire').hidden = !paire;
    var cremoneUtile = Calcul.avecCremone(v.gauche, v.droite);
    document.getElementById('blocCremone').classList.toggle('inactif', !cremoneUtile);
    Array.prototype.forEach.call(form.elements.cremone, function (r) { r.disabled = !cremoneUtile; });
    document.getElementById('aideCremone').textContent = cremoneUtile
      ? 'Nombre impair de vantaux des deux côtés : crémone ajoutée.'
      : 'Pas de crémone pour ' + v.gauche + ' + ' + v.droite + ' (seulement si le nombre de vantaux est impair des deux côtés : 3+1, 5+1, 3+3…).';
    ecrireStockage(v);
    majTotal(v);
    document.getElementById('titreResultat').textContent = 'Liste matière' + (v.chantier ? ' – ' + v.chantier : '');
    document.title = (v.chantier ? v.chantier + ' – ' : '') + 'Configurateur repliable – Forster';
    var cfg = Object.assign({}, v, tr);
    var r = Calcul.calculer(cfg, data);
    dernier = r;
    if (!r.ok) {
      message.hidden = false;
      message.innerHTML = r.erreurs.map(esc).join('<br>');
      contenu.innerHTML = '';
      return;
    }
    message.hidden = true;
    var aideT = document.getElementById('aideTraverses');
    if (r.champs && r.champs.axes && r.champs.axes.length) {
      var f1 = function (x) { return nf(x, x % 1 ? 1 : 0); };
      aideT.textContent = 'Cotes obtenues : sol → axe ' + f1(r.champs.axes[0]) +
        r.champs.entraxes.slice(1).map(function (e, i) { return ' ; entraxe ' + (i + 1) + ' → ' + (i + 2) + ' : ' + f1(e); }).join('') + ' mm.';
    }
    rendre(r);
  }

  form.addEventListener('input', recalculer);
  form.addEventListener('change', recalculer);
  form.addEventListener('submit', function (e) { e.preventDefault(); });
  document.getElementById('btnImprimer').addEventListener('click', function () { window.print(); });
  document.getElementById('btnCsv').addEventListener('click', exporterCsv);
  document.getElementById('btnExcel').addEventListener('click', exporterExcel);
  document.getElementById('btnCopier').addEventListener('click', copier);
  document.getElementById('btnReinit').addEventListener('click', function () {
    try { localStorage.removeItem(CLE_STOCKAGE); } catch (e) { /* rien */ }
    form.reset(); recalculer();
  });

  function charger(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (rep) {
      if (!rep.ok) throw new Error(url + ' : HTTP ' + rep.status);
      return rep.json();
    });
  }

  Promise.all([charger('data/presto.json'), charger('data/fmf150.json'), charger('data/fmf100.json'), charger('data/fermeture-presto.json'),
    charger('data/unico.json'), charger('data/fmf-unico.json'), charger('data/fermeture-unico.json'),
    charger('data/coupes.json').catch(function () { return null; }), charger('data/wss.json')])
    .then(function (res) {
      donnees.presto = res[0];
      donnees.presto.quincailleries = { fmf150: res[1], fmf100: res[2] };
      donnees.presto.fermeture = res[3];
      donnees.unico = res[4];
      donnees.unico.quincailleries = { fmf150: res[5], fmf100: res[2] };  // FMF 100 : paramètres du Presto (10/12/2026)
      donnees.unico.fermeture = res[6];
      coupesForster = res[7];
      donnees.presto.fermeture.wss = res[8];
      donnees.unico.fermeture.kitsWSS = res[8];
      var memo = lireStockage();
      data = donnees[(memo && memo.gamme) || 'presto'] || donnees.presto;
      if (memo && memo.gamme) { remplirFormulaire({ gamme: memo.gamme }); majGamme(memo.gamme); }
      remplirFormulaire(memo);
      recalculer();
    })
    .catch(function (e) {
      message.hidden = false;
      message.textContent = 'Impossible de charger les données (' + e.message + '). Ouvrez l\'application par son adresse web ou via un serveur local.';
    });
})();
