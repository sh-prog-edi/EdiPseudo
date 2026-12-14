// muster.js – Ersatzmuster für Kennungen (Anforderungen Abschnitt 4.1).
(function (g) {
  "use strict";
  var Z = g.EdiZufall || (typeof require === "function" ? require("./zufall.js") : null);

  function malo() { return "555" + Z.ziffern(5) + "987"; }

  // MeLo (33): DE + 555000 (NB) + PLZ (5) + DUMMY000 + 9 Zufallsziffern + 997
  function melo(plz) {
    var p = /^\d{5}$/.test(plz || "") ? plz : "00101";
    return "DE555000" + p + "DUMMY000" + Z.ziffern(9) + "997";
  }

  // Zähler-/Gerätenummer: "MG" + Zufallsziffern, Gesamtlänge wie im Original (mind. 3 Zeichen)
  function zaehler(orig) {
    var n = Math.max(String(orig || "").length, 3);
    return "MG" + Z.ziffern(n - 2);
  }

  // SR/TR/NeLo u. ä. (11 Zeichen, Anfangsbuchstabe bleibt)
  function lokId(orig) {
    if (String(orig).length !== 11) return gleicheForm(orig);
    return orig[0] + "555" + Z.ziffern(4) + "997";
  }

  // Prüfziffer nach GS1 (Modulo 10, Gewichte 3/1 von rechts) – für MP-Codes, optional.
  function gs1Pruefziffer(zwoelf) {
    var summe = 0;
    for (var i = 0; i < zwoelf.length; i++) {
      var z = Number(zwoelf[zwoelf.length - 1 - i]);
      summe += z * (i % 2 === 0 ? 3 : 1);
    }
    return String((10 - (summe % 10)) % 10);
  }

  function mpCode(orig, mitPruefziffer) {
    var s = String(orig), kern;
    if (/^99/.test(s)) kern = "99555" + Z.ziffern(5) + "99";
    else if (/^98/.test(s)) kern = "98555" + Z.ziffern(5) + "99";
    else kern = "4555" + Z.ziffern(6) + "99";
    return kern + (mitPruefziffer ? gs1Pruefziffer(kern) : "7");
  }

  // EIC (16): erste 3 Zeichen bleiben, DUMMY, 7 Ziffern, Prüfzeichen-Platzhalter
  function eic(orig) { return String(orig).slice(0, 3) + "DUMMY" + Z.ziffern(7) + "X"; }

  // Codes wie Gas-Bilanzkreise (THE…): erste 3 Zeichen bleiben, dann DUMMY und Ziffern bis zur Originallänge
  function codeErsatz(orig) {
    var s = String(orig);
    if (s.length < 10) return gleicheForm(s);
    return s.slice(0, 3) + "DUMMY" + Z.ziffern(s.length - 8);
  }

  // Gleiche Länge und Zeichenart je Stelle (Referenzen, sonstige Kennungen)
  function gleicheForm(orig) {
    var s = String(orig), aus = "";
    for (var i = 0; i < s.length; i++) {
      var c = s[i];
      if (c >= "0" && c <= "9") aus += String(Z.ganz(0, 9));
      else if (c >= "A" && c <= "Z") aus += Z.buchstabe(true);
      else if (c >= "a" && c <= "z") aus += Z.buchstabe(false);
      else aus += c;
    }
    if (aus === s && s.length) return gleicheForm(orig); // nie identisch
    return aus;
  }

  // Dummy-IBAN DE mit gültiger Prüfsumme: DE pp 55500000 + 10 Ziffern
  function iban() {
    var bban = "55500000" + Z.ziffern(10);
    var num = bban + "1314" + "00"; // D=13, E=14
    var rest = 0;
    for (var i = 0; i < num.length; i++) rest = (rest * 10 + Number(num[i])) % 97;
    var pp = String(98 - rest).padStart(2, "0");
    return "DE" + pp + bban;
  }

  function bic(orig) { return String(orig).length === 8 ? "DUMYDEFF" : "DUMYDEFFXXX"; }

  // Formerkennung für Kennungen
  function klassifiziere(wert, regelzonen) {
    var s = String(wert);
    if (/^DE[A-Z0-9]{31}$/.test(s)) return "melo";
    if (/^\d{11}$/.test(s)) return "malo";
    if (/^[A-Z][A-Z0-9]{9}\d$/.test(s)) return "lok";
    if (/^\d{13}$/.test(s)) return "mp";
    if (/^\d{2}[A-Z][A-Z0-9-]{13}$/.test(s)) return (regelzonen || []).indexOf(s) >= 0 ? "regelzone" : "eic";
    return "sonstig";
  }

  var DUMMY = {
    malo: /^555\d{5}987$/,
    melo: /^DE555000\d{5}DUMMY000\d{9}997$/,
    zaehler: /^MG\d+$/,
    lok: /^[A-Z]555\d{4}997$/,
    mp: /^(99555\d{5}99|98555\d{5}99|4555\d{6}99)\d$/,
    eic: /^\d{2}[A-Z]DUMMY\d{7}X$/
  };

  var api = { malo: malo, melo: melo, zaehler: zaehler, lokId: lokId, mpCode: mpCode, eic: eic,
              gleicheForm: gleicheForm, codeErsatz: codeErsatz, iban: iban, bic: bic, gs1Pruefziffer: gs1Pruefziffer,
              klassifiziere: klassifiziere, DUMMY: DUMMY };
  g.EdiMuster = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
