import {
  Area,
  AreaChart,
  Bar,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { colors, accountColors } from "../theme.js";
import { formatShort } from "../lib/format.js";
import { CardRow, ChartTooltip, StatCard } from "../components/Cards.jsx";
import { ChoiceButtons } from "../components/Controls.jsx";
import { InfoBox } from "../components/Text.jsx";

// Settings shared by every chart
const margin = { top: 18, right: 5, bottom: 0, left: 0 };
const grid = <CartesianGrid stroke={colors.grid} strokeDasharray="3 3" />;
const xAxis = <XAxis dataKey="age" tick={{ fill: colors.muted, fontSize: 11 }} tickLine={false} />;
const moneyAxis = (props = {}) => (
  <YAxis tick={{ fill: colors.muted, fontSize: 10 }} tickFormatter={formatShort} tickLine={false} axisLine={false} width={55} {...props} />
);
const rightMoneyAxis = moneyAxis({ yAxisId: "right", orientation: "right", width: 50 });
const tooltip = <Tooltip content={<ChartTooltip />} />;
const legend = <Legend wrapperStyle={{ fontSize: 11, color: colors.muted, paddingTop: 8 }} />;
const retireLine = (age, extra = {}) => (
  <ReferenceLine x={age} stroke={colors.warn} strokeDasharray="4 3" label={{ value: "Retire", fill: colors.warn, fontSize: 10, position: "top" }} {...extra} />
);

/** Top-to-bottom fade used under area lines. */
function Fade({ id, color, from = 0.3, to = 0 }) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="5%" stopColor={color} stopOpacity={from} />
      <stop offset="95%" stopColor={color} stopOpacity={to} />
    </linearGradient>
  );
}

const Caption = ({ children }) => <div style={{ fontSize: 12, color: colors.muted, marginBottom: 12 }}>{children}</div>;

