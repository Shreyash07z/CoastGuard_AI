from typing import Optional
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query

from app.database import get_supabase
from app.schemas import BeachZoneOut, HotspotOut, HotspotStatus

router = APIRouter(prefix="/hotspots", tags=["Hotspots & Zones"])


@router.get("", response_model=list[HotspotOut])
def list_hotspots(
    hotspot_status: Optional[HotspotStatus] = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=500),
):
    """Return coastal hotspots sorted by cleanup priority score (highest first)."""
    try:
        supabase = get_supabase()
        query = (
            supabase.table("hotspots")
            .select("*")
            .order("priority_score", desc=True)
            .limit(limit)
        )
        if hotspot_status:
            query = query.eq("status", hotspot_status)
        return query.execute().data or []
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/zones", response_model=list[BeachZoneOut])
def list_beach_zones():
    """Return known Goa beach zones (great for frontend dropdowns and map presets)."""
    try:
        supabase = get_supabase()
        return (
            supabase.table("beach_zones")
            .select("*")
            .order("name")
            .execute()
            .data
            or []
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{hotspot_id}")
def get_hotspot_detail(hotspot_id: UUID):
    """Return one hotspot along with its linked reports and cleanup history."""
    try:
        supabase = get_supabase()
        rows = (
            supabase.table("hotspots")
            .select("*")
            .eq("id", str(hotspot_id))
            .limit(1)
            .execute()
            .data
        )
        if not rows:
            raise HTTPException(status_code=404, detail="Hotspot not found.")

        reports = (
            supabase.table("reports")
            .select("*")
            .eq("hotspot_id", str(hotspot_id))
            .order("created_at", desc=True)
            .execute()
            .data
            or []
        )
        cleanups = (
            supabase.table("cleanups")
            .select("*")
            .eq("hotspot_id", str(hotspot_id))
            .order("cleaned_at", desc=True)
            .execute()
            .data
            or []
        )

        return {
            "hotspot": rows[0],
            "reports": reports,
            "cleanups": cleanups,
        }
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc