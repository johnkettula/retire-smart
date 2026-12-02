// Checks the working-year math with hand-calculable cases.

import { describe, it, expect } from "vitest";
import { growOneWorkingYear, projectRetirement } from "../src/lib/projection.js";
import { runMonteCarlo } from "../src/lib/monteCarlo.js";
import { runSensitivity } from "../src/lib/sensitivity.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

const base = toProjectionInputs(DEFAULT_SETTINGS);
const ageRow = (result, age) => result.data.find((y) => y.age === age);

describe("one working year", () => {
  it("a lump sum grows by exactly the annual return", () => {
    expect(growOneWorkingYear(1000, 0, 0.1)).toBeCloseTo(1100, 9);
  });

  it("with 0% growth, contributions just add up", () => {
    expect(growOneWorkingYear(1000, 100, 0)).toBe(2200);
  });

  it("monthly contributions earn part of a year's growth", () => {
    const contributionsOnly = growOneWorkingYear(0, 100, 0.1);
    expect(contributionsOnly).toBeGreaterThan(1200); // more than the deposits
    expect(contributionsOnly).toBeLessThan(1200 * 1.1); // less than a full year of growth
  });

  it("can't go below zero in a terrible year", () => {
    expect(growOneWorkingYear(1000, 0, -1.5)).toBe(0);
  });
});

describe("projection", () => {
  it("'at retirement' cards match the chart's last working year", () => {
    const r = projectRetirement(base);
    const lastWorking = ageRow(r, base.retirementAge - 1);
    expect(Math.round(r.k401_at_retire)).toBe(lastWorking.k401);
    expect(Math.round(r.ira_at_retire)).toBe(lastWorking.ira);
    expect(Math.round(r.roth_at_retire)).toBe(lastWorking.roth);
    expect(Math.round(r.total_portfolio)).toBe(lastWorking.totalPortfolio);
  });

  it("HSA grows once per year before retirement", () => {
    const inputs = { ...base, hsa_enabled: true, hsa_balance: 10000, hsa_monthly: 0, currentAge: 35, retirementAge: 65 };
    const r = projectRetirement(inputs);
    // after 10 working years (ages 35-44): 10,000 x (1 + growth)^10
    expect(ageRow(r, 44).hsa).toBe(Math.round(10000 * Math.pow(1 + inputs.investmentGrowth / 100, 10)));
    expect(Math.round(r.hsa_at_retire)).toBe(ageRow(r, 64).hsa);
  });

  it("someone already retired uses today's balances for the cards", () => {
    const r = projectRetirement({ ...base, currentAge: 70, retirementAge: 65, k401_balance: 500000 });
    expect(r.k401_at_retire).toBe(500000);
    expect(r.yearsToRetire).toBe(0);
  });

  it("runs out of money when spending is far too high", () => {
    const r = projectRetirement({ ...base, retirementIncomeMode: "amt", retirementIncomeAmt: 600000 });
    expect(r.portfolioSurvives).toBe(false);
    expect(r.exhaustionYear.age).toBeGreaterThanOrEqual(base.retirementAge);
  });
});

describe("Monte Carlo", () => {
  it("is repeatable and sensible", () => {
    const market = { badMarketChancePct: 0, badMarketSeverityPct: 30, returnVolatilityPct: 16 };
    const a = runMonteCarlo(base, market, 200);
    const b = runMonteCarlo(base, market, 200);
    expect(a).toEqual(b);
    expect(a.successRate).toBeGreaterThan(0);
    expect(a.successRate).toBeLessThanOrEqual(100);
    expect(a.worstCase).toBeLessThanOrEqual(a.medianEnding);
    expect(a.medianEnding).toBeLessThanOrEqual(a.bestCase);
  });

  it("zero volatility gives the same answer as the projection", () => {
    const market = { badMarketChancePct: 0, badMarketSeverityPct: 30, returnVolatilityPct: 0 };
    const mc = runMonteCarlo(base, market, 20);
    const ending = projectRetirement(base).data.at(-1).totalPortfolio;
    expect(mc.medianEnding).toBe(ending);
  });
});

describe("sensitivity", () => {
  it("ranks factors by effect, biggest first", () => {
    const { results } = runSensitivity(base);
    expect(results.length).toBe(6);
    for (let i = 1; i < results.length; i++) expect(results[i - 1].swing).toBeGreaterThanOrEqual(results[i].swing);
  });

  it("higher growth means a bigger ending balance", () => {
    const growth = runSensitivity(base).results.find((r) => r.label === "Investment Growth");
    expect(growth.upChange).toBeGreaterThan(0);
    expect(growth.downChange).toBeLessThan(0);
  });
});
