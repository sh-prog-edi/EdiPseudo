// fantasie_daten.js – erfundene Ersatzdaten fuer EdiPseudo (Adressen, Namen, Kommunikation).
// Frei editierbar. Inhalt ist reines JSON nach der Zuweisung (Test prueft das).
// Liegt als .js vor, weil die Seite unter file:// keine Dateien nachladen darf (CSP connect-src 'none').
(function (g) { g.EDIPSEUDO_FANTASIE = {
  "_info": {
    "zweck": "Erfundene, nicht existierende Ersatzdaten (Adressen, Namen, Kommunikation) fuer EdiPseudo",
    "stand": "2026-12-11",
    "regeln": [
      "PLZ 00101-00215: der Bereich 00xxx ist in Deutschland nicht vergeben",
      "Orte und Strassen frei erfunden",
      "nur ASCII ohne Umlaute/sz, damit jeder UNB-Zeichensatz (UNOA-UNOC) passt",
      "keine EDIFACT-Steuerzeichen (+ : ' ?) in Werten",
      "Laengen: strasse/ort/ortsteil max. 35, hausnummer max. 9, zusatz max. 6",
      "Geokoordinaten im Atlantik nahe 0/0 (Golf von Guinea), kein Grundstueck",
      "Zuordnung: gleiche Originaladresse -> gleiche Ersatzadresse je Lauf (Auswahl zufaellig)",
      "Namen: Vorname und Nachname werden je Lauf zufaellig kombiniert; gleicher Originalname -> gleicher Ersatzname",
      "Namensform bleibt erhalten: Person (Z01) -> personen, Firma (Z02) -> firmen",
      "Firmennamen inkl. Rechtsform max. 35 Zeichen, damit kein Umbruch auf ein zweites Namensfeld noetig ist",
      "Ansprechpartner (CTA) und Kontoinhaber (FII) nutzen dieselben Pools",
      "Rufnummern: nur Drama Numbers der Bundesnetzagentur (fuer Medien freigegeben, keinem Teilnehmer zugeteilt), Endung 997 bzw. bei Mobil 97",
      "Schreibweise der Rufnummer folgt dem Original (+49 bzw. 0, Leerzeichen/Bindestrich/Schraegstrich)",
      "E-Mail: nur Domain .example (RFC 2606, nie aufloesbar)"
    ]
  },
  "adressen": [
    {
      "nr": 1,
      "strasse": "Kaugummistrasse",
      "hausnummer": "124",
      "zusatz": "",
      "plz": "00101",
      "ort": "Schnurrhausen",
      "ortsteil": "Oberschnurr",
      "land": "DE"
    },
    {
      "nr": 2,
      "strasse": "Luftschlossallee",
      "hausnummer": "75",
      "zusatz": "",
      "plz": "00101",
      "ort": "Schnurrhausen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 3,
      "strasse": "Klimperkastenweg",
      "hausnummer": "103",
      "zusatz": "b",
      "plz": "00101",
      "ort": "Schnurrhausen",
      "ortsteil": "Schnurrhausen-Mitte",
      "land": "DE"
    },
    {
      "nr": 4,
      "strasse": "Kokolores-Damm",
      "hausnummer": "33",
      "zusatz": "c",
      "plz": "00101",
      "ort": "Schnurrhausen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 5,
      "strasse": "Wolkenschieberring",
      "hausnummer": "55",
      "zusatz": "",
      "plz": "00101",
      "ort": "Schnurrhausen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 6,
      "strasse": "Schluckaufstrasse",
      "hausnummer": "53",
      "zusatz": "",
      "plz": "00113",
      "ort": "Blubberbach",
      "ortsteil": "Unterblubber",
      "land": "DE"
    },
    {
      "nr": 7,
      "strasse": "Holterdiepolterstrasse",
      "hausnummer": "189",
      "zusatz": "b",
      "plz": "00113",
      "ort": "Blubberbach",
      "ortsteil": "Blubberbach-Hafen",
      "land": "DE"
    },
    {
      "nr": 8,
      "strasse": "Simsalabimweg",
      "hausnummer": "188",
      "zusatz": "",
      "plz": "00113",
      "ort": "Blubberbach",
      "ortsteil": "Blubberbach-Hafen",
      "land": "DE"
    },
    {
      "nr": 9,
      "strasse": "Kuddelmuddelstrasse",
      "hausnummer": "92",
      "zusatz": "",
      "plz": "00113",
      "ort": "Blubberbach",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 10,
      "strasse": "Flatterbandweg",
      "hausnummer": "171",
      "zusatz": "c",
      "plz": "00113",
      "ort": "Blubberbach",
      "ortsteil": "Unterblubber",
      "land": "DE"
    },
    {
      "nr": 11,
      "strasse": "Zuckerwattestrasse",
      "hausnummer": "78",
      "zusatz": "",
      "plz": "00127",
      "ort": "Kicherfeld",
      "ortsteil": "Gackerheide",
      "land": "DE"
    },
    {
      "nr": 12,
      "strasse": "Firlefanzstrasse",
      "hausnummer": "75",
      "zusatz": "",
      "plz": "00127",
      "ort": "Kicherfeld",
      "ortsteil": "Gackerheide",
      "land": "DE"
    },
    {
      "nr": 13,
      "strasse": "Purzelbaumallee",
      "hausnummer": "67",
      "zusatz": "c",
      "plz": "00127",
      "ort": "Kicherfeld",
      "ortsteil": "Gackerheide",
      "land": "DE"
    },
    {
      "nr": 14,
      "strasse": "Pfannkuchenweg",
      "hausnummer": "187",
      "zusatz": "",
      "plz": "00127",
      "ort": "Kicherfeld",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 15,
      "strasse": "Gummistiefelpfad",
      "hausnummer": "37",
      "zusatz": "",
      "plz": "00127",
      "ort": "Kicherfeld",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 16,
      "strasse": "Hokuspokusgasse",
      "hausnummer": "158",
      "zusatz": "",
      "plz": "00135",
      "ort": "Knallerbsdorf",
      "ortsteil": "Pengwinkel",
      "land": "DE"
    },
    {
      "nr": 17,
      "strasse": "Schabernackgasse",
      "hausnummer": "125",
      "zusatz": "",
      "plz": "00135",
      "ort": "Knallerbsdorf",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 18,
      "strasse": "Brummkreiselplatz",
      "hausnummer": "94",
      "zusatz": "",
      "plz": "00135",
      "ort": "Knallerbsdorf",
      "ortsteil": "Pengwinkel",
      "land": "DE"
    },
    {
      "nr": 19,
      "strasse": "Hasenfussweg",
      "hausnummer": "123",
      "zusatz": "",
      "plz": "00135",
      "ort": "Knallerbsdorf",
      "ortsteil": "Pengwinkel",
      "land": "DE"
    },
    {
      "nr": 20,
      "strasse": "Trallalaplatz",
      "hausnummer": "86",
      "zusatz": "c",
      "plz": "00135",
      "ort": "Knallerbsdorf",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 21,
      "strasse": "Pipapostrasse",
      "hausnummer": "20",
      "zusatz": "a",
      "plz": "00142",
      "ort": "Plapperstadt",
      "ortsteil": "Schwatzhausen",
      "land": "DE"
    },
    {
      "nr": 22,
      "strasse": "Tintenklecksweg",
      "hausnummer": "124",
      "zusatz": "",
      "plz": "00142",
      "ort": "Plapperstadt",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 23,
      "strasse": "Quietscheentenufer",
      "hausnummer": "62",
      "zusatz": "",
      "plz": "00142",
      "ort": "Plapperstadt",
      "ortsteil": "Schwatzhausen",
      "land": "DE"
    },
    {
      "nr": 24,
      "strasse": "Schnickschnackweg",
      "hausnummer": "70",
      "zusatz": "",
      "plz": "00142",
      "ort": "Plapperstadt",
      "ortsteil": "Schwatzhausen",
      "land": "DE"
    },
    {
      "nr": 25,
      "strasse": "Tohuwabohuring",
      "hausnummer": "91",
      "zusatz": "",
      "plz": "00142",
      "ort": "Plapperstadt",
      "ortsteil": "Altplapper",
      "land": "DE"
    },
    {
      "nr": 26,
      "strasse": "Seifenblasengasse",
      "hausnummer": "57",
      "zusatz": "a",
      "plz": "00158",
      "ort": "Zappelburg",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 27,
      "strasse": "Knopfaugenallee",
      "hausnummer": "119",
      "zusatz": "c",
      "plz": "00158",
      "ort": "Zappelburg",
      "ortsteil": "Zappelburg-Sued",
      "land": "DE"
    },
    {
      "nr": 28,
      "strasse": "Wirbelwindring",
      "hausnummer": "102",
      "zusatz": "b",
      "plz": "00158",
      "ort": "Zappelburg",
      "ortsteil": "Zappelburg-Sued",
      "land": "DE"
    },
    {
      "nr": 29,
      "strasse": "Larifariallee",
      "hausnummer": "105",
      "zusatz": "b",
      "plz": "00158",
      "ort": "Zappelburg",
      "ortsteil": "Unterzappel",
      "land": "DE"
    },
    {
      "nr": 30,
      "strasse": "Blitzableiterweg",
      "hausnummer": "116",
      "zusatz": "c",
      "plz": "00158",
      "ort": "Zappelburg",
      "ortsteil": "Unterzappel",
      "land": "DE"
    },
    {
      "nr": 31,
      "strasse": "Kaugummistrasse",
      "hausnummer": "109",
      "zusatz": "a",
      "plz": "00163",
      "ort": "Grummelingen",
      "ortsteil": "Grummelingen-West",
      "land": "DE"
    },
    {
      "nr": 32,
      "strasse": "Luftschlossallee",
      "hausnummer": "159",
      "zusatz": "",
      "plz": "00163",
      "ort": "Grummelingen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 33,
      "strasse": "Klimperkastenweg",
      "hausnummer": "167",
      "zusatz": "b",
      "plz": "00163",
      "ort": "Grummelingen",
      "ortsteil": "Grummelingen-West",
      "land": "DE"
    },
    {
      "nr": 34,
      "strasse": "Kokolores-Damm",
      "hausnummer": "72",
      "zusatz": "",
      "plz": "00163",
      "ort": "Grummelingen",
      "ortsteil": "Brummtal",
      "land": "DE"
    },
    {
      "nr": 35,
      "strasse": "Wolkenschieberring",
      "hausnummer": "120",
      "zusatz": "b",
      "plz": "00163",
      "ort": "Grummelingen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 36,
      "strasse": "Schluckaufstrasse",
      "hausnummer": "59",
      "zusatz": "c",
      "plz": "00171",
      "ort": "Flunkerhafen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 37,
      "strasse": "Holterdiepolterstrasse",
      "hausnummer": "65",
      "zusatz": "",
      "plz": "00171",
      "ort": "Flunkerhafen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 38,
      "strasse": "Simsalabimweg",
      "hausnummer": "171",
      "zusatz": "c",
      "plz": "00171",
      "ort": "Flunkerhafen",
      "ortsteil": "Flunkerhafen-Altstadt",
      "land": "DE"
    },
    {
      "nr": 39,
      "strasse": "Kuddelmuddelstrasse",
      "hausnummer": "162",
      "zusatz": "c",
      "plz": "00171",
      "ort": "Flunkerhafen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 40,
      "strasse": "Flatterbandweg",
      "hausnummer": "8",
      "zusatz": "",
      "plz": "00171",
      "ort": "Flunkerhafen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 41,
      "strasse": "Zuckerwattestrasse",
      "hausnummer": "105",
      "zusatz": "b",
      "plz": "00186",
      "ort": "Rumpelstadt",
      "ortsteil": "Rumpelstadt-Mitte",
      "land": "DE"
    },
    {
      "nr": 42,
      "strasse": "Firlefanzstrasse",
      "hausnummer": "156",
      "zusatz": "a",
      "plz": "00186",
      "ort": "Rumpelstadt",
      "ortsteil": "Polterwinkel",
      "land": "DE"
    },
    {
      "nr": 43,
      "strasse": "Purzelbaumallee",
      "hausnummer": "56",
      "zusatz": "b",
      "plz": "00186",
      "ort": "Rumpelstadt",
      "ortsteil": "Rumpelstadt-Mitte",
      "land": "DE"
    },
    {
      "nr": 44,
      "strasse": "Pfannkuchenweg",
      "hausnummer": "2",
      "zusatz": "",
      "plz": "00186",
      "ort": "Rumpelstadt",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 45,
      "strasse": "Gummistiefelpfad",
      "hausnummer": "69",
      "zusatz": "",
      "plz": "00186",
      "ort": "Rumpelstadt",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 46,
      "strasse": "Hokuspokusgasse",
      "hausnummer": "17",
      "zusatz": "",
      "plz": "00194",
      "ort": "Wackelstein",
      "ortsteil": "Wackelstein-Dorf",
      "land": "DE"
    },
    {
      "nr": 47,
      "strasse": "Schabernackgasse",
      "hausnummer": "65",
      "zusatz": "b",
      "plz": "00194",
      "ort": "Wackelstein",
      "ortsteil": "Wackelstein-Dorf",
      "land": "DE"
    },
    {
      "nr": 48,
      "strasse": "Brummkreiselplatz",
      "hausnummer": "105",
      "zusatz": "b",
      "plz": "00194",
      "ort": "Wackelstein",
      "ortsteil": "Wackelstein-Dorf",
      "land": "DE"
    },
    {
      "nr": 49,
      "strasse": "Hasenfussweg",
      "hausnummer": "178",
      "zusatz": "",
      "plz": "00194",
      "ort": "Wackelstein",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 50,
      "strasse": "Trallalaplatz",
      "hausnummer": "73",
      "zusatz": "",
      "plz": "00194",
      "ort": "Wackelstein",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 51,
      "strasse": "Pipapostrasse",
      "hausnummer": "9",
      "zusatz": "c",
      "plz": "00209",
      "ort": "Klecksingen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 52,
      "strasse": "Tintenklecksweg",
      "hausnummer": "103",
      "zusatz": "b",
      "plz": "00209",
      "ort": "Klecksingen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 53,
      "strasse": "Quietscheentenufer",
      "hausnummer": "80",
      "zusatz": "c",
      "plz": "00209",
      "ort": "Klecksingen",
      "ortsteil": "Klecksingen-Nord",
      "land": "DE"
    },
    {
      "nr": 54,
      "strasse": "Schnickschnackweg",
      "hausnummer": "20",
      "zusatz": "",
      "plz": "00209",
      "ort": "Klecksingen",
      "ortsteil": "Klecksingen-Nord",
      "land": "DE"
    },
    {
      "nr": 55,
      "strasse": "Tohuwabohuring",
      "hausnummer": "159",
      "zusatz": "b",
      "plz": "00209",
      "ort": "Klecksingen",
      "ortsteil": "",
      "land": "DE"
    },
    {
      "nr": 56,
      "strasse": "Seifenblasengasse",
      "hausnummer": "140",
      "zusatz": "",
      "plz": "00215",
      "ort": "Pustekuchen am See",
      "ortsteil": "Pustekuchen-Hoehe",
      "land": "DE"
    },
    {
      "nr": 57,
      "strasse": "Knopfaugenallee",
      "hausnummer": "27",
      "zusatz": "",
      "plz": "00215",
      "ort": "Pustekuchen am See",
      "ortsteil": "Seeufer",
      "land": "DE"
    },
    {
      "nr": 58,
      "strasse": "Wirbelwindring",
      "hausnummer": "12",
      "zusatz": "c",
      "plz": "00215",
      "ort": "Pustekuchen am See",
      "ortsteil": "Seeufer",
      "land": "DE"
    },
    {
      "nr": 59,
      "strasse": "Larifariallee",
      "hausnummer": "29",
      "zusatz": "b",
      "plz": "00215",
      "ort": "Pustekuchen am See",
      "ortsteil": "Seeufer",
      "land": "DE"
    },
    {
      "nr": 60,
      "strasse": "Blitzableiterweg",
      "hausnummer": "4",
      "zusatz": "a",
      "plz": "00215",
      "ort": "Pustekuchen am See",
      "ortsteil": "",
      "land": "DE"
    }
  ],
  "kataster": [
    {
      "nr": 1,
      "gemarkung": "Schnurrhausen",
      "flur": "11",
      "flurstueck": "271/1"
    },
    {
      "nr": 2,
      "gemarkung": "Blubberbach",
      "flur": "21",
      "flurstueck": "53/6"
    },
    {
      "nr": 3,
      "gemarkung": "Kicherfeld",
      "flur": "23",
      "flurstueck": "636/8"
    },
    {
      "nr": 4,
      "gemarkung": "Knallerbsdorf",
      "flur": "16",
      "flurstueck": "978/28"
    },
    {
      "nr": 5,
      "gemarkung": "Plapperstadt",
      "flur": "19",
      "flurstueck": "476/8"
    },
    {
      "nr": 6,
      "gemarkung": "Zappelburg",
      "flur": "8",
      "flurstueck": "12/12"
    },
    {
      "nr": 7,
      "gemarkung": "Grummelingen",
      "flur": "5",
      "flurstueck": "766/11"
    },
    {
      "nr": 8,
      "gemarkung": "Flunkerhafen",
      "flur": "19",
      "flurstueck": "873/4"
    },
    {
      "nr": 9,
      "gemarkung": "Rumpelstadt",
      "flur": "5",
      "flurstueck": "836/19"
    },
    {
      "nr": 10,
      "gemarkung": "Wackelstein",
      "flur": "25",
      "flurstueck": "959/20"
    },
    {
      "nr": 11,
      "gemarkung": "Klecksingen",
      "flur": "23",
      "flurstueck": "615/23"
    },
    {
      "nr": 12,
      "gemarkung": "Pustekuchen am See",
      "flur": "23",
      "flurstueck": "447/16"
    },
    {
      "nr": 13,
      "gemarkung": "Schnurrhausen",
      "flur": "10",
      "flurstueck": "6/1"
    },
    {
      "nr": 14,
      "gemarkung": "Blubberbach",
      "flur": "8",
      "flurstueck": "588/10"
    },
    {
      "nr": 15,
      "gemarkung": "Kicherfeld",
      "flur": "18",
      "flurstueck": "698/30"
    },
    {
      "nr": 16,
      "gemarkung": "Knallerbsdorf",
      "flur": "21",
      "flurstueck": "944/16"
    },
    {
      "nr": 17,
      "gemarkung": "Plapperstadt",
      "flur": "8",
      "flurstueck": "626/9"
    },
    {
      "nr": 18,
      "gemarkung": "Zappelburg",
      "flur": "21",
      "flurstueck": "807/28"
    },
    {
      "nr": 19,
      "gemarkung": "Grummelingen",
      "flur": "12",
      "flurstueck": "803/6"
    },
    {
      "nr": 20,
      "gemarkung": "Flunkerhafen",
      "flur": "10",
      "flurstueck": "154/21"
    },
    {
      "nr": 21,
      "gemarkung": "Rumpelstadt",
      "flur": "5",
      "flurstueck": "522/14"
    },
    {
      "nr": 22,
      "gemarkung": "Wackelstein",
      "flur": "16",
      "flurstueck": "721/16"
    },
    {
      "nr": 23,
      "gemarkung": "Klecksingen",
      "flur": "24",
      "flurstueck": "998/4"
    },
    {
      "nr": 24,
      "gemarkung": "Pustekuchen am See",
      "flur": "23",
      "flurstueck": "930/11"
    }
  ],
  "geokoordinaten": [
    {
      "nr": 1,
      "breite": "0.377710",
      "laenge": "0.164851"
    },
    {
      "nr": 2,
      "breite": "-0.658472",
      "laenge": "-0.649723"
    },
    {
      "nr": 3,
      "breite": "0.229113",
      "laenge": "0.279280"
    },
    {
      "nr": 4,
      "breite": "0.167802",
      "laenge": "-0.772046"
    },
    {
      "nr": 5,
      "breite": "0.134670",
      "laenge": "0.659973"
    },
    {
      "nr": 6,
      "breite": "0.238008",
      "laenge": "0.743130"
    },
    {
      "nr": 7,
      "breite": "-0.060760",
      "laenge": "-0.210649"
    },
    {
      "nr": 8,
      "breite": "0.522379",
      "laenge": "0.535321"
    },
    {
      "nr": 9,
      "breite": "-0.374933",
      "laenge": "0.193900"
    },
    {
      "nr": 10,
      "breite": "-0.756944",
      "laenge": "-0.031743"
    },
    {
      "nr": 11,
      "breite": "0.444735",
      "laenge": "0.099073"
    },
    {
      "nr": 12,
      "breite": "0.645940",
      "laenge": "-0.752493"
    }
  ],
  "namen": {
    "vornamen_weiblich": [
      "Edeltraud",
      "Hildegunde",
      "Waltraud",
      "Rudolfine",
      "Gisberta",
      "Mechthild",
      "Philomena",
      "Kreszentia",
      "Brunhilde",
      "Ermentrude",
      "Adelheid",
      "Walburga",
      "Hedwig",
      "Ottilie",
      "Roswitha",
      "Friedlinde",
      "Irmgard",
      "Gundula",
      "Notburga",
      "Wunibalda"
    ],
    "vornamen_maennlich": [
      "Kunibert",
      "Ottokar",
      "Balduin",
      "Fridolin",
      "Eberhard",
      "Hubertus",
      "Theobald",
      "Adalbert",
      "Leopold",
      "Gottlieb",
      "Wendelin",
      "Rupprecht",
      "Bonifaz",
      "Siegbert",
      "Engelbert",
      "Hieronymus",
      "Kasimir",
      "Archibald",
      "Florian",
      "Ignaz"
    ],
    "nachnamen": [
      "Knallfrosch",
      "Schnatterbeck",
      "Brummelhuber",
      "Wackelzahn",
      "Klimperklein",
      "Zappelmann",
      "Grummelstein",
      "Flunkerling",
      "Purzelmeier",
      "Kicherbach",
      "Schnarchnase",
      "Quasselbeck",
      "Plattfusser",
      "Rumpelhuber",
      "Tintenfasser",
      "Kuddelmann",
      "Schabernack",
      "Blubberstein",
      "Pfannkuchler",
      "Wolkenschieber",
      "Hasenfuss",
      "Krawallinski",
      "Firlefanz",
      "Holterdiepolter",
      "Luftikus",
      "Kleckserich",
      "Schluckauf",
      "Gummibaerle",
      "Sauseschritt",
      "Flattermann"
    ],
    "titel": [
      "",
      "",
      "",
      "",
      "",
      "Dr.",
      "Prof.",
      "Dr. Dr."
    ],
    "firmen": [
      "Schnurrhausener Gluehwuermchen GmbH",
      "Blubberbacher Seifenblasen AG",
      "Kicherfeld Lachgas-Handel KG",
      "Knallerbsdorf Kracher GmbH & Co. KG",
      "Plapperstadt Quasselfunk GmbH",
      "Zappelburger Hampelwerke AG",
      "Grummelinger Brummbaer e.K.",
      "Flunkerhafen Seemannsgarn GmbH",
      "Rumpelstadter Poltergeist UG",
      "Wackelstein Puddingbau GmbH",
      "Klecksinger Tintenfabrik OHG",
      "Pustekuchen Backwerk GmbH",
      "Wolkenschieber Energie GmbH",
      "Purzelbaum Immobilien GmbH",
      "Hokuspokus Zauberstrom AG",
      "Luftschloss Wohnbau eG",
      "Quietscheente Baederbetrieb GmbH",
      "Tohuwabohu Logistik GmbH",
      "Larifari Gastronomie GmbH",
      "Simsalabim Waermetechnik GmbH"
    ]
  },
  "kommunikation": {
    "telefon": [
      {
        "vorwahl": "30",
        "rufnummer": "23125997"
      },
      {
        "vorwahl": "69",
        "rufnummer": "90009997"
      },
      {
        "vorwahl": "89",
        "rufnummer": "99998997"
      }
    ],
    "fax": [
      {
        "vorwahl": "40",
        "rufnummer": "66969997"
      },
      {
        "vorwahl": "221",
        "rufnummer": "4710997"
      }
    ],
    "mobil": [
      {
        "vorwahl": "171",
        "rufnummer": "3920097"
      },
      {
        "vorwahl": "176",
        "rufnummer": "04069097"
      }
    ],
    "email": {
      "domain_endung": ".example",
      "person": "{vorname}.{nachname}@{ort}.example",
      "firma": "kontakt@{firmenkurzname}.example",
      "ansprechpartner_marktpartner": "{vorname}.{nachname}@{firmenkurzname}.example",
      "funktionspostfach": "{lokaler_teil_original}@{firmenkurzname}.example",
      "funktionspostfach_erlaubte_lokale_teile": [
        "edifact",
        "mako",
        "service",
        "kontakt",
        "info",
        "edi",
        "marktkommunikation",
        "abrechnung",
        "netz",
        "messstellenbetrieb"
      ],
      "doppelte_adresse": "Ziffer anhaengen (kunibert.knallfrosch2@...)",
      "unbekannt": "kontakt@beispiel.example"
    },
    "internet": "https://www.{firmenkurzname}.example",
    "kurzname_regel": "Firmenname ohne Rechtsform, Kleinbuchstaben, Leerzeichen -> Bindestrich, nur a-z 0-9 -"
  }
};
  if (typeof module !== 'undefined' && module.exports) module.exports = g.EDIPSEUDO_FANTASIE;
})(typeof globalThis !== 'undefined' ? globalThis : this);
