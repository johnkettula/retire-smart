// Saves settings in the browser (localStorage) so they're there next visit.
// The key and format are the same as the old app, so existing saved settings still load.

import { DEFAULT_SETTINGS } from "./defaults.js";

export const SETTINGS_KEY = "retiresmart:settings:v1";
const MC_UPGRADE_KEY = "retiresmart:mc-v2";

/** Keeps only known setting names, so junk in a saved file can't break the app. */
export function pickKnownSettings(values) {
  const known = {};
  for (const [key, value] of Object.entries(values || {})) {
    if (key in DEFAULT_SETTINGS && value !== undefined) known[key] = value;
  }
  return known;
}

/**
 * One-time upgrade for settings saved under the old Monte Carlo model
 * (15% bad-market chance with 12% or 0% volatility, 200 trials).
 */
function upgradeOldMonteCarlo(saved) {
  if (localStorage.getItem(MC_UPGRADE_KEY)) return saved;
  localStorage.setItem(MC_UPGRADE_KEY, "1");
  const upgraded = { ...saved };
  if (upgraded.mcTrials === 200) upgraded.mcTrials = 1000;
  if (upgraded.badMarketChancePct === 15 && (upgraded.returnVolatilityPct === 12 || upgraded.returnVolatilityPct === 0)) {
    upgraded.badMarketChancePct = 0;
    upgraded.returnVolatilityPct = 16;
  }
  return upgraded;
}

/**
 * Settings saved before investment mixes existed keep their own growth and
 * volatility as a "custom" mix, used for retirement too.
 */
export function upgradeToMixes(saved) {
  if (!saved || "workingMix" in saved) return saved;
  return {
    ...saved,
    workingMix: "custom",
    returnVolatilityPct: saved.returnVolatilityPct ?? 16,
    retiredMix: "same",
  };
}

/** Saved settings merged over the defaults (or just the defaults). */
export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    let saved = JSON.parse(raw);
    try {
      saved = upgradeOldMonteCarlo(saved);
    } catch {
      // storage blocked: skip the upgrade
    }
    return { ...DEFAULT_SETTINGS, ...pickKnownSettings(upgradeToMixes(saved)) };
  } catch (error) {
    console.log("No saved RetireSmart settings found, using defaults:", error?.message || error);
    return { ...DEFAULT_SETTINGS };
  }
}

/** Returns true if the save worked. */
export function saveSettings(settings) {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    return true;
  } catch (error) {
    console.log("Failed to save RetireSmart settings:", error?.message || error);
    return false;
  }
}

export function clearSavedSettings() {
  try {
    localStorage.removeItem(SETTINGS_KEY);
  } catch (error) {
    console.log("Failed to clear saved settings:", error?.message || error);
  }
}
