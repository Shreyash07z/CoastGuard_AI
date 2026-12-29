import base64
import hashlib
import logging
from typing import Optional

import httpx

from app.config import get_settings
from app.schemas import AIAnalysisResult, WasteItem

logger = logging.getLogger(__name__)

MOCK_WASTE_LABELS = [
    "plastic_bottle",
    "plastic_bag",
    "food_wrapper",
    "fishing_net",
    "styrofoam",
    "aluminum_can",
    "glass_bottle",
]


def classify_severity(score: float) -> str:
    if score < 25:
        return "low"
    if score < 50:
        return "medium"
    if score < 75:
        return "high"
    return "critical"


def _estimate_severity(total_items: int) -> float:
    """Simple fallback formula if AI service doesn't send severity_score."""
    return round(min(100.0, total_items * 6.5), 1)


def _mock_analyze_image(file_bytes: bytes, context: str = "report") -> AIAnalysisResult:
    """Deterministic mock detector so backend & frontend work before YOLO is ready."""
    digest = hashlib.sha256(file_bytes).digest()

    if context == "cleanup":
        # Simulate a mostly cleaned beach for before/after demos
        item_count = digest[0] % 3  # 0 to 2 leftover items
        waste_types = (
            [WasteItem(label="food_wrapper", count=item_count, confidence=0.81)]
            if item_count > 0
            else []
        )
        score = round(item_count * 7.5, 1)
        return AIAnalysisResult(
            waste_types=waste_types,
            total_items=item_count,
            severity_score=score,
            severity_level=classify_severity(score),
            analysis_status="mock",
        )

    num_types = 2 + (digest[0] % 3)  # 2 to 4 types
    waste_types: list[WasteItem] = []
    total_items = 0

    for i in range(num_types):
        label = MOCK_WASTE_LABELS[(digest[i + 1] + i) % len(MOCK_WASTE_LABELS)]
        count = 1 + (digest[i + 5] % 6)
        confidence = round(0.72 + (digest[i + 10] % 25) / 100, 2)
        waste_types.append(WasteItem(label=label, count=count, confidence=confidence))
        total_items += count

    score = round(min(96.0, 20.0 + total_items * 4.5 + (digest[15] % 12)), 1)
    return AIAnalysisResult(
        waste_types=waste_types,
        total_items=total_items,
        severity_score=score,
        severity_level=classify_severity(score),
        analysis_status="mock",
    )


async def analyze_image(
    file_bytes: bytes,
    filename: str = "beach.jpg",
    content_type: str = "image/jpeg",
    context: str = "report",
) -> tuple[AIAnalysisResult, Optional[bytes]]:
    """
    Calls the AI/ML teammate's POST /predict endpoint (or mock mode).
    Returns: (AIAnalysisResult, optional annotated_image_bytes)
    """
    settings = get_settings()

    if settings.use_mock_ai:
        return _mock_analyze_image(file_bytes, context=context), None

    try:
        async with httpx.AsyncClient(timeout=settings.ai_timeout_seconds) as client:
            response = await client.post(
                settings.ai_service_url,
                files={"file": (filename, file_bytes, content_type)},
            )
            response.raise_for_status()
            data = response.json()

        raw_items = data.get("waste_types", [])
        waste_types = [
            WasteItem(
                label=str(item.get("label", "unknown")),
                count=int(item.get("count", 1)),
                confidence=float(item.get("confidence", 0.0)),
            )
            for item in raw_items
            if isinstance(item, dict)
        ]

        total_items = int(
            data.get("total_items", sum(w.count for w in waste_types))
        )
        raw_score = data.get("severity_score")
        severity_score = (
            float(raw_score)
            if raw_score is not None
            else _estimate_severity(total_items)
        )
        severity_score = round(max(0.0, min(100.0, severity_score)), 1)

        severity_level = data.get("severity_level") or classify_severity(severity_score)
        if severity_level not in {"low", "medium", "high", "critical"}:
            severity_level = classify_severity(severity_score)

        annotated_bytes: Optional[bytes] = None
        annotated_b64 = data.get("annotated_image_base64")
        if annotated_b64:
            # Support raw base64 or data-URI format (data:image/jpeg;base64,...)
            if "," in annotated_b64:
                annotated_b64 = annotated_b64.split(",", 1)[1]
            annotated_bytes = base64.b64decode(annotated_b64)

        result = AIAnalysisResult(
            waste_types=waste_types,
            total_items=total_items,
            severity_score=severity_score,
            severity_level=severity_level,
            analysis_status="completed",
            annotated_image_url=data.get("annotated_image_url"),
        )
        return result, annotated_bytes

    except Exception as exc:
        logger.warning("AI service call failed (%s); marking analysis failed.", exc)
        return (
            AIAnalysisResult(
                waste_types=[],
                total_items=0,
                severity_score=0.0,
                severity_level="low",
                analysis_status="failed",
            ),
            None,
        )