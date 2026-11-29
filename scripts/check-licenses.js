#!/usr/bin/env node
/**
 * Faza 6: gate licencji zależności npm — blokuje licencje "viral" (GPL/AGPL)
 * w zależnościach produkcyjnych, aby kod pozostał czysty licencyjnie dla
 * komercyjnego wykorzystania. LGPL nie blokuje (dynamiczne linkowanie).
 *
 * Użycie: npx license-checker@25.0.1 --production --json --out licenses.tmp.json
 *         node scripts/check-licenses.js licenses.tmp.json
 */
'use strict';

import fs from 'node:fs';

const file = process.argv[2];
if (!file) {
  console.error('Usage: node scripts/check-licenses.js <licenses.json>');
  process.exit(2);
}

let packages;
try {
  packages = JSON.parse(fs.readFileSync(file, 'utf8'));
} catch (e) {
  console.error(`Nie udało się odczytać raportu licencji: ${e.message}`);
  process.exit(2);
}

// GPL/AGPL w skrócie ("GPL-3.0", "AGPLv3", "GNU GPL") — "LGPL" wykluczone
// (w "LGPL" sekwencja GPL jest poprzedzona literą L).
const ABBR = /AGPL|(^|[^A-Za-z])GPL/i;
// Pełne nazwy ("GNU General Public License") bez "Lesser".
const SPELLED = /General\s+Public\s+License/i;
// Dozwolone wyjątki: LGPL (skrót + pełna nazwa + historyczna "Library General
// Public License") oraz GPL z Classpath Exception ("GPL2 w/ CPE" — dual-license
// API Jakarta EE, bezpieczne komercyjnie).
const isExempt = (s) =>
  /Lesser\s+General\s+Public|Library\s+General\s+Public|Classpath\s+Exception|w\/\s*CPE/i.test(s);

const violations = [];
const unknown = [];

for (const [name, info] of Object.entries(packages)) {
  const license = String(info.licenses || '');
  if (license === 'UNKNOWN' || license.trim() === '') {
    unknown.push(`${name} (${info.version || '?'})`);
    continue;
  }
  const flagged =
    (ABBR.test(license) && !isExempt(license)) ||
    (SPELLED.test(license) && !isExempt(license));
  if (flagged) {
    violations.push(`${name} (${info.version || '?'}) -> ${license}`);
  }
}

console.log(`Sprawdzono ${Object.keys(packages).length} pakietów produkcyjnych.`);

if (unknown.length > 0) {
  console.warn(`\n⚠️  Nieznane licencje (${unknown.length}) — wymagają ręcznego przeglądu:`);
  for (const u of unknown) console.warn(`  - ${u}`);
}

if (violations.length > 0) {
  console.error('\n✖ GATE LICENCJI NIEZALICZONY — licencje viral (GPL/AGPL):');
  for (const v of violations) console.error(`  - ${v}`);
  process.exit(1);
}

console.log('✔ Gate licencji OK — brak GPL/AGPL w zależnościach produkcyjnych.');
