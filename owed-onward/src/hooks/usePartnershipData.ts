import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { format, subMonths, startOfMonth, endOfMonth } from "date-fns";

interface SubmissionPattern {
  month: string;
  count: number;
  value: number;
}

export function usePartnershipData() {
  const [loading, setLoading] = useState(true);
  const [tierInfo, setTierInfo] = useState({
    currentTier: "",
    currentRate: 0,
    acceptedCases: 0,
    nextTier: null as { name: string; casesNeeded: number; rate: number } | null
  });
  const [submissionHistory, setSubmissionHistory] = useState<SubmissionPattern[]>([]);
  const [hasWhiteLabel, setHasWhiteLabel] = useState(false);

  useEffect(() => {
    fetchPartnershipData();
  }, []);

  const fetchPartnershipData = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    try {
      // Get organization
      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) {
        setLoading(false);
        return;
      }

      // Check for white-label branding
      const { data: org } = await supabase
        .from("organizations")
        .select("logo_url")
        .eq("id", orgMember.organization_id)
        .single();

      setHasWhiteLabel(!!org?.logo_url);

      // Get commission tier info
      const { data: commissionData } = await supabase.functions.invoke('calculate-commission', {
        body: { organization_id: orgMember.organization_id }
      });

      if (commissionData) {
        setTierInfo({
          currentTier: commissionData.tier_name || "",
          currentRate: commissionData.commission_rate || 0,
          acceptedCases: commissionData.accepted_cases || 0,
          nextTier: commissionData.next_tier || null
        });
      }

      // Get submission history for last 6 months
      const history: SubmissionPattern[] = [];
      for (let i = 5; i >= 0; i--) {
        const monthStart = startOfMonth(subMonths(new Date(), i));
        const monthEnd = endOfMonth(subMonths(new Date(), i));

        const { data: cases } = await supabase
          .from("cases")
          .select("original_judgment_amount")
          .eq("creditor_id", user.id)
          .eq("organization_id", orgMember.organization_id)
          .gte("submitted_at", monthStart.toISOString())
          .lte("submitted_at", monthEnd.toISOString())
          .in("status", ["active", "contract_pending", "contract_signed", "settled", "closed"]);

        const count = cases?.length || 0;
        const value = cases?.reduce((sum, c) => sum + Number(c.original_judgment_amount), 0) || 0;

        history.push({
          month: format(monthStart, "MMM yyyy"),
          count,
          value
        });
      }

      setSubmissionHistory(history);
    } catch (error) {
      console.error("Error fetching partnership data:", error);
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    tierInfo,
    submissionHistory,
    hasWhiteLabel
  };
}
