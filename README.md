# RetireSmart

A mobile-first retirement planning calculator (React + Vite), served on the home network by a small Spring Boot app.

## Features
- Age, retirement age, life expectancy, and salary inputs with comma-formatted number fields
- Retirement income goal as % of salary or fixed dollar amount, inflation-adjusted
- Multi-account modeling: 401(k), Traditional IRA, Roth IRA, Pension, Social Security, and an invested HSA
- Configurable withdrawal order (Smart, 401k→IRA→Roth, Roth-first, Proportional)
- Simplified 2027 ordinary-income tax brackets (or a flat rate) applied to taxable withdrawals
- Required Minimum Distributions (RMDs) from age 73 (born 1951–1959) or 75 (born 1960 or later), using the IRS Uniform Lifetime Table
- HSA-funded healthcare costs in retirement, with pre-Medicare and Medicare-era premiums and medical inflation
- Investment mix presets (100/0 … 20/80 stocks/bonds) that set growth and volatility, with a separate mix for retirement
- Monte Carlo simulation: yearly returns drawn from a bell curve that compounds at your growth rate, optional extra downturns
- "What Matters Most": which assumptions move your ending balance the most
- Charts: portfolio growth, depletion, per-account balances, income sources, HSA vs. healthcare costs
- PDF report, settings export/import (JSON), and automatic saving in the browser

## Project layout
```
frontend/                 React source (edit this)
  src/
    lib/                  calculations, no React — easiest place to start reading
      projection.js       the year-by-year retirement projection
      monteCarlo.js       random returns + percentile bands
      taxes.js, rmd.js    tax brackets and RMD table
      defaults.js         every setting and its starting value
      investmentMix.js    stock/bond mix -> growth and volatility
      settingsStorage.js  saving/loading in the browser
      report.js           printable PDF report
      chartData.js        reshapes results for the charts
      sensitivity.js      which inputs move the result most ("What Matters Most" on Results)
    components/           small reusable UI pieces (Field, StatCard, Section, ...)
    tabs/                 one file per tab: Inputs, Results, Chart, Monte Carlo
    hooks/                useSettings (state + auto-save), useDebouncedValue
    App.jsx               header, tabs, bottom summary bar
  tests/                  Vitest tests (npm test)
site/                     built app (output of `npm run build`) — served by Spring Boot
src/                      Spring Boot server (Java)
run-server.cmd            starts the server on Windows
```

## Working on the app
Needs [Node.js](https://nodejs.org) 20+.

```bash
cd frontend
npm install        # first time only
npm run dev        # live-reloading dev server at http://localhost:5173 (also reachable from your phone)
npm test           # runs the tests
npm run build      # writes the finished app into ../site
```

`tests/parity.test.js` compares the calculations with the old version of the app (`tests/legacy-engine.js`), so any change that alters the numbers shows up there. If you change the math on purpose, update or remove the matching parity test.

## Running it on the home network (Spring Boot)
1. Build the app (`npm run build` in `frontend`), so `site/` is up to date.
2. Double-click `run-server.cmd` (needs Java 17+ and Maven). The first run downloads Spring Boot, so it takes a minute.
3. If Windows Firewall asks, allow Java on **Private networks**.
4. On your phone, open the `http://192.168.x.x:8095` address the script prints, then use **Add to Home Screen**.

Server settings live in `src/main/resources/application.properties` (port, folder, caching). Rebuilt files in `site/` show up on refresh; no server restart needed.

## Disclaimer
This tool provides simplified, illustrative projections only. Tax calculations use approximate 2027 single-filer brackets with no state tax, itemized deductions, or filing-status nuance. It is not financial, tax, or legal advice — consult a qualified professional for your actual retirement planning.
