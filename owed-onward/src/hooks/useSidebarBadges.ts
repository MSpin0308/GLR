import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useEffect } from "react";

export interface BadgeCounts {
  intakeQueue: number;
  bulkSubmissions: number;
  leadsInbox: number;
  partnerApplications: number;
  contractReview: number;
  acknowledgmentReview: number;
  notarizationQueue: number;
  caseActivation: number;
  operationsHub: number;
  newClientsQueue: number;
  onboardingPipeline: number;
  // Partner Program badges
  partnerIntake: number;
  newPartnersQueue: number;
  partnerContractReview: number;
  partnerCases: number;
  partnerOnboarding: number;
  // Creditor-specific badges
  pendingAcknowledgments: number;
  pendingContracts: number;
  // Archive Center badges
  pendingReReview: number;
}

async function fetchCount(
  table: string,
  filters: Array<{ column: string; value: any; operator?: string }>
): Promise<number> {
  let query = supabase.from(table as any).select('*', { count: 'exact', head: true });
  
  filters.forEach(({ column, value, operator = 'eq' }) => {
    if (operator === 'in') {
      query = query.in(column, value);
    } else if (operator === 'is') {
      query = query.is(column, value);
    } else {
      query = (query as any)[operator](column, value);
    }
  });
  
  const result = await query;
  return result.count || 0;
}

