# CCI-Segmente: freie Werte und DSGVO-Relevanz

Stand: 11.12.2026 · Grundlage: EdifactGenerator `*/pruef-ids/_form-meta.js` (Formatstände 202604 und 202610, alle Nachrichtentypen). Ausgewertet: DE7059 (Qualifier), Abschnittsbezeichnung und DE7037 (Merkmal, Code) – mit Codeliste oder frei belegt.

## Ergebnis in Kürze

- **95 CCI-Verwendungen** tragen in DE7037 einen Code aus einer festen Codeliste (z. B. Zählertyp, Spannungsebene, Profiltyp, Versorgungsart). **Unverändert.**
- **16 CCI-Verwendungen** haben kein DE7037; der eigentliche Wert steht im nachfolgenden CAV. **CCI unverändert**; Text im CAV prüft weiterhin die Positivliste.
- **24 CCI-Verwendungen** tragen einen **frei vergebenen Wert** (ID oder Code eines Marktpartners/Gebiets). Nur diese sind zu bewerten.
- **Keiner der CCI-Werte ist selbst personenbezogen**: Bilanzkreise, Gebiete und Definitionscodes gehören Unternehmen bzw. Netzen. Einige verraten aber den **Netzbetreiber oder Lieferanten**; ohne Ersetzung wäre das Ersetzen der MP-Codes wirkungslos und das Netzgebiet – und damit der Kandidatenkreis – eingrenzbar (mittelbarer Personenbezug).
- `CCI+Z21` ist laut AHB das **Marktgebiet** (Gas: THE) und bleibt unverändert (bis 0.1.3 irrtümlich ersetzt, ab 0.1.4 korrigiert).
- **Entscheidung 11.12.2026:** Definitionscodes Z38, Z39, Z52, Z53 werden ersetzt. Z41 („Keine Zählzeit für Messprodukt erforderlich“) trägt keinen Code (DE7037 nur bei Z39 belegt, Bed. [438]/[77]) – nichts zu ersetzen.

## Bewertung der frei belegten CCI

| Qualifier | Bedeutung (AHB) | Nachrichten | Verrät | Empfehlung |
|---|---|---|---|---|
| 15 | Zeitreihentyp | MSCONS | Zeitreihentyp – Codeliste | unverändert |
| Z18 | Regelzone | UTILMD | Regelzone – nur 4 in Deutschland | unverändert |
| Z19 | Bilanzkreis | PARTIN, UTILMD | Bilanzkreis – verrät LF/BKV | **ersetzen** |
| Z20 | Bilanzierungsgebiet | UTILMD | Bilanzierungsgebiet – verrät den NB | **ersetzen** |
| Z21 | Marktgebiet | UTILMD | Marktgebiet – Gas: nur THE | unverändert |
| Z23 | Land der Förderung | UTILMD | Land der Förderung – Ländercode | unverändert |
| Z28 | Bilanzkreis-an | UTILMD | Bilanzkreis-an – verrät LF/BKV | **ersetzen** |
| Z29 | Bilanzkreis-von | UTILMD | Bilanzkreis-von – verrät LF/BKV | **ersetzen** |
| Z38 | Code des Zählzeitregister | UTILTS | Zählzeitregister (NB-eigener Code) | **ersetzen** |
| Z38 | Zugeordnetes Zählzeitregister | UTILMD | Zählzeitregister (NB-eigener Code) | **ersetzen** |
| Z39 | Code der Zählzeitdefinition | UTILTS | Zählzeitdefinition (NB-eigener Code) | **ersetzen** |
| Z39 | Zugeordnete Zählzeitdefinition | ORDERS, UTILMD | Zählzeitdefinition (NB-eigener Code) | **ersetzen** |
| Z39/Z41 | Zugeordnete Zählzeitdefinition | ORDERS, UTILMD | Zählzeitdefinition (NB-eigener Code) / Zählzeitdefinition (NB-eigener Code) | **ersetzen** |
| Z52 | Code der Schaltzeitdefinition | UTILTS | Schaltzeitdefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z52 | Zugeordnete Schaltzeitdefinition | ORDERS, QUOTES, REQOTE | Schaltzeitdefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z52/Z53 | Zugeordnete Definition | UTILMD | Schaltzeitdefinition (NB-/MSB-eigener Code) / Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z53 | Code der Leistungskurvendefinition | UTILTS | Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z53 | Zugeordnete Leistungskurvendefinition | ORDERS, QUOTES, UTILMD | Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z53 | Zugeordnete Definition | UTILMD | Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z53 | Zugeordnete Leistungskurvendefinitione n | REQOTE | Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z53 | Zugeordnete Leistungskurvendefinitionen | REQOTE | Leistungskurvendefinition (NB-/MSB-eigener Code) | **ersetzen** |
| Z60 | Schwellwerte | ORDERS, QUOTES, REQOTE | Messprodukt-Position-Code | unverändert |
| Z67 | Paket-ID | UTILMD | Paket-ID – Verweis innerhalb der Nachricht | unverändert |
| Z99/ZA0 | Klimazone / Temperaturmessstelle | UTILMD | Klimazone – eng mit dem Netzgebiet verknüpft / Temperaturmessstelle – eng mit dem Netzgebiet verknüpft | **ersetzen** |

## Vorgeschlagene Regel (`daten/regeln.js › cciErsetzen`)

| Gruppe | Qualifier | Ersatzmuster |
|---|---|---|
| Bilanzkreise | Z19, Z28, Z29 | EIC → EIC-Muster; sonst erste 3 Zeichen + `DUMMY` + Ziffern bis Originallänge (z. B. `THE0BFH…` → `THEDUMMY…`) |
| Bilanzierungsgebiet | Z20 | wie oben (EIC `11Y…` → `11YDUMMY…X`) |
| Klimazone / Temperaturmessstelle | Z99, ZA0 | gleiche Länge und Zeichenart |
| Definitionscodes (Zählzeit, Register, Schaltzeit, Leistungskurve) | Z38, Z39, Z52, Z53 | gleiche Länge und Zeichenart; gleicher Code → gleicher Ersatz im Lauf |
| unverändert | Z18, Z21, Z23, Z41, Z60, Z67, 15 und alle Code-CCI | – |

Gleicher Originalwert ergibt im ganzen Lauf denselben Ersatz; taucht er an anderer Stelle (z. B. CAV, RFF) erneut auf, wird er dort ebenfalls ersetzt.

## Grenzen

- Grundlage sind die AHB-Extraktionen des EdifactGenerators; Qualifier nur aus der MIG fehlen. Freie Werte in nicht gelisteten CCI fängt weiterhin die Positivliste (Buchstaben) ab; Ziffernfolgen in CCI werden bewusst nicht gemeldet (Code-Segment).
- Fachliche Einschätzung, keine Rechtsberatung.
