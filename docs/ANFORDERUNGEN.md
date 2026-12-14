# EdiPseudo – Anforderungsübersicht (v0.9)

**Produktive EDIFACT-Nachrichten anonymisieren → „Goldstandard – pseudonymisiert“ für den EdifactGenerator**

Stand: 11.12.2026 · Status: Findungsphase abgeschlossen, bereit für Phase 1

---

## 1. Ziel

- Eingabe: produktiv gelaufene, fehlerfreie EDIFACT-Dateien (einzeln oder ordnerweise).
- Ausgabe: dieselben Dateien mit **unveränderter Nachrichtenstruktur** (Segmente, Reihenfolge, Qualifier, Element-/Komponentenanzahl) und marktkonformem Dateinamen.
- Zweck: Die Dateien sichern die **Struktur** ab. Jede Nachricht bleibt **in sich stimmig** (Summen, Steuern, Zählerstandsverläufe, zeitliche Reihenfolge). Nicht verlangt werden Prüfziffern und die Verknüpfung zwischen verschiedenen Nachrichten.
- Ziel im Sinne der DSGVO: **faktische Anonymität**, auch gegenüber dem Ursprungsbetrieb, der die Originale besitzt.

## 2. Rahmen

- Eine HTML-Seite mit Vanilla JavaScript, Aufruf per Doppelklick (`file://`), kein Server.
- Keine Netzzugriffe (CSP `connect-src 'none'`), keine externen Bibliotheken, keine Speicherung im Browser (`localStorage`, `IndexedDB`).
- Eigenständig: Benötigte Module aus dem EdifactGenerator werden **kopiert**, nicht eingebunden (`umbau.js`, `dateiname()` aus `nachricht-speichern.js`). Ein Hash-Abgleich meldet, wenn Kopie und Original auseinanderlaufen.
- Ablage Werkzeug: `E:\Werkzeuge\EdiPseudo\`.
- Ablage Ergebnisse: **frei wählbarer lokaler Ausgabeordner**, kein fest eingestellter Pfad. Auswahl in der Oberfläche:
  - per Ordnerauswahl (File System Access API, `showDirectoryPicker`), wenn der Browser sie unter `file://` anbietet – dann schreibt das Tool direkt in den gewählten Ordner;
  - sonst als ZIP-Download über den Speichern-Dialog des Browsers an einen frei gewählten Ort.
