(function () {
  'use strict';

  var RND = window.RND;
  var root = document.getElementById('rechner');
  var JAHR = new Date().getFullYear();
  var DIREKT = root.hasAttribute('data-direkt');
  var GESAMT = DIREKT ? 4 : 5;
  var TEST = root.hasAttribute('data-test');
  var VERSAND = root.getAttribute('data-versand') || '';
  var DATENSCHUTZ = root.getAttribute('data-datenschutz') || '#';
  var HINWEIS = 'Die Ersteinschätzung ersetzt kein Gutachten und keine Steuerberatung. Für das Finanzamt zählt nur ein Gutachten eines qualifizierten Sachverständigen.';
  var SYMBOLE = {"efh": "<path fill=\"currentColor\" d=\"M240 208h-16v-72l2.34 2.34A8 8 0 0 0 237.66 127l-98.35-98.32a16 16 0 0 0-22.62 0L18.34 127a8 8 0 0 0 11.32 11.31L32 136v72H16a8 8 0 0 0 0 16h224a8 8 0 0 0 0-16M48 120l80-80l80 80v88h-48v-56a8 8 0 0 0-8-8h-48a8 8 0 0 0-8 8v56H48Zm96 88h-32v-48h32Z\"/>", "mfh": "<path fill=\"currentColor\" d=\"M240 208h-16V96a16 16 0 0 0-16-16h-64V32a16 16 0 0 0-24.88-13.32L39.12 72A16 16 0 0 0 32 85.34V208H16a8 8 0 0 0 0 16h224a8 8 0 0 0 0-16M208 96v112h-64V96ZM48 85.34L128 32v176H48ZM112 112v16a8 8 0 0 1-16 0v-16a8 8 0 1 1 16 0m-32 0v16a8 8 0 0 1-16 0v-16a8 8 0 1 1 16 0m0 56v16a8 8 0 0 1-16 0v-16a8 8 0 0 1 16 0m32 0v16a8 8 0 0 1-16 0v-16a8 8 0 0 1 16 0\"/>", "etw": "<path fill=\"currentColor\" d=\"M240 208h-8V72a8 8 0 0 0-8-8h-40V40a8 8 0 0 0-8-8H80a8 8 0 0 0-8 8v56H32a8 8 0 0 0-8 8v104h-8a8 8 0 0 0 0 16h224a8 8 0 0 0 0-16M40 112h40a8 8 0 0 0 8-8V48h80v24a8 8 0 0 0 8 8h40v128h-64v-40a8 8 0 0 0-8-8h-32a8 8 0 0 0-8 8v40H40Zm96 96h-16v-32h16ZM112 72a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8m0 32a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8m56 0a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8m-80 32a8 8 0 0 1-8 8H64a8 8 0 0 1 0-16h16a8 8 0 0 1 8 8m0 32a8 8 0 0 1-8 8H64a8 8 0 0 1 0-16h16a8 8 0 0 1 8 8m24-32a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8m56 0a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8m0 32a8 8 0 0 1 8-8h16a8 8 0 0 1 0 16h-16a8 8 0 0 1-8-8\"/>", "wgh": "<path fill=\"currentColor\" d=\"M232 96a8 8 0 0 0-.3-2.2l-14.35-50.2A16.07 16.07 0 0 0 202 32H54a16.07 16.07 0 0 0-15.35 11.6L24.31 93.8A8 8 0 0 0 24 96v16a40 40 0 0 0 16 32v72a8 8 0 0 0 8 8h160a8 8 0 0 0 8-8v-72a40 40 0 0 0 16-32zM54 48h148l11.42 40H42.61Zm50 56h48v8a24 24 0 0 1-48 0Zm-16 0v8a24 24 0 0 1-35.12 21.26a8 8 0 0 0-1.82-1.06A24 24 0 0 1 40 112v-8Zm112 104H56v-56.8a40.6 40.6 0 0 0 8 .8a40 40 0 0 0 32-16a40 40 0 0 0 64 0a40 40 0 0 0 32 16a40.6 40.6 0 0 0 8-.8Zm4.93-75.8a8 8 0 0 0-1.8 1.05A24 24 0 0 1 168 112v-8h48v8a24 24 0 0 1-11.07 20.2\"/>"};

  var OBJEKTE = [
    ['efh', 'Ein-/Zweifamilienhaus'],
    ['mfh', 'Mehrfamilienhaus'],
    ['etw', 'Eigentumswohnung'],
    ['wgh', 'Wohn- und Geschäftshaus']
  ];
  var NUTZUNG = [
    ['selbst', 'Selbst genutzt'],
    ['vermietet', 'Vermietet'],
    ['teil', 'Teilweise vermietet']
  ];

  var daten = { objekt: '', nutzung: '', baujahr: '', mod: {}, gebaeudewert: '', steuersatz: '', kontakt: {} };
  var schritt = 1;
  var fehler = '';
  var bericht = '';
  var gemeldet = '';
  var terminAngefragt = false;

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var eur = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
  var zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 2 });
  var zahl4 = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 4 });

  function optionen(name, liste, aktuell) {
    return '<div class="optionen">' + liste.map(function (o) {
      return '<label class="opt"><input type="radio" name="' + name + '" value="' + o[0] + '"' + (aktuell === o[0] ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>';
  }

  function pfeil() {
    return '<span class="pfeil"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span>';
  }

  function kopf() {
    var p = Math.round((schritt - 1) / GESAMT * 100);
    return '<div class="fortschritt"><div class="fortschritt-kopf"><span>Schritt ' + schritt + ' von ' + GESAMT + '</span><span>' + ['Objekt', 'Baujahr', 'Modernisierung', 'Steuer', 'Auswertung'][schritt - 1] + '</span></div>' +
      '<div class="balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><span style="width:' + Math.max(p, 6) + '%"></span></div></div>';
  }

  function knoepfe(weiterText) {
    return '<p class="fehler" role="alert" id="fehler">' + esc(fehler) + '</p>' +
      '<div class="knoepfe">' +
      (schritt > 1 ? '<span class="links"><button type="button" class="zurueck" data-aktion="zurueck">Zurück</button><button type="button" class="zurueck" data-aktion="neu">Zum Start</button></span>' : '<span></span>') +
      '<button type="submit" class="btn">' + weiterText + pfeil() + '</button></div>';
  }

  function kacheln() {
    return '<div class="kacheln">' + OBJEKTE.map(function (o) {
      return '<label class="kachel"><input type="radio" name="objekt" value="' + o[0] + '"' + (daten.objekt === o[0] ? ' checked' : '') + '>' +
        '<span><svg viewBox="0 0 256 256" aria-hidden="true">' + SYMBOLE[o[0]] + '</svg>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div>';
  }

  function seite1() {
    return '<h2 tabindex="-1">Um welche Immobilie geht es?</h2>' +
      '<fieldset><legend class="sr">Objektart</legend>' + kacheln() + '</fieldset>' +
      '<div class="aufklapp"' + (daten.objekt ? '' : ' hidden') + '>' +
      '<fieldset><legend>Wie wird sie aktuell genutzt?</legend>' + optionen('nutzung', NUTZUNG, daten.nutzung) + '</fieldset>' +
      (DIREKT ? '' : '<p class="hinweis">Am Ende schalten Sie Ihr Ergebnis durch Eingabe Ihrer Kontaktdaten frei.</p>') + '</div>';
  }

  function seite2() {
    return '<h2 tabindex="-1">Aus welchem Jahr stammt das Gebäude?</h2>' +
      '<p class="hinweis">Es zählt das ursprüngliche Baujahr, nicht das Jahr eines späteren Umbaus.</p>' +
      '<div class="feld"><label for="baujahr">Baujahr laut Bauakte</label>' +
      '<input type="number" id="baujahr" name="baujahr" inputmode="numeric" min="1700" max="' + JAHR + '" step="1" placeholder="z. B. 1974" value="' + esc(daten.baujahr) + '" autocomplete="off"></div>';
  }

  function seite3() {
    var zeilen = RND.ELEMENTE.map(function (e) {
      var liste = RND.ZEITSTUFEN.map(function (z) { return [z.key, z.text]; });
      return '<div class="mod-zeile"><fieldset><legend>' + esc(e.text) + '</legend>' + optionen('mod-' + e.key, liste, daten.mod[e.key] || 'nie') + '</fieldset></div>';
    }).join('');
    var grundriss = '<div class="mod-zeile"><fieldset><legend>Grundriss wesentlich verbessert</legend>' +
      optionen('mod-grundriss', [['nie', 'Nein'], ['ja', 'Ja']], daten.mod.grundriss || 'nie') + '</fieldset></div>';
    return '<h2 tabindex="-1">Welche Modernisierungen gab es?</h2>' +
      '<p class="hinweis">Geben Sie je Bereich an, wie lange die Maßnahme zurückliegt.</p>' + zeilen + grundriss;
  }

  function seite4() {
    return '<h2 tabindex="-1">Wie hoch ist der Gebäudewert?</h2>' +
      '<p class="hinweis">Beide Angaben benötigen wir für das Abschreibungsbeispiel (§ 7 Abs. 4 EStG). Schätzwerte genügen.</p>' +
      '<div class="raster2"><div class="feld"><label for="gw">Gebäudeanteil in € <span class="zusatz">(ohne Grundstück)</span></label>' +
      '<input type="number" id="gw" name="gw" inputmode="numeric" min="1" step="1000" placeholder="z. B. 300000" value="' + esc(daten.gebaeudewert) + '"></div>' +
      '<div class="feld"><label for="st">Ihr Grenzsteuersatz in %</label>' +
      '<input type="number" id="st" name="st" inputmode="decimal" min="1" max="45" step="1" placeholder="z. B. 42" value="' + esc(daten.steuersatz) + '"></div></div>';
  }

  function karte(r, s, etikett) {
    var anteil = Math.min(1, r.rnd / r.gnd);
    var umfang = 2 * Math.PI * 52;
    var maxSatz = Math.max(s.regelSatz, s.neuSatz);
    var balken = function (name, satz, klasse) {
      return '<div><span>' + name + '</span><i><b class="' + klasse + '" style="width:' + (satz / maxSatz * 100).toFixed(0) + '%"></b></i><em>' + zahl.format(satz) + ' %</em></div>';
    };
    return '<div class="vorschau"><p class="vorschau-etikett">' + etikett + '</p><div class="vorschau-oben">' +
      '<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="' + r.rnd + ' von ' + r.gnd + ' Jahren"><circle cx="60" cy="60" r="52" fill="none" stroke="#dde1e8" stroke-width="9"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#6fb38e" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (umfang * anteil).toFixed(1) + ' ' + umfang.toFixed(1) + '" transform="rotate(-90 60 60)"/>' +
      '<text x="60" y="64" text-anchor="middle" font-size="13" fill="#566074">von ' + r.gnd + ' J.</text></svg>' +
      '<div><p class="vorschau-zahl">' + r.rnd + ' Jahre</p><p class="vorschau-sub">Restnutzungsdauer (geschätzt)</p>' +
      '<p class="marke">' + (s.lohnt ? 'Ein Gutachten könnte sich rechnen' : 'Rechnerisch kein Steuervorteil') + '</p></div></div>' +
      '<div class="vergleich">' + balken('Regel-AfA', s.regelSatz, '') + balken('mit Gutachten', s.neuSatz, 'gruen') + '</div>' +
      '<div class="kennzahlen"><div class="kz"><b>' + (s.lohnt ? '≈ ' : '') + eur.format(s.steuerJahr) + '</b><span>Steuerersparnis pro Jahr (Beispiel)</span></div>' +
      '<div class="kz"><b>' + r.alter + ' Jahre</b><span>Gebäudealter</span></div>' +
      '<div class="kz"><b>' + r.punkte + ' / 20</b><span>Modernisierungspunkte</span></div></div></div>';
  }

  function gesperrt() {
    var muster = karte({ rnd: 48, gnd: 80, alter: 50, punkte: 6 }, { regelSatz: 2, neuSatz: 3, lohnt: true, steuerJahr: 1000 }, 'Ihr Ergebnis');
    return '<div class="sperre"><div class="sperre-inhalt" aria-hidden="true">' + muster + '</div>' +
      '<p class="sperre-marke"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>Ergebnis noch gesperrt</p></div>';
  }

  function seite5() {
    var k = TEST && !daten.kontakt.vn ? { vn: 'Test', nn: 'Person', em: 'test@example.de', tel: '01234 567890', ort: 'Alzey', ds: true } : daten.kontakt;
    var testhilfe = TEST ? '<div class="test-hinweis"><b>Testversion:</b> Die Kontaktdaten sind schon ausgefüllt, ein Klick auf „Test-Kontaktdaten abschicken“ schaltet das Ergebnis frei. Es wird nichts gesendet oder gespeichert.</div>' : '';
    var feld = function (id, typ, label, auto) {
      return '<div class="feld"><label for="' + id + '">' + label + '</label><input type="' + typ + '" id="' + id + '" name="' + id + '" autocomplete="' + auto + '" required maxlength="120" value="' + esc(k[id] || '') + '"></div>';
    };
    return '<h2 tabindex="-1">Ihr Ergebnis ist berechnet.</h2>' +
      '<p class="hinweis">Geben Sie Ihre Kontaktdaten an, um Restnutzungsdauer und Steuerbeispiel freizuschalten.</p>' + gesperrt() + testhilfe +
      '<div class="raster2">' + feld('vn', 'text', 'Vorname', 'given-name') + feld('nn', 'text', 'Name', 'family-name') +
      feld('em', 'email', 'E-Mail', 'email') + feld('tel', 'tel', 'Telefon', 'tel') + '</div>' +
      feld('ort', 'text', 'Wo befindet sich die Immobilie (Ort)?', 'address-level2') +
      '<div class="honig" aria-hidden="true"><label for="web">Webseite</label><input type="text" id="web" name="web" tabindex="-1" autocomplete="off"></div>' +
      '<label class="haken"><input type="checkbox" name="ds"' + (k.ds ? ' checked' : '') + '><span>Ich habe die <a href="' + esc(DATENSCHUTZ) + '" target="_blank" rel="noopener">Datenschutzerklärung</a> gelesen und bin mit der Verarbeitung meiner Angaben zur Beantwortung meiner Anfrage einverstanden.</span></label>';
  }

  function sende(typ) {
    if (!VERSAND || TEST) return Promise.resolve();
    var k = daten.kontakt;
    var d = new FormData();
    d.append('typ', typ);
    d.append('vorname', k.vn);
    d.append('name', k.nn);
    d.append('email', k.em);
    d.append('telefon', k.tel);
    d.append('ort', k.ort);
    d.append('webseite', k.web || '');
    d.append('bericht', bericht);
    return fetch(VERSAND, { method: 'POST', body: d, headers: { Accept: 'application/json' } }).then(function (antwort) {
      if (!antwort.ok) throw new Error('Versand fehlgeschlagen: ' + antwort.status);
    });
  }

  function terminBlock() {
    var erfolg = '<div class="erfolg"><svg viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="24" pathLength="1"/><path d="M15 27l8 8 15-16" pathLength="1"/></svg>' +
      '<p><b>Anfrage wurde übermittelt.</b><br>Wir melden uns in Kürze bei Ihnen.</p></div>';
    return '<div class="termin noprint" aria-live="polite">' + (terminAngefragt ? erfolg :
      '<button type="button" class="btn" data-aktion="termin">Beratungstermin vereinbaren' + pfeil() + '</button>') +
      '<p class="fehler" role="alert"></p>' +
      (!VERSAND && !TEST ? '<p class="klein-text">Vorschau: Es wird noch keine Nachricht verschickt.</p>' : '') + '</div>';
  }

  function zeile(a, b) { return '<div><span>' + a + '</span><span>' + b + '</span></div>'; }

  function ergebnis() {
    var r = RND.berechne({ baujahr: daten.baujahr, stichjahr: JAHR, mod: daten.mod });
    var k = r.koeff;

    var modZeilen = RND.ELEMENTE.map(function (e) {
      var z = daten.mod[e.key] || 'nie';
      var text = RND.ZEITSTUFEN.filter(function (s) { return s.key === z; })[0].text;
      return zeile(esc(e.text) + ' <small>(' + esc(text) + ')</small>', RND.elementPunkte(e, z) + ' P.');
    }).join('') + zeile('Grundriss wesentlich verbessert', (daten.mod.grundriss === 'ja' ? 1 : 0) + ' P.');

    var rechnung = r.nachFormel
      ? zeile('Relatives Alter ' + zahl.format(r.relAlter * 100) + ' % ≥ Schwelle ' + k[3] + ' %', 'Formel gilt') +
        zeile('RND nach Formel', zahl.format(r.rndGenau) + ' Jahre')
      : zeile('Relatives Alter ' + zahl.format(r.relAlter * 100) + ' % < Schwelle ' + k[3] + ' %', 'lineare Rechnung') +
        zeile('RND = GND − Alter', r.gnd + ' − ' + r.alter + ' = ' + r.rnd + ' Jahre');

    var formelText = r.nachFormel
      ? 'RND = a · Alter² / GND − b · Alter + c · GND\n     = ' + zahl4.format(k[0]) + ' · ' + Math.min(r.alter, r.gnd) + '² / ' + r.gnd + ' − ' + zahl4.format(k[1]) + ' · ' + Math.min(r.alter, r.gnd) + ' + ' + zahl4.format(k[2]) + ' · ' + r.gnd + '\n     = ' + zahl.format(r.rndGenau)
      : 'RND = GND − Alter = ' + r.gnd + ' − ' + r.alter + ' = ' + r.rnd;

    var steuer = '';
    var gw = Number(daten.gebaeudewert), st = Number(daten.steuersatz);
    if (gw > 0) {
      var s = RND.steuerBeispiel(r.baujahr, r.rnd, gw, st);
      steuer = '<div class="block"><h3>Rechenbeispiel Abschreibung</h3><div class="steuer">' +
        '<p>Regel-Abschreibung für Ihr Baujahr: <b>' + zahl.format(s.regelSatz) + ' % pro Jahr</b> (entspricht ' + zahl.format(s.regelDauer) + ' Jahren).</p>' +
        (s.lohnt
          ? '<p>Bei einer Restnutzungsdauer von ' + r.rnd + ' Jahren wären es rechnerisch <b>' + zahl.format(s.neuSatz) + ' % pro Jahr</b>. Das entspricht bei ' + eur.format(gw) + ' Gebäudewert einer zusätzlichen Abschreibung von ca. <b>' + eur.format(s.mehrAfaJahr) + ' pro Jahr</b>' +
            (st > 0 ? ', bei ' + zahl.format(st) + ' % Grenzsteuersatz rund <b>' + eur.format(s.steuerJahr) + ' Steuerersparnis pro Jahr</b> (insgesamt ca. ' + eur.format(s.steuerSumme) + ' über die Restnutzungsdauer, ohne Gewähr)' : '') + '.</p>'
          : '<p>Die verkürzte Restnutzungsdauer bringt hier rechnerisch keinen Vorteil gegenüber der Regel-Abschreibung.</p>') +
        '</div><p class="klein-text">Unverbindliches Rechenbeispiel, keine Steuerberatung. Ob sich im Einzelfall ein Vorteil ergibt, klärt Ihr Steuerberater.</p></div>';
    }

    var datum = new Date().toLocaleDateString('de-DE');
    var kurz = RND.steuerBeispiel(r.baujahr, r.rnd, gw, st);
    bericht = RND.bericht({ objektText: labelVon(OBJEKTE, daten.objekt), nutzungText: labelVon(NUTZUNG, daten.nutzung), gebaeudewert: gw, steuersatz: st, mod: daten.mod }, r, kurz);
    return '<div class="schritt' + (DIREKT ? '' : ' enthuellen') + '"><h2 tabindex="-1" class="sr">Ihr Ergebnis</h2>' +
      karte(r, kurz, 'Ihr Ergebnis · Stand ' + datum) +
      '<p class="klein-text">' + HINWEIS + '</p>' +
      (DIREKT ? '' : terminBlock()) +
      '<details class="rechenweg"><summary>So wurde gerechnet</summary><p class="hinweis">Modernisiertes Baujahr (fiktiv): <b>' + r.modernisiertesBaujahr + '</b></p>' +
      '<div class="block"><div class="weg">' +
      zeile('Objekt', esc(labelVon(OBJEKTE, daten.objekt)) + ', ' + esc(labelVon(NUTZUNG, daten.nutzung).toLowerCase())) +
      zeile('Gesamtnutzungsdauer (GND)', r.gnd + ' Jahre') +
      zeile('Alter ' + r.stichjahr + ' − ' + r.baujahr, r.alter + ' Jahre') +
      modZeilen + zeile('<b>Summe Modernisierungspunkte</b>', '<b>' + r.punkte + '</b>').replace('<div>', '<div class="summe">') +
      zeile('Modernisierungsstufe', r.stufe) + rechnung + '</div><div class="formel">' + esc(formelText).replace(/\n/g, '<br>').replace(/ {2,}/g, function (m) { return '&nbsp;'.repeat(m.length); }) + '</div></div>' +
      steuer +
      '<p class="klein-text">Rechengrundlage: ImmoWertV 2022, Anlage 2, Tabelle 3. Punkte je Zeitraum nach ImmoWertA, Tabelle a. Gesamtnutzungsdauer fest ' + r.gnd + ' Jahre. Das Steuerbeispiel berücksichtigt keine bereits vorgenommene Abschreibung.</p>' +
      '<div class="knoepfe noprint"><span></span><button type="button" class="btn hell" data-aktion="pdf">Als PDF speichern' + pfeil() + '</button></div></details>' +
      '<div class="knoepfe noprint"><span class="links"><button type="button" class="zurueck" data-aktion="aendern">Angaben ändern</button><button type="button" class="zurueck" data-aktion="neu">Zum Start (alles leeren)</button></span></div>' +
      (!TEST ? '' : '<div class="test-hinweis noprint"><b>Testmodus:</b> Es wird nichts gesendet oder gespeichert. Kontaktdaten bleiben im Browser.</div>') + '</div>';
  }

  function labelVon(liste, key) {
    var t = liste.filter(function (o) { return o[0] === key; })[0];
    return t ? t[1] : '';
  }

  function lies(form) {
    var d = new FormData(form);
    if (schritt === 1) { daten.objekt = d.get('objekt') || ''; daten.nutzung = d.get('nutzung') || ''; }
    if (schritt === 2) daten.baujahr = (d.get('baujahr') || '').trim();
    if (schritt === 3) {
      RND.ELEMENTE.forEach(function (e) { daten.mod[e.key] = d.get('mod-' + e.key) || 'nie'; });
      daten.mod.grundriss = d.get('mod-grundriss') || 'nie';
    }
    if (schritt === 4) { daten.gebaeudewert = (d.get('gw') || '').trim(); daten.steuersatz = (d.get('st') || '').trim(); }
    if (schritt === 5) {
      daten.kontakt = { vn: (d.get('vn') || '').trim(), nn: (d.get('nn') || '').trim(), em: (d.get('em') || '').trim(), tel: (d.get('tel') || '').trim(), ort: (d.get('ort') || '').trim(), ds: d.get('ds') === 'on', web: d.get('web') || '' };
    }
  }

  function pruefe() {
    if (schritt === 1) {
      if (!daten.objekt) return 'Bitte wählen Sie die Objektart.';
      if (!daten.nutzung) return 'Bitte geben Sie an, wie das Objekt genutzt wird.';
    }
    if (schritt === 2) {
      var r = RND.berechne({ baujahr: daten.baujahr, stichjahr: JAHR, mod: {} });
      if (r.fehler) return r.fehler;
    }
    if (schritt === 4) {
      if (!(Number(daten.gebaeudewert) > 0)) return 'Bitte geben Sie den Gebäudeanteil in Euro an.';
      if (!(Number(daten.steuersatz) >= 1 && Number(daten.steuersatz) <= 45)) return 'Bitte geben Sie einen Steuersatz zwischen 1 und 45 % an.';
    }
    if (schritt === 5) {
      var k = daten.kontakt;
      if (!k.vn || !k.nn) return 'Bitte geben Sie Vor- und Nachnamen an.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(k.em)) return 'Bitte geben Sie eine gültige E-Mail-Adresse an.';
      if (!/^[+\d][\d\s()\/.-]{4,}$/.test(k.tel)) return 'Bitte geben Sie eine gültige Telefonnummer an.';
      if (!k.ort) return 'Bitte geben Sie an, wo sich die Immobilie befindet.';
      if (!k.ds) return 'Bitte bestätigen Sie die Datenschutzerklärung.';
    }
    return '';
  }

  function zeige(fokus) {
    var inhalt = { 1: seite1, 2: seite2, 3: seite3, 4: seite4, 5: seite5 }[schritt]();
    var weiter = schritt === 5 ? (TEST ? 'Test-Kontaktdaten abschicken' : 'Ergebnis freischalten') : schritt === GESAMT ? 'Ergebnis anzeigen' : 'Weiter';
    var kompakt = schritt === 1 && !daten.objekt;
    var einstieg = schritt === 1 ? '<p class="hinweis einstieg">Schnell-Check ohne Gewähr. ' + HINWEIS + '</p>' : '';
    root.innerHTML = (kompakt ? '' : kopf()) + '<form class="schritt' + (kompakt ? ' kompakt' : '') + '" novalidate>' + inhalt + knoepfe(weiter) + einstieg + '</form>';
    if (fokus !== false) {
      var h = root.querySelector('h2');
      if (h) h.focus({ preventScroll: true });
      root.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
    }
  }

  function zeigeErgebnis() {
    root.innerHTML = ergebnis();
    var h = root.querySelector('h2');
    if (h) h.focus({ preventScroll: true });
    root.scrollIntoView({ block: 'start' });
  }

  root.addEventListener('submit', function (ev) {
    ev.preventDefault();
    lies(ev.target);
    if (schritt === 5 && daten.kontakt.web) return;
    fehler = pruefe();
    if (fehler) {
      var fe = root.querySelector('#fehler');
      fe.textContent = fehler;
      var feld = root.querySelector('input[type=number], input[type=text], input[type=email]');
      if (schritt === 4) feld = root.querySelector(Number(daten.gebaeudewert) > 0 ? '#st' : '#gw');
      if (schritt === 5) feld = [].filter.call(root.querySelectorAll('.feld input'), function (f) { return !f.value.trim(); })[0] || root.querySelector('#em');
      if (feld && (schritt === 2 || schritt === 4 || schritt === 5)) feld.setAttribute('aria-invalid', 'true');
      return;
    }
    if (schritt === GESAMT) {
      zeigeErgebnis();
      var stand = JSON.stringify([daten]);
      if (!DIREKT && stand !== gemeldet) {
        gemeldet = stand;
        terminAngefragt = false;
        root.querySelector('.termin').outerHTML = terminBlock();
        sende('rechner').catch(function (e) { gemeldet = ''; console.error(e); });
      }
      return;
    }
    schritt += 1;
    zeige();
  });

  root.addEventListener('click', function (ev) {
    var b = ev.target.closest('[data-aktion]');
    if (!b) return;
    var a = b.getAttribute('data-aktion');
    if (a === 'zurueck') {
      var form = root.querySelector('form');
      if (form) lies(form);
      schritt -= 1;
      fehler = '';
      zeige();
    }
    if (a === 'neu') {
      terminAngefragt = false; gemeldet = '';
      daten = { objekt: '', nutzung: '', baujahr: '', mod: {}, gebaeudewert: '', steuersatz: '', kontakt: {} };
      schritt = 1; fehler = ''; zeige();
    }
    if (a === 'aendern') { schritt = 1; fehler = ''; zeige(); }
    if (a === 'pdf') window.print();
    if (a === 'termin') {
      b.disabled = true;
      sende('termin').then(function () {
        terminAngefragt = true;
        root.querySelector('.termin').outerHTML = terminBlock();
      }).catch(function (e) {
        console.error(e);
        b.disabled = false;
        root.querySelector('.termin .fehler').textContent = 'Das hat leider nicht geklappt. Bitte versuchen Sie es erneut oder schreiben Sie an info@qm-werte.de.';
      });
    }
  });

  root.addEventListener('change', function (ev) {
    if (ev.target.name !== 'objekt') return;
    var form = root.querySelector('form.kompakt');
    if (!form) return;
    daten.objekt = ev.target.value;
    form.classList.remove('kompakt');
    form.querySelector('.aufklapp').hidden = false;
    form.insertAdjacentHTML('beforebegin', kopf());
  });

  zeige(false);
})();
