(function (root) {
  'use strict';

  var GND_STANDARD = 80;

  // ImmoWertV 2022, Anlage 2, Tabelle 3 (https://www.gesetze-im-internet.de/immowertv_2022/anlage_2.html)
  // Je Modernisierungspunkte: [a, b, c, ab relativem Alter in %]
  var TABELLE3 = [
    [1.25, 2.625, 1.525, 60],
    [1.25, 2.625, 1.525, 60],
    [1.0767, 2.2757, 1.3878, 55],
    [0.9033, 1.9263, 1.2505, 55],
    [0.73, 1.577, 1.1133, 40],
    [0.6725, 1.4578, 1.085, 35],
    [0.615, 1.3385, 1.0567, 30],
    [0.5575, 1.2193, 1.0283, 25],
    [0.5, 1.1, 1.0, 20],
    [0.466, 1.027, 0.9906, 19],
    [0.432, 0.954, 0.9811, 18],
    [0.398, 0.881, 0.9717, 17],
    [0.364, 0.808, 0.9622, 16],
    [0.33, 0.735, 0.9528, 15],
    [0.304, 0.676, 0.9506, 14],
    [0.278, 0.617, 0.9485, 13],
    [0.252, 0.558, 0.9463, 12],
    [0.226, 0.499, 0.9442, 11],
    [0.2, 0.44, 0.942, 10],
    [0.2, 0.44, 0.942, 10],
    [0.2, 0.44, 0.942, 10]
  ];

  function koeffizienten(stufe) {
    return TABELLE3[Math.max(0, Math.min(20, stufe))].slice();
  }

  var ELEMENTE = [
    { key: 'dach', text: 'Dach erneuert (inkl. Wärmedämmung)', punkte: [4, 3, 2, 1] },
    { key: 'fenster', text: 'Fenster und Außentüren', punkte: [2, 2, 1, 0] },
    { key: 'leitungen', text: 'Leitungen (Strom, Gas, Wasser, Abwasser)', punkte: [2, 2, 2, 1] },
    { key: 'heizung', text: 'Heizungsanlage', punkte: [2, 2, 1, 0] },
    { key: 'fassade', text: 'Wärmedämmung der Außenwände', punkte: [4, 3, 2, 1] },
    { key: 'baeder', text: 'Bäder', punkte: [2, 1, 0, 0] },
    { key: 'innen', text: 'Innenausbau (z.B. Decken, Böden, Treppen)', punkte: [2, 2, 2, 1] }
  ];
  var ZEITSTUFEN = [
    { key: 'j5', text: 'bis 5 Jahre her' },
    { key: 'j10', text: '5 bis 10 Jahre her' },
    { key: 'j15', text: '10 bis 15 Jahre her' },
    { key: 'j20', text: '15 bis 20 Jahre her' },
    { key: 'nie', text: 'nie / länger her' }
  ];
  var GRUNDRISS_PUNKTE = 1;

  function elementPunkte(element, zeit) {
    var i = ZEITSTUFEN.findIndex(function (z) { return z.key === zeit; });
    if (i < 0 || i > 3) return 0;
    return element.punkte[i];
  }

  function modernisierungsPunkte(mod) {
    mod = mod || {};
    var summe = 0;
    ELEMENTE.forEach(function (e) { summe += elementPunkte(e, mod[e.key]); });
    if (mod.grundriss === 'ja') summe += GRUNDRISS_PUNKTE;
    return summe;
  }

  function stufeAusPunkten(p) {
    return Math.max(0, Math.min(20, Math.round(p)));
  }

  function berechne(eingabe) {
    var gnd = eingabe.gnd || GND_STANDARD;
    var stichjahr = eingabe.stichjahr || new Date().getFullYear();
    var baujahr = Number(eingabe.baujahr);
    if (!Number.isInteger(baujahr)) return { fehler: 'Bitte ein gültiges Baujahr eingeben.' };
    if (baujahr < 1700) return { fehler: 'Das Baujahr liegt unplausibel weit zurück.' };
    var alter = stichjahr - baujahr;
    if (alter < 0) return { fehler: 'Das Baujahr liegt in der Zukunft.' };

    var punkte = eingabe.punkte != null ? eingabe.punkte : modernisierungsPunkte(eingabe.mod);
    var stufe = stufeAusPunkten(punkte);
    var k = koeffizienten(stufe);
    var relAlter = alter / gnd;
    var alterRechnung = Math.min(alter, gnd);
    var nachFormel = relAlter >= k[3] / 100;
    var rnd = nachFormel
      ? k[0] / gnd * alterRechnung * alterRechnung - k[1] * alterRechnung + k[2] * gnd
      : Math.max(gnd - alter, 0);

    return {
      stichjahr: stichjahr, baujahr: baujahr, alter: alter, gnd: gnd,
      punkte: punkte, stufe: stufe, koeff: k, relAlter: relAlter,
      nachFormel: nachFormel, rndGenau: rnd, rnd: Math.round(rnd),
      modernisiertesBaujahr: Math.round(stichjahr + rnd - gnd)
    };
  }

  function regelAfa(baujahr) {
    return baujahr < 1925 ? 2.5 : baujahr >= 2023 ? 3 : 2;
  }

  function steuerBeispiel(baujahr, rnd, gebaeudewert, steuersatz) {
    var regel = regelAfa(baujahr);
    var regelDauer = 100 / regel;
    var lohnt = rnd > 0 && rnd < regelDauer;
    var neu = lohnt ? 100 / rnd : regel;
    var mehrAfa = lohnt && gebaeudewert > 0 ? gebaeudewert * (neu - regel) / 100 : 0;
    var satz = steuersatz > 0 ? steuersatz / 100 : 0;
    return {
      regelSatz: regel, regelDauer: regelDauer, neuSatz: neu, lohnt: lohnt,
      mehrAfaJahr: mehrAfa, steuerJahr: mehrAfa * satz, steuerSumme: mehrAfa * satz * rnd
    };
  }

  function bericht(d, r, s) {
    var zahl = function (x) { return (Math.round(x * 100) / 100).toLocaleString('de-DE'); };
    var euro = function (x) { return Math.round(x).toLocaleString('de-DE') + ' €'; };
    var z = [
      'Objektart: ' + d.objektText,
      'Aktuelle Nutzung: ' + d.nutzungText,
      'Baujahr laut Bauakte: ' + r.baujahr,
      'Gebäudealter: ' + r.alter + ' Jahre',
      'Gebäudeanteil: ' + euro(Number(d.gebaeudewert)),
      'Grenzsteuersatz: ' + d.steuersatz + ' %',
      '',
      'Modernisierungen:'
    ];
    ELEMENTE.forEach(function (e) {
      var stufe = (d.mod || {})[e.key] || 'nie';
      var text = ZEITSTUFEN.filter(function (x) { return x.key === stufe; })[0].text;
      z.push('- ' + e.text + ': ' + text + ' (' + elementPunkte(e, stufe) + ' P.)');
    });
    z.push('- Grundriss wesentlich verbessert: ' + ((d.mod || {}).grundriss === 'ja' ? 'ja (' + GRUNDRISS_PUNKTE + ' P.)' : 'nein (0 P.)'));
    z.push('', 'Ergebnis:',
      'Modernisierungspunkte: ' + r.punkte + ' von 20',
      'Gesamtnutzungsdauer: ' + r.gnd + ' Jahre',
      'Rechenart: ' + (r.nachFormel ? 'Formel ImmoWertV Anlage 2' : 'GND minus Alter'),
      'Restnutzungsdauer: ' + r.rnd + ' Jahre (genau ' + zahl(r.rndGenau) + ')',
      'Modernisiertes Baujahr (fiktiv): ' + r.modernisiertesBaujahr,
      'Regel-AfA: ' + zahl(s.regelSatz) + ' %',
      'AfA mit Gutachten: ' + zahl(s.neuSatz) + ' %',
      'Zusätzliche Abschreibung pro Jahr: ' + euro(s.mehrAfaJahr),
      'Steuerersparnis pro Jahr: ' + euro(s.steuerJahr),
      'Steuerersparnis über die Restnutzungsdauer: ' + euro(s.steuerSumme));
    return z.join('\n');
  }

  var api = {
    GND_STANDARD: GND_STANDARD, ELEMENTE: ELEMENTE, ZEITSTUFEN: ZEITSTUFEN,
    koeffizienten: koeffizienten, elementPunkte: elementPunkte, modernisierungsPunkte: modernisierungsPunkte,
    stufeAusPunkten: stufeAusPunkten, berechne: berechne, regelAfa: regelAfa,
    steuerBeispiel: steuerBeispiel, bericht: bericht
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.RND = api;
})(typeof self !== 'undefined' ? self : this);
