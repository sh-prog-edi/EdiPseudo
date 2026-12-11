# Sicherheitsaudit EdiPseudo – 11.12.2026

Geprüfter Stand: 0.1.0-prototyp (Commit 058619a) · Ergebnis: 0.1.1-prototyp
Methode: Quelltextdurchsicht aller eigenen Module, Bedrohungsmodell aus `docs/SICHERHEIT.md`, gezielte Reproduktion in Node und Chrome (`file://`), Regressionstests in `tests/alle_tests.js` (Abschnitt „Sicherheitsaudit 11.12.2026“).
`js/umbau.js` wird als unveränderte Kopie aus dem EdifactGenerator geführt und ist dort bereits auditiert (SEC-/ASEC-Befunde). Hier wurde nur seine Verwendung geprüft.

## Zusammenfassung

| Nr. | Bereich | Schwere | Befund | Stand |
|---|---|---|---|---|
| A1 | Integrität | **Hoch** | Latin-1-Dekodierung per `TextDecoder("iso-8859-1")` liest nach WHATWG-Standard Windows-1252 (0x80 → €). Beim Zurückschreiben wurde daraus `?`, das EDIFACT-Freigabezeichen. Das geschah **nach** den Prüfungen, verfälschte die Ausgabedatei also unbemerkt. | behoben |
| A2 | Datenschutz | **Mittel** | Rein numerische oder überwiegend numerische Kennungen in Feldern ohne Regel (z. B. Kundennummer `K-4711234` in CAV) wurden weder vom Restscanner (nur feste Längen) noch von der Positivliste (nur Buchstabenfolgen) erkannt. Zusätzlich lösten 13-stellige Produktcodes in PIA einen Fehlalarm als „MP-Code“ aus. | behoben |
| A3 | Datenschutz/Testdaten | Niedrig | Synthetische Testnachrichten enthielten eine Rufnummer mit echter Ortsnetzvorwahl (0551) und E-Mail-Domains unter `.de`, die real existieren könnten. | behoben |
| A4 | Verfügbarkeit | Niedrig | Keine Gesamtgrenze für geladene Daten; Zahlenwerte mit sehr vielen Stellen konnten zu `Infinity` werden, ohne dass die Stimmigkeitsprüfung anschlug. | behoben |
| A5 | Integrität | Niedrig | „In Ordner speichern“ überschrieb gleichnamige Dateien im gewählten Ordner ohne Nachfrage. | behoben |
| A6 | Härtung | Niedrig | CSP ohne Trusted Types; eine künftige Code-Änderung mit `innerHTML` o. Ä. wäre nur durch Tests aufgefallen. | behoben |
| A7 | Datenschutz | Niedrig | Positivliste lässt Großbuchstaben-Wörter bis 3 Zeichen und alle bereits vergebenen Fantasiewerte zu. Sehr kurze Namen (z. B. `WU`) oder ein realer Vorname, der zufällig auch im Fantasiepool steht, könnten in Feldern ohne Regel durchrutschen. | akzeptiert, dokumentiert |
| A8 | Integrität | Info | `kodiere()` ersetzte Zeichen außerhalb ISO-8859-1 stillschweigend durch `?`. | behoben (Abbruch statt Ersatz) |
| A9 | Robustheit | Info | Ein Lesefehler beim Laden einer Datei brach die Ladekette ohne Meldung ab. | behoben |
| A10 | Betrieb | Info | Browser-Erweiterungen können Seiteninhalte lesen, auch unter `file://`, wenn ihnen das erlaubt ist. | Empfehlung |
| A11 | Lieferkette | Info | `daten/regeln.js` und `daten/fantasie_daten.js` sind ausführbares JavaScript (wegen `file://`). Eine untergeschobene Fassung könnte Code ausführen. | akzeptiert, dokumentiert |

Keine Befunde in diesen Bereichen: Netzabfluss, Skripteinschleusung (XSS), Rückrechenbarkeit der Ersatzwerte, Speicherung im Browser, Werte in Meldungen/Protokoll/Konsole, ZIP-Dateinamen, Prototyp-Verschmutzung, ReDoS.

## Einzelheiten und Maßnahmen

