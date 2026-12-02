import { colors, monoFont } from "../theme.js";
import { formatShort } from "../lib/format.js";

/** A titled group of inputs on the Inputs tab. */
export function Section({ title, children, color = colors.accent }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 14 }}>
        <div style={{ width: 3, height: 14, borderRadius: 2, background: color }} />
        <span style={{ fontSize: 12, fontWeight: 700, color, letterSpacing: "0.1em", textTransform: "uppercase" }}>
          {title}
        </span>
      </div>
      {children}
    </div>
  );
}

/** A number tile: label, big value, optional sub-text. */
export function StatCard({ label, value, sub, color = colors.accent, small }) {
  return (
    <div
      style={{
        background: colors.card,
        border: `1px solid ${colors.border}`,
        borderRadius: 12,
        padding: "14px 16px",
        flex: 1,
        minWidth: small ? 90 : 130, // small cards fit three across on a phone
      }}
    >
      <div style={{ fontSize: 10, color: colors.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 6 }}>
        {label}
      </div>
      <div style={{ fontSize: small ? 16 : 20, fontWeight: 700, color, fontFamily: monoFont, lineHeight: 1 }}>{value}</div>
      {sub && <div style={{ fontSize: 10, color: colors.muted, marginTop: 5 }}>{sub}</div>}
    </div>
  );
}

/** A horizontal row of StatCards. */
export function CardRow({ children, style }) {
  return <div style={{ display: "flex", gap: 8, flexWrap: "wrap", ...style }}>{children}</div>;
}

/** A colored status banner (green / amber / red). */
export function Banner({ color, children, style }) {
  return (
    <div
      style={{
        borderRadius: 14,
        padding: "16px 18px",
        marginBottom: 20,
        background: `${color}15`,
        border: `1px solid ${color}40`,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Tooltip shown when you tap or hover a chart. */
export function ChartTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  return (
    <div
      style={{
        background: "#0D1526",
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
        padding: "12px 16px",
        fontSize: 12,
        color: colors.text,
        minWidth: 200,
      }}
    >
      <div style={{ fontWeight: 700, marginBottom: 8, color: colors.accent }}>Age {label}</div>
      {payload.map((item, i) => (
        <div key={i} style={{ display: "flex", justifyContent: "space-between", gap: 24, marginBottom: 3 }}>
          <span style={{ color: item.color }}>{item.name}</span>
          <span style={{ fontFamily: "monospace" }}>{formatShort(item.value)}</span>
        </div>
      ))}
    </div>
  );
}
