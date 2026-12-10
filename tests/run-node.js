#!/usr/bin/env node
/* Lance les tests en ligne de commande : node tests/run-node.js */
'use strict';
var path = require('path');
var fs = require('fs');
var racine = path.join(__dirname, '..');
var Calcul = require(path.join(racine, 'js', 'calcul.js'));
var verifier = require(path.join(__dirname, 'verifier.js'));
var data = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'presto.json'), 'utf8'));
// FMF 150 interdit en Presto depuis le 04/12/2026 : les règles FMF 150 restent dans le code et sont testées ici
// sans le blocage ; le blocage lui-même est contrôlé plus bas (« Lot C »)
var blocagesPresto = data.quincailleriesBloquees;
delete data.quincailleriesBloquees;
var jeu = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-pdf.json'), 'utf8'));

var res = verifier(Calcul, data, jeu);
res.resultats.forEach(function (r) {
  var ko = r.controles.filter(function (c) { return !c.ok; });
  console.log((ko.length ? '✗ ' : '✓ ') + r.position + (ko.length ? '' : '  (' + r.controles.length + ' contrôles)'));
  ko.forEach(function (c) { console.log('    ✗ ' + c.nom + ' : ' + c.detail); });
});
res.aTrancher.forEach(function (pos) { console.log('⚠ ' + pos + ' : répartition T / Z à trancher (voir cas-pdf.json)'); });
// Limite de largeur par vantail (data/presto.json)
var lim = data.limites;
[[lim.largeurParVantailMax * 3, true], [lim.largeurParVantailMax * 3 + 1, false], [lim.largeurParVantailMin * 3, true], [lim.largeurParVantailMin * 3 - 1, false]].forEach(function (t) {
  var ok = Calcul.calculer({ corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: t[0], hauteur: 2165, remplissage: '9' }, data).ok;
  if (ok !== t[1]) { res.echecs++; console.log('✗ limite par vantail : ' + t[0] + ' mm en 3 vantaux ' + (ok ? 'accepté' : 'refusé')); }
});
console.log('Largeur par vantail : ' + lim.largeurParVantailMin + ' à ' + lim.largeurParVantailMax + ' mm');
console.log('\n' + (res.total - res.echecs) + ' / ' + res.total + ' contrôles réussis');

// Export Excel (format « Import – Zusatzartikel ») : structure du fichier et lignes
var ExportExcel = require(path.join(racine, 'js', 'export-excel.js'));
var echecsExport = 0;
jeu.cas.forEach(function (cas) {
  var r = Calcul.calculer({ corps: '50', sens: cas.sens, gauche: cas.gauche, droite: cas.droite,
    largeur: cas.largeur, hauteur: cas.hauteur, remplissage: cas.remplissage }, data);
  var lignes = ExportExcel.lignesImport(r);
  var octets = ExportExcel.classeur(r);
  var piecesExport = lignes.filter(function (l) { return l.anglePrimaire1; }).reduce(function (s, l) { return s + l.quantite; }, 0);
  var ok = octets[0] === 0x50 && octets[1] === 0x4B && piecesExport === r.pieces.length &&
    lignes.every(function (l) { return l.article && l.formule === 'Fixed Length' && l.emplacement; });
  if (!ok) { echecsExport++; console.log('✗ export Excel ' + cas.position); }
});
console.log('Export Excel : ' + (jeu.cas.length - echecsExport) + ' / ' + jeu.cas.length + ' fichiers conformes');

// Quincaillerie FMF 150 : quantités dépendant du nombre de vantaux (40 devis Slidsoft)
var fmf = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-fmf150.json'), 'utf8'));
var q = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fmf150.json'), 'utf8'));
var echecsFmf = 0;
fmf.cas.forEach(function (cas) {
  // Gabarit GJ10530GS-6 des devis : désormais dans le kit de gabarit (07/12/2026)
  var lignes = Calcul.quincaillerieFMF150(cas.gauche, cas.droite, cas.sens, cas.largeurSlidsoft, q)
    .concat(Calcul.kitGabarit(q, cas.gauche, cas.droite, cas.sens, false).lignes);
  var ecarts = Object.keys(cas.attendu).filter(function (ref) {
    var l = lignes.filter(function (x) { return x.ref === ref; })[0];
    return (l ? l.qte : 0) !== cas.attendu[ref];
  });
  if (ecarts.length) { echecsFmf++; console.log('✗ FMF150 ' + cas.configuration + ' : ' + ecarts.join(', ')); }
});
// Règles Forster : barres de 6000 mm, supports tous les 500 mm (sets de 4)
[[3000, 1, 2], [4500, 1, 3], [6000, 1, 4], [7000, 2, 4], [9000, 2, 5]].forEach(function (t) {
  var l = Calcul.quincaillerieFMF150(3, 2, 'int', t[0], q);
  var rail = l.filter(function (x) { return x.ref === '10500A/600'; })[0].qte;
  var sup = l.filter(function (x) { return x.ref === 'GJ10530B'; })[0].qte;
  if (rail !== t[1] || sup !== t[2]) { echecsFmf++; console.log('✗ FMF150 barres/supports à ' + t[0] + ' mm : ' + rail + ' / ' + sup); }
});
console.log('Quincaillerie FMF150 : ' + (echecsFmf ? echecsFmf + ' écart(s)' : fmf.cas.length + ' / ' + fmf.cas.length + ' devis Slidsoft retrouvés + règles barres / supports OK'));

// Quincaillerie FMF 100 : 80 devis Slidsoft (intérieur / extérieur × murale / plafond)
var fmf100 = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-fmf100.json'), 'utf8'));
var q100 = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fmf100.json'), 'utf8'));
var echecs100 = 0;
fmf100.cas.forEach(function (cas) {
  var lignes = Calcul.quincaillerieFMF100(cas.gauche, cas.droite, cas.largeurSlidsoft, cas.fixation, q100);
  // GJ10430GS-4 des devis Slidsoft remplacé par le kit de gabarit de la notice (GS-1 / GS-2 / GS-3 + GJ10530GS-6), 07/12/2026
  var ecarts = Object.keys(cas.attendu).filter(function (ref) { return ref !== 'GJ10430GS-4'; }).filter(function (ref) {
    var l = lignes.filter(function (x) { return x.ref === ref; })[0];
    return (l ? l.qte : 0) !== cas.attendu[ref];
  });
  var enTrop = lignes.filter(function (x) { return !(x.ref in cas.attendu) && !(cas.largeurSlidsoft <= 3000); });
  if (ecarts.length || enTrop.length) {
    echecs100++; console.log('✗ FMF100 ' + cas.configuration + ' : ' + ecarts.concat(enTrop.map(function (x) { return x.ref; })).join(', '));
  }
});
// Contrôles de saisie propres au FMF 100
var base100 = { corps: '50', sens: 'int', largeur: 4500, hauteur: 2400, remplissage: '9', quincaillerie: 'fmf100', fixation: 'murale' };
data.quincailleries = { fmf100: q100 };
[[4, 2, false], [3, 0, true], [6, 0, false], [5, 4, false], [4, 3, true]].forEach(function (t) {
  var c = Object.assign({}, base100, { gauche: t[0], droite: t[1] });
  c.largeur = Math.min(6000, 900 * (c.gauche + c.droite));
  var ok = Calcul.calculer(c, data).ok;
  if (ok !== t[2]) { echecs100++; console.log('✗ FMF100 contrôle ' + t[0] + '+' + t[1] + ' : ' + (ok ? 'accepté' : 'refusé')); }
});
console.log('Quincaillerie FMF100 : ' + (echecs100 ? echecs100 + ' écart(s)' : fmf100.cas.length + ' / ' + fmf100.cas.length + ' devis Slidsoft retrouvés + contrôles de saisie OK'));

