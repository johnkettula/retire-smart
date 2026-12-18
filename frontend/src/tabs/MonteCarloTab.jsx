import { Area, AreaChart, CartesianGrid, Legend, Line, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { colors, accountColors } from "../theme.js";
import { formatShort } from "../lib/format.js";
import { Banner, CardRow, ChartTooltip, StatCard } from "../components/Cards.jsx";
import { Field } from "../components/Field.jsx";
import { InfoBox } from "../components/Text.jsx";

/** Green at 80%+, amber at 50%+, red below. */
function successColor(rate) {
  if (rate >= 80) return colors.accent;
  if (rate >= 50) return colors.warn;
  return colors.danger;
}

export function MonteCarloTab({ settings: s, update, mcResult, mcChart, running, onRun }) {
  return (
    <div>
      <div style={{ fontSize: 12, color: colors.muted, marginBottom: 16, lineHeight: 1.6 }}>
        Runs {s.mcTrials} simulations. In each one, every year’s return is drawn from a bell curve based on your investment mix
        (growth and volatility on the Inputs tab), showing a range of possible outcomes instead of a single projection.
      </div>

      <CardRow style={{ marginBottom: 16, flexWrap: "nowrap" }}>
        <StatCard
          label="Volatility"
          value={s.retiredMix === "same" ? `±${s.returnVolatilityPct}%` : `±${s.returnVolatilityPct}→${s.retiredVolatilityPct}%`}
          sub={s.retiredMix === "same" ? "std. deviation / yr" : "working → retired"}
          color={colors.warn}
          small
        />
        <StatCard label="Extra Downturn" value={`${s.badMarketChancePct}%`} sub="chance / yr" color={accountColors.rmd} small />
        <StatCard label="Downturn Size" value={`-${s.badMarketSeverityPct}pt`} sub="if it hits" color={accountColors.rmd} small />
      </CardRow>

      <div style={{ marginBottom: 16 }}>
        <Field label="Number of Trials" value={s.mcTrials} onChange={(v) => update("mcTrials", v)} min={50} max={1000} step={50} />
      </div>

      <button
        onClick={onRun}
        disabled={running}
        style={{
          width: "100%",
          padding: "13px",
          borderRadius: 10,
          border: "none",
          cursor: running ? "default" : "pointer",
          background: running ? colors.border : colors.accent,
          color: running ? colors.muted : "#06121A",
          fontSize: 14,
          fontWeight: 700,
          marginBottom: 20,
          fontFamily: "inherit",
        }}
      >
        {running ? "Running simulation…" : mcResult ? "Re-run Simulation" : "Run Monte Carlo Simulation"}
      </button>

      {mcResult && (
        <>
          <Banner color={successColor(mcResult.successRate)}>
            <div style={{ fontSize: 28, fontWeight: 700, fontFamily: "monospace", color: successColor(mcResult.successRate) }}>
              {mcResult.successRate.toFixed(0)}%
            </div>
            <div style={{ fontSize: 12, color: colors.muted, marginTop: 2 }}>
              of {mcResult.trials} simulated trials kept the portfolio funded through age {s.lifeExpectancy}
            </div>
          </Banner>

          <div style={{ fontSize: 12, color: colors.muted, marginBottom: 12 }}>
            Portfolio value range across all trials (10th–90th percentile)
          </div>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={mcChart} margin={{ top: 18, right: 5, bottom: 0, left: 0 }}>
              <defs>
                <linearGradient id="mcBand" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={colors.accent2} stopOpacity={0.25} />
                  <stop offset="95%" stopColor={colors.accent2} stopOpacity={0.02} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" />
              <XAxis dataKey="age" tick={{ fill: colors.muted, fontSize: 11 }} tickLine={false} />
              <YAxis tick={{ fill: colors.muted, fontSize: 10 }} tickFormatter={formatShort} tickLine={false} axisLine={false} width={55} />
              <Tooltip content={<ChartTooltip />} />
              <ReferenceLine
                x={s.retirementAge}
                stroke={colors.warn}
                strokeDasharray="4 3"
                label={{ value: "Retire", fill: colors.warn, fontSize: 10, position: "top" }}
              />
              <ReferenceLine y={0} stroke={colors.danger} strokeWidth={1} />
              <Area type="monotone" dataKey="90th %ile" stroke="none" fill="url(#mcBand)" stackId="band" />
              <Area type="monotone" dataKey="75th %ile" stroke="none" fill={colors.accent2} fillOpacity={0.08} stackId="band2" />
              <Line type="monotone" dataKey="Median" stroke={colors.accent} strokeWidth={2.5} dot={false} />
              <Line type="monotone" dataKey="25th %ile" stroke={colors.warn} strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
              <Line type="monotone" dataKey="10th %ile" stroke={colors.danger} strokeWidth={1.5} strokeDasharray="4 3" dot={false} />
              <Legend wrapperStyle={{ fontSize: 11, color: colors.muted, paddingTop: 8 }} />
            </AreaChart>
          </ResponsiveContainer>

          <CardRow style={{ marginTop: 16, flexWrap: "nowrap" }}>
            <StatCard label="Worst Case (10th)" value={formatShort(Math.max(0, mcResult.worstCase))} sub={`at age ${s.lifeExpectancy}`} color={colors.danger} small />
            <StatCard label="Median" value={formatShort(Math.max(0, mcResult.medianEnding))} sub={`at age ${s.lifeExpectancy}`} color={colors.accent} small />
            <StatCard label="Best Case (90th)" value={formatShort(mcResult.bestCase)} sub={`at age ${s.lifeExpectancy}`} color={colors.accent2} small />
          </CardRow>

          <InfoBox>
            Each trial runs the full projection — taxes, RMDs, withdrawal order and HSA included — with only the yearly market
            return changed. The Results tab shows the single projection at your average growth rate.
          </InfoBox>
        </>
      )}

      {!mcResult && !running && (
        <div style={{ textAlign: "center", padding: "40px 20px", color: colors.muted, fontSize: 13 }}>
          Run the simulation to see a range of outcomes accounting for market volatility and bad-market years.
        </div>
      )}
    </div>
  );
}
