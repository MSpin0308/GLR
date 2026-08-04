-- Phase 2: Testimonials table
CREATE TABLE testimonials (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  client_name TEXT NOT NULL,
  client_initial TEXT NOT NULL,
  industry TEXT,
  state TEXT,
  quote TEXT NOT NULL,
  rating INTEGER CHECK (rating >= 1 AND rating <= 5),
  case_amount NUMERIC(10,2),
  recovery_amount NUMERIC(10,2),
  testimonial_date DATE,
  photo_url TEXT,
  is_approved BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Phase 2: Recent recoveries table (for live ticker)
CREATE TABLE recent_recoveries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  amount NUMERIC(10,2) NOT NULL,
  county TEXT NOT NULL,
  state TEXT NOT NULL,
  days_to_recovery INTEGER NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Phase 4: Resource downloads tracking
CREATE TABLE resource_downloads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_name TEXT NOT NULL,
  email TEXT NOT NULL,
  session_id TEXT,
  page_path TEXT,
  ft_source TEXT,
  ft_medium TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Phase 6: Chatbot conversations
CREATE TABLE chatbot_conversations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  messages JSONB NOT NULL DEFAULT '[]'::jsonb,
  lead_captured BOOLEAN DEFAULT false,
  email TEXT,
  phone TEXT,
  sentiment TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Phase 3: Quiz results
CREATE TABLE quiz_results (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  session_id TEXT NOT NULL,
  answers JSONB NOT NULL,
  recovery_score INTEGER,
  converted_to_case BOOLEAN DEFAULT false,
  email TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE testimonials ENABLE ROW LEVEL SECURITY;
ALTER TABLE recent_recoveries ENABLE ROW LEVEL SECURITY;
ALTER TABLE resource_downloads ENABLE ROW LEVEL SECURITY;
ALTER TABLE chatbot_conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE quiz_results ENABLE ROW LEVEL SECURITY;

-- RLS Policies

-- Testimonials: Public can view approved, admin/staff can manage
CREATE POLICY "Anyone can view approved testimonials"
ON testimonials FOR SELECT
USING (is_approved = true);

CREATE POLICY "Admin and staff can manage testimonials"
ON testimonials FOR ALL
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'));

-- Recent recoveries: Public can view, admin/staff can insert
CREATE POLICY "Anyone can view recent recoveries"
ON recent_recoveries FOR SELECT
USING (true);

CREATE POLICY "Admin and staff can insert recent recoveries"
ON recent_recoveries FOR INSERT
WITH CHECK (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'));

-- Resource downloads: Anyone can insert (lead capture), admin/staff can view
CREATE POLICY "Anyone can submit resource downloads"
ON resource_downloads FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admin and staff can view resource downloads"
ON resource_downloads FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'));

-- Chatbot conversations: Anyone can insert, admin/staff can view
CREATE POLICY "Anyone can create chatbot conversations"
ON chatbot_conversations FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update own conversation"
ON chatbot_conversations FOR UPDATE
USING (true);

CREATE POLICY "Admin and staff can view chatbot conversations"
ON chatbot_conversations FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'));

-- Quiz results: Anyone can insert, admin/staff can view
CREATE POLICY "Anyone can submit quiz results"
ON quiz_results FOR INSERT
WITH CHECK (true);

CREATE POLICY "Admin and staff can view quiz results"
ON quiz_results FOR SELECT
USING (has_role(auth.uid(), 'admin') OR has_role(auth.uid(), 'staff'));

-- Indexes for performance
CREATE INDEX idx_testimonials_approved ON testimonials(is_approved) WHERE is_approved = true;
CREATE INDEX idx_recent_recoveries_created ON recent_recoveries(created_at DESC);
CREATE INDEX idx_resource_downloads_created ON resource_downloads(created_at DESC);
CREATE INDEX idx_chatbot_session ON chatbot_conversations(session_id);
CREATE INDEX idx_quiz_session ON quiz_results(session_id);