// Serrurerie : serrure toujours, crémone si impair des deux côtés, pièces de paumelle × paires de vantaux repliés
var ferm = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fermeture-presto.json'), 'utf8'));
data.quincailleries = { fmf150: q, fmf100: q100 };
data.fermeture = ferm;
var wss = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'wss.json'), 'utf8'));
ferm.wss = wss;
var echecsFerm = 0;
function qte(r, ref) { var l = r.fermeture.lignes.filter(function (x) { return x.ref === ref; })[0]; return l ? l.qte : 0; }
// Multiplicateurs donnés par Forster le 13/11/2026
[[3, 1, 1], [4, 1, 2], [5, 1, 2], [6, 1, 3], [7, 1, 3], [8, 1, 4], [3, 2, 2], [3, 3, 2], [4, 2, 3], [4, 3, 3], [4, 4, 4], [5, 2, 3], [5, 3, 3], [5, 4, 4],
  // Porte 4 vantaux pairs (objet XG61202A, Forster le 02/12/2026) : × 2
  [4, 0, 2], [2, 2, 2], [0, 4, 2]].forEach(function (t) {
  ['fmf150', 'aucune'].forEach(function (quinc) {
    var c = { corps: '50', sens: 'int', gauche: t[0], droite: t[1], largeur: 900 * (t[0] + t[1]), hauteur: 2200,
      remplissage: 9, quincaillerie: quinc, serrure: '1pt', cremone: 'levier' };
    var r = Calcul.calculer(c, data);
    // Kit crémone WSS (= anciennes pièces de paumelle) × paires ; porte paire : + 1 F19.3983.41 par kit serrure (FFR.055F)
    var kitsS = (t[0] % 2 === 0 && t[1] % 2 === 0) ? (t[0] > 0 ? 1 : 0) + (t[1] > 0 ? 1 : 0) : 0;
    var attendu = [1, 2, 1, 2, 1].map(function (x, i) { return x * t[2] + (i === 3 ? kitsS : 0); }).join(',');
    var obtenu = r.ok ? ['F19.3985.41', 'F19.3986.41', 'F19.3987.41', 'F19.3983.41', 'F19.3989.41'].map(function (ref) { return qte(r, ref); }).join(',') : r.erreurs.join(' ');
    if (obtenu !== attendu) { echecsFerm++; console.log('✗ pièces de paumelle ' + t[0] + '+' + t[1] + ' ' + quinc + ' : ' + obtenu + ' au lieu de ' + attendu); }
  });
});
[
  // [gauche, droite, serrure, crémone attendue ?, F19.3976.41 attendu]
  [3, 1, '1pt', true, 1], [2, 1, '1pt', false, 0], [3, 2, '3pts', false, 1], [3, 3, '3pts', true, 2], [3, 0, '1pt', false, 0]
].forEach(function (t) {
  var c = { corps: '50', sens: 'int', gauche: t[0], droite: t[1], largeur: 900 * (t[0] + t[1]), hauteur: 2200,
    remplissage: 9, quincaillerie: 'fmf150', serrure: t[2], cremone: 'levier' };
  var r = Calcul.calculer(c, data);
  var ok = r.ok && (!!r.fermeture.cremone === t[3]) && qte(r, 'F19.3976.41') === t[4] &&
    qte(r, t[2] === '1pt' ? 'F19.3969.41' : 'F19.3974.41') === 1;
  if (!ok) { echecsFerm++; console.log('✗ serrurerie ' + t[0] + '+' + t[1] + ' ' + t[2] + ' : ' + JSON.stringify(r.fermeture || r.erreurs)); }
});
// Kits WSS (consignes Forster du 02/12/2026)
[
  // [gauche, droite, kits serrure, kits crémone]
  [1, 2, 0, 1], [3, 2, 0, 2], [5, 5, 0, 4], [5, 1, 0, 2], [2, 0, 1, 1], [4, 0, 1, 2], [2, 4, 2, 3], [6, 0, 1, 3], [2, 2, 2, 2]
].forEach(function (t) {
  var c = { corps: '50', sens: 'ext', gauche: t[0], droite: t[1], largeur: 900 * (t[0] + t[1]), hauteur: 2200, remplissage: 9, serrure: '3pts', cremone: 'levier' };
  var r = Calcul.calculer(c, data), ko = [];
  if (!r.ok) { echecsFerm++; console.log('✗ kits WSS ' + t[0] + '+' + t[1] + ' : ' + r.erreurs); return; }
  var w = r.fermeture.wss;
  if (w.kitsSerrure !== t[2] || w.kitsCremone !== t[3]) ko.push('kits ' + w.kitsSerrure + ' / ' + w.kitsCremone);
  var paire = t[2] > 0;
  // Porte paire : pas de serrure 1 / 3 points ; FFR.051F / 052F selon le Din des vantaux principaux ; sans FFR.057F, 087F, 987.081
  if (paire && qte(r, 'F19.3974.41')) ko.push('serrure 3 points sur porte paire');
  if (!paire && qte(r, 'F19.3974.41') !== 1) ko.push('serrure 3 points absente');
  var nbDin = qte(r, 'F19.3979.41') + qte(r, 'F19.3980.41');
  if (nbDin !== t[2]) ko.push('051 / 052 : ' + nbDin);
  if (paire && (qte(r, 'FFR.057F.ND.A') || qte(r, 'FFR.087F.ND.A') || qte(r, '987081'))) ko.push('057 / 087 / 987081 présents en porte paire');
  // FFR.057F, FFR.087F, 987.081 : Unico seulement (consigne du 02/12/2026, 17 h 37) – jamais en Presto
  if (qte(r, 'FFR.057F.ND.A') || qte(r, 'FFR.087F.ND.A') || qte(r, '987081')) ko.push('057 / 087 / 987081 en Presto');
  // F19.3983.41 : 1 par kit serrure + 2 par kit crémone (réf. commune FFR.055F / FFR.068F)
  if (qte(r, 'F19.3983.41') !== t[2] + 2 * t[3]) ko.push('F19.3983.41 : ' + qte(r, 'F19.3983.41'));
  // F19.3982.41 (FFR.054F) et F19.3987.41 (FFR.067F) séparés
  if (qte(r, 'F19.3982.41') !== t[2] || qte(r, 'F19.3987.41') !== t[3]) ko.push('054 / 067 mélangés');
  if (ko.length) { echecsFerm++; console.log('✗ kits WSS ' + t[0] + '+' + t[1] + ' : ' + ko.join(' ; ')); }
});
// Din du vantail principal : extérieur 2+0 → Din D sur le 2e vantail → FFR.052F
(function () {
  var r = Calcul.calculer({ corps: '50', sens: 'ext', gauche: 2, droite: 0, largeur: 1800, hauteur: 2200, remplissage: 9 }, data);
  var d = r.vantaux[1].din === 'L' ? 'F19.3979.41' : 'F19.3980.41';
  if (qte(r, d) !== 1) { echecsFerm++; console.log('✗ kit serrure WSS : Din du vantail principal'); }
})();
console.log('Serrurerie : ' + (echecsFerm ? echecsFerm + ' écart(s)' : '17 multiplicateurs Forster × 2 quincailleries + 5 cas serrure / crémone + 9 cas de kits WSS conformes'));

// Parclosage : tableau Forster Presto (y + a1 + a2 + b = 47), choix par défaut, épaisseurs hors tableau
var pcl = data.parclosage, echecsPcl = 0;
pcl.tableau.forEach(function (l) {
  if (l[0] + pcl.jointsExterieurs[l[2]].a1 + l[4] + pcl.parcloses[l[1]].b !== 47) { echecsPcl++; console.log('✗ parclosage ligne ' + l.join(' ')); }
});
for (var y = pcl.epaisseurMin; y <= pcl.epaisseurMax; y++) {
  if (!Calcul.combinaisonsParclosage(y, pcl).length) { echecsPcl++; console.log('✗ parclosage : rien pour ' + y + ' mm'); }
}
[[9, '901246|905312|905316'], [24, '901226|905312|905316'], [4, '901247|905312|905316'], [27, '901226|905312|905315']].forEach(function (t) {
  var d0 = Calcul.combinaisonsParclosage(t[0], pcl)[0].cle;
  if (d0 !== t[1]) { echecsPcl++; console.log('✗ parclosage par défaut ' + t[0] + ' mm : ' + d0); }
});
[[3, false], [28, false], [9.5, false], [17, true]].forEach(function (t) {
  var ok = Calcul.calculer({ corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 2700, hauteur: 2165, remplissage: t[0] }, data).ok;
  if (ok !== t[1]) { echecsPcl++; console.log('✗ parclosage contrôle ' + t[0] + ' mm : ' + (ok ? 'accepté' : 'refusé')); }
});
var rChoix = Calcul.calculer({ corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 2700, hauteur: 2165, remplissage: 9, parclosage: '901228|905314|905317' }, data);
if (rChoix.pieces.filter(function (p) { return p.famille === 'parclose'; })[0].ref !== '901228' ||
    !rChoix.accessoires.some(function (a) { return a.ref === '905314'; }) || !rChoix.accessoires.some(function (a) { return a.ref === '905317'; })) {
  echecsPcl++; console.log('✗ parclosage : choix utilisateur non appliqué');
}
console.log('Parclosage : ' + (echecsPcl ? echecsPcl + ' écart(s)' : pcl.tableau.length + ' lignes du tableau OK, 4 à 27 mm couverts, choix par défaut et choix utilisateur OK'));

