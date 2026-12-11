# DTM-Qualifier: Datumsart und DSGVO-Relevanz

Stand: 11.12.2026 · Grundlage: EdifactGenerator `*/pruef-ids/_form-meta.js` der Formatstände 202604 und 202610 (maschinell aus AHB/MIG extrahiert), alle Nachrichtentypen. Ausgewertet wurden DE2005 (Qualifier), die Abschnittsbezeichnung und DE2379 (zulässige Formatcodes).

## Ergebnis in Kürze

- Ob ein DTM-Wert ein **vollständiges Kalenderdatum** ist, entscheidet der Formatcode DE2379, nicht der Qualifier. Vollständige Daten haben die Formate 102, 203, 303, 304 (bzw. 717/719 für Zeiträume).
- **Vollständige Daten zu einem Vertrag, einer Lokation oder einem Gerät** (Lieferbeginn, Vertragsende, Ablesedatum, Ausbaudatum, Abrechnungszeitraum …) sind personenbezogen, solange der Kunde bestimmbar ist. Nach dem Ersetzen der Kennungen bleiben sie **Quasi-Identifikatoren**: In Kombination (z. B. Einzugsdatum + Netzgebiet + Verbrauch) kann der Ursprungsbetrieb den Vorgang wiederfinden. → **verschieben** (wie bisher).
- **Teilangaben und Zeitspannen** (Jahr, Monat, wiederkehrender Termin ohne Jahr, Anzahl Monate/Wochen/Tage, Uhrzeitfenster, Fristcode) beschreiben Vertrags- oder Abrechnungsregeln, die sehr viele Kunden teilen. Sie identifizieren allein niemanden und tragen in Kombination kaum bei. → **unverändert lassen**.
- Ein **Geburtsdatum** kommt in keinem DTM der ausgewerteten AHB/MIG vor.
- **DTM+Z20** ist laut AHB das *Abrechnungsintervall des LF* (Format 802 = Anzahl Monate), kein Datum. Die Turnusablesung steht in **DTM+752** (Format 106 MMDD bzw. 104 MMWW-MMWW). Beide bleiben nach dieser Regel unverändert.

## Vorgeschlagene Regel (nach Formatcode statt nach Qualifier)

| Formatcode | Inhalt | Behandlung |
|---|---|---|
| 102, 203, 303, 304, 717, 719 | vollständiges Datum / Zeitpunkt / Zeitraum | verschieben (relativ zum Nachrichtendatum) |
| 602 | Jahr | unverändert |
| 610 | Jahr und Monat | unverändert |
| 106, 104 | Tag/Woche im Jahr ohne Jahreszahl (wiederkehrender Termin) | unverändert |
| 802, 803, 804 | Anzahl Monate / Wochen / Tage | unverändert |
| 401, 501 | Uhrzeit bzw. Uhrzeitfenster | unverändert |
| Z01 | Fristcode (ZZRB) | unverändert |
| unbekannt | – | unverändert + Warnung (wie bisher) |

Behaltene DTM-Werte werden von der Leckprüfung ausgenommen. DTM+137 setzt weiterhin `baueUm()`.

## 1. Vollständige Daten – verschieben (39)

Personenbezug über Vertrag/Lokation/Gerät; Quasi-Identifikator.

