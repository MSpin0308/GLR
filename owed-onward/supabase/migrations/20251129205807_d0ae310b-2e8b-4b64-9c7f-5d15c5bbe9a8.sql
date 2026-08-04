-- Phase 1: Fix storage bucket to allow .docx files
UPDATE storage.buckets 
SET allowed_mime_types = ARRAY[
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/gif',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
]
WHERE id = 'documents';

-- Phase 2: Push test case to active status
UPDATE cases 
SET status = 'active', 
    approved_at = NOW()
WHERE id = 'c9a575f0-f410-4b1b-b55d-e330652c6c57';