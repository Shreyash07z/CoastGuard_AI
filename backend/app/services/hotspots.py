import math
from datetime import datetime, timezone
from typing import Optional

from supabase import Client

from app.config import get_settings


def haversine_meters(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Return distance in meters between two GPS coordinates."""
    earth_radius = 6_371_000.0
    phi1 = math.radians(lat1)
    phi2 = math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lng2 - lng1)

    a = (
        math.sin(delta_phi / 2) ** 2
        + math.cos(phi1) * math.cos(phi2) * math.sin(delta_lambda / 2) ** 2
    )
    c = 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))
    return earth_radius * c


def calculate_priority_score(
    avg_severity: float,
    active_report_count: int,
    accessibility_score: int,
) -> float:
    """
    Transparent 0-100 cleanup priority score:
      50% severity + 30% repeat frequency + 20% public accessibility
    """
    severity_component = max(0.0, min(100.0, avg_severity))
    frequency_component = min(100.0, max(0, active_report_count) * 20.0)
    accessibility_component = max(0.0, min(100.0, float(accessibility_score)))

    score = (
        0.5 * severity_component
        + 0.3 * frequency_component
        + 0.2 * accessibility_component
    )
    return round(score, 1)


def calculate_improvement_pct(before_severity: float, after_severity: float) -> float:
    """Return percentage reduction in pollution severity."""
    if before_severity <= 0:
        return 0.0
    pct = ((before_severity - after_severity) / before_severity) * 100.0
    return round(max(-100.0, min(100.0, pct)), 1)


def find_nearest_beach_zone(
    supabase: Client,
    lat: float,
    lng: float,
    max_distance_m: float = 3000.0,
) -> Optional[dict]:
    """Match a GPS point to the closest known Goa beach zone within 3 km."""
    zones = supabase.table("beach_zones").select("*").execute().data or []
    nearest = None
    best_dist = float("inf")

    for zone in zones:
        dist = haversine_meters(lat, lng, zone["lat"], zone["lng"])
        if dist < best_dist:
            best_dist = dist
            nearest = zone

    if nearest and best_dist <= max_distance_m:
        return nearest
    return None


def assign_or_create_hotspot(
    supabase: Client,
    lat: float,
    lng: float,
    severity_score: float,
    beach_name: Optional[str] = None,
) -> str:
    """Find an existing hotspot within radius, or create a new one. Returns hotspot UUID."""
    settings = get_settings()
    hotspots = supabase.table("hotspots").select("*").execute().data or []

    closest_hotspot = None
    closest_dist = float("inf")
    for hs in hotspots:
        dist = haversine_meters(lat, lng, hs["center_lat"], hs["center_lng"])
        if dist <= settings.hotspot_radius_meters and dist < closest_dist:
            closest_dist = dist
            closest_hotspot = hs

    if closest_hotspot:
        return closest_hotspot["id"]

    zone = find_nearest_beach_zone(supabase, lat, lng)
    name = beach_name or (zone["name"] if zone else f"Coastal Spot ({lat:.3f}, {lng:.3f})")
    accessibility = zone["accessibility_score"] if zone else 50
    priority = calculate_priority_score(severity_score, 1, accessibility)

    new_hotspot = {
        "name": name,
        "center_lat": lat,
        "center_lng": lng,
        "report_count": 1,
        "active_report_count": 1,
        "avg_severity": round(severity_score, 1),
        "accessibility_score": accessibility,
        "priority_score": priority,
        "status": "active",
        "last_reported_at": datetime.now(timezone.utc).isoformat(),
    }
    created = supabase.table("hotspots").insert(new_hotspot).execute().data
    return created[0]["id"]


def recalculate_hotspot(supabase: Client, hotspot_id: str) -> None:
    """Recompute hotspot stats, status, and priority score from its linked reports."""
    hotspot_rows = (
        supabase.table("hotspots").select("*").eq("id", hotspot_id).limit(1).execute().data
    )
    if not hotspot_rows:
        return
    hotspot = hotspot_rows[0]

    reports = (
        supabase.table("reports").select("*").eq("hotspot_id", hotspot_id).execute().data or []
    )
    if not reports:
        return

    report_count = len(reports)
    active_reports = [r for r in reports if r["status"] != "cleaned"]
    active_count = len(active_reports)

    center_lat = sum(r["lat"] for r in reports) / report_count
    center_lng = sum(r["lng"] for r in reports) / report_count

    severity_pool = active_reports if active_reports else reports
    avg_severity = round(
        sum(float(r["severity_score"]) for r in severity_pool) / len(severity_pool), 1
    )

    if active_count == 0:
        status = "resolved"
    elif any(r["status"] == "in_progress" for r in active_reports):
        status = "in_progress"
    else:
        status = "active"

    priority_score = (
        0.0
        if active_count == 0
        else calculate_priority_score(
            avg_severity, active_count, hotspot["accessibility_score"]
        )
    )
    last_reported = max(r["created_at"] for r in reports)

    supabase.table("hotspots").update(
        {
            "center_lat": center_lat,
            "center_lng": center_lng,
            "report_count": report_count,
            "active_report_count": active_count,
            "avg_severity": avg_severity,
            "priority_score": priority_score,
            "status": status,
            "last_reported_at": last_reported,
        }
    ).eq("id", hotspot_id).execute()