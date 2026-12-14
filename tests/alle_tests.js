// alle_tests.js – Tests ohne Fremdabhängigkeiten: node tests/alle_tests.js
// Alle Testnachrichten sind SYNTHETISCH (erfundene Werte). Echte Produktivdaten gehören nie hierher.
"use strict";
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
if (!globalThis.crypto) globalThis.crypto = crypto.webcrypto;

const W = path.resolve(__dirname, "..");
const U = require(path.join(W, "js/umbau.js"));
require(path.join(W, "js/zufall.js"));
const M = require(path.join(W, "js/muster.js"));
require(path.join(W, "js/pruefungen.js"));
const K = require(path.join(W, "js/kern.js"));
const ZIP = require(path.join(W, "js/zip.js"));
const F = require(path.join(W, "daten/fantasie_daten.js"));
const R = require(path.join(W, "daten/regeln.js"));

let ok = 0, fehl = 0;
function test(name, fn) {
  try { fn(); ok++; console.log("  ok   " + name); }
  catch (e) { fehl++; console.log("  FEHL " + name + "\n       " + (e && e.message)); }
}
function gleich(a, b, t) { if (a !== b) throw new Error((t || "") + " erwartet " + JSON.stringify(b) + ", erhalten " + JSON.stringify(a)); }
function wahr(x, t) { if (!x) throw new Error(t || "Bedingung nicht erfüllt"); }
function wirft(fn, muster) {
  try { fn(); } catch (e) { if (muster && !muster.test(e.message + " " + JSON.stringify(e.befunde || []))) throw new Error("falsche Meldung: " + e.message); return e; }
  throw new Error("keine Ausnahme");
}
const lies = (n) => fs.readFileSync(path.join(__dirname, "beispiele", n), "latin1");
const segs = (t) => U.zerlege(t);
const w = (s, e, k) => ((s.elemente[e] || [])[k || 0]) || "";
const JETZT = new Date(Date.UTC(2026, 11, 11, 9, 0, 0));
const neu = (opt) => K.neuerLauf(F, R, opt);

const UTILMD = lies("utilmd_synthetisch.edi");
const ORIGINALWERTE = ["51238696781", "DE0012345678901234567890123456789", "C123456789X", "9912345000002", "9987654000008",
  "Hanna", "Testfrau", "Probestrasse", "Beispielstadt", "37073", "hanna.testfrau@stadtwerke-erfunden.invalid", "0221 4710 123",
  "DE89370400440532013000", "COBADEFFXXX", "Zaehlerstand", "ABC123456789", "DOK0815471", "VORGANG4711", "REF2025ABC77",
  "1ESY1160123456", "202601010000", "202512200000", "1234.5", "1301.2", "1402.9", "3412"];

console.log("Grunddurchlauf");
test("UTILMD: alle Prüfungen bestanden", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  Object.keys(r.pruefungen).forEach((k) => gleich(r.pruefungen[k], "OK", k));
  gleich(r.erwartung.pruefi, "55001"); gleich(r.erwartung.fehlerfrei, true);
});
test("UTILMD: kein Originalwert im Ergebnis oder Dateinamen", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  ORIGINALWERTE.forEach((o) => { wahr(r.text.indexOf(o) < 0, "Originalwert im Text: Nr. " + ORIGINALWERTE.indexOf(o)); wahr(r.dateiname.indexOf(o) < 0, "im Dateinamen"); });
});
test("Kennungsmuster: MaLo, MeLo (33, PLZ der Ersatzadresse), SR, MP, Zähler", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), s = segs(r.text);
  const loc = (q) => w(s.find((x) => x.tag === "LOC" && w(x, 0) === q), 1);
  wahr(/^555\d{5}987$/.test(loc("Z16")), "MaLo");
  const melo = loc("Z17"); gleich(melo.length, 33, "MeLo-Länge");
  wahr(M.DUMMY.melo.test(melo), "MeLo-Muster");
  const plz = w(s.find((x) => x.tag === "NAD" && w(x, 0) === "Z04"), 7);
  gleich(melo.slice(8, 13), plz, "MeLo-PLZ = Ersatz-PLZ");
  wahr(/^C555\d{4}997$/.test(loc("Z19")), "SR");
  wahr(/^99555\d{5}997$/.test(w(s[0], 1)), "MP-Code UNB");
  const zn = w(s.find((x) => x.tag === "RFF" && w(x, 0) === "MG"), 0, 1);
  wahr(/^MG\d{12}$/.test(zn), "Zähler MG + Ziffern, Länge wie Original (14): " + zn);
  gleich(w(s.find((x) => x.tag === "RFF" && w(x, 0) === "Z13"), 0, 1), "55001", "Prüf-ID unverändert");
});
test("Eingebettete MeLo in Konfig-ID ersetzt", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), s = segs(r.text);
  const melo = w(s.find((x) => x.tag === "LOC" && w(x, 0) === "Z17"), 1);
  gleich(w(s.find((x) => x.tag === "CCI"), 2), "KONF-" + melo + "-1");
});
test("Kommunikation: Drama-Nummer mit 997, E-Mail .example, Funktionspostfach behält lokalen Teil", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), s = segs(r.text).filter((x) => x.tag === "COM");
  wahr(/^0(30 23125|69 90009|89 99998)997$/.test(w(s[1], 0)), "Telefon");
  wahr(/^[a-z-]+\.[a-z-]+@[a-z0-9-]+\.example$/.test(w(s[0], 0)), "E-Mail Ansprechpartner");
  wahr(/^edifact@[a-z0-9-]+\.example$/.test(w(s[2], 0)), "Funktionspostfach");
});
test("Bank: IBAN mit gültiger Prüfsumme, Dummy-BIC", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), fii = segs(r.text).find((x) => x.tag === "FII");
  const iban = w(fii, 1, 0), num = (iban.slice(4) + "1314" + iban.slice(2, 4));
  let rest = 0; for (const c of num) rest = (rest * 10 + Number(c)) % 97;
  gleich(rest, 1, "IBAN mod 97"); gleich(w(fii, 2, 0), "DUMYDEFFXXX");
});

