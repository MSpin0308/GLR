-- Storage policies for documents bucket

-- Allow creditors to view their own documents
CREATE POLICY "Creditors can view own documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] IN (
    SELECT d.id::text
    FROM documents d
    JOIN cases c ON c.id = d.case_id
    WHERE c.creditor_id = auth.uid()
  )
);

-- Allow staff and admin to view all documents
CREATE POLICY "Staff can view all documents"
ON storage.objects
FOR SELECT
USING (
  bucket_id = 'documents'
  AND (
    EXISTS (
      SELECT 1 FROM user_roles 
      WHERE user_id = auth.uid() 
      AND role IN ('staff', 'admin')
    )
  )
);

-- Allow system to insert documents (for edge functions)
CREATE POLICY "System can insert documents"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'documents');