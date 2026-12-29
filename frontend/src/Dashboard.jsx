import { level, COLORS } from "./api";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  ZoomControl,
} from "react-leaflet";

export default function Dashboard({
  hotspots = [],
  stats,
  reports = [],
  onOpen,
  onNavigate,
  prioritiesOnly = false,
}) {
  const all = hotspots || [];
  const reportList = reports ?? [];
  const ranked = [...all].sort(
    (a, b) => Number(b.priority_score || 0) - Number(a.priority_score || 0),
  );
  const top = ranked.find((h) => h.status !== "resolved");
  const rows = prioritiesOnly ? ranked : ranked.slice(0, 5);
  const metric = [
    [
      "Total reports",
      stats?.total_reports ?? reportList.length,
      "Community submissions",
      "▤",
    ],
    [
      "Active hotspots",
      stats?.active_hotspots ??
        all.filter((h) => h.status !== "resolved").length,
      "Locations needing attention",
      "⌖",
    ],
    [
      "Critical zones",
      all.filter(
        (h) =>
          h.status !== "resolved" &&
          level(Number(h.avg_severity || 0)) === "critical",
      ).length,
      "Highest severity locations",
      "!",
    ],
    [
      "Completed cleanups",
      stats?.total_cleanups ?? "—",
      "Recorded interventions",
      "✓",
    ],
  ];
  return (
    <div className="content-stack">
      <section className="metric-grid">
        {metric.map(([label, value, note, icon], i) => (
          <article
            className={`metric-card ${i === 2 ? "critical" : i === 3 ? "success" : ""}`}
            key={label}
          >
            <div className="metric-top">
              <span className="metric-icon">{icon}</span>
              <span className="metric-label">{label}</span>
            </div>
            <strong>{value}</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>
      {!prioritiesOnly && (
        <div className="dashboard-feature-grid">
          <section className="panel-card dashboard-map-card">
            <div className="panel-heading">
              <div>
                <h2>Goa coastal hotspot map</h2>
                <p>Live locations reported across the coastline</p>
              </div>
              <button className="text-button" onClick={() => onNavigate("map")}>
                Explore map →
              </button>
            </div>
            <div className="dashboard-map-wrap">
              <MapContainer
                center={[15.45, 73.85]}
                zoom={9}
                zoomControl={false}
                scrollWheelZoom={false}
                dragging={true}
                className="dashboard-map"
              >
                <ZoomControl position="bottomright" />
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution="© OpenStreetMap contributors"
                />
                {all
                  .filter(
                    (h) =>
                      h.center_lat !== null &&
                      h.center_lat !== undefined &&
                      h.center_lng !== null &&
                      h.center_lng !== undefined &&
                      h.center_lat !== "" &&
                      h.center_lng !== "" &&
                      Number.isFinite(Number(h.center_lat)) &&
                      Number.isFinite(Number(h.center_lng)),
                  )
                  .map((h) => {
                    const severity =
                      h.status === "resolved"
                        ? "resolved"
                        : level(Number(h.avg_severity || 0));
                    const color =
                      severity === "resolved" ? "#159b83" : COLORS[severity];
                    return (
                      <CircleMarker
                        key={h.id}
                        center={[Number(h.center_lat), Number(h.center_lng)]}
                        radius={
                          8 + Math.min(Number(h.active_report_count || 0), 5)
                        }
                        pathOptions={{
                          color: "#fff",
                          weight: 2,
                          fillColor: color,
                          fillOpacity: 0.9,
                        }}
                      >
                        <Tooltip>
                          {h.name} · {severity}
                        </Tooltip>
                      </CircleMarker>
                    );
                  })}
              </MapContainer>
              <div className="dashboard-map-legend">
                <span>
                  <i className="critical-dot" /> Critical
                </span>
                <span>
                  <i className="high-dot" /> High
                </span>
                <span>
                  <i className="normal-dot" /> Normal
                </span>
              </div>
            </div>
          </section>
          <div className="dashboard-side-stack">
            <section className="panel-card priority-feature">
              <div className="feature-copy">
                <p className="eyebrow">✦ RECOMMENDED INTERVENTION</p>
                <h2>{top?.name || "No active hotspot"}</h2>
                <p>
                  {top
                    ? `${top.active_report_count} open reports · ${Math.round(top.priority_score)} priority score`
                    : "New reports will appear here."}
                </p>
              </div>
              {top && (
                <button
                  className="primary-button"
                  onClick={() => onOpen(top.id)}
                >
                  Inspect hotspot →
                </button>
              )}
            </section>
            <section className="panel-card cleanup-performance">
              <div className="panel-heading">
                <div>
                  <h2>Cleanup performance</h2>
                  <p>Average reduction in severity after cleanup</p>
                </div>
                <span className="soft-icon">↗</span>
              </div>
              <div className="improvement-value">
                {stats?.avg_improvement_pct ?? 0}
                <small>%</small>
              </div>
              <div className="progress-track">
                <i
                  style={{
                    width: `${Math.max(0, Math.min(100, Number(stats?.avg_improvement_pct || 0)))}%`,
                  }}
                />
              </div>
            </section>
          </div>
        </div>
      )}
      <section className="panel-card">
        <div className="panel-heading">
          <div>
            <h2>
              {prioritiesOnly
                ? "Cleanup priority queue"
                : "Highest-priority beaches"}
            </h2>
            <p>Ranked using the backend priority score.</p>
          </div>
          <span className="small-count">{all.length} locations</span>
        </div>
        {rows.length === 0 ? (
          <p className="muted">No hotspot data available yet.</p>
        ) : (
          <div className="priority-list">
            {rows.map((h, i) => {
              const sev =
                h.status === "resolved"
                  ? "resolved"
                  : level(Number(h.avg_severity || 0));
              return (
                <article className="priority-row" key={h.id}>
                  <span className="rank-number">
                    {String(i + 1).padStart(2, "0")}
                  </span>
                  <div className="priority-name">
                    <b>{h.name}</b>
                    <small>
                      {h.active_report_count} open · {h.report_count} total
                      reports
                    </small>
                  </div>
                  <span className={`severity-badge severity-${sev}`}>
                    {sev}
                  </span>
                  <div className="priority-score">
                    <b>{Math.round(h.priority_score || 0)}</b>
                    <small>/100</small>
                  </div>
                  <button className="text-button" onClick={() => onOpen(h.id)}>
                    View →
                  </button>
                </article>
              );
            })}
          </div>
        )}
      </section>
      {!prioritiesOnly && (
        <div className="quick-actions">
          <button className="quick-action" onClick={() => onNavigate("report")}>
            <span>＋</span>
            <b>Submit a waste report</b>
            <small>Upload a photo for AI analysis</small>
          </button>
          <button
            className="quick-action"
            onClick={() => onNavigate("insights")}
          >
            <span>✳</span>
            <b>Explore AI insights</b>
            <small>Review detected waste categories</small>
          </button>
          <button
            className="quick-action"
            onClick={() => onNavigate("history")}
          >
            <span>↺</span>
            <b>View cleanup history</b>
            <small>Compare before and after</small>
          </button>
        </div>
      )}
    </div>
  );
}
