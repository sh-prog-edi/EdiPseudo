# Regeln für alle Nachrichtentypen

Stand: 14.12.2026 · EdiPseudo 0.2.0 · Grundlage: EdifactGenerator `*/pruef-ids/_form-meta.js` (Formatstand 202610). Ausgewertet wurden alle Segmente mit frei belegten Datenelementen (ohne Codeliste) in COMDIS, REMADV, INVOIC, UTILTS, PRICAT, ORDCHG, ORDRSP, QUOTES, REQOTE, INSRPT, IFTSTA, PARTIN, ORDERS, MSCONS, CONTRL und APERAK. Insgesamt sind das 597 Kombinationen aus Segment, Qualifier und freiem Datenelement.

Für UTILMD (Strom und Gas) gelten die bisherigen Regeln. DTM und CCI sind für alle Typen bereits in `DTM_ANALYSE.md` und `CCI_ANALYSE.md` ausgewertet.

## Übernommene Regeln (gelten für alle Typen)

| Bereich | Regel |
|---|---|
| UNB, BGM, UNH/UNT, IDE+24, DTM+137 | `baueUm()` (Referenzuhr, Testkennzeichen) |
| NAD | MP-ID nach MP-Muster; Namen, Adressen, Zusatzzeilen (DE3124) aus den Fantasiedaten |
| CTA, COM, FTX, FII | Ansprechpartner, Drama Numbers, `.example`, Platzhaltertext, Dummy-IBAN/BIC |
| LOC | MaLo/MeLo/SR/TR/NeLo/EIC nach Form; Regelzonen bleiben |
| RFF | Kennung nach Form, sonst Fantasie-Referenz gleicher Form |
| DTM | nach Formatcode (`DTM_ANALYSE.md`) |
| CCI, CAV | wie bisher (`CCI_ANALYSE.md`, `cavMarktpartner`, `cavGleicheForm`, `cavCodes`) |
| Ersetzen nach Wert | gleicher Wert ergibt im ganzen Lauf denselben Ersatz, auch als Teil anderer Felder |

## Neue Regeln aus der Auswertung

| Segment / Qualifier | Typ | Inhalt laut AHB | Behandlung |
|---|---|---|---|
| DOC el. 2 (DE1004) | REMADV, COMDIS, INSRPT | Rechnungs-/Dokument-/Vorgangsnummer | Fantasie-Referenz gleicher Form |
| CNI (DE1490) | IFTSTA | Vorgangsnummer | Fantasie-Referenz |
| EQD+Z01 (DE8260) | IFTSTA | Vorgangsnummer | Fantasie-Referenz |
| GIN+BN (DE7402) | QUOTES | Herstellernummer (Seriennummer) | Fantasie-Referenz |
| LOC+237 (DE3225, DE3223) | MSCONS, ORDERS | Bilanzkreis an/von | wie CCI-Bilanzkreis (EIC-Muster bzw. `THEDUMMY…`) |
| RFF+Z25 | PARTIN | Faxnummer | Drama Number (Fax) |
| RFF+AVC | ORDERS | Kundennummer beim Lieferanten | Fantasie-Referenz (Standardregel) |
| RFF+VA/FC | INVOIC, PARTIN | Steuer-/USt-Nummer | Fantasie-Referenz (Standardregel) |
| RFF+Z09 | ORDERS, QUOTES | Gerätenummer | `MG` + Ziffern in Originallänge |
| CAV+ZW0 / ZW1 | QUOTES | SIM-Kartennummer / Modem-Kennung IMSI | gleiche Form (Ziffern/Buchstaben zufällig) |
| CAV+ZV8 / ZV9 / ZW2 / ZW3 | QUOTES | Firmware, Hersteller-Typbezeichnung, TK-Provider, IP-Version | unverändert, von der Positivliste ausgenommen |
| IMD | PRICAT | Produktbeschreibung des Netzbetreibers | unverändert, von der Positivliste ausgenommen |
| LIN (DE1082, DE7140) | mehrere | Positionsnummer, Produkt-/Artikelnummer | unverändert (Code-Segment) |
| RFF+Z45, Z17, AUU | IFTSTA | Artikel-ID, Preisschlüsselstamm, Version | unverändert |
| RFF+Z03, AUU | ORDERS | Positionsnummer aus Angebot, Version | unverändert |
| RFF+Z23, Z46, Z49, Z53 | UTILTS | Rechenschritt-/Zeitraum-ID (Verweise innerhalb der Nachricht) | unverändert |
| RFF+APF | QUOTES | Verweis auf veröffentlichten Preiskatalog | unverändert |
| STS, AJT, SEQ+Z37, DLI, GID, UCS, UCD | mehrere | Prüfschritt-Codes, interne Nummern, Fehlerpositionen | unverändert |