### A1 – Kodierung (Hoch)
- **Ursache:** Der Standard ordnet `iso-8859-1` dem Decoder für `windows-1252` zu. Bytes 0x80–0x9F werden zu Zeichen über U+00FF und lassen sich mit Latin-1 nicht mehr zurückschreiben.
- **Reproduktion:** Byte 0x80 wird zu U+20AC und beim Kodieren zu 0x3F (`?`).
- **Maßnahme:**
  - `kern.js` dekodiert jetzt exakt Byte für Byte (`latin1()`).
  - `kodiere()` bricht bei Zeichen über U+00FF ab, statt sie zu ersetzen.
  - `verarbeite()` kodiert selbst und prüft einen **Rundlauf**: Die Bytes müssen exakt den geprüften Text ergeben, sonst wird die Datei nicht ausgegeben.
  - Die Oberfläche übernimmt nur noch die geprüften Bytes.
- **Tests:** „A1: Bytes 0x80–0x9F …“, „A1: Ergebnis-Bytes …“.

### A2 – Ziffernfolgen ohne Regel (Mittel)
- **Maßnahme:** Der Restscanner meldet jede Ziffernfolge ab 6 Stellen, die kein erzeugter Wert ist.
- **Ausgenommen sind:**
  - UNB-Datum/-Uhrzeit,
  - Zahlensegmente (QTY, MOA, PRI, DTM, CNT),
  - beibehaltene RFF-Werte (Prüf-ID),
  - **Code-Segmente** laut `regeln.js › codeSegmente` (zunächst `PIA`; dadurch auch kein Fehlalarm mehr bei Produktcodes).
- **Tests:** „A2: Ziffernfolge ohne Regel …“, „A2: Produktcode in PIA …“.

### A3 – Testdaten
- Rufnummer auf eine Drama Number umgestellt (`0221 4710 123`), E-Mail-Domains auf `.invalid` (RFC 2606).
- Ein Test verhindert künftig reale Domain-Endungen und Rufnummern außerhalb der Drama Numbers in `tests/beispiele/`.

### A4 – Grenzen
- `regeln.js › grenzen.maxGesamtBytes` (500 MB) begrenzt die Gesamtmenge.
- Zahlenwerte mit mehr als 15 Stellen werden abgelehnt, weil sie sich nicht genau umrechnen lassen.
- Die Stimmigkeitsprüfung meldet nicht endliche Werte.

### A5 – Kein Überschreiben
- Vor dem Speichern prüft das Tool alle Zieldateinamen. Ist einer vorhanden, bricht es ab, ohne etwas zu schreiben, und bittet um einen leeren Ordner.

### A6 – Trusted Types
- CSP ergänzt um `require-trusted-types-for 'script'; trusted-types 'none'`. Der Browser blockiert damit jede Zuweisung an HTML-Senken (`innerHTML` u. a.) grundsätzlich.
- In Chrome geprüft: keine Verstöße, keine Konsolenmeldungen.

### A7 – Positivliste (akzeptiert)
Eine Verschärfung (z. B. auch 2–3 Buchstaben prüfen) würde viele Qualifier und Codes treffen. Das Restrisiko ist gering: Es betrifft nur Felder **ohne** Regel, und ein einzelner Vorname oder ein Kürzel identifiziert niemanden. Es bleibt bei der Sichtprüfung vor dem Transfer.

### A10 – Empfehlung Betrieb
Echte Daten in einem eigenen Browserprofil ohne Erweiterungen verarbeiten:

```powershell
Start-Process "msedge.exe" -ArgumentList "--user-data-dir=E:\Werkzeuge\EdiPseudo-Profil", "--disable-extensions", "E:\Werkzeuge\EdiPseudo\index.html"
```

Das Profilverzeichnis enthält keine Ergebnisdaten (das Werkzeug speichert nichts im Browser), sollte aber nicht im Repository liegen.

### A11 – Daten-/Regeldateien (akzeptiert)
`file://` erlaubt kein Nachladen von JSON. Die Dateien nur selbst bearbeiten, nie aus fremden Quellen übernehmen. Änderungen laufen über Git und sind damit nachvollziehbar.

## Ergebnis

Alle Befunde mit Handlungsbedarf (A1–A6, A8, A9) sind in 0.1.1-prototyp behoben und durch Tests abgesichert (41 Tests, alle bestanden). A7 und A11 sind bewusst akzeptiert, A10 ist eine Betriebsempfehlung.
