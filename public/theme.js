// Applique le thème choisi avant l'affichage, pour éviter un éclair blanc.
(function () {
  try {
    var t = localStorage.getItem('caip-theme');
    if (!t) t = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'sombre' : 'clair';
    if (t === 'sombre') document.documentElement.setAttribute('data-theme', 'sombre');
  } catch (e) {}
})();
