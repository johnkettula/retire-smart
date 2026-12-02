# RetireSmart

A retirement planning calculator built as a single-file React component (mobile-first, dark theme).

## Features
- Age, retirement age, life expectancy, and salary inputs with comma-formatted number fields
- Retirement income goal as % of salary or fixed dollar amount, inflation-adjusted
- Multi-account modeling: 401(k), Traditional IRA, Roth IRA, Pension, Social Security, and an invested HSA
- Configurable withdrawal sequencing strategy (Smart, 401k→IRA→Roth, Roth-first, Proportional)
- Simplified 2026 ordinary-income tax brackets (or flat-rate override) applied to taxable withdrawals
- Required Minimum Distributions (RMD) starting at age 73, using the IRS Uniform Lifetime Table
- HSA-funded healthcare costs in retirement (premiums + out-of-pocket), with separate pre-Medicare and Medicare-era premium inputs and medical-specific inflation
- Monte Carlo simulation with configurable bad-market probability/severity and return volatility
- Sensitivity analysis showing which assumptions move the ending balance the most
- Charts: portfolio growth, depletion drawdown, per-account balances, income sources, HSA balance vs. healthcare costs
- Settings are saved automatically and reloaded on next visit (via the host app's persistent storage API)

## Tech
- React (functional components, hooks)
- [Recharts](https://recharts.org/) for charting
- No external CSS framework — inline styles with a shared design-token object

## Usage
This component was built for an environment that provides:
- React 18+/19 with `useState`, `useMemo`, `useEffect`, `useRef`
- Recharts (`LineChart`, `AreaChart`, `ComposedChart`, `Bar`, etc.)
- A `window.storage` API for persistence: `get(key, shared)`, `set(key, value, shared)`, `delete(key, shared)`, `list(prefix, shared)` — each returns a Promise

If you're running this outside that environment (e.g. a standard Create React App or Vite project), you'll need to either:
1. Provide your own `window.storage` shim (e.g. backed by `localStorage`), or
2. Strip the persistence `useEffect` calls in `RetirementPlanner.jsx` if you don't need save/load.

```bash
npm install react react-dom recharts
```

Then import and render the default export:

```jsx
import RetirementPlanner from "./RetirementPlanner.jsx";

export default function App() {
  return <RetirementPlanner />;
}
```

## Disclaimer
This tool provides simplified, illustrative projections only. Tax calculations use approximate 2026 single-filer brackets with no state tax, itemized deductions, or filing-status nuance. It is not financial, tax, or legal advice — consult a qualified professional for your actual retirement planning.


## Running it on the home network (Spring Boot)
This folder is also a small Spring Boot project that serves the app to phones on the same Wi-Fi.

1. Unzip the RetireSmart app files (`index.html`, `app.js`, ...) into the `site` folder.
2. Double-click `run-server.cmd` (needs Java 17+ and Maven). The first run downloads Spring Boot, so it takes a minute.
3. If Windows Firewall asks, allow Java on **Private networks**.
4. On your phone, open the `http://192.168.x.x:8095` address the script prints, then use **Add to Home Screen**.

Settings live in `src/main/resources/application.properties` (port, folder, caching). Edits to files in `site` show up on refresh, with no rebuild.
