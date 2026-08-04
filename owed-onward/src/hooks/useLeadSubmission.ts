import { supabase } from '@/integrations/supabase/client';

interface LeadSubmissionData {
  full_name: string;
  email: string;
  phone: string;
  state?: string;
  judgment_amount?: string;
  judgment_date?: string;
  debtor_name?: string;
  case_details?: string;
  client_type?: string;
  page_path?: string;
  page_type?: string;
  cta_id?: string;
  session_id?: string;
  ft_source?: string;
  ft_medium?: string;
  ft_campaign?: string;
  ft_content?: string;
  ft_term?: string;
  ft_landing_path?: string;
  ft_referrer_domain?: string;
  ft_timestamp?: string;
  lt_source?: string;
  lt_medium?: string;
  lt_campaign?: string;
  lt_content?: string;
  lt_term?: string;
  lt_page_path?: string;
  lt_referrer_domain?: string;
  lt_timestamp?: string;
  gclid?: string;
  fbclid?: string;
  user_agent?: string;
  tz?: string;
  screen_size?: string;
}

interface LeadSubmissionResponse {
  success: boolean;
  message?: string;
  error?: string;
  lead_id?: string;
}

/**
 * Hook for submitting leads through rate-limited edge function
 * This replaces direct database inserts to prevent spam and abuse
 */
export const useLeadSubmission = () => {
  const submitLead = async (data: LeadSubmissionData): Promise<LeadSubmissionResponse> => {
    try {
      const { data: response, error } = await supabase.functions.invoke('submit-lead', {
        body: data,
      });

      if (error) {
        console.error('Lead submission error:', error);
        return {
          success: false,
          error: error.message || 'Failed to submit lead',
        };
      }

      return response as LeadSubmissionResponse;
    } catch (error) {
      console.error('Lead submission exception:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred',
      };
    }
  };

  return { submitLead };
};