// Corps 20 et mixte 20/50 : liste de débit Forster du 13/11/2026
var c20 = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-corps20.json'), 'utf8'));
var echecs20 = 0, controles20 = 0;
c20.cas.forEach(function (cas) {
  var r = Calcul.calculer({ corps: cas.corps, sens: cas.sens, gauche: cas.gauche, droite: cas.droite, largeur: cas.largeur,
    hauteur: cas.hauteur, remplissage: cas.remplissage }, data);
  var a = cas.attendu, ko = [];
  function ctrl(nom, ok, detail) { controles20++; if (!ok) ko.push(nom + ' : ' + detail); }
  if (!r.ok) { echecs20++; console.log('✗ ' + cas.position + ' : ' + r.erreurs.join(' ')); return; }
  var mont = r.vantaux.map(function (v) { return v.montantGauche + v.montantDroit; }).join(' ');
  ctrl('T / Z', mont === a.montants.join(' '), mont + ' ≠ ' + a.montants.join(' '));
  // Pièces : comparaison complète si les largeurs sont comparables, sinon hauteurs + nombre de pièces par article
  function compte(liste) { var o = {}; liste.forEach(function (x) { o[x[0] + '|' + x[1]] = (o[x[0] + '|' + x[1]] || 0) + x[2]; }); return o; }
  var calc = r.pieces.map(function (p) { return [p.ref, p.longueur, 1]; });
  var att = a.pieces.filter(function (x) { return !(x[0] === r.pieces[0].ref && x[1] === cas.largeur && cas.largeur > 5900); });
  var calcSansCoupe = calc.filter(function (x) { return !(x[0] === r.pieces[0].ref && r.pieces.some(function (p) { return p.element.indexOf('Dormant haut (morceau') === 0 && p.longueur === x[1]; })); });
  var hauteurs = [cas.hauteur, cas.hauteur - 25, cas.hauteur - 25 - 125];
  if (cas.largeursComparables) {
    var A = compte(att), C = compte(calcSansCoupe);
    var diff = Object.keys(A).concat(Object.keys(C)).filter(function (k, i, t) { return t.indexOf(k) === i && A[k] !== C[k]; });
    ctrl('pièces', !diff.length, diff.map(function (k) { return k + ' attendu ' + (A[k] || 0) + ' / calculé ' + (C[k] || 0); }).join(' ; '));
  } else {
    var Ah = compte(att.filter(function (x) { return hauteurs.indexOf(x[1]) >= 0; }));
    var Ch = compte(calcSansCoupe.filter(function (x) { return hauteurs.indexOf(x[1]) >= 0; }));
    var dh = Object.keys(Ah).concat(Object.keys(Ch)).filter(function (k, i, t) { return t.indexOf(k) === i && Ah[k] !== Ch[k]; });
    ctrl('pièces en hauteur', !dh.length, dh.join(' ; '));
    var parRef = function (l) { var o = {}; l.forEach(function (x) { o[x[0]] = (o[x[0]] || 0) + x[2]; }); return JSON.stringify(Object.keys(o).sort().map(function (k) { return k + ':' + o[k]; })); };
    ctrl('nombre de pièces par article', parRef(att) === parRef(calcSansCoupe), parRef(att) + ' ≠ ' + parRef(calcSansCoupe));
  }
  function accQ(ref) { var l = r.accessoires.filter(function (x) { return x.ref === ref; })[0]; return l ? l.qte : null; }
  ctrl('joint de battue', Math.abs(accQ('905306') - a.jointBattue) < 0.011, accQ('905306') + ' ≠ ' + a.jointBattue);
  ctrl('joints vitrage', Math.abs(accQ('905312') - a.jointVitrage) < 0.011, accQ('905312') + ' ≠ ' + a.jointVitrage);
  ctrl('boutons', accQ('906579') === a.boutons, accQ('906579') + ' ≠ ' + a.boutons);
  var vh = r.verres.every(function (v) { return v.hauteur === a.verres[0][1]; });
  ctrl('hauteur des verres', vh, JSON.stringify(r.verres));
  if (cas.largeursComparables) {
    var vr = r.verres.map(function (v) { return [v.largeur, v.hauteur, v.qte].join('x'); }).sort().join(' ');
    var va = a.verres.map(function (v) { return v.join('x'); }).sort().join(' ');
    ctrl('verres', vr === va, vr + ' ≠ ' + va);
  }
  if (ko.length) { echecs20++; console.log('✗ ' + cas.position); ko.forEach(function (x) { console.log('    ✗ ' + x); }); }
});
console.log('Corps 20 / mixte 20-50 : ' + (echecs20 ? echecs20 + ' position(s) en écart' : c20.cas.length + ' positions, ' + controles20 + ' contrôles OK'));

// ---------- Lot C (07/12/2026) : FMF 150 bloqué en Presto, kit de gabarit selon la quincaillerie ----------
(function () {
  var ko = [], d = Object.assign({}, data, { quincailleriesBloquees: blocagesPresto, quincailleries: { fmf150: q, fmf100: q100 } });
  var base = { corps: '50', sens: 'int', gauche: 3, droite: 2, largeur: 4500, hauteur: 2400, remplissage: '9', serrure: '1pt', cremone: 'levier', fixation: 'murale' };
  var r150 = Calcul.calculer(Object.assign({}, base, { quincaillerie: 'fmf150' }), d);
  if (r150.ok || !/FMF 150 interdit/.test(r150.erreurs.join(' '))) ko.push('FMF 150 accepté en Presto');
  var r100 = Calcul.calculer(Object.assign({}, base, { quincaillerie: 'fmf100' }), d);
  var g100 = r100.ok && r100.gabarit ? r100.gabarit.lignes.map(function (l) { return l.ref + '×' + l.qte; }).join(' ') : r100.erreurs;
  if (g100 !== 'GJ10430GS-1×1 GJ10430GS-2×1 GJ10430GS-3×1 GJ10530GS-6×1') ko.push('kit FMF 100 : ' + g100);
  if (r100.ok && r100.quincaillerie.some(function (l) { return /GS-/.test(l.ref); })) ko.push('gabarit encore dans la quincaillerie');
  var r0 = Calcul.calculer(Object.assign({}, base, { quincaillerie: 'aucune' }), d);
  if (!r0.ok || r0.gabarit) ko.push('kit présent sans quincaillerie');
  var g150 = Calcul.kitGabarit(q, 3, 2, 'int', false).lignes.map(function (l) { return l.ref; }).join(' ');
  if (g150 !== 'GJ10530GS-1 GJ10530GS-2 GJ10530GS-6') ko.push('kit FMF 150 : ' + g150);
  // FMF 100, 3 vantaux d'un seul côté au plus 2 → pas de GS-3 (paumelles intermédiaires)
  var g21 = Calcul.kitGabarit(q100, 2, 1, 'int', true).lignes.map(function (l) { return l.ref; }).join(' ');
  if (/GS-3/.test(g21)) ko.push('GS-3 en 2+1 : ' + g21);
  if (ko.length) { echecsFmf++; console.log('✗ Lot C : ' + ko.join(' ; ')); }
  else console.log('Lot C : FMF 150 bloqué en Presto, kit de gabarit selon la quincaillerie (FMF 100 notice, FMF 150 GS-1 / 2 / 6)');
})();

// ---------- Montures et paumelles FMF 150 : nomenclature Forster « Le repliable » (02/12/2026) ----------
var nomen = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-nomenclature-fmf150.json'), 'utf8'));
var echecsNomen = 0;
nomen.cas.forEach(function (c) {
  var mt = Calcul.montagesFMF150(c.gauche, c.droite, c.sens);
  var obtenu = { GJ10530IH: mt.montures - mt.ehl - mt.ehr, GJ10530EHL: mt.ehl, GJ10530EHR: mt.ehr, GJ10530HOR: mt.hor, GJ10530HOL: mt.hol };
  var ko = Object.keys(c.attendu).filter(function (r) { return obtenu[r] !== c.attendu[r]; });
  if (ko.length) { echecsNomen++; console.log('✗ nomenclature FMF150 ' + c.sens + ' ' + c.configuration + ' : ' + ko.map(function (r) { return r + ' ' + obtenu[r] + ' au lieu de ' + c.attendu[r]; }).join(', ')); }
});
console.log('Nomenclature FMF150 Forster : ' + (echecsNomen ? echecsNomen + ' écart(s)' : nomen.cas.length + ' / ' + nomen.cas.length + ' configurations conformes (montures et paumelles)'));

