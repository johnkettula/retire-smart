import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_SETTINGS } from "../lib/defaults.js";
import { loadSettings, saveSettings, clearSavedSettings } from "../lib/settingsStorage.js";

/**
 * All app settings in one object, saved automatically 0.6s after the last change.
 * saveStatus is "idle" | "saving" | "saved" | "error".
 */
export function useSettings() {
  const [settings, setSettings] = useState(loadSettings);
  const [saveStatus, setSaveStatus] = useState("idle");
  const firstRender = useRef(true);

  // Change one setting: update("inflation", 3.5)
  const update = useCallback((key, value) => {
    setSettings((current) => ({ ...current, [key]: value }));
  }, []);

  // Change several at once (used by Import)
  const updateMany = useCallback((values) => {
    setSettings((current) => ({ ...current, ...values }));
  }, []);

  const resetToDefaults = useCallback(() => setSettings({ ...DEFAULT_SETTINGS }), []);

  const clearSaved = useCallback(() => {
    clearSavedSettings();
    setSettings({ ...DEFAULT_SETTINGS });
  }, []);

  // Auto-save (skipped on first render: nothing has changed yet)
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    setSaveStatus("saving");
    const timer = setTimeout(() => setSaveStatus(saveSettings(settings) ? "saved" : "error"), 600);
    return () => clearTimeout(timer);
  }, [settings]);

  return { settings, update, updateMany, resetToDefaults, clearSaved, saveStatus };
}
