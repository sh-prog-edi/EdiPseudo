// oberflaeche.js – Bedienung im Browser.
// Sicherheit: Ausgabe ausschließlich per textContent (kein innerHTML), keine Werte in der
// Konsole, keine Speicherung im Browser, keine Netzzugriffe.
(function () {
  "use strict";
  var K = window.EdiKern, R = window.EDIPSEUDO_REGELN, F = window.EDIPSEUDO_FANTASIE, ZIP = window.EdiZip;
  var $ = function (id) { return document.getElementById(id); };

  var eintraege = [];   // { nr, name, bytes, ergebnis, fehler }
  var ergebnisse = [];  // { name, bytes }
  var protokollText = "";
  var geladenBytes = 0;

  $("version").textContent = window.EDIPSEUDO_VERSION || "";
  $("freigabe").textContent = R.freigegebeneTypen.join(", ");
  if (typeof window.showDirectoryPicker === "function") $("ordnerSpeichern").hidden = false;

  function zelle(text, klasse) { var td = document.createElement("td"); td.textContent = text; if (klasse) td.className = klasse; return td; }

  function zeigeListe() {
    var tb = $("liste");
    while (tb.firstChild) tb.removeChild(tb.firstChild);
    eintraege.forEach(function (e) {
      var tr = document.createElement("tr");
      tr.appendChild(zelle(String(e.nr)));
      tr.appendChild(zelle(e.name));
      tr.appendChild(zelle(e.ergebnis ? e.ergebnis.dateiname : ""));
      var status = e.fehler ? "Fehler: " + e.fehler : e.ergebnis ? "OK" + (e.ergebnis.warnungen.length ? " (" + e.ergebnis.warnungen.length + " Warnung/en)" : "") : "bereit";
      tr.appendChild(zelle(status, e.fehler ? "fehler" : e.ergebnis ? "ok" : ""));
      tb.appendChild(tr);
    });
    $("start").disabled = !eintraege.length;
    $("ladeInfo").textContent = eintraege.length ? eintraege.length + " Datei(en) geladen" : "";
  }

  // Unterordner relativ zum gewählten Hauptordner (der Hauptordner selbst und der Dateiname entfallen):
  // "TEST/55001/a.edi" -> "55001"; einzelne Dateien -> "" (direkt unter dem Zielordner)
  function unterordner(relPfad) {
    var t = String(relPfad || "").replace(/^[\\/]+/, "").split(/[\\/]+/);
    return t.length > 2 ? ZIP.ordnerTeile(t.slice(1, -1).join("/")).join("/") : "";
  }

  function nimmDatei(datei, relPfad) {
    if (eintraege.length >= R.grenzen.maxDateien) { $("ladeInfo").textContent = "Höchstzahl an Dateien erreicht"; return Promise.resolve(); }
    if (datei.size > R.grenzen.maxDateiBytes || geladenBytes + datei.size > R.grenzen.maxGesamtBytes) {
      eintraege.push({ nr: eintraege.length + 1, name: datei.name, bytes: null, fehler: "Datei zu groß bzw. Gesamtgrenze erreicht" });
      return Promise.resolve();
    }
    geladenBytes += datei.size;
    return datei.arrayBuffer().then(function (buf) {
      var rel = relPfad || datei.webkitRelativePath || "";
      eintraege.push({ nr: eintraege.length + 1, name: rel || datei.name, ordner: unterordner(rel), bytes: new Uint8Array(buf) });
    }, function () {
      eintraege.push({ nr: eintraege.length + 1, name: datei.name, bytes: null, fehler: "Datei nicht lesbar" });
    });
  }

  function nimmListe(liste) {
    var dateien = Array.prototype.slice.call(liste || []);
    return dateien.reduce(function (p, d) { return p.then(function () { return nimmDatei(d); }); }, Promise.resolve())
      .then(zeigeListe);
  }

  // Ordner per Drag & Drop rekursiv lesen
  function leseEintrag(eintrag) {
    return new Promise(function (ok) {
      if (eintrag.isFile) { eintrag.file(function (f) { nimmDatei(f, eintrag.fullPath).then(ok); }, function () { ok(); }); return; }
      if (!eintrag.isDirectory) { ok(); return; }
      var leser = eintrag.createReader(), alle = [];
      (function weiter() {
        leser.readEntries(function (teil) {
          if (!teil.length) { alle.reduce(function (p, e) { return p.then(function () { return leseEintrag(e); }); }, Promise.resolve()).then(ok); return; }
          alle = alle.concat(Array.prototype.slice.call(teil)); weiter();
        }, function () { ok(); });
      })();
    });
  }

  $("eingabeDateien").addEventListener("change", function (ev) { nimmListe(ev.target.files); ev.target.value = ""; });
  $("eingabeOrdner").addEventListener("change", function (ev) { nimmListe(ev.target.files); ev.target.value = ""; });
  var ablage = $("ablage");
  ["dragenter", "dragover"].forEach(function (t) { ablage.addEventListener(t, function (ev) { ev.preventDefault(); ablage.classList.add("aktiv"); }); });
  ["dragleave", "drop"].forEach(function (t) { ablage.addEventListener(t, function () { ablage.classList.remove("aktiv"); }); });
  ablage.addEventListener("drop", function (ev) {
    ev.preventDefault();
    var items = ev.dataTransfer && ev.dataTransfer.items;
    if (items && items.length && items[0].webkitGetAsEntry) {
      var es = Array.prototype.slice.call(items).map(function (i) { return i.webkitGetAsEntry(); }).filter(Boolean);
      es.reduce(function (p, e) { return p.then(function () { return leseEintrag(e); }); }, Promise.resolve()).then(zeigeListe);
    } else nimmListe(ev.dataTransfer.files);
  });
  $("leeren").addEventListener("click", function () { eintraege = []; ergebnisse = []; protokollText = ""; geladenBytes = 0; $("protokoll").textContent = ""; setzeAusgabe(false); zeigeListe(); });

  function setzeAusgabe(an) { $("zipSpeichern").disabled = !an; $("ordnerSpeichern").disabled = !an; }

  function pause() { return new Promise(function (ok) { setTimeout(ok, 0); }); }

  function zeitstempel(d) {
    var p = function (n) { return String(n).padStart(2, "0"); };
    return "" + d.getFullYear() + p(d.getMonth() + 1) + p(d.getDate()) + p(d.getHours()) + p(d.getMinutes());
  }

  // Protokoll: Nummern statt Original-Dateinamen, keine Werte, keine Umrechnungsparameter
  function baueProtokoll(lauf) {
    var z = ["# EdiPseudo – Protokoll", "", "Version: " + (window.EDIPSEUDO_VERSION || "") + "  ", "Erstellt: " + new Date().toISOString() + "  ",
             "Regelstand: " + R.version, "", "Originalwerte, Faktoren und Datumsversatz sind nicht enthalten.", "",
             "Abgelegt wurden nur fehlerfrei pseudonymisierte EDIFACT-Dateien, in der Ordnerstruktur der Quelle.", "",
             "| Nr. | Ordner | Ergebnis | Typ | Prüf-ID | Ersetzungen | Prüfungen | Warnungen |", "|---|---|---|---|---|---|---|---|"];
    var anzOk = 0, anzFehler = 0;
    eintraege.forEach(function (e) {
      var ord = e.ordner || "–";
      if (e.fehler) { anzFehler++; z.push("| " + e.nr + " | " + ord + " | – (nicht abgelegt) | – | – | – | **Fehler:** " + e.fehler.replace(/\|/g, "/") + " | – |"); return; }
      var r = e.ergebnis; if (!r) return;
      var ers = Object.keys(r.zaehler).map(function (k) { return k + " " + r.zaehler[k]; }).join(", ");
      var pr = Object.keys(r.pruefungen).map(function (k) { return k + " " + r.pruefungen[k]; }).join(", ");
      anzOk++;
      z.push("| " + e.nr + " | " + ord + " | " + r.dateiname + " | " + r.typen.join("/") + " | " + (r.pruefIds.join("/") || "–") + " | " + ers + " | " + pr +
             " | " + (r.warnungen.join("; ").replace(/\|/g, "/") || "–") + " |");
    });
    z.splice(8, 0, "**Ergebnis:** " + anzOk + " abgelegt, " + anzFehler + " mit Befund (nicht abgelegt).", "");
    z.push("", "Datumswerte verschoben: ja · Mengen umgerechnet: ja");
    return z.join("\n") + "\n";
  }

  $("start").addEventListener("click", function () {
    $("start").disabled = true; setzeAusgabe(false);
    ergebnisse = [];
    var lauf = K.neuerLauf(F, R, { mpPruefziffer: $("optPruefziffer").checked });
    eintraege.reduce(function (p, e) {
      return p.then(pause).then(function () {
        e.ergebnis = null; if (!e.bytes) return;
        e.fehler = null;
        try {
          var d = K.dekodiere(e.bytes);
          var r = K.verarbeite(lauf, d.text, { zeichensatz: d.zeichensatz, kodierung: d.kodierung });
          e.ergebnis = r;
          // nur fehlerfreie, pseudonymisierte EDIFACT-Dateien; Ordnerstruktur der Quelle bleibt erhalten
          ergebnisse.push({ name: (e.ordner ? e.ordner + "/" : "") + r.dateiname, bytes: r.bytes });
        } catch (err) {
          var befunde = (err && err.befunde) || [];
          e.fehler = (err && err.name === "EdiPseudoFehler" ? err.message : "Interner Fehler") +
            (befunde.length ? " – " + befunde.slice(0, 5).map(function (b) {
              return b.pruefung + " Seg. " + b.segment + " " + b.tag + (b.element ? " El. " + b.element + "/" + b.komponente : "") + ": " + b.hinweis;
            }).join("; ") : "");
        }
        zeigeListe();
      });
    }, Promise.resolve()).then(function () {
      protokollText = baueProtokoll(lauf);
      $("protokoll").textContent = protokollText;
      var ok = eintraege.filter(function (e) { return e.ergebnis; }).length;
      $("ausgabeInfo").textContent = ok + " von " + eintraege.length + " Datei(en) erfolgreich.";
      setzeAusgabe(ok > 0); $("start").disabled = false;
    });
  });

  // Report direkt unter dem Zielordner, Ergebnisse in den Unterordnern der Quelle
  function alleDateien() {
    return ergebnisse.concat([{ name: "PSEUDO_PROTOKOLL.md", bytes: new TextEncoder().encode(protokollText) }]);
  }

  // Unterordner im Zielordner holen (anlegen nur beim Schreiben); liefert null, wenn er beim Prüfen fehlt
  function holeOrdner(wurzel, teile, anlegen) {
    return teile.reduce(function (p, t) {
      return p.then(function (o) {
        if (!o) return null;
        return o.getDirectoryHandle(t, { create: anlegen }).catch(function (e) {
          if (!anlegen && e && (e.name === "NotFoundError" || e.name === "TypeMismatchError")) return null;
          throw e;
        });
      });
    }, Promise.resolve(wurzel));
  }
  function teileVon(pfad) { var t = ZIP.sichererPfad(pfad).split("/"); return { ordner: t.slice(0, -1), name: t[t.length - 1] }; }

  $("zipSpeichern").addEventListener("click", function () {
    var zip = ZIP.erstelle(alleDateien());
    var url = URL.createObjectURL(new Blob([zip], { type: "application/zip" }));
    var a = document.createElement("a");
    a.href = url; a.download = "EdiPseudo_" + zeitstempel(new Date()) + ".zip";
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 10000);
    $("ausgabeInfo").textContent = "ZIP erstellt. Bitte nach Sichtprüfung ins Zielverzeichnis übertragen.";
  });

  $("ordnerSpeichern").addEventListener("click", function () {
    var dateien = alleDateien();
    window.showDirectoryPicker({ mode: "readwrite" }).then(function (ordner) {
      // Nichts überschreiben: vorhandene gleichnamige Dateien brechen das Speichern ab (Audit A5)
      return dateien.reduce(function (p, f) {
        return p.then(function () {
          var t = teileVon(f.name);
          return holeOrdner(ordner, t.ordner, false).then(function (o) {
            if (!o) return;
            return o.getFileHandle(t.name).then(function () {
              throw new Error("vorhanden");
            }, function (e) { if (e && e.name !== "NotFoundError" && e.name !== "TypeMismatchError") throw e; });
          });
        });
      }, Promise.resolve()).then(function () { return ordner; });
    }).then(function (ordner) {
      return dateien.reduce(function (p, f) {
        return p.then(function () {
          var t = teileVon(f.name);
          return holeOrdner(ordner, t.ordner, true)
            .then(function (o) { return o.getFileHandle(t.name, { create: true }); })
            .then(function (h) { return h.createWritable(); })
            .then(function (w) { return w.write(f.bytes).then(function () { return w.close(); }); });
        });
      }, Promise.resolve());
    }).then(function () {
      $("ausgabeInfo").textContent = "Gespeichert. Bitte nach Sichtprüfung ins Zielverzeichnis übertragen.";
    }, function () {
      $("ausgabeInfo").textContent = "Speichern abgebrochen: nicht erlaubt oder gleichnamige Datei im Ordner vorhanden (nichts überschrieben). Bitte einen leeren Ordner wählen.";
    });
  });

  $("speicherLeeren").addEventListener("click", function () {
    eintraege = []; ergebnisse = []; protokollText = "";
    window.location.reload();
  });

  zeigeListe();
})();