// ---------- Presto n + 0 pair : objet XG61202A (I 4+0, 2830 × 2720), Forster le 02/12/2026 ----------
var echecsXG = 0;
(function () {
  var r = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720,
    remplissage: '9', quincaillerie: 'fmf150', serrure: '3pts', cremone: 'levier' }, data);
  var ko = [];
  function ctrl(nom, ok, detail) { if (!ok) ko.push(nom + ' : ' + detail); }
  if (!r.ok) { echecsXG++; console.log('✗ XG61202A : ' + r.erreurs.join(' ')); return; }
  function ml(ref) { return Math.round(r.pieces.filter(function (p) { return p.ref === ref; }).reduce(function (s, p) { return s + p.longueur; }, 0)) / 1000; }
  ctrl('Lv', r.cotes.Lv === 707.5, r.cotes.Lv);
  ctrl('cotes d\'axe', r.cotes.axes.join(' ') === '732.5 677.5 677.5 742.5', r.cotes.axes.join(' '));
  ctrl('32800 (haut + gauche)', ml('32800') === 5.55, ml('32800'));
  ctrl('32851 jambage', ml('32851') === 2.65, ml('32851'));
  ctrl('RR50502', ml('RR50502') === 2.72, ml('RR50502'));
  ctrl('32855', ml('32855') === 2.27, ml('32855'));
  ctrl('901246', ml('901246') === 24.46, ml('901246'));
  // Traverses hautes en Z en intérieur (consigne du 02/12/2026 ; l'objet XG61202A les met en T) : T + Z = 13,51 + 8,01
  ctrl('32803 + 32805', Math.round((ml('32803') + ml('32805')) * 100) / 100 === 21.52, ml('32803') + ' + ' + ml('32805'));
  ctrl('traverses hautes en Z', r.pieces.filter(function (p) { return p.element === 'Traverse haute'; }).every(function (p) { return p.ref === '32805'; }), '');
  var A = {}; r.accessoires.forEach(function (a) { A[a.ref] = a.qte; });
  ctrl('joint de battue', A['905306'] === 48.08, A['905306']);
  ctrl('joints vitrage', A['905312'] === 24.78 && A['905316'] === 24.78, A['905312'] + ' / ' + A['905316']);
  ctrl('boutons', A['906579'] === 122, A['906579']);
  ctrl('916320 / 916322 (2 + 2 par vantail, maintenu le 02/12/2026)', A['916320'] === 8 && A['916322'] === 8, A['916320'] + ' / ' + A['916322']);
  ctrl('verres', r.verres.length === 1 && r.verres[0].qte === 4 && r.verres[0].largeur === 552 && r.verres[0].hauteur === 2514, JSON.stringify(r.verres));
  var Q = {}; r.quincaillerie.forEach(function (x) { Q[x.ref] = x.qte; });
  ctrl('montures int. 4+0 (nomenclature Forster)', Q.GJ10530IH === 1 && Q.GJ10530EHL === 1 && !Q.GJ10530EHR && Q.GJ10530HOR === 2 && Q.GJ10530HOL === 1, JSON.stringify(Q));
  var F = {}; r.fermeture.lignes.forEach(function (x) { F[x.ref] = x.qte; });
  ctrl('pièces de paumelle × 2', F['F19.3985.41'] === 2 && F['F19.3986.41'] === 4 && F['F19.3989.41'] === 2, JSON.stringify(F));
  // Miroir 0+4 : tube à gauche
  var r2 = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 0, droite: 4, largeur: 2830, hauteur: 2720, remplissage: '9' }, data);
  ctrl('0+4 miroir', r2.ok && r2.jambage.cote === 'g' && r2.cotes.axes.join(' ') === '742.5 677.5 677.5 732.5', r2.ok ? r2.cotes.axes.join(' ') : r2.erreurs);
  // n + 0 impair (3+0) : dormant complet, comme la liste de débit
  var r3 = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 3, droite: 0, largeur: 3000, hauteur: 2165, remplissage: '9' }, data);
  ctrl('3+0 sans jambage', r3.ok && !r3.jambage, '');
  // Export Excel : tube en « Right »
  var lig = ExportExcel.lignesImport(r).filter(function (l) { return l.article === 'RR50502'; })[0];
  ctrl('export tube', lig && lig.emplacement === 'Right', JSON.stringify(lig));
  // Traverses (objet XG61202A Pos 002) : 32852 + 02535, champ bas 389 ; vantail côté tube à 707,5 (Forster le 02/12/2026)
  var rt = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720,
    remplissage: '9', traverses: ['32852', '02535'], cotesTraverses: [500] }, data);
  if (!rt.ok) ko.push('traverses : ' + rt.erreurs);
  else {
    var cpt = {}; rt.pieces.forEach(function (p) { if (p.famille === 'parclose' || p.element === 'Traverse intermédiaire') { var k2 = p.ref + '|' + p.longueur; cpt[k2] = (cpt[k2] || 0) + 1; } });
    ctrl('traverses 32852 / 02535 à 567,5', cpt['32852|567.5'] === 4 && cpt['02535|567.5'] === 4, JSON.stringify(cpt));
    ctrl('parcloses 365 / 987,5 / 567,5', cpt['901246|365'] === 8 && cpt['901246|987.5'] === 16 && cpt['901246|567.5'] === 24, JSON.stringify(cpt));
    var vt = rt.verres.map(function (v) { return v.qte + 'x' + v.largeur + 'x' + v.hauteur; }).join(' ');
    ctrl('verres 389 / 1012', vt === '4x552x389 8x552x1012', vt);
    var At = {}; rt.accessoires.forEach(function (a) { At[a.ref] = a.qte; });
    // Forster 33,48 et 163 avec le vantail côté tube à 737,5 ; 707,5 retenu → 33,30 et 162
    ctrl('joints vitrage par champ', At['905312'] === 33.3, At['905312']);
    ctrl('boutons', At['906579'] === 162, At['906579']);
    ctrl('joint de battue inchangé', At['905306'] === 48.08, At['905306']);
  }
  // Cotes Forster (02/12/2026) : sol → axe 500, entraxe calculé 1062,5 ; ou cotes imposées 500 + 1062,5
  if (rt.ok) ctrl('cotes sol → axe / entraxe', rt.champs.axes.join() === '500,1562.5' && rt.champs.entraxes.join() === '500,1062.5', rt.champs.axes + ' / ' + rt.champs.entraxes);
  var rt4 = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720, remplissage: '9', traverses: ['32852', '02535'], cotesTraverses: [500, 1062.5] }, data);
  ctrl('cotes imposées 500 + 1062,5', rt4.ok && rt4.champs.parcloses.join() === '365,987.5,987.5', rt4.ok ? rt4.champs.parcloses : rt4.erreurs);
  var rt2 = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720, remplissage: '9', traverses: ['32852'], cotesTraverses: [3000] }, data);
  ctrl('hauteur de champ impossible refusée', !rt2.ok, '');
  var rt3 = Calcul.calculer({ gamme: 'presto', corps: '20', sens: 'int', gauche: 3, droite: 1, largeur: 3000, hauteur: 2200, remplissage: '9', traverses: ['32852'] }, data);
  ctrl('traverses Presto 25 acceptées (02535 / 32852, 07/12/2026)', rt3.ok, rt3.erreurs);
  if (ko.length) { echecsXG++; console.log('✗ XG61202A'); ko.forEach(function (x) { console.log('    ✗ ' + x); }); }
  else console.log('Presto n + 0 pair (objet XG61202A, 4+0 et miroir 0+4) : conforme');
})();

// ---------- Dessin de l'ouverture : plein / pointillé et pointe, relevés sur les plans Forster (02/12/2026) ----------
var echecsTrait = 0;
[
  // [sens, k, m, attendu (P = plein, p = pointillé ; > pointe à droite, < pointe à gauche)]
  ['ext', 3, 2, 'P> p> P> P< P<'], ['int', 3, 2, 'p> P> p> P< p<'],
  ['ext', 3, 1, 'P> p> P> P<'], ['int', 3, 1, 'p> P> p> p<']
].forEach(function (t) {
  var r = Calcul.calculer({ corps: '50', sens: t[0], gauche: t[1], droite: t[2], largeur: 1000 * (t[1] + t[2]), hauteur: 2165, remplissage: '9' }, data);
  var obtenu = r.vantaux.map(function (v) { var o = Calcul.traitOuverture(v.cote, v.din); return (o.plein ? 'P' : 'p') + (o.pointe === 'd' ? '>' : '<'); }).join(' ');
  if (obtenu !== t[3]) { echecsTrait++; console.log('✗ dessin ' + t[0] + ' ' + t[1] + '+' + t[2] + ' : ' + obtenu + ' au lieu de ' + t[3]); }
});
// Export Excel : longueurs de plus de 6 m → barres de 6000 + reste (consigne Forster du 02/12/2026)
(function () {
  var ko = [];
  function lg(l) { return ExportExcel.decouperBarres([{ article: 'X', longueur: l, quantite: 1 }]).map(function (x) { return x.quantite + 'x' + x.longueur; }).join(' + '); }
  [[15990, '2x6000 + 1x3990'], [24170, '4x6000 + 1x170'], [12000, '2x6000'], [6000, '1x6000'], [5999, '1x5999'], [6000.5, '1x6000 + 1x0.5']].forEach(function (t) {
    if (lg(t[0]) !== t[1]) ko.push(t[0] + ' → ' + lg(t[0]) + ' au lieu de ' + t[1]);
  });
  // Joints au mètre laissés tels quels (consigne du 02/12/2026) : joint de battue 48,08 m de l'objet XG61202A → 1 × 48080
  var rx = Calcul.calculer({ corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720, remplissage: '9' }, data);
  var jb = ExportExcel.lignesImport(rx).filter(function (l) { return l.article === '905306'; }).map(function (x) { return x.quantite + 'x' + x.longueur; }).join(' + ');
  if (jb !== '1x48080') ko.push('905306 : ' + jb);
  // Profilé de plus de 6 m (Unico FMF : morceaux ≤ 6000) et ligne au mètre non découpée
  if (ExportExcel.decouperBarres([{ article: 'J', longueur: 15990, quantite: 1, auMetre: true }]).length !== 1) ko.push('ligne au mètre découpée');
  if (ko.length) { echecsTrait++; console.log('✗ export barres 6 m : ' + ko.join(' ; ')); }
  else console.log('Export Excel : longueurs > 6 m en barres de 6000 + reste (8 contrôles OK, joints au mètre inchangés)');
})();
// Coupes : contours Forster (data/coupes.json v2) – nœuds disponibles pour les configurations courantes
(function () {
  var cp = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'coupes.json'), 'utf8')), ko = [];
  var J = cp.jeux;
  function verif(cle, sens, k, m, corpsData, gamme) {
    var j = J[cle]; if (!j) { ko.push('jeu ' + cle); return; }
    var cfgC = { gauche: k, droite: m, sens: sens }, pc = Calcul.centrePaire(cfgC, corpsData);
    var H = j[sens].horizontale, mt = Calcul.montantsVantaux(k, m, sens, !!pc), n = k + m;
    var jb = Calcul.jambage(cfgC, corpsData);
    var cles = [jb && jb.cote === 'g' ? 'jambage-g' : 'mur-g-' + mt[0].g];
    for (var i = 0; i < n - 1; i++) cles.push(pc && i === k - 1 ? 'jonction-paire' : 'jonction-' + mt[i].d + mt[i + 1].g);
    cles.push(jb && jb.cote === 'd' ? 'jambage-d' : 'mur-d-' + mt[n - 1].d);
    cles.forEach(function (c) {
      // Centre de porte paire : relevé en Presto ext. (XG60330A) et Unico int. (EZZSG) seulement
      if (c === 'jonction-paire' && ((/^presto/.test(cle) && sens === 'int') || (/^unico/.test(cle) && sens === 'ext'))) return;
      var sym = c.replace(/^mur-g/, 'mur-X').replace(/^mur-d/, 'mur-g').replace(/^mur-X/, 'mur-d')
        .replace(/^jambage-g/, 'jambage-X').replace(/^jambage-d/, 'jambage-g').replace(/^jambage-X/, 'jambage-d')
        .replace(/^jonction-([TZ])([TZ])$/, 'jonction-$2$1');
      // Jambage Unico : coupe int. relevée sur KDI-UNR I 2+0 ; pas encore de plan ext. → « dessin manquant »
      if (/^unico/.test(cle) && sens === 'ext' && /^jambage/.test(c)) return;
      if (!H[c] && !H[sym]) ko.push(cle + ' ' + sens + ' ' + k + '+' + m + ' : ' + c);
    });
    if (!j[sens].verticale.haut || !j[sens].verticale.bas) ko.push(cle + ' ' + sens + ' verticale');
  }
  var u = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'unico.json'), 'utf8'));
  [[2, 1], [3, 1], [3, 2], [4, 3], [8, 1], [4, 0], [0, 4], [5, 0], [1, 3], [2, 2], [2, 4]].forEach(function (km) {
    ['ext', 'int'].forEach(function (s) {
      verif('presto-50', s, km[0], km[1], data.corps['50']);
      verif('unico-50', s, km[0], km[1], u.corps['50']);
    });
  });
  Object.keys(data.corps['50'].traverses).forEach(function (t) { if (!J['presto-50'].traverses[t]) ko.push('traverse ' + t); });
  // 522702ZM / 530712ZM (07/12/2026) : pas encore de plan → « dessin manquant »
  Object.keys(u.corps['50'].traverses).forEach(function (t) { if (!/ZM$/.test(t) && !J['unico-50'].traverses[t]) ko.push('traverse Unico ' + t); });
  if (ko.length) { echecsTrait++; console.log('✗ coupes : ' + ko.slice(0, 10).join(' ; ')); }
  else console.log('Coupes Forster : Presto 50 et Unico 50 complets (ext. / int., 11 répartitions dont portes paires), traverses présentes');
})();
console.log('Dessin des ouvertures : ' + (echecsTrait ? echecsTrait + ' écart(s)' : '4 plans Forster conformes (plein / pointillé, sens de la pointe)'));