## Mengen und Beträge

| Typ | Behandlung |
|---|---|
| MSCONS | Reihen je LIN/LOC (wechselnde Qualifier 220/67/201 … gehören zu einer Reihe). Zählerstände (steigend) über umgerechnete Differenzen, Lastgänge ab 10 Werten synthetisch, Null bleibt Null |
| INVOIC | Mengen (QTY+47) mit Faktor und Rauschen; **Preise (PRI), Prozentsätze (PCD), Steuersätze (TAX), zeitliche Mengen (QTY+136) und Korrekturfaktor (QTY+Z17) bleiben**. Beträge werden über die im Original erkannten Rechenbeziehungen neu berechnet (siehe unten) |
| REMADV, COMDIS | Beträge mit Dateifaktor; Überweisungsbetrag = geforderter Betrag, wenn im Original gleich; Summenbetrag = Σ der Dokumente |
| ORDRSP | MOA+Z02/Z03 (Mindest-/Höchstbetrag Sperrkosten, Tarifwerte) bleiben |
| ORDERS, UTILTS | Prozentangaben QTY+11 / QTY+Z40 bleiben |
| PRICAT | Preisblatt des Netzbetreibers: alle Mengen und Beträge bleiben |
| übrige | Mengen mit Faktor und Rauschen |

### Rechenbeziehungen INVOIC (`js/betraege.js`)

Erkannt wird jede Beziehung im **Original** mit 0,01 Toleranz je Summand und dann mit den neuen Werten wiederholt. Was keiner Beziehung folgt, wird mit dem Dateifaktor skaliert.

| Ebene | Beziehung |
|---|---|
| Position | `MOA+203` = Menge × Preis bzw. Menge × Preis × Tage bzw. Tage × Preis (Preisbasis berücksichtigt) |
| Position | `MOA+25` = `MOA+203`; `MOA+Z01` = `MOA+25` × Prozentsatz; `MOA+131` = ± `MOA+Z01` |
| Steuergruppe (SG52) | `MOA+125` = Σ `MOA+203` der Positionen gleichen Satzes (alternativ inkl. 131 bzw. abzüglich Z01); `MOA+161` = 125 × Satz; `MOA+115` = 113 × Satz bzw. 113 × Satz / (100 + Satz) |
| Kopf (SG50) | `MOA+77` = Σ125 + Σ161 (bzw. Σ203 + Σ161); `MOA+113` = Σ113 (bzw. Σ113 + Σ115); `MOA+Z01` = Σ Gemeinderabatt; `MOA+9` = 77 − 113 [− Z01] |

Vor jeder Ausgabe prüft die Stimmigkeitsprüfung jede erkannte Beziehung noch einmal. Ein Betrag, der aus unveränderten Größen folgt (z. B. Grundpreis × Tage), darf gleich bleiben und gilt nicht als Leck.

## Grenzen

- Die Rechenbeziehungen sind aus dem Aufbau der NN-Rechnung (PID 31002) laut AHB abgeleitet und nur damit getestet. Andere Rechnungsarten (z. B. Abschlags-, MSB-, Storno- oder Sonderrechnungen) wurden noch nicht mit Beispielen geprüft. Folgt ein Original einer anderen Formel, wird der betreffende Betrag nur skaliert. Summen, die darauf aufbauen und erkannt wurden, bleiben trotzdem stimmig.
- Die Regeln sind aus den AHB-Extraktionen abgeleitet und mit synthetischen Nachrichten getestet. Befunde aus echten Dateien bitte wie bisher mit Segment und Qualifier melden.
