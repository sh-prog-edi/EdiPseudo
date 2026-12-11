// einbettschutz.js – Schutz gegen Einbetten in fremde Rahmen (Clickjacking).
// frame-ancestors wirkt per Meta-Tag nicht; deshalb bleibt die Seite im Rahmen verdeckt
// und versucht, sich als Hauptfenster zu öffnen.
(function () {
  "use strict";
  var hinweis = document.getElementById("einbettschutz");
  if (window.self === window.top) { if (hinweis) hinweis.remove(); }
  else { try { window.top.location = window.self.location.href; } catch (e) { /* bleibt verdeckt */ } }
})();