| Qualifier | Bedeutung (AHB) | Formate | Nachrichten |
|---|---|---|---|
| 3 | Datum der Vorgängerrechnung | 303 CCYYMMDDHHMMZZZ | INVOIC |
| 7 | Zeitpunkt für Wertanfrage / Datum/Uhrzeit/Zeitspanne / Nutzungszeitpunkt | 303 CCYYMMDDHHMMZZZ | IFTSTA, MSCONS, ORDERS |
| 9 | Bearbeitungs-/ Verarbeitungsdatum / Zeitpunkt zu dem der Geräte-Status ermittelt wurde / Ablesedatum / Bearbeitungs-/Verarbeitungsdatum | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | INSRPT, INVOIC, MSCONS |
| 60 | Ausführungs- / Änderungszeitpunkt | 303 CCYYMMDDHHMMZZZ | MSCONS |
| 76 | Datum zum geplanten Leistungsbeginn / Datum/Uhrzeit/Zeitspanne | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | IFTSTA, QUOTES, REQOTE, UTILMD |
| 92 | Beginn zum | 303 CCYYMMDDHHMMZZZ | UTILMD |
| 93 | Ende zum / Datum/Uhrzeit/Zeitspanne | 303 CCYYMMDDHHMMZZZ | IFTSTA, UTILMD |
| 154 | ÜT der Lieferanmeldung des LFN | 102 CCYYMMDD | UTILMD |
| 155 | Positionsbezogener Abrechnungszeitraum Beginn / Abrechnungszeitraum Beginn / Start des Abrechnungsjahrs bei Marktlokationen mit Jahresleistu | 303 CCYYMMDDHHMMZZZ | INVOIC, UTILMD |
| 156 | Positionsbezogener Abrechnungszeitraum Ende / Abrechnungszeitraum Ende | 303 CCYYMMDDHHMMZZZ | INVOIC |
| 158 | Bilanzierungsbeginn | 303 CCYYMMDDHHMMZZZ | UTILMD |
| 159 | Bilanzierungsende | 303 CCYYMMDDHHMMZZZ | UTILMD |
| 163 | Datum/Uhrzeit/Zeitspanne / Beginn Messperiode / Beginn Zeitraum für Wertanfrage / Beginn des Zeitraums / Beginn des Geräte-Status / Beginn M | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | IFTSTA, INSRPT, MSCONS, ORDERS, PRICAT, UTILMD |
| 164 | Datum/Uhrzeit/Zeitspanne / Ende Messperiode / Ende Zeitraum für Wertanfrage / Ende des Zeitraums / Ende des Geräte-Status / Ende Messperiode | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | IFTSTA, INSRPT, MSCONS, ORDERS, PRICAT, UTILMD |
| 171 | Referenzdatum | 303 CCYYMMDDHHMMZZZ | APERAK, INVOIC |
| 203 | Ausführungsdatum | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | INVOIC, ORDERS, ORDRSP, QUOTES, REQOTE |
| 206 | Geräteausbaudatum | 303 CCYYMMDDHHMMZZZ | UTILMD |
| 265 | Fälligkeitsdatum | 303 CCYYMMDDHHMMZZZ | INVOIC |
| 292 | geplanter Behebungszeitpunkt / Ende des Zustands | 102 CCYYMMDD, 303 CCYYMMDDHHMMZZZ | INSRPT, ORDRSP |
| 293 | Versionsangabe / Datum/Uhrzeit/ Zeitspanne / Datum/Uhrzeit/Zeitspanne / Versionsangabe marktlokationsscharfe Allokationsliste Gas (MMMA) | 303 CCYYMMDDHHMMZZZ, 304 CCYYMMDDHHMMSSZZZ | IFTSTA, MSCONS, UTILTS |
| 334 | Zeitpunkt der Statusvergabe / Statusveränderungszeitpun kt / Statusveränderungszeitpunkt | 303 CCYYMMDDHHMMZZZ, 304 CCYYMMDDHHMMSSZZZ | IFTSTA |
| 469 | Startdatum oder Zeitpunkt / Beginn des Zeitintervalls / Frühester Zeitpunkt | 303 CCYYMMDDHHMMZZZ | IFTSTA, ORDERS, ORDRSP, QUOTES, REQOTE |
| 471 | Ende zum (nächstmöglichen Termin) / Ende zum (nächstmöglichem Termin) | 303 CCYYMMDDHHMMZZZ | UTILMD |
| 472 | Endedatum oder Zeitpunkt / Ende des Zeitintervalls | 303 CCYYMMDDHHMMZZZ | IFTSTA, ORDERS, ORDRSP, QUOTES, REQOTE |
| Z02 | verschobener Abmeldetermin | 303 CCYYMMDDHHMMZZZ | ORDERS, ORDRSP |
| Z05 | Datum des bereits bestätigten Vertragsendes | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z06 | Datum des bereits bestätigten Vertragsendes | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z07 | Lieferbeginndatum in Bearbeitung | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z08 | Datum für nächste Bearbeitung | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z11 | Beginn Bilanzierung | 303 CCYYMMDDHHMMZZZ | INVOIC |
| Z12 | Ende Netznutzung | 303 CCYYMMDDHHMMZZZ | INVOIC |
| Z15 | Bilanzierungsbeginn aus Daten der beteiligten Marktrolle | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z16 | Bilanzierungsende aus Daten der beteiligten Marktrolle | 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z25 | Verwendung der Daten ab | 303 CCYYMMDDHHMMZZZ | UTILMD, UTILTS |
| Z26 | Verwendung der Daten bis | 303 CCYYMMDDHHMMZZZ | UTILMD, UTILTS |
| Z34 | Gültigkeitsbeginn der ausgerollten Definition | 303 CCYYMMDDHHMMZZZ | UTILTS |
| Z35 | Gültigkeitsende der ausgerollten Definition | 303 CCYYMMDDHHMMZZZ | UTILTS |
| Z42 | vorläufiger Abrechnungszeitraum Beginn | 303 CCYYMMDDHHMMZZZ | INVOIC |
| Z43 | vorläufiger Abrechnungszeitraum Ende | 303 CCYYMMDDHHMMZZZ | INVOIC |

