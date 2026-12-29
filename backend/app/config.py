from functools import lru_cache
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # Supabase
    supabase_url: str = ""
    supabase_service_role_key: str = ""
    supabase_storage_bucket: str = "beach-images"

    # AI / ML service
    use_mock_ai: bool = True
    ai_service_url: str = "http://localhost:8001/predict"
    ai_timeout_seconds: float = 20.0

    # Hotspot grouping radius (meters)
    hotspot_radius_meters: float = 500.0

    # CORS (comma-separated origins)
    allowed_origins: str = "http://localhost:5173,http://localhost:3000"

    # App settings
    app_env: str = "development"

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origins(self) -> list[str]:
        return [
            origin.strip()
            for origin in self.allowed_origins.split(",")
            if origin.strip()
        ]


@lru_cache
def get_settings() -> Settings:
    return Settings()