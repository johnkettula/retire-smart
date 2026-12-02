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

/**
 * How much to withdraw so that, after its tax, you're left with `netNeeded`.
 *
 * `pretaxShare` is the part of the withdrawal that's taxable (1 for a 401(k)/IRA
 * draw; less than 1 when drawing proportionally from pre-tax and Roth accounts).
 * `otherIncome` is the taxable income already counted this year.
 *
 * With a flat rate the answer is exact algebra. With brackets the tax jumps at
 * each bracket edge, so we search for the amount (bisection): the after-tax
 * amount always rises as the withdrawal rises, so the search always converges.
 */
export function grossUpForTax(otherIncome, netNeeded, flatRatePct, pretaxShare = 1) {
  if (netNeeded <= 0) return 0;
  if (flatRatePct != null) return netNeeded / (1 - (flatRatePct / 100) * pretaxShare);

  const afterTax = (gross) => gross - taxOnWithdrawal(otherIncome, gross * pretaxShare, null);
  const topRate = TAX_BRACKETS[TAX_BRACKETS.length - 1].rate;
  let low = netNeeded; // no tax at all
  let high = netNeeded / (1 - topRate * pretaxShare) + 1; // everything at the top rate
  for (let i = 0; i < 60; i++) {
    const mid = (low + high) / 2;
    if (afterTax(mid) < netNeeded) low = mid;
    else high = mid;
  }
  return high;
}
