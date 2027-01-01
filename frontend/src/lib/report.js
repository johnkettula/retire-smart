// Builds a printable HTML report and opens the print dialog
// (on iPhone: Print -> Save to Files gives a PDF).

const money = (v) =>
  v >= 1e6 ? "$" + (v / 1e6).toFixed(2) + "M" : v >= 1e3 ? "$" + (v / 1e3).toFixed(0) + "K" : "$" + Math.round(v).toLocaleString();
const plain = (v) => "$" + v.toLocaleString();

const REPORT_CSS = `*{box-sizing:border-box;margin:0;padding:0}body{font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif;font-size:12px;color:#1a1a2e;background:#fff;padding:32px;-webkit-print-color-adjust:exact;print-color-adjust:exact}h1{font-size:24px;color:#00a885;margin-bottom:4px}.subtitle{font-size:12px;color:#666;margin-bottom:24px}h2{font-size:14px;color:#1a1a2e;margin:20px 0 10px;border-bottom:2px solid #00D4AA;padding-bottom:4px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:16px}.grid-3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:16px}.card{background:#f4f8ff;border:1px solid #dce8ff;border-radius:8px;padding:10px 14px}.card-label{font-size:10px;color:#666;text-transform:uppercase;letter-spacing:.06em;margin-bottom:3px}.card-value{font-size:18px;font-weight:700;color:#1a1a2e}.card-sub{font-size:10px;color:#888;margin-top:2px}.status-ok{background:#edfaf5;border-color:#00D4AA}.status-ok .card-value{color:#00a885}.status-bad{background:#fff0f0;border-color:#ef4444}.status-bad .card-value{color:#ef4444}.warn-card{background:#fffbeb;border-color:#f59e0b}.warn-card .card-value{color:#d97706}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}th{background:#00D4AA;color:#fff;padding:6px 8px;text-align:left;font-weight:600;font-size:10px}td{padding:5px 8px;border-bottom:1px solid #eee}tr:nth-child(even) td{background:#f9fbff}.inputs-table td{padding:4px 8px;border-bottom:1px solid #f0f0f0;font-size:11px}.inputs-table td:first-child{color:#666;width:50%}.inputs-table td:last-child{font-weight:600;text-align:right}.disclaimer{margin-top:28px;padding:12px;background:#fafafa;border:1px solid #e0e0e0;border-radius:6px;font-size:10px;color:#888;line-height:1.5}.page-break{page-break-before:always}@media print{body{padding:16px}}`;

const card = (label, value, sub = "", extraClass = "") =>
  `<div class='card ${extraClass}'><div class='card-label'>${label}</div><div class='card-value'>${value}</div>${
    sub ? `<div class='card-sub'>${sub}</div>` : ""
  }</div>`;

const row = (label, value) => `<tr><td>${label}</td><td>${value}</td></tr>`;

/** Picks the first 10 retirement years plus milestone ages for the table. */
function reportRows(result) {
  const retiredYears = result.data.filter((y) => y.isRetired);
  const firstTen = retiredYears.slice(0, 10);
  const shown = new Set(firstTen.map((y) => y.age));
  const milestones = retiredYears.filter((y) => [70, 75, 80, 85, 90, 95, 100].includes(y.age) && !shown.has(y.age));
  return firstTen.concat(milestones).sort((a, b) => a.age - b.age);
}

