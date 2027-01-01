// Year-by-year retirement projection.
//
// Before retirement: each account grows for the year, with monthly contributions.
// After retirement: guaranteed income (Social Security, pension) covers part of the
// spending need; RMDs are taken (any after-tax RMD money beyond the need goes into a
// taxable brokerage account); the brokerage is spent first; the rest is withdrawn
// from the accounts in the chosen order, grossed up for taxes; then what's left grows.

import { DEFAULT_SETTINGS } from "./defaults.js";
import { rmdDivisor, rmdStartAgeForCurrentAge } from "./rmd.js";
import { taxOnWithdrawal, grossUpForTax } from "./taxes.js";

/** Account draw order for each withdrawal strategy ("proportional" draws from all at once). */
export const WITHDRAWAL_ORDERS = {
  smart: ["k401", "ira", "roth"],
  "401k-ira-roth": ["k401", "ira", "roth"],
  "roth-first": ["roth", "ira", "k401"],
  proportional: null,
};

const ACCOUNT_LABELS = { k401: "401(k)", ira: "IRA", roth: "Roth IRA" };

/**
 * Share of each year's gain in the taxable brokerage account lost to taxes
 * (dividends and capital gains), when taxes are turned on.
 */
export const BROKERAGE_TAX_DRAG = 0.15;

/**
 * One working year: the balance grows by `annualReturn` over the year, and a
 * contribution goes in at the end of every month and grows for the rest of the year.
 * The monthly rate is chosen so that 12 months of growth equals the annual return
 * exactly, so "10% growth" means 10% per year whether you're working or retired.
 */
export function growOneWorkingYear(balance, monthly, annualReturn) {
  const yearFactor = Math.max(0, 1 + annualReturn); // a year can't lose more than 100%
  const monthlyRate = Math.pow(yearFactor, 1 / 12) - 1;
  const contributions = monthlyRate === 0 ? monthly * 12 : monthly * ((yearFactor - 1) / monthlyRate);
  return balance * yearFactor + contributions;
}

/** Balance after `years` working years at a steady return (used for the "at retirement" cards). */
function balanceAfterYears(balance, monthly, annualReturn, years) {
  let result = balance;
  for (let i = 0; i < years; i++) result = growOneWorkingYear(result, monthly, annualReturn);
  return result;
}

/**
 * Runs the projection.
 * @param {object} inputs  settings (see toProjectionInputs)
 * @param {object} options growthOverride: array of yearly returns (used by Monte Carlo);
 *                         marketShock: { startAge, durationYears, dropPct }
 *                         today: date used to work out birth year (defaults to now)
 */
