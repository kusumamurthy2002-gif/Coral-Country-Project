/**
 * Terminal formatting for countries-explorer using cli-table3.
 */

import Table from 'cli-table3';

/** Format a number with comma separators */
const fmt = (n) => n != null ? Number(n).toLocaleString() : '—';

/**
 * Print the region summary table.
 * @param {Array<Object>} rows
 */
export function printSummary(rows) {
  console.log('\n🌍  World Countries — Region Summary');
  console.log('─'.repeat(52));

  if (!rows.length) { console.log('  No data.\n'); return; }

  const table = new Table({
    head: ['Region', 'Countries', 'Total Population'],
    colWidths: [16, 12, 22],
    style: { head: ['cyan'] },
  });

  let totalCountries = 0;
  let totalPop = 0;

  for (const r of rows) {
    table.push([
      r.region ?? '—',
      fmt(r.countries),
      fmt(r.total_pop),
    ]);
    totalCountries += Number(r.countries ?? 0);
    totalPop += Number(r.total_pop ?? 0);
  }

  console.log(table.toString());
  console.log(`  Total: ${fmt(totalCountries)} countries · ${fmt(totalPop)} people\n`);
}

/**
 * Print countries in a region.
 * @param {string} region
 * @param {Array<Object>} rows
 */
export function printRegion(region, rows) {
  console.log(`\n🌍  Countries in ${region}  (sorted by population)`);
  console.log('─'.repeat(60));

  if (!rows.length) { console.log(`  No countries found for region: ${region}\n`); return; }

  const table = new Table({
    head: ['Country', 'Population', 'Area km²'],
    colWidths: [28, 18, 16],
    style: { head: ['cyan'] },
  });

  let totalPop = 0;
  for (const r of rows) {
    table.push([
      r.country ?? r.name__common ?? '—',
      fmt(r.population),
      r.area ? fmt(Math.round(r.area)) : '—',
    ]);
    totalPop += Number(r.population ?? 0);
  }

  console.log(table.toString());
  console.log(`  ${rows.length} countries shown · Total population: ${fmt(totalPop)}\n`);
}

/**
 * Print top N most populous countries.
 * @param {number} n
 * @param {Array<Object>} rows
 */
export function printTopPopulation(n, rows) {
  console.log(`\n👥  Top ${n} Most Populous Countries`);
  console.log('─'.repeat(56));

  if (!rows.length) { console.log('  No data.\n'); return; }

  const table = new Table({
    head: ['#', 'Country', 'Region', 'Population'],
    colWidths: [5, 26, 14, 18],
    style: { head: ['cyan'] },
  });

  rows.forEach((r, i) => {
    table.push([
      i + 1,
      r.country ?? r.name__common ?? '—',
      r.region ?? '—',
      fmt(r.population),
    ]);
  });

  const total = rows.reduce((s, r) => s + Number(r.population ?? 0), 0);
  console.log(table.toString());
  console.log(`  Combined population: ${fmt(total)}\n`);
}

/**
 * Print top N largest countries by area.
 * @param {number} n
 * @param {Array<Object>} rows
 */
export function printLargestArea(n, rows) {
  console.log(`\n🗺️   Top ${n} Largest Countries by Area`);
  console.log('─'.repeat(56));

  if (!rows.length) { console.log('  No data.\n'); return; }

  const table = new Table({
    head: ['#', 'Country', 'Region', 'Area km²'],
    colWidths: [5, 26, 14, 16],
    style: { head: ['cyan'] },
  });

  rows.forEach((r, i) => {
    table.push([
      i + 1,
      r.country ?? r.name__common ?? '—',
      r.region ?? '—',
      r.area ? fmt(Math.round(r.area)) : '—',
    ]);
  });

  console.log(table.toString());
  console.log(`  ${rows.length} countries shown\n`);
}
