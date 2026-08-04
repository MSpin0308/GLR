import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface InvestigationPhase {
  name: string;
  function: string;
  tier: number;
  forPrimary: boolean;
  forSecondary: boolean;
  requiresBusinessMode?: boolean;
  skipIfHighConfidence?: string[]; // Field types to check for high confidence
}

const INVESTIGATION_PHASES: InvestigationPhase[] = [
  // Phase 1: Generate aliases FIRST (always runs)
  { name: 'Generate Name Aliases', function: 'generate-debtor-aliases', tier: 1, forPrimary: true, forSecondary: true },
  
  // Phase 2: Address Validation (always runs)
  { name: 'Address Validation', function: 'validate-address', tier: 1, forPrimary: true, forSecondary: true },
  
  // Phase 3: Core OSINT searches
  { name: 'Employment Search', function: 'osint-employment-search', tier: 1, forPrimary: true, forSecondary: true, skipIfHighConfidence: ['employment'] },
  { name: 'Property Search', function: 'osint-property-search', tier: 1, forPrimary: true, forSecondary: false, skipIfHighConfidence: ['property'] },
  { name: 'County Assessor Search', function: 'osint-county-assessor', tier: 1, forPrimary: true, forSecondary: false },
  { name: 'Address Search', function: 'osint-address-search', tier: 1, forPrimary: true, forSecondary: true, skipIfHighConfidence: ['address'] },
  
  // Phase 4: Deep-dive searches (PRIMARY only)
  { name: 'Social Media Search', function: 'osint-social-search', tier: 1, forPrimary: true, forSecondary: false },
  { name: 'Vehicle Search', function: 'osint-vehicle-search', tier: 1, forPrimary: true, forSecondary: false },
  { name: 'Bank Search', function: 'osint-bank-search', tier: 1, forPrimary: true, forSecondary: false },
  { name: 'Legal Records', function: 'osint-legal-search', tier: 1, forPrimary: true, forSecondary: false },
  { name: 'Relationships Search', function: 'osint-relationships-search', tier: 1, forPrimary: true, forSecondary: false },
  
  // Phase 5: Business Intelligence (only when business mode is active)
  { name: 'State SOS Search', function: 'osint-state-sos-search', tier: 1, forPrimary: true, forSecondary: false, requiresBusinessMode: true },
  { name: 'SEC EDGAR Search', function: 'osint-sec-edgar-search', tier: 1, forPrimary: true, forSecondary: false, requiresBusinessMode: true },
  { name: 'Nonprofit Search', function: 'osint-nonprofit-search', tier: 1, forPrimary: true, forSecondary: false, requiresBusinessMode: true },
  
  // Phase 6: Score candidates
  { name: 'Score Candidates', function: 'score-candidate', tier: 1, forPrimary: true, forSecondary: true },
  
  // Phase 7: Cross-reference analysis
  { name: 'Intelligence Analyzer', function: 'intelligence-analyzer', tier: 1, forPrimary: true, forSecondary: true },
  
  // Phase 8: Calculate verification score
  { name: 'Calculate Verification Score', function: 'calculate-verification-score', tier: 1, forPrimary: true, forSecondary: true },
  
  // Phase 9: Generate viability predictions (only for PRIMARY candidates)
  { name: 'Generate Viability Predictions', function: 'generate-debtor-predictions', tier: 1, forPrimary: true, forSecondary: false },
];

// Smart stop condition check results
interface StopCondition {
  shouldStop: boolean;
  reason: string;
  alertType?: string;
}

