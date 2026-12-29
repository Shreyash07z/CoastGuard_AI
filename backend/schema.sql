-- ============================================
-- CoastGuard AI — Supabase PostgreSQL Schema
-- ============================================

-- 1. Known Goa beach zones (helps estimate accessibility & tourism priority)
CREATE TABLE IF NOT EXISTS beach_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT UNIQUE NOT NULL,
    region TEXT NOT NULL,                     -- North Goa / South Goa
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    accessibility_score INT NOT NULL CHECK (accessibility_score BETWEEN 0 AND 100),
    tourism_score INT NOT NULL CHECK (tourism_score BETWEEN 0 AND 100),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Recurring pollution hotspots (grouped nearby reports)
CREATE TABLE IF NOT EXISTS hotspots (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name TEXT NOT NULL,
    center_lat DOUBLE PRECISION NOT NULL,
    center_lng DOUBLE PRECISION NOT NULL,
    report_count INT NOT NULL DEFAULT 1,
    active_report_count INT NOT NULL DEFAULT 1,
    avg_severity DOUBLE PRECISION NOT NULL DEFAULT 0,
    accessibility_score INT NOT NULL DEFAULT 50,
    priority_score DOUBLE PRECISION NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'in_progress', 'resolved')),
    last_reported_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Citizen pollution reports
CREATE TABLE IF NOT EXISTS reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    beach_name TEXT,
    description TEXT DEFAULT '',
    reporter_name TEXT DEFAULT 'Anonymous',
    lat DOUBLE PRECISION NOT NULL,
    lng DOUBLE PRECISION NOT NULL,
    image_url TEXT NOT NULL,
    annotated_image_url TEXT,
    waste_types JSONB NOT NULL DEFAULT '[]'::jsonb,
    total_items INT NOT NULL DEFAULT 0,
    severity_score DOUBLE PRECISION NOT NULL DEFAULT 0 CHECK (severity_score BETWEEN 0 AND 100),
    severity_level TEXT NOT NULL DEFAULT 'low' CHECK (severity_level IN ('low', 'medium', 'high', 'critical')),
    analysis_status TEXT NOT NULL DEFAULT 'pending' CHECK (analysis_status IN ('pending', 'completed', 'failed', 'mock')),
    status TEXT NOT NULL DEFAULT 'reported' CHECK (status IN ('reported', 'in_progress', 'cleaned')),
    hotspot_id UUID REFERENCES hotspots(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. Before-and-after cleanup records
CREATE TABLE IF NOT EXISTS cleanups (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_id UUID NOT NULL REFERENCES reports(id) ON DELETE CASCADE,
    hotspot_id UUID REFERENCES hotspots(id) ON DELETE SET NULL,
    volunteer_name TEXT DEFAULT 'Volunteer Team',
    notes TEXT DEFAULT '',
    before_image_url TEXT NOT NULL,
    after_image_url TEXT NOT NULL,
    before_annotated_url TEXT,
    after_annotated_url TEXT,
    before_severity DOUBLE PRECISION NOT NULL DEFAULT 0,
    after_severity DOUBLE PRECISION NOT NULL DEFAULT 0,
    before_items INT NOT NULL DEFAULT 0,
    after_items INT NOT NULL DEFAULT 0,
    improvement_pct DOUBLE PRECISION NOT NULL DEFAULT 0,
    cleaned_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast dashboard & map queries
CREATE INDEX IF NOT EXISTS idx_reports_status ON reports(status);
CREATE INDEX IF NOT EXISTS idx_reports_hotspot_id ON reports(hotspot_id);
CREATE INDEX IF NOT EXISTS idx_reports_created_at ON reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_hotspots_priority ON hotspots(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_cleanups_report_id ON cleanups(report_id);

-- Seed Goa beaches with realistic coordinates, accessibility & tourism scores
INSERT INTO beach_zones (name, region, lat, lng, accessibility_score, tourism_score) VALUES
    ('Baga Beach', 'North Goa', 15.5553, 73.7517, 95, 98),
    ('Calangute Beach', 'North Goa', 15.5439, 73.7553, 95, 99),
    ('Anjuna Beach', 'North Goa', 15.5736, 73.7410, 82, 90),
    ('Vagator Beach', 'North Goa', 15.5977, 73.7336, 75, 85),
    ('Candolim Beach', 'North Goa', 15.5181, 73.7625, 90, 92),
    ('Miramar Beach', 'North Goa', 15.4820, 73.8075, 96, 88),
    ('Colva Beach', 'South Goa', 15.2797, 73.9138, 90, 90),
    ('Benaulim Beach', 'South Goa', 15.2602, 73.9228, 80, 78),
    ('Palolem Beach', 'South Goa', 15.0100, 74.0232, 72, 92),
    ('Agonda Beach', 'South Goa', 15.0456, 73.9873, 65, 80)
ON CONFLICT (name) DO NOTHING;