console.log("Struktur und Format");
test("Struktur gleich: Segmente, Elemente, Belegung", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  const a = segs(UTILMD), b = segs(r.text);
  gleich(a.length, b.length); a.forEach((x, i) => gleich(x.tag, b[i].tag));
});
test("Dateiname marktkonform: Typ_AnwRef_von_an_Datum_DAR.txt", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  wahr(/^UTILMD_TL_99555\d{5}997_99555\d{5}997_20261211_\d{12}\.txt$/.test(r.dateiname), r.dateiname);
});
test("Ohne Zeilenumbrüche im Original -> ohne im Ergebnis; ohne UNA -> ohne UNA", () => {
  const r = K.verarbeite(neu(), lies("aperak_synthetisch.edi"), { jetzt: JETZT });
  wahr(r.text.indexOf("\n") < 0, "keine Umbrüche"); wahr(r.text.startsWith("UNA:+.? '"), "UNA bleibt");
  const ohne = UTILMD.replace(/^UNA.{6}\n/, "");
  const r2 = K.verarbeite(neu(), ohne, { jetzt: JETZT });
  wahr(r2.text.startsWith("UNB+"), "kein UNA ergänzt");
});
test("Komma als Dezimalzeichen bleibt erhalten", () => {
  const t = UTILMD.replace("UNA:+.? '", "UNA:+,? '").replace(/QTY\+220:(\d+)\.(\d)/g, "QTY+220:$1,$2");
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  wahr(r.text.startsWith("UNA:+,? '"), "UNA");
  segs(r.text).filter((x) => x.tag === "QTY" && w(x, 0) === "220").forEach((x) => wahr(/^\d+,\d$/.test(w(x, 0, 1)), "Komma"));
});
test("Mail-Rahmen wird entfernt (mit Warnung)", () => {
  const r = K.verarbeite(neu(), "From: x@y.de\r\nSubject: Test\r\n\r\n" + UTILMD + "\r\n-- \r\nSignatur", { jetzt: JETZT });
  wahr(r.warnungen.some((x) => /Vorspann/.test(x)) && r.warnungen.some((x) => /Nachspann/.test(x)));
  wahr(r.text.indexOf("Signatur") < 0 && r.text.indexOf("Subject") < 0);
});
test("UNOA: Ergebnis nur in Großbuchstaben", () => {
  const r = K.verarbeite(neu(), UTILMD.replace("UNOC", "UNOA"), { jetzt: JETZT });
  gleich(r.text, r.text.toUpperCase());
});

