-- Add INSERT policy for balance_ledger so creditors can create initial ledger entries
CREATE POLICY "Insert balance ledger entries" ON public.balance_ledger
FOR INSERT WITH CHECK (
  EXISTS (
    SELECT 1 FROM cases 
    WHERE cases.id = balance_ledger.case_id 
    AND (
      cases.creditor_id = auth.uid() 
      OR has_role(auth.uid(), 'staff'::app_role) 
      OR has_role(auth.uid(), 'admin'::app_role)
    )
  )
);

-- Also add UPDATE policy for balance_ledger
CREATE POLICY "Update balance ledger entries" ON public.balance_ledger
FOR UPDATE USING (
  EXISTS (
    SELECT 1 FROM cases 
    WHERE cases.id = balance_ledger.case_id 
    AND (
      has_role(auth.uid(), 'staff'::app_role) 
      OR has_role(auth.uid(), 'admin'::app_role)
    )
  )
);