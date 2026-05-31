/**
 * SQL query builders for the countries-explorer.
 * Uses cca2 (ISO country code) since name__common is not available via Coral.
 */

export const summaryQuery = `
  SELECT
    region,
    COUNT(*)        AS countries,
    SUM(population) AS total_pop
  FROM restcountries.countries
  WHERE region IS NOT NULL AND region != ''
  GROUP BY region
  ORDER BY total_pop DESC
`;

export function regionQuery(region) {
  const safe = region.replace(/'/g, "''");
  return `
    SELECT cca2, population, area
    FROM restcountries.countries
    WHERE LOWER(region) = LOWER('${safe}')
    ORDER BY population DESC
    LIMIT 30
  `;
}

export function topPopulationQuery(n = 10) {
  return `
    SELECT cca2, region, population
    FROM restcountries.countries
    ORDER BY population DESC
    LIMIT ${Number(n)}
  `;
}

export function largestAreaQuery(n = 10) {
  return `
    SELECT cca2, region, area
    FROM restcountries.countries
    WHERE area IS NOT NULL AND area > 0
    ORDER BY area DESC
    LIMIT ${Number(n)}
  `;
}
