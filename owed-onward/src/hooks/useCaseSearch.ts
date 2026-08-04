import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";

interface Case {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  debtor_address_line1: string | null;
  debtor_address_line2: string | null;
  debtor_city: string | null;
  debtor_state: string | null;
  debtor_zip_code: string | null;
  debtor_ssn_last4: string | null;
  debtor_phone: string | null;
  debtor_email: string | null;
  organization?: {
    display_name: string;
  };
}

interface UseCaseSearchParams {
  query: string;
  limit?: number;
}

export function useCaseSearch({ query, limit = 20 }: UseCaseSearchParams) {
  const [results, setResults] = useState<Case[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!query || query.length < 2) {
      setResults([]);
      return;
    }

    const searchCases = async () => {
      setLoading(true);
      try {
        console.log('🔍 Searching for:', query);
        const { data, error } = await supabase
          .from("cases")
          .select(`
            id,
            case_number,
            debtor_name,
            original_judgment_amount,
            debtor_address_line1,
            debtor_address_line2,
            debtor_city,
            debtor_state,
            debtor_zip_code,
            debtor_ssn_last4,
            debtor_phone,
            debtor_email,
            organization:organizations!inner(id, name)
          `)
          .in('status', ['active', 'pending_review', 'contract_pending', 'contract_signed'])
          .or(`case_number.ilike.%${query}%,debtor_name.ilike.%${query}%`)
          .order("case_number", { ascending: false })
          .limit(limit);

        console.log('📊 Search results:', data?.length, 'cases found');
        if (error) throw error;
        
        // Map the organization data
        const formattedData = (data || []).map((row: any) => ({
          ...row,
          organization: {
            display_name: row.organization?.name || 'Unknown'
          }
        }));
        
        setResults(formattedData);
      } catch (err) {
        console.error("Case search error:", err);
        setResults([]);
      } finally {
        setLoading(false);
      }
    };

    const debounce = setTimeout(searchCases, 300);
    return () => clearTimeout(debounce);
  }, [query, limit]);

  return { results, loading };
}
