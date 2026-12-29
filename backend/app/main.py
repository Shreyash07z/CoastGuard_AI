from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import get_settings
from app.database import is_supabase_configured
from app.routers import hotspots, reports, stats

settings = get_settings()

app = FastAPI(
    title="CoastGuard AI API",
    description="Backend API for Coastal Pollution & Environmental Intelligence",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(reports.router)
app.include_router(hotspots.router)
app.include_router(stats.router)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": "CoastGuard AI API",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health", tags=["Health"])
def health_check():
    return {
        "status": "ok",
        "env": settings.app_env,
        "supabase_configured": is_supabase_configured(),
        "use_mock_ai": settings.use_mock_ai,
    }