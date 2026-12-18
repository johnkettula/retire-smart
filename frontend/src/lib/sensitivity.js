// Sensitivity analysis: nudges one input up and down at a time and measures how
// much the ending balance moves. Results are sorted biggest effect first.

import { projectRetirement } from "./projection.js";

const FACTORS = [
  { key: "investmentGrowth", label: "Investment Growth", delta: 1, unit: "pt" },
  { key: "inflation", label: "Inflation", delta: 1, unit: "pt" },
  { key: "retirementAge", label: "Retirement Age", delta: 2, unit: "yrs" },
  { key: "retirementIncomePct", label: "Retirement Income %", delta: 5, unit: "pt", onlyIf: (i) => i.retirementIncomeMode === "pct" },
  { key: "ss_startAge", label: "SS Start Age", delta: 2, unit: "yrs" },
  { key: "k401_monthly", label: "401(k) Monthly Contrib", delta: 0.2, unit: "pct-of-value", isMultiplicative: true },
];

const endingBalance = (result) => result.data[result.data.length - 1].totalPortfolio;

export function runSensitivity(inputs) {
  const baselineEnding = endingBalance(projectRetirement(inputs));

  const results = FACTORS.filter((f) => !f.onlyIf || f.onlyIf(inputs)).map((factor) => {
    const value = inputs[factor.key];
    const up = factor.isMultiplicative ? value * (1 + factor.delta) : value + factor.delta;
    const down = factor.isMultiplicative ? value * (1 - factor.delta) : Math.max(0, value - factor.delta);

    const changed = (newValue) => {
      const next = { ...inputs, [factor.key]: newValue };
      // "Investment Growth" means growth in every phase, including a separate retirement rate
      if (factor.key === "investmentGrowth" && inputs.retiredGrowth != null) {
        next.retiredGrowth = Math.max(0, inputs.retiredGrowth + (newValue - value));
      }
      return next;
    };
    const upResult = projectRetirement(changed(up));
    const downResult = projectRetirement(changed(down));
    const upEnding = endingBalance(upResult);
    const downEnding = endingBalance(downResult);

    return {
      label: factor.label,
      unit: factor.unit,
      delta: factor.delta,
      baselineEnding,
      upEnding,
      downEnding,
      upChange: upEnding - baselineEnding,
      downChange: downEnding - baselineEnding,
      upSurvives: upResult.portfolioSurvives,
      downSurvives: downResult.portfolioSurvives,
      swing: Math.abs(upEnding - downEnding),
    };
  });

  results.sort((a, b) => b.swing - a.swing);
  return { baselineEnding, results };
}