export function useSidebarBadges() {
  const queryClient = useQueryClient();

  // Set up realtime subscription for immediate badge updates
  useEffect(() => {
    const channel = supabase
      .channel('sidebar-badges-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'cases',
        },
        () => {
          // Invalidate badges when any case changes
          queryClient.invalidateQueries({ queryKey: ['sidebar-badges'] });
        }
      )
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'case_resubmissions',
        },
        () => {
          queryClient.invalidateQueries({ queryKey: ['sidebar-badges'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [queryClient]);

  return useQuery<BadgeCounts>({
    queryKey: ['sidebar-badges'],
    queryFn: async () => {
      try {
        // Get current user for creditor-specific badges
        const { data: { user } } = await supabase.auth.getUser();
        
        const [
          intakeQueue,
          bulkSubmissions,
          leadsInbox,
          partnerApplications,
          contractReview,
          acknowledgmentReview,
          notarizationUploaded,
          notarizationMailed
        ] = await Promise.all([
          // Intake: pending_review cases
          fetchCount('cases', [{ column: 'status', value: 'pending_review' }]),
          // Bulk submissions
          fetchCount('bulk_case_submissions', [{ column: 'status', value: 'new' }]),
          // Leads inbox
          fetchCount('leads', [{ column: 'status', value: ['new', 'pending_review'], operator: 'in' }]),
          // Partner applications
          fetchCount('leads', [{ column: 'status', value: 'pending' }]),
          // Contract Review: cases in contract_review status (awaiting admin approval)
          fetchCount('cases', [{ column: 'status', value: 'contract_review' }]),
          // Acknowledgment Review: cases in contract_signed status (need acknowledgment generation/sending)
          fetchCount('cases', [{ column: 'status', value: 'contract_signed' }]),
          // Notarization Queue: uploaded documents
          fetchCount('cases', [{ column: 'status', value: 'notarization_uploaded' }]),
          // Notarization Queue: awaiting mailed documents
          fetchCount('cases', [{ column: 'status', value: 'awaiting_mailed_notarization' }])
        ]);

        const notarizationQueue = notarizationUploaded + notarizationMailed;

        // Case Activation: cases where acknowledgment has notary_status = 'completed'
        // This requires a more complex query - get cases with status notarization_uploaded/awaiting_mailed
        // that have completed notarization
        const { data: activationCases } = await supabase
          .from('cases')
          .select(`
            id,
            documents!inner(notary_status)
          `)
          .in('status', ['notarization_uploaded', 'awaiting_mailed_notarization'])
          .eq('documents.document_type', 'acknowledgment_of_assignment')
          .eq('documents.notary_status', 'completed');
        
        const caseActivation = activationCases?.length || 0;
        
        // Adjust notarization queue to exclude verified cases
        const adjustedNotarizationQueue = Math.max(0, notarizationQueue - caseActivation);

        // Creditor-specific badges (only if user is logged in)
        let pendingAcknowledgments = 0;
        let pendingContracts = 0;
        
        if (user) {
          // Count acknowledgments waiting for this creditor
          const { count: ackCount } = await supabase
            .from('cases')
            .select('*', { count: 'exact', head: true })
            .eq('creditor_id', user.id)
            .eq('status', 'awaiting_notarization');
          pendingAcknowledgments = ackCount || 0;
          
          // Count cases with pending contract signature for this creditor
          const { count: contractCount } = await supabase
            .from('cases')
            .select('*', { count: 'exact', head: true })
            .eq('creditor_id', user.id)
            .eq('status', 'contract_pending');
          pendingContracts = contractCount || 0;
        }

        // New clients queue count
        const { count: newClientsCount } = await supabase
          .from('organizations')
          .select('*', { count: 'exact', head: true })
          .in('account_status', ['new_signup', 'pending_submission']);
        
        // Onboarding pipeline count
        const { count: onboardingCount } = await supabase
          .from('cases')
          .select('*', { count: 'exact', head: true })
          .in('status', ['contract_pending', 'contract_signed', 'acknowledgment_pending', 'awaiting_notarization', 'notarization_uploaded', 'awaiting_mailed_notarization']);

        // Partner Program badge counts
        // Partner Intake: pending partner applications from partner_applications table
        const { count: partnerIntakeCount } = await supabase
          .from('partner_applications')
          .select('*', { count: 'exact', head: true })
          .neq('status', 'approved');

        // New Partners Queue: consolidated count of all partners in onboarding
        // This combines: awaiting account, contract pending, ready for cases
        const { data: newPartnerOrgs } = await supabase
          .from('organizations')
          .select(`
            id,
            partner_type,
            master_agreement_document_id,
            organization_members(id),
            cases(id)
          `)
          .eq('is_partner', true)
          .in('account_status', ['active', 'pending_contract'] as const);
        
        // Count partners still in onboarding (no cases yet, excluding referral-only ready partners)
        const newPartnersQueueCount = newPartnerOrgs?.filter(org => {
          const hasCases = org.cases && (org.cases as any[])?.length > 0;
          const isReferralOnly = org.partner_type === 'referral';
          const hasContract = !!org.master_agreement_document_id;
          const hasMembers = org.organization_members && (org.organization_members as any[])?.length > 0;
          
          // Exclude if they have cases already
          if (hasCases) return false;
          
          // Exclude referral-only partners who have completed onboarding (have contract)
          if (isReferralOnly && hasContract && hasMembers) return false;
          
          return true;
        }).length || 0;

        // Partner Cases: cases from partner orgs pending review
        const { data: partnerCasesData } = await supabase
          .from('cases')
          .select(`
            id,
            organization_id,
            organizations!inner(is_partner)
          `)
          .eq('status', 'pending_review');
        
        const partnerCasesCount = partnerCasesData?.filter(c => 
          (c.organizations as any)?.is_partner === true
        ).length || 0;

        // Partner Onboarding: partner cases in onboarding pipeline
        const { data: partnerOnboardingData } = await supabase
          .from('cases')
          .select(`
            id,
            organization_id,
            organizations!inner(is_partner)
          `)
          .in('status', ['acknowledgment_pending', 'awaiting_notarization', 'notarization_uploaded', 'awaiting_mailed_notarization'] as const);
        
        const partnerOnboardingCount = partnerOnboardingData?.filter(c => 
          (c.organizations as any)?.is_partner === true
        ).length || 0;

        // Partner Contract Review: partners needing contracts generated/signed
        const partnerContractReviewCount = newPartnerOrgs?.filter(org => 
          !org.master_agreement_document_id
        ).length || 0;

        // Pending Re-Review: count of rejected cases with unreviewed resubmissions
        // First get all rejected case IDs
        const { data: rejectedCases } = await supabase
          .from('cases')
          .select('id')
          .eq('status', 'rejected');
        
        let pendingReReviewCount = 0;
        if (rejectedCases && rejectedCases.length > 0) {
          const rejectedCaseIds = rejectedCases.map(c => c.id);
          const { data: pendingResubs } = await supabase
            .from('case_resubmissions')
            .select('case_id')
            .in('case_id', rejectedCaseIds)
            .is('reviewed_at', null);
          
          // Count unique cases with pending resubmissions
          const uniqueCaseIds = new Set(pendingResubs?.map(r => r.case_id) || []);
          pendingReReviewCount = uniqueCaseIds.size;
        }

        return {
          intakeQueue,
          bulkSubmissions,
          leadsInbox: leadsInbox + bulkSubmissions,
          partnerApplications,
          contractReview,
          acknowledgmentReview,
          notarizationQueue: adjustedNotarizationQueue,
          caseActivation,
          operationsHub: intakeQueue + bulkSubmissions + leadsInbox + partnerApplications + contractReview + acknowledgmentReview + adjustedNotarizationQueue + caseActivation,
          newClientsQueue: newClientsCount || 0,
          onboardingPipeline: onboardingCount || 0,
          // Partner Program
          partnerIntake: partnerIntakeCount || 0,
          newPartnersQueue: newPartnersQueueCount,
          partnerContractReview: partnerContractReviewCount,
          partnerCases: partnerCasesCount,
          partnerOnboarding: partnerOnboardingCount,
          pendingAcknowledgments,
          pendingContracts,
          // Archive Center
          pendingReReview: pendingReReviewCount,
        };
      } catch (error) {
        console.error('Error fetching sidebar badges:', error);
        return {
          intakeQueue: 0,
          bulkSubmissions: 0,
          leadsInbox: 0,
          partnerApplications: 0,
          contractReview: 0,
          acknowledgmentReview: 0,
          notarizationQueue: 0,
          caseActivation: 0,
          operationsHub: 0,
          newClientsQueue: 0,
          onboardingPipeline: 0,
          partnerIntake: 0,
          newPartnersQueue: 0,
          partnerContractReview: 0,
          partnerCases: 0,
          partnerOnboarding: 0,
          pendingAcknowledgments: 0,
          pendingContracts: 0,
          pendingReReview: 0,
        };
      }
    },
    refetchInterval: 30000,
    staleTime: 25000,
  });
}