import { useMemo } from "react";
import { useApi, nice } from "./api";

export default function Analytics({ stats, reports = [], version }) {
  const waste = useApi("/stats/waste-breakdown", version);
  const max = Math.max(
    1,
    ...(waste.data || []).map((x) => Number(x.count || 0)),
  );
  const statuses = useMemo(
    () => [
      {
        label: "Reported",
        value: stats?.reported_count || 0,
        color: "#bd8a2b",
      },
      {
        label: "In progress",
        value: stats?.in_progress_count || 0,
        color: "#c66b3d",
      },
      { label: "Cleaned", value: stats?.cleaned_count || 0, color: "#4c927d" },
    ],
    [stats],
  );
  const total = statuses.reduce((a, b) => a + b.value, 0) || 1;
  const severity = [
    {
      label: "Low",
      value: reports.filter((r) => r.severity_level === "low").length,
    },
    {
      label: "Medium",
      value: reports.filter((r) => r.severity_level === "medium").length,
    },
    {
      label: "High",
      value: reports.filter((r) => r.severity_level === "high").length,
    },
    {
      label: "Critical",
      value: reports.filter((r) => r.severity_level === "critical").length,
    },
  ];
  return (
    <div className="content-stack">
      <section className="metric-grid three-metrics">
        <Metric
          label="Average severity"
          value={`${stats?.avg_severity ?? 0}/100`}
          note="Across submitted reports"
        />
        <Metric
          label="Average improvement"
          value={`${stats?.avg_improvement_pct ?? 0}%`}
          note="After cleanup interventions"
        />
        <Metric
          label="Total cleanups"
          value={stats?.total_cleanups ?? 0}
          note="Recorded cleanup actions"
        />
      </section>
      <div className="dashboard-grid">
        <section className="panel-card">
          <h2>Waste type distribution</h2>
          <p className="muted">Total detected items by category.</p>
          {waste.error && <p className="error">{waste.error}</p>}
          {(waste.data || []).length === 0 ? (
            <p className="muted">No waste breakdown data yet.</p>
          ) : (
            <div className="bar-list">
              {waste.data.map((w) => (
                <div className="bar-item" key={w.label}>
                  <div className="bar-label">
                    <span>{nice(w.label)}</span>
                    <b>{w.count}</b>
                  </div>
                  <div className="progress-track">
                    <i
                      style={{
                        width: `${(Number(w.count || 0) / max) * 100}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="panel-card">
          <h2>Report status distribution</h2>
          <p className="muted">Current state of all submitted reports.</p>
          <div className="stacked-track">
            {statuses.map((s) => (
              <i
                key={s.label}
                title={`${s.label}: ${s.value}`}
                style={{
                  width: `${(s.value / total) * 100}%`,
                  background: s.color,
                }}
              />
            ))}
          </div>
          <div className="legend-list">
            {statuses.map((s) => (
              <div key={s.label}>
                <span>
                  <i style={{ background: s.color }} />
                  {s.label}
                </span>
                <b>{s.value}</b>
              </div>
            ))}
          </div>
        </section>
      </div>
      <section className="panel-card">
        <h2>Severity distribution</h2>
        <p className="muted">Number of reports in each severity band.</p>
        <div className="severity-chart">
          {severity.map((s) => (
            <div key={s.label}>
              <div className="severity-bar-value">{s.value}</div>
              <div
                className={`severity-column ${s.label.toLowerCase()}`}
                style={{
                  height: `${Math.max(5, (s.value / Math.max(1, ...severity.map((x) => x.value))) * 150)}px`,
                }}
              />
              <small>{s.label}</small>
            </div>
          ))}
        </div>
      </section>
      <p className="notice">
        These charts summarize currently available records. Historical
        time-series trends are not shown because the backend does not yet expose
        a time-bucketed analytics endpoint.
      </p>
    </div>
  );
}
function Metric({ label, value, note }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className="metric-label">{label}</span>
      </div>
      <strong>{value}</strong>
      <small>{note}</small>
    </article>
  );
}
