// Number formatting helpers.

/** Short money: $1.25M, $250K, $900 */
export function formatShort(value) {
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`;
  if (value >= 1e3) return `$${(value / 1e3).toFixed(0)}K`;
  return `$${Math.round(value).toLocaleString()}`;
}

/** Full money: $1,234 */
export function formatDollars(value) {
  return `$${Math.round(value).toLocaleString()}`;
}

/** Adds thousands separators to a number or numeric string: "1234.5" -> "1,234.5" */
export function addCommas(value) {
  if (value === "" || value === null || value === undefined) return "";
  const [whole, decimals] = String(value).split(".");
  const sign = whole.startsWith("-") ? "-" : "";
  const digits = whole.replace("-", "").replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return sign + digits + (decimals !== undefined ? "." + decimals : "");
}

/** Removes everything except digits, one decimal point and a leading minus. */
export function cleanNumber(text) {
  let cleaned = String(text).replace(/[^0-9.-]/g, "");
  const negative = cleaned.startsWith("-");
  cleaned = cleaned.replace(/-/g, "");
  const dot = cleaned.indexOf(".");
  if (dot !== -1) {
    cleaned = cleaned.slice(0, dot + 1) + cleaned.slice(dot + 1).replace(/\./g, "");
  }
  return (negative ? "-" : "") + cleaned;
}
