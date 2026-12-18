// Export settings to a JSON file, and read them back in.

import { pickKnownSettings, upgradeToMixes } from "./settingsStorage.js";

export function exportSettingsFile(settings) {
  const payload = {
    _app: "RetireSmart",
    _version: "2.0",
    _exported: new Date().toISOString(),
    settings,
  };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `retiresmart-settings-${new Date().toISOString().slice(0, 10)}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Reads a chosen file. Resolves to the known settings found in it. */
export function readSettingsFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target.result);
        // Accept both { settings: {...} } exports and a bare settings object
        resolve(pickKnownSettings(upgradeToMixes(parsed.settings || parsed)));
      } catch (error) {
        reject(error);
      }
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsText(file);
  });
}
