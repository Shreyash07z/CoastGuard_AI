# CoastGuard AI frontend update

This update expands the existing React + Vite + React Leaflet frontend into a seven-section coastal environmental intelligence workspace. It keeps the existing API helper, report form, hotspot detail/cleanup flow, and backend endpoint contracts.

## Navigation added

1. **Dashboard** — summary metrics, recommended intervention, cleanup improvement, top-priority beaches, and quick actions.
2. **Hotspot Map** — existing Leaflet map with severity filters, beach search, selected hotspot details, and an intensity-circle view (not a true raster heatmap).
3. **AI Insights** — waste class counts, analysis status (completed/mock/failed/pending), confidence where returned by the backend, and recent detection records.
4. **Analytics** — waste composition, report-status distribution, and severity distribution charts built from existing API data.
5. **Report Waste** — retained existing image upload, location selection/geolocation, and AI result flow.
6. **Cleanup Priorities** — ranked hotspot list using the backend's `priority_score`.
7. **Cleanup History** — aggregates cleanup records from each hotspot detail response and shows before/after images, severity, item counts, volunteer, and improvement.

## Files changed

- `src/App.jsx` — sidebar navigation, shared data refresh, seven views, map filtering and intensity circles.
- `src/Dashboard.jsx` — dashboard and cleanup-priority views.
- `src/AIInsights.jsx` — AI detection summary and report table.
- `src/Analytics.jsx` — charts from `/stats`, `/stats/waste-breakdown`, and `/reports`.
- `src/CleanupHistory.jsx` — cleanup history assembled from `/hotspots/{hotspot_id}`.
- `src/demo.js` — added demo `/reports` list support, filtered cleanup history per hotspot, and status counts for the demo dashboard.
- `src/styles.css` — sidebar layout, responsive navigation, dashboard cards, tables, charts and history styling.

## Existing files retained

- `src/api.js` — same API base URL behavior (`VITE_API_URL`).
- `src/HotspotPanel.jsx` — existing hotspot details and cleanup actions.
- `src/ReportForm.jsx` — existing report submission flow.
- `src/main.jsx`, `package.json`, `vite.config.js` — no new dependencies required.

## Backend endpoints used

- `GET /hotspots`
- `GET /hotspots/{hotspot_id}`
- `GET /hotspots/zones`
- `GET /reports`
- `POST /reports`
- `PATCH /reports/{report_id}/status`
- `POST /reports/{report_id}/cleanup`
- `GET /stats`
- `GET /stats/waste-breakdown`

No backend source changes are required for these screens. Historical time-series trends, user accounts/roles, volunteer leaderboards, notifications, weather/tide overlays, and CSV/PDF exports are not included because the current backend does not expose those capabilities.

## Run locally

```bash
npm install
```

Create `.env` from `.env.example` and set the backend URL, for example:

```env
VITE_API_URL=http://localhost:8000
```

Then run:

```bash
npm run dev
```

The frontend uses demo data if `VITE_API_URL` is blank. For real API data, set the backend URL and ensure the FastAPI CORS configuration permits the frontend origin (normally `http://localhost:5173`).
