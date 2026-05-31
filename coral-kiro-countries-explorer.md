# Coral + Kiro: World Countries Explorer
### 100% free — no account, no API key, no sign-up

Uses the **REST Countries API** (`restcountries.com`) — a completely public API
with data on 250 countries. Zero authentication required.

You'll query it with SQL via a Coral custom source, and let Kiro build a
simple CLI explorer around it.

---

## What You'll Build

A CLI tool that answers questions like:

```bash
# Largest countries in Asia by population
node index.js --region asia --sort population

# Countries that use the Euro
node index.js --currency EUR

# Countries where French is spoken
node index.js --language French
```

Output:
```
🌍 Countries in Asia  (sorted by population)
────────────────────────────────────────────────────────
Country          Capital        Population     Area km²
China            Beijing        1,412,600,000  9,596,960
India            New Delhi      1,380,004,385  3,287,263
Indonesia        Jakarta          273,523,621  1,904,569
Pakistan         Islamabad        220,892,340    881,912
...
```

---

## Part 1 — Set Up Coral

### Step 1: Install Coral

```bash
# macOS
brew install withcoral/tap/coral

# Linux
curl -fsSL https://withcoral.com/install.sh | sh

coral --version
```

### Step 2: Write the custom source spec

Coral lets you define any HTTP API as a queryable source using a YAML file.
Create a file called `restcountries.yaml`:

```yaml
name: restcountries
version: 0.1.0
dsl_version: 3
backend: http
base_url: "https://restcountries.com"
tables:
  - name: countries
    description: All countries with name, capital, population, region, area, languages
    request:
      method: GET
      path: /v3.1/all?fields=name,capital,population,region,subregion,area,languages,currencies,flags,cca2,cca3
    response:
      rows_path: []
    columns:
      - name: cca2
        type: Utf8
        description: ISO 3166-1 alpha-2 country code
      - name: cca3
        type: Utf8
        description: ISO 3166-1 alpha-3 country code
      - name: name__common
        type: Utf8
        description: Common name of the country
      - name: name__official
        type: Utf8
        description: Official name of the country
      - name: region
        type: Utf8
        description: Geographic region (Africa, Americas, Asia, Europe, Oceania)
      - name: subregion
        type: Utf8
        description: Geographic subregion
      - name: population
        type: Int64
        description: Population count
      - name: area
        type: Float64
        description: Area in square kilometres

  - name: countries_by_region
    description: Query countries filtered by region
    request:
      method: GET
      path: /v3.1/region/{{filter.region}}?fields=name,capital,population,area,languages,currencies,cca2
    response:
      rows_path: []
    filters:
      - name: region
        required: true
        description: "Region name: africa, americas, asia, europe, oceania"
    columns:
      - name: cca2
        type: Utf8
      - name: name__common
        type: Utf8
      - name: population
        type: Int64
      - name: area
        type: Float64
```

### Step 3: Add and test the source

```bash
# Add the custom source
coral source add --file ./restcountries.yaml

# Test it
coral source test restcountries

# See available tables
coral sql "SELECT schema_name, table_name FROM coral.tables WHERE schema_name = 'restcountries'"
```

### Step 4: Run some SQL queries

**All countries in Asia, sorted by population:**
```bash
coral sql "
  SELECT name__common, region, population, area
  FROM restcountries.countries
  WHERE region = 'Asia'
  ORDER BY population DESC
  LIMIT 10
"
```

**Top 5 largest countries by area:**
```bash
coral sql "
  SELECT name__common, region, area
  FROM restcountries.countries
  WHERE area IS NOT NULL
  ORDER BY area DESC
  LIMIT 5
"
```

**Count countries per region:**
```bash
coral sql "
  SELECT region, COUNT(*) AS country_count
  FROM restcountries.countries
  GROUP BY region
  ORDER BY country_count DESC
"
```

If you see data from these queries, Coral is working perfectly. Move to Part 2.

---

## Part 2 — Build It in Kiro

### Step 5: Create the project and open Kiro

```bash
mkdir countries-explorer && cd countries-explorer
cp ../restcountries.yaml .
kiro .
```

### Step 6: Configure Coral MCP

```bash
mkdir -p .kiro
cat > .kiro/mcp.json << 'EOF'
{
  "mcpServers": {
    "coral": {
      "command": "coral",
      "args": ["mcp-stdio"]
    }
  }
}
EOF
```

