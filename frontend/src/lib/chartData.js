// Reshapes the yearly projection into the series each chart needs.

export function buildChartData(result, hsaEnabled, currentAge) {
  const years = result.data;

  const accounts = years.map((y) => {
    const row = { age: y.age, "401(k)": y.k401, IRA: y.ira, "Roth IRA": y.roth, Brokerage: y.brokerage, Total: y.totalPortfolio };
    if (hsaEnabled) row.HSA = y.hsa;
    return row;
  });

  const income = years
    .filter((y) => y.isRetired)
    .map((y) => ({
      age: y.age,
      "Income Need": y.incomeNeed,
      "Social Security": y.ssIncome,
      Pension: y.pensionIncome,
      "401(k) Draw": y.drawK401,
      "IRA Draw": y.drawIra,
      "Roth Draw": y.drawRoth,
      "Brokerage Draw": y.drawBrokerage,
      "Tax Paid": y.taxPaid,
      "HSA (Medical)": y.hsaDraw,
    }));

  const depletion = years.map((y) => ({
    age: y.age,
    "Portfolio Balance": y.totalPortfolio,
    RMD: y.isRetired ? y.rmdAmount : null,
  }));

  const portfolio = years.map((y) => ({ age: y.age, Portfolio: y.totalPortfolio }));

  const hsa = years.map((y) => ({
    age: y.age,
    "HSA Balance": y.hsa,
    "Health Cost": y.isRetired ? y.healthCost : null,
    "HSA Covered": y.isRetired ? y.hsaDraw : null,
    "Gap from Portfolio": y.isRetired ? y.healthGapFromPortfolio : null,
  }));

  const peakPortfolio = years.length
    ? years.reduce((best, y) => (y.totalPortfolio > best.totalPortfolio ? y : best), years[0])
    : { totalPortfolio: 0, age: currentAge };
  const hsaPeak = years.length ? years.reduce((best, y) => ((y.hsa ?? 0) > (best.hsa ?? 0) ? y : best), years[0]) : { hsa: 0 };
  const endingBalance = years.length ? years[years.length - 1].totalPortfolio : 0;

  return { accounts, income, depletion, portfolio, hsa, peakPortfolio, hsaPeak, endingBalance };
}

/** Monte Carlo percentile bands, renamed for the chart legend. */
export function buildMonteCarloChartData(mcResult) {
  if (!mcResult) return [];
  return mcResult.bands.map((b) => ({
    age: b.age,
    "10th %ile": b.p10,
    "25th %ile": b.p25,
    Median: b.p50,
    "75th %ile": b.p75,
    "90th %ile": b.p90,
  }));
}
