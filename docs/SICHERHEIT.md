# EdiPseudo – IT-Sicherheit und Datenschutz im Code

Stand: 0.1.0-prototyp · 11.12.2026

## Bedrohungsmodell

| Risiko | Maßnahme | Nachweis |
|---|---|---|
| Daten verlassen den Rechner | CSP `default-src 'none'`, `connect-src 'none'`, `form-action 'none'`; kein `fetch`/XHR/WebSocket/Beacon; keine externen URLs | Test „Kein innerHTML/eval/Netz …“, „Keine externen URLs“, „strenge CSP“ |
| Skripteinschleusung über Dateiinhalte (XSS) | Ausgabe nur per `textContent`; kein `innerHTML`, `eval`, `new Function`; keine Inline-Skripte/-Handler; CSP ohne `unsafe-inline`/`unsafe-eval` | Quelltext-Tests |
| Clickjacking | Einbettschutz (`js/einbettschutz.js`): Seite bleibt im fremden Rahmen verdeckt und öffnet sich als Hauptfenster (`frame-ancestors` wirkt per Meta-Tag nicht) | Sichtprüfung |
| Rückrechnung von Originalwerten | Ersatzwerte aus `crypto.getRandomValues`, nie aus dem Original abgeleitet (kein Hash, kein Seed) | Test „Zwei Läufe → unterschiedliche Ersatzwerte“ |
| Zuordnungstabelle bleibt liegen | Zuordnung, Faktor, Rauschen, Datumsversatz nur im Arbeitsspeicher; keine Speicherung im Browser (`localStorage`, `sessionStorage`, `IndexedDB`); „Arbeitsspeicher leeren“ lädt die Seite neu | Quelltext-Test |
| Werte in Protokoll, Meldungen, Konsole | Protokoll mit laufender Nummer statt Originaldateiname; Befunde nennen nur Segment/Element/Komponente; keine `console`-Aufrufe | Test „Fehlermeldungen enthalten keine Originalwerte“ |
| Übersehene personenbezogene Daten | Leckprüfung (Originalwerte, Teilstrings, Dateiname), Restscanner (Kennungs-, IBAN-, E-Mail-, Rufnummern-, Geo-, Flurstück-Muster), Positivliste für Text; bei Befund keine Ausgabe | Tests „Positivliste“, „Restscanner“ |
| Zip-Slip / unsichere Dateinamen | Dateinamen auf `[A-Za-z0-9._-]` bereinigt, ohne Pfadanteile | Test „ZIP: … sichere Namen“ |
| Ressourcen-Erschöpfung | Grenzen je Datei (20 MB) und Anzahl (5.000) in `daten/regeln.js` | – |
| Prototyp-Verschmutzung | `Map`/`Set` bzw. `Object.create(null)` für datengetriebene Schlüssel | Codeprüfung |
| ReDoS | nur lineare reguläre Ausdrücke ohne verschachtelte Quantoren; Zerlegung zeichenweise (`umbau.js`) | Codeprüfung |
| Echte Daten im Repository | `.gitignore` schließt `*.edi`, `*.zip`, `ausgabe/`, `originale/`, `referenznachrichten/` aus (Ausnahme: `tests/beispiele/`); Tests nur mit synthetischen Nachrichten | `.gitignore` |
| Veraltete Kopie von `umbau.js` | Hash-Abgleich mit dem EdifactGenerator | Test „umbau.js identisch“ |

## Organisatorisch (außerhalb des Codes)

- Freigabe durch den Verantwortlichen der Originaldaten und Vereinbarkeitsprüfung (Art. 6 Abs. 4 DSGVO), Vermerk im Verzeichnis der Verarbeitungstätigkeiten (Art. 30)
- Originale nicht unverschlüsselt auf Wechseldatenträgern ablegen (z. B. BitLocker To Go); nach der Verarbeitung löschen
- Ergebnisse nur lokal; Transfer ins Zielverzeichnis erst nach Sichtprüfung
- Repository **privat** halten
