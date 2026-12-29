import { useMemo, useState } from "react";
import {
  MapContainer,
  TileLayer,
  CircleMarker,
  Tooltip,
  ZoomControl,
} from "react-leaflet";
import { useApi, level, COLORS } from "./api";
import Dashboard from "./Dashboard";
import HotspotPanel from "./HotspotPanel";
import ReportForm from "./ReportForm";
import AIInsights from "./AIInsights";
import CleanupHistory from "./CleanupHistory";
import Analytics from "./Analytics";

const NAV = [
  { id: "dashboard", label: "Dashboard", icon: "▦", group: "OVERVIEW" },
  { id: "map", label: "Beach Hotspots", icon: "⌖", group: "OVERVIEW" },
  { id: "insights", label: "AI Insights", icon: "✳", group: "OVERVIEW" },
  { id: "analytics", label: "Analytics", icon: "▥", group: "OVERVIEW" },
  {
    id: "report",
    label: "Report Beach Waste",
    icon: "＋",
    group: "OPERATIONS",
  },
  {
    id: "priorities",
    label: "Beach Cleanup Priorities",
    icon: "☷",
    group: "OPERATIONS",
  },
  { id: "history", label: "Cleanup History", icon: "↺", group: "OPERATIONS" },
];
const FILTERS = ["all", "low", "medium", "high", "critical", "resolved"];

