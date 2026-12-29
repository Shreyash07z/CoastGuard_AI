from typing import Optional
from uuid import UUID

from fastapi import APIRouter, File, Form, HTTPException, Query, UploadFile, status

from app.database import get_supabase
from app.schemas import CleanupOut, ReportOut, ReportStatus, ReportStatusUpdate
from app.services.ai_service import analyze_image
from app.services.hotspots import (
    assign_or_create_hotspot,
    calculate_improvement_pct,
    find_nearest_beach_zone,
    recalculate_hotspot,
)
from app.services.storage import upload_image

router = APIRouter(prefix="/reports", tags=["Reports & Cleanups"])


@router.post("", response_model=ReportOut, status_code=status.HTTP_201_CREATED)
async def create_report(
    file: UploadFile = File(...),
    lat: float = Form(..., ge=-90.0, le=90.0),
    lng: float = Form(..., ge=-180.0, le=180.0),
    beach_name: Optional[str] = Form(default=None),
    description: str = Form(default=""),
    reporter_name: str = Form(default="Anonymous"),
):
    try:
        supabase = get_supabase()
        file_bytes = await file.read()
        filename = file.filename or "report.jpg"
        content_type = file.content_type or "image/jpeg"

        # 1. Upload original beach photo
        image_url = upload_image(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            folder="reports",
        )

        # 2. Analyze photo with AI (or mock mode)
        analysis, annotated_bytes = await analyze_image(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            context="report",
        )

        annotated_image_url = analysis.annotated_image_url
        if annotated_bytes:
            annotated_image_url = upload_image(
                file_bytes=annotated_bytes,
                filename=f"annotated_{filename}",
                content_type="image/jpeg",
                folder="annotated",
            )

        # 3. Auto-fill beach name if omitted
        resolved_beach_name = (beach_name or "").strip() or None
        if not resolved_beach_name:
            zone = find_nearest_beach_zone(supabase, lat, lng)
            if zone:
                resolved_beach_name = zone["name"]

        # 4. Find or create recurring hotspot
        hotspot_id = assign_or_create_hotspot(
            supabase=supabase,
            lat=lat,
            lng=lng,
            severity_score=analysis.severity_score,
            beach_name=resolved_beach_name,
        )

        # 5. Save report
        payload = {
            "beach_name": resolved_beach_name,
            "description": description.strip(),
            "reporter_name": (reporter_name or "Anonymous").strip(),
            "lat": lat,
            "lng": lng,
            "image_url": image_url,
            "annotated_image_url": annotated_image_url,
            "waste_types": [item.model_dump() for item in analysis.waste_types],
            "total_items": analysis.total_items,
            "severity_score": analysis.severity_score,
            "severity_level": analysis.severity_level,
            "analysis_status": analysis.analysis_status,
            "status": "reported",
            "hotspot_id": hotspot_id,
        }
        inserted = supabase.table("reports").insert(payload).execute().data
        report = inserted[0]

        # 6. Refresh hotspot stats & priority score
        recalculate_hotspot(supabase, hotspot_id)
        return report

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("", response_model=list[ReportOut])
def list_reports(
    report_status: Optional[ReportStatus] = Query(default=None, alias="status"),
    beach_name: Optional[str] = Query(default=None),
    limit: int = Query(default=100, ge=1, le=500),
):
    try:
        supabase = get_supabase()
        query = supabase.table("reports").select("*").order("created_at", desc=True).limit(limit)
        if report_status:
            query = query.eq("status", report_status)
        if beach_name:
            query = query.ilike("beach_name", f"%{beach_name}%")
        return query.execute().data or []
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{report_id}", response_model=ReportOut)
def get_report(report_id: UUID):
    try:
        supabase = get_supabase()
        rows = supabase.table("reports").select("*").eq("id", str(report_id)).limit(1).execute().data
        if not rows:
            raise HTTPException(status_code=404, detail="Report not found.")
        return rows[0]
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.patch("/{report_id}/status", response_model=ReportOut)
def update_report_status(report_id: UUID, body: ReportStatusUpdate):
    try:
        supabase = get_supabase()
        existing = supabase.table("reports").select("*").eq("id", str(report_id)).limit(1).execute().data
        if not existing:
            raise HTTPException(status_code=404, detail="Report not found.")

        updated = (
            supabase.table("reports")
            .update({"status": body.status})
            .eq("id", str(report_id))
            .execute()
            .data
        )
        hotspot_id = existing[0].get("hotspot_id")
        if hotspot_id:
            recalculate_hotspot(supabase, hotspot_id)
        return updated[0]
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.post(
    "/{report_id}/cleanup",
    response_model=CleanupOut,
    status_code=status.HTTP_201_CREATED,
)
async def submit_cleanup(
    report_id: UUID,
    file: UploadFile = File(...),
    volunteer_name: str = Form(default="Volunteer Team"),
    notes: str = Form(default=""),
):
    try:
        supabase = get_supabase()
        existing = supabase.table("reports").select("*").eq("id", str(report_id)).limit(1).execute().data
        if not existing:
            raise HTTPException(status_code=404, detail="Report not found.")
        report = existing[0]

        file_bytes = await file.read()
        filename = file.filename or "cleanup.jpg"
        content_type = file.content_type or "image/jpeg"

        after_image_url = upload_image(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            folder="cleanups",
        )

        analysis, annotated_bytes = await analyze_image(
            file_bytes=file_bytes,
            filename=filename,
            content_type=content_type,
            context="cleanup",
        )

        after_annotated_url = analysis.annotated_image_url
        if annotated_bytes:
            after_annotated_url = upload_image(
                file_bytes=annotated_bytes,
                filename=f"annotated_{filename}",
                content_type="image/jpeg",
                folder="annotated",
            )

        before_severity = float(report["severity_score"])
        after_severity = analysis.severity_score
        improvement_pct = calculate_improvement_pct(before_severity, after_severity)

        cleanup_payload = {
            "report_id": str(report_id),
            "hotspot_id": report.get("hotspot_id"),
            "volunteer_name": (volunteer_name or "Volunteer Team").strip(),
            "notes": notes.strip(),
            "before_image_url": report["image_url"],
            "after_image_url": after_image_url,
            "before_annotated_url": report.get("annotated_image_url"),
            "after_annotated_url": after_annotated_url,
            "before_severity": before_severity,
            "after_severity": after_severity,
            "before_items": int(report["total_items"]),
            "after_items": analysis.total_items,
            "improvement_pct": improvement_pct,
        }
        inserted = supabase.table("cleanups").insert(cleanup_payload).execute().data

        # Mark original report as cleaned and refresh hotspot
        supabase.table("reports").update({"status": "cleaned"}).eq("id", str(report_id)).execute()
        if report.get("hotspot_id"):
            recalculate_hotspot(supabase, report["hotspot_id"])

        return inserted[0]

    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@router.get("/{report_id}/cleanups", response_model=list[CleanupOut])
def get_report_cleanups(report_id: UUID):
    try:
        supabase = get_supabase()
        return (
            supabase.table("cleanups")
            .select("*")
            .eq("report_id", str(report_id))
            .order("cleaned_at", desc=True)
            .execute()
            .data
            or []
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc