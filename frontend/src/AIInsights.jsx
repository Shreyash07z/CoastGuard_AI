import { useMemo } from "react";
import { nice } from "./api";

export default function AIInsights({ reports = [], error }) {
  const data = reports || [];
  const breakdown = useMemo(() => {
    const map = {};
    data.forEach((r) =>
      (r.waste_types || []).forEach((w) => {
        const k = w.label || "unknown";
        map[k] = (map[k] || 0) + Number(w.count || 0);
      }),
    );
    return Object.entries(map).sort((a, b) => b[1] - a[1]);
  }, [data]);
  const max = Math.max(1, ...breakdown.map((x) => x[1]));
  const analyzed = data.filter((r) => r.analysis_status === "completed").length;
  const demo = data.filter((r) => r.analysis_status === "mock").length;
  const avgConfidence = data
    .flatMap((r) => r.waste_types || [])
    .filter((w) => Number.isFinite(Number(w.confidence)))
    .map((w) => Number(w.confidence))
    .filter((v) => v > 0);
  const avg = avgConfidence.length
    ? Math.round(
        (avgConfidence.reduce((a, b) => a + b, 0) / avgConfidence.length) * 100,
      )
    : null;
  return (
    <div className="content-stack">
      {error && <p className="error">{error}</p>}
      <section className="metric-grid three-metrics">
        <Metric
          label="Reports analyzed"
          value={data.length}
          note="All submitted reports"
        />
        <Metric
          label="AI completed"
          value={analyzed}
          note="Completed model analysis"
        />
        <Metric
          label="Average confidence"
          value={avg === null ? "—" : `${avg}%`}
          note="Across returned detections"
        />
      </section>
      <div className="dashboard-grid insights-grid">
        <section className="panel-card">
          <div className="panel-heading">
            <div>
              <h2>Detected waste composition</h2>
              <p>Aggregated item counts from report analysis results.</p>
            </div>
            <span className="soft-icon">✳</span>
          </div>
          {breakdown.length === 0 ? (
            <p className="muted">No waste classification data available yet.</p>
          ) : (
            <div className="bar-list">
              {breakdown.map(([label, count]) => (
                <div className="bar-item" key={label}>
                  <div className="bar-label">
                    <span>{nice(label)}</span>
                    <b>{count}</b>
                  </div>
                  <div className="progress-track">
                    <i style={{ width: `${(count / max) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        <section className="panel-card">
          <h2>Analysis status</h2>
          <p className="muted">
            Distinguish real model runs from demo-mode results.
          </p>
          <div className="status-summary">
            <div>
              <span className="status-dot green" />
              <span>Completed AI analysis</span>
              <b>{analyzed}</b>
            </div>
            <div>
              <span className="status-dot amber" />
              <span>Demo / mock analysis</span>
              <b>{demo}</b>
            </div>
            <div>
              <span className="status-dot red" />
              <span>Failed analysis</span>
              <b>{data.filter((r) => r.analysis_status === "failed").length}</b>
            </div>
            <div>
              <span className="status-dot grey" />
              <span>Pending analysis</span>
              <b>
                {data.filter((r) => r.analysis_status === "pending").length}
              </b>
            </div>
          </div>
          <p className="notice">
            Confidence values are shown only when the backend returns them. Mock
            analysis is labelled separately and should not be presented as a
            live model prediction.
          </p>
        </section>
      </div>
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h2>Recent AI detections</h2>
            <p>Latest submitted reports and their model output.</p>
          </div>
          <span className="small-count">{data.length} reports</span>
        </div>
        <div className="table-wrap">
          <table className="data-table">
            <thead>
              <tr>
                <th>Location</th>
                <th>Waste items</th>
                <th>Severity</th>
                <th>Analysis</th>
                <th>Detected classes</th>
              </tr>
            </thead>
            <tbody>
              {data.slice(0, 12).map((r) => (
                <tr key={r.id}>
                  <td>
                    <b>{r.beach_name || "Unspecified location"}</b>
                    <small>{r.reporter_name || "Anonymous"}</small>
                  </td>
                  <td>{r.total_items ?? "—"}</td>
                  <td>
                    <span
                      className={`severity-badge severity-${r.severity_level || "unclassified"}`}
                    >
                      {r.severity_level || "Unknown"}
                    </span>
                  </td>
                  <td>
                    <span
                      className={`status-text ${r.analysis_status === "completed" ? "good" : r.analysis_status === "failed" ? "bad" : ""}`}
                    >
                      {r.analysis_status || "Unknown"}
                    </span>
                  </td>
                  <td>
                    {(r.waste_types || [])
                      .map((w) => `${nice(w.label)} (${w.count})`)
                      .join(", ") || "—"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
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
