/**
 * countries-explorer
 *
 * CLI tool to explore world country data via Coral SQL (REST Countries API).
 *
 * Usage:
 *   node index.js                      → region summary
 *   node index.js --region Asia        → countries in Asia
 *   node index.js --top 15             → top 15 by population
 *   node index.js --largest 10         → top 10 by area
 *   node index.js --dry-run            → mock data, no Coral needed
 */

import { runCoralQuery, checkCoralConnection } from './src/coral.js';
import {
  summaryQuery,
  regionQuery,
  topPopulationQuery,
  largestAreaQuery,
} from './src/queries.js';
import {
  printSummary,
  printRegion,
  printTopPopulation,
  printLargestArea,
} from './src/format.js';

// ── Parse CLI flags ──────────────────────────────────────────────────────────
const args = process.argv.slice(2);

const getFlag = (name, def = null) => {
  const i = args.indexOf(name);
  if (i === -1) return def;
  return args[i + 1] ?? true;
};

const region   = getFlag('--region');
const top      = getFlag('--top');
const largest  = getFlag('--largest');
const dryRun   = args.includes('--dry-run');

// ── Banner ───────────────────────────────────────────────────────────────────
console.log('');
console.log('╔══════════════════════════════════════════════╗');
console.log('║      🌍  Countries Explorer  (Coral + Kiro)  ║');
console.log('╚══════════════════════════════════════════════╝');

// ── Dry-run mock data ────────────────────────────────────────────────────────
const MOCK_REGIONS = {
  asia: [
    { country: 'China',       population: 1412600000, area: 9596960 },
    { country: 'India',       population: 1380004385, area: 3287263 },
    { country: 'Indonesia',   population: 273523621,  area: 1904569 },
    { country: 'Pakistan',    population: 220892340,  area: 881912  },
    { country: 'Bangladesh',  population: 164689383,  area: 147570  },
    { country: 'Japan',       population: 125960000,  area: 377930  },
    { country: 'Philippines', population: 109581078,  area: 342353  },
    { country: 'Vietnam',     population: 97338579,   area: 331212  },
  ],
  europe: [
    { country: 'Russia',         population: 145912025, area: 17098242 },
    { country: 'Germany',        population: 83783942,  area: 357114  },
    { country: 'United Kingdom', population: 67886011,  area: 242900  },
    { country: 'France',         population: 65273511,  area: 551695  },
    { country: 'Italy',          population: 60461826,  area: 301336  },
    { country: 'Spain',          population: 46754778,  area: 505990  },
    { country: 'Ukraine',        population: 43733762,  area: 603550  },
    { country: 'Poland',         population: 37846611,  area: 312679  },
  ],
  africa: [
    { country: 'Nigeria',      population: 206139589, area: 923768  },
    { country: 'Ethiopia',     population: 114963588, area: 1104300 },
    { country: 'Egypt',        population: 102334404, area: 1002450 },
    { country: 'DR Congo',     population: 89561403,  area: 2344858 },
    { country: 'Tanzania',     population: 59734218,  area: 945087  },
    { country: 'South Africa', population: 59308690,  area: 1219090 },
    { country: 'Kenya',        population: 53771296,  area: 580367  },
    { country: 'Algeria',      population: 43851044,  area: 2381741 },
  ],
  americas: [
    { country: 'United States', population: 331002651, area: 9372610 },
    { country: 'Brazil',        population: 212559417, area: 8515767 },
    { country: 'Mexico',        population: 128932753, area: 1964375 },
    { country: 'Colombia',      population: 50882891,  area: 1141748 },
    { country: 'Argentina',     population: 45195774,  area: 2780400 },
    { country: 'Canada',        population: 37742154,  area: 9984670 },
    { country: 'Peru',          population: 32971854,  area: 1285216 },
    { country: 'Venezuela',     population: 28435943,  area: 916445  },
  ],
  oceania: [
    { country: 'Australia',       population: 25499884, area: 7692024 },
    { country: 'Papua New Guinea',population: 8947024,  area: 462840  },
    { country: 'New Zealand',     population: 4822233,  area: 270467  },
    { country: 'Fiji',            population: 896445,   area: 18272   },
    { country: 'Solomon Islands', population: 686884,   area: 28896   },
    { country: 'Vanuatu',         population: 307145,   area: 12189   },
  ],
};