Restart Kiro. Confirm **coral** shows up in the MCP Servers panel.

### Step 7: Generate steering docs

Kiro panel → **Agent Steering** → **Generate Steering Docs**

Open `.kiro/steering/product.md` and add:

```markdown
## Project context
This project uses Coral with a custom source called `restcountries`.
It queries the REST Countries public API (restcountries.com) — no auth needed.

Available tables:
- restcountries.countries — all 250 countries with region, population, area
- restcountries.countries_by_region — filter by region name

Always use Coral SQL for data. Never use fetch() directly.
Population is an integer. Area is a float (km²).
Country names are in name__common (double underscore = nested field).
```

### Step 8: Create the spec in Kiro

Kiro panel → **Specs** → **"+"** — paste this:

```
Create Spec: Build a Node.js CLI called countries-explorer.

It queries Coral (via MCP) using the restcountries source to explore
world country data. The tool should:

1. Default mode: show all regions with country count and total population
   SELECT region, COUNT(*) as countries, SUM(population) as total_pop
   FROM restcountries.countries
   GROUP BY region ORDER BY total_pop DESC

2. --region <name>: list countries in that region sorted by population
   SELECT name__common, population, area
   FROM restcountries.countries
   WHERE region = '<name>'
   ORDER BY population DESC LIMIT 20

3. --top <n>: show top N most populous countries globally (default 10)
   SELECT name__common, region, population
   FROM restcountries.countries
   ORDER BY population DESC LIMIT <n>

4. --largest <n>: show top N countries by area (default 10)
   SELECT name__common, region, area
   FROM restcountries.countries
   WHERE area IS NOT NULL
   ORDER BY area DESC LIMIT <n>

Format output as clean terminal tables using cli-table3.
Show a summary line at the bottom: total countries shown, total population.
Tech: Node.js 20 ESM. All data via Coral MCP — no direct API calls.
```

Review and approve the three generated spec files, then click **Execute all tasks**.

---

## Part 3 — Run It

```bash
npm install

# Default: summary by region
node index.js

# Countries in Asia
node index.js --region Asia

# Top 15 most populous
node index.js --top 15

# 10 largest by area
node index.js --largest 10
```

---

## Kiro Spec Prompt (copy-paste, one shot)

```
Create Spec: countries-explorer CLI

Node.js 20 ESM CLI using Coral MCP (restcountries source).

Commands:
  node index.js                  → region summary table
  node index.js --region Asia    → countries in region, sorted by population
  node index.js --top 10         → top N by population
  node index.js --largest 10     → top N by area

SQL queries (run via Coral MCP):
  Summary:  SELECT region, COUNT(*) AS countries, SUM(population) AS pop
            FROM restcountries.countries GROUP BY region ORDER BY pop DESC
  Region:   SELECT name__common, population, area
            FROM restcountries.countries WHERE region = ?
            ORDER BY population DESC LIMIT 20
  Top pop:  SELECT name__common, region, population
            FROM restcountries.countries ORDER BY population DESC LIMIT ?
  Largest:  SELECT name__common, region, area
            FROM restcountries.countries WHERE area IS NOT NULL
            ORDER BY area DESC LIMIT ?

Format with cli-table3. Footer shows count + total population.
Zero direct API calls — everything through Coral MCP.
```

---

## Troubleshooting

| Problem | Fix |
|---|---|
| `coral source add --file` fails | Check that `dsl_version: 3` is in the YAML and indentation is correct |
| Query returns empty | Run `coral source test restcountries` to confirm the API is reachable |
| `name__common` is null | That's the double-underscore nested field syntax — check `coral.columns` for exact names |
| Kiro MCP not connecting | Run `coral mcp-stdio` in your terminal first to confirm it starts |

---

## What to extend next

- Add a `--compare <country1> <country2>` flag to compare two countries side by side
- Add a `--search <name>` flag using the `/v3.1/name/{name}` endpoint as a second table
- Join with a local CSV of your own data (Coral supports local file sources too)

---

## Resources

- REST Countries API: https://restcountries.com
- Coral custom source docs: https://withcoral.com/docs/guides/write-a-custom-source
- Coral source spec reference: https://withcoral.com/docs/reference/source-spec-reference
- Kiro first project: https://kiro.dev/docs/getting-started/first-project/
