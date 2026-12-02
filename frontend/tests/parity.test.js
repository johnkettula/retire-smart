// Checks that the rebuilt calculation engine gives exactly the same numbers
// as the old compressed build (copied into legacy-engine.js).

import { describe, it, expect } from "vitest";
import { legacyProject, legacyMonteCarlo, legacySensitivity } from "./legacy-engine.js";
import { projectRetirement } from "../src/lib/projection.js";
import { runMonteCarlo } from "../src/lib/monteCarlo.js";
import { runSensitivity } from "../src/lib/sensitivity.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

const base = toProjectionInputs(DEFAULT_SETTINGS);

// A spread of scenarios that exercise every branch of the engine
const scenarios = {
  defaults: base,
  hsaOn: { ...base, hsa_enabled: true },
  hsaLateMedicare: { ...base, hsa_enabled: true, retirementAge: 60, medicareStartAge: 65 },
  flatTax: { ...base, flatTaxRate: 22 },
  noTaxes: { ...base, applyTaxes: false },
  noRmd: { ...base, applyRMD: false },
  rothFirst: { ...base, withdrawalOrder: "roth-first" },
  proportional: { ...base, withdrawalOrder: "proportional" },
  proportionalFlat: { ...base, withdrawalOrder: "proportional", flatTaxRate: 15, hsa_enabled: true },
  fixedAmount: { ...base, retirementIncomeMode: "amt", retirementIncomeAmt: 120000 },
  runsOut: { ...base, investmentGrowth: 4, retirementIncomePct: 120, k401_monthly: 200 },
  pension: { ...base, pension_monthly: 2500, pension_startAge: 62, ss_startAge: 70 },
  alreadyRetired: { ...base, currentAge: 70, retirementAge: 65, k401_balance: 800000, ira_balance: 300000, roth_balance: 200000 },
  zeroGrowth: { ...base, investmentGrowth: 0 },
  older: { ...base, currentAge: 58, retirementAge: 62, lifeExpectancy: 100, hsa_enabled: true },
  bigEarner: { ...base, currentSalary: 450000, k401_balance: 1500000, k401_monthly: 2000 },
  emptyAccounts: { ...base, k401_balance: 0, k401_monthly: 0, ira_balance: 0, ira_monthly: 0, roth_balance: 0, roth_monthly: 0 },
};

describe("projection matches the old app", () => {
  for (const [name, inputs] of Object.entries(scenarios)) {
    it(name, () => {
      expect(projectRetirement(inputs)).toEqual(legacyProject(inputs));
    });
  }

  it("market shock option", () => {
    const options = { marketShock: { startAge: 66, durationYears: 3, dropPct: 25 } };
    expect(projectRetirement(base, options)).toEqual(legacyProject(base, options));
  });
});

describe("Monte Carlo matches the old app", () => {
  it("defaults, 200 trials", () => {
    const market = { badMarketChancePct: 0, badMarketSeverityPct: 30, returnVolatilityPct: 16 };
    expect(runMonteCarlo(base, market, 200)).toEqual(legacyMonteCarlo(base, market, 200));
  });

  it("with extra downturns and HSA", () => {
    const inputs = scenarios.hsaOn;
    const market = { badMarketChancePct: 15, badMarketSeverityPct: 30, returnVolatilityPct: 12 };
    expect(runMonteCarlo(inputs, market, 150)).toEqual(legacyMonteCarlo(inputs, market, 150));
  });
});

describe("sensitivity matches the old app", () => {
  for (const name of ["defaults", "fixedAmount", "runsOut"]) {
    it(name, () => {
      expect(runSensitivity(scenarios[name])).toEqual(legacySensitivity(scenarios[name]));
    });
  }
});
