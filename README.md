# 🌍 Countries Explorer

## Visual Docs
| Document | File |
|---|---|
| 🏗️ Architecture Diagram | [architecture-diagram.html](./architecture-diagram.html) |
| 🛠️ Tech Stack Reference | [tech-stack.html](./tech-stack.html) |

> Open these HTML files in your browser for a full visual overview of the project.

A full-stack web app + CLI tool that queries **real world country data** using **Coral SQL** over the free [REST Countries API](https://restcountries.com) — no API key, no sign-up required.

Built with **Coral + Kiro** at the Hackathon.

---

## What It Does

Explore 250 countries across 5 regions with live SQL queries powered by Coral:

- 🌐 **Region Summary** — country count + total population per region
- 🏯 **By Region** — all countries in Asia / Europe / Africa / Americas / Oceania
- 👥 **Top by Population** — most populous countries globally
- 🗺️ **Largest by Area** — biggest countries by land area

---

## Screenshots

```
🌍 Countries in Europe (sorted by population)
──────────────────────────────────────────────
Code   Region    Population      Area km²
RU     Europe    146,028,325     17,098,246
DE     Europe     83,491,249        357,114
GB     Europe     69,281,437        244,376
FR     Europe     66,351,959        543,908
IT     Europe     58,927,633        301,336
```

---

## Tech Stack

| Layer | Technology |
|---|---|
| Data layer | [Coral](https://withcoral.com) — SQL over REST Countries API |
| API source | [restcountries.com](https://restcountries.com) — free, no auth |
| Web server | Node.js 20 + Express |
| Frontend | Plain HTML + CSS + JS (no framework) |
| CLI | Node.js ESM |
| Python version | Python 3.11 + Rich + Tabulate |
| IDE | [Kiro](https://kiro.dev) with MCP + Spec workflow |

---

## Project Structure

```
countries-explorer/
├── index.js              ← CLI entry point
├── server.js             ← Express web server
├── explorer.py           ← Python CLI version
├── restcountries.yaml    ← Coral custom source spec
├── package.json
├── public/
│   └── index.html        ← Web frontend (dark theme, sortable tables)
├── src/
│   ├── coral.js          ← Coral MCP stdio client (JSON-RPC)
│   ├── queries.js        ← SQL query builders
│   └── format.js         ← CLI table formatter (cli-table3)
└── .kiro/
    ├── settings/mcp.json ← Coral MCP config for Kiro
    ├── steering/         ← Agent context docs
    ├── specs/            ← Requirements, Design, Tasks
    └── hooks/            ← Auto-validate on file save
```

---

## Setup

### Prerequisites
- [Coral](https://withcoral.com) installed
- Node.js 20+
- Python 3.11+ (for Python version)

### 1. Install Coral
```bash
# macOS
brew install withcoral/tap/coral

# Linux
curl -fsSL https://withcoral.com/install.sh | sh

coral --version
```

### 2. Add the REST Countries source to Coral
```bash
cd countries-explorer
coral source add --file restcountries.yaml
```

Expected output:
```
✓ restcountries connected successfully
  restcountries (2 tables)
  ├─ countries
  └─ countries_by_region
```

### 3. Install Node.js dependencies
```bash
npm install
```

### 4. (Optional) Set up Python virtual environment
```bash
# From the project root
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # Mac/Linux

pip install -r requirements.txt
```

---

## Running the App

### Web UI
```bash
node server.js
```
Open **http://localhost:3000** in your browser.

For demo mode without Coral:
```bash
node server.js --dry-run
```

### CLI (Node.js)
```bash
# Region summary (default)
node index.js

# Countries in a region
node index.js --region Asia
node index.js --region Europe
node index.js --region Africa
node index.js --region Americas
node index.js --region Oceania

# Top N by population
node index.js --top 15

# Top N by area
node index.js --largest 10

# Demo mode (no Coral needed)
node index.js --dry-run
```

### CLI (Python)
```bash
# Activate venv first
venv\Scripts\activate

python explorer.py
python explorer.py --region Asia
python explorer.py --top 15
python explorer.py --largest 10
python explorer.py --dry-run
```

---

## Coral SQL Queries

The app runs these queries live via Coral MCP:

**Region Summary**
```sql
SELECT region, COUNT(*) AS countries, SUM(population) AS total_pop
FROM restcountries.countries
WHERE region IS NOT NULL
GROUP BY region
ORDER BY total_pop DESC
```

**Countries by Region**
```sql
SELECT cca2, population, area
FROM restcountries.countries
WHERE LOWER(region) = LOWER('Asia')
ORDER BY population DESC
LIMIT 30
```

**Top by Population**
```sql
SELECT cca2, region, population
FROM restcountries.countries
ORDER BY population DESC
LIMIT 10
```

**Largest by Area**
```sql
SELECT cca2, region, area
FROM restcountries.countries
WHERE area IS NOT NULL AND area > 0
ORDER BY area DESC
LIMIT 10
```

---

## Available Coral Tables

| Table | Description |
|---|---|
| `restcountries.countries` | All 250 countries — cca2, region, population, area |
| `restcountries.countries_by_region` | Filter by region name |

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `coral: command not found` | Install Coral — see Setup above |
| `Source rejected the request (400)` | Re-add source: `coral source add --file restcountries.yaml` |
| Web UI shows no data | Run `coral source list` — check `restcountries` is listed |
| Country names show as codes (IN, CN) | Expected — REST Countries API nests names, Coral returns ISO codes |
| Port 3000 already in use | Set `PORT=3001 node server.js` |

---

## Architecture & Tech Stack

Two visual reference documents are included:

### 🏗️ Architecture Diagram — `architecture-diagram.html`
Shows the full system architecture including:
- All layers: Browser → Express → Coral MCP → REST Countries API
- 4 API routes with method labels
- Coral SQL tables
- Kiro spec workflow (requirements, design, tasks)
- 5-step data flow walkthrough

### 🛠️ Tech Stack — `tech-stack.html`
Shows the complete tech stack including:
- Summary cards for each layer
- Full table: Layer, Technology, Version, Role, Details
- Mermaid diagram (copy-paste ready)
- API routes, Kiro spec files, key design choices

Open both files in your browser — no server needed, just double-click.

---

## Resources

- [Coral Docs](https://withcoral.com/docs)
- [Coral Custom Source Guide](https://withcoral.com/docs/guides/write-a-custom-source)
- [REST Countries API](https://restcountries.com)
- [Kiro IDE](https://kiro.dev)
- [Coral Discord](https://withcoral.com/discord)
