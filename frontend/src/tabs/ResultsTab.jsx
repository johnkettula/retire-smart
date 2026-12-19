import { useRef } from "react";
import { colors, accountColors } from "../theme.js";
import { formatShort, formatDollars } from "../lib/format.js";
import { Banner, CardRow, StatCard } from "../components/Cards.jsx";
import { BigButton } from "../components/Controls.jsx";
import { GroupHeading, Note } from "../components/Text.jsx";
import { WITHDRAWAL_STRATEGIES } from "./InputsTab.jsx";
import { SensitivitySection } from "../components/Sensitivity.jsx";

const block = { marginBottom: 20 };
const smallNote = { fontSize: 11, color: colors.muted, lineHeight: 1.5, paddingLeft: 4 };

export function ResultsTab({ settings: s, result: r, sensitivity, onPrintReport, onExport, onImportFile }) {
  const fileInput = useRef(null);
  const strategy = WITHDRAWAL_STRATEGIES.find((w) => w.value === s.withdrawalOrder);

  const depletion = [
    { label: "401(k)", age: r.k401_depletedAt, color: accountColors.k401 },
    { label: "IRA", age: r.ira_depletedAt, color: accountColors.ira },
    { label: "Roth IRA", age: r.roth_depletedAt, color: accountColors.roth },
    ...(r.brokerage_startedAt
      ? [{ label: "Brokerage", age: r.brokerage_depletedAt, color: accountColors.brokerage, note: `started at age ${r.brokerage_startedAt}` }]
      : []),
    ...(s.hsa_enabled ? [{ label: "HSA", age: r.hsa_depletedAt, color: accountColors.hsa }] : []),
  ];

  const guaranteed = [
    { label: "Social Security", value: s.ss_monthly, startAge: s.ss_startAge, color: accountColors.socialSecurity },
    { label: "Pension", value: s.pension_monthly, startAge: s.pension_startAge, color: accountColors.pension },
  ];

  const statusColor = r.portfolioSurvives ? colors.accent : colors.danger;

  return (
    <div>
      {/* Overall status */}
      <Banner color={statusColor}>
        <div style={{ fontSize: 14, fontWeight: 700, marginBottom: 4, color: statusColor }}>
          {r.portfolioSurvives ? `✓ Portfolio Survives to Age ${s.lifeExpectancy}` : "⚠ Portfolio May Be Exhausted"}
        </div>
        <Note style={{ fontSize: 12 }}>
          {r.portfolioSurvives
            ? `Your investments and income sources are projected to cover your retirement through age ${s.lifeExpectancy}, after taxes${
                s.applyRMD ? " and RMDs" : ""
              }.`
            : `Portfolio may be depleted around age ${r.exhaustionYear?.age || "?"}. Consider increasing contributions or adjusting your plan.`}
        </Note>
      </Banner>

      {/* At retirement */}
      <div style={block}>
        <GroupHeading>At Retirement (Age {s.retirementAge})</GroupHeading>
        <CardRow>
          <StatCard label="Total Portfolio" value={formatShort(r.total_portfolio)} sub="All accounts combined" color={colors.accent} />
          <StatCard label="Annual Need" value={formatShort(r.inflatedTarget)} sub={`Inflation-adjusted (${s.inflation}%)`} color={colors.warn} />
        </CardRow>
        <CardRow style={{ marginTop: 8 }}>
          <StatCard label="401(k)" value={formatShort(r.k401_at_retire)} color={accountColors.k401} small />
          <StatCard label="IRA" value={formatShort(r.ira_at_retire)} color={accountColors.ira} small />
          <StatCard label="Roth IRA" value={formatShort(r.roth_at_retire)} color={accountColors.roth} small />
        </CardRow>
      </div>

      {/* Which inputs move the result most */}
      <SensitivitySection sensitivity={sensitivity} lifeExpectancy={s.lifeExpectancy} />

      {/* Taxes & RMDs */}
      <div style={block}>
        <GroupHeading>Taxes & RMDs (Lifetime)</GroupHeading>
        <CardRow>
          <StatCard
            label="Total Tax Paid"
            value={s.applyTaxes ? formatShort(r.totalLifetimeTax) : "Off"}
            sub={s.applyTaxes ? (s.taxMode === "flat" ? `Flat ${s.flatTaxRatePct}% rate` : "2027 brackets") : "Taxes disabled"}
            color={accountColors.tax}
            small
          />
          <StatCard
            label="First RMD Age"
            value={s.applyRMD ? String(r.rmdStartAge) : "Off"}
            sub={s.applyRMD ? "IRS Uniform Lifetime Table" : "RMDs disabled"}
            color={accountColors.rmd}
            small
          />
        </CardRow>
        {s.applyRMD && r.totalRmdReinvested > 0 && (
          <CardRow style={{ marginTop: 8 }}>
            <StatCard
              label="Extra RMD Reinvested"
              value={formatShort(r.totalRmdReinvested)}
              sub={`after tax, into brokerage from age ${r.brokerage_startedAt}`}
              color={accountColors.brokerage}
              small
            />
          </CardRow>
        )}
      </div>

      {/* HSA */}
      {s.hsa_enabled && (
        <div style={block}>
          <GroupHeading>HSA & Healthcare (Lifetime)</GroupHeading>
          <CardRow>
            <StatCard label="HSA at Retirement" value={formatShort(r.hsa_at_retire)} sub={`age ${s.retirementAge}`} color={accountColors.hsa} small />
            <StatCard label="Total Health Costs" value={formatShort(r.totalLifetimeHealthCost)} sub="premiums + out-of-pocket" color={colors.danger} small />
          </CardRow>
          <CardRow style={{ marginTop: 8 }}>
            <StatCard label="Covered by HSA" value={formatShort(r.totalHsaUsed)} sub="tax-free withdrawals" color={accountColors.hsa} small />
            <StatCard label="First-Year Cost" value={formatShort(r.firstYearHealthCost)} sub={`at retirement, age ${s.retirementAge}`} color={colors.warn} small />
          </CardRow>
          {r.hsa_depletedAt && (
            <Note style={{ color: colors.danger, marginTop: 8 }}>
              ⚠ HSA is projected to run out at age {r.hsa_depletedAt} — after that, medical costs are paid from your regular
              retirement accounts (and taxed accordingly if drawn from 401(k)/IRA).
            </Note>
          )}
        </div>
      )}

      {/* Withdrawal strategy */}
      <div style={block}>
        <GroupHeading>Withdrawal Strategy</GroupHeading>
        <div style={{ background: colors.card, border: `1px solid ${colors.border}`, borderRadius: 12, padding: "14px 16px" }}>
          <div style={{ fontSize: 13, fontWeight: 600, color: accountColors.roth, marginBottom: 10 }}>{strategy?.short}</div>
          <Note style={{ marginBottom: 8 }}>
            RMD money you don't need to spend goes into a taxable brokerage account, which is used first in later years.
          </Note>
          {depletion.map((d) => (
            <div key={d.label} style={{ display: "flex", justifyContent: "space-between", padding: "5px 0", fontSize: 12 }}>
              <span style={{ color: d.color, fontWeight: 600 }}>{d.label}</span>
              <span style={{ color: colors.muted, fontFamily: "monospace" }}>
                {d.age ? `depleted at age ${d.age}` : d.note ? `${d.note}, not depleted` : "not depleted"}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Guaranteed income */}
      <div style={block}>
        <GroupHeading>Guaranteed Monthly Income</GroupHeading>
        {guaranteed.map((g) => (
          <div
            key={g.label}
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              background: colors.card,
              border: `1px solid ${colors.border}`,
              borderRadius: 10,
              padding: "12px 14px",
              marginBottom: 6,
            }}
          >
            <div>
              <div style={{ fontSize: 13, fontWeight: 600, color: g.color }}>{g.label}</div>
              <div style={{ fontSize: 11, color: colors.muted }}>Starting age {g.startAge}</div>
            </div>
            <div style={{ fontFamily: "monospace", fontSize: 15, fontWeight: 700 }}>
              {formatDollars(g.value)}
              <span style={{ fontSize: 11, color: colors.muted }}>/mo</span>
            </div>
          </div>
        ))}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            background: `${colors.accent2}15`,
            border: `1px solid ${colors.accent2}30`,
            borderRadius: 10,
            padding: "10px 14px",
            marginTop: 8,
          }}
        >
          <span style={{ fontSize: 12, color: colors.accent2, fontWeight: 600 }}>Total Guaranteed (at SS start)</span>
          <span style={{ fontFamily: "monospace", fontSize: 14, fontWeight: 700, color: colors.accent2 }}>
            {formatDollars(s.ss_monthly + s.pension_monthly)}/mo
          </span>
        </div>
      </div>

      {/* Contributions */}
      <div>
        <GroupHeading>Current Annual Contributions</GroupHeading>
        <CardRow>
          <StatCard label="Monthly Total" value={formatDollars(s.k401_monthly + s.ira_monthly + s.roth_monthly)} sub="401(k)/IRA/Roth" color={colors.accent} small />
          <StatCard label="Annual Total" value={formatShort(r.annualContrib)} sub="Pre-tax + Roth" color={colors.accent2} small />
        </CardRow>
        {s.hsa_enabled && (
          <div style={{ marginTop: 8 }}>
            <StatCard
              label="HSA Monthly"
              value={formatDollars(s.hsa_monthly)}
              sub={`${formatShort(s.hsa_monthly * 12)}/yr · tax-free for medical`}
              color={accountColors.hsa}
              small
            />
          </div>
        )}
      </div>

      {/* Export & backup */}
      <div style={{ marginTop: 24 }}>
        <GroupHeading style={{ marginBottom: 12 }}>Export & Backup</GroupHeading>
        <BigButton icon="📄" color={colors.accent} onClick={onPrintReport}>
          Save PDF Report
        </BigButton>
        <div style={{ ...smallNote, marginBottom: 16 }}>
          Opens the print dialog. On iPhone: tap <strong style={{ color: colors.text }}>Print → Save to Files</strong> to save a PDF to
          iCloud Drive.
        </div>
        <BigButton icon="💾" color={colors.accent2} onClick={onExport}>
          Export Settings (JSON)
        </BigButton>
        <div style={{ ...smallNote, marginBottom: 16 }}>
          Downloads your current inputs as a JSON file. Save to iCloud Files as a backup, or load it on another device.
        </div>
        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          style={{ display: "none" }}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) onImportFile(file);
            e.target.value = "";
          }}
        />
        <BigButton icon="📂" onClick={() => fileInput.current?.click()}>
          Import Settings (JSON)
        </BigButton>
        <div style={smallNote}>Load a previously exported settings file. All current inputs will be replaced.</div>
      </div>
    </div>
  );
}