// Check for smart stop conditions before continuing investigation
async function checkSmartStopConditions(supabase: any, caseId: string): Promise<StopCondition> {
  // Check for Chapter 7 bankruptcy discharge
  const { data: bankruptcyLeads } = await supabase
    .from('debtor_intelligence_leads')
    .select('data')
    .eq('case_id', caseId)
    .eq('lead_type', 'bankruptcy')
    .eq('status', 'verified');

  if (bankruptcyLeads?.length > 0) {
    for (const lead of bankruptcyLeads) {
      const data = lead.data as any;
      if (data?.chapter === '7' && data?.status === 'discharged') {
        return {
          shouldStop: true,
          reason: 'Chapter 7 bankruptcy discharge detected - debt likely discharged',
          alertType: 'bankruptcy_stop'
        };
      }
    }
  }

  // Check for deceased indicators
  const { data: deceasedLeads } = await supabase
    .from('debtor_intelligence_leads')
    .select('data')
    .eq('case_id', caseId)
    .ilike('data->>deceased', '%true%');

  if (deceasedLeads?.length > 0) {
    return {
      shouldStop: true,
      reason: 'Deceased indicator found - investigation stopped',
      alertType: 'deceased_stop'
    };
  }

  // Check for incarcerated indicators (long-term)
  const { data: legalLeads } = await supabase
    .from('debtor_intelligence_leads')
    .select('data')
    .eq('case_id', caseId)
    .eq('lead_type', 'legal_history')
    .eq('status', 'verified');

  if (legalLeads?.length > 0) {
    for (const lead of legalLeads) {
      const data = lead.data as any;
      if (data?.incarcerated === true && data?.release_date) {
        const releaseDate = new Date(data.release_date);
        const yearsUntilRelease = (releaseDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24 * 365);
        if (yearsUntilRelease > 2) {
          return {
            shouldStop: true,
            reason: `Incarcerated with release date ${data.release_date} (>2 years) - flagging for later`,
            alertType: 'incarceration_hold'
          };
        }
      }
    }
  }

  return { shouldStop: false, reason: '' };
}

// Check if a field type already has high confidence from multiple sources
async function checkHighConfidenceField(supabase: any, caseId: string, fieldTypes: string[]): Promise<boolean> {
  for (const fieldType of fieldTypes) {
    const { data: leads, count } = await supabase
      .from('debtor_intelligence_leads')
      .select('confidence_score, source', { count: 'exact' })
      .eq('case_id', caseId)
      .eq('lead_type', fieldType)
      .eq('status', 'verified')
      .gte('confidence_score', 0.85);

    // If we have 2+ high-confidence verified leads from different sources, skip
    if (count && count >= 2) {
      const uniqueSources = new Set(leads?.map((l: any) => l.source));
      if (uniqueSources.size >= 2) {
        return true;
      }
    }
  }
  return false;
}

