// Monte Carlo simulation: runs the projection many times with random yearly returns.

import { DEFAULT_SETTINGS } from "./defaults.js";
import { projectRetirement } from "./projection.js";

/**
 * Seeded random number generator (mulberry32). The same seed always gives the
 * same sequence, so the same inputs always give the same simulation results.
 * Returns a function that produces numbers in [0, 1).
 */
export function createRandom(seed) {
  let state = seed >>> 0;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A bell-curve (standard normal) random number, using the Box-Muller method. */
export function randomNormal(random) {
  let u = 0;
  let v = 0;
  while (u === 0) u = random();
  while (v === 0) v = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

/** Value at a percentile (0-1) of a sorted list. */
function percentile(sorted, p) {
  return sorted[Math.min(sorted.length - 1, Math.floor(p * sorted.length))];
}

/**
 * @param {object} inputs  projection inputs
 * @param {object} market  { badMarketChancePct, badMarketSeverityPct, returnVolatilityPct,
 *                           retiredVolatilityPct (null = same as working) }
 * @param {number} trials  number of simulations
 */
export function runMonteCarlo(inputs, market, trials = 1000) {
  const { badMarketChancePct = 0, badMarketSeverityPct = 30, returnVolatilityPct = 16, retiredVolatilityPct = null } = market;
  const retireAge = Number.isFinite(inputs.retirementAge) ? inputs.retirementAge : DEFAULT_SETTINGS.retirementAge;
  const startAge = Number.isFinite(inputs.currentAge) ? inputs.currentAge : DEFAULT_SETTINGS.currentAge;
  const endAge = Number.isFinite(inputs.lifeExpectancy)
    ? Math.max(inputs.lifeExpectancy, startAge)
    : Math.max(startAge, DEFAULT_SETTINGS.lifeExpectancy);
  const years = Math.max(1, endAge - startAge + 1);
  const random = createRandom(42);

  const endingBalances = [];
  const pathsByTrial = [];
  let successes = 0;

  for (let trial = 0; trial < trials; trial++) {
    // Draw a random return for every year of this trial
    const yearlyReturns = [];
    for (let year = 0; year < years; year++) {
      const retired = startAge + year >= retireAge;
      const growth = (retired ? inputs.retiredGrowth ?? inputs.investmentGrowth : inputs.investmentGrowth) / 100;
      const volatility = (retired ? retiredVolatilityPct ?? returnVolatilityPct : returnVolatilityPct) / 100;
      const badMarket = random() < badMarketChancePct / 100;
      // Ups and downs drag compounding below the average year, so the average year is
      // set half a variance higher: a typical trial then compounds at `growth`.
      const averageYear = growth + (volatility * volatility) / 2;
      let yearReturn = averageYear + randomNormal(random) * volatility;
      if (badMarket) yearReturn -= badMarketSeverityPct / 100;
      yearlyReturns.push(yearReturn);
    }

    const result = projectRetirement(inputs, { growthOverride: yearlyReturns });
    endingBalances.push(result.data[result.data.length - 1].totalPortfolio);
    pathsByTrial.push(result.data.map((y) => y.totalPortfolio));
    if (result.portfolioSurvives) successes++;
  }

  // Percentile bands for each year (for the chart)
  const bands = [];
  for (let year = 0; year < years; year++) {
    const values = pathsByTrial
      .map((path) => path[year])
      .filter((v) => v !== undefined)
      .sort((a, b) => a - b);
    if (values.length === 0) continue;
    bands.push({
      age: startAge + year,
      p10: percentile(values, 0.1),
      p25: percentile(values, 0.25),
      p50: percentile(values, 0.5),
      p75: percentile(values, 0.75),
      p90: percentile(values, 0.9),
    });
  }

  const sortedEndings = [...endingBalances].sort((a, b) => a - b);
  return {
    bands,
    successRate: (successes / trials) * 100,
    medianEnding: sortedEndings[Math.floor(sortedEndings.length / 2)],
    worstCase: sortedEndings[Math.floor(sortedEndings.length * 0.1)],
    bestCase: sortedEndings[Math.floor(sortedEndings.length * 0.9)],
    trials,
  };
}