// Porte paire des deux côtés (objet XG60330A, Presto A 2+2, 3330 × 2805, 24 mm, 04/12/2026)
(function () {
  var ko = [];
  var r = Calcul.calculer({ corps: '50', sens: 'ext', gauche: 2, droite: 2, largeur: 3330, hauteur: 2805, remplissage: '24', quincaillerie: 'aucune' }, data);
  if (!r.ok) ko.push(r.erreurs);
  else {
    var mont = r.vantaux.map(function (v) { return (v.centre === 'g' ? '51' : v.montantGauche) + (v.centre === 'd' ? '51' : v.montantDroit); }).join(' ');
    if (mont !== 'TZ T51 51T ZT') ko.push('montants ' + mont);
    var dins = r.vantaux.map(function (v) { return v.din; }).join('');
    if (dins !== 'LLRR') ko.push('Din ' + dins);
    var traits = r.vantaux.map(function (v) { return Calcul.traitOuverture(v.cote, v.din).plein ? 'P' : 'p'; }).join('');
    if (traits !== 'PPPP') ko.push('traits ' + traits);
    if (r.cotes.axes.join(' ') !== '860 805 805 860') ko.push('axes ' + r.cotes.axes.join(' '));
    var lg = function (ref, el) { return r.debit.filter(function (d) { return d.ref === ref && d.element.indexOf(el) === 0; })
      .map(function (d) { return d.longueur + '×' + d.qte; }).sort().join(' '); };
    if (lg('32851', 'Montant') !== '2735×1 2735×1') ko.push('32851 ' + lg('32851', 'Montant'));
    if (lg('32803', 'Traverse haute') !== '825×2 835×2') ko.push('traverses hautes ' + lg('32803', 'Traverse haute'));
    if (lg('32855', 'Traverse basse') !== '685×2 695×2') ko.push('traverses basses ' + lg('32855', 'Traverse basse'));
    if (lg('32803', 'Montant') !== '2755×2 2755×2' || lg('32805', 'Montant') !== '2755×1 2755×1') ko.push('montants 32803 / 32805');
    var vr = r.verres.map(function (v) { return v.qte + '×' + v.largeur + '×' + v.hauteur; }).sort().join(' ');
    if (vr !== '2×669×2599 2×679×2599') ko.push('verres ' + vr);
    if (r.alertes.length) ko.push('alertes ' + r.alertes.join(' / '));
  }
  // Règle étendue : 2+4 int. → centre entre les vantaux 2 et 3, alerte « à contrôler »
  var r2 = Calcul.calculer({ corps: '50', sens: 'int', gauche: 2, droite: 4, largeur: 4800, hauteur: 2500, remplissage: '24', quincaillerie: 'aucune' }, data);
  if (!r2.ok || !r2.paire || r2.paire.vantaux.join() !== '2,3' || !r2.alertes.some(function (a) { return /Porte paire/.test(a); })) ko.push('2+4 int.');
  if (Calcul.calculer({ corps: '50', sens: 'ext', gauche: 3, droite: 2, largeur: 4000, hauteur: 2500, remplissage: '24', quincaillerie: 'aucune' }, data).paire) ko.push('3+2 traitée en porte paire');
  if (ko.length) { echecsTrait++; console.log('✗ Presto porte paire : ' + ko.join(' ; ')); }
  else console.log('Presto porte paire 2+2 (objet XG60330A) : 32851 face à face, vantaux du centre − 10 mm, conforme');
})();