// Detect if business mode should be activated based on case data or discovered leads
async function detectBusinessMode(supabase: any, caseId: string, caseData: any): Promise<boolean> {
  // Check if case is explicitly flagged as business judgment
  if (caseData.judgment_against_business) {
    return true;
  }

  // Check if property search found commercial property
  const { data: propertyLeads } = await supabase
    .from('debtor_intelligence_leads')
    .select('data')
    .eq('case_id', caseId)
    .eq('lead_type', 'property');

  if (propertyLeads?.length > 0) {
    for (const lead of propertyLeads) {
      const data = lead.data as any;
      if (data?.property_type === 'commercial' || data?.property_type === 'business') {
        return true;
      }
    }
  }

  // Check if debtor name looks like a business
  const businessIndicators = ['LLC', 'INC', 'CORP', 'LTD', 'CO.', 'COMPANY', 'ENTERPRISES', 'PARTNERS', 'GROUP'];
  const debtorName = (caseData.debtor_name || '').toUpperCase();
  for (const indicator of businessIndicators) {
    if (debtorName.includes(indicator)) {
      return true;
    }
  }

  return false;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, user_id, mode = 'full', candidate_id } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Starting ${mode} investigation for case: ${case_id}`);

    // Get case data
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    const results: Array<{ phase: string; success: boolean; message: string; leads_found?: number; skipped?: boolean; skip_reason?: string }> = [];
    let totalLeadsFound = 0;
    let hasError = false;
    let investigationStopped = false;
    let stopReason = '';

    // Detect business mode
    let isBusinessMode = await detectBusinessMode(supabase, case_id, caseData);
    console.log(`Business mode: ${isBusinessMode ? 'ACTIVE' : 'inactive'}`);

    // Determine which phases to run based on mode
    let phasesToRun: InvestigationPhase[];
    
    if (mode === 'aliases_only') {
      phasesToRun = INVESTIGATION_PHASES.filter(p => p.function === 'generate-debtor-aliases');
    } else if (mode === 'tier1_only') {
      phasesToRun = INVESTIGATION_PHASES.filter(p => p.tier === 1);
    } else if (mode === 'primary_only') {
      phasesToRun = INVESTIGATION_PHASES.filter(p => p.forPrimary);
    } else if (mode === 'secondary_only') {
      phasesToRun = INVESTIGATION_PHASES.filter(p => p.forSecondary);
    } else {
      phasesToRun = INVESTIGATION_PHASES;
    }

    console.log(`Running ${phasesToRun.length} investigation phases`);

    // Run phases sequentially with gating logic
    for (const phase of phasesToRun) {
      // Check smart stop conditions after legal search
      if (phase.function === 'osint-relationships-search') {
        const stopCondition = await checkSmartStopConditions(supabase, case_id);
        if (stopCondition.shouldStop) {
          console.log(`SMART STOP: ${stopCondition.reason}`);
          investigationStopped = true;
          stopReason = stopCondition.reason;

          // Create alert for the stop condition
          if (stopCondition.alertType) {
            await supabase.from('debtor_alerts').insert({
              case_id,
              alert_type: stopCondition.alertType,
              alert_message: stopCondition.reason,
              status: 'unread'
            });
          }

          results.push({
            phase: 'Smart Stop Check',
            success: true,
            message: stopCondition.reason,
            skipped: false
          });

          break; // Stop the investigation
        }
      }

      // Skip business-only phases if not in business mode
      if (phase.requiresBusinessMode && !isBusinessMode) {
        console.log(`Skipping ${phase.name} - business mode not active`);
        results.push({
          phase: phase.name,
          success: true,
          message: 'Skipped - business mode not active',
          skipped: true,
          skip_reason: 'not_business_mode'
        });
        continue;
      }

      // Smart skip: Check if field already has high confidence from multiple sources
      if (phase.skipIfHighConfidence && phase.skipIfHighConfidence.length > 0) {
        const hasHighConfidence = await checkHighConfidenceField(supabase, case_id, phase.skipIfHighConfidence);
        if (hasHighConfidence) {
          console.log(`Skipping ${phase.name} - already have high confidence data from multiple sources`);
          results.push({
            phase: phase.name,
            success: true,
            message: 'Skipped - high confidence data already exists from 2+ sources',
            skipped: true,
            skip_reason: 'high_confidence_exists'
          });
          continue;
        }
      }

      try {
        console.log(`Running phase: ${phase.name}`);

        const body: Record<string, unknown> = {
          case_id,
          user_id: user_id || null,
        };

        // Add function-specific parameters
        if (phase.function === 'generate-debtor-aliases') {
          body.debtor_name = caseData.debtor_name;
          body.is_business = isBusinessMode;
        } else if (phase.function === 'osint-property-search') {
          body.address = caseData.debtor_address_line1;
          body.city = caseData.debtor_city;
          body.state = caseData.debtor_state;
          body.zip = caseData.debtor_zip_code;
        } else if (phase.function === 'osint-county-assessor') {
          body.county = caseData.debtor_county;
          body.state = caseData.debtor_state || caseData.judgment_state;
          body.address = caseData.debtor_address_line1;
        } else if (phase.function === 'osint-state-sos-search') {
          body.business_name = caseData.debtor_name;
          body.state = caseData.debtor_state || caseData.judgment_state;
        } else if (phase.function === 'osint-sec-edgar-search') {
          body.company_name = caseData.debtor_name;
        } else if (phase.function === 'osint-nonprofit-search') {
          body.organization_name = caseData.debtor_name;
        }

        const { data, error } = await supabase.functions.invoke(phase.function, { body });

        if (error) {
          console.error(`Phase ${phase.name} failed:`, error);
          results.push({
            phase: phase.name,
            success: false,
            message: error.message || 'Unknown error'
          });
          continue;
        }

        const leadsFound = data?.leads_found || data?.aliases_generated || data?.scored || data?.analyzed || 0;
        totalLeadsFound += leadsFound;

        results.push({
          phase: phase.name,
          success: true,
          message: data?.message || `Completed successfully`,
          leads_found: leadsFound
        });

        console.log(`Phase ${phase.name} complete: ${leadsFound} items processed`);

        // After property search, re-check business mode
        if (phase.function === 'osint-property-search') {
          const newBusinessMode = await detectBusinessMode(supabase, case_id, caseData);
          if (newBusinessMode && !isBusinessMode) {
            console.log('Business mode activated based on property search results');
            isBusinessMode = true;
          }
        }

        // Small delay between phases to avoid overwhelming the system
        await new Promise(resolve => setTimeout(resolve, 300));

      } catch (phaseError) {
        console.error(`Phase ${phase.name} error:`, phaseError);
        results.push({
          phase: phase.name,
          success: false,
          message: phaseError instanceof Error ? phaseError.message : 'Unknown error'
        });
        hasError = true;
      }
    }

    // After all phases, check for tier recommendation (only if not stopped early)
    let tierRecommendation = 'tier_1';
    let tierReason = '';
    let primaryCount = 0;

    if (!investigationStopped) {
      const { data: verificationScore } = await supabase
        .from('debtor_verification_scores')
        .select('composite_score')
        .eq('case_id', case_id)
        .maybeSingle();

      const { data: candidates } = await supabase
        .from('debtor_candidates')
        .select('classification, match_score')
        .eq('case_id', case_id);

      primaryCount = candidates?.filter((c: any) => c.classification === 'primary').length || 0;
      const hasPrimary = primaryCount > 0;
      const hasMultipleSimilar = candidates?.filter((c: any) => (c.match_score || 0) >= 70 && (c.match_score || 0) <= 85).length || 0;
      const compositeScore = verificationScore?.composite_score || 0;

      // Determine tier recommendation
      if (!hasPrimary || compositeScore < 70) {
        tierRecommendation = 'tier_2';
        tierReason = 'No PRIMARY candidate found or verification score below 70%';
      } else if (hasMultipleSimilar >= 2) {
        tierRecommendation = 'tier_2';
        tierReason = 'Multiple candidates with similar scores (70-85) need disambiguation';
      }

      // Update verification score with tier recommendation
      if (verificationScore) {
        await supabase
          .from('debtor_verification_scores')
          .update({ tier_recommendation: tierRecommendation })
          .eq('case_id', case_id);
      }

      // Create alert if Tier 2 recommended
      if (tierRecommendation === 'tier_2') {
        await supabase.from('debtor_alerts').insert({
          case_id,
          alert_type: 'tier_recommendation',
          alert_message: `Tier 2 investigation recommended: ${tierReason}`,
          status: 'unread'
        });
      }
    } else {
      tierRecommendation = 'stopped';
      tierReason = stopReason;
    }

    // Calculate summary stats
    const phasesCompleted = results.filter(r => r.success && !r.skipped).length;
    const phasesSkipped = results.filter(r => r.skipped).length;

    // Log the full investigation
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'research',
      description: investigationStopped 
        ? `Investigation stopped: ${stopReason}. ${phasesCompleted} phases completed before stop.`
        : `Full investigation completed: ${phasesCompleted}/${results.length} phases run (${phasesSkipped} skipped), ${totalLeadsFound} total items found. Business mode: ${isBusinessMode ? 'YES' : 'NO'}. Tier recommendation: ${tierRecommendation.toUpperCase()}`,
      performed_by: user_id || null,
      internal_only: false
    });

    console.log(`Investigation complete for case ${case_id}. Stopped: ${investigationStopped}. Tier recommendation: ${tierRecommendation}`);

    return new Response(
      JSON.stringify({
        success: !hasError && !investigationStopped,
        investigation_stopped: investigationStopped,
        stop_reason: stopReason,
        business_mode: isBusinessMode,
        phases_completed: phasesCompleted,
        phases_skipped: phasesSkipped,
        phases_total: results.length,
        total_leads_found: totalLeadsFound,
        tier_recommendation: tierRecommendation,
        tier_reason: tierReason,
        primary_candidates: primaryCount,
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in run-full-investigation:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
