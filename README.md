# EdiPseudo

Lokales Werkzeug, das produktiv gelaufene, fehlerfreie EDIFACT-Nachrichten der Marktkommunikation so verändert, dass kein Rückschluss auf reale Personen, Anschlüsse oder Vorgänge möglich ist. Die Nachrichtenstruktur bleibt dabei unverändert. Die Ergebnisse dienen als „Goldstandard – pseudonymisiert“ für die Referenzsuite des EdifactGenerators.

**Stand:** 0.2.1-prototyp · Anforderungen: [`docs/ANFORDERUNGEN.md`](docs/ANFORDERUNGEN.md) (v0.9) · Sicherheit: [`docs/SICHERHEIT.md`](docs/SICHERHEIT.md), Audit: [`docs/SICHERHEITSAUDIT_20261211.md`](docs/SICHERHEITSAUDIT_20261211.md)

## Online-Version

<https://sh-prog-edi.github.io/EdiPseudo/> (sobald GitHub Pages für `main` / root aktiviert ist).
Auch online läuft die Verarbeitung vollständig im Browser; die CSP sperrt jeden Netzzugriff. Die Online-Seite lädt jedoch bei jedem Aufruf den aktuellen Code aus `main`. **Echte Produktivdaten daher mit der lokalen Kopie eines Tags verarbeiten**; die Online-Version ist für Vorführung und Tests mit den synthetischen Beispielen gedacht.

## Benutzung

1. `index.html` per Doppelklick in Chrome oder Edge öffnen. Es gibt keinen Server und keine Installation, die Seite hat keinen Netzzugriff.
2. Dateien oder einen Ordner laden (Schaltfläche oder Drag & Drop).
3. **Pseudonymisieren** klicken. Jede Datei durchläuft die Prüfungen. Bei einem Befund wird sie nicht ausgegeben, und die Tabelle zeigt Segment und Position (nie einen Wert).
4. **In Ordner speichern** (falls der Browser das unter `file://` anbietet) oder **Als ZIP herunterladen**.
5. Die Ergebnisse sichten und dann **selbst** ins Zielverzeichnis übertragen, z. B. `E:\EdiGen\referenznachrichten\`.
6. **Arbeitsspeicher leeren**: Die Seite wird neu geladen, alle Zuordnungen sind verworfen.

Ergebnis im gewählten Zielordner (bzw. im ZIP):
- die pseudonymisierten Übertragungsdateien `Nachrichtentyp_Anwendungsreferenz_von_an_yyyymmdd_DAR.txt`, **nur fehlerfreie**, in **derselben Unterordnerstruktur wie die Quelle** (Beispiel: Quelle `TEST\55001\…`, `TEST\55002\…` → Ziel `DSGVO\55001\…`, `DSGVO\55002\…`)
- `PSEUDO_PROTOKOLL.md` direkt im Zielordner: Zusammenfassung und eine Zeile je Datei (Ordner, Ergebnisname, Typ, Prüf-ID, Ersetzungen, Prüfungen, Warnungen), ohne Originalwerte und ohne Originaldateinamen

## Was ersetzt wird (Kurzfassung)

| Daten | Ersatz |
|---|---|
| MaLo | `555` + 5 Zufallsziffern + `987` |
| MeLo | `DE555000` + PLZ der Ersatzadresse + `DUMMY000` + 9 Zufallsziffern + `997` |
| SR/TR/NeLo | Anfangsbuchstabe + `555` + 4 Zufallsziffern + `997` |
| Zähler-/Gerätenummern | `MG` + Zufallsziffern in Originallänge (RFF+MG/Z11/Z14, CAV+Z30; ORDERS/QUOTES RFF+Z09) |
| MP-Codes (UNB, NAD, CAV+Z88/Z89/Z90/Z91/ZB4/ZF0) | `99555`/`98555` + 5 Zufallsziffern + `997` bzw. `4555` + 6 Zufallsziffern + `997` |
| EIC | erste 3 Zeichen + `DUMMY` + 7 Ziffern + `X` (Regelzonen bleiben) |
| Namen, Adressen | aus `daten/fantasie_daten.js` (PLZ 00xxx, erfunden) |
| Telefon/Fax/Mobil | Drama Numbers der Bundesnetzagentur mit Endung 997 bzw. 97 |
| E-Mail, Internet | `….example` |
| Bank | Dummy-IBAN (gültige Prüfsumme), `DUMYDEFF(XXX)` |
| Freitext | `Platzhaltertext` |
| CAV+ZV4 (Wertedetails zum Produkt) | Ziffern → Zufallsziffern, Buchstaben → Zufallsbuchstaben, `-` bleibt |
| CCI Bilanzkreis (Z19, Z28, Z29), Bilanzierungsgebiet (Z20) | EIC-Muster bzw. erste 3 Zeichen + `DUMMY` + Ziffern |
| CCI Klimazone/Temperaturmessstelle (Z99/ZA0), Definitionscodes (Z38, Z39, Z52, Z53) | gleiche Länge und Zeichenart; übrige CCI bleiben ([`docs/CCI_ANALYSE.md`](docs/CCI_ANALYSE.md)) |
| Referenzen | `umbau.js` (DAR aus Referenzuhr), sonstige Referenzen gleiche Form |
| Datumswerte | vollständige Daten (Format 102/203/303/304/717/719) um den Abstand zum neuen Nachrichtendatum verschoben (+0 bis 3 Tage); Jahr, Monat, wiederkehrende Termine, Zeitspannen, Uhrzeiten bleiben ([`docs/DTM_ANALYSE.md`](docs/DTM_ANALYSE.md)) |
| Mengen | Faktor 0,50–0,90 und ±5 %; steigende Reihen über Differenzen; ab 10 Werten synthetisch |

## Aufbau

```
index.html            Oberfläche (strenge CSP, keine Inline-Skripte)
css/edipseudo.css
js/umbau.js           unveränderte Kopie aus dem EdifactGenerator (_engine/umbau.js)
js/zufall.js          crypto.getRandomValues
js/muster.js          Ersatzmuster und Formerkennung
js/kern.js            Verarbeitung einer Datei
js/pruefungen.js      Struktur, Leck, Restscanner, Positivliste, Stimmigkeit
js/zip.js             ZIP-Schreiber (store)
js/oberflaeche.js     Bedienung
daten/regeln.js       Regeln, Freigaben, Grenzen, erlaubte Wörter (editierbar)
daten/fantasie_daten.js  Adressen, Namen, Kommunikation (editierbar)
tests/alle_tests.js   Tests (nur synthetische Nachrichten)
```

Die Daten- und Regeldateien liegen als `.js` vor, weil die Seite unter `file://` keine Dateien nachladen darf. Der Inhalt nach der Zuweisung ist reines JSON und lässt sich direkt bearbeiten.