export function buildReportHtml(settings, result) {
  const s = settings;
  const hsa = s.hsa_enabled;
  const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const taxNote = s.applyTaxes ? (s.taxMode === "flat" ? `Flat ${s.flatTaxRatePct}% rate` : "2027 tax brackets") : "N/A";
  const taxSetting = s.applyTaxes ? (s.taxMode === "flat" ? `Yes (flat ${s.flatTaxRatePct}%)` : "Yes (2027 brackets)") : "No";
  const incomeGoal = s.retirementIncomeMode === "pct" ? `${s.retirementIncomePct}% of salary` : `${plain(s.retirementIncomeAmt)}/yr`;

  const status = result.portfolioSurvives
    ? card("Portfolio Status", "✓ On Track", `Projected to last through age ${s.lifeExpectancy}`, "status-ok")
    : card("Portfolio Status", "⚠ At Risk", `May be depleted around age ${result.exhaustionYear ? result.exhaustionYear.age : "?"}`, "status-bad");

  const hsaSection = hsa
    ? `<h2>HSA &amp; Healthcare</h2><div class="grid-3">${card(
        "Lifetime Health Costs",
        money(result.totalLifetimeHealthCost),
        "Premiums + out-of-pocket"
      )}${card("Covered by HSA (tax-free)", money(result.totalHsaUsed), "", "status-ok")}${card(
        "First-Year Health Cost",
        money(result.firstYearHealthCost),
        `At retirement, age ${s.retirementAge}`,
        "warn-card"
      )}</div>`
    : "";

  const tableRows = reportRows(result)
    .map(
      (y) =>
        `<tr><td>${y.age}</td><td>${money(y.totalPortfolio)}</td><td>${money(y.incomeNeed)}</td><td>${money(
          y.guaranteedIncome
        )}</td><td>${money(y.drawK401 + y.drawIra + y.drawRoth + (y.drawBrokerage || 0))}</td><td>${money(y.taxPaid)}</td><td>${
          y.rmdAmount > 0 ? money(y.rmdAmount) : "—"
        }</td>${hsa ? `<td>${money(y.hsa)}</td><td>${money(y.hsaDraw)}</td>` : ""}</tr>`
    )
    .join("");

  return `<!DOCTYPE html><html lang='en'><head><meta charset='UTF-8'/><meta name='viewport' content='width=device-width,initial-scale=1.0'/><title>RetireSmart Report</title><style>${REPORT_CSS}</style></head><body>
<h1>RetireSmart Retirement Report</h1>
<div class='subtitle'>Generated ${date} &nbsp;&middot;&nbsp; For illustrative purposes only &mdash; not financial advice</div>
<div class='grid'>${status}${card(
    "Annual Need at Retirement",
    money(result.inflatedTarget),
    `Inflation-adjusted at ${s.inflation}%/yr to age ${s.retirementAge}`,
    "warn-card"
  )}</div>
<h2>Portfolio at Retirement (Age ${s.retirementAge})</h2>
<div class='grid-3'>${card("Total Portfolio", money(result.total_portfolio), "All accounts combined")}${card(
    "401(k)",
    money(result.k401_at_retire)
  )}${card("Traditional IRA", money(result.ira_at_retire))}${card("Roth IRA", money(result.roth_at_retire))}${
    hsa ? card("HSA", money(result.hsa_at_retire)) : ""
  }${card("Lifetime Tax Paid", s.applyTaxes ? money(result.totalLifetimeTax) : "N/A", taxNote)}</div>
<h2>Guaranteed Monthly Income</h2>
<div class='grid'>${card("Social Security", `${plain(s.ss_monthly)}/mo`, `Starting age ${s.ss_startAge}`)}${card(
    "Pension",
    `${plain(s.pension_monthly)}/mo`,
    `Starting age ${s.pension_startAge}`
  )}</div>
${hsaSection}
<h2 class='page-break'>Year-by-Year Projection</h2>
<table><thead><tr><th>Age</th><th>Portfolio</th><th>Income Need</th><th>SS + Pension</th><th>Portfolio Draw</th><th>Tax Paid</th><th>RMD</th>${
    hsa ? "<th>HSA Balance</th><th>HSA Draw</th>" : ""
  }</tr></thead><tbody>${tableRows}</tbody></table>
<h2 class='page-break'>Inputs Used</h2>
<div class='grid'><div><table class='inputs-table'>${
    row("Current Age", s.currentAge) +
    row("Retirement Age", s.retirementAge) +
    row("Life Expectancy", s.lifeExpectancy) +
    row("Current Salary", plain(s.currentSalary)) +
    row("Retirement Income", incomeGoal) +
    row("Inflation Rate", `${s.inflation}%`) +
    row("Mix While Working", s.workingMix === "custom" ? "Custom" : `${s.workingMix}/${100 - s.workingMix} stocks/bonds`) +
    row("Investment Growth", `${s.investmentGrowth}% (volatility ${s.returnVolatilityPct}%)`) +
    (s.retiredMix === "same"
      ? row("Mix in Retirement", "Same as working")
      : row("Mix in Retirement", s.retiredMix === "custom" ? "Custom" : `${s.retiredMix}/${100 - s.retiredMix} stocks/bonds`) +
        row("Retirement Growth", `${s.retiredGrowth}% (volatility ${s.retiredVolatilityPct}%)`)) +
    row("Withdrawal Order", s.withdrawalOrder) +
    row("Apply Taxes", taxSetting) +
    row("Apply RMDs", s.applyRMD ? `Yes (from age ${result.rmdStartAge})` : "No")
  }</table></div><div><table class='inputs-table'>${
    row("401(k) Balance", plain(s.k401_balance)) +
    row("401(k) Monthly", `${plain(s.k401_monthly)}/mo`) +
    row("IRA Balance", plain(s.ira_balance)) +
    row("IRA Monthly", `${plain(s.ira_monthly)}/mo`) +
    row("Roth Balance", plain(s.roth_balance)) +
    row("Roth Monthly", `${plain(s.roth_monthly)}/mo`) +
    row("SS Monthly", `${plain(s.ss_monthly)}/mo (age ${s.ss_startAge})`) +
    row("Pension Monthly", `${plain(s.pension_monthly)}/mo (age ${s.pension_startAge})`) +
    (hsa
      ? row("HSA Balance", plain(s.hsa_balance)) +
        row("HSA Monthly", `${plain(s.hsa_monthly)}/mo`) +
        row("Medical Inflation", `${s.medicalInflation}%`)
      : "")
  }</table></div></div>
<div class='disclaimer'><strong>Disclaimer:</strong> This report is for illustrative purposes only and does not constitute financial, tax, or legal advice. Projections are based on simplified assumptions and may differ significantly from actual outcomes. Tax calculations use approximate 2027 single-filer ordinary income brackets with no state tax or itemized deductions. Consult a qualified financial advisor for personalized retirement planning guidance.</div>
</body></html>`;
}

/** Writes the report into a hidden frame and opens the print dialog. */
export function printReport(settings, result) {
  const frame = document.createElement("iframe");
  frame.style.cssText = "position:fixed;top:-9999px;left:-9999px;width:1px;height:1px;border:none;";
  document.body.appendChild(frame);
  frame.contentDocument.open();
  frame.contentDocument.write(buildReportHtml(settings, result));
  frame.contentDocument.close();
  setTimeout(() => {
    frame.contentWindow.focus();
    frame.contentWindow.print();
    setTimeout(() => document.body.contains(frame) && document.body.removeChild(frame), 60000);
  }, 500);
}
