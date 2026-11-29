// Build data/general-government.csv from archive/naag6.csv (see scripts/fetch.mjs).
//   node scripts/build.mjs        (no dependencies; Node 18+)
//
// One row per country and year. Values are OECD's, copied unchanged (OECD displays
// them to 2 decimals). The euro area and EU aggregates (EA, EU) are dropped so every
// row is a country. The build stops if a measure is missing, an observation is
// duplicated, a value is not a number or out of range, or adjusted debt (D3) is above
// gross debt (D4) for the same country and year outside the four listed UK years.

import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const OUT = join(ROOT, "data", "general-government.csv");

function parseCsv(text) {
  const rows = [];
  let row = [], field = "", q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { field += '"'; i++; } else q = false; }
      else field += c;
    } else if (c === '"') q = true;
    else if (c === ",") { row.push(field); field = ""; }
    else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field); rows.push(row); row = []; field = "";
    } else field += c;
  }
  if (field !== "" || row.length) { row.push(field); rows.push(row); }
  const [head, ...body] = rows.filter((r) => r.length > 1);
  // SDMX-CSV with labels repeats some header names; take the first (code) column of each.
  const idx = {};
  head.forEach((h, i) => { if (!(h in idx)) idx[h] = i; });
  return body.map((r) => new Proxy({}, { get: (_, k) => r[idx[k]] }));
}

const MEASURES = {
  LES13_FD4: { col: "gross_debt_pct_gdp", min: 0, max: 400 },
  LES13_FD3: { col: "adjusted_debt_pct_gdp", min: 0, max: 400 },
  B9S13: { col: "net_lending_pct_gdp", min: -60, max: 60 },
};
const DROP = new Set(["EA", "EU"]);
// Country-years where OECD's published adjusted debt (D3) is above its gross debt (D4),
// which cannot happen if D4 = D3 + insurance, pensions and standardised guarantees.
// Kept as published (gap in points, 29 Nov 2026 snapshot) and listed in the README;
// any other case stops the build.
const D3_ABOVE_D4 = new Set(["GBR|1999", "GBR|2016", "GBR|2019", "GBR|2021"]);

const rows = parseCsv(readFileSync(join(ROOT, "archive", "naag6.csv"), "utf8"));
const names = new Map();
const table = new Map();
const seen = new Set();
const counts = Object.fromEntries(Object.keys(MEASURES).map((m) => [m, 0]));

for (const r of rows) {
  const m = MEASURES[r.MEASURE];
  if (!m) throw new Error(`unexpected measure ${r.MEASURE}`);
  if (r.FREQ !== "A" || r.UNIT_MEASURE !== "PT_B1GQ" || r.SECTOR !== "S13") throw new Error(`unexpected key ${r.REF_AREA} ${r.TIME_PERIOD} ${r.MEASURE}`);
  if (DROP.has(r.REF_AREA)) continue;
  const key = `${r.REF_AREA}|${r.TIME_PERIOD}|${r.MEASURE}`;
  if (seen.has(key)) throw new Error(`duplicate ${key}`);
  seen.add(key);
  const v = Number(r.OBS_VALUE);
  if (r.OBS_VALUE === "" || !Number.isFinite(v) || v < m.min || v > m.max) throw new Error(`bad value ${key}: ${r.OBS_VALUE}`);
  if (!/^\d{4}$/.test(r.TIME_PERIOD)) throw new Error(`bad year ${key}`);
  names.set(r.REF_AREA, r["Reference area"]);
  const id = `${r.REF_AREA}|${r.TIME_PERIOD}`;
  if (!table.has(id)) table.set(id, { country_code: r.REF_AREA, year: r.TIME_PERIOD });
  const t = table.get(id);
  t[m.col] = r.OBS_VALUE;
  if (r.MEASURE === "B9S13") t.net_lending_status = r.OBS_STATUS === "A" ? "" : r.OBS_STATUS;
  counts[r.MEASURE]++;
}
for (const [m, n] of Object.entries(counts)) if (!n) throw new Error(`measure ${m} missing`);

const out = [...table.values()].sort((a, b) => a.country_code.localeCompare(b.country_code) || a.year - b.year);
for (const t of out) {
  const g = t.gross_debt_pct_gdp, a = t.adjusted_debt_pct_gdp;
  if ((g === undefined) !== (a === undefined)) throw new Error(`only one debt measure for ${t.country_code} ${t.year}`);
  if (g !== undefined && Number(a) > Number(g) + 1e-9 && !D3_ABOVE_D4.has(`${t.country_code}|${t.year}`)) throw new Error(`adjusted debt above gross debt: ${t.country_code} ${t.year}`);
}

const cols = ["country_code", "country", "year", "gross_debt_pct_gdp", "adjusted_debt_pct_gdp", "net_lending_pct_gdp", "net_lending_status"];
const esc = (s) => (s == null ? "" : /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s);
const lines = [cols.join(",")];
for (const t of out) lines.push(cols.map((c) => esc(c === "country" ? names.get(t.country_code) : t[c])).join(","));
writeFileSync(OUT, lines.join("\n") + "\n");
console.log(`data/general-government.csv: ${out.length} rows, ${names.size} countries; observations ${JSON.stringify(counts)}`);
