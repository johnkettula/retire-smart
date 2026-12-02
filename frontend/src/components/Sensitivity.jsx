import { colors } from "../theme.js";
import { formatShort } from "../lib/format.js";
import { GroupHeading, Note } from "./Text.jsx";

const STEP_LABELS = { pt: (d) => `±${d} pt`, yrs: (d) => `±${d} yrs`, "pct-of-value": (d) => `±${d * 100}%` };

/** "+$1.2M" / "-$450K" */
function signedShort(value) {
  const sign = value > 0 ? "+" : value < 0 ? "-" : "";
  return sign + formatShort(Math.abs(value));
}

/**
 * "What matters most": for each input, how much the ending balance changes
 * if that one input is a bit lower (red, left) or higher (green, right).
 */
export function SensitivitySection({ sensitivity, lifeExpectancy }) {
  const { results } = sensitivity;
  const biggest = Math.max(1, ...results.flatMap((r) => [Math.abs(r.upChange), Math.abs(r.downChange)]));
  const barWidth = (value) => `${(Math.abs(value) / biggest) * 50}%`; // each side gets half the width

  return (
    <div style={{ marginBottom: 20 }}>
      <GroupHeading>What Matters Most</GroupHeading>
      <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: 12, padding: "14px 16px" }}>
        <Note style={{ marginBottom: 12 }}>
          Change in your balance at age {lifeExpectancy} if one input is a bit lower or higher, biggest effect first.
        </Note>
        {results.map((r) => {
          // A change that flips "money lasts" vs "runs out" is worth calling out
          const baseSurvives = r.baselineEnding > 0;
          const flip = r.downSurvives !== baseSurvives || r.upSurvives !== baseSurvives;
          return (
            <div key={r.label} style={{ marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 5 }}>
                <span style={{ fontWeight: 600 }}>{r.label}</span>
                <span style={{ color: colors.muted }}>{STEP_LABELS[r.unit]?.(r.delta)}</span>
              </div>
              {/* Two bars growing out from the center line */}
              <div style={{ position: "relative", height: 10, background: colors.bg, borderRadius: 5 }}>
                <div style={{ position: "absolute", left: "50%", top: -2, bottom: -2, width: 1, background: colors.border }} />
                <div
                  style={{
                    position: "absolute",
                    right: "50%",
                    top: 0,
                    bottom: 0,
                    width: barWidth(r.downChange),
                    background: r.downChange < 0 ? colors.danger : colors.accent,
                    borderRadius: "5px 0 0 5px",
                    opacity: 0.85,
                  }}
                />
                <div
                  style={{
                    position: "absolute",
                    left: "50%",
                    top: 0,
                    bottom: 0,
                    width: barWidth(r.upChange),
                    background: r.upChange < 0 ? colors.danger : colors.accent,
                    borderRadius: "0 5px 5px 0",
                    opacity: 0.85,
                  }}
                />
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, marginTop: 4, fontFamily: "monospace" }}>
                <span style={{ color: colors.muted }}>
                  lower: <span style={{ color: r.downChange < 0 ? colors.danger : colors.accent }}>{signedShort(r.downChange)}</span>
                </span>
                <span style={{ color: colors.muted }}>
                  higher: <span style={{ color: r.upChange < 0 ? colors.danger : colors.accent }}>{signedShort(r.upChange)}</span>
                </span>
              </div>
              {flip && (
                <div style={{ fontSize: 11, color: colors.warn, marginTop: 3 }}>
                  ⚠ This change alone decides whether the money lasts to {lifeExpectancy}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
