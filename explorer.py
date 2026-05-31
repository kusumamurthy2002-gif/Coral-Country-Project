"""
countries-explorer — Python version
Queries Coral SQL (REST Countries API) and prints rich terminal tables.

Usage:
    python explorer.py                   # region summary
    python explorer.py --region Asia     # countries in a region
    python explorer.py --top 15          # top 15 by population
    python explorer.py --largest 10      # top 10 by area
    python explorer.py --dry-run         # mock data, no Coral needed

Activate venv first:
    d:\\Hackthon-coral-Project\\venv\\Scripts\\activate
"""

import argparse
import json
import subprocess
import sys

from rich.console import Console
from rich.table import Table
from rich import box

console = Console()


# ── Coral runner ──────────────────────────────────────────────────────────────

def run_coral_query(sql: str) -> list[dict]:
    """Run SQL via coral CLI and return rows as list of dicts."""
    try:
        result = subprocess.run(
            ["coral", "sql", "--format", "json", sql],
            capture_output=True, text=True, timeout=30,
        )
    except FileNotFoundError:
        console.print("[bold red]❌ coral not found.[/bold red]")
        console.print("   Install: brew install withcoral/tap/coral")
        sys.exit(1)
    except subprocess.TimeoutExpired:
        console.print("[bold red]❌ Coral query timed out.[/bold red]")
        sys.exit(1)

    if result.returncode != 0:
        console.print(f"[bold red]❌ Coral error:[/bold red] {result.stderr.strip()}")
        sys.exit(1)

    try:
        return json.loads(result.stdout)
    except json.JSONDecodeError:
        return []


def check_coral() -> bool:
    try:
        r = subprocess.run(
            ["coral", "sql", "--format", "json", "SELECT 1 AS ok"],
            capture_output=True, text=True, timeout=10,
        )
        return r.returncode == 0
    except Exception:
        return False


# ── SQL queries ───────────────────────────────────────────────────────────────

SUMMARY_SQL = """
  SELECT region, COUNT(*) AS countries, SUM(population) AS total_pop
  FROM restcountries.countries
  WHERE region IS NOT NULL AND region != ''
  GROUP BY region
  ORDER BY total_pop DESC
"""

def region_sql(region: str) -> str:
    safe = region.replace("'", "''")
    return f"""
      SELECT name__common AS country, population, area
      FROM restcountries.countries
      WHERE LOWER(region) = LOWER('{safe}')
      ORDER BY population DESC LIMIT 30
    """

def top_population_sql(n: int) -> str:
    return f"""
      SELECT name__common AS country, region, population
      FROM restcountries.countries
      ORDER BY population DESC LIMIT {n}
    """

def largest_area_sql(n: int) -> str:
    return f"""
      SELECT name__common AS country, region, area
      FROM restcountries.countries
      WHERE area IS NOT NULL AND area > 0
      ORDER BY area DESC LIMIT {n}
    """


# ── Formatters ────────────────────────────────────────────────────────────────

def fmt(n) -> str:
    if n is None:
        return "—"
    try:
        return f"{int(float(n)):,}"
    except Exception:
        return str(n)


def print_summary(rows: list[dict]):
    console.print("\n[bold cyan]🌍  World Countries — Region Summary[/bold cyan]")
    console.rule(style="cyan")

    if not rows:
        console.print("  No data.\n")
        return

    table = Table(box=box.ROUNDED, show_header=True, header_style="bold cyan")
    table.add_column("Region", style="bold")
    table.add_column("Countries", justify="right")
    table.add_column("Total Population", justify="right")

    total_c, total_p = 0, 0
    for r in rows:
        table.add_row(r.get("region") or "—", fmt(r.get("countries")), fmt(r.get("total_pop")))
        total_c += int(r.get("countries") or 0)
        total_p += int(r.get("total_pop") or 0)

    console.print(table)
    console.print(f"  Total: [bold]{fmt(total_c)}[/bold] countries · [bold]{fmt(total_p)}[/bold] people\n")


def print_region(region: str, rows: list[dict]):
    console.print(f"\n[bold cyan]🌍  Countries in {region}[/bold cyan]  (sorted by population)")
    console.rule(style="cyan")

    if not rows:
        console.print(f"  No countries found for region: {region}\n")
        return

    table = Table(box=box.ROUNDED, show_header=True, header_style="bold cyan")
    table.add_column("Country", style="bold")
    table.add_column("Population", justify="right")
    table.add_column("Area km²", justify="right")

    total_p = 0
    for r in rows:
        area = r.get("area")
        table.add_row(
            r.get("country") or r.get("name__common") or "—",
            fmt(r.get("population")),
            fmt(round(float(area))) if area else "—",
        )
        total_p += int(r.get("population") or 0)

    console.print(table)
    console.print(f"  {len(rows)} countries · Total population: [bold]{fmt(total_p)}[/bold]\n")