export function projectRetirement(inputs, options = {}) {
  const {
    currentAge,
    retirementAge,
    lifeExpectancy,
    currentSalary,
    retirementIncomeMode,
    retirementIncomePct,
    retirementIncomeAmt,
    inflation,
    investmentGrowth,
    retiredGrowth = null, // null = same as investmentGrowth
    k401_balance,
    k401_monthly,
    ira_balance,
    ira_monthly,
    roth_balance,
    roth_monthly,
    pension_monthly,
    pension_startAge,
    ss_monthly,
    ss_startAge,
    withdrawalOrder = "smart",
    applyTaxes = true,
    flatTaxRate = null,
    applyRMD = true,
    ssTaxablePct = 85,
    hsa_balance = 0,
    hsa_monthly = 0,
    hsa_enabled = false,
    medicareStartAge = 65,
    preMedicarePremiumMonthly = 0,
    medicarePremiumMonthly = 0,
    outOfPocketAnnual = 0,
    medicalInflation = 5.5,
  } = inputs;
  const { growthOverride = null, marketShock = null } = options;

  // Clean up ages so the loop always makes sense
  const startAge = Number.isFinite(currentAge) ? currentAge : DEFAULT_SETTINGS.currentAge;
  const retireAge = Number.isFinite(retirementAge)
    ? Math.max(retirementAge, startAge)
    : Math.max(startAge, DEFAULT_SETTINGS.retirementAge);
  const endAge = Number.isFinite(lifeExpectancy)
    ? Math.max(lifeExpectancy, startAge)
    : Math.max(startAge, DEFAULT_SETTINGS.lifeExpectancy);
  // RMDs start at 73 or 75 depending on birth year (see rmd.js)
  const rmdStartAge = rmdStartAgeForCurrentAge(startAge, options.today);

  const yearsToRetire = Math.max(0, retireAge - startAge);
  const baseNeed = retirementIncomeMode === "pct" ? currentSalary * (retirementIncomePct / 100) : retirementIncomeAmt;
  const inflatedTarget = baseNeed * Math.pow(1 + inflation / 100, yearsToRetire);
  const annualContrib = (k401_monthly + ira_monthly + roth_monthly) * 12;
  const baseGrowth = investmentGrowth / 100;
  const retiredBaseGrowth = (retiredGrowth ?? investmentGrowth) / 100;

  function growthForYear(age, yearIndex) {
    if (growthOverride && growthOverride[yearIndex] !== undefined) return growthOverride[yearIndex];
    const normal = age >= retireAge ? retiredBaseGrowth : baseGrowth;
    if (marketShock && age >= marketShock.startAge && age < marketShock.startAge + marketShock.durationYears) {
      return normal - marketShock.dropPct / 100;
    }
    return normal;
  }

  // "At retirement" balances (Results tab cards). Same math as the yearly loop below,
  // at the average return, so the cards match the chart at the last working year.
  const k401AtRetire = balanceAfterYears(k401_balance, k401_monthly, baseGrowth, yearsToRetire);
  const iraAtRetire = balanceAfterYears(ira_balance, ira_monthly, baseGrowth, yearsToRetire);
  const rothAtRetire = balanceAfterYears(roth_balance, roth_monthly, baseGrowth, yearsToRetire);
  const hsaAtRetire = hsa_enabled ? balanceAfterYears(hsa_balance, hsa_monthly, baseGrowth, yearsToRetire) : 0;
  const totalAtRetire = k401AtRetire + iraAtRetire + rothAtRetire;
  const firstYearHealthCost = hsa_enabled
    ? ((retireAge >= medicareStartAge ? medicarePremiumMonthly : preMedicarePremiumMonthly) * 12 + outOfPocketAnnual) *
      Math.pow(1 + medicalInflation / 100, yearsToRetire)
    : 0;

  // Running balances
  let k401 = k401_balance;
  let ira = ira_balance;
  let roth = roth_balance;
  let brokerage = 0; // filled only by RMD money you didn't need
  let hsa = hsa_balance;
  const data = [];

  for (let age = startAge; age <= endAge; age++) {
    const yearIndex = age - startAge;
    const retired = age >= retireAge;
    const growth = growthForYear(age, yearIndex);

    // Working years: a year of growth plus monthly contributions
    if (!retired) {
      k401 = growOneWorkingYear(k401, k401_monthly, growth);
      ira = growOneWorkingYear(ira, ira_monthly, growth);
      roth = growOneWorkingYear(roth, roth_monthly, growth);
      if (hsa_enabled) hsa = growOneWorkingYear(hsa, hsa_monthly, growth);
    }

    const pensionIncome = age >= pension_startAge ? pension_monthly * 12 : 0;
    const ssIncome = age >= ss_startAge ? ss_monthly * 12 : 0;
    const ssTaxable = ssIncome * (ssTaxablePct / 100);
    const guaranteedIncome = pensionIncome + ssIncome;
    const incomeNeed = retired ? inflatedTarget * Math.pow(1 + inflation / 100, age - retireAge) : currentSalary;

    // Healthcare: the HSA pays first; any gap is added to what the portfolio must cover
    let healthCost = 0;
    let hsaDraw = 0;
    let healthGap = 0;
    if (hsa_enabled && retired) {
      const premiumMonthly = age >= medicareStartAge ? medicarePremiumMonthly : preMedicarePremiumMonthly;
      healthCost = (premiumMonthly * 12 + outOfPocketAnnual) * Math.pow(1 + medicalInflation / 100, age - retireAge);
      hsaDraw = Math.min(hsa, healthCost);
      hsa -= hsaDraw;
      healthGap = Math.max(0, healthCost - hsaDraw);
    }

    // Required minimum distribution from 401(k) + IRA
    let rmdAmount = 0;
    if (applyRMD && retired) {
      const divisor = rmdDivisor(age, rmdStartAge);
      if (divisor) rmdAmount = (k401 + ira) / divisor;
    }

    let portfolioWithdrawal = 0;
    let drawK401 = 0;
    let drawIra = 0;
    let drawRoth = 0;
    let drawBrokerage = 0;
    let rmdReinvested = 0;
    let taxPaid = 0;
    let withdrawalSource = null;

    if (retired) {
      const portfolioBefore = k401 + ira + roth + brokerage;
      const amountNeeded = Math.max(0, incomeNeed - guaranteedIncome) + healthGap;
      const otherTaxableIncome = pensionIncome + ssTaxable;

      // 1. Take the RMD, split between 401(k) and IRA by balance
      if (rmdAmount > 0 && portfolioBefore > 0) {
        const k401Share = k401 + ira > 0 ? k401 / (k401 + ira) : 0;
        const fromK401 = Math.min(k401, rmdAmount * k401Share);
        const fromIra = Math.min(ira, rmdAmount - fromK401);
        drawK401 += fromK401;
        drawIra += fromIra;
        k401 -= fromK401;
        ira -= fromIra;
      }

      // 2. The RMD is spending money after its tax. If that's more than this year's
      //    need, the leftover goes into the taxable brokerage account.
      const rmdTaken = drawK401 + drawIra;
      const rmdTax = applyTaxes && rmdTaken > 0 ? taxOnWithdrawal(otherTaxableIncome, rmdTaken, flatTaxRate) : 0;
      const rmdAfterTax = rmdTaken - rmdTax;
      if (rmdAfterTax > amountNeeded) {
        rmdReinvested = rmdAfterTax - amountNeeded;
        brokerage += rmdReinvested;
      }
      let stillNeeded = Math.max(0, amountNeeded - rmdAfterTax);

      // 3. Spend the brokerage first (already-taxed money, so no tax to withdraw it)
      if (stillNeeded > 0 && brokerage > 0) {
        drawBrokerage = Math.min(brokerage, stillNeeded);
        brokerage -= drawBrokerage;
        stillNeeded -= drawBrokerage;
        withdrawalSource = "Brokerage";
      }

      // 4. Withdraw whatever is still needed from the retirement accounts
      if (stillNeeded > 0 && k401 + ira + roth > 0) {
        if (withdrawalOrder === "proportional") {
          const total = k401 + ira + roth;
          if (total > 0) {
            const pretaxShare = (k401 + ira) / total;
            // Withdraw enough that, after tax on the pre-tax part, the need is covered
            const grossNeeded = applyTaxes
              ? grossUpForTax(otherTaxableIncome + drawK401 + drawIra, stillNeeded, flatTaxRate, pretaxShare)
              : stillNeeded;
            const fraction = Math.min(grossNeeded, total) / total;
            const fromK401 = k401 * fraction;
            const fromIra = ira * fraction;
            const fromRoth = roth * fraction;
            drawK401 += fromK401;
            drawIra += fromIra;
            drawRoth += fromRoth;
            k401 -= fromK401;
            ira -= fromIra;
            roth -= fromRoth;
            withdrawalSource = drawBrokerage > 0 ? "Brokerage + Proportional" : "Proportional";
          }
        } else {
          const order = WITHDRAWAL_ORDERS[withdrawalOrder] || WITHDRAWAL_ORDERS.smart;
          let remaining = stillNeeded;
          const used = [];
          for (const account of order) {
            if (remaining < 0.01) break; // less than a cent left: covered (avoids rounding crumbs)
            const balance = { k401, ira, roth }[account];
            if (balance <= 0) continue;
            if (account === "roth") {
              // Roth withdrawals are tax-free
              const take = Math.min(balance, remaining);
              drawRoth += take;
              roth -= take;
              remaining -= take;
              if (take > 0) used.push("roth");
            } else {
              // Pre-tax: withdraw extra so the after-tax amount covers the need
              const incomeSoFar = otherTaxableIncome + drawK401 + drawIra;
              const grossNeeded = applyTaxes ? grossUpForTax(incomeSoFar, remaining, flatTaxRate) : remaining;
              const take = Math.min(balance, grossNeeded);
              const afterTax = applyTaxes ? take - taxOnWithdrawal(incomeSoFar, take, flatTaxRate) : take;
              if (account === "k401") {
                drawK401 += take;
                k401 -= take;
              } else {
                drawIra += take;
                ira -= take;
              }
              remaining -= afterTax;
              if (take > 0) used.push(account);
            }
          }
          const labels = used.map((a) => ACCOUNT_LABELS[a]);
          if (drawBrokerage > 0) labels.unshift("Brokerage");
          withdrawalSource = labels.join(" + ") || "None";
        }
      } else if (rmdTaken > 0 && !withdrawalSource) {
        withdrawalSource = "RMD";
      }

      // 5. Tax on everything taken from pre-tax accounts this year
      const pretaxTaken = drawK401 + drawIra;
      taxPaid = applyTaxes ? taxOnWithdrawal(otherTaxableIncome, pretaxTaken, flatTaxRate) : 0;
      portfolioWithdrawal = drawK401 + drawIra + drawRoth + drawBrokerage;

      // 6. What's left grows for the year (the HSA too; before retirement it
      //    already grew above, so it must not grow a second time)
      const yearFactor = Math.max(0, 1 + growth);
      k401 = Math.max(0, k401) * yearFactor;
      ira = Math.max(0, ira) * yearFactor;
      roth = Math.max(0, roth) * yearFactor;
      if (hsa_enabled) hsa = Math.max(0, hsa) * yearFactor;
      // Brokerage gains are taxed each year (the drag); losses aren't
      const brokerageGrowth = growth > 0 && applyTaxes ? growth * (1 - BROKERAGE_TAX_DRAG) : growth;
      brokerage = Math.max(0, brokerage) * Math.max(0, 1 + brokerageGrowth);
    }

    // Money actually spent this year (reinvested RMD money isn't spending)
    const netFromPortfolio = drawK401 + drawIra - taxPaid + drawRoth + drawBrokerage - rmdReinvested;
    const totalIncome = retired ? Math.max(0, guaranteedIncome + netFromPortfolio) : incomeNeed;

    data.push({
      age,
      year: yearIndex,
      k401: Math.round(Math.max(0, k401)),
      ira: Math.round(Math.max(0, ira)),
      roth: Math.round(Math.max(0, roth)),
      hsa: Math.round(Math.max(0, hsa)),
      brokerage: Math.round(Math.max(0, brokerage)),
      totalPortfolio: Math.round(Math.max(0, k401) + Math.max(0, ira) + Math.max(0, roth) + Math.max(0, brokerage)),
      pensionIncome: Math.round(pensionIncome),
      ssIncome: Math.round(ssIncome),
      guaranteedIncome: Math.round(guaranteedIncome),
      portfolioWithdrawal: Math.round(retired ? portfolioWithdrawal : 0),
      drawK401: Math.round(drawK401),
      drawIra: Math.round(drawIra),
      drawRoth: Math.round(drawRoth),
      drawBrokerage: Math.round(drawBrokerage),
      rmdReinvested: Math.round(rmdReinvested),
      rmdAmount: Math.round(rmdAmount),
      taxPaid: Math.round(taxPaid),
      withdrawalSource,
      totalIncome: Math.round(totalIncome),
      incomeNeed: Math.round(retired ? incomeNeed : 0),
      healthCost: Math.round(healthCost),
      hsaDraw: Math.round(hsaDraw),
      healthGapFromPortfolio: Math.round(healthGap),
      isRetired: retired,
    });
  }

  const firstDepletedAge = (isEmpty, startedWithMoney) =>
    startedWithMoney ? data.find((y) => y.isRetired && isEmpty(y))?.age ?? null : null;

  return {
    rmdStartAge,
    data,
    k401_depletedAt: firstDepletedAge((y) => y.k401 <= 0, k401AtRetire > 0),
    ira_depletedAt: firstDepletedAge((y) => y.ira <= 0, iraAtRetire > 0),
    roth_depletedAt: firstDepletedAge((y) => y.roth <= 0, rothAtRetire > 0),
    hsa_depletedAt: hsa_enabled ? firstDepletedAge((y) => y.hsa <= 0, hsaAtRetire > 0) : null,
    brokerage_startedAt: data.find((y) => y.rmdReinvested > 0)?.age ?? null,
    brokerage_depletedAt: (() => {
      const start = data.findIndex((y) => y.rmdReinvested > 0);
      return start === -1 ? null : data.slice(start).find((y) => y.brokerage <= 0)?.age ?? null;
    })(),
    k401_at_retire: k401AtRetire,
    ira_at_retire: iraAtRetire,
    roth_at_retire: rothAtRetire,
    hsa_at_retire: hsaAtRetire,
    total_portfolio: totalAtRetire,
    inflatedTarget,
    yearsToRetire,
    portfolioSurvives: data[data.length - 1].totalPortfolio > 0,
    exhaustionYear: data.find((y) => y.isRetired && y.totalPortfolio <= 0),
    annualContrib,
    withdrawalOrder,
    totalLifetimeTax: data.reduce((sum, y) => sum + y.taxPaid, 0),
    totalLifetimeHealthCost: data.reduce((sum, y) => sum + y.healthCost, 0),
    totalHsaUsed: data.reduce((sum, y) => sum + y.hsaDraw, 0),
    totalRmdReinvested: data.reduce((sum, y) => sum + y.rmdReinvested, 0),
    firstYearHealthCost,
    hsa_enabled,
  };
}