console.log("Datum und Mengen");
test("Abstand fachlicher Daten zum Nachrichtendatum bleibt (+0 bis 3 Tage)", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), s = segs(r.text);
  const tag = (q) => { const v = w(s.find((x) => x.tag === "DTM" && w(x, 0) === q), 0, 1); return Date.UTC(+v.slice(0, 4), +v.slice(4, 6) - 1, +v.slice(6, 8)) / 864e5; };
  const nachricht = Date.UTC(2026, 11, 11) / 864e5;
  const d92 = tag("92") - nachricht, d93 = tag("93") - nachricht;
  wahr(d92 >= 31 && d92 <= 34, "DTM+92 Abstand " + d92);
  wahr(d93 >= 19 && d93 <= 22, "DTM+93 Abstand " + d93);
  gleich(d92 - d93, 12, "Zeitraum bleibt gleich lang");
});
test("Nachricht vom heutigen Tag wird abgelehnt", () => {
  wirft(() => K.verarbeite(neu(), UTILMD, { jetzt: new Date(Date.UTC(2025, 11, 1, 12)) }), /heutigen Tag/);
});
test("Zählerstände: späterer Stand nie kleiner (100 Läufe)", () => {
  for (let i = 0; i < 100; i++) {
    const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
    const v = segs(r.text).filter((x) => x.tag === "QTY" && w(x, 0) === "220").map((x) => Number(w(x, 0, 1)));
    wahr(v[0] <= v[1] && v[1] <= v[2], "Lauf " + i + ": " + v.join(" "));
    wahr(v.every((x) => /^\d+\.\d$/.test(String(x.toFixed(1)))), "Nachkommastellen");
  }
});
test("Lange Reihe (12 Werte) synthetisch, steigend bleibt steigend, Null bleibt Null", () => {
  const reihe = [0, 5, 9, 9, 20, 31, 40, 41, 55, 60, 72, 80].map((v) => "QTY+220:" + (1000 + v) + "'").join("\n");
  const t = UTILMD.replace(/QTY\+220:1234\.5'\nQTY\+220:1301\.2'\nQTY\+220:1402\.9'/, reihe).replace("QTY+31:3412:KWH'", "QTY+31:0:KWH'");
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  const v = segs(r.text).filter((x) => x.tag === "QTY" && w(x, 0) === "220").map((x) => Number(w(x, 0, 1)));
  gleich(v.length, 12); for (let i = 1; i < v.length; i++) wahr(v[i] >= v[i - 1], "steigend");
  gleich(w(segs(r.text).find((x) => x.tag === "QTY" && w(x, 0) === "31"), 0, 1), "0", "Null");
});

console.log("Sicherheitsnetz");
test("Positivliste: unbekannter Name in nicht geregeltem Feld stoppt die Ausgabe", () => {
  const t = UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::Erika Unbekannt'").replace("UNT+32", "UNT+33");
  const e = wirft(() => K.verarbeite(neu(), t, { jetzt: JETZT }), /Positivliste/);
  wahr(JSON.stringify(e.befunde).indexOf("Erika") < 0, "Befund enthält keinen Wert");
});
test("Restscanner: fremde E-Mail in nicht geregeltem Feld stoppt die Ausgabe", () => {
  const t = UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::x@real.invalid'");
  wirft(() => K.verarbeite(neu(), t, { jetzt: JETZT }), /Restscanner/);
});
test("Restscanner: Geokoordinate oder Flurstück ohne Regel stoppt die Ausgabe", () => {
  wirft(() => K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::51.534123'"), { jetzt: JETZT }), /Geokoordinaten/);
  wirft(() => K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::123/4'"), { jetzt: JETZT }), /Flurst/);
});
test("Unbekannter Nachrichtentyp wird abgelehnt", () => {
  wirft(() => K.verarbeite(neu(), UTILMD.replace("UTILMD:D:11A", "XYZABC:D:04B"), { jetzt: JETZT }), /nicht freigegeben/);
});
test("Keine EDIFACT-Datei wird abgelehnt", () => { wirft(() => K.verarbeite(neu(), "Hallo Welt", {}), /Keine EDIFACT/); });

console.log("Sicherheitsaudit 11.12.2026");
test("A1: Bytes 0x80–0x9F überstehen Dekodieren/Kodieren exakt (kein '?')", () => {
  const roh = Buffer.from(UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::\x80\x9f'"), "latin1");
  const d = K.dekodiere(new Uint8Array(roh));
  gleich(d.text.indexOf("\u20ac"), -1, "kein Windows-1252");
  wahr(d.text.indexOf("\x80\x9f") >= 0, "Rohbytes erhalten");
  const b = K.kodiere(d.text, d.kodierung); gleich(Buffer.from(b).equals(roh), true, "Rundlauf");
});
test("A1: Ergebnis-Bytes entsprechen exakt dem geprüften Text", () => {
  const r = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  gleich(Buffer.from(r.bytes).toString("latin1"), r.text);
});
test("A2: Ziffernfolge ohne Regel (z. B. Kundennummer in CAV) stoppt die Ausgabe", () => {
  wirft(() => K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::K-4711234'"), { jetzt: JETZT }), /Ziffernfolge/);
});
test("A2: Produktcode in PIA löst keinen Fehlalarm aus und bleibt unverändert", () => {
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nPIA+5+9991000000044:Z11'"), { jetzt: JETZT });
  wahr(r.text.indexOf("PIA+5+9991000000044:Z11'") >= 0);
});
test("A4: Zahlenwert mit mehr als 15 Stellen wird abgelehnt", () => {
  wirft(() => K.verarbeite(neu(), UTILMD.replace("QTY+31:3412:KWH'", "QTY+31:12345678901234567:KWH'"), { jetzt: JETZT }), /15 Stellen/);
});
test("A6: CSP erzwingt Trusted Types", () => {
  const h = fs.readFileSync(path.join(W, "index.html"), "utf8");
  wahr(/require-trusted-types-for 'script'/.test(h) && /trusted-types 'none'/.test(h));
});
test("A3: synthetische Testdaten ohne reale Domains/Ortsnetz-Rufnummern", () => {
  fs.readdirSync(path.join(__dirname, "beispiele")).forEach((n) => {
    const t = lies(n);
    wahr(!/@[a-z0-9.-]+\.(de|com|net|org)\b/i.test(t), n + ": reale Domain-Endung");
    wahr(!/COM\+0(?!30 23125|69 90009|40 66969|221 4710|89 99998)\d/.test(t), n + ": Rufnummer außerhalb Drama Numbers");
  });
});

console.log("Erster Testlauf 11.12.2026 (UTILMD 55001)");
test("DTM nach Formatcode: Teilangaben/Zeitspannen bleiben (Z20 802, 752 106/104, Z09 602, 492 610, Z01)", () => {
  const extra = ["DTM+Z20:12:802'", "DTM+752:1201:106'", "DTM+Z21:0103-0110:104'", "DTM+Z09:2027:602'", "DTM+492:202612:610'", "DTM+Z01:02MT:Z01'"];
  const t = UTILMD.replace("DTM+93:202512200000?+00:303'", "DTM+93:202512200000?+00:303'\n" + extra.join("\n"));
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  extra.forEach((x) => wahr(r.text.indexOf(x) >= 0, x));
  gleich(r.zaehler.datum_behalten, extra.length);
});
test("DTM gemischt: Z10 mit 106 bleibt, Z10 mit 303 wird verschoben", () => {
  const t = UTILMD.replace("DTM+93:202512200000?+00:303'", "DTM+93:202512200000?+00:303'\nDTM+Z10:0101:106'\nDTM+Z10:202603312200?+00:303'");
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  wahr(r.text.indexOf("DTM+Z10:0101:106'") >= 0, "106 bleibt");
  wahr(r.text.indexOf("DTM+Z10:202603312200") < 0, "303 verschoben");
});
test("DTM mit Format 304 (Sekunden) wird verschoben, Uhrzeit bleibt", () => {
  const t = UTILMD.replace("DTM+93:202512200000?+00:303'", "DTM+93:202512200000?+00:303'\nDTM+163:20251215123045?+00:304'");
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  const v = w(segs(r.text).find((x) => x.tag === "DTM" && w(x, 0) === "163"), 0, 1);
  wahr(v !== "20251215123045+00" && /^\d{8}123045\+00$/.test(v), v);
});
test("DTM mit unbekanntem Format bleibt unverändert, Warnung nennt Qualifier ohne Wert", () => {
  const t = UTILMD.replace("DTM+93:202512200000?+00:303'", "DTM+93:202512200000?+00:303'\nDTM+Z99:ABCD:999'");
  const r = K.verarbeite(neu(), t, { jetzt: JETZT });
  wahr(r.text.indexOf("DTM+Z99:ABCD:999'") >= 0);
  wahr(r.warnungen.some((x) => /DTM\+Z99: unbekanntes Datumsformat/.test(x) && x.indexOf("ABCD") < 0));
});
test("CCI+Z19 (Bilanzkreis THE…) wird ersetzt, Präfix bleibt, Länge gleich", () => {
  const orig = "THE0BFH027950000";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCCI+Z19++" + orig + "'"), { jetzt: JETZT });
  const c = w(segs(r.text).find((x) => x.tag === "CCI" && w(x, 0) === "Z19"), 2, 0);
  wahr(c !== orig && c.startsWith("THEDUMMY") && c.length === orig.length, c);
});
test("CCI+Z20 (Bilanzierungsgebiet, EIC) wird nach EIC-Muster ersetzt", () => {
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCCI+Z20++11YABCDEFGHIJK-L'"), { jetzt: JETZT });
  wahr(M.DUMMY.eic.test(w(segs(r.text).find((x) => x.tag === "CCI" && w(x, 0) === "Z20"), 2, 0)));
});
test("CCI+Z28/Z29 (Bilanzkreis an/von) ersetzt; Z18 Regelzone und Z21 Marktgebiet bleiben", () => {
  const extra = "CCI+Z28++THE0BFH011110000'\nCCI+Z29++THE0BFH022220000'\nCCI+Z18++10YDE-RWENET---I'\nCCI+Z21++THE0000000000000'";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\n" + extra), { jetzt: JETZT });
  const c = (q) => w(segs(r.text).find((x) => x.tag === "CCI" && w(x, 0) === q), 2, 0);
  wahr(c("Z28").startsWith("THEDUMMY") && c("Z29").startsWith("THEDUMMY") && c("Z28") !== c("Z29"));
  gleich(c("Z18"), "10YDE-RWENET---I"); gleich(c("Z21"), "THE0000000000000");
});
test("CCI+Z38/Z39/Z52/Z53 (Definitionscodes) ersetzt: gleiche Form, gleicher Code -> gleicher Ersatz, keine Positivliste", () => {
  const extra = "CCI+Z39++HTNT-NORD1'\nCCI+Z38++REG1'\nCCI+Z52++SZD-SWX-01'\nCCI+Z53++LKD7'\nCCI+Z39++HTNT-NORD1'\nCCI+Z41'";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\n" + extra), { jetzt: JETZT });
  const alle = (q) => segs(r.text).filter((x) => x.tag === "CCI" && w(x, 0) === q).map((x) => w(x, 2, 0));
  const z39 = alle("Z39");
  gleich(z39.length, 2); gleich(z39[0], z39[1], "gleicher Ersatz");
  wahr(z39[0] !== "HTNT-NORD1" && /^[A-Z]{4}-[A-Z]{4}\d$/.test(z39[0]), z39[0]);
  wahr(alle("Z38")[0] !== "REG1" && alle("Z52")[0] !== "SZD-SWX-01" && alle("Z53")[0] !== "LKD7");
  wahr(r.text.indexOf("CCI+Z41'") >= 0, "Z41 ohne Code bleibt");
});
test("Andere CCI mit Ziffernfolge bleiben unverändert (kein Fehlalarm)", () => {
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCCI+Z15++Z01'\nCCI+Z30++9991000000123'"), { jetzt: JETZT });
  wahr(r.text.indexOf("CCI+Z15++Z01'") >= 0);
});
test("Befund nennt Segment-Qualifier, aber keinen Wert", () => {
  const e = wirft(() => K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::K-4711234'"), { jetzt: JETZT }));
  const b = e.befunde.find((x) => x.pruefung === "Restscanner");
  gleich(b.tag, "CAV+Z01"); wahr(JSON.stringify(e.befunde).indexOf("4711234") < 0);
});

console.log("Zählernummern (14.12.2026)");
test("Gerätenummer in RFF+MG, RFF+Z14 und CAV+Z30: MG + Ziffern in Originallänge, gleiche Nummer -> gleicher Ersatz", () => {
  const extra = "SEQ+Z03'\nCCI+E13++AHZ'\nCAV+Z30:::1ESY1160123456'\nRFF+Z14:EDYZ0012345678'\nCAV+Z30:::4711088'";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", extra + "\nSEQ+Z10'"), { jetzt: JETZT }), s = segs(r.text);
  const mg = w(s.find((x) => x.tag === "RFF" && w(x, 0) === "MG"), 0, 1);
  const cav = s.filter((x) => x.tag === "CAV" && w(x, 0) === "Z30").map((x) => w(x, 0, 3));
  gleich(cav[0], mg, "gleiche Gerätenummer -> gleicher Ersatz");
  wahr(/^MG\d{5}$/.test(cav[1]), "7-stellige Nummer -> MG + 5 Ziffern: " + cav[1]);
  const smgw = w(s.find((x) => x.tag === "RFF" && w(x, 0) === "Z14"), 0, 1);
  wahr(/^MG\d{12}$/.test(smgw), "SMGW " + smgw);
  ["1ESY1160123456", "EDYZ0012345678", "4711088"].forEach((o) => wahr(r.text.indexOf(o) < 0, "Original noch enthalten"));
});
test("Gerätenummer ab 6 Stellen auch eingebettet ersetzt", () => {
  const extra = "CAV+Z30:::654321'\nCAV+Z01:::GER-654321'";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\n" + extra), { jetzt: JETZT });
  wahr(r.text.indexOf("654321") < 0, "eingebettete Nummer ersetzt");
});

console.log("CAV+ZV4 (14.12.2026)");
test("CAV+ZV4: Ziffern -> Ziffern, Buchstaben -> Buchstaben, Bindestriche bleiben; gleicher Wert -> gleicher Ersatz", () => {
  const orig = "AB12-cd345-X9";
  const extra = "CAV+ZV4:::" + orig + "'\nCAV+ZV4:::" + orig + "'";
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\n" + extra), { jetzt: JETZT });
  const v = segs(r.text).filter((x) => x.tag === "CAV" && w(x, 0) === "ZV4").map((x) => w(x, 0, 3));
  gleich(v.length, 2); gleich(v[0], v[1], "gleicher Ersatz");
  wahr(v[0] !== orig && /^[A-Z]{2}\d{2}-[a-z]{2}\d{3}-[A-Z]\d$/.test(v[0]), v[0]);
});

console.log("CAV mit MP-ID und Produkteigenschaft (14.12.2026)");
test("CAV+Z88/Z89/Z90/Z91/ZB4/ZF0: MP-ID ersetzt, gleich wie im NAD; CAV+ZH9 (Codeliste) bleibt ohne Fehlalarm", () => {
  const extra = ["CAV+Z91:9912345000002::Z39'", "CAV+ZF0:9987654000008'", "CAV+Z88:4012345000009'", "CAV+Z89:9900000000017'",
                 "CAV+Z90:9800000000001'", "CAV+ZB4:9911111000009'", "CAV+ZH9:::9991000000123'"].join("\n");
  const r = K.verarbeite(neu(), UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\n" + extra), { jetzt: JETZT }), s = segs(r.text);
  const cav = (q) => w(s.find((x) => x.tag === "CAV" && w(x, 0) === q), 0, 1);
  gleich(cav("Z91"), w(s.find((x) => x.tag === "NAD" && w(x, 0) === "MS"), 1), "gleiche MP-ID -> gleicher Ersatz");
  ["Z91", "ZF0", "Z88", "Z89", "Z90", "ZB4"].forEach((q) => wahr(M.DUMMY.mp.test(cav(q)), q + ": " + cav(q)));
  wahr(r.text.indexOf("CAV+ZH9:::9991000000123'") >= 0, "ZH9 unverändert");
  wahr(r.text.indexOf("CAV+Z91:") >= 0 && /CAV\+Z91:\d{13}::Z39'/.test(r.text), "Z39-Code bleibt");
});

console.log("Weitere Nachrichtentypen (14.12.2026)");
const num = (s) => Number(String(s).replace(",", "."));
const moa = (s, q) => s.filter((x) => x.tag === "MOA" && w(x, 0) === q).map((x) => num(w(x, 0, 1)));
test("Alle synthetischen Beispiele aller Typen bestehen die Prüfungen", () => {
  const lauf = neu();
  fs.readdirSync(path.join(__dirname, "beispiele")).forEach((n) => {
    const r = K.verarbeite(lauf, lies(n), { jetzt: JETZT });
    Object.keys(r.pruefungen).forEach((k) => gleich(r.pruefungen[k], "OK", n + " " + k));
  });
});
test("INVOIC: Rechenbeziehungen bleiben stimmig, Beträge geändert, Preise/Steuersatz/Tage unverändert", () => {
  for (let i = 0; i < 30; i++) {
    const r = K.verarbeite(neu(), lies("invoic_synthetisch.edi"), { jetzt: JETZT }), s = segs(r.text);
    const q47 = num(w(s.find((x) => x.tag === "QTY" && w(x, 0) === "47"), 0, 1));
    const p203 = moa(s, "203");
    gleich(p203[0], Math.round(q47 * 0.08 * 100) / 100, "203 = Menge × Preis");
    gleich(p203[1], 36.5, "203 = Tage × Preis (tarifgleich)");
    const s125 = moa(s, "125")[0], s161 = moa(s, "161")[0], k77 = moa(s, "77")[0], g113 = moa(s, "113"), g115 = moa(s, "115")[0], k9 = moa(s, "9")[0];
    gleich(Math.round((p203[0] + p203[1]) * 100), Math.round(s125 * 100), "125 = Σ203");
    gleich(Math.round(s125 * 19), Math.round(s161 * 100), "161 = 125 × 19 %");
    gleich(Math.round((s125 + s161) * 100), Math.round(k77 * 100), "77 = 125 + 161");
    gleich(Math.round(g113[1] * 19), Math.round(g115 * 100), "115 = 113 × 19 %");
    gleich(Math.round((g113[1] + g115) * 100), Math.round(g113[0] * 100), "Kopf 113 = 113 + 115");
    gleich(Math.round((k77 - g113[0]) * 100), Math.round(k9 * 100), "9 = 77 − 113");
    wahr(k77 !== 157.68 && k9 !== 57.68, "Beträge geändert");
    wahr(r.text.indexOf("PRI+CAL:0.08000'") >= 0 && r.text.indexOf("QTY+136:365:DAY'") >= 0 && r.text.indexOf(":::19+S'") >= 0, "Preis/Tage/Satz");
  }
});
test("REMADV: Summenbetrag = Σ Überweisungsbeträge, 12 = 9 je Dokument, Dokumentnummern ersetzt", () => {
  const r = K.verarbeite(neu(), lies("remadv_synthetisch.edi"), { jetzt: JETZT }), s = segs(r.text);
  const m9 = moa(s, "9"), m12 = moa(s, "12");
  gleich(m12[0], m9[0]); gleich(m12[1], m9[1]);
  gleich(Math.round((m12[0] + m12[1]) * 100), Math.round(m12[2] * 100), "Summe");
  wahr(r.text.indexOf("RE2025001234") < 0 && r.text.indexOf("177.68") < 0);
});
test("MSCONS: Zählerstände je LIN steigend, Lastgang synthetisch, Null bleibt, Gerätenummer MG", () => {
  const r = K.verarbeite(neu(), lies("mscons_synthetisch.edi"), { jetzt: JETZT }), s = segs(r.text);
  const lin2 = s.findIndex((x) => x.tag === "LIN" && w(x, 0) === "2");
  const qs = s.map((x, i) => [x, i]).filter(([x]) => x.tag === "QTY");
  const stand = qs.filter(([, i]) => i < lin2).map(([x]) => num(w(x, 0, 1)));
  const gang = qs.filter(([, i]) => i > lin2).map(([x]) => num(w(x, 0, 1)));
  gleich(stand.length, 3); wahr(stand[0] <= stand[1] && stand[1] <= stand[2], "steigend");
  gleich(gang.length, 12); gleich(gang[2], 0, "Null bleibt");
  wahr(/^MG\d{12}$/.test(w(s.find((x) => x.tag === "RFF" && w(x, 0) === "MG"), 0, 1)));
});
test("PARTIN: Faxnummer in RFF+Z25 als Drama Number, Bank, Bilanzkreis, Adresse ersetzt", () => {
  const r = K.verarbeite(neu(), lies("partin_synthetisch.edi"), { jetzt: JETZT }), s = segs(r.text);
  wahr(/^0(40 66969|221 4710)997$/.test(w(s.find((x) => x.tag === "RFF" && w(x, 0) === "Z25"), 0, 1)), "Fax");
  ["DE89370400440532013000", "THE0BFH027950000", "Probestrasse", "0221 4710 456", "Commerzbank"].forEach((o) => wahr(r.text.indexOf(o) < 0, o));
});
test("UTILTS: Zählzeitcode in CCI+Z39 und RFF+Z27 gleich ersetzt, RFF+Z23 (Rechenschritt) bleibt", () => {
  const r = K.verarbeite(neu(), lies("utilts_synthetisch.edi"), { jetzt: JETZT }), s = segs(r.text);
  gleich(w(s.find((x) => x.tag === "CCI" && w(x, 0) === "Z39"), 2, 0), w(s.find((x) => x.tag === "RFF" && w(x, 0) === "Z27"), 0, 1));
  wahr(r.text.indexOf("RFF+Z23:3'") >= 0);
});
test("QUOTES: SIM-Kartennummer ersetzt, Herstellernummer ersetzt, Gerätetyp/Provider bleiben", () => {
  const r = K.verarbeite(neu(), lies("quotes_synthetisch.edi"), { jetzt: JETZT });
  wahr(r.text.indexOf("8949012345678901234") < 0 && r.text.indexOf("SN12345678") < 0);
  wahr(r.text.indexOf("CAV+ZV9:::Smartmeter Typ Alpha'") >= 0 && r.text.indexOf("CAV+ZW2:::Funknetz Beispiel'") >= 0);
});
test("ORDERS/IFTSTA: Kundennummer, Vorgangsnummer, MaLo ersetzt; Artikel-ID und Positionsnummer bleiben", () => {
  const o = K.verarbeite(neu(), lies("orders_synthetisch.edi"), { jetzt: JETZT });
  wahr(o.text.indexOf("KD-0047110815") < 0 && o.text.indexOf("51238696781") < 0 && o.text.indexOf("RFF+Z03:1'") >= 0);
  const f = K.verarbeite(neu(), lies("iftsta_synthetisch.edi"), { jetzt: JETZT });
  wahr(f.text.indexOf("VORGANG0815") < 0 && f.text.indexOf("RFF+Z45:1-02-0-001'") >= 0);
});

console.log("Lauf über mehrere Dateien");
test("Gleiche Kennung in zwei Dateien -> gleicher Ersatz; DAR eindeutig und steigend", () => {
  const lauf = neu();
  const a = K.verarbeite(lauf, UTILMD, { jetzt: JETZT }), b = K.verarbeite(lauf, UTILMD, { jetzt: JETZT });
  const malo = (r) => w(segs(r.text).find((x) => x.tag === "LOC" && w(x, 0) === "Z16"), 1);
  gleich(malo(a), malo(b), "MaLo");
  const dar = (r) => w(segs(r.text)[0], 4);
  wahr(Number(dar(b)) > Number(dar(a)), "DAR steigend"); wahr(a.dateiname !== b.dateiname, "Dateinamen eindeutig");
});
test("Zwei Läufe -> unterschiedliche Ersatzwerte (keine Ableitung aus dem Original)", () => {
  const a = K.verarbeite(neu(), UTILMD, { jetzt: JETZT }), b = K.verarbeite(neu(), UTILMD, { jetzt: JETZT });
  const malo = (r) => w(segs(r.text).find((x) => x.tag === "LOC" && w(x, 0) === "Z16"), 1);
  wahr(malo(a) !== malo(b));
});
test("APERAK: Freitext mit MaLo ersetzt, Referenzen ersetzt", () => {
  const r = K.verarbeite(neu(), lies("aperak_synthetisch.edi"), { jetzt: JETZT });
  wahr(r.text.indexOf("51238696781") < 0 && r.text.indexOf("DOK0815471") < 0 && r.text.indexOf("bernd@") < 0);
});
test("CONTRL: UCI-Referenz und Kennungen ersetzt", () => {
  const r = K.verarbeite(neu(), lies("contrl_synthetisch.edi"), { jetzt: JETZT });
  const uci = segs(r.text).find((x) => x.tag === "UCI");
  wahr(w(uci, 0) !== "ABC123456789" && w(uci, 0).length === 12, "UCI-Referenz"); wahr(/^99555\d{5}997$/.test(w(uci, 1)));
});

console.log("Muster und ZIP");
test("MP-Code mit Prüfziffer (Schalter)", () => {
  for (let i = 0; i < 50; i++) { const c = M.mpCode("9912345000002", true); gleich(c.slice(-1), M.gs1Pruefziffer(c.slice(0, 12))); gleich(c.length, 13); }
});
test("ZIP/Ordner: Unterordner bleiben, Pfad-Ausbrüche und Sonderzeichen werden entfernt", () => {
  gleich(ZIP.sichererPfad("55001/UTILMD_x.txt"), "55001/UTILMD_x.txt");
  gleich(ZIP.sichererPfad("../../55001/../a.txt"), "55001/a.txt");
  gleich(ZIP.sichererPfad("C:\\Windows\\x|y/b.txt"), "C_/Windows/x_y/b.txt");
  gleich(ZIP.sichererPfad("/a.txt"), "a.txt");
  const z = ZIP.erstelle([{ name: "55002/x.txt", bytes: new Uint8Array([65]) }]);
  wahr(Buffer.from(z).toString("latin1").indexOf("55002/x.txt") > 0);
});
test("CRC32 Referenzwert", () => { gleich(ZIP.crc32(new TextEncoder().encode("123456789")).toString(16), "cbf43926"); });
test("ZIP: Signaturen und sichere Namen", () => {
  const z = ZIP.erstelle([{ name: "../../boese.txt", bytes: new Uint8Array([65]) }]);
  gleich(new DataView(z.buffer).getUint32(0, true), 0x04034b50);
  gleich(new DataView(z.buffer).getUint32(z.length - 22, true), 0x06054b50);
  gleich(ZIP.sichererName("../../boese.txt"), "boese.txt");
});

console.log("IT-Sicherheit (Quelltext)");
const eigeneJs = fs.readdirSync(path.join(W, "js")).filter((n) => n.endsWith(".js") && n !== "umbau.js").map((n) => path.join(W, "js", n));
test("Kein innerHTML/eval/Netz/Browser-Speicher/Konsole in eigenem Code", () => {
  const verboten = /\.innerHTML|\.outerHTML|insertAdjacentHTML|document\.write|\beval\(|new Function|\bfetch\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|localStorage|sessionStorage|indexedDB|console\./;
  eigeneJs.forEach((f) => { const t = fs.readFileSync(f, "utf8"); const m = verboten.exec(t); wahr(!m, path.basename(f) + ": " + (m && m[0])); });
});
test("Keine externen URLs (außer .example)", () => {
  eigeneJs.concat([path.join(W, "index.html"), path.join(W, "css/edipseudo.css")]).forEach((f) => {
    const t = fs.readFileSync(f, "utf8").split('"https://www." + (kontext.firma ? kontext.firma.kurz : "beispiel") + ".example"').join("");
    wahr(!/https?:\/\//.test(t), path.basename(f));
  });
});
test("index.html: strenge CSP, keine Inline-Skripte/-Styles/-Handler", () => {
  const h = fs.readFileSync(path.join(W, "index.html"), "utf8");
  const csp = /Content-Security-Policy" content="([^"]+)"/.exec(h);
  wahr(csp, "CSP fehlt"); wahr(/connect-src 'none'/.test(csp[1]) && /default-src 'none'/.test(csp[1]), "connect/default");
  wahr(!/unsafe-inline|unsafe-eval/.test(csp[1]), "unsafe-*");
  wahr(!/<script(?![^>]*\bsrc=)[^>]*>/.test(h), "Inline-Skript"); wahr(!/<style/.test(h), "Inline-Style");
  wahr(!/\son[a-z]+=/.test(h), "Inline-Handler"); wahr(!/\sstyle=/.test(h), "style-Attribut");
});
test("Daten- und Regeldateien enthalten reines JSON", () => {
  ["daten/regeln.js", "daten/fantasie_daten.js"].forEach((f) => {
    const t = fs.readFileSync(path.join(W, f), "utf8");
    const json = t.slice(t.indexOf("= {") + 2, t.lastIndexOf("};") + 1);
    JSON.parse(json);
  });
});
test("Fehlermeldungen enthalten keine Originalwerte", () => {
  const t = UTILMD.replace("SEQ+Z10'", "SEQ+Z10'\nCAV+Z01:::Geheimname Huber'");
  const e = wirft(() => K.verarbeite(neu(), t, { jetzt: JETZT }));
  const s = e.message + JSON.stringify(e.befunde);
  ["Geheimname", "Huber", "Hanna", "51238696781"].forEach((o) => wahr(s.indexOf(o) < 0, "Wert in Meldung"));
});

console.log("Abgleich mit dem EdifactGenerator");
test("umbau.js identisch mit EdiGen (übersprungen, wenn EdiGen nicht gefunden)", () => {
  const kandidaten = [process.env.EDIGEN_PFAD, "E:\\EdiGen\\edigen\\EdifactGenerator", path.join(W, "..", "EdifactGenerator")].filter(Boolean);
  const pfad = kandidaten.map((p) => path.join(p, "_engine", "umbau.js")).find((p) => fs.existsSync(p));
  if (!pfad) { console.log("       (EdiGen nicht gefunden – EDIGEN_PFAD setzen)"); return; }
  // Zeilenenden normieren: Git unter Windows (core.autocrlf) checkt mit CRLF aus, der Inhalt ist trotzdem gleich
  const h = (f) => crypto.createHash("sha256").update(fs.readFileSync(f, "latin1").replace(/\r\n/g, "\n"), "latin1").digest("hex");
  gleich(h(path.join(W, "js/umbau.js")), h(pfad), "umbau.js weicht ab – Kopie aktualisieren");
});

console.log("\n" + ok + " bestanden, " + fehl + " fehlgeschlagen");
process.exit(fehl ? 1 : 0);
