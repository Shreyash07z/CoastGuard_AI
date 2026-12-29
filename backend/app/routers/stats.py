from collections import Counter

from fastapi import APIRouter, HTTPException

from app.database import get_supabase
from app.schemas import DashboardStats

router = APIRouter(prefix="/stats", tags=["Dashboard Stats"])


@router.get("", response_model=DashboardStats)
def get_dashboard_stats():
    """Return high-level summary metrics for the CoastGuard AI dashboard."""
    try:
        supabase = get_supabase()
        reports = supabase.table("reports").select("status, severity_score").execute().data or []
        hotspots = supabase.table("hotspots").select("status").execute().data or []
        cleanups = supabase.table("cleanups").select("improvement_pct").execute().data or []

        total_reports = len(reports)
        reported_count = sum(1 for r in reports if r["status"] == "reported")
        in_progress_count = sum(1 for r in reports if r["status"] == "in_progress")
        cleaned_count = sum(1 for r in reports if r["status"] == "cleaned")
        active_hotspots = sum(1 for h in hotspots if h["status"] != "resolved")

        avg_severity = (
            round(sum(float(r["severity_score"]) for r in reports) / total_reports, 1)
            if total_reports > 0
            else 0.0
        )

        total_cleanups = len(cleanups)
        avg_improvement_pct = (
            round(sum(float(c["improvement_pct"]) for c in cleanups) / total_cleanups, 1)
            if total_cleanups > 0
            else 0.0
        )

        return DashboardStats(
            total_reports=total_reports,
            reported_count=reported_count,
            in_progress_count=in_progress_count,
            cleaned_count=cleaned_count,
            active_hotspots=active_hotspots,
            avg_severity=avg_severity,
            total_cleanups=total_cleanups,
            avg_improvement_pct=avg_improvement_pct,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/waste-breakdown")
def get_waste_breakdown():
    """Return total detected item counts grouped by waste type (for dashboard charts)."""
    try:
        supabase = get_supabase()
        reports = supabase.table("reports").select("waste_types").execute().data or []
        counts: Counter[str] = Counter()

        for report in reports:
            for item in report.get("waste_types") or []:
                label = str(item.get("label", "unknown"))
                count = int(item.get("count", 1))
                counts[label] += count

        return [
            {"label": label, "count": count}
            for label, count in counts.most_common()
        ]
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc