// regeln.js – Ersetzungs- und Prüfregeln für EdiPseudo (datengetrieben, frei editierbar).
// Inhalt nach der Zuweisung ist reines JSON (Test prüft das).
(function (g) { g.EDIPSEUDO_REGELN = {
  "version": "0.2.1",
  "freigegebeneTypen": ["UTILMD", "APERAK", "CONTRL", "MSCONS", "INVOIC", "REMADV", "COMDIS", "ORDERS", "ORDRSP", "ORDCHG",
                        "QUOTES", "REQOTE", "IFTSTA", "INSRPT", "UTILTS", "PRICAT", "PARTIN"],
  "freigabeHinweis": "Unbekannter Nachrichtentyp – Regeln fehlen (docs/TYPEN_ANALYSE.md).",

  "rffBehalten": {
    "*": ["Z13"],
    "IFTSTA": ["Z17", "Z45", "AUU"],
    "ORDERS": ["Z03", "AUU"],
    "UTILTS": ["Z23", "Z46", "Z49", "Z53"],
    "QUOTES": ["APF"]
  },
  "rffRufnummer": { "PARTIN": { "Z25": "fax" } },
  "locCode": ["237"],
  "referenzSegmente": { "DOC": [1, 0], "CNI": [0, 0], "EQD": [1, 0], "GIN": [1, 0] },
  "textFrei": { "segmente": ["IMD"], "cav": ["ZV8", "ZV9", "ZW2", "ZW3"] },
  "codeSegmente": ["PIA", "CCI", "LIN"],
  "cciErsetzen": {
    "Z19": "code", "Z28": "code", "Z29": "code",
    "Z20": "code",
    "Z99": "form", "ZA0": "form",
    "Z38": "form", "Z39": "form", "Z52": "form", "Z53": "form"
  },
  "cciHinweis": "Analyse: docs/CCI_ANALYSE.md. code = EIC-Muster bzw. 3 Zeichen + DUMMY + Ziffern; form = gleiche Länge und Zeichenart. Z18 Regelzone, Z21 Marktgebiet, Z41 (ohne Code) u. a. bleiben.",
  "rffZaehler": { "*": ["MG", "Z11", "Z14"], "ORDERS": ["Z09"], "QUOTES": ["Z09"] },
  "cavZaehler": ["Z30"],
  "cavGleicheForm": ["ZV4", "ZW0", "ZW1"],
  "cavMarktpartner": ["Z88", "Z89", "Z90", "Z91", "ZB4", "ZF0"],
  "cavCodes": ["ZH9"],

  "comArten": {
    "EM": "email",
    "TE": "telefon",
    "FX": "fax",
    "AL": "mobil",
    "AJ": "telefon",
    "AH": "internet"
  },

  "mpPruefziffer": false,

  "mengen": {
    "faktorMin": 0.50,
    "faktorMax": 0.90,
    "rauschen": 0.05,
    "langeReiheAb": 10,
    "segmente": ["QTY", "MOA"],
    "kontextSegmente": ["LIN", "LOC", "SEQ", "DOC"],
    "reiheOhneQualifier": ["MSCONS"],
    "behalten": { "QTY": ["136", "Z17", "11", "Z40"], "MOA": ["Z02", "Z03"] },
    "behaltenTypen": { "PRICAT": ["QTY", "MOA"] },
    "hinweis": "Beträge in INVOIC/REMADV/COMDIS: js/betraege.js (Rechenbeziehungen); Preise, Prozentsätze, Steuersätze und zeitliche Mengen bleiben"
  },

  "datum": {
    "zufallMaxTage": 3,
    "verschiebeFormate": ["102", "203", "303", "304", "717", "719"],
    "behalteFormate": ["602", "610", "104", "106", "401", "501", "802", "803", "804", "Z01"],
    "hinweis": "Nach Formatcode DE2379 (docs/DTM_ANALYSE.md): vollständige Daten werden verschoben, Teilangaben/Zeitspannen bleiben unverändert"
  },

  "versuche": 10,

  "grenzen": {
    "maxDateiBytes": 20971520,
    "maxDateien": 5000,
    "maxGesamtBytes": 524288000
  },

  "lecks": {
    "minZeichenText": 4,
    "minStellenZahl": 4,
    "minZeichenTeilstring": 8
  },

  "regelzonen": [
    "10YDE-RWENET---I",
    "10YDE-EON------1",
    "10YDE-ENBW-----N",
    "10YDE-VE-------2"
  ],

  "qualifierPruefungAusnahmen": ["UNB", "UNH", "UNT", "UNZ", "COM", "UCI", "UCM", "CNI"],

  "erlaubteWoerter": [
    "UNOA", "UNOB", "UNOC", "UNOD", "UNOE", "UNOF", "UNOW", "UNOY",
    "UTILMD", "UTILTS", "MSCONS", "APERAK", "CONTRL", "INVOIC", "REMADV",
    "ORDERS", "ORDRSP", "ORDCHG", "QUOTES", "REQOTE", "IFTSTA", "INSRPT",
    "PRICAT", "PARTIN", "COMDIS",
    "EDIGEN", "DUMMY",
    "KWH", "KWT", "MWH", "MAW", "KVR", "KVH", "MTQ", "MQH", "HUR", "DAY", "ANN", "MON", "WEE", "EUR"
  ]
};
  if (typeof module !== 'undefined' && module.exports) module.exports = g.EDIPSEUDO_REGELN;
})(typeof globalThis !== 'undefined' ? globalThis : this);
