import { describe, it, expect, beforeEach } from "vitest";
import { addCommas, cleanNumber, formatShort } from "../src/lib/format.js";
import { DEFAULT_SETTINGS } from "../src/lib/defaults.js";

// Simple stand-in for the browser's localStorage
const store = new Map();
globalThis.localStorage = {
  getItem: (k) => (store.has(k) ? store.get(k) : null),
  setItem: (k, v) => store.set(k, String(v)),
  removeItem: (k) => store.delete(k),
};
const { loadSettings, saveSettings, SETTINGS_KEY, pickKnownSettings } = await import("../src/lib/settingsStorage.js");

describe("number formatting", () => {
  it("adds commas", () => {
    expect(addCommas(1234567.5)).toBe("1,234,567.5");
    expect(addCommas("-9876")).toBe("-9,876");
    expect(addCommas("")).toBe("");
  });
  it("cleans typed numbers", () => {
    expect(cleanNumber("$1,234.5.6")).toBe("1234.56");
    expect(cleanNumber("-12a3")).toBe("-123");
  });
  it("short money", () => {
    expect(formatShort(1250000)).toBe("$1.25M");
    expect(formatShort(250400)).toBe("$250K");
    expect(formatShort(999)).toBe("$999");
  });
});

describe("saved settings", () => {
  beforeEach(() => store.clear());

  it("uses defaults when nothing is saved", () => {
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it("round-trips a save", () => {
    saveSettings({ ...DEFAULT_SETTINGS, currentAge: 52 });
    expect(loadSettings().currentAge).toBe(52);
  });

  it("ignores unknown keys", () => {
    expect(pickKnownSettings({ currentAge: 40, hacker: true })).toEqual({ currentAge: 40 });
  });

  it("upgrades the old Monte Carlo defaults once", () => {
    store.set(SETTINGS_KEY, JSON.stringify({ badMarketChancePct: 15, returnVolatilityPct: 12, mcTrials: 200 }));
    const first = loadSettings();
    expect(first.badMarketChancePct).toBe(0);
    expect(first.returnVolatilityPct).toBe(16);
    expect(first.mcTrials).toBe(1000);

    // A user who later chooses 15% on purpose keeps it
    store.set(SETTINGS_KEY, JSON.stringify({ badMarketChancePct: 15, returnVolatilityPct: 12 }));
    expect(loadSettings().badMarketChancePct).toBe(15);
  });

  it("survives corrupted saved data", () => {
    store.set(SETTINGS_KEY, "{not json");
    expect(loadSettings()).toEqual(DEFAULT_SETTINGS);
  });
});
