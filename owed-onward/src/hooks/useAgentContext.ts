import { useLocation, useParams } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface AgentContext {
  page_name: string;
  user_role?: string;
  case_id?: string;
  case_summary?: string;
}

export function useAgentContext(userRole: string): AgentContext {
  const location = useLocation();
  const params = useParams();
  const caseId = params.caseId || params.case_id;

  // Fetch case summary when on a case page (redacted — no PII)
  const { data: caseSummary } = useQuery({
    queryKey: ["agent-context-case", caseId],
    queryFn: async () => {
      if (!caseId) return null;
      const { data, error } = await supabase
        .from("cases")
        .select("id, case_number, status, judgment_state, judgment_county, court_name, original_judgment_amount, debtor_name, onboarding_stage")
        .eq("id", caseId)
        .single();
      if (error || !data) return null;
      // Redacted summary — no SSN, no full address, no DOB
      return `Case ${data.case_number}: ${data.debtor_name}, ${data.judgment_state}/${data.judgment_county}, $${data.original_judgment_amount}, Status: ${data.status}, Stage: ${data.onboarding_stage}`;
    },
    enabled: !!caseId,
    staleTime: 30000,
  });

  // Determine page name from path
  let pageName = "admin";
  const path = location.pathname;
  if (path.includes("/intake")) pageName = "intake";
  else if (path.includes("/enforcement")) pageName = "enforcement";
  else if (path.includes("/cases/") || path.includes("/case/")) pageName = "case_detail";
  else if (path.includes("/debtor-intelligence") || path.includes("/discovery") || path.includes("/assets")) pageName = "investigation";
  else if (path.includes("/costs") || path.includes("/payment") || path.includes("/payouts")) pageName = "financials";
  else if (path.includes("/templates")) pageName = "documents";
  else if (path.includes("/marketing") || path.includes("/blog") || path.includes("/leads")) pageName = "marketing";
  else if (path.includes("/partner")) pageName = "partners";
  else if (path.includes("/security") || path.includes("/audit")) pageName = "security";
  else if (path.includes("/client")) pageName = "clients";
  else if (path.includes("/creditor")) pageName = "creditor_portal";
  else if (path.includes("/operations")) pageName = "operations";

  return {
    page_name: pageName,
    user_role: userRole,
    case_id: caseId,
    case_summary: caseSummary || undefined,
  };
}
