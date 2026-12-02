import { useMemo, useState } from "react";
import { colors } from "./theme.js";
import { formatShort } from "./lib/format.js";
import { toProjectionInputs } from "./lib/defaults.js";
import { projectRetirement } from "./lib/projection.js";
import { runMonteCarlo } from "./lib/monteCarlo.js";
import { runSensitivity } from "./lib/sensitivity.js";
import { buildChartData, buildMonteCarloChartData } from "./lib/chartData.js";
import { printReport } from "./lib/report.js";
import { exportSettingsFile, readSettingsFile } from "./lib/settingsFile.js";
import { useSettings } from "./hooks/useSettings.js";
import { useDebouncedValue } from "./hooks/useDebouncedValue.js";
import { InputsTab } from "./tabs/InputsTab.jsx";
import { ResultsTab } from "./tabs/ResultsTab.jsx";
import { ChartTab } from "./tabs/ChartTab.jsx";
import { MonteCarloTab } from "./tabs/MonteCarloTab.jsx";

const TABS = { inputs: "Inputs", results: "Results", chart: "Chart", montecarlo: "Monte Carlo" };
const SAVE_LABELS = { saving: "saving…", saved: "saved", error: "save failed", idle: "" };

export default function App() {
  const { settings, update, updateMany, resetToDefaults, clearSaved, saveStatus } = useSettings();
  const [tab, setTab] = useState("inputs");
  const [chartView, setChartView] = useState("portfolio");
  const [mcResult, setMcResult] = useState(null);
  const [mcRunning, setMcRunning] = useState(false);

  // Recalculate 0.3s after typing stops, so the app stays smooth while you type
  const projectionInputs = useMemo(() => toProjectionInputs(settings), [settings]);
  const settledInputs = useDebouncedValue(projectionInputs, 300);
  const result = useMemo(() => projectRetirement(settledInputs), [settledInputs]);
  const charts = useMemo(
    () => buildChartData(result, settings.hsa_enabled, settings.currentAge),
    [result, settings.hsa_enabled, settings.currentAge]
  );
  const mcChart = useMemo(() => buildMonteCarloChartData(mcResult), [mcResult]);
  const sensitivity = useMemo(() => runSensitivity(settledInputs), [settledInputs]);

  function runSimulation() {
    setMcRunning(true);
    // Small delay so the "Running…" label shows before the work starts
    setTimeout(() => {
      const market = {
        badMarketChancePct: settings.badMarketChancePct,
        badMarketSeverityPct: settings.badMarketSeverityPct,
        returnVolatilityPct: settings.returnVolatilityPct,
      };
      setMcResult(runMonteCarlo(projectionInputs, market, settings.mcTrials));
      setMcRunning(false);
    }, 50);
  }

  async function importFile(file) {
    try {
      const values = await readSettingsFile(file);
      updateMany(values);
      alert(`✓ Loaded ${Object.keys(values).length} settings successfully.`);
    } catch {
      alert("Could not read the settings file. Make sure it's a valid RetireSmart JSON export.");
    }
  }

  const onTrack = result.portfolioSurvives;

  return (
    <div
      style={{
        background: colors.bg,
        minHeight: "100vh",
        color: colors.text,
        maxWidth: 430,
        margin: "0 auto",
        fontFamily: "'Inter', 'SF Pro Display', system-ui, sans-serif",
        position: "relative",
      }}
    >
      {/* Header with status and tabs */}
      <div
        style={{
          padding: "24px 20px 16px",
          borderBottom: `1px solid ${colors.border}`,
          background: `linear-gradient(180deg, ${colors.panel} 0%, ${colors.bg} 100%)`,
          position: "sticky",
          top: 0,
          zIndex: 10,
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 16 }}>
          <div
            style={{
              width: 36,
              height: 36,
              borderRadius: 10,
              background: `${colors.accent}22`,
              border: `1px solid ${colors.accent}44`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
            }}
          >
            📈
          </div>
          <div>
            <div style={{ fontSize: 17, fontWeight: 700, letterSpacing: "-0.02em" }}>RetireSmart</div>
            <div style={{ fontSize: 11, color: colors.muted, display: "flex", alignItems: "center", gap: 5 }}>
              Retirement Planning Calculator
              {saveStatus !== "idle" && (
                <span style={{ color: saveStatus === "error" ? colors.danger : colors.muted, opacity: 0.8 }}>
                  · {SAVE_LABELS[saveStatus]}
                </span>
              )}
            </div>
          </div>
          <StatusPill onTrack={onTrack} />
        </div>

        <div style={{ display: "flex", flexWrap: "wrap", gap: 3, background: colors.bg, borderRadius: 10, padding: 4 }}>
          {Object.entries(TABS).map(([key, label]) => (
            <button
              key={key}
              onClick={() => setTab(key)}
              style={{
                flex: "1 1 30%",
                minWidth: 90,
                padding: "8px 6px",
                borderRadius: 7,
                fontSize: 12,
                fontWeight: 600,
                cursor: "pointer",
                border: "none",
                transition: "all 0.15s",
                fontFamily: "inherit",
                whiteSpace: "nowrap",
                background: tab === key ? colors.card : "transparent",
                color: tab === key ? colors.text : colors.muted,
                boxShadow: tab === key ? "0 1px 4px rgba(0,0,0,0.3)" : "none",
              }}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Tab content */}
      <div style={{ padding: "20px 20px 100px", overflowY: "auto" }}>
        {tab === "inputs" && (
          <InputsTab
            settings={settings}
            update={update}
            onResetDefaults={() => {
              resetToDefaults();
              setMcResult(null);
            }}
            onClearSaved={() => {
              clearSaved();
              setMcResult(null);
            }}
          />
        )}
        {tab === "results" && (
          <ResultsTab
            settings={settings}
            result={result}
            sensitivity={sensitivity}
            onPrintReport={() => printReport(settings, result)}
            onExport={() => exportSettingsFile(settings)}
            onImportFile={importFile}
          />
        )}
        {tab === "chart" && <ChartTab settings={settings} result={result} charts={charts} view={chartView} setView={setChartView} />}
        {tab === "montecarlo" && (
          <MonteCarloTab
            settings={settings}
            update={update}
            mcResult={mcResult}
            mcChart={mcChart}
            running={mcRunning}
            onRun={runSimulation}
          />
        )}
      </div>

      {/* Summary bar pinned to the bottom */}
      <div
        style={{
          position: "fixed",
          bottom: 0,
          left: "50%",
          transform: "translateX(-50%)",
          width: "100%",
          maxWidth: 430,
          background: colors.panel,
          borderTop: `1px solid ${colors.border}`,
          padding: "12px 20px 20px",
          display: "flex",
          gap: 10,
        }}
      >
        <BottomStat label={`PORTFOLIO AT ${settings.retirementAge}`} value={formatShort(result.total_portfolio)} color={colors.accent} />
        <Divider />
        <BottomStat label="ANNUAL NEED" value={formatShort(result.inflatedTarget)} color={colors.warn} />
        <Divider />
        <BottomStat label="YRS TO RETIRE" value={result.yearsToRetire} color={colors.accent2} />
      </div>
    </div>
  );
}

function StatusPill({ onTrack }) {
  const color = onTrack ? colors.accent : colors.danger;
  return (
    <div
      style={{
        marginLeft: "auto",
        fontSize: 10,
        color,
        background: `${color}15`,
        padding: "4px 10px",
        borderRadius: 20,
        border: `1px solid ${color}30`,
      }}
    >
      {onTrack ? "✓ ON TRACK" : "⚠ AT RISK"}
    </div>
  );
}

function BottomStat({ label, value, color }) {
  return (
    <div style={{ flex: 1, textAlign: "center" }}>
      <div style={{ fontSize: 10, color: colors.muted, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700, color, fontFamily: "monospace" }}>{value}</div>
    </div>
  );
}

const Divider = () => <div style={{ width: 1, background: colors.border }} />;
