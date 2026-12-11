// Déposé avec les fichiers du firmware : montre les boutons de téléchargement
(() => {
  const $ = i => document.getElementById(i);
  $('fwb').hidden = $('fwn').hidden = false;
  $('fwi').removeAttribute('download'); $('fwi').target = '_blank';   // en HTTPS, l'installateur marche directement dans un onglet
})();
