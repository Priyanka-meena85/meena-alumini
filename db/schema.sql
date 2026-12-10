-- GT ECA Meena Educational & Welfare Association (SANGAM-2026)
-- Normalized Relational PostgreSQL Schema designed for 1,000 - 10,000+ concurrent members
-- Compatible with Neon, Supabase Postgres, or Vercel Postgres with PgBouncer load balancing.

CREATE TABLE IF NOT EXISTS members (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  gender TEXT,
  date_of_birth TEXT,
  email TEXT DEFAULT '',
  phone TEXT DEFAULT '',
  password_hash TEXT,
  mobile_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  college TEXT NOT NULL DEFAULT 'GT ECA Meena Educational & Welfare Association',
  admission_year TEXT NOT NULL,
  passing_year TEXT NOT NULL,
  batch_year TEXT NOT NULL,
  department TEXT NOT NULL,
  degree TEXT NOT NULL DEFAULT 'B.Tech',
  qualification TEXT NOT NULL,
  academic_percentage NUMERIC(5,2),
  family_income_inr INTEGER,
  occupation TEXT NOT NULL DEFAULT 'Member',
  organization TEXT NOT NULL DEFAULT 'GT ECA Meena Association',
  designation TEXT NOT NULL DEFAULT 'Member',
  profession_group TEXT NOT NULL,
  category TEXT NOT NULL,
  address TEXT,
  city TEXT NOT NULL DEFAULT 'Ajmer',
  state TEXT NOT NULL DEFAULT 'Rajasthan',
  linkedin_url TEXT,
  skills TEXT[] NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'Approved',
  joined_date DATE NOT NULL DEFAULT CURRENT_DATE,
  is_mentor BOOLEAN NOT NULL DEFAULT FALSE,
  is_blood_donor BOOLEAN NOT NULL DEFAULT FALSE,
  blood_group TEXT,
  privacy_public_directory BOOLEAN NOT NULL DEFAULT TRUE,
  bio TEXT NOT NULL DEFAULT '',
  profile_completion INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_members_batch_dept ON members (batch_year, department, status);
CREATE INDEX IF NOT EXISTS idx_members_city_state ON members (city, state);
CREATE INDEX IF NOT EXISTS idx_members_email ON members (LOWER(email)) WHERE email <> '';
CREATE INDEX IF NOT EXISTS idx_members_full_name_trgm ON members (LOWER(full_name));

CREATE TABLE IF NOT EXISTS pitches (
  id TEXT PRIMARY KEY,
  author_id TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  author_name TEXT NOT NULL,
  author_batch TEXT NOT NULL,
  author_role TEXT NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  ask_type TEXT NOT NULL,
  funding_goal_inr INTEGER,
  demo_url TEXT,
  summary TEXT NOT NULL,
  tags TEXT[] NOT NULL DEFAULT '{}',
  startup_score INTEGER,
  selection_status TEXT NOT NULL DEFAULT 'Open',
  likes_count INTEGER NOT NULL DEFAULT 0,
  liked_by_ids TEXT[] NOT NULL DEFAULT '{}',
  criteria_json JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_pitches_created_at ON pitches (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pitches_category_status ON pitches (category, selection_status);

CREATE TABLE IF NOT EXISTS pitch_endorsements (
  id TEXT PRIMARY KEY,
  pitch_id TEXT NOT NULL REFERENCES pitches(id) ON DELETE CASCADE,
  supporter_id TEXT NOT NULL,
  supporter_name TEXT NOT NULL,
  supporter_batch TEXT NOT NULL,
  supporter_type TEXT NOT NULL,
  action_type TEXT NOT NULL,
  amount_inr INTEGER,
  note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS pitch_comments (
  id TEXT PRIMARY KEY,
  pitch_id TEXT NOT NULL REFERENCES pitches(id) ON DELETE CASCADE,
  author_id TEXT NOT NULL,
  author_name TEXT NOT NULL,
  author_role TEXT NOT NULL,
  text TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS scholarships (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  deadline TEXT NOT NULL,
  max_family_income_inr INTEGER NOT NULL,
  min_percentage NUMERIC(5,2) NOT NULL,
  eligible_levels TEXT[] NOT NULL DEFAULT '{}',
  description TEXT NOT NULL,
  seats_available INTEGER NOT NULL,
  status TEXT NOT NULL DEFAULT 'Open'
);

CREATE TABLE IF NOT EXISTS scholarship_applications (
  id TEXT PRIMARY KEY,
  scholarship_id TEXT NOT NULL REFERENCES scholarships(id),
  member_id TEXT NOT NULL REFERENCES members(id),
  student_name TEXT NOT NULL,
  batch_or_year TEXT NOT NULL,
  percentage NUMERIC(5,2) NOT NULL,
  family_income_inr INTEGER NOT NULL,
  statement TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted',
  receipt_code TEXT NOT NULL UNIQUE,
  reviewed_by TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_sch_apps_member ON scholarship_applications (member_id);

CREATE TABLE IF NOT EXISTS welfare_requests (
  id TEXT PRIMARY KEY,
  member_id TEXT NOT NULL REFERENCES members(id),
  student_name TEXT NOT NULL,
  category TEXT NOT NULL,
  amount_requested_inr INTEGER NOT NULL,
  urgency TEXT NOT NULL,
  summary TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Submitted',
  assigned_member TEXT NOT NULL DEFAULT 'Welfare Committee Desk',
  private_confidential BOOLEAN NOT NULL DEFAULT TRUE,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_welfare_member ON welfare_requests (member_id);

CREATE TABLE IF NOT EXISTS donations (
  id TEXT PRIMARY KEY,
  receipt_no TEXT NOT NULL UNIQUE,
  donor_name TEXT NOT NULL,
  is_anonymous BOOLEAN NOT NULL DEFAULT FALSE,
  fund TEXT NOT NULL,
  amount_inr INTEGER NOT NULL,
  payment_mode TEXT NOT NULL,
  purpose_note TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_logs (
  id TEXT PRIMARY KEY,
  actor_name TEXT NOT NULL,
  actor_role TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
