// RMD money you don't need goes into a taxable brokerage account.

import { describe, it, expect } from "vitest";
import { projectRetirement, BROKERAGE_TAX_DRAG } from "../src/lib/projection.js";
import { taxOnWithdrawal } from "../src/lib/taxes.js";
import { DEFAULT_SETTINGS, toProjectionInputs } from "../src/lib/defaults.js";

// Retired at 80 with a big IRA and small spending, so the RMD is more than needed
const bigRmd = {
  ...toProjectionInputs(DEFAULT_SETTINGS),
  currentAge: 80,
  retirementAge: 65,
  lifeExpectancy: 95,
  k401_balance: 0,
  ira_balance: 2000000,
  roth_balance: 100000,
  retirementIncomeMode: "amt",
  retirementIncomeAmt: 40000,
  ss_monthly: 2000,
  ss_startAge: 67,
  investmentGrowth: 10,
  retiredGrowth: null,
};
const year = (r, age) => r.data.find((y) => y.age === age);

describe("extra RMD money", () => {
  it("goes into the brokerage after tax", () => {
    const r = projectRetirement(bigRmd);
    const y80 = year(r, 80);
    const need = Math.max(0, 40000 - 24000); // need minus Social Security
    const tax = taxOnWithdrawal(24000 * 0.85, y80.rmdAmount, null);
    expect(y80.rmdReinvested).toBe(Math.round(y80.rmdAmount - tax - need));
    expect(y80.taxPaid).toBe(Math.round(tax));
    expect(y80.totalIncome).toBe(40000); // spending is the need, not the whole RMD
  });

  it("brokerage gains are reduced by the tax drag", () => {
    const r = projectRetirement({ ...bigRmd, lifeExpectancy: 81, applyRMD: true });
    const y80 = year(r, 80);
    // first year: reinvested amount grows at 10% x (1 - drag)
    expect(y80.brokerage).toBe(Math.round(y80.rmdReinvested * (1 + 0.1 * (1 - BROKERAGE_TAX_DRAG))));
  });

  it("no tax drag when taxes are off", () => {
    const r = projectRetirement({ ...bigRmd, applyTaxes: false });
    const y80 = year(r, 80);
    expect(y80.brokerage).toBe(Math.round(y80.rmdReinvested * 1.1));
  });

  it("the brokerage is spent first when more money is needed", () => {
    // Small spending early (RMD builds the brokerage), then a big need from 85 on
    const r = projectRetirement({ ...bigRmd, retirementIncomeAmt: 40000, inflation: 25 });
    const firstDraw = r.data.find((y) => y.drawBrokerage > 0);
    expect(firstDraw).toBeTruthy();
    expect(firstDraw.withdrawalSource.startsWith("Brokerage")).toBe(true);
  });

  it("counts toward the total portfolio", () => {
    const r = projectRetirement(bigRmd);
    const y90 = year(r, 90);
    // The total and each account are rounded to dollars separately, so the
    // rounded parts can differ from the rounded total by up to $2.
    const sumOfParts = y90.k401 + y90.ira + y90.roth + y90.brokerage;
    expect(Math.abs(y90.totalPortfolio - sumOfParts)).toBeLessThanOrEqual(2);
    expect(y90.brokerage).toBeGreaterThan(0);
    expect(r.brokerage_startedAt).toBe(80);
    expect(r.totalRmdReinvested).toBeGreaterThan(0);
  });

  it("covers the RMD's tax when the RMD is less than the need", () => {
    const r = projectRetirement({ ...bigRmd, retirementIncomeAmt: 200000 });
    const y80 = year(r, 80);
    expect(y80.rmdReinvested).toBe(0);
    // what you can spend after all taxes equals the need
    expect(y80.totalIncome).toBe(200000);
  });

  it("nothing changes when RMDs are off", () => {
    const r = projectRetirement({ ...bigRmd, applyRMD: false });
    expect(r.totalRmdReinvested).toBe(0);
    expect(r.brokerage_startedAt).toBe(null);
    expect(r.data.every((y) => y.brokerage === 0)).toBe(true);
  });
});
