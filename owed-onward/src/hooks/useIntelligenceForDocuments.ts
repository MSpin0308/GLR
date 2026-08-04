import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";

interface IntelligenceData {
  highestConfidenceEmployer: {
    employer_name: string;
    employer_address: string;
    confidence: number;
  } | null;
  highestConfidenceBank: {
    bank_name: string;
    bank_address: string;
    confidence: number;
  } | null;
  highestConfidenceAddress: {
    address: string;
    confidence: number;
  } | null;
  warnings: string[];
}

export function useIntelligenceForDocuments(caseId: string | undefined) {
  return useQuery({
    queryKey: ['intelligence-for-documents', caseId],
    queryFn: async (): Promise<IntelligenceData> => {
      if (!caseId) throw new Error('Case ID required');

      const warnings: string[] = [];

      // Get highest confidence employer
      const { data: employerLeads } = await supabase
        .from('debtor_intelligence_leads')
        .select('*')
        .eq('case_id', caseId)
        .eq('lead_type', 'employment')
        .eq('status', 'verified')
        .order('confidence_score', { ascending: false })
        .limit(1);

      const employer = employerLeads?.[0];
      const employerData = employer ? {
        employer_name: (employer.data as any)?.employer_name || '',
        employer_address: (employer.data as any)?.address || (employer.data as any)?.employer_address || '',
        confidence: employer.confidence_score
      } : null;

      if (!employer || employer.confidence_score < 0.85) {
        warnings.push('⚠️ Employer not fully verified - confirm before filing');
      }

      // Get highest confidence bank
      const { data: bankLeads } = await supabase
        .from('debtor_intelligence_leads')
        .select('*')
        .eq('case_id', caseId)
        .eq('lead_type', 'bank')
        .eq('status', 'verified')
        .order('confidence_score', { ascending: false })
        .limit(1);

      const bank = bankLeads?.[0];
      const bankData = bank ? {
        bank_name: (bank.data as any)?.bank_name || '',
        bank_address: (bank.data as any)?.branch_address || (bank.data as any)?.address || '',
        confidence: bank.confidence_score
      } : null;

      if (bankData && bank.confidence_score < 0.85) {
        warnings.push('⚠️ Bank not fully verified - confirm before filing');
      }

      // Get highest confidence address
      const { data: addressLeads } = await supabase
        .from('debtor_intelligence_leads')
        .select('*')
        .eq('case_id', caseId)
        .eq('lead_type', 'address')
        .eq('status', 'verified')
        .order('confidence_score', { ascending: false })
        .limit(1);

      const address = addressLeads?.[0];
      const addressData = address ? {
        address: (address.data as any)?.address || '',
        confidence: address.confidence_score
      } : null;

      if (addressData && address.confidence_score < 0.85) {
        warnings.push('⚠️ Debtor address not fully verified - confirm before filing');
      }

      return {
        highestConfidenceEmployer: employerData,
        highestConfidenceBank: bankData,
        highestConfidenceAddress: addressData,
        warnings
      };
    },
    enabled: !!caseId,
  });
}
