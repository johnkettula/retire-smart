// Compares the calculation engine with the old app (copied into legacy-engine.js).
//
// Some fixes changed the math on purpose:
//  - working years: monthly contributions, and the HSA no longer grows twice a year
//  - RMD years: the RMD's tax is now covered, and RMD money beyond the need goes
//    into a taxable brokerage account instead of disappearing
//  - bracket taxes: withdrawals are now grossed up exactly (the old app used the
//    tax rate where the withdrawal started, so bracket-crossing draws fell short)
// So exact parity is expected for someone already retired, with RMDs off and a
// flat tax rate. That still checks every withdrawal order, HSA spending and Monte Carlo.

import { describe, it, expect } from "vitest";
import { legacyProject, legacyMonteCarlo } from "./legacy-engine.js";
import { projectRetirement } from "../src/lib/projection.js";
import { runMonteCarlo } from "../src/lib/monteCarlo.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

const retired = {
  ...toProjectionInputs(DEFAULT_SETTINGS),
  applyRMD: false,
  flatTaxRate: 22,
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
  lowFlatTax: { ...retired, flatTaxRate: 10 },
  noTaxes: { ...retired, applyTaxes: false },
  rothFirst: { ...retired, withdrawalOrder: "roth-first" },
  proportional: { ...retired, withdrawalOrder: "proportional" },
  proportionalFlatHsa: { ...retired, withdrawalOrder: "proportional", flatTaxRate: 15, hsa_enabled: true },
  fixedAmount: { ...retired, retirementIncomeMode: "amt", retirementIncomeAmt: 150000 },
  runsOut: { ...retired, investmentGrowth: 3, retirementIncomeMode: "amt", retirementIncomeAmt: 220000 },
  pension: { ...retired, pension_monthly: 2500, pension_startAge: 62, ss_startAge: 70 },
  zeroGrowth: { ...retired, investmentGrowth: 0 },
};

// The new engine reports extra brokerage fields the old one didn't have
// (all zero / null with RMDs off); drop them before comparing.
function withoutBrokerage(result) {
  const { brokerage_startedAt, brokerage_depletedAt, totalRmdReinvested, ...rest } = result;
  // withdrawalSource is skipped: the old app named accounts it took sub-cent
  // "crumbs" from (e.g. "401(k) + IRA" when the IRA gave $0.0000001).
  const strip = ({ brokerage, drawBrokerage, rmdReinvested, withdrawalSource, ...year }) => year;
  return {
    ...rest,
    data: result.data.map(strip),
    exhaustionYear: result.exhaustionYear && strip(result.exhaustionYear),
  };
}

describe("retirement years match the old app exactly (RMDs off, flat tax)", () => {
  for (const [name, inputs] of Object.entries(scenarios)) {
    it(name, () => {
      expect(withoutBrokerage(projectRetirement(inputs))).toEqual(withoutBrokerage(legacyProject(inputs)));
    });
  }

  it("Monte Carlo (retired, with extra downturns)", () => {
    const market = { badMarketChancePct: 10, badMarketSeverityPct: 25, returnVolatilityPct: 16 };
    expect(runMonteCarlo(scenarios.hsaOn, market, 150)).toEqual(legacyMonteCarlo(scenarios.hsaOn, market, 150));
  });
});
