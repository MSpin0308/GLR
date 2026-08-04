-- Fix the creditor document viewing policy - case_id is in foldername position 2
-- Path structure: cases/{case_id}/{filename}

DROP POLICY IF EXISTS "Creditors can view own documents" ON storage.objects;

CREATE POLICY "Creditors can view own documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = 'cases'
  AND (storage.foldername(name))[2] IN (
    SELECT c.id::text
    FROM cases c
    WHERE c.creditor_id = auth.uid()
  )
);

-- Also add download policy for creditors
DROP POLICY IF EXISTS "Creditors can download own documents" ON storage.objects;

CREATE POLICY "Creditors can download own documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents'
  AND (storage.foldername(name))[1] = 'cases'
  AND (storage.foldername(name))[2] IN (
    SELECT c.id::text
    FROM cases c
    WHERE c.organization_id IN (
      SELECT organization_id FROM organization_members WHERE user_id = auth.uid()
    )
  )
);