if (dryRun) {
  console.log('  Mode: dry-run (mock data)\n');

  if (region) {
    const key = region.toLowerCase();
    const rows = MOCK_REGIONS[key] ?? MOCK_REGIONS.asia;
    printRegion(region, rows);
  } else if (top) {
    const mockTop = [
      { country: 'China',         region: 'Asia',     population: 1412600000 },
      { country: 'India',         region: 'Asia',     population: 1380004385 },
      { country: 'United States', region: 'Americas', population: 331002651  },
      { country: 'Indonesia',     region: 'Asia',     population: 273523621  },
      { country: 'Pakistan',      region: 'Asia',     population: 220892340  },
      { country: 'Brazil',        region: 'Americas', population: 212559417  },
      { country: 'Nigeria',       region: 'Africa',   population: 206139589  },
      { country: 'Bangladesh',    region: 'Asia',     population: 164689383  },
      { country: 'Russia',        region: 'Europe',   population: 145912025  },
      { country: 'Ethiopia',      region: 'Africa',   population: 114963588  },
      { country: 'Mexico',        region: 'Americas', population: 128932753  },
      { country: 'Japan',         region: 'Asia',     population: 125960000  },
      { country: 'Egypt',         region: 'Africa',   population: 102334404  },
      { country: 'DR Congo',      region: 'Africa',   population: 89561403   },
      { country: 'Germany',       region: 'Europe',   population: 83783942   },
    ];
    printTopPopulation(Number(top), mockTop.slice(0, Number(top)));
  } else if (largest) {
    const mockLargest = [
      { country: 'Russia',        region: 'Europe',   area: 17098242 },
      { country: 'Canada',        region: 'Americas', area: 9984670  },
      { country: 'United States', region: 'Americas', area: 9372610  },
      { country: 'China',         region: 'Asia',     area: 9596960  },
      { country: 'Brazil',        region: 'Americas', area: 8515767  },
      { country: 'Australia',     region: 'Oceania',  area: 7692024  },
      { country: 'India',         region: 'Asia',     area: 3287263  },
      { country: 'Argentina',     region: 'Americas', area: 2780400  },
      { country: 'Kazakhstan',    region: 'Asia',     area: 2724900  },
      { country: 'Algeria',       region: 'Africa',   area: 2381741  },
      { country: 'DR Congo',      region: 'Africa',   area: 2344858  },
      { country: 'Saudi Arabia',  region: 'Asia',     area: 2149690  },
      { country: 'Mexico',        region: 'Americas', area: 1964375  },
      { country: 'Indonesia',     region: 'Asia',     area: 1904569  },
      { country: 'Sudan',         region: 'Africa',   area: 1886068  },
    ];
    printLargestArea(Number(largest), mockLargest.slice(0, Number(largest)));
  } else {
    printSummary([
      { region: 'Asia',     countries: 50, total_pop: 4641054775 },
      { region: 'Africa',   countries: 54, total_pop: 1340598147 },
      { region: 'Americas', countries: 35, total_pop: 1009456000 },
      { region: 'Europe',   countries: 44, total_pop: 747636026  },
      { region: 'Oceania',  countries: 14, total_pop: 42677813   },
    ]);
  }

  console.log('\n[dry-run] Done.\n');
  process.exit(0);
}

// ── Live mode ────────────────────────────────────────────────────────────────
async function main() {
  // Check Coral connection
  process.stdout.write('Checking Coral connection... ');
  const ok = await checkCoralConnection();
  if (!ok) {
    console.log('');
    console.error('❌ Cannot reach Coral.');
    console.error('   Make sure coral is installed and restcountries source is added:');
    console.error('   coral source add --file ./restcountries.yaml');
    console.error('   Docs: https://withcoral.com/docs');
    process.exit(1);
  }
  console.log('✅\n');

  try {
    if (region) {
      // --region <name>
      console.log(`Querying countries in region: ${region}...`);
      const rows = await runCoralQuery(regionQuery(region));
      printRegion(region, rows);

    } else if (top) {
      // --top <n>
      const n = Number(top) || 10;
      console.log(`Querying top ${n} most populous countries...`);
      const rows = await runCoralQuery(topPopulationQuery(n));
      printTopPopulation(n, rows);

    } else if (largest) {
      // --largest <n>
      const n = Number(largest) || 10;
      console.log(`Querying top ${n} largest countries by area...`);
      const rows = await runCoralQuery(largestAreaQuery(n));
      printLargestArea(n, rows);

    } else {
      // Default: region summary
      console.log('Querying region summary...');
      const rows = await runCoralQuery(summaryQuery);
      printSummary(rows);
    }
  } catch (err) {
    console.error(`\n❌ Query failed: ${err.message}\n`);
    process.exit(1);
  }

  process.exit(0);
}

main().catch((err) => {
  console.error(`\n❌ Unexpected error: ${err.message}\n`);
  process.exit(1);
});
