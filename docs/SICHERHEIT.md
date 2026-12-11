# EdiPseudo – IT-Sicherheit und Datenschutz im Code

Stand: 0.1.2-prototyp · 11.12.2026 · Audit: [`SICHERHEITSAUDIT_20261211.md`](SICHERHEITSAUDIT_20261211.md)

## Bedrohungsmodell

| Risiko | Maßnahme | Nachweis |
|---|---|---|
| Daten verlassen den Rechner | CSP `default-src 'none'`, `connect-src 'none'`, `form-action 'none'`; kein `fetch`/XHR/WebSocket/Beacon; keine externen URLs | Test „Kein innerHTML/eval/Netz …“, „Keine externen URLs“, „strenge CSP“ |
| Skripteinschleusung über Dateiinhalte (XSS) | Ausgabe nur per `textContent`; kein `innerHTML`, `eval`, `new Function`; keine Inline-Skripte/-Handler; CSP ohne `unsafe-inline`/`unsafe-eval`; Trusted Types erzwungen | Quelltext-Tests, Test A6 |
| Verfälschte Ausgabe durch Zeichensatz | exakte ISO-8859-1-Dekodierung Byte für Byte; Rundlaufprüfung der Ausgabebytes; Abbruch statt Ersatzzeichen | Tests A1 |
| Clickjacking | Einbettschutz (`js/einbettschutz.js`): Seite bleibt im fremden Rahmen verdeckt und öffnet sich als Hauptfenster (`frame-ancestors` wirkt per Meta-Tag nicht) | Sichtprüfung |
| Rückrechnung von Originalwerten | Ersatzwerte aus `crypto.getRandomValues`, nie aus dem Original abgeleitet (kein Hash, kein Seed) | Test „Zwei Läufe → unterschiedliche Ersatzwerte“ |
| Zuordnungstabelle bleibt liegen | Zuordnung, Faktor, Rauschen, Datumsversatz nur im Arbeitsspeicher; keine Speicherung im Browser (`localStorage`, `sessionStorage`, `IndexedDB`); „Arbeitsspeicher leeren“ lädt die Seite neu | Quelltext-Test |
| Werte in Protokoll, Meldungen, Konsole | Protokoll mit laufender Nummer statt Originaldateiname; Befunde nennen nur Segment/Element/Komponente; keine `console`-Aufrufe | Test „Fehlermeldungen enthalten keine Originalwerte“ |
| Übersehene personenbezogene Daten | Leckprüfung (Originalwerte, Teilstrings, Dateiname), Restscanner (Kennungs-, IBAN-, E-Mail-, Rufnummern-, Geo-, Flurstück-Muster, Ziffernfolgen ab 6 Stellen), Positivliste für Text; bei Befund keine Ausgabe | Tests „Positivliste“, „Restscanner“ |
| Zip-Slip / unsichere Dateinamen | Dateinamen auf `[A-Za-z0-9._-]` bereinigt, ohne Pfadanteile | Test „ZIP: … sichere Namen“ |
| Ressourcen-Erschöpfung | Grenzen je Datei (20 MB), Anzahl (5.000) und gesamt (500 MB) in `daten/regeln.js`; Zahlen über 15 Stellen abgelehnt | Test A4 |
| Überschreiben vorhandener Dateien | Speichern in Ordner bricht bei gleichnamiger Datei ab | Codeprüfung |
| Prototyp-Verschmutzung | `Map`/`Set` bzw. `Object.create(null)` für datengetriebene Schlüssel | Codeprüfung |
| ReDoS | nur lineare reguläre Ausdrücke ohne verschachtelte Quantoren; Zerlegung zeichenweise (`umbau.js`) | Codeprüfung |
| Echte Daten im Repository | `.gitignore` schließt `*.edi`, `*.zip`, `ausgabe/`, `originale/`, `referenznachrichten/` aus (Ausnahme: `tests/beispiele/`); Tests nur mit synthetischen Nachrichten | `.gitignore` |
| Veraltete Kopie von `umbau.js` | Hash-Abgleich mit dem EdifactGenerator | Test „umbau.js identisch“ |

## Organisatorisch (außerhalb des Codes)

- Freigabe durch den Verantwortlichen der Originaldaten und Vereinbarkeitsprüfung (Art. 6 Abs. 4 DSGVO), Vermerk im Verzeichnis der Verarbeitungstätigkeiten (Art. 30)
- Originale nicht unverschlüsselt auf Wechseldatenträgern ablegen (z. B. BitLocker To Go); nach der Verarbeitung löschen
- Ergebnisse nur lokal; Transfer ins Zielverzeichnis erst nach Sichtprüfung
- Repository ist **öffentlich** (nur Code, Fantasiedaten, synthetische Tests); Zwei-Faktor-Anmeldung und Branch-Schutz für `main`, weil die Online-Version (GitHub Pages) stets den aktuellen Stand von `main` ausliefert
- Echte Produktivdaten mit der lokalen Kopie eines Tags verarbeiten, nicht mit der Online-Version
- Echte Daten in eigenem Browserprofil ohne Erweiterungen verarbeiten (Audit A10)
