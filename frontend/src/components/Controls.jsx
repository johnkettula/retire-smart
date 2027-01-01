import { colors } from "../theme.js";
import { Label } from "./Text.jsx";

/** A row of buttons where one is selected (wraps when there are more than 4). */
export function ChoiceButtons({ label, value, onChange, options }) {
  const wrap = options.length > 4;
  return (
    <div style={{ marginBottom: 14 }}>
      <Label>{label}</Label>
      <div style={{ display: "flex", gap: 4, flexWrap: wrap ? "wrap" : "nowrap" }}>
        {options.map((option) => {
          const selected = value === option.value;
          return (
            <button
              key={option.value}
              onClick={() => onChange(option.value)}
              style={{
                flex: wrap ? "1 1 30%" : 1,
                padding: "8px 4px",
                borderRadius: 7,
                fontSize: 12,
                cursor: "pointer",
                border: `1px solid ${selected ? colors.accent : colors.border}`,
                background: selected ? `${colors.accent}22` : colors.bg,
                color: selected ? colors.accent : colors.muted,
                fontFamily: "inherit",
                transition: "all 0.15s",
              }}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** On/off switch with a title and description. */
export function SwitchRow({ title, description, on, onToggle, style }) {
  return (
    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", ...style }}>
      <div>
        <div style={{ fontSize: 13, fontWeight: 600 }}>{title}</div>
        <div style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>{description}</div>
      </div>
      <button
        onClick={() => onToggle(!on)}
        aria-pressed={on}
        aria-label={title}
        style={{
          width: 44,
          height: 26,
          borderRadius: 13,
          border: "none",
          cursor: "pointer",
          flexShrink: 0,
          background: on ? colors.accent : colors.border,
          position: "relative",
          transition: "background 0.15s",
        }}
      >
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: "50%",
            background: "#fff",
            position: "absolute",
            top: 3,
            left: on ? 21 : 3,
            transition: "left 0.15s",
          }}
        />
      </button>
    </div>
  );
}

/** Full-width button with an icon, used for Export & Backup. */
export function BigButton({ icon, children, onClick, color }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: "13px 16px",
        borderRadius: 10,
        cursor: "pointer",
        border: `1px solid ${color ? `${color}50` : colors.border}`,
        background: color ? `${color}15` : colors.card,
        color: color || colors.text,
        fontSize: 14,
        fontWeight: 700,
        fontFamily: "inherit",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 8,
        marginBottom: 8,
      }}
    >
      <span style={{ fontSize: 18 }}>{icon}</span>
      {children}
    </button>
  );
}