export default function App() {
  const [tab, setTab] = useState("dashboard");
  const [selected, setSelected] = useState(null);
  const [version, setVersion] = useState(0);
  const [filter, setFilter] = useState("all");
  const [query, setQuery] = useState("");
  const [heatmap, setHeatmap] = useState(false);
  const refresh = () => setVersion((v) => v + 1);
  const hotspots = useApi("/hotspots", version);
  const stats = useApi("/stats", version);
  const reports = useApi("/reports", version);
  const open = (id) => {
    setSelected(id);
    setTab("map");
  };
  const visibleHotspots = useMemo(
    () =>
      (hotspots.data || []).filter((h) => {
        const status =
          h.status === "resolved"
            ? "resolved"
            : level(Number(h.avg_severity || 0));
        return (
          (filter === "all" || filter === status) &&
          String(h.name || "")
            .toLowerCase()
            .includes(query.toLowerCase())
        );
      }),
    [hotspots.data, filter, query],
  );

  const pageTitle = NAV.find((item) => item.id === tab)?.label || "Dashboard";
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <button
          className="brand"
          onClick={() => setTab("dashboard")}
          aria-label="CoastGuard AI home"
        >
          <span className="brand-mark">≋</span>
          <span>
            CoastGuard <b>AI</b>
          </span>
        </button>
        <div className="sidebar-caption">COASTAL INTELLIGENCE</div>
        {["OVERVIEW", "OPERATIONS"].map((group) => (
          <div className="nav-group" key={group}>
            <p className="nav-group-title">{group}</p>
            {NAV.filter((item) => item.group === group).map((item) => (
              <button
                key={item.id}
                className={`side-link ${tab === item.id ? "active" : ""}`}
                onClick={() => setTab(item.id)}
                aria-current={tab === item.id ? "page" : undefined}
              >
                <span className="side-icon">{item.icon}</span>
                {item.label}
              </button>
            ))}
          </div>
        ))}
        <div className="sidebar-bottom">
          <span className="status-dot" /> Goa beach watch{" "}
          <small>Cleaner beaches. Healthier oceans.</small>
        </div>
      </aside>

      <main className="main-area">
        <header className="content-topbar">
          <div>
            <span className="breadcrumb">COASTGUARD AI /</span>{" "}
            <b>{pageTitle}</b>
          </div>
          <div className="topbar-right">
            <span className="live-pill">
              <i /> API-connected workspace
            </span>
            <button
              className="refresh-button"
              onClick={refresh}
              title="Refresh data"
            >
              ↻ Refresh
            </button>
          </div>
        </header>
        <div className="page-wrap">
          <section className="welcome-row">
            <div>
              <p className="eyebrow">
                GOA BEACH & COASTAL INTELLIGENCE · ARABIAN SEA
              </p>
              <h1>
                {tab === "dashboard"
                  ? "Goa coastal overview"
                  : tab === "map"
                    ? "Explore Goa beach hotspots"
                    : tab === "report"
                      ? "Help keep Goa’s beaches clean"
                      : tab === "priorities"
                        ? "Prioritize beach cleanups"
                        : tab === "insights"
                          ? "Understand what AI detects"
                          : tab === "history"
                            ? "Measure cleanup impact"
                            : "Environmental performance"}
              </h1>
              <p className="page-subtitle">
                Monitor Goa’s beaches, detect coastal waste and coordinate
                faster cleanups.
              </p>
            </div>
            <div className="date-label">
              LIVE DATA <span>●</span>
            </div>
          </section>

          {tab === "dashboard" && (
            <Dashboard
              version={version}
              hotspots={hotspots.data}
              stats={stats.data}
              reports={reports.data}
              onOpen={open}
              onNavigate={setTab}
            />
          )}
          {tab === "map" && (
            <>
              <div className="map-toolbar">
                <div>
                  <h2>Goa beach pollution map</h2>
                  <p>
                    Select a marker to inspect pollution reports and cleanup
                    activity.
                  </p>
                </div>
                <input
                  className="search-input"
                  aria-label="Search beaches"
                  placeholder="Search Goa beaches…"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
              </div>
              <div className="filter-row" aria-label="Filter hotspots">
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    className={`filter-chip ${filter === f ? "selected" : ""}`}
                    onClick={() => setFilter(f)}
                  >
                    {f === "all"
                      ? "All hotspots"
                      : f[0].toUpperCase() + f.slice(1)}
                  </button>
                ))}
                <button
                  className={`filter-chip heat-toggle ${heatmap ? "selected" : ""}`}
                  onClick={() => setHeatmap((v) => !v)}
                >
                  ◉ {heatmap ? "Intensity view on" : "Intensity view"}
                </button>
                <span className="result-count">
                  {visibleHotspots.length} locations
                </span>
              </div>
              {hotspots.error && <p className="error">{hotspots.error}</p>}
              <div className="map-layout">
                <section className="map-card">
                  <MapContainer
                    center={[15.45, 73.85]}
                    zoom={10}
                    zoomControl={false}
                    className="map"
                  >
                    <ZoomControl position="topleft" />
                    <TileLayer
                      url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                      attribution="© OpenStreetMap contributors"
                    />
                    {visibleHotspots.map((h) => {
                      const resolved = h.status === "resolved";
                      const severity = level(Number(h.avg_severity || 0));
                      const color = resolved ? "#579b9b" : COLORS[severity];
                      const radius = heatmap
                        ? 17 + Math.min(Number(h.avg_severity || 0) / 8, 12)
                        : selected === h.id
                          ? 15
                          : 9 +
                            Math.min(Number(h.active_report_count || 0), 6) * 2;
                      return (
                        <CircleMarker
                          key={h.id}
                          center={[h.center_lat, h.center_lng]}
                          radius={radius}
                          pathOptions={{
                            color,
                            fillColor: color,
                            fillOpacity: heatmap ? 0.28 : 0.76,
                            weight: selected === h.id ? 4 : 2,
                          }}
                          eventHandlers={{ click: () => setSelected(h.id) }}
                        >
                          <Tooltip direction="top">
                            {h.name} · {resolved ? "Resolved" : severity} ·{" "}
                            {h.active_report_count} open reports
                          </Tooltip>
                        </CircleMarker>
                      );
                    })}
                  </MapContainer>
                  <div className="map-footer">
                    <span>Map data © OpenStreetMap contributors</span>
                    <span>{visibleHotspots.length} hotspots shown</span>
                  </div>
                </section>
                <div className="map-side">
                  {selected &&
                  (hotspots.data || []).some((h) => h.id === selected) ? (
                    <HotspotPanel
                      id={selected}
                      version={version}
                      onChange={refresh}
                    />
                  ) : (
                    <section className="empty-panel">
                      <div className="empty-icon">⌖</div>
                      <h3>Explore a hotspot</h3>
                      <p>
                        Select a colored marker to view its pollution reports,
                        severity and cleanup actions.
                      </p>
                      <button
                        className="button-secondary"
                        onClick={() =>
                          setSelected(visibleHotspots[0]?.id || null)
                        }
                        disabled={!visibleHotspots.length}
                      >
                        View top priority
                      </button>
                    </section>
                  )}
                </div>
              </div>
              <div className="map-legend">
                {Object.entries({ ...COLORS, resolved: "#579b9b" }).map(
                  ([k, c]) => (
                    <span key={k}>
                      <i style={{ background: c }} />
                      {k}
                    </span>
                  ),
                )}
              </div>
            </>
          )}
          {tab === "report" && <ReportForm onDone={refresh} onView={open} />}
          {tab === "priorities" && (
            <Dashboard
              version={version}
              hotspots={hotspots.data}
              stats={stats.data}
              reports={reports.data}
              onOpen={open}
              prioritiesOnly
            />
          )}
          {tab === "insights" && (
            <AIInsights reports={reports.data} error={reports.error} />
          )}
          {tab === "history" && (
            <CleanupHistory hotspots={hotspots.data} version={version} />
          )}
          {tab === "analytics" && (
            <Analytics
              stats={stats.data}
              reports={reports.data}
              version={version}
            />
          )}
          <footer className="site-footer">
            <span>© CoastGuard AI</span>
            <span>Cleaner shores. Healthier oceans.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}
