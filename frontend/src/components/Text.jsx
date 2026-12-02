import { colors } from "../theme.js";

/** Small uppercase label above an input. */
export function Label({ children }) {
  return (
    <label
      style={{
        display: "block",
        fontSize: 11,
        color: colors.muted,
        letterSpacing: "0.08em",
        marginBottom: 5,
        textTransform: "uppercase",
      }}
    >
      {children}
    </label>
  );
}

/** Small uppercase heading for a group of cards. */
export function GroupHeading({ children, style }) {
  return (
    <div
      style={{
        fontSize: 11,
        color: colors.muted,
        textTransform: "uppercase",
        letterSpacing: "0.08em",
        marginBottom: 10,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

/** Muted helper text. */
export function Note({ children, style }) {
  return <div style={{ fontSize: 11, color: colors.muted, lineHeight: 1.6, ...style }}>{children}</div>;
}

/** Muted text in a bordered box. */
export function InfoBox({ children }) {
  return (
    <Note
      style={{
        marginTop: 16,
        padding: "12px 14px",
        background: colors.card,
        border: `1px solid ${colors.border}`,
        borderRadius: 10,
      }}
    >
      {children}
    </Note>
  );
}
