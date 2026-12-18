// Investment mix presets, growth before/after retirement, and Monte Carlo compounding.

import { describe, it, expect } from "vitest";
import { mixAssumptions } from "../src/lib/investmentMix.js";
import { projectRetirement } from "../src/lib/projection.js";
import { runMonteCarlo } from "../src/lib/monteCarlo.js";
import { DEFAULT_SETTINGS, toProjectionInputs, toMarketInputs } from "../src/lib/defaults.js";
import { upgradeToMixes } from "../src/lib/settingsStorage.js";

describe("mix presets", () => {
  it("match long-run history", () => {
    expect(mixAssumptions(100)).toEqual({ growth: 10, volatility: 18 });
    expect(mixAssumptions(80)).toEqual({ growth: 9, volatility: 14.6 });
    expect(mixAssumptions(60)).toEqual({ growth: 8, volatility: 11.4 });
  });

  it("more bonds means lower growth and lower volatility", () => {
    const mixes = [100, 80, 60, 40, 20].map(mixAssumptions);
    for (let i = 1; i < mixes.length; i++) {
      expect(mixes[i].growth).toBeLessThan(mixes[i - 1].growth);
      expect(mixes[i].volatility).toBeLessThan(mixes[i - 1].volatility);
    }
  });

  it("defaults use 80/20 while working and 60/40 in retirement", () => {
    expect(DEFAULT_SETTINGS.investmentGrowth).toBe(mixAssumptions(80).growth);
    expect(DEFAULT_SETTINGS.retiredGrowth).toBe(mixAssumptions(60).growth);
  });
});

describe("growth before and after retirement", () => {
  // No contributions or spending: balances just grow
  const pureGrowth = {
    ...toProjectionInputs(DEFAULT_SETTINGS),
    currentAge: 60,
    retirementAge: 65,
    lifeExpectancy: 70,
    k401_balance: 100000,
    k401_monthly: 0,
    ira_balance: 0,
    ira_monthly: 0,
    roth_balance: 0,
    roth_monthly: 0,
    ss_monthly: 0,
    retirementIncomeMode: "amt",
    retirementIncomeAmt: 0,
    applyRMD: false,
    investmentGrowth: 9,
    retiredGrowth: 5,
  };

  it("uses the working rate before retirement and the retirement rate after", () => {
    const r = projectRetirement(pureGrowth);
    const at = (age) => r.data.find((y) => y.age === age).k401;
    expect(at(64)).toBe(Math.round(100000 * 1.09 ** 5));
    expect(at(70)).toBe(Math.round(100000 * 1.09 ** 5 * 1.05 ** 6));
  });

  it("'same' uses the working rate throughout", () => {
    const r = projectRetirement({ ...pureGrowth, retiredGrowth: null });
    expect(r.data.at(-1).k401).toBe(Math.round(100000 * 1.09 ** 11));
  });
});

describe("Monte Carlo compounding", () => {
  it("a typical trial compounds at the growth rate", () => {
    // 40 years of pure growth at 9% with 14.6% volatility
    const inputs = {
      ...toProjectionInputs(DEFAULT_SETTINGS),
      currentAge: 30,
      retirementAge: 100,
      lifeExpectancy: 69,
      k401_balance: 100000,
      k401_monthly: 0,
      ira_balance: 0,
      ira_monthly: 0,
      roth_balance: 0,
      roth_monthly: 0,
      investmentGrowth: 9,
      retiredGrowth: null,
    };
    const market = { badMarketChancePct: 0, badMarketSeverityPct: 30, returnVolatilityPct: 14.6, retiredVolatilityPct: null };
    const mc = runMonteCarlo(inputs, market, 1000);
    const expected = 100000 * 1.09 ** 40;
    // the median lands within ~10% of steady 9% growth (it used to land about a third below)
    expect(mc.medianEnding / expected).toBeGreaterThan(0.9);
    expect(mc.medianEnding / expected).toBeLessThan(1.1);
  });

  it("uses the retirement volatility after retiring", () => {
    expect(toMarketInputs({ ...DEFAULT_SETTINGS }).retiredVolatilityPct).toBe(11.4);
    expect(toMarketInputs({ ...DEFAULT_SETTINGS, retiredMix: "same" }).retiredVolatilityPct).toBe(null);
  });
});

describe("older saved settings", () => {
  it("keep their own growth and volatility as a custom mix", () => {
    const old = { investmentGrowth: 10, returnVolatilityPct: 16 };
    expect(upgradeToMixes(old)).toEqual({ investmentGrowth: 10, returnVolatilityPct: 16, workingMix: "custom", retiredMix: "same" });
  });
  it("leave newer settings alone", () => {
    const current = { workingMix: 80, investmentGrowth: 9 };
    expect(upgradeToMixes(current)).toBe(current);
  });
});