export function ChartTab({ settings: s, result: r, charts, view, setView }) {
  const views = [
    { value: "portfolio", label: "Portfolio" },
    { value: "depletion", label: "Depletion" },
    { value: "accounts", label: "Accounts" },
    { value: "income", label: "Income" },
    ...(s.hsa_enabled ? [{ value: "hsa", label: "HSA" }] : []),
  ];

  return (
    <div>
      <ChoiceButtons label="Chart View" value={view} onChange={setView} options={views} />

      {view === "portfolio" && (
        <div>
          <Caption>
            Total portfolio value from age {s.currentAge} to {s.lifeExpectancy}
          </Caption>
          <ResponsiveContainer width="100%" height={280}>
            <AreaChart data={charts.portfolio} margin={margin}>
              <defs>
                <Fade id="portGrad" color={colors.accent} />
              </defs>
              {grid}
              {xAxis}
              {moneyAxis()}
              {tooltip}
              {retireLine(s.retirementAge)}
              <Area type="monotone" dataKey="Portfolio" stroke={colors.accent} fill="url(#portGrad)" strokeWidth={2} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
          <div
            style={{
              textAlign: "center",
              marginTop: 12,
              padding: "10px",
              background: colors.card,
              borderRadius: 10,
              border: `1px solid ${colors.border}`,
            }}
          >
            <div style={{ fontSize: 11, color: colors.muted }}>Peak Portfolio Value</div>
            <div style={{ fontSize: 20, fontWeight: 700, color: colors.accent, fontFamily: "monospace" }}>
              {formatShort(charts.peakPortfolio.totalPortfolio)}
            </div>
            <div style={{ fontSize: 11, color: colors.muted }}>at age {charts.peakPortfolio.age}</div>
          </div>
        </div>
      )}

      {view === "depletion" && (
        <div>
          <Caption>
            Portfolio balance decrementing through retirement (ages {s.retirementAge}–{s.lifeExpectancy}), after taxes
            {s.applyRMD ? " and RMDs" : ""}
          </Caption>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={charts.depletion.filter((d) => d.age >= s.retirementAge)} margin={margin}>
              <defs>
                <Fade id="depGrad" color={colors.danger} from={0.35} />
              </defs>
              {grid}
              {xAxis}
              {moneyAxis({ yAxisId: "left" })}
              {rightMoneyAxis}
              {tooltip}
              {legend}
              <ReferenceLine yAxisId="left" y={0} stroke={colors.danger} strokeWidth={1} />
              {r.exhaustionYear && (
                <ReferenceLine
                  yAxisId="left"
                  x={r.exhaustionYear.age}
                  stroke={colors.danger}
                  strokeDasharray="4 3"
                  label={{ value: "Depleted", fill: colors.danger, fontSize: 10, position: "top" }}
                />
              )}
              <Area
                yAxisId="left"
                type="monotone"
                dataKey="Portfolio Balance"
                stroke={r.portfolioSurvives ? colors.accent : colors.danger}
                fill="url(#depGrad)"
                strokeWidth={2.5}
                dot={false}
              />
              {s.applyRMD && <Bar yAxisId="right" dataKey="RMD" fill={accountColors.rmd} opacity={0.55} radius={[3, 3, 0, 0]} />}
            </ComposedChart>
          </ResponsiveContainer>
          <CardRow style={{ marginTop: 12, flexWrap: "nowrap" }}>
            <StatCard
              label="Ending Balance"
              value={formatShort(charts.endingBalance)}
              sub={`at age ${s.lifeExpectancy}`}
              color={r.portfolioSurvives ? colors.accent : colors.danger}
              small
            />
            <StatCard
              label={r.exhaustionYear ? "Depletes At" : "Status"}
              value={r.exhaustionYear ? `Age ${r.exhaustionYear.age}` : "Never depletes"}
              sub={r.exhaustionYear ? "Funds run out" : "Lasts full lifespan"}
              color={r.exhaustionYear ? colors.danger : colors.accent}
              small
            />
          </CardRow>
        </div>
      )}

      {view === "accounts" && (
        <div>
          <Caption>
            Individual account balances year by year
            {r.brokerage_startedAt && ` — Brokerage holds RMD money you didn't need to spend (from age ${r.brokerage_startedAt})`}
            {s.hsa_enabled &&
              " — Total reflects 401(k)/IRA/Roth only; HSA is shown separately since it funds healthcare, not general income"}
          </Caption>
          <ResponsiveContainer width="100%" height={280}>
            <LineChart data={charts.accounts} margin={margin}>
              {grid}
              {xAxis}
              {moneyAxis()}
              {tooltip}
              {retireLine(s.retirementAge)}
              {legend}
              <Line type="monotone" dataKey="401(k)" stroke={accountColors.k401} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="IRA" stroke={accountColors.ira} strokeWidth={2} dot={false} />
              <Line type="monotone" dataKey="Roth IRA" stroke={accountColors.roth} strokeWidth={2} dot={false} />
              {r.brokerage_startedAt && <Line type="monotone" dataKey="Brokerage" stroke={accountColors.brokerage} strokeWidth={2} dot={false} />}
              {s.hsa_enabled && <Line type="monotone" dataKey="HSA" stroke={accountColors.hsa} strokeWidth={2} dot={false} strokeDasharray="3 2" />}
              <Line type="monotone" dataKey="Total" stroke={colors.accent} strokeWidth={2.5} dot={false} strokeDasharray="6 2" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {view === "income" && <IncomeChart s={s} data={charts.income} showBrokerage={Boolean(r.brokerage_startedAt)} />}

      {view === "hsa" && s.hsa_enabled && (
        <div>
          <Caption>HSA balance vs. annual healthcare costs (premiums + out-of-pocket), inflated at {s.medicalInflation}%/yr</Caption>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={charts.hsa} margin={margin}>
              <defs>
                <Fade id="hsaGrad" color={accountColors.hsa} from={0.35} />
              </defs>
              {grid}
              {xAxis}
              {moneyAxis({ yAxisId: "left" })}
              {rightMoneyAxis}
              {tooltip}
              {legend}
              {retireLine(s.retirementAge, { yAxisId: "left" })}
              <ReferenceLine
                yAxisId="left"
                x={s.medicareStartAge}
                stroke={accountColors.hsa}
                strokeDasharray="4 3"
                label={{ value: "Medicare", fill: accountColors.hsa, fontSize: 10, position: "top" }}
              />
              <Area yAxisId="left" type="monotone" dataKey="HSA Balance" stroke={accountColors.hsa} fill="url(#hsaGrad)" strokeWidth={2.5} dot={false} />
              <Bar yAxisId="right" dataKey="Health Cost" fill={colors.danger} opacity={0.5} radius={[3, 3, 0, 0]} />
            </ComposedChart>
          </ResponsiveContainer>
          <CardRow style={{ marginTop: 16, flexWrap: "nowrap" }}>
            <StatCard label="HSA Peak" value={formatShort(charts.hsaPeak.hsa ?? 0)} sub="highest balance" color={accountColors.hsa} small />
            <StatCard
              label={r.hsa_depletedAt ? "HSA Depletes At" : "HSA Status"}
              value={r.hsa_depletedAt ? `Age ${r.hsa_depletedAt}` : "Never depletes"}
              sub={r.hsa_depletedAt ? "Costs shift to portfolio" : "Covers healthcare lifelong"}
              color={r.hsa_depletedAt ? colors.danger : accountColors.hsa}
              small
            />
          </CardRow>
          <InfoBox>
            Once you reach Medicare eligibility (age {s.medicareStartAge}), premiums switch from the pre-Medicare estimate to the
            Medicare-era estimate (Part B/D + Medigap or Advantage). If the HSA runs dry, remaining health costs are paid from
            your regular withdrawal sequence and taxed accordingly.
          </InfoBox>
        </div>
      )}
    </div>
  );
}

const INCOME_SERIES = [
  { key: "Social Security", grad: "ssGrad", color: accountColors.socialSecurity },
  { key: "Pension", grad: "penGrad", color: accountColors.pension },
  { key: "401(k) Draw", grad: "k401Grad", color: accountColors.k401 },
  { key: "IRA Draw", grad: "iraGrad", color: accountColors.ira },
  { key: "Roth Draw", grad: "rothGrad", color: accountColors.roth },
  { key: "Brokerage Draw", grad: "brokGrad", color: accountColors.brokerage },
];

function IncomeChart({ s, data, showBrokerage }) {
  // Only show the brokerage band if RMD money was ever reinvested
  const series = INCOME_SERIES.filter((x) => showBrokerage || x.key !== "Brokerage Draw");
  const legendItems = [
    ...series.map((x) => ({ label: x.key, color: x.color })),
    ...(s.hsa_enabled ? [{ label: "HSA (Medical)", color: accountColors.hsa }] : []),
    { label: "Tax Paid", color: accountColors.tax },
    { label: "Need (inflation)", color: colors.danger },
  ];

  return (
    <div>
      <Caption>
        Annual income sources during retirement (ages {s.retirementAge}–{s.lifeExpectancy}) — accounts drawn in{" "}
        {s.withdrawalOrder === "proportional" ? "proportional" : "sequenced"} order
      </Caption>
      {data.length > 0 ? (
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={data} margin={margin}>
            <defs>
              {[...series, { grad: "hsaIncGrad", color: accountColors.hsa }].map((x) => (
                <Fade key={x.grad} id={x.grad} color={x.color} from={0.4} />
              ))}
            </defs>
            {grid}
            {xAxis}
            {moneyAxis()}
            {tooltip}
            {legend}
            {series.map((x) => (
              <Area key={x.key} type="monotone" dataKey={x.key} stroke={x.color} fill={`url(#${x.grad})`} strokeWidth={2} dot={false} stackId="income" />
            ))}
            {s.hsa_enabled && (
              <Area type="monotone" dataKey="HSA (Medical)" stroke={accountColors.hsa} fill="url(#hsaIncGrad)" strokeWidth={2} dot={false} stackId="income" />
            )}
            <Line type="monotone" dataKey="Income Need" stroke={colors.danger} strokeWidth={2} dot={false} strokeDasharray="5 3" />
            <Line type="monotone" dataKey="Tax Paid" stroke={accountColors.tax} strokeWidth={1.5} dot={false} strokeDasharray="2 2" />
          </AreaChart>
        </ResponsiveContainer>
      ) : (
        <div style={{ textAlign: "center", padding: 40, color: colors.muted }}>No retirement data yet</div>
      )}
      <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 14 }}>
        {legendItems.map((item) => (
          <div
            key={item.label}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 5,
              background: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: 20,
              padding: "4px 10px",
              fontSize: 11,
            }}
          >
            <div style={{ width: 8, height: 8, borderRadius: "50%", background: item.color }} />
            <span style={{ color: colors.muted }}>{item.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

