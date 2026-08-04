-- Create rolodex tags table
CREATE TABLE IF NOT EXISTS rolodex_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  label TEXT NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Create rolodex tag links table (many-to-many)
CREATE TABLE IF NOT EXISTS rolodex_tag_links (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tag_id UUID NOT NULL REFERENCES rolodex_tags(id) ON DELETE CASCADE,
  owner_type TEXT NOT NULL CHECK (owner_type IN ('organization', 'contact', 'department')),
  owner_id UUID NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(tag_id, owner_type, owner_id)
);

-- Add indexes for performance
CREATE INDEX idx_rolodex_tag_links_tag_id ON rolodex_tag_links(tag_id);
CREATE INDEX idx_rolodex_tag_links_owner ON rolodex_tag_links(owner_type, owner_id);

-- Enable RLS
ALTER TABLE rolodex_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE rolodex_tag_links ENABLE ROW LEVEL SECURITY;

-- RLS Policies for rolodex_tags
CREATE POLICY "Admin can manage tags"
  ON rolodex_tags FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view tags"
  ON rolodex_tags FOR SELECT
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));

-- RLS Policies for rolodex_tag_links
CREATE POLICY "Admin can manage tag links"
  ON rolodex_tag_links FOR ALL
  USING (has_role(auth.uid(), 'admin'));

CREATE POLICY "Staff can view tag links"
  ON rolodex_tag_links FOR SELECT
  USING (has_role(auth.uid(), 'staff') OR has_role(auth.uid(), 'admin'));