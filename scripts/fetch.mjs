// Download OECD general government debt and net lending (% of GDP) from the
// OECD Data Explorer SDMX API (https://sdmx.oecd.org/public/rest/, no key) into archive/.
//   node scripts/fetch.mjs        (no dependencies; Node 18+)
//
// Dataflow OECD.SDD.NAD:DSD_NAAG_VI@DF_NAAG_VI, "NAAG Chapter 6: General Government"
// (OECD National Accounts at a Glance). Three measures, unit percentage of GDP, annual:
//   LES13_FD4  Gross debt of general government (debt instruments D4: SDRs, currency and
//              deposits, debt securities, loans, insurance, pensions and standardised
//              guarantees, and other accounts payable)
//   LES13_FD3  Adjusted debt of general government (D3: D4 less insurance, pensions and
//              standardised guarantees)
//   B9S13      Net lending (+) / net borrowing (-) of general government
// The D1-D4 definitions come from OECD's dataflow DSD_PSD_D1D4@DF_PSD_D1D4 ("Government
// debt by instrument coverage"); its dataflow record (no data) is archived for that text.
//
// Writes archive/naag6.csv (SDMX-CSV with labels), archive/naag6-structure.xml,
// archive/psd-d1d4-dataflow.xml and archive/sources.json (URL, bytes, sha256, date).
// Requests carry an identified User-Agent with a project contact; no personal details.

import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ARCHIVE = join(dirname(fileURLToPath(import.meta.url)), "..", "archive");
const UA = "datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)";
const API = "https://sdmx.oecd.org/public/rest";
const AGENCY = "OECD.SDD.NAD";
const FLOW = "DSD_NAAG_VI@DF_NAAG_VI";
// FREQ.REF_AREA.MEASURE.EXPENDITURE.UNIT_MEASURE.CHAPTER
const KEY = "A..LES13_FD4+LES13_FD3+B9S13..PT_B1GQ.";

const sha = (b) => createHash("sha256").update(b).digest("hex");

async function get(url) {
  for (let attempt = 1; ; attempt++) {
    try {
      const res = await fetch(url, { headers: { "User-Agent": UA } });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return Buffer.from(await res.arrayBuffer());
    } catch (e) {
      if (attempt >= 5) throw new Error(`${url}: ${e.message}`);
      await new Promise((r) => setTimeout(r, 15000 * attempt));
    }
  }
}

async function latestVersion(agency, id) {
  const xml = (await get(`${API}/dataflow/${agency}/${id}/all`)).toString("utf8");
  const versions = [...xml.matchAll(/<structure:Dataflow [^>]*version="([^"]+)"/g)].map((m) => m[1]);
  if (!versions.length) throw new Error(`no versions listed for ${id}`);
  const n = (v) => v.split(".").map(Number);
  versions.sort((a, b) => { const [x, y] = [n(a), n(b)]; for (let i = 0; i < Math.max(x.length, y.length); i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0); } return 0; });
  return versions.at(-1);
}

const files = [];
const save = (name, buf, url, extra = {}) => {
  writeFileSync(join(ARCHIVE, name), buf);
  files.push({ name, url, bytes: buf.length, sha256: sha(buf), ...extra });
};

const version = await latestVersion(AGENCY, FLOW);
const structureUrl = `${API}/dataflow/${AGENCY}/${FLOW}/${version}?references=all`;
const dataUrl = `${API}/data/${AGENCY},${FLOW},${version}/${KEY}?dimensionAtObservation=AllDimensions&format=csvfilewithlabels`;
const data = await get(dataUrl);
const text = data.toString("utf8");
if (!/^(STRUCTURE|DATAFLOW),/.test(text)) throw new Error(`not SDMX-CSV: ${text.slice(0, 120)}`);
const rows = text.trim().split("\n").length - 1;
save("naag6.csv", data, dataUrl, { dataflow: `${AGENCY}:${FLOW}(${version})`, rows });
save("naag6-structure.xml", await get(structureUrl), structureUrl, { dataflow: `${AGENCY}:${FLOW}(${version})` });
const psdUrl = `${API}/dataflow/${AGENCY}/DSD_PSD_D1D4@DF_PSD_D1D4/latest`;
save("psd-d1d4-dataflow.xml", await get(psdUrl), psdUrl, { dataflow: `${AGENCY}:DSD_PSD_D1D4@DF_PSD_D1D4` });
console.log(`${FLOW} v${version}: ${rows} observations`);

writeFileSync(
  join(ARCHIVE, "sources.json"),
  JSON.stringify({ retrieved: new Date().toISOString().slice(0, 10), userAgent: UA, files }, null, 2) + "\n",
);
