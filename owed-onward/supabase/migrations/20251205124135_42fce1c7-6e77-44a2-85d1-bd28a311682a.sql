-- Add document_category column to documents table for categorized photo uploads
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS document_category TEXT;

-- Add photo_metadata column to store AI analysis results
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS photo_metadata JSONB;

-- Add analysis_status for tracking photo analysis state
ALTER TABLE public.documents ADD COLUMN IF NOT EXISTS analysis_status TEXT DEFAULT 'pending';

-- Create index for faster photo queries
CREATE INDEX IF NOT EXISTS idx_documents_category ON public.documents(document_category);
CREATE INDEX IF NOT EXISTS idx_documents_analysis_status ON public.documents(analysis_status);

-- Comment on columns
COMMENT ON COLUMN public.documents.document_category IS 'Category for photos: debtor_photo, vehicle_photo, property_photo, business_materials, communications, contracts, other_evidence';
COMMENT ON COLUMN public.documents.photo_metadata IS 'AI analysis results stored as JSONB';
COMMENT ON COLUMN public.documents.analysis_status IS 'Photo analysis status: pending, analyzing, completed, failed';