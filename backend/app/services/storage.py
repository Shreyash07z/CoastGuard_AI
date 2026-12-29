import mimetypes
from pathlib import Path
from uuid import uuid4

from app.config import get_settings
from app.database import get_supabase

ALLOWED_CONTENT_TYPES = {
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
}
ALLOWED_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp"}
MAX_IMAGE_BYTES = 10 * 1024 * 1024  # 10 MB


def _resolve_extension(filename: str, content_type: str) -> str:
    ext = Path(filename or "").suffix.lower()
    if ext in ALLOWED_EXTENSIONS:
        return ".jpg" if ext == ".jpeg" else ext
    if content_type in ALLOWED_CONTENT_TYPES:
        return ALLOWED_CONTENT_TYPES[content_type]
    guessed = mimetypes.guess_extension(content_type or "")
    if guessed in ALLOWED_EXTENSIONS:
        return ".jpg" if guessed == ".jpeg" else guessed
    raise ValueError("Unsupported image format. Allowed: JPG, JPEG, PNG, WEBP.")


def validate_image_bytes(
    file_bytes: bytes,
    filename: str = "upload.jpg",
    content_type: str = "image/jpeg",
) -> str:
    if not file_bytes:
        raise ValueError("Uploaded image file is empty.")
    if len(file_bytes) > MAX_IMAGE_BYTES:
        raise ValueError("Image exceeds the 10 MB size limit.")
    return _resolve_extension(filename, content_type)


def upload_image(
    file_bytes: bytes,
    filename: str = "upload.jpg",
    content_type: str = "image/jpeg",
    folder: str = "reports",
) -> str:
    """Validate and upload an image to Supabase Storage; return its public URL."""
    ext = validate_image_bytes(file_bytes, filename, content_type)
    safe_content_type = content_type if content_type in ALLOWED_CONTENT_TYPES else "image/jpeg"

    settings = get_settings()
    supabase = get_supabase()

    object_path = f"{folder}/{uuid4().hex}{ext}"

    supabase.storage.from_(settings.supabase_storage_bucket).upload(
        path=object_path,
        file=file_bytes,
        file_options={"content-type": safe_content_type, "upsert": "true"},
    )

    return supabase.storage.from_(settings.supabase_storage_bucket).get_public_url(object_path)