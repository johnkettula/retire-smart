import { useState } from "react";
import { colors, monoFont } from "../theme.js";
import { addCommas, cleanNumber } from "../lib/format.js";
import { Label } from "./Text.jsx";

/**
 * Number (or text) input with optional $ prefix, % suffix and comma formatting.
 * While typing, the raw text is kept in `draft`; on blur it's clamped to min/max.
 */
export function Field({ label, value, onChange, min, max, step = 1, prefix, suffix, type = "number", commas = false }) {
  const [draft, setDraft] = useState(null);
  const isNumber = type === "number";
  const shown = isNumber ? (draft !== null ? draft : commas ? addCommas(value) : value) : value;

  function handleChange(event) {
    const text = event.target.value;
    if (!isNumber) return onChange(text);

    const raw = commas ? cleanNumber(text) : text;
    setDraft(commas ? addCommas(raw) : raw);
    if (raw === "" || raw === "-") return; // let the user finish typing
    const parsed = commas ? parseFloat(raw) : Number(raw);
    if (!isNaN(parsed)) onChange(parsed);
  }

  function handleBlur() {
    if (draft === "" || draft === "-" || draft === null) {
      if (draft !== null) onChange(min !== undefined ? min : 0);
    } else if (min !== undefined || max !== undefined) {
      const parsed = parseFloat(cleanNumber(draft));
      if (!isNaN(parsed)) {
        const clamped = Math.min(max ?? Infinity, Math.max(min ?? -Infinity, parsed));
        if (clamped !== parsed) onChange(clamped);
      }
    }
    setDraft(null);
  }

  return (
    <div style={{ marginBottom: 14 }}>
      <Label>{label}</Label>
      <div style={{ position: "relative", display: "flex", alignItems: "center" }}>
        {prefix && <span style={{ position: "absolute", left: 10, color: colors.muted, fontSize: 13 }}>{prefix}</span>}
        <input
          type={isNumber ? "text" : type}
          inputMode={isNumber ? "decimal" : undefined}
          value={shown}
          onChange={handleChange}
          onBlur={isNumber ? handleBlur : undefined}
          style={{
            width: "100%",
            background: colors.bg,
            border: `1px solid ${colors.border}`,
            borderRadius: 8,
            padding: `9px ${suffix ? 32 : 12}px 9px ${prefix ? 28 : 12}px`,
            color: colors.text,
            fontSize: 14,
            outline: "none",
            fontFamily: monoFont,
          }}
        />
        {suffix && <span style={{ position: "absolute", right: 10, color: colors.muted, fontSize: 13 }}>{suffix}</span>}
      </div>
    </div>
  );
}

/** Two fields side by side. */
export function FieldRow({ children }) {
  return <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "0 12px" }}>{children}</div>;
}
