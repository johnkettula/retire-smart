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

