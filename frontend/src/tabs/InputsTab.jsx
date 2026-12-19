import { colors, accountColors } from "../theme.js";
import { Field, FieldRow } from "../components/Field.jsx";
import { ChoiceButtons, SwitchRow } from "../components/Controls.jsx";
import { Section } from "../components/Cards.jsx";
import { Note } from "../components/Text.jsx";
import { MIX_PRESETS, mixAssumptions, mixLabel } from "../lib/investmentMix.js";
import { rmdStartAgeForCurrentAge } from "../lib/rmd.js";

export const WITHDRAWAL_STRATEGIES = [
  {
    value: "smart",
    label: "Smart (401k → IRA → Roth)",
    short: "Smart: 401(k) → IRA → Roth IRA",
    desc: "Drains tax-deferred accounts first, preserves Roth's tax-free growth longest",
  },
  { value: "401k-ira-roth", label: "401(k) → IRA → Roth", short: "401(k) → IRA → Roth IRA", desc: "Fixed order, same sequence as Smart" },
  { value: "roth-first", label: "Roth → IRA → 401(k)", short: "Roth IRA → IRA → 401(k)", desc: "Spends tax-free money first" },
  {
    value: "proportional",
    label: "Proportional",
    short: "Proportional across all accounts",
    desc: "Draws from all three accounts at once, weighted by balance",
  },
];

/** Balance + monthly contribution for one account. */
function AccountSection({ title, color, settings, update, prefix }) {
  return (
    <Section title={title} color={color}>
      <FieldRow>
        <Field
          label="Current Balance"
          value={settings[`${prefix}_balance`]}
          onChange={(v) => update(`${prefix}_balance`, v)}
          min={0}
          step={1000}
          prefix="$"
          commas
        />
        <Field
          label="Monthly Contribution"
          value={settings[`${prefix}_monthly`]}
          onChange={(v) => update(`${prefix}_monthly`, v)}
          min={0}
          step={50}
          prefix="$"
          commas
        />
      </FieldRow>
    </Section>
  );
}

const subHeading = { fontSize: 11, color: colors.muted, textTransform: "uppercase", letterSpacing: "0.08em", marginBottom: 10 };

