/* Installation de Config Repliable (Edge / Chrome / Android) : enregistrement du service worker
   et bouton « Installer » quand le navigateur le propose. */
(function () {
  'use strict';
  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then(function (reg) {
        reg.update();   // vérifie à chaque ouverture s'il y a une nouvelle version
      }).catch(function () { /* l'appli marche aussi sans */ });
      // Nouvelle version installée : rechargement automatique une fois, pour ne pas garder l'ancienne page
      var avaitControleur = !!navigator.serviceWorker.controller, recharge = false;
      navigator.serviceWorker.addEventListener('controllerchange', function () {
        if (!avaitControleur || recharge) return;
        recharge = true;
        location.reload();
      });
    });
  }
  var invite = null;
  function bouton() { return document.getElementById('btn-installer'); }
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    invite = e;
    if (bouton()) bouton().hidden = false;
  });
  window.addEventListener('appinstalled', function () {
    invite = null;
    if (bouton()) bouton().hidden = true;
  });
  document.addEventListener('DOMContentLoaded', function () {
    var b = bouton();
    if (!b) return;
    b.addEventListener('click', function () {
      if (!invite) return;
      invite.prompt();
      invite.userChoice.then(function () { invite = null; b.hidden = true; });
    });
  });
})();
