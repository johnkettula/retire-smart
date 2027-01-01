// Starting values for every setting. These are also the keys that get saved.

export const DEFAULT_SETTINGS = {
  // Personal
  currentAge: 35,
  retirementAge: 65,
  lifeExpectancy: 90,
  currentSalary: 100000,

  // Retirement income goal
  retirementIncomeMode: "pct", // "pct" = % of salary, "amt" = fixed dollars
  retirementIncomePct: 80,
  retirementIncomeAmt: 80000,

  // Economy
  inflation: 3,

  // Investment mix: % in stocks (100, 80, 60, 40, 20) or "custom".
  // Picking a mix fills in growth and volatility; typing your own makes it "custom".
  workingMix: 80,
  investmentGrowth: 9,
  returnVolatilityPct: 14.6,
  // In retirement: "same" as working, a preset, or "custom"
  retiredMix: 60,
  retiredGrowth: 8,
  retiredVolatilityPct: 11.4,

  // Accounts (balance today + monthly contribution)
  k401_balance: 50000,
  k401_monthly: 1000,
  ira_balance: 20000,
  ira_monthly: 500,
  roth_balance: 15000,
  roth_monthly: 500,

  // Guaranteed income (monthly, starting at an age)
  pension_monthly: 0,
  pension_startAge: 65,
  ss_monthly: 2000,
  ss_startAge: 67,

  // HSA and healthcare
  hsa_enabled: false,
  hsa_balance: 10000,
  hsa_monthly: 300,
  medicareStartAge: 65,
  preMedicarePremiumMonthly: 900,
  medicarePremiumMonthly: 350,
  outOfPocketAnnual: 5000,
  medicalInflation: 5.5,

  // Withdrawals, taxes, RMDs
  withdrawalOrder: "smart",
  applyTaxes: true,
  taxMode: "bracket", // "bracket" = 2027 brackets, "flat" = flat rate
  flatTaxRatePct: 22,
  applyRMD: true,

  // Monte Carlo
  badMarketChancePct: 0,
  badMarketSeverityPct: 30,
  mcTrials: 1000,
};

/** Turns the saved settings into the inputs the projection needs. */
export function toProjectionInputs(settings) {
  const {
    taxMode,
    flatTaxRatePct,
    badMarketChancePct,
    badMarketSeverityPct,
    returnVolatilityPct,
    mcTrials,
    workingMix,
    retiredMix,
    retiredGrowth,
    retiredVolatilityPct,
    ...rest
  } = settings;
  return {
    ...rest,
    flatTaxRate: taxMode === "flat" ? flatTaxRatePct : null,
    // null = same growth as while working
    retiredGrowth: retiredMix === "same" ? null : retiredGrowth,
  };
}

/** Volatility before and after retirement, for the Monte Carlo simulation. */
export function toMarketInputs(settings) {
  return {
    badMarketChancePct: settings.badMarketChancePct,
    badMarketSeverityPct: settings.badMarketSeverityPct,
    returnVolatilityPct: settings.returnVolatilityPct,
    retiredVolatilityPct: settings.retiredMix === "same" ? null : settings.retiredVolatilityPct,
  };
}
