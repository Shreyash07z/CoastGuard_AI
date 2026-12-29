from datetime import datetime
from typing import Literal, Optional
from uuid import UUID
from pydantic import BaseModel, Field


SeverityLevel = Literal["low", "medium", "high", "critical"]
ReportStatus = Literal["reported", "in_progress", "cleaned"]
AnalysisStatus = Literal["pending", "completed", "failed", "mock"]
HotspotStatus = Literal["active", "in_progress", "resolved"]


class WasteItem(BaseModel):
    label: str
    count: int = Field(default=1, ge=0)
    confidence: float = Field(default=0.0, ge=0.0, le=1.0)


class AIAnalysisResult(BaseModel):
    waste_types: list[WasteItem] = Field(default_factory=list)
    total_items: int = Field(default=0, ge=0)
    severity_score: float = Field(default=0.0, ge=0.0, le=100.0)
    severity_level: SeverityLevel = "low"
    analysis_status: AnalysisStatus = "mock"
    annotated_image_url: Optional[str] = None


class BeachZoneOut(BaseModel):
    id: UUID
    name: str
    region: str
    lat: float
    lng: float
    accessibility_score: int
    tourism_score: int
    created_at: datetime


class HotspotOut(BaseModel):
    id: UUID
    name: str
    center_lat: float
    center_lng: float
    report_count: int
    active_report_count: int
    avg_severity: float
    accessibility_score: int
    priority_score: float
    status: HotspotStatus
    last_reported_at: datetime
    created_at: datetime


class ReportOut(BaseModel):
    id: UUID
    beach_name: Optional[str] = None
    description: str = ""
    reporter_name: str = "Anonymous"
    lat: float
    lng: float
    image_url: str
    annotated_image_url: Optional[str] = None
    waste_types: list[WasteItem] = Field(default_factory=list)
    total_items: int = 0
    severity_score: float = 0.0
    severity_level: SeverityLevel = "low"
    analysis_status: AnalysisStatus = "pending"
    status: ReportStatus = "reported"
    hotspot_id: Optional[UUID] = None
    created_at: datetime


class ReportStatusUpdate(BaseModel):
    status: ReportStatus


class CleanupOut(BaseModel):
    id: UUID
    report_id: UUID
    hotspot_id: Optional[UUID] = None
    volunteer_name: str = "Volunteer Team"
    notes: str = ""
    before_image_url: str
    after_image_url: str
    before_annotated_url: Optional[str] = None
    after_annotated_url: Optional[str] = None
    before_severity: float
    after_severity: float
    before_items: int
    after_items: int
    improvement_pct: float
    cleaned_at: datetime


class DashboardStats(BaseModel):
    total_reports: int
    reported_count: int
    in_progress_count: int
    cleaned_count: int
    active_hotspots: int
    avg_severity: float
    total_cleanups: int
    avg_improvement_pct: float