// ---------- Unico : 22 positions du dossier Forster Pro du 19/11/2026 ----------
function chargerUnico() {
  var u = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'unico.json'), 'utf8'));
  u.quincailleries = { fmf150: JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fmf-unico.json'), 'utf8')),
    fmf100: JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fmf100.json'), 'utf8')) };  // FMF 100 : paramètres du Presto (10/12/2026)
  u.fermeture = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'fermeture-unico.json'), 'utf8'));
  u.fermeture.kitsWSS = JSON.parse(fs.readFileSync(path.join(racine, 'data', 'wss.json'), 'utf8'));
  return u;
}
var dataU = chargerUnico();
var cu = JSON.parse(fs.readFileSync(path.join(__dirname, 'cas-unico.json'), 'utf8'));
var echecsU = 0, controlesU = 0, comparees = 0;
cu.cas.forEach(function (cas) {
  if (cas.anomalie) { console.log('⚠ Unico ' + cas.position + ' : ' + cas.anomalie); return; }
  comparees++;
  var r = Calcul.calculer({ gamme: 'unico', corps: cas.corps, sens: cas.sens, gauche: cas.gauche, droite: cas.droite,
    largeur: cas.largeur, hauteur: cas.hauteur, remplissage: String(cu.remplissage), matiereParclose: 'acier', quincaillerie: 'fmf150' }, dataU);
  var ko = [];
  function ctrl(nom, ok, detail) { controlesU++; if (!ok) ko.push(nom + ' : ' + detail); }
  if (!r.ok) { echecsU++; console.log('✗ Unico ' + cas.position + ' : ' + r.erreurs.join(' ')); return; }
  // Ouvrants : article, longueur et angles (dossier « 135° - 90° » = nos « 135° haut / 90° bas » ; ordre des angles ignoré)
  function cle(ref, lg, coupe) { var a = (coupe.match(/\d+(?=°)/g) || ['90', '90']).sort().join('/'); return ref + '|' + lg + '|' + a; }
  function multi(l) { var o = {}; l.forEach(function (x) { o[x] = (o[x] || 0) + 1; }); return o; }
  function ecarts(A, C) { return Object.keys(A).concat(Object.keys(C)).filter(function (k, i, t) { return t.indexOf(k) === i && A[k] !== C[k]; })
    .map(function (k) { return k + ' attendu ' + (A[k] || 0) + ' / calculé ' + (C[k] || 0); }); }
  var A = multi(cas.ouvrants.map(function (x) { return cle(x[0], x[1], x[2]); }));
  var C = multi(r.pieces.filter(function (p) { return p.famille === 'profil' && p.vantail; }).map(function (p) { return cle(p.ref, p.longueur, p.coupe); }));
  var e = ecarts(A, C); ctrl('ouvrants (article, longueur, coupes)', !e.length, e.join(' ; '));
  var dm = r.pieces.filter(function (p) { return /^Dormant (gauche|droit)/.test(p.element); }).map(function (p) { return p.longueur; });
  ctrl('montants de dormant', dm.join() === cas.dormant.montants.join(), dm + ' ≠ ' + cas.dormant.montants);
  var dh = arrondi1(r.pieces.filter(function (p) { return p.element.indexOf('Dormant haut') === 0; }).reduce(function (s, p) { return s + p.longueur; }, 0));
  ctrl('dormant haut (longueur totale)', Math.abs(dh - cas.dormant.hautTotal) < 0.15, dh + ' ≠ ' + cas.dormant.hautTotal);
  var Pa = {}, Pc = {};
  Object.keys(cas.parcloses).forEach(function (k) { Pa[Number(k)] = cas.parcloses[k]; });
  r.pieces.filter(function (p) { return p.famille === 'parclose'; }).forEach(function (p) { Pc[p.longueur] = (Pc[p.longueur] || 0) + 1; });
  e = ecarts(Pa, Pc); ctrl('parcloses 901246', !e.length && r.pieces.filter(function (p) { return p.famille === 'parclose'; }).every(function (p) { return p.ref === '901246'; }), e.join(' ; '));
  var vr = r.verres.map(function (v) { return [v.qte, v.largeur, v.hauteur].join('x'); }).sort().join(' ');
  var va = {}; cas.verres.forEach(function (v) { var k = v[1] + 'x' + v[2]; va[k] = (va[k] || 0) + v[0]; });
  va = Object.keys(va).map(function (k) { return va[k] + 'x' + k; }).sort().join(' ');
  ctrl('verres', vr === va, vr + ' ≠ ' + va);
  // Joints (ML) : tolérance 1 cm (le dossier arrondit au cm)
  var J = {}; r.accessoires.filter(function (x) { return x.unite === 'ML'; }).forEach(function (x) { J[x.ref] = arrondi2((J[x.ref] || 0) + x.qte); });
  Object.keys(cas.joints).forEach(function (ref) {
    ctrl('joint ' + ref, J[ref] != null && Math.abs(J[ref] - cas.joints[ref]) <= 0.0151, (J[ref] || 0) + ' ≠ ' + cas.joints[ref]);
  });
  // Pièces : ferrure, accessoires, quincaillerie
  // Pièces WSS (option « Le repliable ») absentes du dossier Forster Pro : hors comparaison
  var Q = {}; r.accessoires.concat(r.fermeture.lignes.filter(function (x) { return !/^Kit (serrure|crémone) WSS$/.test(x.groupe); }), r.quincaillerie).filter(function (x) { return x.unite === 'Pce'; })
    .forEach(function (x) { Q[x.ref] = (Q[x.ref] || 0) + x.qte; });
  // Consigne du 02/12/2026 : avec la serrure FFR018FND, kit FFR019FND × 1 à la place de 907350 / 907353 (incompatibles)
  var attP = {}; Object.keys(cas.pieces).forEach(function (k) { attP[k] = cas.pieces[k]; });
  if (attP.FFR018FND) { delete attP['907350']; delete attP['907353']; attP.FFR019FND = 1; }
  // Kits WSS (02/12/2026) : remplacent les pièces provisoires XA00001 à XA00005 ; kits hors comparaison
  Object.keys(attP).forEach(function (k) { if (/^XA\d+/.test(k) || k === '987081') delete attP[k]; });
  ctrl('FFR018FND sans 907350 / 907353', !(Q.FFR018FND && (Q['907350'] || Q['907353'])), JSON.stringify(Q));
  e = ecarts(attP, Q); ctrl('pièces (ferrure, accessoires, FMF)', !e.length, e.join(' ; '));
  // Profilés Mantion : longueur totale par article
  var F = {}; r.pieces.filter(function (p) { return p.famille === 'fmf'; }).forEach(function (p) { F[p.ref] = arrondi1((F[p.ref] || 0) + p.longueur); });
  Object.keys(cas.fmfLongueurs).forEach(function (ref) {
    ctrl('longueur ' + ref, Math.abs((F[ref] || 0) - cas.fmfLongueurs[ref]) < 0.15, (F[ref] || 0) + ' ≠ ' + cas.fmfLongueurs[ref]);
  });
  if (ko.length) { echecsU++; console.log('✗ Unico ' + cas.position); ko.forEach(function (x) { console.log('    ✗ ' + x); }); }
});
function arrondi1(x) { return Math.round(x * 10) / 10; }
function arrondi2(x) { return Math.round(x * 100) / 100; }
// Parclosage Unico : défaut du dossier à 24 mm, matières, bornes
(function () {
  var p = dataU.parclosage, ko = [];
  var d24 = Calcul.combinaisonsParclosage(24, p, 'acier')[0];
  if (d24.cle !== '901246|985302|905386') ko.push('défaut 24 mm acier : ' + d24.cle);
  if (Calcul.combinaisonsParclosage(24, p, 'alu')[0].parclose !== '901335') ko.push('défaut 24 mm alu');
  // Parclose inox retirée (04/12/2026) : plus aucune parclose 9015xx, une saisie « inox » est calculée en acier avec une alerte
  if (p.matieres.inox || Object.keys(p.parcloses).some(function (r) { return /^9015/.test(r); })) ko.push('inox encore présent');
  if (Calcul.combinaisonsParclosage(24, p, 'inox')[0].parclose !== '901246') ko.push('ancienne saisie inox non ramenée en acier');
  var rInox = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 3300, hauteur: 2500, remplissage: '24', matiereParclose: 'inox' }, dataU);
  if (!rInox.ok || !rInox.alertes.some(function (a) { return /inox/.test(a); })) ko.push('alerte inox absente');
  for (var y = 20; y <= 47; y++) ['acier', 'alu'].forEach(function (mt) {
    var cs = Calcul.combinaisonsParclosage(y, p, mt);
    if (!cs.length) ko.push(y + ' mm ' + mt + ' : aucune combinaison');
    cs.forEach(function (c) { if (c.epaisseur + p.jointsExterieurs[c.jointExterieur].a1 + c.a2 + c.b !== 67) ko.push('somme ≠ 67 : ' + c.cle); });
  });
  if (Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 3350, hauteur: 2500, remplissage: '19' }, dataU).ok) ko.push('19 mm accepté');
  // Largeur de vantail Unico contrôlée sur Lv : 3350 / 3 → Lv 1100 accepté ; 3351 → refusé
  if (!Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 3350, hauteur: 2500, remplissage: '24' }, dataU).ok) ko.push('Lv 1100 refusé');
  if (Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 2, droite: 1, largeur: 3351, hauteur: 2500, remplissage: '24' }, dataU).ok) ko.push('Lv 1100,3 accepté');
  controlesU += 8;
  if (ko.length) { echecsU++; console.log('✗ Unico parclosage / limites : ' + ko.join(' ; ')); }
})();
// Export Excel Unico
(function () {
  var r = Calcul.calculer({ gamme: 'unico', corps: '50+30', sens: 'int', gauche: 2, droite: 1, largeur: 3310, hauteur: 3036, remplissage: '24', quincaillerie: 'fmf150' }, dataU);
  var lignes = ExportExcel.lignesImport(r), octets = ExportExcel.classeur(r);
  var nbPieces = lignes.filter(function (l) { return l.anglePrimaire1; }).reduce(function (s, l) { return s + l.quantite; }, 0);
  var mixte = lignes.filter(function (l) { return l.anglePrimaire1 === 121 || l.anglePrimaire2 === 121; }).length;
  controlesU++;
  if (!(octets[0] === 0x50 && nbPieces === r.pieces.length && mixte === 1)) { echecsU++; console.log('✗ Unico export Excel'); }
})();
// Traverses Unico (objet UP du 02/12/2026, porte Unico 50 : Lv 910, Hv 1945) : parcloses 840 / 850, verres 864 / 874
(function () {
  var c50 = dataU.corps['50'], ko = [];
  [['531752', 840, 864], ['531732', 850, 874]].forEach(function (t) {
    var ch = Calcul.champsVitres({ traverses: [t[0]] }, c50, 1945);
    if (ch.parcloses.join() !== [t[1], t[1]].join() || ch.verres.map(Math.floor).join() !== [t[2], t[2]].join()) ko.push(t[0] + ' : ' + ch.parcloses + ' / ' + ch.verres);
  });
  var r = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'int', gauche: 2, droite: 1, largeur: 3350, hauteur: 3055, remplissage: '24', traverses: ['531752'] }, dataU);
  if (!r.ok) ko.push(r.erreurs.join(' '));
  else {
    var tv = r.pieces.filter(function (p) { return p.element === 'Traverse intermédiaire'; });
    if (tv.length !== 3 || tv[0].longueur !== 970) ko.push('traverses ' + JSON.stringify(tv));
    var vt = r.verres.map(function (v) { return v.qte + 'x' + v.largeur + 'x' + v.hauteur; }).join(' ');
    if (vt !== '6x954x1391') ko.push('verres ' + vt);
    var j = r.accessoires.filter(function (a) { return a.ref === '905386'; })[0].qte;
    // Σ verres (6 × 2 × (954 + 1391,25)) + 3 × 128
    if (Math.abs(j - 28.53) > 0.011) ko.push('joint vitrage ' + j);
  }
  controlesU += 5;
  if (ko.length) { echecsU++; console.log('✗ Unico traverses : ' + ko.join(' ; ')); }
})();
// Kits WSS en Unico : kits complets ; porte paire → kits serrure WSS à la place de la serrure du dossier
(function () {
  var ko = [];
  function q(r, ref) { var l = r.fermeture.lignes.filter(function (x) { return x.ref === ref; })[0]; return l ? l.qte : 0; }
  var r = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 3, droite: 1, largeur: 4000, hauteur: 2165, remplissage: '24' }, dataU);
  if (!q(r, 'FFR018FND') || q(r, 'FFR.087F.ND.A') !== 1 || q(r, 'F19.3985.41') !== 1) ko.push('Unico 50 3+1 (impaire) : ' + JSON.stringify(r.fermeture.lignes.map(function (l) { return l.ref + '×' + l.qte; })));
  var r2 = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'ext', gauche: 2, droite: 4, largeur: 6000, hauteur: 2165, remplissage: '24' }, dataU);
  if (q(r2, 'FFR018FND') || q(r2, 'FFR019FND') || q(r2, 'FFR.057F.ND.A') !== 2 || q(r2, 'FFR.087F.ND.A') !== 3 || q(r2, '987081') < 3) ko.push('Unico 50 2+4 (paire) : ' + JSON.stringify(r2.fermeture.lignes.map(function (l) { return l.ref + '×' + l.qte; })));
  var r3 = Calcul.calculer({ gamme: 'unico', corps: '30', sens: 'ext', gauche: 2, droite: 1, largeur: 3310, hauteur: 3036, remplissage: '24' }, dataU);
  if (r3.fermeture.lignes.some(function (l) { return /^XA/.test(l.ref); }) || q(r3, 'F19.3986.41') !== 2) ko.push('Unico 30 : XA remplacés par le kit crémone');
  controlesU += 3;
  if (ko.length) { echecsU++; console.log('✗ kits WSS Unico : ' + ko.join(' ; ')); }
  else console.log('Kits WSS Unico : kits complets, serrure WSS sur porte paire, XA remplacés');
})();
// Unico n + 0 pair : jambage fixe (consigne du 04/12/2026)
(function () {
  var ko = [];
  [['50', '531751', '531750Z', 736.3, 2430, 590, '771.3 716.3 716.3 796.3'], ['30', '531731', '531730Z', 743.8, 2463.5, 637, '758.8 723.8 723.8 793.8']].forEach(function (t) {
    var r = Calcul.calculer({ gamme: 'unico', corps: t[0], sens: 'ext', gauche: 4, droite: 0, largeur: 3000, hauteur: 2500, remplissage: '24' }, dataU);
    if (!r.ok) { ko.push(t[0] + ' : ' + r.erreurs); return; }
    var mont = r.pieces.filter(function (p) { return p.ref === t[1]; }), fixe = r.pieces.filter(function (p) { return p.ref === t[2]; });
    if (r.cotes.Lv !== t[3]) ko.push(t[0] + ' Lv ' + r.cotes.Lv);
    if (mont.length !== 1 || mont[0].longueur !== t[4] || mont[0].coupe !== '90° / 90°' || mont[0].vantail !== 4) ko.push(t[0] + ' montant ' + JSON.stringify(mont));
    if (fixe.length !== 1 || fixe[0].longueur !== 2500 || fixe[0].famille !== 'profil') ko.push(t[0] + ' jambage fixe ' + JSON.stringify(fixe));
    if (r.pieces.some(function (p) { return p.element === 'Dormant droit'; })) ko.push(t[0] + ' dormant droit présent');
    if (r.verres.length !== 1 || r.verres[0].largeur !== t[5]) ko.push(t[0] + ' verres ' + JSON.stringify(r.verres));
    if (r.cotes.axes.join(' ') !== t[6]) ko.push(t[0] + ' axes ' + r.cotes.axes.join(' '));
    var lig = ExportExcel.lignesImport(r).filter(function (l) { return l.article === t[2]; })[0];
    if (!lig || lig.emplacement !== 'Right') ko.push(t[0] + ' export ' + JSON.stringify(lig));
  });
  // Unico 50+30 : version 50 à la place du profil serrure (Lv = (L − 115) / n + 20, axe 60, traverse haute normale)
  var r5 = Calcul.calculer({ gamme: 'unico', corps: '50+30', sens: 'int', gauche: 4, droite: 0, largeur: 3000, hauteur: 2500, remplissage: '24' }, dataU);
  if (!r5.ok) ko.push('50+30 : ' + r5.erreurs);
  else {
    var m5 = r5.pieces.filter(function (p) { return p.ref === '531751'; });
    if (r5.cotes.Lv !== 741.3 && r5.cotes.Lv !== 741.25) ko.push('50+30 Lv ' + r5.cotes.Lv);
    if (m5.length !== 1 || m5[0].longueur !== 2463.5 || m5[0].vantail !== 4) ko.push('50+30 montant ' + JSON.stringify(m5));
    if (r5.pieces.filter(function (p) { return p.ref === '531750Z' && p.longueur === 2500; }).length !== 1) ko.push('50+30 jambage fixe');
    if (r5.pieces.some(function (p) { return p.ref === '533752' || p.ref === '533753'; })) ko.push('50+30 profil serrure présent');
    if (r5.pieces.some(function (p) { return /vantail serrure/.test(p.element); })) ko.push('50+30 traverse haute + 10');
    if (r5.cotes.axes[3] - r5.cotes.axes[2] !== 80) ko.push('50+30 axes ' + r5.cotes.axes.join(' '));
  }
  var r3 = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'int', gauche: 3, droite: 0, largeur: 3000, hauteur: 2500, remplissage: '24' }, dataU);
  if (r3.jambage) ko.push('3+0 impair avec jambage');
  controlesU += 21;
  if (ko.length) { echecsU++; console.log('✗ Unico jambage : ' + ko.join(' ; ')); }
  else console.log('Unico n + 0 pair : jambage fixe 531750Z / 531730Z conforme (50, 30 et 50+30 version 50)');
})();
// Lot B (07/12/2026) : traverses Presto 25 / 25-50 (02535, 32852) et Unico 522702ZM / 530712ZM
(function () {
  var ko = [];
  [['presto', '20', '32852', 90], ['presto', '20-50', '02535', 60], ['unico', '50', '522702ZM', 48], ['unico', '30', '530712ZM', 50]].forEach(function (t) {
    var d = t[0] === 'unico' ? dataU : data;
    var base = { gamme: t[0], corps: t[1], sens: 'int', gauche: 2, droite: 1, largeur: 2700, hauteur: 2400, remplissage: t[0] === 'unico' ? '24' : '9',
      quincaillerie: 'aucune', serrure: '1pt', cremone: 'levier' };
    var r0 = Calcul.calculer(base, d), r = Calcul.calculer(Object.assign({}, base, { traverses: [t[2]], cotesTraverses: [1000] }), d);
    if (!r.ok) { ko.push(t[1] + ' ' + t[2] + ' : ' + r.erreurs); return; }
    var c = d.corps[t[1]].cotes;
    var tr = r.pieces.filter(function (p) { return p.ref === t[2]; });
    // traverse à la largeur entre montants = longueur de la traverse basse du même vantail
    var tb = function (v) { return r.pieces.filter(function (p) { return p.vantail === v && /^Traverse basse/.test(p.element); })[0].longueur; };
    if (tr.length !== 3 || tr.some(function (p) { return p.longueur !== tb(p.vantail); }))
      ko.push(t[2] + ' longueurs ' + tr.map(function (p) { return p.longueur; }).join(' '));
    // Parcloses des champs : hauteur totale = parclose sans traverse − vue
    var h0 = r0.champs.parcloses[0], hs = r.champs.parcloses;
    if (hs.length !== 2 || Calcul.arrondi(hs[0] + hs[1] + t[3], 1) !== h0) ko.push(t[2] + ' champs ' + hs.join(' + ') + ' + ' + t[3] + ' ≠ ' + h0);
    if (r.champs.axes[0] !== 1000) ko.push(t[2] + ' axe ' + r.champs.axes[0]);
  });
  if (ko.length) { echecsU++; console.log('✗ Traverses lot B : ' + ko.join(' ; ')); }
  else console.log('Traverses lot B : Presto 25 et 25/50 (32852, 02535), Unico 522702ZM et 530712ZM conformes');
})();
// Lot G (07/12/2026) : texte « ce qui a été chiffré »
(function () {
  var ko = [];
  var r = Calcul.calculer({ gamme: 'presto', corps: '50', sens: 'int', gauche: 4, droite: 0, largeur: 2830, hauteur: 2720, remplissage: '9', quincaillerie: 'aucune', serrure: '1pt' }, data);
  var t = r.explication.join('\n');
  ['4 vantaux (4 repliés à gauche + 0 à droite)', 'Lv = (2830 − 120) / 4 + 30 = 707,5 mm', 'montant 32851', 'RR50502', 'Sans quincaillerie']
    .forEach(function (x) { if (t.indexOf(x) < 0) ko.push('XG61202A : « ' + x + ' »'); });
  var ru = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'int', gauche: 2, droite: 2, largeur: 2840, hauteur: 2495, remplissage: '24', quincaillerie: 'fmf150' }, dataU);
  var tu = ru.explication.join('\n');
  ['Porte paire', '531751', 'Lv = (2840 − 120) / 4 + 20 = 700 mm', 'kit de gabarit FMF 150', '4 × 554 × 2288']
    .forEach(function (x) { if (tu.indexOf(x) < 0) ko.push('EZZSG : « ' + x + ' »'); });
  var rt = Calcul.calculer({ gamme: 'presto', corps: '20', sens: 'ext', gauche: 2, droite: 1, largeur: 2700, hauteur: 2400, remplissage: '9', quincaillerie: 'aucune', serrure: '1pt', traverses: ['32852', '02535'], cotesTraverses: [900, 700] }, data);
  if (rt.explication.join(' ').indexOf('900 / 700 mm') < 0) ko.push('traverses : ' + rt.explication.join(' '));
  if (ko.length) { echecsU++; console.log('✗ Texte explicatif : ' + ko.join(' ; ')); }
  else console.log('Texte « ce qui a été chiffré » : configuration, formules, particularités, remplissage, serrurerie, quincaillerie conformes');
})();
// Lot D (10/12/2026) : FMF 100 en Unico avec les mêmes paramètres que le Presto
(function () {
  var ko = [];
  [[3, 2, 4500, 'murale'], [2, 1, 2700, 'plafond'], [4, 3, 5800, 'murale']].forEach(function (t) {
    var cfg = { sens: 'int', gauche: t[0], droite: t[1], largeur: t[2], hauteur: 2400, quincaillerie: 'fmf100', fixation: t[3] };
    var ru = Calcul.calculer(Object.assign({ gamme: 'unico', corps: '50', remplissage: '24' }, cfg), dataU);
    var rp = Calcul.calculer(Object.assign({ gamme: 'presto', corps: '50', remplissage: '9', serrure: '1pt', cremone: 'levier' }, cfg),
      Object.assign({}, data, { quincailleries: { fmf150: q, fmf100: q100 } }));
    if (!ru.ok || !rp.ok) { ko.push(t.join('/') + ' : ' + (ru.erreurs || '') + (rp.erreurs || '')); return; }
    var lu = JSON.stringify(ru.quincaillerie) + JSON.stringify(ru.gabarit), lp = JSON.stringify(rp.quincaillerie) + JSON.stringify(rp.gabarit);
    if (lu !== lp) ko.push(t[0] + '+' + t[1] + ' : quincaillerie Unico ≠ Presto');
  });
  // mêmes limites : 2+2 et H > 2400 refusés
  var rx = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'int', gauche: 2, droite: 2, largeur: 3000, hauteur: 2600, remplissage: '24', quincaillerie: 'fmf100' }, dataU);
  if (rx.ok || !/2400/.test(rx.erreurs.join(' ')) || !/2 \+ 2/.test(rx.erreurs.join(' '))) ko.push('limites FMF 100 non appliquées en Unico');
  controlesU += 4;
  if (ko.length) { echecsU++; console.log('✗ FMF 100 Unico : ' + ko.join(' ; ')); }
  else console.log('FMF 100 Unico : mêmes articles, kit de gabarit et limites que le Presto (3 cas + limites)');
})();
// Quantité de portes identiques (10/12/2026)
(function () {
  var ko = [], d = Object.assign({}, data, { quincailleries: { fmf150: q, fmf100: q100 } });
  var base = { corps: '50', sens: 'int', gauche: 3, droite: 2, largeur: 4500, hauteur: 2400, remplissage: '9', serrure: '1pt', cremone: 'levier', quincaillerie: 'fmf100', fixation: 'murale' };
  var r1 = Calcul.calculer(base, d), r3 = Calcul.calculer(Object.assign({}, base, { quantite: 3 }), d);
  if (!r1.ok || !r3.ok) ko.push('calcul');
  else {
    if (r3.quantite !== 3) ko.push('quantite');
    var tot = function (l) { return l.reduce(function (s, x) { return s + x.qte; }, 0); };
    if (tot(r3.debit) !== 3 * tot(r1.debit)) ko.push('débit');
    if (Math.abs(tot(r3.accessoires) - 3 * tot(r1.accessoires)) > 0.05) ko.push('accessoires');
    if (tot(r3.quincaillerie) !== 3 * tot(r1.quincaillerie)) ko.push('quincaillerie');
    if (tot(r3.fermeture.lignes) !== 3 * tot(r1.fermeture.lignes)) ko.push('serrurerie');
    if (tot(r3.verres) !== 3 * tot(r1.verres)) ko.push('verres');
    if (tot(r3.gabarit.lignes) !== tot(r1.gabarit.lignes)) ko.push('kit de gabarit multiplié');
    var b1 = r1.barres.reduce(function (s, b) { return s + b.barres; }, 0), b3 = r3.barres.reduce(function (s, b) { return s + b.barres; }, 0);
    if (!(b3 <= 3 * b1)) ko.push('barres ' + b3 + ' > 3 × ' + b1);
    if (r3.explication[0].indexOf('3 portes identiques') < 0) ko.push('texte');
    console.log('  barres : 1 porte ' + b1 + ', 3 portes ' + b3 + ' (au lieu de ' + 3 * b1 + ')');
  }
  if (ko.length) { echecsU++; console.log('✗ Quantité : ' + ko.join(' ; ')); }
  else console.log('Quantité de portes : liste × 3, barres optimisées sur l\'ensemble, kit de gabarit à 1');
})();
// Lot E (07/12/2026) : choix de serrure Unico
(function () {
  var ko = [];
  function refs(cfg) {
    var r = Calcul.calculer(Object.assign({ gamme: 'unico', sens: 'int', largeur: 3300, hauteur: 2500, remplissage: '24', quincaillerie: 'aucune' }, cfg), dataU);
    return r.ok ? r.fermeture.lignes.map(function (l) { return l.ref; }) : ['ERREUR ' + r.erreurs];
  }
  var a = function (t, ok) { if (!ok) ko.push(t); };
  var d50 = refs({ corps: '50', gauche: 2, droite: 1 });
  a('défaut 50 = FFR018FND', d50.indexOf('FFR018FND') >= 0 && d50.indexOf('FFR019FND') >= 0);
  var m = refs({ corps: '50', gauche: 2, droite: 1, serrureUnico: '1pt-mortaiser' });
  a('1 pt mortaiser', m.indexOf('987408') >= 0 && m.indexOf('987009') >= 0 && m.indexOf('FFR018FND') < 0 && m.indexOf('987454') >= 0);
  var ro = refs({ corps: '50+30', gauche: 2, droite: 1, serrureUnico: '1pt-rouleau' });
  a('1 pt rouleau (50+30)', ro.indexOf('987404') >= 0 && ro.indexOf('987008') >= 0 && ro.indexOf('FFR018FND') < 0);
  var st = refs({ corps: '50', gauche: 2, droite: 1, serrureUnico: '3pts-ffr017' });
  a('3 pts Stremler', st.indexOf('FFR017FND') >= 0 && st.indexOf('FFR018FND') < 0 && st.indexOf('FFR019FND') < 0);
  var sa = refs({ corps: '50', gauche: 3, droite: 2, serrureUnico: 'aucune' });
  a('sans serrure 50 : ' + sa.join(' '), !sa.some(function (r) { return /^(FFR0|9874|98701|987072|987702|987081|F19\.)/.test(r); }));
  var d30 = refs({ corps: '30', gauche: 2, droite: 1 });
  a('défaut 30 = 987499', d30.indexOf('987499') >= 0);
  var t30 = refs({ corps: '30', gauche: 2, droite: 1, serrureUnico: '3pts-ffr018' });
  a('3 pts refusé en corps 30 (retour au 987499)', t30.indexOf('987499') >= 0 && t30.indexOf('FFR018FND') < 0);
  var s30 = refs({ corps: '30', gauche: 2, droite: 1, serrureUnico: 'aucune' });
  a('sans serrure 30 : ' + s30.join(' '), s30.indexOf('987499') < 0 && s30.indexOf('987071') < 0);
  var p = refs({ corps: '50', gauche: 2, droite: 2, serrureUnico: 'aucune' });
  a('porte paire : kits WSS gardés', p.some(function (r) { return /^F19\./.test(r); }) && p.indexOf('987408') < 0);
  controlesU += 9;
  if (ko.length) { echecsU++; console.log('✗ Serrure Unico : ' + ko.join(' ; ')); }
  else console.log('Serrure Unico au choix : sans / 1 point (987408, 987404, 987499) / 3 points (FFR018FND, FFR017FND) conforme');
})();
// Unico porte paire (objet EZZSG, Unico I 2+2, 2840 × 2495, 24 mm, 04/12/2026)
(function () {
  var ko = [];
  var r = Calcul.calculer({ gamme: 'unico', corps: '50', sens: 'int', gauche: 2, droite: 2, largeur: 2840, hauteur: 2495, remplissage: '24', quincaillerie: 'aucune' }, dataU);
  if (!r.ok) ko.push(r.erreurs);
  else {
    var mont = r.vantaux.map(function (v) { return (v.centre === 'g' ? '51' : v.montantGauche) + (v.centre === 'd' ? '51' : v.montantDroit); }).join(' ');
    if (mont !== 'ZZ T51 51T ZZ') ko.push('montants ' + mont);
    var dinsU = r.vantaux.map(function (v) { return v.din; }).join('');
    if (dinsU !== 'RLRL') ko.push('Din ' + dinsU);
    var traitsU = r.vantaux.map(function (v) { return Calcul.traitOuverture(v.cote, v.din).plein ? 'P' : 'p'; }).join('');
    if (traitsU !== 'pPPp') ko.push('traits ' + traitsU);
    if (r.cotes.Lv !== 700) ko.push('Lv ' + r.cotes.Lv);
    if (r.cotes.axes.join(' ') !== '735 685 685 735') ko.push('axes ' + r.cotes.axes.join(' '));
    var c51 = r.pieces.filter(function (p) { return p.ref === '531751'; });
    if (c51.length !== 2 || c51.some(function (p) { return p.longueur !== 2425; })) ko.push('531751 ' + JSON.stringify(c51));
    if (r.pieces.some(function (p) { return p.ref === '531750Z'; })) ko.push('jambage fixe présent');
    if (r.verres.length !== 1 || r.verres[0].qte !== 4 || r.verres[0].largeur !== 554) ko.push('verres ' + JSON.stringify(r.verres));
    var th = r.pieces.filter(function (p) { return /^Traverse haute/.test(p.element); });
    if (th.length !== 4 || th.some(function (p) { return p.ref !== '533753' || p.longueur !== 700; })) ko.push('traverses hautes');
  }
  // 50+30 : le 531751 du centre remplace le profil serrure, remplissage − 20 sur les deux vantaux du centre
  var r5 = Calcul.calculer({ gamme: 'unico', corps: '50+30', sens: 'int', gauche: 2, droite: 2, largeur: 2800, hauteur: 2495, remplissage: '24', quincaillerie: 'aucune' }, dataU);
  if (!r5.ok || r5.pieces.some(function (p) { return p.ref === '533752' && /profil serrure/.test(p.element); }) ||
    r5.verres.filter(function (v) { return v.qte === 2; }).length !== 2) ko.push('50+30 ' + JSON.stringify(r5.verres || r5.erreurs));
  controlesU += 9;
  if (ko.length) { echecsU++; console.log('✗ Unico porte paire : ' + ko.join(' ; ')); }
  else console.log('Unico porte paire 2+2 (objet EZZSG) : 531751 face à face à H − 70, vantaux égaux, conforme');
})();
console.log('Unico : ' + (echecsU ? echecsU + ' écart(s)' : comparees + ' positions du dossier Forster Pro, ' + controlesU + ' contrôles OK'));
process.exit(res.echecs || echecsExport || echecsFmf || echecs100 || echecsFerm || echecsPcl || echecs20 || echecsU || echecsNomen || echecsXG || echecsTrait ? 1 : 0);
