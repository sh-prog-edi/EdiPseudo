# Änderungen

## 0.2.1-prototyp – 14.12.2026

- Ordnerstruktur der Quelle bleibt erhalten: Beim Import eines Ordners (z. B. `TEST` mit Unterordnern `55001`, `55002` …)
  werden die Ergebnisse im gewählten Zielordner (z. B. `DSGVO`) in denselben Unterordnern abgelegt – beim Speichern in
  einen Ordner und im ZIP. Der gewählte Hauptordner selbst wird nicht mit angelegt.
- Abgelegt werden nur fehlerfrei pseudonymisierte EDIFACT-Dateien; keine `.erwartung.json` mehr
- Report `PSEUDO_PROTOKOLL.md` direkt im Zielordner, mit Spalte „Ordner“ und Zusammenfassung (abgelegt / mit Befund)
- Pfade werden je Segment bereinigt (keine `.`/`..`, keine Laufwerksangaben, keine Sonderzeichen); Unterordner werden nur
  angelegt, wenn darin eine Datei abgelegt wird; vorhandene Dateien werden weiterhin nicht überschrieben

## 0.2.0-prototyp – 14.12.2026

Regeln auf alle Nachrichtentypen übertragen (`docs/TYPEN_ANALYSE.md`):

- freigegeben: MSCONS, INVOIC, REMADV, COMDIS, ORDERS, ORDRSP, ORDCHG, QUOTES, REQOTE, IFTSTA, INSRPT, UTILTS, PRICAT, PARTIN
  (zusätzlich zu UTILMD, APERAK, CONTRL)
- neue Fundstellen: DOC-Dokumentnummer, CNI/EQD-Vorgangsnummer, GIN-Herstellernummer, LOC+237 Bilanzkreis, PARTIN RFF+Z25
  Faxnummer, QUOTES CAV+ZW0/ZW1 (SIM, IMSI); RFF-Ausnahmen je Typ (`rffBehalten` jetzt je Nachrichtentyp)
- Mengenreihen je Kontext (LIN/LOC/SEQ/DOC); MSCONS-Reihen unabhängig vom Mengenqualifier; zeitliche Mengen, Prozentsätze,
  Korrekturfaktor und Sperrkosten bleiben; PRICAT bleibt komplett
- neues Modul `js/betraege.js`: INVOIC-Beträge über im Original erkannte Rechenbeziehungen neu berechnet
  (Position, Steuergruppe, Kopf), REMADV/COMDIS-Summen; Stimmigkeitsprüfung prüft jede erkannte Beziehung
- Positivliste: Produkt-/Gerätetexte (PRICAT IMD, QUOTES CAV+ZV8/ZV9/ZW2/ZW3) ausgenommen; LIN als Code-Segment
- synthetische Beispiele und Tests für MSCONS, INVOIC, REMADV, PARTIN, ORDERS, UTILTS, QUOTES, IFTSTA

## 0.1.7-prototyp – 14.12.2026

- CAV mit MP-ID (DE1131) laut AHB: `Z88` NB, `Z89` LF, `Z90` ÜNB, `Z91` MSB, `ZB4` MSB alt, `ZF0` gMSB – MP-ID wird wie im
  UNB/NAD ersetzt (gleiche MP-ID -> gleicher Ersatz) (`regeln.js › cavMarktpartner`)
- `CAV+ZH9` (Code der Produkteigenschaft aus der Codeliste der Konfigurationen) bleibt unverändert, kein Fehlalarm
  im Restscanner (`regeln.js › cavCodes`)

## 0.1.6-prototyp – 14.12.2026

- `CAV+ZV4` (Wertedetails zum Produkt, UTILMD/ORDERS): Merkmalswert (DE7110) wird ersetzt – Ziffern durch Zufallsziffern,
  Buchstaben durch Zufallsbuchstaben (Groß-/Kleinschreibung bleibt), `-` und andere Zeichen bleiben; gleicher Wert ->
  gleicher Ersatz im Lauf (`regeln.js › cavGleicheForm`)

## 0.1.5-prototyp – 14.12.2026

- Zähler-/Gerätenummern: Ersatz `MG` + Zufallsziffern in Originallänge (statt `ZNR…997`), damit auch Nummern ab 6 Stellen
  vollständig ersetzt werden
- Fundstellen laut AHB/MIG: `RFF+MG`, `RFF+Z11`, `RFF+Z14` (Smartmeter-Gateway), `CAV+Z30` (Identifikation / Nummer des
  Gerätes), in ORDERS/QUOTES zusätzlich `RFF+Z09` (`regeln.js › rffZaehler`, `cavZaehler`)
- gleiche Gerätenummer -> gleicher Ersatz im ganzen Lauf; eingebettete Gerätenummern schon ab 6 Zeichen ersetzt
- Test „umbau.js identisch“ vergleicht unabhängig von Zeilenenden (CRLF unter Windows)

