# Prüfung und Validierung – EdiPseudo 0.1.2-prototyp

## 1. Automatische Tests

```powershell
Set-Location "E:\Werkzeuge\EdiPseudo"
$env:EDIGEN_PFAD = "E:\EdiGen\edigen\EdifactGenerator"
node tests\alle_tests.js
```

Erwartet: `46 bestanden, 0 fehlgeschlagen` (Stand bei Auslieferung).

## 2. Oberfläche mit synthetischen Beispielen

- [ ] `index.html` per Doppelklick öffnen. Kein Hinweis „fremder Rahmen“, die Version wird angezeigt.
- [ ] Die drei Dateien aus `tests\beispiele\` laden und **Pseudonymisieren** klicken. Alle drei zeigen „OK“.
- [ ] **Als ZIP herunterladen**: Die ZIP-Datei enthält 3 Ergebnisdateien, 2 `.erwartung.json` (CONTRL hat keine Prüf-ID) und `PSEUDO_PROTOKOLL.md`.
- [ ] Im Protokoll stehen keine Originaldateinamen und keine Werte aus den Beispielen.
- [ ] Die Browser-Konsole (F12) zeigt keine CSP-Fehler und keine Ausgaben.
- [ ] Falls angeboten: **In Ordner speichern** in einen leeren Testordner.
- [ ] **Arbeitsspeicher leeren** lädt die Seite neu, die Liste ist leer.

## 3. Erste echte Datei (nur lokal, nach Freigabe)

- [ ] Eine einzelne, unkritische UTILMD verarbeiten.
- [ ] Ergebnis im Editor neben das Original legen. Gleiche Segmentfolge? Keine Namen, Adressen, IDs oder Rufnummern aus dem Original?
- [ ] Bei einem Befund „Positivliste“: Segment ansehen. Ist es ein Fachwort, in `daten\regeln.js › erlaubteWoerter` aufnehmen. Ist es personenbezogen, Regel ergänzen (bitte melden, mit Segment und Position, ohne Wert).
- [ ] Ergebnis in die Referenzsuite übertragen und `npm run referenz` im EdifactGenerator ausführen.

## 4. Bekannte offene Punkte

Siehe `README.md › Grenzen des Prototyps`.
