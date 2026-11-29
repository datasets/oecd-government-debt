# Provenance

Retrieved 2026-11-29 by `scripts/fetch.mjs` from the OECD Data Explorer SDMX API (https://sdmx.oecd.org/public/rest/). No key is needed. Every request sends `User-Agent: datahub-commons-refresh/1.0 (+https://github.com/datasets; hello@datahub.io)`; no personal details.

## What was fetched

The script lists the versions of the dataflow and uses the highest (1.0 on 2026-11-29), then downloads the data as SDMX-CSV with codes and labels and the structure (dataflow, data structure, codelists, `references=all`).

| File | Dataflow | Query | Observations |
|---|---|---|---|
| `naag6.csv` | `OECD.SDD.NAD:DSD_NAAG_VI@DF_NAAG_VI` v1.0, "NAAG Chapter 6: General Government" (OECD National Accounts at a Glance) | `A..LES13_FD4+LES13_FD3+B9S13..PT_B1GQ.` (annual; all areas; three measures; percentage of GDP) | 3,456 |
| `naag6-structure.xml` | the same, structure | `references=all` | |
| `psd-d1d4-dataflow.xml` | `OECD.SDD.NAD:DSD_PSD_D1D4@DF_PSD_D1D4`, "Government debt by instrument coverage": the dataflow record only, kept for OECD's D1-D4 definitions | `latest` | |

`sources.json` records each URL, size, sha256 and the retrieval date. Files are stored as downloaded.

Measures, all for institutional sector `S13` (general government), unit `PT_B1GQ` (percentage of GDP):

- `LES13_FD4` "Gross debt of general government", instrument coverage `FD4`: "SDRs, currency and deposits, debt securities, loans, insurance, pensions and standardised guarantees, and other accounts payable" (1,035 observations, 37 countries).
- `LES13_FD3` "Adjusted debt of general government", instrument coverage `FD3`: "SDRs, currency and deposits, debt securities, loans and other accounts payable" (1,035 observations, 37 countries).
- `B9S13` "Net lending (+) / net borrowing (-) of general government" (1,386 observations, 44 areas including the euro area `EA` and EU `EU` aggregates).

OECD's description of the D1-D4 measures (from `psd-d1d4-dataflow.xml`): "D1 is the narrowest measure, comprising only two financial instruments: debt securities and loans. D4 ('total gross debt') is the broadest measure and includes debt securities, loans, Special Drawing Rights, currency and deposits, other accounts payable and insurance, pensions and standardised guarantees. The D1 to D3 measures are comparable between OECD countries. D4 is the preferred measure of debt in the international accounting standards (System of National Accounts or SNA) but cross-country comparability is more difficult for D4 because countries have different approaches to recording unfunded pension liabilities for government employees."

## What the build does

`scripts/build.mjs` reads the code columns by name, pivots the three measures into columns, one row per country and year, and copies values unchanged. It drops the `EA` and `EU` aggregates (44 observations of `B9S13`), keeps OECD's observation status for net lending (in the output, 40 values estimated `E` and 2 breaks `B`, Belgium 2009 and Italy 2010; all debt values are "normal"), and stops if a measure is missing, an observation is duplicated, a value is outside a plausible range, or adjusted debt is above gross debt. Four UK years where OECD publishes adjusted debt above gross debt (1999 by 0.52 points of GDP, 2016 by 1.62, 2019 by 0.04, 2021 by 2.06) are listed in the build and kept as published; we have not found an explanation.

## Sources considered and left out

World Bank World Development Indicators, central government debt, total (% of GDP) (`GC.DOD.TOTL.GD.ZS`) and net lending (+) / net borrowing (-) (% of GDP) (`GC.NLD.TOTL.GD.ZS`). The World Bank's series metadata (archived in `excluded-wdi/`, fetched 2026-11-29 from `https://api.worldbank.org/v2/sources/2/series/<id>/metadata?format=json`) gives both as "Source: Government Finance Statistics Yearbook and data files, International Monetary Fund (IMF)", with "License_Type: CC BY-4.0". The same CC BY label appears on WDI series sourced from other third parties (for example the IEA), so we do not read it as clearing the IMF's own terms, which restrict redistribution and automated bulk download. DataHub's policy is not to redistribute IMF-sourced data, so no WDI data was downloaded and neither series is included. No other source is used.

## Licence

Package licence: Creative Commons Attribution 4.0 International (CC BY 4.0). Our understanding is that OECD's data terms permit redistribution and adaptation with attribution: https://www.oecd.org/en/about/terms-conditions.html. CC BY 4.0 is our licensing choice for this package, not a quotation of an explicit licence designation for this source table. The OECD Data Explorer links to that page from its copyright notice ("OECD Terms & conditions").

The terms page returned HTTP 403 (a Cloudflare challenge) to the scripted request on 2026-11-29, so it is not archived. A fact check for the earlier DataHub dataset `oecd-personal-income-tax` (same date) read it: section 1 discusses CC BY 4.0 for written content, and section 3 gives separate data reuse terms permitting adaptation and commercial redistribution with attribution, subject to exceptions; it does not explicitly label tables CC BY 4.0. The figures themselves (debt and net lending ratios) are facts. Credit: OECD, National Accounts at a Glance.