## 0.1.4-prototyp – 11.12.2026

- CCI-Regel nach Analyse (`docs/CCI_ANALYSE.md`): ersetzt werden nur frei belegte Werte, die einen Marktpartner bzw.
  das Netzgebiet verraten – Bilanzkreise (Z19, Z28, Z29), Bilanzierungsgebiet (Z20), Klimazone/Temperaturmessstelle
  (Z99/ZA0) und Definitionscodes (Z38, Z39, Z52, Z53); `regeln.js › cciErsetzen` jetzt mit Ersatzart je Qualifier
- `CCI+Z21` (Marktgebiet) bleibt unverändert (Korrektur gegenüber 0.1.2/0.1.3); Z18, Z23, Z41, Z60, Z67 und Code-CCI bleiben
- Positivliste: gelistete Regelzonen-EIC werden nicht gemeldet

## 0.1.3-prototyp – 11.12.2026

- DTM-Regel nach Formatcode DE2379 statt Qualifierliste (`docs/DTM_ANALYSE.md`): vollständige Daten
  (102, 203, 303, 304, 717, 719) werden verschoben; Jahr/Monat (602, 610), wiederkehrende Termine (104, 106),
  Zeitspannen (802–804), Uhrzeiten (401, 501) und Fristcode (Z01) bleiben unverändert und sind von der Leckprüfung ausgenommen
- Format 304 (mit Sekunden) wird unterstützt
- Warnung bei unbekanntem Datumsformat nennt den Qualifier (ohne Wert)
- `dtmBehalten` entfällt (ersetzt durch `datum.verschiebeFormate` / `datum.behalteFormate`)

## 0.1.2-prototyp – 11.12.2026

Nach dem ersten Testlauf mit einer echten UTILMD 55001:

- `DTM+Z20` (Turnusablesemonat) bleibt unverändert und ist von der Leckprüfung ausgenommen (`regeln.js › dtmBehalten`)
- `CCI` gilt als Code-Segment (keine Fehlalarme bei Ziffernfolgen); ersetzt werden nur `CCI+Z19` und `CCI+Z21`
  (`regeln.js › cciErsetzen`): EIC nach EIC-Muster, sonst erste 3 Zeichen + `DUMMY` + Ziffern bis zur Originallänge
- Befunde nennen zusätzlich den Segment-Qualifier (z. B. `CCI+Z19`), weiterhin ohne Werte
- Repository öffentlich: Hinweise zur Online-Version (GitHub Pages) in README und SICHERHEIT

## 0.1.1-prototyp – 11.12.2026

Sicherheitsaudit (`docs/SICHERHEITSAUDIT_20261211.md`):

- A1 (hoch): exakte ISO-8859-1-Dekodierung statt Windows-1252; Rundlaufprüfung der Ausgabebytes; kein Ersatzzeichen `?`
- A2: Restscanner meldet Ziffernfolgen ab 6 Stellen ohne Regel; `codeSegmente` (PIA) ohne Fehlalarm
- A3: synthetische Testdaten mit Drama Number und `.invalid`-Domains, Test dazu
- A4: Gesamtgrenze 500 MB, Zahlen über 15 Stellen abgelehnt, Prüfung auf endliche Werte
- A5: Speichern in Ordner überschreibt nichts
- A6: Trusted Types in der CSP
- A8/A9: Abbruch statt Ersatzzeichen beim Kodieren, Lesefehler werden gemeldet

## 0.1.0-prototyp – 11.12.2026

Erster Prototyp nach Anforderungen v0.9 (`docs/ANFORDERUNGEN.md`).

- Einlesen einzeln, ordnerweise und per Drag & Drop; Mail-/AS4-Rahmen werden entfernt
- Ersetzen nach Wert, gleich im ganzen Lauf: MaLo, MeLo (mit PLZ der Ersatzadresse), SR/TR/NeLo, Zähler,
  MP-Codes, EIC, Referenzen; eingebettete Kennungen (z. B. MeLo in Konfig-ID)
- Namen, Adressen, Kommunikation (Drama-Nummern, `.example`), Bank (IBAN mit gültiger Prüfsumme), Freitext
- Datumsversatz relativ zum Nachrichtendatum (+0 bis 3 Tage), Mengen mit Faktor/Rauschen, steigende Reihen
  über Differenzen, lange Reihen synthetisch
- Referenzen, Zeitstempel, Testkennzeichen über `umbau.js` (Kopie aus dem EdifactGenerator) mit Referenzuhr
- Prüfungen vor jeder Ausgabe: Struktur, Leck, Restscanner, Positivliste, Stimmigkeit; bis zu 10 Versuche
- Marktkonformer Dateiname, `.erwartung.json` je Datei, Protokoll ohne Originalwerte
- Ausgabe in frei gewählten Ordner (wenn vom Browser angeboten) oder als ZIP
- Freigegebene Typen: UTILMD, APERAK, CONTRL
