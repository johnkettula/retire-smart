// Turns a stock/bond mix into an expected growth rate and volatility.
//
// Long-run assumptions (nominal, before inflation):
//   stocks: ~10% a year compounded, ~18% standard deviation (S&P 500 since 1928
//           compounded ~9.9%; volatility ~16-17%, rounded up for a margin of safety)
//   bonds:  ~5% a year, ~7% standard deviation
//   stocks and bonds move almost independently (correlation ~0.1)

export const STOCKS = { growth: 10, volatility: 18 };
export const BONDS = { growth: 5, volatility: 7 };
export const STOCK_BOND_CORRELATION = 0.1;

/** Preset mixes, by % in stocks. */
export const MIX_PRESETS = [100, 80, 60, 40, 20];

const oneDecimal = (n) => Math.round(n * 10) / 10;

/** Expected growth and volatility (in %) for a portfolio with `stockPct`% in stocks. */
export function mixAssumptions(stockPct) {
  const s = stockPct / 100;
  const b = 1 - s;
  const growth = s * STOCKS.growth + b * BONDS.growth;
  // Portfolio volatility combines both, allowing for how much they move together
  const variance =
    (s * STOCKS.volatility) ** 2 +
    (b * BONDS.volatility) ** 2 +
    2 * s * b * STOCK_BOND_CORRELATION * STOCKS.volatility * BONDS.volatility;
  return { growth: oneDecimal(growth), volatility: oneDecimal(Math.sqrt(variance)) };
}

/** "80/20" */
export const mixLabel = (stockPct) => `${stockPct}/${100 - stockPct}`;
