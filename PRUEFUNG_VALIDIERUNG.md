# Prüfung und Validierung – EdiPseudo 0.2.1-prototyp

## 1. Automatische Tests

```powershell
Set-Location "E:\Werkzeuge\EdiPseudo"
$env:EDIGEN_PFAD = "E:\EdiGen\edigen\EdifactGenerator"
node tests\alle_tests.js
```

Erwartet: `64 bestanden, 0 fehlgeschlagen` (Stand bei Auslieferung).

## 2. Oberfläche mit synthetischen Beispielen

- [ ] `index.html` per Doppelklick öffnen. Kein Hinweis „fremder Rahmen“, die Version wird angezeigt.
- [ ] Alle 11 Dateien aus `tests\beispiele\` laden und **Pseudonymisieren** klicken. Alle zeigen „OK“.
- [ ] **Als ZIP herunterladen**: Die ZIP-Datei enthält 11 Ergebnisdateien und `PSEUDO_PROTOKOLL.md`, keine `.json`.
- [ ] Ordnerstruktur: einen Ordner mit Unterordnern (z. B. `TEST\55001`, `TEST\31002`) über **Ordner wählen** laden, verarbeiten, **In Ordner speichern** in einen leeren Ordner (z. B. `DSGVO`). Dort liegen `55001\…`, `31002\…` und `PSEUDO_PROTOKOLL.md` direkt im Zielordner; Dateien mit Befund fehlen.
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