- Der Ausgabeordner ist ein **Zwischenstand**. Erst nach eigener Sichtprüfung überträgst du die Ergebnisse von Hand in das eigentliche Zielverzeichnis (z. B. das Referenzverzeichnis der EdiGen-Suite, Standard `E:\EdiGen\referenznachrichten\`, übersteuerbar per `EDIGEN_REFERENZEN`). Erst damit stehen sie dem Generator zur Verfügung. Das Tool kennt das Zielverzeichnis nicht; der Transfer ist ein eigener, bewusster Schritt. **Keine Veröffentlichung.**
- Zu jeder Ergebnisdatei wird eine `<datei>.erwartung.json` mit `{ "pruefi": "<Prüf-ID aus RFF+Z13>", "fehlerfrei": true }` erzeugt; die Referenzsuite prüft damit die Erkennung gegen die Erwartung.

## 3. Grundregeln der Ersetzung

1. **Zufall statt Ableitung:** Ersatzwerte werden mit `crypto.getRandomValues` erzeugt, nie aus dem Originalwert berechnet (kein Hash).
2. **Ersetzen nach Wert:** Jeder erfasste Originalwert wird in der ganzen Datei durch sein Pseudonym ersetzt, auch als Teil eines anderen Feldes (z. B. MeLo in einer Konfig-ID). Gleicher Originalwert ergibt im ganzen Lauf denselben Ersatzwert.
3. **Keine Zuordnungstabelle:** Die Zuordnung Original → Ersatz besteht nur während des Laufs im Arbeitsspeicher und wird danach verworfen.
4. **Gleiche Form:** Ersatzwerte haben dieselbe Länge und Zeichenart wie das Original (oder das vereinbarte Muster), damit die Struktur erhalten bleibt.
5. **Maskierung:** EDIFACT-Steuerzeichen (`+ : ' ?`) in Ersatzwerten werden freigestellt.

---

## 4. Zu ändernde Daten

### 4.1 Kennungen

| Datenart | Fundstellen (Beispiele) | Ersatzmuster |
|---|---|---|
| MaLo-ID (11) | LOC, RFF, IDE | `555` + 5 Zufallsziffern + `987` |
| MeLo-ID (33) | LOC, RFF | `DE` + `555000` (Netzbetreiber) + **PLZ** (5) + `DUMMY000` + 9 Zufallsziffern + `997` = 2 + 6 + 5 + 8 + 9 + 3 = 33 Zeichen. PLZ = Ersatz-PLZ der zugehörigen Ersatzadresse (00xxx aus `fantasie_daten.js`); ohne Adressbezug eine PLZ aus dem Pool. Gleiche MeLo ergibt im ganzen Lauf dieselbe Ersatz-MeLo |
| SR-, TR-, NeLo-ID, Tranchen, MaBiS-ZP u. ä. (alle übrigen LOC-IDs) | LOC, RFF | Muster nach Form der ID, Anfangsbuchstabe (C/D/E) bleibt, Rest Dummy-Muster |
| Zähler, Mengenumwerter, Wandler, Smart-Meter-Gateway, Steuerbox (Gerätenummer) | RFF+MG/Z11/Z14, CAV+Z30 (UTILMD), RFF+MG (MSCONS), RFF+Z09 (ORDERS/QUOTES) | `MG` + Zufallsziffern, Gesamtlänge wie im Original |
| Konfig-ID / Lokationsbündel mit eingebetteter MeLo/MaLo | SEQ, RFF | eingebettete ID wird durch ihr Pseudonym ersetzt (Regel 2) |
| MP-Code BDEW | UNB S002/S003, alle NAD-Rollen | `99555` + 5 Zufallsziffern + `997` |
| MP-Code DVGW | dto. | `98555` + 5 Zufallsziffern + `997` |
| MP-Code GS1/GLN | dto. | `4555` + 6 Zufallsziffern + `997` |
| Bilanzkreis (EIC) | Bilanzierungsangaben | `11XDUMMY` + 7 Zufallsziffern + Prüfzeichen |
| Bilanzierungsgebiet (EIC) | dto. | `11YDUMMY` + 7 Zufallsziffern + Prüfzeichen |
| Temperaturmessstelle, Klimazone (Gas) | dto. | Dummy-Wert gleicher Länge und Zeichenart |
| Netzbetreibereigene Lastprofil-Bezeichnung | dto. | Dummy-Wert (Standardprofile H0, G0 … bleiben) |

Prüfziffer bzw. Prüfzeichen bei MP-Codes und EIC: Standard ist ein fester Platzhalter. Per Schalter wird stattdessen die korrekte Prüfziffer berechnet.

### 4.2 Personen- und Kundendaten

Quelle der Fantasiedaten: `daten/fantasie_daten.js` (60 Adressen, 24 Katasterangaben, 12 Geokoordinaten, Namenspools für Personen und Firmen, Kommunikationsvorgaben; nur ASCII, PLZ-Bereich 00xxx, max. 35 Zeichen).

| Datenart | Fundstellen | Ersatz |
|---|---|---|
| Namen (Kunden und Ansprechpartner der Marktpartner) | NAD, CTA | Fantasienamen aus der Datei; Person (Z01) bleibt Person, Firma (Z02) bleibt Firma |
| Telefon (TE) | COM | Drama Numbers der Bundesnetzagentur mit Endung 997: `030 23125 997`, `069 90009 997`, `089 99998 997` |
| Fax (FX) | COM | `040 66969 997`, `0221 4710 997` |
| Mobil | COM | `0171 3920097`, `0176 04069097` (Endung 997 in diesen Bereichen nicht möglich, daher 97) |
| E-Mail (EM) | COM | Domain `.example` (RFC 2606): Person `vorname.nachname@ort.example` aus dem Ersatznamen/-ort; Firma `kontakt@firmenkurzname.example`; Ansprechpartner Marktpartner `vorname.nachname@firmenkurzname.example`; Funktionspostfach (z. B. `edifact@`, `mako@`) behält den Teil vor dem @ |
| Internetadresse, sonstige COM-Arten | COM | `https://www.firmenkurzname.example` bzw. `kontakt@beispiel.example` mit Warnung |
| Schreibweise | COM | Rufnummern folgen dem Original (`+49` bzw. `0`, Leer-/Trennzeichen); Art der Verbindung (TE/FX/EM …) bleibt. Weil es nur wenige Nummern gibt, können verschiedene Originalnummern dieselbe Ersatznummer erhalten – für die Struktur unerheblich |
| Adressen | NAD | erfundene Adressen aus der Datei; gleiche Originaladresse ergibt gleiche Ersatzadresse |
| Katasterangaben, Geokoordinaten | UTILMD | Fantasiewerte aus der Datei |
| Geburtsdatum | – | kommt laut AHB in keinem DTM vor (`docs/DTM_ANALYSE.md`) |
| Kundennummer, Vertragskonto | RFF | Zufallswert gleicher Länge und Zeichenart |
| Bankverbindung (IBAN, BIC, Kontoinhaber) | FII | Dummy-IBAN und Dummy-BIC; Kontoinhaber aus dem Namenspool |
| USt-IdNr., Steuernummer | RFF | Dummy gleichen Formats |
| Freitext | FTX, teils IMD/CAV | Platzhaltertext |

### 4.3 Referenzen und Zeitstempel

Über `baueUm()` aus `umbau.js`, ergänzt um eine **Referenzuhr** (eindeutige DAR im ganzen Lauf, ohne Wartezeit):

```js
var EPOCHE = Date.UTC(2000, 0, 1), letzteRef = 0;
function naechsterZeitpunkt(segmente) {
  var basis = Math.max(Date.now() - EPOCHE, letzteRef + 1);
  var anzahlUnh = segmente.filter(function (s) { return s.tag === "UNH"; }).length || 1;
  letzteRef = basis + anzahlUnh - 1;
  return new Date(basis + EPOCHE);
}
```

| Feld | Ersatz |
|---|---|
| UNB DE0020 / UNZ DE0020 | 12-stellige Referenz aus der Referenzuhr |
| UNH/UNT DE0062, BGM DE1004 | Referenz, je weiterer UNH um 1 erhöht |
| IDE DE7402 (Vorgangsnummer) | `EDIGEN{<DAR>`, ab dem zweiten Vorgang `-02`, `-03` … |
| UNB S004, DTM+137 | aktueller Zeitpunkt |
| UNB DE0035 | `1` (Testkennzeichen) |
| erstes DTM+Z25 je Vorgang | Folgetag 00:00 |
| UNT DE0074, UNZ DE0036 | neu gezählt |
| Verweise auf andere Nachrichten (RFF z. B. ACW/TN, Rechnungsnummer in REMADV, UCI/UCM in CONTRL, Referenzen in APERAK) | **Fantasie-Referenz** gleicher Länge und Zeichenart; keine Verknüpfung zwischen Nachrichten nötig |

### 4.4 Fachliche Datumswerte, Mengen und Beträge (neu, Schalter Standard **an**)

Schließt die letzte Zuordnungsmöglichkeit für den Ursprungsbetrieb (Abfrage über Lieferbeginn + Transaktionsgrund + Verbrauch).

**Datumsversatz**

| Regel | Festlegung |
|---|---|
| Umfang | alle DTM-Werte, die nicht schon in 4.3 neu gesetzt werden (Lieferbeginn/-ende, Ein-/Auszug, Kündigung, Zählerstandsdatum, Zeiträume, Lastgangintervalle …) |
| Bezugspunkt | Das **ursprüngliche Nachrichtendatum** (DTM+137, ersatzweise UNB S004) wird gelesen, **bevor** `baueUm()` es auf heute setzt |
| Grundversatz | neues Nachrichtendatum − ursprüngliches Nachrichtendatum (ganze Tage). Damit bleibt der Abstand jedes fachlichen Datums zum Nachrichtendatum gleich, und Fristen (z. B. Lieferbeginn nach Anmeldung) stimmen weiter |
| Zusatzzufall | **ein** zufälliger Zusatz **je Datei** von 0 bis 3 Tagen. Er wird nur angewendet, wenn dadurch kein Datum die Seite des Nachrichtendatums wechselt (Vergangenes bleibt vergangen, Künftiges bleibt künftig) und das neu gesetzte DTM+Z25 nicht überholt wird; sonst 0 |
| Gleichlauf | alle fachlichen Daten einer Datei werden um **denselben** Gesamtversatz verschoben, damit Zeiträume und Reihenfolgen erhalten bleiben |
| Formate | verschoben werden 102 (JJJJMMTT), 203 (JJJJMMTTHHMM), 303 (JJJJMMTTHHMM+ZZ), 304 (mit Sekunden), 717/719 (Zeitraum); Format, Länge und Zeitzonenangabe bleiben gleich |
| Uhrzeit | bleibt unverändert (nur Tage werden verschoben) |
| Unbekannter Formatcode | Wert bleibt, Warnung im Protokoll |
| Formatregel | nur vollständige Daten (DE2379 = 102, 203, 303, 304, 717, 719) werden verschoben; Jahr/Monat (602, 610), wiederkehrende Termine (104, 106), Zeitspannen (802–804), Uhrzeiten (401, 501) und Fristcode (Z01) bleiben unverändert (`docs/DTM_ANALYSE.md`) |
| Datumsangaben in Freitexten | entfallen ohnehin durch FTX-Ersatz |

**Mengen, Beträge, Preise – Grundsatz: die Nachricht bleibt in sich stimmig**

Statt Zufallswerte einzusetzen, werden Mengen **skaliert und leicht verrauscht**. Alle abhängigen Werte (Summen, Steuern, Verbräuche) werden anschließend **neu berechnet**, nicht ebenfalls skaliert. So stimmen Rechenbeziehungen und Reihenfolgen weiterhin.

| Regel | Festlegung |
|---|---|
| Faktor | **ein** zufälliger Faktor **je Datei** zwischen 0,50 und 0,90 (kleiner 1, damit Zählerstände die Stellenzahl des Zählwerks nicht überschreiten) |
| Rauschen | zusätzlich je Einzelwert ±5 %, damit die Form eines Lastgangs oder Verbrauchsverlaufs nicht 1:1 erhalten bleibt (Wiedererkennung beim Ursprungsbetrieb) |
| Nachkommastellen | gleiche Anzahl wie im Original, gleiches Dezimalzeichen (aus UNA); gerundet wird kaufmännisch |
| Nullwerte | `0` bleibt `0` (Leer-/Nullmeldungen, Zählerwechsel mit Anfangsstand 0) |
| Vorzeichen | bleibt erhalten; kippt es durch Rundung oder Rauschen, wird neu gewürfelt |

**Regeln je Werteart**

| Werteart | Behandlung |
|---|---|
| **Zählerstände** (UTILMD, MSCONS, INVOIC) | Umgerechnet werden die **Differenzen** zwischen aufeinanderfolgenden Ständen eines Zählwerks (nach Datum sortiert), nicht die Stände selbst: neuer Stand = vorheriger neuer Stand + Differenz × Faktor × (1 ± Rauschen). Der erste Stand wird nur mit dem Faktor skaliert. Damit ist ein späterer Stand **nie kleiner** als ein früherer (außer das Original enthält einen Zählerüberlauf oder -wechsel; dann wird dieser Verlauf übernommen). |
| **Verbrauch aus Zählerständen** | wird aus den neuen Ständen **neu berechnet**, ggf. mit unverändertem Wandler-/Messfaktor |
| **Lange Zeitreihen** (ab 10 Werten je Reihe, v. a. MSCONS-Lastgänge, Zählerstandsgänge) | **vollständig synthetisch**: zufällige Werte ≥ 0 in der Größenordnung des Originals (Mittelwert × Faktor, Streuung unabhängig vom Original); bei Zählerstandsgängen werden synthetische Differenzen ≥ 0 aufaddiert. Der Verlauf hat damit **keine Ähnlichkeit** mit dem Original (kein Wiedererkennen per Korrelation). Summen und Gesamtwerte werden aus den neuen Werten **neu berechnet** |
| **Kurze Reihen und Einzelwerte** (unter 10 Werten: Energiemengen, Leistungswerte, einzelne Zählerstände) | Faktor × Rauschen je Wert wie oben; Summen werden neu berechnet |
| **Faktoren und Zählgrößen** (Wandlerfaktor, Messfaktor, Anzahl, Stellenzahl, Tage, Prozent) | **bleiben unverändert** (sonst stimmen die Rechenbeziehungen nicht) |
| **Preise** (PRI) | **bleiben unverändert**; mit Lieferanten- und Netzbetreiberkennung ersetzt, sagen sie nichts über eine Person |
| **INVOIC-Positionen** | Menge wird skaliert (wie oben), Positionsbetrag = neue Menge × unveränderter Preis, gerundet nach den Regeln der Nachricht |
| **INVOIC-Summen** | aus den neuen Positionen neu berechnet: Summe der Positionen → Steuerbasis je Steuersatz → Steuerbetrag (Steuersatz unverändert) → Rechnungsbetrag brutto; Abschläge/Vorauszahlungen werden skaliert; Zahl- bzw. Erstattungsbetrag = Brutto − Abschläge |
| **REMADV** | Einzelbeträge je avisierter Rechnung skaliert, Gesamtbetrag aus den neuen Einzelbeträgen neu berechnet |
| **Sonstige Nachrichtentypen** | Beträge mit Summenbezug werden nach demselben Muster behandelt: Einzelwerte skalieren, Summen neu rechnen |
| **Unbekannter Qualifier** | Wert bleibt unverändert, Warnung im Protokoll |

Welche QTY-/MOA-Qualifier je Nachrichtentyp Einzelwert, Summe, Faktor oder Zählerstand sind und wie sich Summen zusammensetzen, steht in einer **Rechenregel-Tabelle je Nachrichtentyp** (JSON), abgeleitet aus MIG/AHB (Wissensdatenbank bzw. EdiGen-Metadaten).

**Bleibt unverändert:** TAX-Steuersätze, PCD, CNT, UNT/UNZ-Zähler, Einheiten, Qualifier.

**Geheimhaltung der Parameter:** Faktor, Rauschwerte und Datumsversatz existieren nur im Arbeitsspeicher während der Verarbeitung einer Datei. Sie werden **nirgends protokolliert, angezeigt oder gespeichert** (wer sie kennt, könnte die Originalwerte zurückrechnen). Das Protokoll vermerkt nur „Datumswerte verschoben: ja“ und „Mengen umgerechnet: ja“. Werte (Original wie Ersatz) werden **nie in der Browser-Konsole** ausgegeben; ein Test prüft den Quelltext auf `console.*`-Aufrufe mit Datenbezug.

**Zusammenspiel mit dem Datumsversatz:** Weil alle Daten einer Datei um denselben Wert verschoben werden, bleibt die zeitliche Reihenfolge erhalten. Zusammen mit der Differenzen-Regel gilt damit: späteres Datum → gleicher oder höherer Zählerstand.

### 4.5 Datei

| Was | Ersatz |
|---|---|
| Dateiname | marktkonform nach Allgemeinen Festlegungen 2.12, neu berechnet über `dateiname()`: `Nachrichtentyp_Anwendungsreferenz_von_an_yyyymmdd_DAR.txt` mit neuen MP-Codes (von/an), Erzeugungsdatum (UTC) und neuer DAR |
| Mail-/AS4-Rahmen vor UNA/UNB | wird entfernt, sonst Warnung |
| Dateiinhalt | Normierung durch `serialisiere()` (`UNA:+.? '`, ein Segment je Zeile) ist zulässig |

### 4.6 Bleibt unverändert

Qualifier und Codes, Prüfidentifikator (RFF+Z13), Nachrichtentyp und Versionen, Anwendungsreferenz, Transaktionsgründe, Regelzone, Marktgebiet Gas, Standard-Lastprofile, Netzebene, Zeitreihentyp, Verbrauchsart, Konzessionsabgabe, OBIS, BDEW-Artikelnummern, Einheiten, Steuersätze.

---

## 5. Sicherheitsnetz

- **Strukturvergleich:** gleiche Segmente, Qualifier und Element-/Komponentenanzahl wie im Original. Abweichung → keine Ausgabe.
- **Leckprüfung:** Kein Originalwert steht noch im Ergebnis, im Dateinamen oder im Protokoll. Treffer → keine Ausgabe. Ausnahmen gegen Fehlalarme: Zahlenwerte (Mengen, Beträge) erst ab 4 signifikanten Stellen; Nullwerte, Codes und Qualifier werden nicht geprüft. Datumswerte werden als Ganzes (Datum + Uhrzeit) verglichen.
- **Stimmigkeitsprüfung:** Nach der Umrechnung werden geprüft: Summen = Summe der Einzelwerte, Steuerbetrag = Steuerbasis × Satz (gerundet), Brutto = Netto + Steuer, Zahlbetrag = Brutto − Abschläge, Zählerstände je Zählwerk nach Datum nicht fallend (außer Überlauf/Wechsel wie im Original), Vorzeichen wie im Original. Fehler → bis zu 10 neue Versuche mit neuem Faktor, danach keine Ausgabe und Meldung im Protokoll.
- **Restscanner:** meldet 11- oder 33-stellige IDs, 13-stellige MP-Codes und 16-stellige EIC-Codes ohne Dummy-Muster sowie IBANs, E-Mail-Adressen und Telefonnummern, die nicht aus den Vorgaben stammen. Ausgenommen: Regelzonen auf fester Liste. Treffer → keine Ausgabe.
- **Positivliste für Text:** Jedes Textstück aus Buchstaben im Ergebnis muss aus einer erlaubten Quelle stammen: Codelisten und Qualifier (Wissensdatenbank), Fantasielisten (`fantasie_daten.js`), Dummy-Muster, FTX-Platzhalter, COM-Vorgaben. Alles andere wird mit Fundstelle gemeldet. Treffer → keine Ausgabe. Damit fallen auch echte Namen in Feldern auf, die keine Regel erfasst (z. B. CCI/CAV, Zusatzfelder).
- **Protokoll** (`PSEUDO_PROTOKOLL.md` im ZIP): Datei, Nachrichtentyp, Prüf-ID, Anzahl Ersetzungen je Kategorie, Warnungen, Prüfergebnisse – **ohne Originalwerte, ohne Faktor, Rauschen oder Datumsversatz**.
- **Nach dem Export:** Schaltfläche „Arbeitsspeicher leeren“ (Seite wird neu geladen).

## 6. Datenschutz-Begleitmaßnahmen (organisatorisch)

| Nr. | Maßnahme | Stand |
|---|---|---|
| B | Ergebnisse nur lokal: erst in einen frei gewählten Ausgabeordner, nach Sichtprüfung von Hand ins Zielverzeichnis (Standard der Referenzsuite `E:\EdiGen\referenznachrichten\`, außerhalb des Repos und per `.gitignore` ausgeschlossen); keine Veröffentlichung | gilt |
| C | Originale nicht unverschlüsselt auf E: ablegen (oder BitLocker To Go); nach Verarbeitung löschen | offen |
| – | Freigabe durch den Verantwortlichen der Originaldaten, kurze Vereinbarkeitsprüfung (Art. 6 Abs. 4 DSGVO) mit dem Datenschutzbeauftragten | offen |
| – | Originaldateien nie ins Repo, in Issues oder Chats | gilt |
| – | Vermerk der Anonymisierung im Verzeichnis der Verarbeitungstätigkeiten (Art. 30 DSGVO) des Verantwortlichen; eine Datenschutz-Folgenabschätzung ist bei diesem Umfang voraussichtlich nicht nötig | offen |

## 7. Umsetzung

1. **Phase 1:** Parser/Serialisierer und `baueUm()` (aus `umbau.js`) mit Referenzuhr, Strukturvergleich, Regeln UTILMD Strom (4.1–4.5), Ordner-Import, Ausgabe in frei wählbaren Ordner bzw. ZIP, jeweils mit `.erwartung.json`, Leckprüfung, Restscanner, Positivliste.
2. **Phase 2:** UTILMD Gas, MSCONS, APERAK, CONTRL.
3. **Phase 3:** INVOIC, REMADV, ORDERS-Familie, IFTSTA, INSRPT, UTILTS, PRICAT, PARTIN, COMDIS.

## 8. Noch offen

- Freigabe Datenschutz (Abschnitt 6).
