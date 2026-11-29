# Fact check: oecd-government-debt

Claims (README "What stands out"): five G7 countries had general government debt above 100% of GDP in 2024 against two in 2007. Adjusted debt (D3, `adjusted_debt_pct_gdp`) 2024: Japan 218.5, Italy 147.2, United States 122.0, France 115.0, Canada 106.5; 2007: Japan 172.7, Italy 109.8 (the only G7 above 100). Germany 62.1 and the United Kingdom 89.9 in 2024 (UK gross debt 92.0). Same five-against-two count on gross debt (D4, `gross_debt_pct_gdp`). OECD-wide: 8 of 37 countries above 100% in 2024 (adds Greece, Spain, Belgium), 3 of 33 in 2007 (Japan, Greece, Italy). 2024 is the latest year with all 37; Japan, Mexico and Colombia have no 2025 figure.

Also in README: 1,346 rows, 43 countries, 37 with debt figures; 34 countries with debt in 2025.

Recompute (run from a fresh shell in the dataset root; reads only the local CSV, no network):

```sh
node -e '
const fs=require("fs");const L=fs.readFileSync("data/general-government.csv","utf8").trim().split("\n");const h=L[0].split(",");const R=L.slice(1).map(l=>Object.fromEntries(l.split(",").map((v,i)=>[h[i],v])));const G7=["CAN","FRA","DEU","ITA","JPN","GBR","USA"];const v=(c,y,m)=>{const r=R.find(r=>r.country_code==c&&r.year==y);return r&&r[m]!==""?+(+r[m]).toFixed(1):null};const over=(y,m,set)=>R.filter(r=>r.year==y&&r[m]!==""&&(!set||set.includes(r.country_code))&&+r[m]>100).map(r=>r.country_code).sort();const n=(y,m)=>R.filter(r=>r.year==y&&r[m]!=="").length;const out={};for(const m of ["adjusted_debt_pct_gdp","gross_debt_pct_gdp"])for(const y of ["2007","2024"])out[m.split("_")[0]+y]={g7Over100:over(y,m,G7),oecdOver100:over(y,m),countriesWithData:n(y,m)};out.g7Adjusted=Object.fromEntries(G7.map(c=>[c,[v(c,"2007","adjusted_debt_pct_gdp"),v(c,"2024","adjusted_debt_pct_gdp")]]));out.gbrGross2024=v("GBR","2024","gross_debt_pct_gdp");out.debtCountries2025=n("2025","gross_debt_pct_gdp");out.missing2025=[...new Set(R.filter(r=>r.year=="2024"&&r.gross_debt_pct_gdp!=="").map(r=>r.country_code))].filter(c=>v(c,"2025","gross_debt_pct_gdp")===null);out.rows=R.length;out.countries=new Set(R.map(r=>r.country_code)).size;out.debtCountries=new Set(R.filter(r=>r.gross_debt_pct_gdp!=="").map(r=>r.country_code)).size;console.log(JSON.stringify(out,null,1))
'
```

Output (run 2026-11-29), compacted to one line:

```
{"adjusted2007": {"g7Over100": ["ITA", "JPN"], "oecdOver100": ["GRC", "ITA", "JPN"], "countriesWithData": 33}, "adjusted2024": {"g7Over100": ["CAN", "FRA", "ITA", "JPN", "USA"], "oecdOver100": ["BEL", "CAN", "ESP", "FRA", "GRC", "ITA", "JPN", "USA"], "countriesWithData": 37}, "gross2007": {"g7Over100": ["ITA", "JPN"], "oecdOver100": ["GRC", "ITA", "JPN"], "countriesWithData": 33}, "gross2024": {"g7Over100": ["CAN", "FRA", "ITA", "JPN", "USA"], "oecdOver100": ["BEL", "CAN", "ESP", "FRA", "GRC", "ITA", "JPN", "USA"], "countriesWithData": 37}, "g7Adjusted": {"CAN": [71.3, 106.5], "FRA": [77.3, 115], "DEU": [66.4, 62.1], "ITA": [109.8, 147.2], "JPN": [172.7, 218.5], "GBR": [47.8, 89.9], "USA": [63.7, 122]}, "gbrGross2024": 92, "debtCountries2025": 34, "missing2025": ["COL", "JPN", "MEX"], "rows": 1346, "countries": 43, "debtCountries": 37}
```

Things to check:

- Against the archive: `archive/naag6.csv`, rows `MEASURE=LES13_FD3` and `LES13_FD4`, `TIME_PERIOD=2007` and `2024`, for the G7 codes. Values in the README are rounded to one decimal.
- "Above 100%" is strictly greater than 100. The nearest 2024 G7 case is Canada at 106.5 (D3); the nearest below is the United Kingdom at 89.9 (D3) and 92.0 (D4).
- The 2007 and 2024 OECD-wide counts are over different country sets (33 and 37). The four added countries (Colombia, Korea, New Zealand, Türkiye) are all below 100 in 2024, so the 8 is unchanged on the common set of 33.
- Licence: CC BY 4.0 is our licensing choice based on OECD's data terms (https://www.oecd.org/en/about/terms-conditions.html, section 3); it returned 403 to scripts, so check it in a browser. Also check the World Bank exclusion reasoning in `archive/PROVENANCE.md` against `archive/excluded-wdi/*.json`.
