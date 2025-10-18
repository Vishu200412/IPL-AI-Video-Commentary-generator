-- Enable the UUID extension for unique identifiers
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Table 1: Stores the raw, unmodified JSON data for all matches.
CREATE TABLE raw_matches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_data JSONB NOT NULL,
    match_year INTEGER NOT NULL,
    ingested_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_raw_matches_year ON raw_matches (match_year);

-- Table 2: Stores a structured, easily queryable summary of each match.
CREATE TABLE match_summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    raw_match_id UUID NOT NULL REFERENCES raw_matches(id) ON DELETE CASCADE,
    team_a VARCHAR(50) NOT NULL,
    team_b VARCHAR(50) NOT NULL,
    winner VARCHAR(50),
    match_info JSONB, -- Key extracted stats (top scorer, boundaries, etc.)
    summary_text TEXT, -- Optional: pre-generated text summary
    teamA_sixes INTEGER DEFAULT 0,
    teamA_fours INTEGER DEFAULT 0,
    teamB_sixes INTEGER DEFAULT 0,
    teamB_fours INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (raw_match_id)
);

CREATE INDEX idx_match_summaries_teams ON match_summaries (team_a, team_b);
CREATE INDEX idx_match_summaries_winner ON match_summaries (winner);

-- Table 3: Simple job queue for video generation tasks.
CREATE TABLE jobs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    match_summary_id UUID NOT NULL REFERENCES match_summaries(id) ON DELETE CASCADE,
    status VARCHAR(20) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'PROCESSING', 'COMPLETED', 'FAILED')),
    progress DECIMAL(5, 2) DEFAULT 0.00, -- Percentage complete
    error_message TEXT,
    video_path TEXT, -- Link to the final video file (e.g., /videos/match_uuid.mp4)
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    started_at TIMESTAMP WITH TIME ZONE,
    completed_at TIMESTAMP WITH TIME ZONE
);

CREATE INDEX idx_jobs_status ON jobs (status);

-- Table 4: Stores the final video metadata.
CREATE TABLE videos (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    job_id UUID NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
    match_summary_id UUID NOT NULL REFERENCES match_summaries(id) ON DELETE CASCADE,
    s3_path TEXT, -- If using S3/Render's persistent storage path
    public_url TEXT NOT NULL, -- The URL served to the frontend
    duration_seconds INTEGER,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
