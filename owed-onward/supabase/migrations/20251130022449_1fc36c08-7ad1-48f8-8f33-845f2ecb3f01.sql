-- Add storage policy for contract documents
CREATE POLICY "Users can view contract documents for their cases" 
ON storage.objects 
FOR SELECT 
USING (
  bucket_id = 'documents' 
  AND (storage.foldername(name))[1] = 'contracts'
  AND (
    -- Admin/staff can view all contracts
    has_role(auth.uid(), 'admin'::app_role) 
    OR has_role(auth.uid(), 'staff'::app_role)
    -- Creditors can view contracts for their cases (case_id is embedded in filename)
    OR EXISTS (
      SELECT 1 FROM cases c
      JOIN organization_members om ON om.organization_id = c.organization_id
      WHERE om.user_id = auth.uid()
      AND name LIKE '%' || c.id::text || '%'
    )
  )
);