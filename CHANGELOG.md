# Änderungen

## 0.1.0-prototyp – 11.12.2026

Erster Prototyp nach Anforderungen v0.9 (`docs/ANFORDERUNGEN.md`).

- Einlesen einzeln, ordnerweise und per Drag & Drop; Mail-/AS4-Rahmen werden entfernt
- Ersetzen nach Wert, gleich im ganzen Lauf: MaLo, MeLo (mit PLZ der Ersatzadresse), SR/TR/NeLo, Zähler,
  MP-Codes, EIC, Referenzen; eingebettete Kennungen (z. B. MeLo in Konfig-ID)
- Namen, Adressen, Kommunikation (Drama-Nummern, `.example`), Bank (IBAN mit gültiger Prüfsumme), Freitext
- Datumsversatz relativ zum Nachrichtendatum (+0 bis 3 Tage), Mengen mit Faktor/Rauschen, steigende Reihen
  über Differenzen, lange Reihen synthetisch
- Referenzen, Zeitstempel, Testkennzeichen über `umbau.js` (Kopie aus dem EdifactGenerator) mit Referenzuhr
- Prüfungen vor jeder Ausgabe: Struktur, Leck, Restscanner, Positivliste, Stimmigkeit; bis zu 10 Versuche
- Marktkonformer Dateiname, `.erwartung.json` je Datei, Protokoll ohne Originalwerte
- Ausgabe in frei gewählten Ordner (wenn vom Browser angeboten) oder als ZIP
- Freigegebene Typen: UTILMD, APERAK, CONTRL
