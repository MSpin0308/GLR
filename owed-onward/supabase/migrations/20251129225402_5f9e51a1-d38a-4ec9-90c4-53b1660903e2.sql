-- Fix the creditor document viewing policy
-- The policy was incorrectly checking document.id instead of case.id

DROP POLICY IF EXISTS "Creditors can view own documents" ON storage.objects;

CREATE POLICY "Creditors can view own documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] IN (
    SELECT c.id::text
    FROM cases c
    WHERE c.creditor_id = auth.uid()
  )
);