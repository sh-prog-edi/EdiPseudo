// zip.js – minimaler ZIP-Schreiber (Methode "store", ohne Kompression, ohne Fremdbibliothek).
(function (g) {
  "use strict";

  var TABELLE = (function () {
    var t = new Uint32Array(256);
    for (var n = 0; n < 256; n++) {
      var c = n;
      for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1;
      t[n] = c >>> 0;
    }
    return t;
  })();

  function crc32(bytes) {
    var c = 0xFFFFFFFF;
    for (var i = 0; i < bytes.length; i++) c = TABELLE[(c ^ bytes[i]) & 0xFF] ^ (c >>> 8);
    return (c ^ 0xFFFFFFFF) >>> 0;
  }

  function dosZeit(d) {
    var zeit = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
    var datum = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
    return { zeit: zeit & 0xFFFF, datum: datum & 0xFFFF };
  }

  // Nur einfache Dateinamen; Pfadangaben und Steuerzeichen werden verworfen (kein Zip-Slip).
  function sichererName(name) {
    var n = String(name).replace(/\\/g, "/").split("/").pop().replace(/[^A-Za-z0-9._\-]/g, "_");
    if (!n || n === "." || n === "..") n = "datei";
    return n;
  }

  // Relativer Pfad mit Unterordnern (z. B. "55001/datei.txt"): jedes Segment bereinigt, keine "."/".."-Segmente,
  // keine Laufwerksangaben, keine führenden Schrägstriche (kein Zip-Slip / Pfad-Ausbruch).
  function sichererOrdnerTeil(s) {
    var t = String(s).replace(/[^A-Za-z0-9 ._\-ÄÖÜäöüß]/g, "_").replace(/^[ .]+|[ .]+$/g, "");
    return t === "" || t === "." || t === ".." ? "" : t.slice(0, 100);
  }
  function ordnerTeile(pfad) {
    return String(pfad || "").split(/[\\/]+/).map(sichererOrdnerTeil).filter(function (t) { return t; }).slice(0, 16);
  }
  function sichererPfad(pfad) {
    var teile = String(pfad).split(/[\\/]+/), name = sichererName(teile.pop());
    return ordnerTeile(teile.join("/")).concat([name]).join("/");
  }

  // dateien: [{ name, bytes: Uint8Array }] -> Uint8Array (ZIP); name darf Unterordner enthalten
  function erstelle(dateien, jetzt) {
    var enc = new TextEncoder(), dz = dosZeit(jetzt || new Date());
    var teile = [], zentral = [], offset = 0;
    dateien.forEach(function (f) {
      var name = enc.encode(sichererPfad(f.name)), daten = f.bytes, crc = crc32(daten);
      var lokal = new Uint8Array(30 + name.length), v = new DataView(lokal.buffer);
      v.setUint32(0, 0x04034b50, true); v.setUint16(4, 20, true); v.setUint16(6, 0x0800, true); v.setUint16(8, 0, true);
      v.setUint16(10, dz.zeit, true); v.setUint16(12, dz.datum, true); v.setUint32(14, crc, true);
      v.setUint32(18, daten.length, true); v.setUint32(22, daten.length, true);
      v.setUint16(26, name.length, true); v.setUint16(28, 0, true); lokal.set(name, 30);
      var z = new Uint8Array(46 + name.length), w = new DataView(z.buffer);
      w.setUint32(0, 0x02014b50, true); w.setUint16(4, 20, true); w.setUint16(6, 20, true); w.setUint16(8, 0x0800, true);
      w.setUint16(10, 0, true); w.setUint16(12, dz.zeit, true); w.setUint16(14, dz.datum, true); w.setUint32(16, crc, true);
      w.setUint32(20, daten.length, true); w.setUint32(24, daten.length, true); w.setUint16(28, name.length, true);
      w.setUint32(42, offset, true); z.set(name, 46);
      teile.push(lokal, daten); zentral.push(z);
      offset += lokal.length + daten.length;
    });
    var groesseZ = zentral.reduce(function (a, b) { return a + b.length; }, 0);
    var ende = new Uint8Array(22), e = new DataView(ende.buffer);
    e.setUint32(0, 0x06054b50, true); e.setUint16(8, dateien.length, true); e.setUint16(10, dateien.length, true);
    e.setUint32(12, groesseZ, true); e.setUint32(16, offset, true);
    var alle = teile.concat(zentral, [ende]);
    var gesamt = new Uint8Array(alle.reduce(function (a, b) { return a + b.length; }, 0)), pos = 0;
    alle.forEach(function (t) { gesamt.set(t, pos); pos += t.length; });
    return gesamt;
  }

  var api = { erstelle: erstelle, crc32: crc32, sichererName: sichererName, sichererPfad: sichererPfad, ordnerTeile: ordnerTeile };
  g.EdiZip = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
