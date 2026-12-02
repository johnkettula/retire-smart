// Withdrawals are grossed up so that, after tax, spending equals the need exactly.

import { describe, it, expect } from "vitest";
import { grossUpForTax, taxOnWithdrawal, STANDARD_DEDUCTION } from "../src/lib/taxes.js";
import { projectRetirement } from "../src/lib/projection.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

describe("grossUpForTax", () => {
  it("flat rate is simple algebra", () => {
    expect(grossUpForTax(50000, 78000, 22)).toBeCloseTo(100000, 6);
  });

  it("no tax below the standard deduction", () => {
    expect(grossUpForTax(0, STANDARD_DEDUCTION - 100, null)).toBeCloseTo(STANDARD_DEDUCTION - 100, 4);
  });

  it("is exact across bracket edges", () => {
    for (const [income, net] of [
      [0, 50000],
      [20000, 90000],
      [95000, 60000], // starts in 22%, ends in 24%
      [180000, 150000], // crosses 24% -> 32% -> 35%
    ]) {
      const gross = grossUpForTax(income, net, null);
      const afterTax = gross - taxOnWithdrawal(income, gross, null);
      expect(afterTax).toBeCloseTo(net, 4);
    }
  });

  it("handles a partly-taxable (proportional) draw", () => {
    const gross = grossUpForTax(30000, 100000, null, 0.6);
    const afterTax = gross - taxOnWithdrawal(30000, gross * 0.6, null);
    expect(afterTax).toBeCloseTo(100000, 4);
  });
});

// Already retired, big balances, spending large enough to cross brackets
const retired = {
  ...toProjectionInputs(DEFAULT_SETTINGS),
  currentAge: 66,
  retirementAge: 65,
  lifeExpectancy: 80,
  k401_balance: 3000000,
  ira_balance: 1500000,
  roth_balance: 800000,
  retirementIncomeMode: "amt",
  retirementIncomeAmt: 250000,
};

describe("after-tax spending equals the need (bracket taxes)", () => {
  for (const order of ["smart", "401k-ira-roth", "roth-first", "proportional"]) {
    for (const applyRMD of [false, true]) {
      it(`${order}, RMDs ${applyRMD ? "on" : "off"}`, () => {
        const r = projectRetirement({ ...retired, withdrawalOrder: order, applyRMD });
        for (const y of r.data.filter((d) => d.isRetired && d.totalPortfolio > 0)) {
          // totalIncome is rounded to dollars, so allow $1
          expect(Math.abs(y.totalIncome - y.incomeNeed)).toBeLessThanOrEqual(1);
        }
      });
    }
  }
});

describe("withdrawal labels", () => {
  it("only name accounts that actually paid something", () => {
    const names = { "401(k)": "drawK401", IRA: "drawIra", "Roth IRA": "drawRoth", Brokerage: "drawBrokerage" };
    for (const order of ["smart", "roth-first"]) {
      const r = projectRetirement({ ...retired, withdrawalOrder: order, applyRMD: true, lifeExpectancy: 95 });
      for (const y of r.data.filter((d) => d.withdrawalSource && !["RMD", "None"].includes(d.withdrawalSource))) {
        for (const label of y.withdrawalSource.split(" + ")) expect(y[names[label]]).toBeGreaterThanOrEqual(1);
      }
    }
  });
});
