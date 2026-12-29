// Sample data used when VITE_API_URL is not set. Resets on page reload.
const pic = (text, bg) =>
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240"><rect width="400" height="240" fill="${bg}"/><text x="200" y="125" text-anchor="middle" font-size="22" fill="#483432">${text}</text></svg>`,
  );
const now = () => new Date().toISOString();
const uid = () => Math.random().toString(36).slice(2);
const level = (s) =>
  s < 25 ? "low" : s < 50 ? "medium" : s < 75 ? "high" : "critical";

const zones = [
  ["Calangute Beach", 15.5439, 73.7553],
  ["Baga Beach", 15.5553, 73.7517],
  ["Anjuna Beach", 15.5733, 73.741],
  ["Colva Beach", 15.2789, 73.9222],
  ["Palolem Beach", 15.01, 74.0232],
].map(([name, lat, lng]) => ({ id: name, name, lat, lng }));
const reports = [];
const cleanups = [];

function addReport(zone, score, extra = {}) {
  const r = {
    id: uid(),
    hotspot_id: zone.name,
    beach_name: zone.name,
    lat: zone.lat,
    lng: zone.lng,
    description: "Sample report",
    image_url: pic("Sample beach photo", "#96c1c5"),
    severity_score: score,
    severity_level: level(score),
    total_items: Math.round(score / 6),
    waste_types: [
      { label: "plastic_bottle", count: Math.round(score / 10) },
      { label: "food_wrapper", count: Math.round(score / 15) },
    ],
    status: "reported",
    analysis_status: "mock",
    ...extra,
  };
  reports.unshift(r);
  return r;
}
[82, 64, 47, 30, 18].forEach((score, i) => addReport(zones[i], score));

function hotspots() {
  return [...new Set(reports.map((r) => r.hotspot_id))]
    .map((id) => {
      const all = reports.filter((r) => r.hotspot_id === id);
      const open = all.filter((r) => r.status !== "cleaned");
      const pool = open.length ? open : all;
      const avg = Math.round(
        pool.reduce((t, r) => t + r.severity_score, 0) / pool.length,
      );
      return {
        id,
        name: all[0].beach_name,
        center_lat: all[0].lat,
        center_lng: all[0].lng,
        report_count: all.length,
        active_report_count: open.length,
        avg_severity: avg,
        priority_score: open.length
          ? Math.round(avg * 0.5 + Math.min(100, open.length * 20) * 0.3 + 10)
          : 0,
        status: !open.length
          ? "resolved"
          : open.some((r) => r.status === "in_progress")
            ? "in_progress"
            : "active",
      };
    })
    .sort((a, b) => b.priority_score - a.priority_score);
}

export async function demo(path, { method = "GET", body } = {}) {
  if (method === "POST" && path === "/reports") {
    const lat = Number(body.get("lat")),
      lng = Number(body.get("lng"));
    const name =
      body.get("beach_name") || `Spot (${lat.toFixed(3)}, ${lng.toFixed(3)})`;
    return addReport({ name, lat, lng }, 55, {
      image_url: URL.createObjectURL(body.get("file")),
      description: body.get("description"),
    });
  }
  if (path === "/reports" && method === "GET") return [...reports];
  const [, root, id, action] = path.split("/");
  if (root === "reports" && id) {
    const r = reports.find((x) => x.id === id);
    if (action === "status") r.status = "in_progress";
    if (action === "cleanup") {
      r.status = "cleaned";
      cleanups.push({
        id: uid(),
        report_id: r.id,
        hotspot_id: r.hotspot_id,
        volunteer_name: body.get("volunteer_name") || "Volunteer Team",
        before_image_url: r.image_url,
        after_image_url: URL.createObjectURL(body.get("file")),
        before_severity: r.severity_score,
        after_severity: 8,
        improvement_pct: Math.round((1 - 8 / r.severity_score) * 100),
      });
    }
    return r;
  }
  if (path === "/hotspots") return hotspots();
  if (path === "/hotspots/zones") return zones;
  if (root === "hotspots" && id)
    return {
      hotspot: hotspots().find((h) => h.id === decodeURIComponent(id)),
      reports: reports.filter((r) => r.hotspot_id === decodeURIComponent(id)),
      cleanups: cleanups.filter((c) => c.hotspot_id === decodeURIComponent(id)),
    };
  if (path === "/stats/waste-breakdown") {
    const counts = {};
    reports
      .flatMap((r) => r.waste_types)
      .forEach((w) => (counts[w.label] = (counts[w.label] || 0) + w.count));
    return Object.entries(counts).map(([label, count]) => ({ label, count }));
  }
  return {
    total_reports: reports.length,
    reported_count: reports.filter((r) => r.status === "reported").length,
    in_progress_count: reports.filter((r) => r.status === "in_progress").length,
    cleaned_count: reports.filter((r) => r.status === "cleaned").length,
    active_hotspots: hotspots().filter((h) => h.status !== "resolved").length,
    total_cleanups: cleanups.length,
    avg_severity: Math.round(
      reports.reduce((t, r) => t + r.severity_score, 0) / reports.length,
    ),
    avg_improvement_pct: cleanups.length
      ? Math.round(
          cleanups.reduce((t, c) => t + c.improvement_pct, 0) / cleanups.length,
        )
      : 0,
  };
}
