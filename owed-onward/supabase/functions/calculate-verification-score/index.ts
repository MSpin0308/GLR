import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id } = await req.json();
    
    if (!case_id) {
      throw new Error('case_id is required');
    }

    console.log(`Calculating verification score for case: ${case_id}`);

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Fetch case data to determine if individual or business and get judgment amount
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('judgment_against_business, original_judgment_amount')
      .eq('id', case_id)
      .single();

    if (caseError) throw caseError;

    const isBusiness = caseData.judgment_against_business || false;
    const judgmentAmount = caseData.original_judgment_amount || 0;

    // Fetch all intelligence leads for this case
    const { data: leads, error: leadsError } = await supabase
      .from('debtor_intelligence_leads')
      .select('*')
      .eq('case_id', case_id);

    if (leadsError) throw leadsError;

    // Fetch all assets for this case
    const { data: assets, error: assetsError } = await supabase
      .from('debtor_assets')
      .select('*')
      .eq('case_id', case_id);

    if (assetsError) throw assetsError;

    // Fetch candidates to check for confirmed debtor
    const { data: candidates } = await supabase
      .from('debtor_candidates')
      .select('classification, match_score, is_confirmed_debtor')
      .eq('case_id', case_id);

    // Calculate individual component scores
    const scores = isBusiness 
      ? calculateBusinessScores(leads, assets)
      : calculateIndividualScores(leads, assets);

    // Enhancement #10: Calculate field-by-field confidence
    const fieldConfidences = calculateFieldConfidences(leads, assets);

    // Calculate composite score based on debtor type
    const compositeScore = calculateCompositeScore(scores, isBusiness);

    // Enhancement #5 & #9: Determine confidence level and uncertainty labels
    const hasConfirmedDebtor = candidates?.some(c => c.is_confirmed_debtor) || false;
    const primaryCount = candidates?.filter(c => c.classification === 'primary').length || 0;
    const highScoreCandidates = candidates?.filter(c => (c.match_score || 0) >= 70 && (c.match_score || 0) <= 85) || [];
    
    const { confidenceLevel, uncertaintyLabel } = getConfidenceLevelWithUncertainty(
      compositeScore, 
      hasConfirmedDebtor, 
      primaryCount,
      highScoreCandidates.length
    );

    // Enhancement #8: Cost-aware tier recommendation
    const tierRecommendation = getCostAwareTierRecommendation(
      compositeScore, 
      leads?.length || 0, 
      judgmentAmount,
      hasConfirmedDebtor,
      primaryCount
    );

    // Prepare scoring breakdown with field confidences
    const scoringBreakdown = {
      scores,
      field_confidences: fieldConfidences,
      total_leads: leads?.length || 0,
      verified_leads: leads?.filter(l => l.status === 'verified').length || 0,
      suggested_leads: leads?.filter(l => l.status === 'suggested').length || 0,
      total_assets: assets?.length || 0,
      verified_assets: assets?.filter(a => a.verified).length || 0,
      calculated_at: new Date().toISOString(),
      debtor_type: isBusiness ? 'business' : 'individual',
      judgment_amount: judgmentAmount,
      uncertainty_label: uncertaintyLabel,
      human_confirmed: hasConfirmedDebtor,
    };

    // Upsert verification score
    const { error: upsertError } = await supabase
      .from('debtor_verification_scores')
      .upsert({
        case_id,
        ...scores,
        composite_score: compositeScore,
        confidence_level: confidenceLevel,
        tier_recommendation: tierRecommendation,
        scoring_breakdown: scoringBreakdown,
        last_calculated_at: new Date().toISOString(),
      }, {
        onConflict: 'case_id'
      });

    if (upsertError) throw upsertError;

    console.log(`Score calculated: ${compositeScore} (${confidenceLevel}) - ${uncertaintyLabel || 'identity_confirmed'}`);

    return new Response(
      JSON.stringify({ 
        success: true,
        composite_score: compositeScore,
        confidence_level: confidenceLevel,
        tier_recommendation: tierRecommendation,
        uncertainty_label: uncertaintyLabel,
        field_confidences: fieldConfidences,
        scores,
        breakdown: scoringBreakdown
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error calculating verification score:', error);
    return new Response(
      JSON.stringify({ 
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});

/**
 * Enhancement #10: Calculate field-by-field confidence scores
 */
function calculateFieldConfidences(leads: any[], assets: any[]) {
  const getFieldConfidence = (leadTypes: string[], requireVerified = false) => {
    const relevantLeads = leads?.filter(l => leadTypes.includes(l.lead_type)) || [];
    if (relevantLeads.length === 0) return { score: 0, status: 'none', count: 0 };
    
    const verified = relevantLeads.filter(l => l.status === 'verified');
    const suggested = relevantLeads.filter(l => l.status === 'suggested');
    const highConfidence = relevantLeads.filter(l => (l.confidence_score || 0) >= 0.7);
    
    let score = 0;
    if (verified.length > 0) score = Math.min(100, 50 + (verified.length * 15));
    else if (suggested.length > 0) score = Math.min(70, 30 + (suggested.length * 10));
    else if (highConfidence.length > 0) score = Math.min(50, 20 + (highConfidence.length * 10));
    else score = Math.min(30, relevantLeads.length * 10);
    
    return {
      score,
      status: verified.length > 0 ? 'verified' : suggested.length > 0 ? 'suggested' : 'pending',
      count: relevantLeads.length,
      verified_count: verified.length
    };
  };

  return {
    identity: getFieldConfidence(['social_profile']),
    employment: getFieldConfidence(['employment']),
    address: getFieldConfidence(['address']),
    property_ownership: {
      ...getFieldConfidence(['property']),
      asset_count: assets?.filter(a => a.asset_type === 'real_property' && a.verified).length || 0
    },
    business_association: getFieldConfidence(['business', 'corporate_officer', 'registered_agent']),
    social_intel: getFieldConfidence(['social_profile']),
    legal_intel: getFieldConfidence(['legal_history', 'bankruptcy']),
    bank_financial: getFieldConfidence(['bank']),
    vehicle: getFieldConfidence(['vehicle']),
    relationships: getFieldConfidence(['relative', 'associate']),
  };
}

// Calculate scores for individual debtors
function calculateIndividualScores(leads: any[], assets: any[]) {
  // Address Score (0-100)
  const addressLeads = leads?.filter(l => l.lead_type === 'address') || [];
  const verifiedAddresses = addressLeads.filter(l => l.status === 'verified');
  const highConfidenceAddresses = addressLeads.filter(l => (l.confidence_score || 0) >= 0.85);
  
  let addressScore = 0;
  if (verifiedAddresses.length > 0) addressScore += 50;
  if (highConfidenceAddresses.length > 0) addressScore += 30;
  if (addressLeads.length >= 2) addressScore += 20;

  // Employment Score (0-100)
  const employmentLeads = leads?.filter(l => l.lead_type === 'employment') || [];
  const verifiedEmployment = employmentLeads.filter(l => l.status === 'verified');
  const highConfidenceEmployment = employmentLeads.filter(l => (l.confidence_score || 0) >= 0.85);
  
  let employmentScore = 0;
  if (verifiedEmployment.length > 0) employmentScore += 60;
  if (highConfidenceEmployment.length > 0) employmentScore += 30;
  if (employmentLeads.some(l => l.data?.employer_address)) employmentScore += 10;

  // Asset Score (0-100)
  const verifiedAssets = assets?.filter(a => a.verified) || [];
  const totalAssets = assets?.length || 0;
  
  let assetScore = 0;
  if (totalAssets > 0) assetScore += 20;
  if (verifiedAssets.length > 0) assetScore += 40;
  if (verifiedAssets.length >= 2) assetScore += 20;
  if (verifiedAssets.length >= 3) assetScore += 20;

  // Identity Score (0-100)
  const hasSSN = leads?.some(l => l.data?.ssn_last4);
  const hasDOB = leads?.some(l => l.data?.dob);
  const hasPhone = leads?.some(l => l.data?.phone);
  const hasEmail = leads?.some(l => l.data?.email);
  const hasPhoto = leads?.some(l => l.data?.photo_url);
  
  let identityScore = 0;
  if (hasSSN) identityScore += 30;
  if (hasDOB) identityScore += 20;
  if (hasPhone) identityScore += 20;
  if (hasEmail) identityScore += 20;
  if (hasPhoto) identityScore += 10;

  return {
    address_score: Math.min(addressScore, 100),
    employment_score: Math.min(employmentScore, 100),
    asset_score: Math.min(assetScore, 100),
    identity_score: Math.min(identityScore, 100),
    corporate_score: 0,
    ucc_score: 0,
    business_asset_score: 0,
  };
}

// Calculate scores for business debtors
function calculateBusinessScores(leads: any[], assets: any[]) {
  const businessLeads = leads?.filter(l => l.lead_type === 'business') || [];
  const officerLeads = leads?.filter(l => l.lead_type === 'corporate_officer') || [];
  const agentLeads = leads?.filter(l => l.lead_type === 'registered_agent') || [];
  
  let corporateScore = 0;
  if (businessLeads.length > 0) corporateScore += 40;
  if (officerLeads.length > 0) corporateScore += 30;
  if (agentLeads.length > 0) corporateScore += 30;

  const uccLeads = leads?.filter(l => l.lead_type === 'ucc_filing') || [];
  
  let uccScore = 0;
  if (uccLeads.length > 0) uccScore += 50;
  if (uccLeads.length >= 2) uccScore += 30;
  if (uccLeads.some(l => l.status === 'verified')) uccScore += 20;

  const businessAssets = assets?.filter(a => a.is_business_property) || [];
  const verifiedBusinessAssets = businessAssets.filter(a => a.verified);
  
  let businessAssetScore = 0;
  if (businessAssets.length > 0) businessAssetScore += 30;
  if (verifiedBusinessAssets.length > 0) businessAssetScore += 40;
  if (verifiedBusinessAssets.length >= 2) businessAssetScore += 30;

  const individualScores = calculateIndividualScores(leads, assets);

  return {
    address_score: individualScores.address_score,
    employment_score: 0,
    asset_score: individualScores.asset_score,
    identity_score: individualScores.identity_score,
    corporate_score: Math.min(corporateScore, 100),
    ucc_score: Math.min(uccScore, 100),
    business_asset_score: Math.min(businessAssetScore, 100),
  };
}

// Calculate composite score
function calculateCompositeScore(scores: any, isBusiness: boolean): number {
  if (isBusiness) {
    const weights = {
      corporate_score: 0.20,
      address_score: 0.15,
      ucc_score: 0.20,
      business_asset_score: 0.25,
      asset_score: 0.10,
      identity_score: 0.10,
    };
    
    return Math.round(
      scores.corporate_score * weights.corporate_score +
      scores.address_score * weights.address_score +
      scores.ucc_score * weights.ucc_score +
      scores.business_asset_score * weights.business_asset_score +
      scores.asset_score * weights.asset_score +
      scores.identity_score * weights.identity_score
    );
  } else {
    const weights = {
      address_score: 0.25,
      employment_score: 0.30,
      asset_score: 0.25,
      identity_score: 0.20,
    };
    
    return Math.round(
      scores.address_score * weights.address_score +
      scores.employment_score * weights.employment_score +
      scores.asset_score * weights.asset_score +
      scores.identity_score * weights.identity_score
    );
  }
}

/**
 * Enhancement #5 & #9: Get confidence level with uncertainty labels
 */
function getConfidenceLevelWithUncertainty(
  score: number, 
  hasConfirmedDebtor: boolean,
  primaryCount: number,
  ambiguousCandidateCount: number
): { confidenceLevel: string; uncertaintyLabel: string | null } {
  
  // Enhancement #6: Human override takes precedence
  if (hasConfirmedDebtor) {
    return { confidenceLevel: 'verified', uncertaintyLabel: null };
  }

  // Enhancement #9: Uncertainty zone labels
  if (primaryCount === 0 && score < 60) {
    return { confidenceLevel: 'pending', uncertaintyLabel: 'identity_unconfirmed' };
  }
  
  if (ambiguousCandidateCount >= 2 && score >= 60 && score < 85) {
    return { confidenceLevel: 'medium', uncertaintyLabel: 'identity_ambiguous' };
  }

  // Enhancement #5: Confidence tier behaviors
  if (score >= 90) return { confidenceLevel: 'verified', uncertaintyLabel: null };
  if (score >= 80) return { confidenceLevel: 'high', uncertaintyLabel: null };
  if (score >= 60) return { confidenceLevel: 'medium', uncertaintyLabel: null };
  if (score >= 30) return { confidenceLevel: 'low', uncertaintyLabel: 'identity_uncertain' };
  return { confidenceLevel: 'pending', uncertaintyLabel: 'identity_unconfirmed' };
}

/**
 * Enhancement #8: Cost-aware tier recommendation based on judgment amount
 */
function getCostAwareTierRecommendation(
  score: number, 
  leadCount: number,
  judgmentAmount: number,
  hasConfirmedDebtor: boolean,
  primaryCount: number
): string {
  // Enhancement #6: Human confirmed = Tier 1
  if (hasConfirmedDebtor) return 'tier_1';

  // Enhancement #5: Score-based rules
  if (score >= 90) return 'tier_1';

  // Enhancement #8: Cost-aware logic
  const isLowValue = judgmentAmount < 3000;
  const isMediumValue = judgmentAmount >= 3000 && judgmentAmount < 15000;
  const isHighValue = judgmentAmount >= 15000;

  // Low value judgment - minimize costs
  if (isLowValue) {
    if (score >= 70) return 'tier_1';
    if (primaryCount === 0) return 'tier_2'; // Identity ambiguous, need skip-trace
    return 'tier_1'; // Stay economical
  }

  // Medium value judgment
  if (isMediumValue) {
    if (score >= 80) return 'tier_1';
    if (score >= 60) return 'tier_2'; // Recommend confirmation
    return 'tier_2';
  }

  // High value judgment - be thorough
  if (isHighValue) {
    if (score >= 90) return 'tier_1';
    if (score >= 70) return 'tier_2'; // Always recommend Tier 2
    if (score < 60) return 'tier_3'; // Suggest premium if uncertainty
    return 'tier_2';
  }

  // Default fallback
  if (score >= 70) return 'tier_1';
  if (leadCount >= 3 && score < 70 && score >= 40) return 'tier_2';
  if (score < 40 || leadCount < 2) return 'tier_3';
  
  return 'tier_1';
}