def print_top_population(n: int, rows: list[dict]):
    console.print(f"\n[bold cyan]👥  Top {n} Most Populous Countries[/bold cyan]")
    console.rule(style="cyan")

    if not rows:
        console.print("  No data.\n")
        return

    table = Table(box=box.ROUNDED, show_header=True, header_style="bold cyan")
    table.add_column("#", justify="right")
    table.add_column("Country", style="bold")
    table.add_column("Region")
    table.add_column("Population", justify="right")

    total = 0
    for i, r in enumerate(rows, 1):
        table.add_row(
            str(i),
            r.get("country") or r.get("name__common") or "—",
            r.get("region") or "—",
            fmt(r.get("population")),
        )
        total += int(r.get("population") or 0)

    console.print(table)
    console.print(f"  Combined population: [bold]{fmt(total)}[/bold]\n")


def print_largest_area(n: int, rows: list[dict]):
    console.print(f"\n[bold cyan]🗺️   Top {n} Largest Countries by Area[/bold cyan]")
    console.rule(style="cyan")

    if not rows:
        console.print("  No data.\n")
        return

    table = Table(box=box.ROUNDED, show_header=True, header_style="bold cyan")
    table.add_column("#", justify="right")
    table.add_column("Country", style="bold")
    table.add_column("Region")
    table.add_column("Area km²", justify="right")

    for i, r in enumerate(rows, 1):
        area = r.get("area")
        table.add_row(
            str(i),
            r.get("country") or r.get("name__common") or "—",
            r.get("region") or "—",
            fmt(round(float(area))) if area else "—",
        )

    console.print(table)
    console.print(f"  {len(rows)} countries shown\n")


# ── Mock data ─────────────────────────────────────────────────────────────────

MOCK_SUMMARY = [
    {"region": "Asia",     "countries": 50, "total_pop": 4641054775},
    {"region": "Africa",   "countries": 54, "total_pop": 1340598147},
    {"region": "Americas", "countries": 35, "total_pop": 1009456000},
    {"region": "Europe",   "countries": 44, "total_pop": 747636026},
    {"region": "Oceania",  "countries": 14, "total_pop": 42677813},
]
MOCK_REGION = [
    {"country": "China",      "population": 1412600000, "area": 9596960},
    {"country": "India",      "population": 1380004385, "area": 3287263},
    {"country": "Indonesia",  "population": 273523621,  "area": 1904569},
    {"country": "Pakistan",   "population": 220892340,  "area": 881912},
    {"country": "Bangladesh", "population": 164689383,  "area": 147570},
]
MOCK_TOP = [
    {"country": "China",         "region": "Asia",     "population": 1412600000},
    {"country": "India",         "region": "Asia",     "population": 1380004385},
    {"country": "United States", "region": "Americas", "population": 331002651},
    {"country": "Indonesia",     "region": "Asia",     "population": 273523621},
    {"country": "Pakistan",      "region": "Asia",     "population": 220892340},
]
MOCK_LARGEST = [
    {"country": "Russia",        "region": "Europe",   "area": 17098242},
    {"country": "Canada",        "region": "Americas", "area": 9984670},
    {"country": "United States", "region": "Americas", "area": 9372610},
    {"country": "China",         "region": "Asia",     "area": 9596960},
    {"country": "Brazil",        "region": "Americas", "area": 8515767},
]


# ── Entry point ───────────────────────────────────────────────────────────────

def main():
    parser = argparse.ArgumentParser(description="Countries Explorer (Coral + Kiro)")
    parser.add_argument("--region",  type=str, help="Filter by region name")
    parser.add_argument("--top",     type=int, help="Top N by population")
    parser.add_argument("--largest", type=int, help="Top N by area")
    parser.add_argument("--dry-run", action="store_true", help="Use mock data")
    args = parser.parse_args()

    console.print("\n[bold]╔══════════════════════════════════════════════╗[/bold]")
    console.print("[bold]║      🌍  Countries Explorer  (Coral + Kiro)  ║[/bold]")
    console.print("[bold]╚══════════════════════════════════════════════╝[/bold]")

    if args.dry_run:
        console.print("  Mode: [yellow]dry-run (mock data)[/yellow]\n")
        if args.region:
            print_region(args.region, MOCK_REGION)
        elif args.top:
            print_top_population(args.top, MOCK_TOP[:args.top])
        elif args.largest:
            print_largest_area(args.largest, MOCK_LARGEST[:args.largest])
        else:
            print_summary(MOCK_SUMMARY)
        console.print("[dim][dry-run] Done.[/dim]\n")
        sys.exit(0)

    # Live mode
    console.print("Checking Coral connection...", end=" ")
    if not check_coral():
        console.print("\n[bold red]❌ Cannot reach Coral.[/bold red]")
        console.print("   coral source add --file ./restcountries.yaml")
        sys.exit(1)
    console.print("[green]✅[/green]\n")

    if args.region:
        console.print(f"Querying countries in region: [cyan]{args.region}[/cyan]...")
        rows = run_coral_query(region_sql(args.region))
        print_region(args.region, rows)
    elif args.top:
        console.print(f"Querying top [cyan]{args.top}[/cyan] most populous countries...")
        rows = run_coral_query(top_population_sql(args.top))
        print_top_population(args.top, rows)
    elif args.largest:
        console.print(f"Querying top [cyan]{args.largest}[/cyan] largest countries by area...")
        rows = run_coral_query(largest_area_sql(args.largest))
        print_largest_area(args.largest, rows)
    else:
        console.print("Querying region summary...")
        rows = run_coral_query(SUMMARY_SQL)
        print_summary(rows)

    sys.exit(0)


if __name__ == "__main__":
    main()