## Tests

```powershell
Set-Location "E:\Werkzeuge\EdiPseudo"
$env:EDIGEN_PFAD = "E:\EdiGen\edigen\EdifactGenerator"
node tests\alle_tests.js
```

Mit `EDIGEN_PFAD` prüft ein Test zusätzlich, ob `js/umbau.js` noch mit dem EdifactGenerator übereinstimmt.

## Grenzen des Prototyps

- **Alle Nachrichtentypen sind freigegeben** (Regeln: `docs/TYPEN_ANALYSE.md`). Die INVOIC-Rechenbeziehungen sind bisher nur am Aufbau der NN-Rechnung getestet.
- **NAD-Komponenten** (Name, Straße, Hausnummer, Ort, Ortsteil) werden nach Position und Form erkannt. Das muss noch gegen MIG UTILMD S2.x abgeglichen werden. Was nicht erfasst wird, fängt die Positivliste ab.
- **Katasterangaben und Geokoordinaten** haben noch keine Ersetzungsregel. Der Restscanner erkennt die typischen Muster und hält die Datei zurück.
- **Positivliste:** Unbekannte Fachwörter führen zu einem Befund. Dann `daten/regeln.js › erlaubteWoerter` ergänzen.
- Ob **„In Ordner speichern“** angeboten wird, hängt vom Browser ab. Der ZIP-Download geht immer.

## Herkunft

`js/umbau.js` stammt aus dem EdifactGenerator (`_engine/umbau.js`, MIT-Lizenz, gleicher Autor) und wird nicht verändert.
