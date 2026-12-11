// zufall.js – kryptografisch sichere Zufallswerte (crypto.getRandomValues).
// Ersatzwerte werden NIE aus Originalwerten abgeleitet (kein Hash, kein Seed aus Daten).
(function (g) {
  "use strict";

  var cr = g.crypto;
  if ((!cr || typeof cr.getRandomValues !== "function") && typeof require === "function") {
    cr = require("crypto").webcrypto;
  }
  if (!cr || typeof cr.getRandomValues !== "function") {
    throw new Error("Kein sicherer Zufallsgenerator verfügbar (crypto.getRandomValues).");
  }

  // Gleichverteilte Ganzzahl in [min, max] ohne Modulo-Verzerrung.
  function ganz(min, max) {
    var spanne = max - min + 1;
    if (spanne <= 0 || spanne > 0x100000000) throw new Error("Ungültiger Zufallsbereich");
    var grenze = Math.floor(0x100000000 / spanne) * spanne;
    var buf = new Uint32Array(1), x;
    do { cr.getRandomValues(buf); x = buf[0]; } while (x >= grenze);
    return min + (x % spanne);
  }

  // Gleichverteilte Kommazahl in [a, b).
  function zahl(a, b) {
    var buf = new Uint32Array(2);
    cr.getRandomValues(buf);
    var u = (buf[0] * 0x100000 + (buf[1] >>> 12)) / 0x10000000000000; // 52 Bit
    return a + (b - a) * u;
  }

  function ziffern(n) {
    var s = "";
    for (var i = 0; i < n; i++) s += String(ganz(0, 9));
    return s;
  }

  var GROSS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ", KLEIN = "abcdefghijklmnopqrstuvwxyz";
  function buchstabe(gross) { var a = gross ? GROSS : KLEIN; return a[ganz(0, a.length - 1)]; }

  function waehle(liste) {
    if (!liste || !liste.length) throw new Error("Leere Auswahlliste");
    return liste[ganz(0, liste.length - 1)];
  }

  // Fisher-Yates
  function mische(liste) {
    var a = liste.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = ganz(0, i); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  var api = { ganz: ganz, zahl: zahl, ziffern: ziffern, buchstabe: buchstabe, waehle: waehle, mische: mische };
  g.EdiZufall = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
