// kern.js – Verarbeitung einer EDIFACT-Datei: Ersetzen, Umbau, Prüfungen.
//
// Ablauf je Datei (Anforderungen v0.9):
//   1. Hülle (Mail/AS4) entfernen, zerlegen (umbau.js), Typ-Freigabe prüfen
//   2. Namen, Adressen, Kommunikation, Bank, Freitext (NAD, CTA, COM, FII, FTX)
//   3. Kennungen (UNB, NAD, LOC, RFF, IDE, UCI, UCM) – Ersetzen nach Wert
//   4. Eingebettete Kennungen (Teilstrings, z. B. MeLo in Konfig-ID)
//   5. Datumsversatz relativ zum Nachrichtendatum
//   6. Mengen (Faktor + Rauschen, Differenzen bei steigenden Reihen, synthetische lange Reihen)
//   7. baueUm() aus umbau.js: Referenzen, Zeitstempel, Testkennzeichen, Zähler
//   8. Prüfungen (pruefungen.js); bei Fehlschlag neuer Versuch mit neuem Zufall
//
// Sicherheit: Originalwerte, Faktor, Rauschen und Datumsversatz werden nie
// protokolliert, angezeigt oder in Fehlermeldungen übernommen. Meldungen nennen
// nur Segmentnummer, Tag und Position.
(function (g) {
  "use strict";
  var req = typeof require === "function" ? require : null;
  var U = g.EdiUmbau || (req && req("./umbau.js"));
  var Z = g.EdiZufall || (req && req("./zufall.js"));
  var M = g.EdiMuster || (req && req("./muster.js"));
  var P = g.EdiPruefungen || (req && req("./pruefungen.js"));
  var B = g.EdiBetraege || (req && req("./betraege.js"));

  var ID_KATEGORIEN = { malo: 1, melo: 1, lok: 1, mp: 1, eic: 1, zaehler: 1, iban: 1, code: 1 };
  var EPOCHE = Date.UTC(2000, 0, 1);

  // ---------------------------------------------------------------- Lauf
  function neuerLauf(fantasie, regeln, optionen) {
    if (!fantasie || !regeln) throw new Error("Fantasiedaten oder Regeln fehlen");
    return {
      fantasie: fantasie, regeln: regeln, optionen: optionen || {},
      ids: new Map(),        // Original -> Ersatz (Kennungen, Referenzen)
      idKat: new Map(),      // Original -> Kategorie
      personen: new Map(),   // Schlüssel -> Person
      firmen: new Map(),     // Schlüssel -> Firma
      mpFirma: new Map(),    // Original-MP-Code -> Firma
      adressen: new Map(),   // Schlüssel -> Adresse
      coms: new Map(),       // Original-Kommunikationswert -> Ersatz
      erzeugt: new Set(),    // alle erzeugten Werte (Positivliste/Restscanner)
      vergebeneMails: new Set(),
      letzteRef: 0
    };
  }

  // Referenzuhr: eindeutige DAR im ganzen Lauf, ohne Wartezeit.
  function naechsterZeitpunkt(lauf, segmente, jetzt) {
    var now = (jetzt ? jetzt.getTime() : Date.now()) - EPOCHE;
    var basis = Math.max(now, lauf.letzteRef + 1);
    var anzahl = segmente.filter(function (s) { return s.tag === "UNH"; }).length || 1;
    lauf.letzteRef = basis + anzahl - 1;
    return new Date(basis + EPOCHE);
  }

  // ---------------------------------------------------------------- Kodierung
  function zeichensatzAus(text) {
    var m = /UNB\+(UNO[A-Z])/.exec(text.slice(0, 400));
    return m ? m[1] : "";
  }

  // Exakte ISO-8859-1-Dekodierung Byte -> Zeichen (U+0000..U+00FF). TextDecoder("iso-8859-1")
  // liest nach WHATWG-Standard Windows-1252 (0x80 -> €) und ist deshalb NICHT umkehrbar (Audit A1).
  function latin1(bytes) {
    var teile = [];
    for (var i = 0; i < bytes.length; i += 8192)
      teile.push(String.fromCharCode.apply(null, Array.prototype.slice.call(bytes.subarray(i, i + 8192))));
    return teile.join("");
  }

  function dekodiere(bytes) {
    var latin = latin1(bytes);
    var zs = zeichensatzAus(latin);
    if (zs === "UNOW" || zs === "UNOY") {
      try { return { text: new TextDecoder("utf-8", { fatal: true }).decode(bytes), kodierung: "utf-8", zeichensatz: zs }; }
      catch (e) { /* fällt auf Latin-1 zurück */ }
    }
    return { text: latin, kodierung: "iso-8859-1", zeichensatz: zs };
  }

  function kodiere(text, kodierung) {
    if (kodierung === "utf-8") return new TextEncoder().encode(text);
    var out = new Uint8Array(text.length);
    for (var i = 0; i < text.length; i++) {
      var c = text.charCodeAt(i);
      if (c > 255) throw new Fehler("Zeichen außerhalb ISO-8859-1 im Ergebnis – Datei nicht ausgegeben");
      out[i] = c;
    }
    return out;
  }

  // ---------------------------------------------------------------- Hülle
  function entferneHuelle(text, warn) {
    var t = String(text);
    var start = t.search(/UNA[\s\S]{6}\s*UNB\+|UNB\+/);
    if (start < 0) return null;
    if (t.slice(0, start).trim()) warn.push("Vorspann vor UNA/UNB entfernt (z. B. Mail-/AS4-Rahmen)");
    t = t.slice(start);
    var ende = t.lastIndexOf("UNZ+");
    if (ende >= 0) {
      var schluss = t.indexOf("'", ende);
      if (schluss >= 0) {
        if (t.slice(schluss + 1).trim()) warn.push("Nachspann nach UNZ entfernt");
        t = t.slice(0, schluss + 1);
      }
    }
    return t;
  }

  // ---------------------------------------------------------------- Helfer
  function wert(seg, el, komp) { return ((seg.elemente[el] || [])[komp || 0]) || ""; }
  function setze(seg, el, komp, w) {
    while (seg.elemente.length <= el) seg.elemente.push([]);
    var e = seg.elemente[el];
    while (e.length <= komp) e.push("");
    e[komp] = String(w);
  }
  function kopie(segs) { return segs.map(function (s) { return { tag: s.tag, elemente: s.elemente.map(function (e) { return e.slice(); }) }; }); }

  function zaehle(datei, kat) { datei.zaehler[kat] = (datei.zaehler[kat] || 0) + 1; }
  function merkeOriginal(datei, w) { if (w && String(w).length >= datei.minText) datei.originale.add(String(w)); }

  function kurzname(firma) {
    var s = String(firma).replace(/\b(GmbH & Co\. KG|GmbH|AG|KG|OHG|UG|eG|e\.K\.)\b/g, "").trim().toLowerCase();
    s = s.replace(/[^a-z0-9 -]/g, "").trim().replace(/\s+/g, "-");
    return s || "firma";
  }
  function mailteil(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""); }

  // ---------------------------------------------------------------- Pseudonyme
  function person(lauf, schluessel) {
    if (lauf.personen.has(schluessel)) return lauf.personen.get(schluessel);
    var n = lauf.fantasie.namen, w = Z.ganz(0, 1) === 0;
    var p = {
      vorname: Z.waehle(w ? n.vornamen_weiblich : n.vornamen_maennlich),
      nachname: Z.waehle(n.nachnamen),
      titel: Z.waehle(n.titel.filter(function (t) { return t; }).concat(["Dr."])),
      ort: Z.waehle(lauf.fantasie.adressen).ort
    };
    lauf.personen.set(schluessel, p);
    ["vorname", "nachname", "titel"].forEach(function (k) { lauf.erzeugt.add(p[k]); });
    lauf.erzeugt.add(p.vorname + " " + p.nachname);
    return p;
  }

  function firma(lauf, schluessel) {
    if (lauf.firmen.has(schluessel)) return lauf.firmen.get(schluessel);
    var f = { name: Z.waehle(lauf.fantasie.namen.firmen) };
    f.kurz = kurzname(f.name);
    lauf.firmen.set(schluessel, f);
    lauf.erzeugt.add(f.name);
    return f;
  }

  function adresse(lauf, schluessel) {
    if (lauf.adressen.has(schluessel)) return lauf.adressen.get(schluessel);
    var a = Z.waehle(lauf.fantasie.adressen);
    lauf.adressen.set(schluessel, a);
    ["strasse", "hausnummer", "zusatz", "plz", "ort", "ortsteil"].forEach(function (k) { if (a[k]) lauf.erzeugt.add(a[k]); });
    return a;
  }

  function idErsatz(lauf, datei, orig, kat) {
    var o = String(orig);
    if (!o) return o;
    if (lauf.ids.has(o)) { zaehle(datei, lauf.idKat.get(o)); return lauf.ids.get(o); }
    var neu, versuch = 0;
    do {
      switch (kat) {
        case "malo": neu = M.malo(); break;
        case "melo": neu = M.melo(datei.letztePlz); break;
        case "lok": neu = M.lokId(o); break;
        case "mp": neu = M.mpCode(o, !!lauf.optionen.mpPruefziffer || !!lauf.regeln.mpPruefziffer); break;
        case "eic": neu = M.eic(o); break;
        case "zaehler": neu = M.zaehler(o); break;
        case "iban": neu = M.iban(); break;
        case "code": neu = M.codeErsatz(o); break;
        default: neu = M.gleicheForm(o);
      }
    } while ((lauf.erzeugt.has(neu) || neu === o) && ++versuch < 50);
    lauf.ids.set(o, neu); lauf.idKat.set(o, kat);
    lauf.erzeugt.add(neu);
    merkeOriginal(datei, o);
    zaehle(datei, kat);
    return neu;
  }

  function kennungErsatz(lauf, datei, orig) {
    var kat = M.klassifiziere(orig, lauf.regeln.regelzonen);
    if (kat === "regelzone") return orig;
    if (kat === "sonstig") kat = "referenz";
    return idErsatz(lauf, datei, orig, kat);
  }

  // ---------------------------------------------------------------- Schritt 2: Personen & Co.
  function istTitel(s) { return /^(dr|prof|dipl|mag)\b/i.test(String(s).trim()); }

  function bearbeiteNad(lauf, datei, seg, kontext) {
    var qual = wert(seg, 0, 0);
    var mp = wert(seg, 1, 0);
    kontext.person = null; kontext.firma = null;
    if (mp) kontext.firma = (function () {
      if (!lauf.mpFirma.has(mp)) lauf.mpFirma.set(mp, firma(lauf, "mp|" + mp));
      return lauf.mpFirma.get(mp);
    })();

    // C058 – unstrukturierte Name-/Adresszeilen
    (seg.elemente[2] || []).forEach(function (w, k) {
      if (w) { merkeOriginal(datei, w); setze(seg, 2, k, "Zusatzzeile"); lauf.erzeugt.add("Zusatzzeile"); zaehle(datei, "name"); }
    });

    // C080 – Name; Komponente 5 = Namensform (Z01 Person, Z02 Firma)
    var c080 = seg.elemente[3] || [];
    var namen = c080.slice(0, 5);
    if (namen.some(function (w) { return w; })) {
      var form = c080[5] || "";
      var istFirma = form === "Z02" || (form !== "Z01" && (!!mp || qual === "MS" || qual === "MR" || !namen[1]));
      var schluessel = namen.join("|").toLowerCase();
      namen.forEach(function (w) { merkeOriginal(datei, w); });
      if (istFirma) {
        var f = mp && kontext.firma ? kontext.firma : firma(lauf, "n|" + schluessel);
        kontext.firma = f;
        namen.forEach(function (w, k) { if (w) setze(seg, 3, k, k === 0 ? f.name : "Zusatz"); });
        lauf.erzeugt.add("Zusatz");
      } else {
        var p = person(lauf, "n|" + schluessel);
        kontext.person = p;
        namen.forEach(function (w, k) {
          if (!w) return;
          var neu = k === 0 ? p.nachname : k === 1 ? p.vorname : (istTitel(w) ? p.titel : "Zusatz");
          setze(seg, 3, k, neu);
        });
        lauf.erzeugt.add("Zusatz");
      }
      zaehle(datei, "name");
    }

    // C059 Straße, 3164 Ort, C819 Ortsteil/Region, 3251 PLZ (Land bleibt)
    var c059 = seg.elemente[4] || [], ort = wert(seg, 5, 0), plz = wert(seg, 7, 0);
    var hatAdresse = c059.some(function (w) { return w; }) || ort || plz;
    if (hatAdresse) {
      var aSchl = [c059.join(":"), ort, plz].join("|").toLowerCase();
      var a = adresse(lauf, aSchl);
      c059.forEach(function (w, k) {
        if (!w) return;
        merkeOriginal(datei, w);
        var neu;
        if (/^\d+$/.test(w)) neu = a.hausnummer;
        else if (/^\d+\s*[a-zA-Z]{1,2}$/.test(w)) neu = a.hausnummer + (a.zusatz || "a");
        else if (/^[a-zA-Z]{1,3}$/.test(w)) neu = a.zusatz || "a";
        else if (/\d/.test(w)) neu = a.strasse + " " + a.hausnummer;
        else neu = a.strasse;
        setze(seg, 4, k, neu); lauf.erzeugt.add(neu);
      });
      if (ort) { merkeOriginal(datei, ort); setze(seg, 5, 0, a.ort); }
      (seg.elemente[6] || []).forEach(function (w, k) {
        if (w && /[A-Za-zÄÖÜäöüß]/.test(w)) { merkeOriginal(datei, w); var t = a.ortsteil || a.ort; setze(seg, 6, k, t); lauf.erzeugt.add(t); }
      });
      if (plz) { merkeOriginal(datei, plz); setze(seg, 7, 0, a.plz); datei.letztePlz = a.plz; }
      zaehle(datei, "adresse");
    }
  }

  function bearbeiteCta(lauf, datei, seg, kontext) {
    var c056 = seg.elemente[1] || [];
    if (c056[0]) { merkeOriginal(datei, c056[0]); setze(seg, 1, 0, "Fachabteilung"); lauf.erzeugt.add("Fachabteilung"); }
    if (c056[1]) {
      merkeOriginal(datei, c056[1]);
      var p = person(lauf, "c|" + c056[1].toLowerCase());
      kontext.person = p; kontext.ansprechpartner = true;
      setze(seg, 1, 1, p.vorname + " " + p.nachname);
      zaehle(datei, "name");
    }
  }

  function rufnummer(original, eintrag) {
    var o = String(original).trim(), v = eintrag.vorwahl, n = eintrag.rufnummer;
    var trenner = /\//.test(o) ? "/" : /-/.test(o) ? "-" : / /.test(o) ? " " : "";
    if (/^\+49/.test(o)) return "+49" + (trenner ? " " : "") + v + (trenner || "") + n;
    if (/^0049/.test(o)) return "0049" + (trenner ? " " : "") + v + (trenner || "") + n;
    return "0" + v + trenner + n;
  }

  function bearbeiteCom(lauf, datei, seg, kontext) {
    var w = wert(seg, 0, 0), art = wert(seg, 0, 1);
    if (!w) return;
    var neu;
    if (lauf.coms.has(w)) neu = lauf.coms.get(w);
    else {
      var typ = lauf.regeln.comArten[art] || (w.indexOf("@") >= 0 ? "email" : /\d{5,}/.test(w) ? "telefon" : "");
      var k = lauf.fantasie.kommunikation;
      if (typ === "telefon" || typ === "fax" || typ === "mobil") {
        neu = rufnummer(w, Z.waehle(k[typ]));
      } else if (typ === "email") {
        var lokal = w.split("@")[0].toLowerCase();
        var funktion = (k.email.funktionspostfach_erlaubte_lokale_teile || []).indexOf(lokal) >= 0;
        var basis;
        if (funktion && kontext.firma) basis = lokal + "@" + kontext.firma.kurz + ".example";
        else if (kontext.person && kontext.ansprechpartner && kontext.firma)
          basis = mailteil(kontext.person.vorname) + "." + mailteil(kontext.person.nachname) + "@" + kontext.firma.kurz + ".example";
        else if (kontext.person)
          basis = mailteil(kontext.person.vorname) + "." + mailteil(kontext.person.nachname) + "@" + mailteil(kontext.person.ort) + ".example";
        else if (kontext.firma) basis = "kontakt@" + kontext.firma.kurz + ".example";
        else { basis = "kontakt@beispiel.example"; datei.warnungen.push("COM ohne Personen-/Firmenbezug: Platzhalter-E-Mail verwendet"); }
        neu = basis;
        var nr = 2;
        while (lauf.vergebeneMails.has(neu) && !funktion && basis !== "kontakt@beispiel.example") {
          var teile = basis.split("@"); neu = teile[0] + nr + "@" + teile[1]; nr++;
        }
        lauf.vergebeneMails.add(neu);
      } else if (typ === "internet") {
        neu = "https://www." + (kontext.firma ? kontext.firma.kurz : "beispiel") + ".example";
      } else {
        neu = "kontakt@beispiel.example";
        datei.warnungen.push("Segment " + datei.segNr + " COM: unbekannte Kommunikationsart, Platzhalter verwendet");
      }
      lauf.coms.set(w, neu);
    }
    merkeOriginal(datei, w);
    setze(seg, 0, 0, neu); lauf.erzeugt.add(neu);
    zaehle(datei, "kommunikation");
  }

  function bearbeiteFii(lauf, datei, seg) {
    var c078 = seg.elemente[1] || [], c088 = seg.elemente[2] || [];
    if (c078[0]) setze(seg, 1, 0, idErsatz(lauf, datei, c078[0], "iban"));
    if (c078[1]) {
      merkeOriginal(datei, c078[1]);
      var p = person(lauf, "k|" + c078[1].toLowerCase());
      setze(seg, 1, 1, p.vorname + " " + p.nachname);
    }
    c088.forEach(function (w, k) {
      if (!w) return;
      merkeOriginal(datei, w);
      var neu = k === 0 && /^[A-Z0-9]{8}([A-Z0-9]{3})?$/.test(w) ? M.bic(w) : "Beispielbank";
      setze(seg, 2, k, neu); lauf.erzeugt.add(neu);
    });
    zaehle(datei, "bank");
  }

  function bearbeiteFtx(lauf, datei, seg) {
    (seg.elemente[3] || []).forEach(function (w, k) {
      if (w) { merkeOriginal(datei, w); setze(seg, 3, k, "Platzhaltertext"); }
    });
    lauf.erzeugt.add("Platzhaltertext");
    zaehle(datei, "freitext");
  }

  // ---------------------------------------------------------------- Schritt 3: Kennungen
  function bearbeiteKennungen(lauf, datei, seg) {
    var t = seg.tag;
    if (t === "UNB") {
      [1, 2].forEach(function (el) { var w = wert(seg, el, 0); if (w) setze(seg, el, 0, kennungErsatz(lauf, datei, w)); });
      var s005 = wert(seg, 5, 0);
      if (s005) setze(seg, 5, 0, idErsatz(lauf, datei, s005, "referenz"));
    } else if (t === "NAD") {
      var id = wert(seg, 1, 0);
      if (id) setze(seg, 1, 0, kennungErsatz(lauf, datei, id));
    } else if (t === "LOC") {
      if (lauf.regeln.locCode.indexOf(wert(seg, 0, 0)) >= 0) {
        // LOC+237 Bilanzkreis (an/von): C517 und C519 wie CCI-Bilanzkreis
        [1, 2].forEach(function (el) {
          var b = wert(seg, el, 0);
          if (b) setze(seg, el, 0, idErsatz(lauf, datei, b, M.klassifiziere(b, lauf.regeln.regelzonen) === "eic" ? "eic" : "code"));
        });
        return;
      }
      var l = wert(seg, 1, 0);
      // In LOC gilt jede 11-stellige Kennung mit Buchstaben am Anfang als SR/TR/NeLo u. ä.
      if (l) setze(seg, 1, 0, /^[A-Z][A-Z0-9]{10}$/.test(l) ? idErsatz(lauf, datei, l, "lok") : kennungErsatz(lauf, datei, l));
    } else if (t === "RFF") {
      var q = wert(seg, 0, 0), r = wert(seg, 0, 1);
      var rb = lauf.regeln.rffBehalten, rr = (lauf.regeln.rffRufnummer[datei.typ] || {})[q];
      if (!r || (rb["*"] || []).indexOf(q) >= 0 || ((datei.typ && rb[datei.typ]) || []).indexOf(q) >= 0) return;
      if (rr) {
        // z. B. PARTIN RFF+Z25 (Faxnummer): Drama Number wie bei COM
        if (!lauf.coms.has(r)) lauf.coms.set(r, rufnummer(r, Z.waehle(lauf.fantasie.kommunikation[rr])));
        merkeOriginal(datei, r); setze(seg, 0, 1, lauf.coms.get(r)); lauf.erzeugt.add(lauf.coms.get(r)); zaehle(datei, "kommunikation");
        return;
      }
      setze(seg, 0, 1, istZaehlerRff(lauf, datei, q) ? idErsatz(lauf, datei, r, "zaehler") : kennungErsatz(lauf, datei, r));
    } else if (t === "CAV" && lauf.regeln.cavZaehler.indexOf(wert(seg, 0, 0)) >= 0) {
      // CAV+Z30: Identifikation / Nummer des Gerätes in C889 Komponente 4 (DE7110)
      var g = wert(seg, 0, 3);
      if (g) setze(seg, 0, 3, idErsatz(lauf, datei, g, "zaehler"));
    } else if (t === "CAV" && lauf.regeln.cavMarktpartner.indexOf(wert(seg, 0, 0)) >= 0) {
      // CAV+Z88/Z89/Z90/Z91/ZB4/ZF0 (NB, LF, ÜNB, MSB, MSB alt, gMSB): MP-ID in C889 Komponente 2 (DE1131)
      var mpid = wert(seg, 0, 1);
      if (mpid) setze(seg, 0, 1, kennungErsatz(lauf, datei, mpid));
    } else if (t === "CAV" && lauf.regeln.cavGleicheForm.indexOf(wert(seg, 0, 0)) >= 0) {
      // z. B. CAV+ZV4 (Wertedetails zum Produkt): Merkmalswert in C889 Komponente 4/5 (DE7110)
      // Ziffern -> Zufallsziffern, Buchstaben -> Zufallsbuchstaben, alle anderen Zeichen (z. B. "-") bleiben
      [3, 4].forEach(function (k) {
        var v = wert(seg, 0, k);
        if (v) setze(seg, 0, k, idErsatz(lauf, datei, v, "referenz"));
      });
    } else if (lauf.regeln.referenzSegmente[t]) {
      // DOC (Dokumentnummer), CNI/EQD (Vorgangsnummer), GIN (Herstellernummer): Fantasie-Referenz gleicher Form
      var pos = lauf.regeln.referenzSegmente[t], rv = wert(seg, pos[0], pos[1]);
      if (rv) setze(seg, pos[0], pos[1], idErsatz(lauf, datei, rv, "referenz"));
    } else if (t === "IDE" && wert(seg, 0, 0) !== "24") {
      var v = wert(seg, 1, 0);
      if (v) setze(seg, 1, 0, kennungErsatz(lauf, datei, v));
    } else if (t === "UCI") {
      var ref = wert(seg, 0, 0);
      if (ref) setze(seg, 0, 0, idErsatz(lauf, datei, ref, "referenz"));
      [1, 2].forEach(function (el) { var w = wert(seg, el, 0); if (w) setze(seg, el, 0, kennungErsatz(lauf, datei, w)); });
    } else if (t === "CCI" && Object.prototype.hasOwnProperty.call(lauf.regeln.cciErsetzen, wert(seg, 0, 0))) {
      // Bilanzkreise, Bilanzierungsgebiet, Klimazone/Temperaturmessstelle, Definitionscodes (docs/CCI_ANALYSE.md)
      // Wert steht in C240 Komponente 1 (DE7037)
      var c = wert(seg, 2, 0), art = lauf.regeln.cciErsetzen[wert(seg, 0, 0)];
      if (c) {
        var kat = M.klassifiziere(c, lauf.regeln.regelzonen) === "eic" ? "eic" : art === "code" ? "code" : "referenz";
        setze(seg, 2, 0, idErsatz(lauf, datei, c, kat));
      }
    } else if (t === "UCM") {
      var m = wert(seg, 0, 0);
      if (m) setze(seg, 0, 0, idErsatz(lauf, datei, m, "referenz"));
    }
  }

  var ZAHLEN_SEGMENTE = { QTY: 1, MOA: 1, PRI: 1, DTM: 1, CNT: 1 };

  // RFF-Qualifier für Gerätenummern: allgemein und je Nachrichtentyp (regeln.js › rffZaehler)
  function istZaehlerRff(lauf, datei, q) {
    var r = lauf.regeln.rffZaehler;
    return (r["*"] || []).indexOf(q) >= 0 || ((datei.typ && r[datei.typ]) || []).indexOf(q) >= 0;
  }

  // Schritt 4: eingebettete Kennungen als Teilstring ersetzen
  function ersetzeEingebettet(lauf, datei, segmente) {
    var min = lauf.regeln.lecks.minZeichenTeilstring;
    var liste = [];
    lauf.ids.forEach(function (neu, orig) {
      var kat = lauf.idKat.get(orig);
      if (ID_KATEGORIEN[kat] && orig.length >= (kat === "zaehler" ? Math.min(min, 6) : min)) liste.push([orig, neu]);
    });
    if (!liste.length) return;
    liste.sort(function (a, b) { return b[0].length - a[0].length; });
    segmente.forEach(function (seg) {
      if (ZAHLEN_SEGMENTE[seg.tag]) return;
      seg.elemente.forEach(function (el, e) {
        el.forEach(function (w, k) {
          if (!w || lauf.erzeugt.has(w)) return;
          var neu = w;
          liste.forEach(function (p) { if (neu !== p[0] && neu.indexOf(p[0]) >= 0) neu = neu.split(p[0]).join(p[1]); });
          if (neu !== w) { merkeOriginal(datei, w); el[k] = neu; lauf.erzeugt.add(neu); zaehle(datei, "eingebettet"); }
        });
      });
    });
  }

  // ---------------------------------------------------------------- Schritt 5: Datum
  var TAG = 86400000;
  function tagNr(y, m, d) { return Math.floor(Date.UTC(y, m - 1, d) / TAG); }
  function ausTagNr(n) { var d = new Date(n * TAG); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
  function p2(n) { return String(n).padStart(2, "0"); }
  function ymd(n) { var a = ausTagNr(n); return a[0] + p2(a[1]) + p2(a[2]); }

  // Zerlegt einen DTM-Wert in verschiebbare Tagesteile; liefert null bei unbekanntem Format.
  function datumTeile(w, fmt) {
    var m;
    if (fmt === "102" && (m = /^(\d{4})(\d{2})(\d{2})$/.exec(w))) return [{ n: tagNr(+m[1], +m[2], +m[3]), rest: "" }];
    if ((fmt === "203" || fmt === "303" || fmt === "304") && (m = /^(\d{4})(\d{2})(\d{2})(\d{4}.*)$/.exec(w))) return [{ n: tagNr(+m[1], +m[2], +m[3]), rest: m[4] }];
    if (fmt === "717" && (m = /^(\d{4})(\d{2})(\d{2})-(\d{4})(\d{2})(\d{2})$/.exec(w)))
      return [{ n: tagNr(+m[1], +m[2], +m[3]), rest: "" }, { n: tagNr(+m[4], +m[5], +m[6]), rest: "" }];
    if (fmt === "719" && (m = /^(\d{4})(\d{2})(\d{2})(\d{4})-(\d{4})(\d{2})(\d{2})(\d{4})$/.exec(w)))
      return [{ n: tagNr(+m[1], +m[2], +m[3]), rest: m[4] }, { n: tagNr(+m[5], +m[6], +m[7]), rest: m[8] }];
    if (fmt === "610" && (m = /^(\d{4})(\d{2})$/.exec(w))) return [{ n: tagNr(+m[1], +m[2], 15), rest: "", nurMonat: true }];
    if (fmt === "602" && (m = /^(\d{4})$/.exec(w))) return [{ n: tagNr(+m[1], 7, 1), rest: "", nurJahr: true }];
    return null;
  }
  function datumBauen(teile, fmt) {
    var s = teile.map(function (t) {
      var x = ymd(t.n);
      if (t.nurJahr) return x.slice(0, 4);
      if (t.nurMonat) return x.slice(0, 6);
      return x + t.rest;
    });
    return s.join("-");
  }
  function formatVon(seg) {
    var f = wert(seg, 0, 2), w = wert(seg, 0, 1);
    if (f) return f;
    if (/^\d{8}$/.test(w)) return "102";
    if (/^\d{12}$/.test(w)) return "203";
    if (/^\d{12}[+-]\d{2}$/.test(w)) return "303";
    if (/^\d{14}[+-]\d{2}$/.test(w)) return "304";
    return "";
  }

  function nachrichtenTag(segmente) {
    for (var i = 0; i < segmente.length; i++) {
      var s = segmente[i];
      if (s.tag === "DTM" && wert(s, 0, 0) === "137") {
        var t = datumTeile(wert(s, 0, 1), formatVon(s));
        if (t) return t[0].n;
      }
    }
    var unb = segmente.find(function (s) { return s.tag === "UNB"; });
    var d = unb ? wert(unb, 3, 0) : "";
    var m = /^(\d{2})(\d{2})(\d{2})$/.exec(d);
    return m ? tagNr(2000 + +m[1], +m[2], +m[3]) : null;
  }

  function verschiebeDaten(lauf, datei, segmente, neuesDatum) {
    var alt = nachrichtenTag(segmente);
    var neu = Math.floor(Date.UTC(neuesDatum.getUTCFullYear(), neuesDatum.getUTCMonth(), neuesDatum.getUTCDate()) / TAG);
    var versatz;
    if (alt === null) { versatz = -Z.ganz(30, 400); datei.warnungen.push("Kein Nachrichtendatum gefunden: freier Datumsversatz verwendet"); }
    else versatz = neu - alt;
    if (versatz === 0) throw new Fehler("Nachricht vom heutigen Tag: Datumswerte würden kaum verändert. Bitte frühestens morgen verarbeiten.");

    var ziele = [];
    segmente.forEach(function (seg, i) {
      if (seg.tag !== "DTM" || wert(seg, 0, 0) === "137") return;
      var w = wert(seg, 0, 1), fmt = formatVon(seg), d = lauf.regeln.datum;
      if (!w) return;
      // Regel nach Formatcode (docs/DTM_ANALYSE.md): nur vollständige Daten werden verschoben
      if (d.behalteFormate.indexOf(fmt) >= 0) { zaehle(datei, "datum_behalten"); return; }
      var teile = d.verschiebeFormate.indexOf(fmt) >= 0 ? datumTeile(w, fmt) : null;
      if (!teile) { datei.warnungen.push("Segment " + (i + 1) + " DTM+" + String(wert(seg, 0, 0)).replace(/[^A-Z0-9]/g, "").slice(0, 3) + ": unbekanntes Datumsformat, Wert unverändert"); datei.unverschoben++; return; }
      ziele.push({ seg: seg, w: w, fmt: fmt, teile: teile });
    });
    if (!ziele.length) return;

    // Zusatzzufall 0..max Tage; nur so groß, dass kein Datum die Seite des Nachrichtendatums wechselt.
    var zusatz = Z.ganz(0, lauf.regeln.datum.zufallMaxTage);
    if (alt !== null) {
      ziele.forEach(function (z) {
        z.teile.forEach(function (t) {
          var abstand = t.n - alt;
          if (abstand <= 0 && abstand + zusatz > (abstand < 0 ? -1 : 0)) zusatz = Math.max(0, -abstand - 1);
          if (abstand === 0) zusatz = 0;
        });
      });
    }
    var gesamt = versatz + zusatz;
    if (gesamt === 0) throw new Fehler("Nachricht vom heutigen Tag: Datumswerte würden unverändert bleiben. Bitte frühestens morgen verarbeiten.");
    ziele.forEach(function (z) {
      merkeOriginal(datei, z.w);
      z.teile.forEach(function (t) { t.n += gesamt; });
      setze(z.seg, 0, 1, datumBauen(z.teile, z.fmt));
      zaehle(datei, "datum");
    });
  }

  // ---------------------------------------------------------------- Schritt 6: Mengen
  function zahlLesen(w, dez) {
    var s = String(w);
    var re = dez === "," ? /^-?\d+(,\d+)?$/ : /^-?\d+(\.\d+)?$/;
    if (!re.test(s)) return null;
    if (s.replace(/[^0-9]/g, "").length > 15) throw new Fehler("Zahlenwert mit mehr als 15 Stellen – nicht sicher umrechenbar");
    var nk = s.indexOf(dez) >= 0 ? s.length - s.indexOf(dez) - 1 : 0;
    return { v: Number(s.replace(",", ".")), nk: nk, neg: s[0] === "-" };
  }
  function zahlSchreiben(v, nk, dez) {
    var s = v.toFixed(nk);
    if (/^-0(\.0+)?$/.test(s)) s = s.slice(1);
    return dez === "," ? s.replace(".", ",") : s;
  }
  function signifikant(s) { return String(s).replace(/[^0-9]/g, "").replace(/^0+/, "").length; }

  function rechneMengen(lauf, datei, segmente, dez) {
    var r = lauf.regeln.mengen;
    var faktor = Z.zahl(r.faktorMin, r.faktorMax);
    var gruppen = new Map(), unh = 0, typ = "", kontext = 0;
    segmente.forEach(function (seg) {
      if (seg.tag === "UNH") { unh++; typ = wert(seg, 1, 0); kontext = 0; }
      // Kontextgrenzen: eine Reihe gehört zu einer Position/Lokation/Sequenz (z. B. MSCONS LIN/PIA je OBIS)
      if (r.kontextSegmente.indexOf(seg.tag) >= 0) kontext++;
      if (r.segmente.indexOf(seg.tag) < 0) return;
      if (seg.tag === "MOA" && B.TYPEN.indexOf(typ) >= 0) return; // Beträge: betraege.js
      if (((r.behalten[seg.tag] || [])).indexOf(wert(seg, 0, 0)) >= 0) { zaehle(datei, "menge_behalten"); return; }
      if (((r.behaltenTypen || {})[typ] || []).indexOf(seg.tag) >= 0) { zaehle(datei, "menge_behalten"); return; }
      var z = zahlLesen(wert(seg, 0, 1), dez);
      if (!z) return;
      // MSCONS: Werte einer Reihe tragen wechselnde Qualifier (220/67/201 …) – Reihe nur nach Kontext bilden
      var key = unh + "|" + kontext + "|" + seg.tag + "|" + (r.reiheOhneQualifier.indexOf(typ) >= 0 ? "" : wert(seg, 0, 0));
      if (!gruppen.has(key)) gruppen.set(key, []);
      gruppen.get(key).push({ seg: seg, z: z, roh: wert(seg, 0, 1) });
    });
    var rausch = function () { return 1 + Z.zahl(-r.rauschen, r.rauschen); };
    gruppen.forEach(function (liste) {
      var werte = liste.map(function (e) { return e.z.v; });
      var steigend = liste.length >= 2 && werte.every(function (v, i) { return i === 0 || v >= werte[i - 1]; }) && werte[werte.length - 1] > werte[0];
      var neu = [];
      if (liste.length >= r.langeReiheAb) {
        // synthetisch: kein Bezug zum Verlauf des Originals
        if (steigend) {
          var schnitt = (werte[werte.length - 1] - werte[0]) / (werte.length - 1);
          neu.push(werte[0] === 0 ? 0 : werte[0] * faktor);
          for (var i = 1; i < werte.length; i++)
            neu.push(neu[i - 1] + (werte[i] === werte[i - 1] ? 0 : schnitt * faktor * Z.zahl(0.2, 1.8)));
        } else {
          var mittel = werte.reduce(function (a, b) { return a + Math.abs(b); }, 0) / werte.length;
          neu = werte.map(function (v) { return v === 0 ? 0 : (v < 0 ? -1 : 1) * mittel * faktor * Z.zahl(0.2, 1.8); });
        }
      } else if (steigend) {
        // Differenzen umrechnen: späterer Stand nie kleiner
        neu.push(werte[0] * faktor * rausch());
        for (var j = 1; j < werte.length; j++) neu.push(neu[j - 1] + (werte[j] - werte[j - 1]) * faktor * rausch());
      } else {
        neu = werte.map(function (v) { return v * faktor * rausch(); });
      }
      liste.forEach(function (e, k) {
        var nk = e.z.nk, v = neu[k];
        var s = zahlSchreiben(v, nk, dez);
        // Null bleibt Null, Nicht-Null wird nicht zu Null, Vorzeichen bleibt
        if (e.z.v !== 0 && Number(s.replace(",", ".")) === 0) s = zahlSchreiben((e.z.neg ? -1 : 1) * Math.pow(10, -nk), nk, dez);
        if (signifikant(e.roh) >= lauf.regeln.lecks.minStellenZahl) datei.zahlOriginale.add(e.roh);
        e.neu = s;
        setze(e.seg, 0, 1, s);
        zaehle(datei, "menge");
      });
      datei.mengenGruppen.push({ liste: liste, steigend: steigend, dez: dez });
    });
    return faktor;
  }

  // ---------------------------------------------------------------- Dateiname
  function sauber(s) { return String(s || "").replace(/[^A-Za-z0-9.\-]/g, ""); }
  function dateiname(segmente, jetzt) {
    var unb = segmente.find(function (s) { return s.tag === "UNB"; }) || { elemente: [] };
    var unh = segmente.find(function (s) { return s.tag === "UNH"; }) || { elemente: [] };
    var d = jetzt || new Date();
    var stempel = "" + d.getUTCFullYear() + p2(d.getUTCMonth() + 1) + p2(d.getUTCDate());
    return [sauber(wert(unh, 1, 0)) || "EDIFACT", sauber(wert(unb, 6, 0)), sauber(wert(unb, 1, 0)) || "ABSENDER",
            sauber(wert(unb, 2, 0)) || "EMPFAENGER", stempel, sauber(wert(unb, 4, 0)) || "0"].join("_") + ".txt";
  }

  // ---------------------------------------------------------------- Fehlerklasse
  function Fehler(text) { this.message = text; this.name = "EdiPseudoFehler"; }
  Fehler.prototype = Object.create(Error.prototype);

  // ---------------------------------------------------------------- Hauptfunktion
  function verarbeite(lauf, text, info) {
    info = info || {};
    var warnungen = [];
    var roh = entferneHuelle(text, warnungen);
    if (!roh) throw new Fehler("Keine EDIFACT-Übertragungsdatei (UNA/UNB nicht gefunden)");
    var unaMatch = /^UNA(.{6})/.exec(roh), una = unaMatch ? unaMatch[0] : "";
    var dez = una ? una[5] : ".";
    var zeilen = /'[ \t]*\r?\n/.test(roh), crlf = /'\r\n/.test(roh);
    var zs = info.zeichensatz || zeichensatzAus(roh);

    var original = U.zerlege(roh);
    if (!original.length || original[0].tag !== "UNB") throw new Fehler("Datei beginnt nicht mit UNB");
    var typen = original.filter(function (s) { return s.tag === "UNH"; }).map(function (s) { return wert(s, 1, 0); });
    if (!typen.length) throw new Fehler("Keine Nachricht (UNH) gefunden");
    typen.forEach(function (t) {
      if (lauf.regeln.freigegebeneTypen.indexOf(t) < 0)
        throw new Fehler("Nachrichtentyp " + sauber(t) + " ist im Prototyp noch nicht freigegeben. " + lauf.regeln.freigabeHinweis);
    });
    var normal = U.zerlege(U.serialisiere(original));

    var letzterFehler = null;
    for (var versuch = 1; versuch <= lauf.regeln.versuche; versuch++) {
      var datei = {
        zaehler: Object.create(null), warnungen: warnungen.slice(), originale: new Set(), zahlOriginale: new Set(),
        minText: lauf.regeln.lecks.minZeichenText, letztePlz: null, mengenGruppen: [], beziehungen: [], unverschoben: 0, segNr: 0
      };
      var segs = kopie(original);
      var kontext = { person: null, firma: null, ansprechpartner: false };

      // 2. Personen, Adressen, Kommunikation, Bank, Freitext
      segs.forEach(function (seg, i) {
        datei.segNr = i + 1;
        if (seg.tag === "NAD") { kontext.ansprechpartner = false; bearbeiteNad(lauf, datei, seg, kontext); }
        else if (seg.tag === "CTA") bearbeiteCta(lauf, datei, seg, kontext);
        else if (seg.tag === "COM") bearbeiteCom(lauf, datei, seg, kontext);
        else if (seg.tag === "FII") bearbeiteFii(lauf, datei, seg);
        else if (seg.tag === "FTX") bearbeiteFtx(lauf, datei, seg);
        else if (seg.tag === "UNH") { kontext = { person: null, firma: null, ansprechpartner: false }; }
      });
      // 3. Kennungen
      segs.forEach(function (seg, i) {
        datei.segNr = i + 1;
        if (seg.tag === "UNH") datei.typ = wert(seg, 1, 0);
        bearbeiteKennungen(lauf, datei, seg);
      });
      // 4. eingebettete Kennungen
      ersetzeEingebettet(lauf, datei, segs);

      // Originalwerte der Felder, die baueUm() neu setzt, für die Leckprüfung merken
      segs.forEach(function (seg) {
        if (seg.tag === "UNB") { merkeOriginal(datei, wert(seg, 4, 0)); }
        if (seg.tag === "UNH" || seg.tag === "UNZ") merkeOriginal(datei, wert(seg, seg.tag === "UNH" ? 0 : 1, 0));
        if (seg.tag === "BGM") merkeOriginal(datei, wert(seg, 1, 0));
        if (seg.tag === "IDE" && wert(seg, 0, 0) === "24") merkeOriginal(datei, wert(seg, 1, 0));
        if (seg.tag === "DTM" && wert(seg, 0, 0) === "137") merkeOriginal(datei, wert(seg, 0, 1));
      });

      var zeitpunkt = naechsterZeitpunkt(lauf, segs, info.jetzt);
      try {
        // 5. Datum, 6. Mengen
        verschiebeDaten(lauf, datei, segs, zeitpunkt);
        var faktor = rechneMengen(lauf, datei, segs, dez);
        B.rechne(segs, original, faktor, dez, datei);
      } catch (e) { if (e instanceof Fehler) throw e; throw new Fehler("Interner Fehler bei Datum/Mengen"); }

      // 7. Umbau (Referenzen, Zeitstempel, Testkennzeichen, Zähler)
      U.baueUm(segs, zeitpunkt);
      segs.forEach(function (seg) {
        if (seg.tag === "UNB") lauf.erzeugt.add(wert(seg, 4, 0));
        if (seg.tag === "UNH") lauf.erzeugt.add(wert(seg, 0, 0));
        if (seg.tag === "BGM") lauf.erzeugt.add(wert(seg, 1, 0));
        if (seg.tag === "IDE" && wert(seg, 0, 0) === "24") lauf.erzeugt.add(wert(seg, 1, 0));
      });

      // UNOA erlaubt nur Großbuchstaben
      if (zs === "UNOA") {
        segs.forEach(function (seg) { seg.elemente.forEach(function (el) { el.forEach(function (w, k) {
          var gw = w.toUpperCase(); if (gw !== w) { el[k] = gw; lauf.erzeugt.add(gw); }
        }); }); });
      }

      // Serialisieren: UNA wie im Original (nur Dezimalzeichen darf abweichen), Zeilenumbrüche wie im Original
      var aus = U.serialisiere(segs);
      if (!una) aus = aus.replace(/^UNA.{6}\n/, "");
      else if (/^UNA:\+.\? '$/.test(una)) aus = una + aus.slice(9);
      else warnungen.push("Abweichende Trennzeichen im UNA: auf Standard UNA:+.? ' normiert");
      if (!zeilen) aus = aus.replace(/\n/g, "");
      else if (crlf) aus = aus.replace(/\n/g, "\r\n");

      var name = dateiname(segs, info.jetzt);
      // Rundlauf: kodierte Bytes müssen exakt den geprüften Text ergeben (Audit A1)
      var bytes = kodiere(aus, info.kodierung || "iso-8859-1");
      var zurueck = (info.kodierung === "utf-8") ? new TextDecoder("utf-8").decode(bytes) : latin1(bytes);
      if (zurueck !== aus) throw new Fehler("Kodierungsrundlauf fehlgeschlagen – Datei nicht ausgegeben");
      var ergebnis = P.alle({
        lauf: lauf, datei: datei, normal: normal, ausgabe: U.zerlege(aus), ausgabeText: aus, dateiname: name, dez: dez
      });
      if (ergebnis.ok) {
        var z13 = segs.filter(function (s) { return s.tag === "RFF" && wert(s, 0, 0) === "Z13"; }).map(function (s) { return wert(s, 0, 1); });
        var pids = z13.filter(function (p, i) { return z13.indexOf(p) === i; });
        if (pids.length > 1) datei.warnungen.push("Mehrere Prüf-IDs in der Datei; Erwartung nennt die erste");
        return {
          text: aus, bytes: bytes, dateiname: name, kodierung: info.kodierung || "iso-8859-1",
          erwartung: pids.length ? { pruefi: pids[0], fehlerfrei: true } : null,
          typen: typen, pruefIds: pids, zaehler: datei.zaehler, warnungen: datei.warnungen,
          versuche: versuch, pruefungen: ergebnis.uebersicht
        };
      }
      letzterFehler = ergebnis;
    }
    var f = new Fehler("Prüfungen nach " + lauf.regeln.versuche + " Versuchen nicht bestanden");
    f.befunde = letzterFehler ? letzterFehler.befunde : [];
    throw f;
  }

  var api = { neuerLauf: neuerLauf, verarbeite: verarbeite, dekodiere: dekodiere, kodiere: kodiere,
              dateiname: dateiname, Fehler: Fehler, formatVon: formatVon, _intern: { datumTeile: datumTeile, datumBauen: datumBauen, entferneHuelle: entferneHuelle, kurzname: kurzname } };
  g.EdiKern = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
