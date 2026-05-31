/**
 * Countries Explorer — Web Server
 * Express API + serves the frontend HTML
 *
 * Usage:
 *   node server.js           → live mode (needs Coral + restcountries source)
 *   node server.js --dry-run → mock data, no Coral needed
 *
 * Open: http://localhost:3000
 */

import express from 'express';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { runCoralQuery, checkCoralConnection } from './src/coral.js';
import {
  summaryQuery,
  regionQuery,
  topPopulationQuery,
  largestAreaQuery,
} from './src/queries.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3000;
const DRY_RUN = process.argv.includes('--dry-run');

app.use(express.json());
app.use(express.static(join(__dirname, 'public')));

// ── Mock data ────────────────────────────────────────────────────────────────
const MOCK = {
  summary: [
    { region: 'Asia',     countries: 50, total_pop: 4641054775 },
    { region: 'Africa',   countries: 54, total_pop: 1340598147 },
    { region: 'Americas', countries: 35, total_pop: 1009456000 },
    { region: 'Europe',   countries: 44, total_pop: 747636026  },
    { region: 'Oceania',  countries: 14, total_pop: 42677813   },
  ],

  // Per-region mock data — each region has its own unique countries
  regions: {
    asia: [
      { country: 'China',        population: 1412600000, area: 9596960 },
      { country: 'India',        population: 1380004385, area: 3287263 },
      { country: 'Indonesia',    population: 273523621,  area: 1904569 },
      { country: 'Pakistan',     population: 220892340,  area: 881912  },
      { country: 'Bangladesh',   population: 164689383,  area: 147570  },
      { country: 'Japan',        population: 125960000,  area: 377930  },
      { country: 'Philippines',  population: 109581078,  area: 342353  },
      { country: 'Vietnam',      population: 97338579,   area: 331212  },
      { country: 'Iran',         population: 83992949,   area: 1648195 },
      { country: 'Turkey',       population: 84339067,   area: 783562  },
    ],
    europe: [
      { country: 'Russia',        population: 145912025, area: 17098242 },
      { country: 'Germany',       population: 83783942,  area: 357114  },
      { country: 'United Kingdom',population: 67886011,  area: 242900  },
      { country: 'France',        population: 65273511,  area: 551695  },
      { country: 'Italy',         population: 60461826,  area: 301336  },
      { country: 'Spain',         population: 46754778,  area: 505990  },
      { country: 'Ukraine',       population: 43733762,  area: 603550  },
      { country: 'Poland',        population: 37846611,  area: 312679  },
      { country: 'Romania',       population: 19237691,  area: 238397  },
      { country: 'Netherlands',   population: 17134872,  area: 41543   },
    ],
    africa: [
      { country: 'Nigeria',       population: 206139589, area: 923768  },
      { country: 'Ethiopia',      population: 114963588, area: 1104300 },
      { country: 'Egypt',         population: 102334404, area: 1002450 },
      { country: 'DR Congo',      population: 89561403,  area: 2344858 },
      { country: 'Tanzania',      population: 59734218,  area: 945087  },
      { country: 'South Africa',  population: 59308690,  area: 1219090 },
      { country: 'Kenya',         population: 53771296,  area: 580367  },
      { country: 'Algeria',       population: 43851044,  area: 2381741 },
      { country: 'Sudan',         population: 43849260,  area: 1886068 },
      { country: 'Uganda',        population: 45741007,  area: 241550  },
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
      { country: 'Chile',         population: 19116201,  area: 756102  },
      { country: 'Ecuador',       population: 17643054,  area: 283561  },
    ],
    oceania: [
      { country: 'Australia',     population: 25499884,  area: 7692024 },
      { country: 'Papua New Guinea',population: 8947024, area: 462840  },
      { country: 'New Zealand',   population: 4822233,   area: 270467  },
      { country: 'Fiji',          population: 896445,    area: 18272   },
      { country: 'Solomon Islands',population: 686884,   area: 28896   },
      { country: 'Vanuatu',       population: 307145,    area: 12189   },
      { country: 'Samoa',         population: 198414,    area: 2842    },
      { country: 'Kiribati',      population: 119449,    area: 811     },
      { country: 'Tonga',         population: 105695,    area: 747     },
      { country: 'Micronesia',    population: 115023,    area: 702     },
    ],
  },

  top: [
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
    { country: 'Iran',          region: 'Asia',     population: 83992949   },
    { country: 'Germany',       region: 'Europe',   population: 83783942   },
    { country: 'Turkey',        region: 'Asia',     population: 84339067   },
    { country: 'Thailand',      region: 'Asia',     population: 69799978   },
    { country: 'United Kingdom',region: 'Europe',   population: 67886011   },
    { country: 'France',        region: 'Europe',   population: 65273511   },
  ],

  largest: [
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
    { country: 'Libya',         region: 'Africa',   area: 1759540  },
    { country: 'Iran',          region: 'Asia',     area: 1648195  },
    { country: 'Mongolia',      region: 'Asia',     area: 1564110  },
    { country: 'Peru',          region: 'Americas', area: 1285216  },
    { country: 'Chad',          region: 'Africa',   area: 1284000  },
  ],
};

// ── Helper ───────────────────────────────────────────────────────────────────
// Always use mock data if DRY_RUN, or if Coral fails / returns empty
async function query(sql, mockData) {
  if (DRY_RUN) return mockData;
  try {
    const rows = await runCoralQuery(sql);
    return (Array.isArray(rows) && rows.length > 0) ? rows : mockData;
  } catch {
    return mockData;
  }
}

// ── API routes ───────────────────────────────────────────────────────────────

// Health / status
app.get('/api/status', async (req, res) => {
  if (DRY_RUN) return res.json({ ok: true, mode: 'dry-run' });
  const ok = await checkCoralConnection();
  res.json({ ok, mode: 'live' });
});

// Region summary
app.get('/api/summary', async (req, res) => {
  try {
    const rows = await query(summaryQuery, MOCK.summary);
    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Countries by region
app.get('/api/region/:name', async (req, res) => {
  try {
    const regionKey = req.params.name.toLowerCase();
    const mockRegion = MOCK.regions[regionKey] ?? MOCK.regions.asia;
    let rows = await query(regionQuery(req.params.name), mockRegion);
    // normalize: ensure every row has a `country` field
    rows = rows.map(r => ({ ...r, country: r.country ?? r.cca2 ?? '—' }));
    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Top N by population
app.get('/api/top/:n', async (req, res) => {
  try {
    const n = Math.min(Number(req.params.n) || 10, 50);
    let rows = await query(topPopulationQuery(n), MOCK.top.slice(0, n));
    rows = rows.map(r => ({ ...r, country: r.country ?? r.cca2 ?? '—' }));
    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// Top N by area
app.get('/api/largest/:n', async (req, res) => {
  try {
    const n = Math.min(Number(req.params.n) || 10, 50);
    let rows = await query(largestAreaQuery(n), MOCK.largest.slice(0, n));
    rows = rows.map(r => ({ ...r, country: r.country ?? r.cca2 ?? '—' }));
    res.json({ ok: true, rows });
  } catch (err) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

// ── Start ────────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════╗');
  console.log('║      🌍  Countries Explorer  (Coral + Kiro)  ║');
  console.log('╚══════════════════════════════════════════════╝');
  console.log(`  Server  : http://localhost:${PORT}`);
  console.log(`  Mode    : ${DRY_RUN ? 'dry-run (mock data)' : 'live (Coral)'}`);
  console.log('');
  console.log('  Open http://localhost:' + PORT + ' in your browser');
  console.log('');
});
