import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

interface PartnerStatus {
  isPartner: boolean;
  contractType: 'standard' | 'master_agreement' | null;
  partnerType: 'client' | 'referral' | 'both' | null;
  industryType: string | null;
  hasWhiteLabel: boolean;
  referralCode: string | null;
  referralCommissionRate: number | null;
  loading: boolean;
}

export function usePartnerStatus(): PartnerStatus {
  const [status, setStatus] = useState<PartnerStatus>({
    isPartner: false,
    contractType: null,
    partnerType: null,
    industryType: null,
    hasWhiteLabel: false,
    referralCode: null,
    referralCommissionRate: null,
    loading: true,
  });

  useEffect(() => {
    fetchPartnerStatus();
  }, []);

  const fetchPartnerStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setStatus(prev => ({ ...prev, loading: false }));
        return;
      }

      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) {
        setStatus(prev => ({ ...prev, loading: false }));
        return;
      }

      const { data: org } = await supabase
        .from("organizations")
        .select("contract_type, is_partner, partner_type, industry_type, logo_url, referral_code, referral_commission_rate")
        .eq("id", orgMember.organization_id)
        .single();

      if (org) {
        setStatus({
          isPartner: org.is_partner || org.contract_type === 'master_agreement',
          contractType: org.contract_type as 'standard' | 'master_agreement' | null,
          partnerType: org.partner_type as 'client' | 'referral' | 'both' | null,
          industryType: org.industry_type,
          hasWhiteLabel: !!org.logo_url,
          referralCode: org.referral_code,
          referralCommissionRate: org.referral_commission_rate,
          loading: false,
        });
      } else {
        setStatus(prev => ({ ...prev, loading: false }));
      }
    } catch (error) {
      console.error("Error fetching partner status:", error);
      setStatus(prev => ({ ...prev, loading: false }));
    }
  };

  return status;
}