## 2. Gemischt – Behandlung je nach Formatcode im Segment (6)

Je nach verwendetem Formatcode ein vollständiges Datum (verschieben) oder eine Teilangabe (behalten).

| Qualifier | Bedeutung (AHB) | Formate | Nachrichten |
|---|---|---|---|
| 157 | Gültigkeitsbeginn / Gültig ab / Änderung zum, Gültigkeit, Beginndatum / Gültigkeit, Beginndatum / Gültig Ab / Gültigkeit, Beginndatum Profil | 303 CCYYMMDDHHMMZZZ, 610 CCYYMM | MSCONS, PARTIN, PRICAT, UTILMD, UTILTS |
| 306 | Leistungsperiode | 102 CCYYMMDD, 610 CCYYMM | IFTSTA, MSCONS |
| Z10 | Kündigungstermin des Vertrags | 106 MMDD, 303 CCYYMMDDHHMMZZZ | UTILMD |
| Z33 | Zählzeitänderungszeitpunkt | 303 CCYYMMDDHHMMZZZ, 401 HHMM | UTILTS |
| Z44 | Schaltzeitänderungszeitpunkt | 303 CCYYMMDDHHMMZZZ, 401 HHMM | UTILTS |
| Z45 | Leistungskurvenänderungszeitpunkt | 303 CCYYMMDDHHMMZZZ, 401 HHMM | UTILTS |

## 3. Kein vollständiges Datum – unverändert (18)

Intervalle, Fristen, wiederkehrende Termine, Jahr/Monat, Uhrzeiten. Kein eigener Personenbezug.

| Qualifier | Bedeutung (AHB) | Formate | Nachrichten |
|---|---|---|---|
| 94 | Baujahr/Jahr des In Verkehrs bringen | 602 CCYY | QUOTES |
| 273 | Betrachtungszeitintervall / Gültigkeitsdauer (Bindungsfrist des Angebots) / Datum/Uhrzeit/Zeitspanne | 602 CCYY, 610 CCYYMM, 802 Monat (Anzahl), 803 Woche (Anzahl), 804 Tag (Anzahl) | IFTSTA, ORDERS, QUOTES |
| 279 | Erforderliche Zeitspanne zur Einrichtung der Übermittlung von Werten ab Bestellung | 802 Monat (Anzahl), 803 Woche (Anzahl), 804 Tag (Anzahl) | QUOTES |
| 492 | Betrachtungszeitintervall / Bilanzierungsmonat | 610 CCYYMM | IFTSTA, MSCONS, PRICAT |
| 752 | Turnusablesung des MSB / Turnusablesung des NB / Turnusablesung | 104 MMWW-MMWW, 106 MMDD | UTILMD |
| Z01 | Kündigungsfrist des Vertrags | Z01 ZZRB (Fristcode) | UTILMD |
| Z03 | Baujahr/Jahr des In Verkehrs bringen | 602 CCYY | QUOTES |
| Z04 | Eichgültigkeitsdauer bis | 602 CCYY | QUOTES |
| Z09 | Nächste Netznutzungsabrechnung | 602 CCYY | UTILMD |
| Z20 | Abrechnungsintervall des LF | 802 Monat (Anzahl) | UTILMD |
| Z21 | Termin der Netznutzungsabrechnung | 104 MMWW-MMWW, 106 MMDD | UTILMD |
| Z22 | Netznutzungsabrechnungsintervall des NB | 802 Monat (Anzahl) | UTILMD |
| Z36 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |
| Z37 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |
| Z38 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |
| Z39 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |
| Z40 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |
| Z41 | Erreichbarkeit | 501 HHMMHHMM | PARTIN |

## 4. Sonderfall

| Qualifier | Bedeutung | Behandlung |
|---|---|---|
| 137 | Nachrichtendatum | neu gesetzt durch `baueUm()` (aktueller Zeitpunkt) |

## Grenzen der Auswertung

- Die Qualifierlisten stammen aus den maschinellen AHB-Extraktionen des EdifactGenerators. Qualifier, die nur im MIG, aber in keinem AHB-Anwendungsfall vorkommen, fehlen hier; für sie greift „unbekannt → unverändert + Warnung“.
- Formatcodes mit Leerzeichen in der Quelle (z. B. „CCYYMMDDHHMMZ ZZ“) sind Extraktionsartefakte und wurden als 303 gewertet.
- Rechtliche Einordnung ist eine fachliche Einschätzung, keine Rechtsberatung.
