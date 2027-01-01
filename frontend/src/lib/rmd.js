// Required Minimum Distributions (IRS Uniform Lifetime Table).
//
// The age RMDs start depends on the year you were born (SECURE 2.0 Act, 2022):
//   born 1950 or earlier -> 72 (already taking RMDs)
//   born 1951-1959       -> 73
//   born 1960 or later   -> 75

/** Age the first RMD is due, for someone born in `birthYear`. */
export function rmdStartAge(birthYear) {
  if (birthYear >= 1960) return 75;
  if (birthYear >= 1951) return 73;
  return 72;
}

/** Birth year from today's age (this calendar year minus age). */
export function birthYearFromAge(currentAge, today = new Date()) {
  return today.getFullYear() - currentAge;
}

/** RMD start age for someone who is `currentAge` today. */
export function rmdStartAgeForCurrentAge(currentAge, today = new Date()) {
  return rmdStartAge(birthYearFromAge(currentAge, today));
}

const UNIFORM_LIFETIME_TABLE = {
  72: 27.4, 73: 26.5, 74: 25.5, 75: 24.6, 76: 23.7, 77: 22.9, 78: 22, 79: 21.1, 80: 20.2,
  81: 19.4, 82: 18.5, 83: 17.7, 84: 16.8, 85: 16, 86: 15.2, 87: 14.4, 88: 13.7,
  89: 12.9, 90: 12.2, 91: 11.5, 92: 10.8, 93: 10.1, 94: 9.5, 95: 8.9, 96: 8.4,
  97: 7.8, 98: 7.3, 99: 6.8, 100: 6.4,
};

/**
 * The balance is divided by this number to get the RMD.
 * Returns null before `startAge` (default 75, the start age for anyone born 1960 or later).
 */
export function rmdDivisor(age, startAge = 75) {
  if (age < startAge) return null;
  if (age > 100) return 6;
  return UNIFORM_LIFETIME_TABLE[age] || 6.4;
}
