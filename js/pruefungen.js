// pruefungen.js – Sicherheitsnetz vor jeder Ausgabe (Anforderungen Abschnitt 5).
//   Struktur, Leck, Restscanner, Positivliste, Stimmigkeit.
// Befunde nennen NIE Werte – nur Segmentnummer, Tag, Element und Komponente.
(function (g) {
  "use strict";
  var M = g.EdiMuster || (typeof require === "function" ? require("./muster.js") : null);

  var ZAHLEN = { QTY: 1, MOA: 1, PRI: 1, DTM: 1, CNT: 1 };
  function wert(seg, el, k) { return ((seg.elemente[el] || [])[k || 0]) || ""; }
  // Segmente, deren erstes Element ein WERT ist (kein Qualifier) – dort wird nichts angezeigt
  var OHNE_QUALIFIER = { UNB: 1, UNH: 1, UNT: 1, UNZ: 1, COM: 1, UCI: 1, UCM: 1, UNA: 1, CNI: 1 };
  function befund(art, i, seg, el, k, hinweis) {
    var q = seg && !OHNE_QUALIFIER[seg.tag] ? String(wert(seg, 0, 0)).replace(/[^A-Z0-9]/g, "").slice(0, 3) : "";
    return { pruefung: art, segment: i + 1, tag: seg ? seg.tag + (q ? "+" + q : "") : "", element: el, komponente: k, hinweis: hinweis };
  }
  function dtmFormat(seg) {
    var f = wert(seg, 0, 2), w = wert(seg, 0, 1);
    if (f) return f;
    if (/^\d{8}$/.test(w)) return "102";
    if (/^\d{12}$/.test(w)) return "203";
    if (/^\d{12}[+-]\d{2}$/.test(w)) return "303";
    if (/^\d{14}[+-]\d{2}$/.test(w)) return "304";
    return "";
  }
  function ohneLeerEnde(liste) { var a = liste.slice(); while (a.length && !a[a.length - 1]) a.pop(); return a; }

  // ---------------------------------------------------------------- Struktur
  function struktur(normal, ausgabe, regeln) {
    var b = [];
    if (normal.length !== ausgabe.length) { b.push(befund("Struktur", 0, null, 0, 0, "Segmentanzahl abweichend")); return b; }
    normal.forEach(function (s, i) {
      var t = ausgabe[i];
      if (s.tag !== t.tag) { b.push(befund("Struktur", i, s, 0, 0, "Segment-Tag abweichend")); return; }
      var ea = s.elemente.map(ohneLeerEnde), eb = t.elemente.map(ohneLeerEnde);
      while (ea.length && !ea[ea.length - 1].length) ea.pop();
      while (eb.length && !eb[eb.length - 1].length) eb.pop();
      var erlaubtMehr = s.tag === "UNB"; // baueUm() setzt DE0035, falls es fehlte
      if (ea.length !== eb.length && !(erlaubtMehr && eb.length > ea.length)) {
        b.push(befund("Struktur", i, s, 0, 0, "Elementanzahl abweichend")); return;
      }
      for (var e = 0; e < ea.length; e++) {
        if (ea[e].length !== eb[e].length) { b.push(befund("Struktur", i, s, e + 1, 0, "Komponentenanzahl abweichend")); continue; }
        for (var k = 0; k < ea[e].length; k++) {
          if (!!ea[e][k] !== !!eb[e][k]) b.push(befund("Struktur", i, s, e + 1, k + 1, "Belegung (leer/gefüllt) abweichend"));
        }
      }
      if (regeln.qualifierPruefungAusnahmen.indexOf(s.tag) < 0 && wert(s, 0, 0) !== wert(t, 0, 0)) {
        b.push(befund("Struktur", i, s, 1, 1, "Qualifier abweichend"));
      }
    });
    return b;
  }

  // ---------------------------------------------------------------- Leck
  function signifikant(s) { return String(s).replace(/[^0-9]/g, "").replace(/^0+/, "").length; }

  function leck(datei, ausgabe, ausgabeText, dateiname, regeln) {
    var b = [], min = regeln.lecks.minZeichenTeilstring;
    ausgabe.forEach(function (seg, i) {
      // Bewusst unveränderte DTM (Teilangaben/Zeitspannen, unbekannte Formate) nicht als Leck werten
      if (seg.tag === "DTM" && wert(seg, 0, 0) !== "137" && regeln.datum.verschiebeFormate.indexOf(dtmFormat(seg)) < 0) return;
      seg.elemente.forEach(function (el, e) {
        el.forEach(function (w, k) {
          if (!w) return;
          if (datei.originale.has(w)) b.push(befund("Leck", i, seg, e + 1, k + 1, "Originalwert unverändert im Ergebnis"));
          else if (ZAHLEN[seg.tag] && e === 0 && k === 1 && signifikant(w) >= regeln.lecks.minStellenZahl && datei.zahlOriginale.has(w))
            b.push(befund("Leck", i, seg, e + 1, k + 1, "Original-Zahlenwert unverändert im Ergebnis"));
        });
      });
    });
    datei.originale.forEach(function (o) {
      if (o.length < min) return;
      if (ausgabeText.indexOf(o) >= 0) b.push(befund("Leck", -1, null, 0, 0, "Originalwert als Teil des Ergebnistextes gefunden"));
      if (dateiname.indexOf(o) >= 0) b.push(befund("Leck", -1, null, 0, 0, "Originalwert im Dateinamen gefunden"));
    });
    return b;
  }

  // ---------------------------------------------------------------- Restscanner
  var IBAN = /^[A-Z]{2}\d{2}[A-Z0-9]{11,30}$/;
  function restscanner(lauf, ausgabe) {
    var b = [], r = lauf.regeln, tel = lauf.fantasie.kommunikation;
    ausgabe.forEach(function (seg, i) {
      if (ZAHLEN[seg.tag]) return;
      seg.elemente.forEach(function (el, e) {
        el.forEach(function (w, k) {
          if (!w || lauf.erzeugt.has(w)) return;
          if (seg.tag === "UNT" && e === 0) return;
          if (seg.tag === "UNZ" && e === 0) return;
          if (seg.tag === "UNB" && e === 3) return; // Datum/Uhrzeit aus baueUm()
          if (r.codeSegmente.indexOf(seg.tag) >= 0) return; // Produkt-/Artikelcodes (Codelisten)
          if (seg.tag === "CAV" && r.cavCodes.indexOf(wert(seg, 0, 0)) >= 0) return; // z. B. ZH9: Code aus Codeliste der Konfigurationen
          if (seg.tag === "RFF" && k === 1 && Object.keys(r.rffBehalten).some(function (t) { return r.rffBehalten[t].indexOf(wert(seg, 0, 0)) >= 0; })) return;
          if (/\d{6,}/.test(w)) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "Ziffernfolge (≥ 6) ohne Ersetzungsregel"));
          var kat = M.klassifiziere(w, r.regelzonen);
          if (kat !== "sonstig" && kat !== "regelzone" && !(M.DUMMY[kat] && M.DUMMY[kat].test(w)))
            b.push(befund("Restscanner", i, seg, e + 1, k + 1, "Kennung (" + kat + ") ohne Dummy-Muster"));
          if (IBAN.test(w) && !/^DE\d{2}55500000\d{10}$/.test(w)) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "IBAN-Muster"));
          if (w.indexOf("@") >= 0 && !/\.example$/i.test(w)) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "E-Mail-Adresse ohne .example"));
          if (/^-?\d{1,3}[.,]\d{4,}$/.test(w)) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "Geokoordinaten-Muster (noch keine Ersetzungsregel)"));
          if (/^\d{1,5}\/\d{1,4}$/.test(w)) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "Flurstück-Muster (noch keine Ersetzungsregel)"));
          if (seg.tag === "COM" && e === 0 && k === 0) b.push(befund("Restscanner", i, seg, e + 1, k + 1, "Kommunikationswert nicht aus den Vorgaben"));
        });
      });
    });
    return b;
  }

  // ---------------------------------------------------------------- Positivliste für Text
  var WORT = /[A-Za-zÄÖÜäöüßÀ-ÿ]+/g;
  function positivliste(lauf, ausgabe) {
    var b = [], erlaubt = new Set(lauf.regeln.erlaubteWoerter), tf = lauf.regeln.textFrei;
    ausgabe.forEach(function (seg, i) {
      if (ZAHLEN[seg.tag]) return;
      // Produkt-/Geräteangaben ohne Personenbezug (z. B. PRICAT IMD, QUOTES CAV+ZV9 Hersteller-Typbezeichnung)
      if (tf.segmente.indexOf(seg.tag) >= 0 || (seg.tag === "CAV" && tf.cav.indexOf(wert(seg, 0, 0)) >= 0)) return;
      seg.elemente.forEach(function (el, e) {
        el.forEach(function (w, k) {
          if (!w || lauf.erzeugt.has(w) || lauf.regeln.regelzonen.indexOf(w) >= 0 || !/[A-Za-zÄÖÜäöüßÀ-ÿ]{3,}/.test(w)) return;
          var woerter = w.match(WORT) || [];
          var ok = woerter.every(function (t) { return (t.length <= 3 && t === t.toUpperCase()) || erlaubt.has(t); });
          if (!ok) b.push(befund("Positivliste", i, seg, e + 1, k + 1, "Text nicht aus erlaubter Quelle (ggf. in regeln.js › erlaubteWoerter aufnehmen)"));
        });
      });
    });
    return b;
  }

  // ---------------------------------------------------------------- Stimmigkeit
  function stimmigkeit(datei) {
    var b = [];
    (datei.beziehungen || []).forEach(function (bz) {
      var ok = false; try { ok = bz.pruef(); } catch (e) { ok = false; }
      if (!ok) b.push(befund("Stimmigkeit", -1, null, 0, 0, "Rechenbeziehung verletzt: " + bz.name));
    });
    datei.mengenGruppen.forEach(function (gr) {
      var neu = gr.liste.map(function (e) { return Number(String(e.neu).replace(",", ".")); });
      gr.liste.forEach(function (e, k) {
        if (!isFinite(neu[k])) b.push(befund("Stimmigkeit", -1, e.seg, 1, 2, "Wert nicht endlich"));
        if (e.z.v === 0 && neu[k] !== 0) b.push(befund("Stimmigkeit", -1, e.seg, 1, 2, "Nullwert verändert"));
        if (e.z.v !== 0 && neu[k] === 0) b.push(befund("Stimmigkeit", -1, e.seg, 1, 2, "Wert zu Null geworden"));
        if ((e.z.v < 0) !== (neu[k] < 0) && e.z.v !== 0) b.push(befund("Stimmigkeit", -1, e.seg, 1, 2, "Vorzeichen gekippt"));
      });
      if (gr.steigend) for (var k = 1; k < neu.length; k++) {
        if (neu[k] < neu[k - 1]) { b.push(befund("Stimmigkeit", -1, gr.liste[k].seg, 1, 2, "Zählerstand kleiner als früherer Stand")); break; }
      }
    });
    return b;
  }

  function alle(a) {
    var r = a.lauf.regeln;
    var teile = {
      Struktur: struktur(a.normal, a.ausgabe, r),
      Leck: leck(a.datei, a.ausgabe, a.ausgabeText, a.dateiname, r),
      Restscanner: restscanner(a.lauf, a.ausgabe),
      Positivliste: positivliste(a.lauf, a.ausgabe),
      Stimmigkeit: stimmigkeit(a.datei)
    };
    var befunde = [], uebersicht = {};
    Object.keys(teile).forEach(function (k) { uebersicht[k] = teile[k].length ? "Befund" : "OK"; befunde = befunde.concat(teile[k]); });
    return { ok: !befunde.length, befunde: befunde, uebersicht: uebersicht };
  }

  var api = { alle: alle, struktur: struktur, leck: leck, restscanner: restscanner, positivliste: positivliste, stimmigkeit: stimmigkeit };
  g.EdiPruefungen = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
