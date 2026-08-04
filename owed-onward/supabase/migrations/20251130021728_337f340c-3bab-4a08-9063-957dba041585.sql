-- Allow creditors to update (sign) their contract documents
CREATE POLICY "Creditors can sign their contract documents"
ON documents
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM cases
    WHERE cases.id = documents.case_id
    AND cases.creditor_id = auth.uid()
  )
  AND document_type IN ('assignment_of_judgment', 'acknowledgment_of_assignment')
)
WITH CHECK (
  EXISTS (
    SELECT 1 FROM cases
    WHERE cases.id = documents.case_id
    AND cases.creditor_id = auth.uid()
  )
  AND document_type IN ('assignment_of_judgment', 'acknowledgment_of_assignment')
);