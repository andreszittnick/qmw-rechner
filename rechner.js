(function () {
  'use strict';

  var RND = window.RND;
  var root = document.getElementById('rechner');
  var JAHR = new Date().getFullYear();
  var DIREKT = root.hasAttribute('data-direkt');
  var GESAMT = DIREKT ? 4 : 5;
  var TEST = root.hasAttribute('data-test');

  var OBJEKTE = [
    ['efh', 'Einfamilienhaus'],
    ['zfh', 'Zweifamilienhaus'],
    ['mfh', 'Mehrfamilienhaus'],
    ['etw', 'Eigentumswohnung'],
    ['wgh', 'Wohn- und Geschäftshaus']
  ];
  var NUTZUNG = [
    ['selbst', 'Selbst genutzt'],
    ['vermietet', 'Vermietet'],
    ['teil', 'Teils selbst genutzt, teils vermietet']
  ];

  var daten = { objekt: '', nutzung: '', baujahr: '', mod: {}, gebaeudewert: '', steuersatz: '', kontakt: {} };
  var schritt = 1;
  var fehler = '';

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
    return '<div class="fortschritt"><div class="fortschritt-kopf"><span>Schritt ' + schritt + ' von ' + GESAMT + '</span><span>' + ['Objekt', 'Baujahr', 'Modernisierung', 'Steuer (freiwillig)', 'Auswertung'][schritt - 1] + '</span></div>' +
      '<div class="balken" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + p + '"><span style="width:' + Math.max(p, 6) + '%"></span></div></div>';
  }

  function knoepfe(weiterText) {
    return '<p class="fehler" role="alert" id="fehler">' + esc(fehler) + '</p>' +
      '<div class="knoepfe">' +
      (schritt > 1 ? '<span class="links"><button type="button" class="zurueck" data-aktion="zurueck">Zurück</button><button type="button" class="zurueck" data-aktion="neu">Zum Start</button></span>' : '<span></span>') +
      '<button type="submit" class="btn">' + weiterText + pfeil() + '</button></div>';
  }

  function seite1() {
    return '<h2 tabindex="-1">Um welches Objekt geht es?</h2>' +
      '<fieldset><legend>Objektart</legend>' + optionen('objekt', OBJEKTE, daten.objekt) + '</fieldset>' +
      '<fieldset><legend>Wie wird sie genutzt?</legend>' + optionen('nutzung', NUTZUNG, daten.nutzung) + '</fieldset>';
  }

  function seite2() {
    return '<h2 tabindex="-1">Aus welchem Jahr stammt das Gebäude?</h2>' +
      '<p class="hinweis">Es zählt das ursprüngliche Baujahr, nicht das Jahr eines späteren Umbaus.</p>' +
      '<div class="feld"><label for="baujahr">Baujahr laut Bauakte oder Kaufvertrag</label>' +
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
      '<p class="hinweis">Geben Sie je Bereich an, wie lange die Maßnahme zurückliegt. Bereiche ohne Angabe zählen als nicht modernisiert.</p>' + zeilen + grundriss;
  }

  function seite4() {
    return '<h2 tabindex="-1">Wie hoch ist der Gebäudewert?</h2>' +
      '<p class="hinweis">Freiwillig. Mit diesen Angaben zeigen wir ein Rechenbeispiel zur Abschreibung (§ 7 Abs. 4 EStG). Sie können den Schritt überspringen.</p>' +
      '<div class="raster2"><div class="feld"><label for="gw">Gebäudeanteil in € <span class="zusatz">(ohne Grundstück)</span></label>' +
      '<input type="number" id="gw" name="gw" inputmode="numeric" min="0" step="1000" placeholder="z. B. 300000" value="' + esc(daten.gebaeudewert) + '"></div>' +
      '<div class="feld"><label for="st">Ihr Grenzsteuersatz in %</label>' +
      '<input type="number" id="st" name="st" inputmode="decimal" min="0" max="45" step="1" placeholder="z. B. 42" value="' + esc(daten.steuersatz) + '"></div></div>';
  }

  function vorschau() {
    var r = RND.berechne({ baujahr: daten.baujahr, stichjahr: JAHR, mod: daten.mod });
    var gw = Number(daten.gebaeudewert), st = Number(daten.steuersatz);
    var s = RND.steuerBeispiel(r.baujahr, r.rnd, gw, st);
    var anteil = Math.min(1, r.rnd / r.gnd);
    var umfang = 2 * Math.PI * 52;
    var maxSatz = Math.max(s.regelSatz, s.neuSatz);
    var dritte = gw > 0 && st > 0 && s.lohnt
      ? '<b>≈ ' + eur.format(s.steuerJahr) + '</b><span>Steuerersparnis pro Jahr (Beispiel)</span>'
      : '<b>Stufe ' + r.stufe + '</b><span>Modernisierungsstufe</span>';
    return '<div class="vorschau"><p class="vorschau-etikett">Ihr Vorschauwert</p><div class="vorschau-oben">' +
      '<svg class="ring" viewBox="0 0 120 120" role="img" aria-label="' + r.rnd + ' von ' + r.gnd + ' Jahren"><circle cx="60" cy="60" r="52" fill="none" stroke="#dde1e8" stroke-width="9"/>' +
      '<circle cx="60" cy="60" r="52" fill="none" stroke="#6fb38e" stroke-width="9" stroke-linecap="round" stroke-dasharray="' + (umfang * anteil).toFixed(1) + ' ' + umfang.toFixed(1) + '" transform="rotate(-90 60 60)"/>' +
      '<text x="60" y="64" text-anchor="middle" font-size="13" fill="#566074">von ' + r.gnd + ' J.</text></svg>' +
      '<div><p class="vorschau-zahl">' + r.rnd + ' Jahre</p><p class="vorschau-sub">Restnutzungsdauer (geschätzt)</p>' +
      (s.lohnt ? '<p class="marke">Ein Gutachten könnte sich rechnen</p>' : '') + '</div></div>' +
      '<div class="vergleich"><div><span>Regel-AfA</span><i><b style="width:' + (s.regelSatz / maxSatz * 100).toFixed(0) + '%"></b></i><em>' + zahl.format(s.regelSatz) + ' %</em></div>' +
      '<div><span>mit Gutachten</span><i><b class="gruen" style="width:' + (s.neuSatz / maxSatz * 100).toFixed(0) + '%"></b></i><em>' + zahl.format(s.neuSatz) + ' %</em></div></div>' +
      '<div class="kennzahlen"><div class="kz"><b>' + r.alter + ' Jahre</b><span>Gebäudealter</span></div>' +
      '<div class="kz"><b>' + r.punkte + ' / 20</b><span>Modernisierungspunkte</span></div><div class="kz">' + dritte + '</div></div></div>';
  }

  function seite5() {
    var k = daten.kontakt;
    var testhilfe = TEST ? '<div class="test-hinweis"><b>Testversion:</b> Es wird nichts gesendet oder gespeichert. Sie müssen keine echten Daten eingeben. <button type="button" class="zurueck" data-aktion="beispiel">Testdaten einfügen</button></div>' : '';
    return vorschau() + '<h2 tabindex="-1">Ausführliche Auswertung als PDF</h2>' + testhilfe +
      '<p class="hinweis">Mit Rechenweg, Punkteübersicht und Abschreibungsvergleich. Dafür brauchen wir kurz Ihre Kontaktdaten.</p>' +
      '<div class="raster2"><div class="feld"><label for="vn">Vorname</label><input type="text" id="vn" name="vn" autocomplete="given-name" value="' + esc(k.vn || '') + '"></div>' +
      '<div class="feld"><label for="nn">Nachname</label><input type="text" id="nn" name="nn" autocomplete="family-name" value="' + esc(k.nn || '') + '"></div>' +
      '<div class="feld"><label for="em">E-Mail</label><input type="email" id="em" name="em" autocomplete="email" value="' + esc(k.em || '') + '"></div>' +
      '<div class="feld"><label for="tel">Telefon <span class="zusatz">(freiwillig, für Rückfragen)</span></label><input type="tel" id="tel" name="tel" autocomplete="tel" value="' + esc(k.tel || '') + '"></div></div>' +
      '<div class="honig" aria-hidden="true"><label for="web">Webseite</label><input type="text" id="web" name="web" tabindex="-1" autocomplete="off"></div>' +
      '<label class="haken"><input type="checkbox" name="ds"' + (k.ds ? ' checked' : '') + '><span>Ich habe die <a href="#" onclick="return false">Datenschutzerklärung</a> [PLATZHALTER: Link] gelesen und bin mit der Verarbeitung meiner Angaben zur Beantwortung meiner Anfrage einverstanden.</span></label>';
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
    return '<div class="schritt"><h2 tabindex="-1" class="sr">Ihre Auswertung</h2>' +
      '<div class="ergebnis-kopf"><p class="klein">Geschätzte Restnutzungsdauer · Stand ' + datum + '</p>' +
      '<p class="ergebnis-zahl">' + r.rnd + '<small>Jahre</small></p>' +
      '<p>Modernisiertes Baujahr (fiktiv): <b>' + r.modernisiertesBaujahr + '</b></p></div>' +
      '<div class="kennzahlen"><div class="kz"><b>' + r.baujahr + '</b><span>Baujahr (Alter ' + r.alter + ' Jahre)</span></div>' +
      '<div class="kz"><b>' + r.gnd + ' Jahre</b><span>Gesamtnutzungsdauer</span></div>' +
      '<div class="kz"><b>' + r.punkte + ' Punkte</b><span>Modernisierungsgrad, Stufe ' + r.stufe + '</span></div></div>' +
      '<div class="block"><h3>So wurde gerechnet</h3><div class="weg">' +
      zeile('Objekt', esc(labelVon(OBJEKTE, daten.objekt)) + ', ' + esc(labelVon(NUTZUNG, daten.nutzung).toLowerCase())) +
      zeile('Gesamtnutzungsdauer (GND)', r.gnd + ' Jahre') +
      zeile('Alter ' + r.stichjahr + ' − ' + r.baujahr, r.alter + ' Jahre') +
      modZeilen + zeile('<b>Summe Modernisierungspunkte</b>', '<b>' + r.punkte + '</b>').replace('<div>', '<div class="summe">') +
      zeile('Modernisierungsstufe', r.stufe) + rechnung + '</div><div class="formel">' + esc(formelText).replace(/\n/g, '<br>').replace(/ {2,}/g, function (m) { return '&nbsp;'.repeat(m.length); }) + '</div></div>' +
      steuer +
      '<p class="klein-text">Diese Auswertung ist eine erste, unverbindliche Einschätzung auf Basis Ihrer Angaben und ersetzt kein Gutachten. Für eine belastbare Restnutzungsdauer, etwa gegenüber dem Finanzamt, ist ein Gutachten eines Sachverständigen nötig.</p>' +
      '<p class="klein-text">Rechengrundlage: ImmoWertV 2022, Anlage 2, Tabelle 3. Punkte je Zeitraum nach ImmoWertA, Tabelle a. Gesamtnutzungsdauer fest ' + r.gnd + ' Jahre. Das Steuerbeispiel berücksichtigt keine bereits vorgenommene Abschreibung.</p>' +
      (DIREKT ? '' : '<div class="block noprint"><h3>Und jetzt?</h3><p>Ein Restnutzungsdauergutachten macht aus dieser Einschätzung einen belastbaren Nachweis. Wir melden uns bei Ihnen, wenn Sie das möchten. [PLATZHALTER: Text und Angebot mit Jan abstimmen]</p></div>') +
      '<div class="knoepfe noprint"><span class="links"><button type="button" class="zurueck" data-aktion="aendern">Angaben ändern</button><button type="button" class="zurueck" data-aktion="neu">Zum Start (alles leeren)</button></span>' +
      '<button type="button" class="btn" data-aktion="pdf">Als PDF speichern' + pfeil() + '</button></div>' +
      (DIREKT ? '' : '<div class="test-hinweis noprint"><b>Testmodus:</b> Es wird nichts gesendet oder gespeichert. Kontaktdaten bleiben im Browser.</div>') + '</div>';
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
      daten.kontakt = { vn: (d.get('vn') || '').trim(), nn: (d.get('nn') || '').trim(), em: (d.get('em') || '').trim(), tel: (d.get('tel') || '').trim(), ds: d.get('ds') === 'on', web: d.get('web') || '' };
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
      if (daten.gebaeudewert !== '' && !(Number(daten.gebaeudewert) >= 0)) return 'Bitte einen gültigen Gebäudewert eingeben.';
      if (daten.steuersatz !== '' && !(Number(daten.steuersatz) >= 0 && Number(daten.steuersatz) <= 45)) return 'Der Steuersatz muss zwischen 0 und 45 % liegen.';
    }
    if (schritt === 5) {
      var k = daten.kontakt;
      if (!k.vn || !k.nn) return 'Bitte geben Sie Vor- und Nachnamen an.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(k.em)) return 'Bitte geben Sie eine gültige E-Mail-Adresse an.';
      if (!k.ds) return 'Bitte bestätigen Sie die Datenschutzerklärung.';
    }
    return '';
  }

  function zeige(fokus) {
    var inhalt = { 1: seite1, 2: seite2, 3: seite3, 4: seite4, 5: seite5 }[schritt]();
    var weiter = schritt === 5 ? 'Auswertung anfordern' : schritt === GESAMT ? 'Ergebnis anzeigen' : 'Weiter';
    root.innerHTML = kopf() + '<form class="schritt" novalidate>' + inhalt + knoepfe(weiter) + '</form>';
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
      if (schritt === 5) feld = root.querySelector('#vn');
      if (feld && (schritt === 2 || schritt === 5)) feld.setAttribute('aria-invalid', 'true');
      return;
    }
    if (schritt === GESAMT) { zeigeErgebnis(); return; }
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
      daten = { objekt: '', nutzung: '', baujahr: '', mod: {}, gebaeudewert: '', steuersatz: '', kontakt: {} };
      schritt = 1; fehler = ''; zeige();
    }
    if (a === 'aendern') { schritt = 1; fehler = ''; zeige(); }
    if (a === 'pdf') window.print();
    if (a === 'beispiel') {
      root.querySelector('#vn').value = 'Test';
      root.querySelector('#nn').value = 'Person';
      root.querySelector('#em').value = 'test@example.de';
      root.querySelector('[name=ds]').checked = true;
      root.querySelector('#fehler').textContent = '';
    }
  });

  zeige(false);
})();
