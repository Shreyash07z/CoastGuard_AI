import { useState } from "react";
import { api, useApi, nice } from "./api";

const severityClass = (value) =>
  `severity-${String(value || "low").toLowerCase()}`;

export default function HotspotPanel({ id, version, onChange }) {
  const { data, error } = useApi(
    `/hotspots/${encodeURIComponent(id)}`,
    version,
  );
  if (error)
    return (
      <aside className="detail-card">
        <p className="error">{error}</p>
      </aside>
    );
  if (!data || !data.hotspot || data.hotspot.id !== id)
    return (
      <aside className="detail-card loading-card">
        Loading hotspot details…
      </aside>
    );
  const { hotspot, reports, cleanups } = data;
  const priority = Number(hotspot.priority_score || 0);
  return (
    <aside className="detail-card">
      <div className="detail-heading">
        <div>
          <p className="eyebrow">SELECTED LOCATION</p>
          <h2>{hotspot.name}</h2>
          <p className="detail-location">Goa, India · Coastal hotspot</p>
        </div>
        <span
          className={`severity-badge ${severityClass(hotspot.status === "resolved" ? "resolved" : hotspot.avg_severity >= 75 ? "critical" : hotspot.avg_severity >= 50 ? "high" : hotspot.avg_severity >= 25 ? "medium" : "low")}`}
        >
          {hotspot.status === "resolved"
            ? "Resolved"
            : `${hotspot.avg_severity} severity`}
        </span>
      </div>
      <div className="priority-box">
        <div>
          <span>Cleanup priority</span>
          <strong>
            {priority}
            <small>/100</small>
          </strong>
        </div>
        <div className="priority-track">
          <i style={{ width: `${Math.max(0, Math.min(100, priority))}%` }} />
        </div>
      </div>
      <div className="detail-stats">
        <div>
          <strong>{hotspot.report_count}</strong>
          <span>Total reports</span>
        </div>
        <div>
          <strong>{hotspot.active_report_count}</strong>
          <span>Open reports</span>
        </div>
      </div>
      <div className="section-heading">
        <h3>Pollution reports</h3>
        <span>{reports.length} records</span>
      </div>
      {reports.length === 0 && (
        <p className="muted">
          No reports have been submitted for this location yet.
        </p>
      )}
      {reports.map((r) => (
        <Report
          key={r.id}
          report={r}
          cleanup={cleanups.find((c) => c.report_id === r.id)}
          onChange={onChange}
        />
      ))}
    </aside>
  );
}

function Report({ report: r, cleanup: c, onChange }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function run(path, options) {
    setBusy(true);
    setError("");
    try {
      await api(`/reports/${r.id}${path}`, options);
      onChange();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }
  function upload(e) {
    e.preventDefault();
    run("/cleanup", { method: "POST", body: new FormData(e.target) });
  }
  const severity = r.severity_level || "unclassified";
  return (
    <article className="report-card">
      <div className="report-topline">
        <span className={`severity-badge ${severityClass(severity)}`}>
          {severity} severity
        </span>
        <span className="report-status">{nice(r.status)}</span>
      </div>
      {c ? (
        <div className="compare">
          <figure>
            <img
              src={c.before_annotated_url || c.before_image_url}
              alt="Beach before cleanup"
            />
            <figcaption>Before cleanup</figcaption>
          </figure>
          <figure>
            <img
              src={c.after_annotated_url || c.after_image_url}
              alt="Beach after cleanup"
            />
            <figcaption>After cleanup</figcaption>
          </figure>
        </div>
      ) : (
        <img
          className="report-image"
          src={r.annotated_image_url || r.image_url}
          alt={r.description || "Reported waste"}
        />
      )}
      <div className="report-meta">
        <strong>{r.total_items ?? "—"} items detected</strong>
        {r.analysis_status === "mock" && <span>Demo analysis</span>}
        {r.analysis_status === "failed" && (
          <span className="text-danger">Analysis failed</span>
        )}
      </div>
      {r.description && <p className="report-description">{r.description}</p>}
      {c && (
        <p className="cleanup-success">
          ✓ {c.improvement_pct}% improvement · {c.volunteer_name}
        </p>
      )}
      {r.status === "reported" && (
        <button
          className="button-secondary full-button"
          disabled={busy}
          onClick={() =>
            run("/status", {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ status: "in_progress" }),
            })
          }
        >
          {busy ? "Updating…" : "Start cleanup"}
        </button>
      )}
      {r.status !== "cleaned" && (
        <form className="cleanup-form" onSubmit={upload}>
          <h4>Record completed cleanup</h4>
          <label>
            After-cleanup photo
            <input
              type="file"
              name="file"
              accept="image/jpeg,image/png,image/webp"
              required
            />
          </label>
          <label>
            Volunteer or team
            <input name="volunteer_name" placeholder="Enter team name" />
          </label>
          <button disabled={busy}>
            {busy ? "Saving…" : "Mark as cleaned"}
          </button>
        </form>
      )}
      {error && <p className="error">{error}</p>}
    </article>
  );
}
