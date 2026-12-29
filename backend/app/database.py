from functools import lru_cache
from supabase import Client, create_client
from app.config import get_settings


def is_supabase_configured() -> bool:
    settings = get_settings()
    return (
        bool(settings.supabase_url)
        and bool(settings.supabase_service_role_key)
        and "your-project-id" not in settings.supabase_url
        and "your-service-role-key" not in settings.supabase_service_role_key
    )


@lru_cache
def get_supabase() -> Client:
    settings = get_settings()
    if not is_supabase_configured():
        raise RuntimeError(
            "Supabase is not configured yet. Copy .env.example to .env and "
            "add your real SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY."
        )
    return create_client(settings.supabase_url, settings.supabase_service_role_key)