export function InputsTab({ settings: s, update, updateMany, onResetDefaults, onClearSaved }) {
  // Shortcut for a Field bound to one setting
  const bind = (key) => ({ value: s[key], onChange: (v) => update(key, v) });

  // Picking a preset mix fills in growth and volatility
  function pickWorkingMix(mix) {
    if (mix === "custom") return update("workingMix", "custom");
    const { growth, volatility } = mixAssumptions(mix);
    updateMany({ workingMix: mix, investmentGrowth: growth, returnVolatilityPct: volatility });
  }
  function pickRetiredMix(mix) {
    if (mix === "custom" || mix === "same") return update("retiredMix", mix);
    const { growth, volatility } = mixAssumptions(mix);
    updateMany({ retiredMix: mix, retiredGrowth: growth, retiredVolatilityPct: volatility });
  }
  // Typing your own growth or volatility turns the mix into "custom"
  const bindCustom = (key, mixKey) => ({
    value: s[key],
    onChange: (v) => updateMany({ [key]: v, [mixKey]: "custom" }),
  });

  const presetOptions = MIX_PRESETS.map((p) => ({ value: p, label: mixLabel(p) }));

  return (
    <div>
      <Section title="Personal Info">
        <FieldRow>
          <Field label="Current Age" {...bind("currentAge")} min={18} max={100} />
          <Field label="Retirement Age" {...bind("retirementAge")} min={40} max={100} />
          <Field label="Life Expectancy" {...bind("lifeExpectancy")} min={50} max={120} />
          <Field label="Current Salary" {...bind("currentSalary")} min={0} step={1000} prefix="$" commas />
        </FieldRow>
      </Section>

      <Section title="Retirement Income Goal" color={colors.accent2}>
        <ChoiceButtons
          label="Income Mode"
          {...bind("retirementIncomeMode")}
          options={[
            { value: "pct", label: "% of Salary" },
            { value: "amt", label: "Fixed Amount" },
          ]}
        />
        {s.retirementIncomeMode === "pct" ? (
          <Field label="% of Current Salary" {...bind("retirementIncomePct")} min={1} max={200} suffix="%" />
        ) : (
          <Field label="Annual Amount" {...bind("retirementIncomeAmt")} min={0} step={1000} prefix="$" commas />
        )}
      </Section>

      <Section title="Economic Assumptions" color={colors.warn}>
        <Field label="Inflation Rate" {...bind("inflation")} min={0} max={20} step={0.1} suffix="%" />
      </Section>

      <Section title="Investment Mix (Stocks / Bonds)" color={colors.purple}>
        <ChoiceButtons
          label="While Working"
          value={s.workingMix}
          onChange={pickWorkingMix}
          options={[...presetOptions, { value: "custom", label: "Custom" }]}
        />
        <FieldRow>
          <Field label="Investment Growth" {...bindCustom("investmentGrowth", "workingMix")} min={0} max={30} step={0.1} suffix="%" />
          <Field label="Volatility" {...bindCustom("returnVolatilityPct", "workingMix")} min={0} max={40} step={0.1} suffix="%" />
        </FieldRow>

        <ChoiceButtons
          label="In Retirement"
          value={s.retiredMix}
          onChange={pickRetiredMix}
          options={[{ value: "same", label: "Same" }, ...presetOptions, { value: "custom", label: "Custom" }]}
        />
        {s.retiredMix !== "same" && (
          <FieldRow>
            <Field label="Retirement Growth" {...bindCustom("retiredGrowth", "retiredMix")} min={0} max={30} step={0.1} suffix="%" />
            <Field label="Retirement Volatility" {...bindCustom("retiredVolatilityPct", "retiredMix")} min={0} max={40} step={0.1} suffix="%" />
          </FieldRow>
        )}
        <Note>
          Growth is the yearly return you'd expect to compound at; volatility is how much a typical year swings around it.
          Presets assume stocks grow about 10%/yr (±18%) and bonds about 5%/yr (±7%), based on long-run history. Many people
          shift toward bonds in retirement to soften big drops while they're withdrawing.
        </Note>
      </Section>

      <AccountSection title="401(k)" color={accountColors.k401} settings={s} update={update} prefix="k401" />
      <AccountSection title="Traditional IRA" color={accountColors.ira} settings={s} update={update} prefix="ira" />
      <AccountSection title="Roth IRA" color={accountColors.roth} settings={s} update={update} prefix="roth" />

      <Section title="Pension" color={accountColors.pension}>
        <FieldRow>
          <Field label="Monthly Benefit" {...bind("pension_monthly")} min={0} step={100} prefix="$" commas />
          <Field label="Start Age" {...bind("pension_startAge")} min={50} max={80} />
        </FieldRow>
      </Section>

      <Section title="Social Security" color={accountColors.socialSecurity}>
        <FieldRow>
          <Field label="Monthly Benefit" {...bind("ss_monthly")} min={0} step={100} prefix="$" commas />
          <Field label="Start Age" {...bind("ss_startAge")} min={62} max={70} />
        </FieldRow>
      </Section>

      <Section title="HSA & Healthcare Costs" color={accountColors.hsa}>
        <SwitchRow
          title="Include HSA & health costs"
          description="Adds an invested HSA bucket that pays for insurance & medical costs tax-free"
          on={s.hsa_enabled}
          onToggle={(v) => update("hsa_enabled", v)}
          style={{ marginBottom: 14 }}
        />
        {s.hsa_enabled && (
          <>
            <FieldRow>
              <Field label="Current HSA Balance" {...bind("hsa_balance")} min={0} step={500} prefix="$" commas />
              <Field label="Monthly Contribution" {...bind("hsa_monthly")} min={0} step={25} prefix="$" commas />
            </FieldRow>
            <Note style={{ marginBottom: 14 }}>
              The HSA invests and grows at the same rate as your other accounts. Withdrawals for qualified medical expenses —
              including premiums — are 100% tax-free, at any age.
            </Note>
            <div style={{ ...subHeading, marginTop: 4 }}>Health Insurance Premiums</div>
            <FieldRow>
              <Field label="Pre-Medicare Premium" {...bind("preMedicarePremiumMonthly")} min={0} step={50} prefix="$" suffix="/mo" commas />
              <Field label="Medicare Start Age" {...bind("medicareStartAge")} min={62} max={70} />
            </FieldRow>
            <Field
              label="Medicare-Era Premium (Part B/D + Medigap)"
              {...bind("medicarePremiumMonthly")}
              min={0}
              step={25}
              prefix="$"
              suffix="/mo"
              commas
            />
            <div style={{ ...subHeading, marginTop: 16 }}>Out-of-Pocket Costs</div>
            <Field
              label="Annual Out-of-Pocket (deductibles, copays, dental, vision, hearing)"
              {...bind("outOfPocketAnnual")}
              min={0}
              step={250}
              prefix="$"
              commas
            />
            <Field label="Medical Cost Inflation" {...bind("medicalInflation")} min={0} max={15} step={0.1} suffix="%" />
            <Note style={{ marginTop: -6 }}>
              Medical costs typically rise faster than general inflation — historically around 5–6% per year vs. 2–3% for the
              broader economy.
            </Note>
          </>
        )}
      </Section>

      <Section title="Withdrawal Strategy" color={accountColors.roth}>
        <Note style={{ marginBottom: 10 }}>
          Order in which accounts are drained to cover the income gap left after Social Security and pension each year.
        </Note>
        <div style={{ display: "flex", flexDirection: "column", gap: 6 }}>
          {WITHDRAWAL_STRATEGIES.map((option) => {
            const selected = s.withdrawalOrder === option.value;
            return (
              <button
                key={option.value}
                onClick={() => update("withdrawalOrder", option.value)}
                style={{
                  textAlign: "left",
                  padding: "10px 12px",
                  borderRadius: 9,
                  cursor: "pointer",
                  border: `1px solid ${selected ? colors.accent : colors.border}`,
                  background: selected ? `${colors.accent}15` : colors.bg,
                  fontFamily: "inherit",
                }}
              >
                <div style={{ fontSize: 13, fontWeight: 600, color: selected ? colors.accent : colors.text }}>{option.label}</div>
                <div style={{ fontSize: 11, color: colors.muted, marginTop: 2 }}>{option.desc}</div>
              </button>
            );
          })}
        </div>
      </Section>

      <Section title="Taxes & RMDs" color={accountColors.tax}>
        <SwitchRow
          title="Apply taxes to withdrawals"
          description="401(k)/IRA draws are taxed as ordinary income; Roth is tax-free"
          on={s.applyTaxes}
          onToggle={(v) => update("applyTaxes", v)}
          style={{ marginBottom: 12 }}
        />
        {s.applyTaxes && (
          <>
            <ChoiceButtons
              label="Tax Calculation"
              {...bind("taxMode")}
              options={[
                { value: "bracket", label: "2027 Brackets" },
                { value: "flat", label: "Flat Rate" },
              ]}
            />
            {s.taxMode === "flat" && <Field label="Flat Tax Rate" {...bind("flatTaxRatePct")} min={0} max={50} step={1} suffix="%" />}
            {s.taxMode === "bracket" && (
              <Note style={{ marginTop: -6 }}>
                Uses simplified 2027 single-filer ordinary income brackets (10%–37%) with the standard deduction applied to
                pension, taxable Social Security, and 401(k)/IRA withdrawals.
              </Note>
            )}
          </>
        )}
        <SwitchRow
          title="Apply RMDs"
          description={`Forces minimum withdrawals from 401(k)/IRA starting at age ${rmdStartAgeForCurrentAge(s.currentAge)} (73 if born 1951–1959, 75 if born 1960 or later)`}
          on={s.applyRMD}
          onToggle={(v) => update("applyRMD", v)}
          style={{ marginTop: 16 }}
        />
      </Section>

      <Section title="Market Volatility (Monte Carlo)" color={accountColors.rmd}>
        <Note style={{ marginBottom: 10 }}>
          These settings drive the Monte Carlo simulation tab — they don't affect the deterministic Results and Chart tabs.
        </Note>
        <FieldRow>
          <Field label="Extra Downturn Chance" {...bind("badMarketChancePct")} min={0} max={100} step={1} suffix="%" />
          <Field label="Extra Downturn Size" {...bind("badMarketSeverityPct")} min={0} max={80} step={1} suffix="%" />
        </FieldRow>
        <Note>
          Each simulated year’s return is drawn at random from a bell curve using the growth and volatility from your
          investment mix ({s.returnVolatilityPct}% volatility means about 2 in 3 years land within ±{s.returnVolatilityPct}{" "}
          points of average). The average is set slightly above your growth rate so that a typical trial still compounds at
          your growth rate, since ups and downs pull compounding below the average year.
          {s.badMarketChancePct > 0 &&
            ` On top of that, each year has a ${s.badMarketChancePct}% chance of an extra ${s.badMarketSeverityPct}-point downturn. The bell curve already includes crash years, so this extra setting makes results more pessimistic than history.`}
        </Note>
      </Section>

      <Section title="Saved Settings" color={colors.muted}>
        <Note style={{ marginBottom: 14 }}>
          Every change you make is saved automatically, so your inputs will be here the next time you open this app.
        </Note>
        <div style={{ display: "flex", gap: 8 }}>
          <button onClick={onResetDefaults} style={smallButton(colors.border, colors.card, colors.text)}>
            Reset to Defaults
          </button>
          <button onClick={onClearSaved} style={smallButton(`${colors.danger}40`, `${colors.danger}10`, colors.danger)}>
            Clear Saved Data
          </button>
        </div>
      </Section>
    </div>
  );
}

function smallButton(border, background, color) {
  return {
    flex: 1,
    padding: "11px",
    borderRadius: 9,
    cursor: "pointer",
    fontFamily: "inherit",
    border: `1px solid ${border}`,
    background,
    color,
    fontSize: 13,
    fontWeight: 600,
  };
}
