// Compares the calculation engine with the old app (copied into legacy-engine.js).
//
// Two fixes changed the working-year math on purpose (monthly contributions, and the
// HSA no longer growing twice a year), so exact parity is only expected where there are
// no working years, i.e. someone already retired. Everything after retirement
// (withdrawals, taxes, RMDs, HSA spending, Monte Carlo) must still match exactly.

import { describe, it, expect } from "vitest";
import { legacyProject, legacyMonteCarlo } from "./legacy-engine.js";
import { projectRetirement } from "../src/lib/projection.js";
import { runMonteCarlo } from "../src/lib/monteCarlo.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

const retired = {
  ...toProjectionInputs(DEFAULT_SETTINGS),
  currentAge: 66,
  retirementAge: 65,
  k401_balance: 900000,
  ira_balance: 350000,
  roth_balance: 250000,
  hsa_balance: 60000,
};

const scenarios = {
  retired,
  hsaOn: { ...retired, hsa_enabled: true },
  preMedicare: { ...retired, currentAge: 62, retirementAge: 60, hsa_enabled: true },
  flatTax: { ...retired, flatTaxRate: 22 },
  noTaxes: { ...retired, applyTaxes: false },
  noRmd: { ...retired, applyRMD: false },
  rothFirst: { ...retired, withdrawalOrder: "roth-first" },
  proportional: { ...retired, withdrawalOrder: "proportional" },
  proportionalFlatHsa: { ...retired, withdrawalOrder: "proportional", flatTaxRate: 15, hsa_enabled: true },
  fixedAmount: { ...retired, retirementIncomeMode: "amt", retirementIncomeAmt: 150000 },
  runsOut: { ...retired, investmentGrowth: 3, retirementIncomeMode: "amt", retirementIncomeAmt: 220000 },
  pension: { ...retired, pension_monthly: 2500, pension_startAge: 62, ss_startAge: 70 },
  zeroGrowth: { ...retired, investmentGrowth: 0 },
};

describe("retirement years match the old app exactly", () => {
  for (const [name, inputs] of Object.entries(scenarios)) {
    it(name, () => {
      expect(projectRetirement(inputs)).toEqual(legacyProject(inputs));
    });
  }

  it("Monte Carlo (retired, with extra downturns)", () => {
    const market = { badMarketChancePct: 10, badMarketSeverityPct: 25, returnVolatilityPct: 16 };
    expect(runMonteCarlo(scenarios.hsaOn, market, 150)).toEqual(legacyMonteCarlo(scenarios.hsaOn, market, 150));
  });
});
