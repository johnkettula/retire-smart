// Simplified 2026 single-filer federal income tax (no state tax, no itemizing).

export const TAX_BRACKETS = [
  { upTo: 11600, rate: 0.1 },
  { upTo: 47150, rate: 0.12 },
  { upTo: 100525, rate: 0.22 },
  { upTo: 191950, rate: 0.24 },
  { upTo: 243725, rate: 0.32 },
  { upTo: 609350, rate: 0.35 },
  { upTo: Infinity, rate: 0.37 },
];

export const STANDARD_DEDUCTION = 14600;

/** Tax owed on a taxable income (after the deduction has been taken). */
export function taxOnTaxableIncome(taxableIncome) {
  if (taxableIncome <= 0) return 0;
  let remaining = taxableIncome;
  let bracketStart = 0;
  let tax = 0;
  for (const bracket of TAX_BRACKETS) {
    const amountInBracket = Math.min(remaining, bracket.upTo - bracketStart);
    if (amountInBracket <= 0) break;
    tax += amountInBracket * bracket.rate;
    remaining -= amountInBracket;
    bracketStart = bracket.upTo;
    if (remaining <= 0) break;
  }
  return tax;
}

/**
 * Extra tax caused by withdrawing `withdrawal` on top of `otherIncome`.
 * With a flat rate, it's simply withdrawal x rate.
 */
export function taxOnWithdrawal(otherIncome, withdrawal, flatRatePct) {
  if (flatRatePct != null) return withdrawal * (flatRatePct / 100);
  const before = Math.max(0, otherIncome - STANDARD_DEDUCTION);
  const after = Math.max(0, otherIncome + withdrawal - STANDARD_DEDUCTION);
  return taxOnTaxableIncome(after) - taxOnTaxableIncome(before);
}

/** Tax rate on the next dollar earned, given the income already counted. */
export function marginalRate(income, flatRatePct) {
  if (flatRatePct != null) return flatRatePct / 100;
  const taxable = Math.max(0, income - STANDARD_DEDUCTION);
  for (const bracket of TAX_BRACKETS) {
    if (taxable <= bracket.upTo) return bracket.rate;
  }
  return TAX_BRACKETS[TAX_BRACKETS.length - 1].rate;
}

/** Average tax rate on a withdrawal (capped at 45%). */
export function averageRateOnWithdrawal(otherIncome, withdrawal, flatRatePct) {
  if (flatRatePct != null) return flatRatePct / 100;
  if (withdrawal <= 0) return 0;
  return Math.min(0.45, taxOnWithdrawal(otherIncome, withdrawal, null) / withdrawal);
}
