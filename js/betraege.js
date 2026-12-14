// betraege.js – Beträge in INVOIC, REMADV und COMDIS stimmig neu berechnen.
//
// Prinzip: Rechenbeziehungen werden im ORIGINAL erkannt (Toleranz 0,01 je Summand) und mit den neuen
// Mengen wiederholt. Was keiner bekannten Beziehung folgt, wird mit dem Dateifaktor skaliert.
// Preise (PRI), Prozentsätze (PCD), Steuersätze (TAX) und zeitliche Mengen (QTY+136) bleiben unverändert.
// Jede erkannte Beziehung wird nach der Neuberechnung erneut geprüft (datei.beziehungen).
(function (g) {
  "use strict";

  function wert(seg, el, k) { return ((seg.elemente[el] || [])[k || 0]) || ""; }
  function setze(seg, el, k, w) {
    while (seg.elemente.length <= el) seg.elemente.push([]);
    var e = seg.elemente[el]; while (e.length <= k) e.push(""); e[k] = String(w);
  }
  function zahl(s, dez) {
    if (s === "" || s == null) return null;
    var t = String(s); if (dez === ",") t = t.replace(",", ".");
    if (!/^-?\d+(\.\d+)?$/.test(t)) return null;
    return Number(t);
  }
  function nk(s) { var t = String(s), i = Math.max(t.indexOf("."), t.indexOf(",")); return i < 0 ? 0 : t.length - i - 1; }
  function rund(v, n) { var f = Math.pow(10, n); return Math.round((v + (v >= 0 ? 1e-9 : -1e-9)) * f) / f; }
  function schreib(v, n, dez) { var s = rund(v, n).toFixed(n); if (/^-0(\.0+)?$/.test(s)) s = s.slice(1); return dez === "," ? s.replace(".", ",") : s; }
  function nah(a, b, tol) { return Math.abs(a - b) <= (tol || 0.0101); }

  // Ein Betragsfeld: Segment, Originalwert, neuer Wert
  function feld(seg, dez) {
    var roh = wert(seg, 0, 1), v = zahl(roh, dez);
    return v === null ? null : { seg: seg, roh: roh, alt: v, neu: null, nk: nk(roh) };
  }
  // ausRelation: Wert folgt aus unveränderten Größen (z. B. Grundpreis × Tage) und darf gleich bleiben
  function setzeFeld(f, v, dez, datei, ausRelation) {
    f.neu = rund(v, f.nk);
    var s = schreib(f.neu, f.nk, dez);
    setze(f.seg, 0, 1, s);
    datei.zaehler.betrag = (datei.zaehler.betrag || 0) + 1;
    if (ausRelation && s === f.roh) { datei.zaehler.betrag_tarifgleich = (datei.zaehler.betrag_tarifgleich || 0) + 1; return; }
    if (String(f.roh).replace(/[^0-9]/g, "").replace(/^0+/, "").length >= 4) datei.zahlOriginale.add(f.roh);
  }
  function skaliere(f, faktor, dez, datei) { setzeFeld(f, f.alt * faktor, dez, datei, false); }
  function summe(liste, k) { return liste.reduce(function (a, x) { return a + (x ? x[k] : 0); }, 0); }
  function merke(datei, name, pruef) { datei.beziehungen.push({ name: name, pruef: pruef }); }

  // ------------------------------------------------------------------ INVOIC
  function invoic(segs, von, bis, faktor, dez, datei, alt) {
    var pos = [], aktuell = null, imSummenteil = false, gruppen = [], g = null, kopf = {};
    for (var i = von; i < bis; i++) {
      var s = segs[i], q = wert(s, 0, 0);
      if (s.tag === "UNS") { imSummenteil = true; aktuell = null; continue; }
      if (!imSummenteil) {
        if (s.tag === "LIN") { aktuell = { moa: {}, rate: null }; pos.push(aktuell); continue; }
        if (!aktuell) continue;
        if (s.tag === "QTY" && (q === "47" || q === "136")) aktuell["q" + q] = { neu: zahl(wert(s, 0, 1), dez), alt: zahl(wert(alt[i], 0, 1), dez) };
        if (s.tag === "PRI") aktuell.preis = zahl(wert(s, 0, 1), dez), aktuell.basis = zahl(wert(s, 0, 4), dez) || 1;
        if (s.tag === "PCD") aktuell.pcd = zahl(wert(s, 0, 1), dez);
        if (s.tag === "TAX") aktuell.rate = wert(s, 4, 3);
        if (s.tag === "MOA") { var f = feld(s, dez); if (f) aktuell.moa[q] = f; }
      } else {
        if (s.tag === "TAX") { g = { rate: wert(s, 4, 3), moa: {} }; gruppen.push(g); continue; }
        if (s.tag === "MOA") {
          var fs = feld(s, dez); if (!fs) continue;
          if (g) g.moa[q] = fs; else kopf[q] = fs;
        }
      }
    }

    // Positionen: Positionsnettobetrag 203 aus Menge × Preis (Formel im Original erkennen)
    pos.forEach(function (p, nr) {
      var m = p.moa, f203 = m["203"];
      if (f203) {
        var kandidaten = [
          ["Menge×Preis", function (x) { return x.q47 && p.preis !== undefined ? x.q47 * p.preis / p.basis : null; }],
          ["Menge×Preis×Tage", function (x) { return x.q47 && x.q136 && p.preis !== undefined ? x.q47 * p.preis / p.basis * x.q136 : null; }],
          ["Tage×Preis", function (x) { return x.q136 && p.preis !== undefined ? x.q136 * p.preis / p.basis : null; }]
        ];
        var altW = { q47: p.q47 && p.q47.alt, q136: p.q136 && p.q136.alt };
        var neuW = { q47: p.q47 && p.q47.neu, q136: p.q136 && p.q136.neu };
        var treffer = kandidaten.find(function (k) { var v = k[1](altW); return v !== null && nah(rund(v, f203.nk), f203.alt); });
        if (treffer) {
          setzeFeld(f203, treffer[1](neuW), dez, datei, true);
          merke(datei, "Position " + (nr + 1) + ": 203 = " + treffer[0], function () { return nah(rund(treffer[1](neuW), f203.nk), f203.neu); });
        } else skaliere(f203, faktor, dez, datei);
      }
      // Gemeinderabatt: 25 = 203, Z01 = 25 × Prozentsatz
      if (m["25"]) { if (f203 && nah(m["25"].alt, f203.alt)) setzeFeld(m["25"], f203.neu, dez, datei); else skaliere(m["25"], faktor, dez, datei); }
      if (m.Z01) {
        if (m["25"] && p.pcd !== null && p.pcd !== undefined && nah(rund(m["25"].alt * p.pcd / 100, m.Z01.nk), m.Z01.alt))
          setzeFeld(m.Z01, m["25"].neu * p.pcd / 100, dez, datei);
        else skaliere(m.Z01, faktor, dez, datei);
      }
      if (m["131"]) {
        if (m.Z01 && nah(m["131"].alt, m.Z01.alt)) setzeFeld(m["131"], m.Z01.neu, dez, datei);
        else if (m.Z01 && nah(m["131"].alt, -m.Z01.alt)) setzeFeld(m["131"], -m.Z01.neu, dez, datei);
        else skaliere(m["131"], faktor, dez, datei);
      }
      Object.keys(m).forEach(function (k) { if (m[k].neu === null) skaliere(m[k], faktor, dez, datei); });
    });

    // Steuergruppen: 125 = Σ Positionen gleichen Steuersatzes, 161 = 125 × Satz
    function posSumme(rate, art) {
      var l = pos.filter(function (p) { return p.rate === rate || (rate === null && p.rate === null); });
      return {
        alt: l.reduce(function (a, p) { var m = p.moa; return a + (m["203"] ? m["203"].alt : 0) + (art === "131" && m["131"] ? m["131"].alt : 0) - (art === "Z01" && m.Z01 ? m.Z01.alt : 0); }, 0),
        neu: function () { return l.reduce(function (a, p) { var m = p.moa; return a + (m["203"] ? m["203"].neu : 0) + (art === "131" && m["131"] ? m["131"].neu : 0) - (art === "Z01" && m.Z01 ? m.Z01.neu : 0); }, 0); },
        n: l.length
      };
    }
    gruppen.forEach(function (gr) {
      var m = gr.moa, satz = zahl(gr.rate, dez);
      if (m["125"]) {
        var var_ = ["203", "131", "Z01"].map(function (a) { return [a, posSumme(gr.rate, a)]; })
          .find(function (x) { return x[1].n && nah(rund(x[1].alt, m["125"].nk), m["125"].alt, 0.0101 * x[1].n); });
        if (var_) { setzeFeld(m["125"], var_[1].neu(), dez, datei); var vv = var_; merke(datei, "125 = Σ Positionen", function () { return nah(rund(vv[1].neu(), m["125"].nk), m["125"].neu, 0.0101 * vv[1].n); }); }
        else skaliere(m["125"], faktor, dez, datei);
      }
      if (m["161"]) {
        if (m["125"] && satz !== null && nah(rund(m["125"].alt * satz / 100, m["161"].nk), m["161"].alt)) {
          setzeFeld(m["161"], m["125"].neu * satz / 100, dez, datei);
          merke(datei, "161 = 125 × Satz", function () { return nah(rund(m["125"].neu * satz / 100, m["161"].nk), m["161"].neu); });
        } else skaliere(m["161"], faktor, dez, datei);
      }
      if (m["113"]) skaliere(m["113"], faktor, dez, datei);
      if (m["115"]) {
        var b = m["113"], ok = false;
        if (b && satz !== null) {
          [satz / 100, satz / (100 + satz)].some(function (q) {
            if (nah(rund(b.alt * q, m["115"].nk), m["115"].alt)) { setzeFeld(m["115"], b.neu * q, dez, datei); ok = true; return true; }
            return false;
          });
        }
        if (!ok) skaliere(m["115"], faktor, dez, datei);
      }
      Object.keys(m).forEach(function (k) { if (m[k].neu === null) skaliere(m[k], faktor, dez, datei); });
    });

    // Kopf: 77 = Σ125 + Σ161; 113 = Σ113 (Gruppen); Z01 = Σ Z01 (Positionen); 9 = 77 − 113 [− Z01]
    function gs(k, wie) { return gruppen.reduce(function (a, gr) { return a + (gr.moa[k] ? gr.moa[k][wie] : 0); }, 0); }
    function ps(k, wie) { return pos.reduce(function (a, p) { return a + (p.moa[k] ? p.moa[k][wie] : 0); }, 0); }
    var n = Math.max(1, gruppen.length + pos.length);
    function regel(k, kandidaten) {
      var f = kopf[k]; if (!f) return;
      var t = kandidaten.find(function (c) { var v = c[1]("alt"); return v !== null && nah(rund(v, f.nk), f.alt, 0.0101 * n); });
      if (t) { setzeFeld(f, t[1]("neu"), dez, datei); merke(datei, k + " = " + t[0], function () { return nah(rund(t[1]("neu"), f.nk), f.neu, 0.0101 * n); }); }
      else skaliere(f, faktor, dez, datei);
    }
    function k_(k, w) { return kopf[k] ? kopf[k][w] : null; }
    regel("77", [["Σ125+Σ161", function (w) { return gruppen.length ? gs("125", w) + gs("161", w) : null; }],
                 ["Σ203+Σ161", function (w) { return gruppen.length ? ps("203", w) + gs("161", w) : null; }]]);
    regel("113", [["Σ113", function (w) { return gruppen.some(function (gr) { return gr.moa["113"]; }) ? gs("113", w) : null; }],
                  ["Σ113+Σ115", function (w) { return gruppen.some(function (gr) { return gr.moa["113"]; }) ? gs("113", w) + gs("115", w) : null; }]]);
    regel("Z01", [["Σ Gemeinderabatt", function (w) { return pos.some(function (p) { return p.moa.Z01; }) ? ps("Z01", w) : null; }]]);
    regel("9", [["77−113−Z01", function (w) { return k_("77", w) !== null && k_("113", w) !== null && k_("Z01", w) !== null ? k_("77", w) - k_("113", w) - k_("Z01", w) : null; }],
                ["77−113", function (w) { return k_("77", w) !== null && k_("113", w) !== null ? k_("77", w) - k_("113", w) : null; }],
                ["77−Z01", function (w) { return k_("77", w) !== null && k_("Z01", w) !== null ? k_("77", w) - k_("Z01", w) : null; }],
                ["77", function (w) { return k_("77", w); }]]);
    Object.keys(kopf).forEach(function (k) { if (kopf[k].neu === null) skaliere(kopf[k], faktor, dez, datei); });
  }

  // ------------------------------------------------------------------ REMADV / COMDIS
  function avis(segs, von, bis, faktor, dez, datei) {
    var gruppen = [], gr = null, kopf = [], summenteil = false;
    for (var i = von; i < bis; i++) {
      var s = segs[i];
      if (s.tag === "UNS") { summenteil = true; gr = null; continue; }
      if (s.tag === "DOC" && !summenteil) { gr = { moa: {} }; gruppen.push(gr); continue; }
      if (s.tag !== "MOA") continue;
      var f = feld(s, dez); if (!f) continue;
      if (summenteil || !gr) kopf.push(f); else gr.moa[wert(s, 0, 0)] = f;
    }
    gruppen.forEach(function (g2) {
      var m = g2.moa;
      if (m["9"]) skaliere(m["9"], faktor, dez, datei);
      if (m["12"]) { if (m["9"] && nah(m["12"].alt, m["9"].alt)) setzeFeld(m["12"], m["9"].neu, dez, datei); else skaliere(m["12"], faktor, dez, datei); }
      Object.keys(m).forEach(function (k) { if (m[k].neu === null) skaliere(m[k], faktor, dez, datei); });
    });
    kopf.forEach(function (f) {
      var q = wert(f.seg, 0, 0);
      var summeAlt = gruppen.reduce(function (a, g2) { return a + (g2.moa[q] ? g2.moa[q].alt : 0); }, 0);
      var anzahl = gruppen.filter(function (g2) { return g2.moa[q]; }).length;
      if (anzahl && nah(rund(summeAlt, f.nk), f.alt, 0.0101 * anzahl)) {
        var neuF = function () { return gruppen.reduce(function (a, g2) { return a + (g2.moa[q] ? g2.moa[q].neu : 0); }, 0); };
        setzeFeld(f, neuF(), dez, datei);
        merke(datei, "Summe MOA+" + q + " = Σ Dokumente", function () { return nah(rund(neuF(), f.nk), f.neu, 0.0101 * anzahl); });
      } else skaliere(f, faktor, dez, datei);
    });
  }

  // Einstieg: je Nachricht (UNH..UNT) nach Typ
  function rechne(segs, alt, faktor, dez, datei) {
    var start = -1, typ = "";
    for (var i = 0; i < segs.length; i++) {
      if (segs[i].tag === "UNH") { start = i; typ = wert(segs[i], 1, 0); }
      if (segs[i].tag === "UNT" && start >= 0) {
        if (typ === "INVOIC") invoic(segs, start, i, faktor, dez, datei, alt);
        else if (typ === "REMADV" || typ === "COMDIS") avis(segs, start, i, faktor, dez, datei);
        start = -1;
      }
    }
  }

  var api = { rechne: rechne, TYPEN: ["INVOIC", "REMADV", "COMDIS"] };
  g.EdiBetraege = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
