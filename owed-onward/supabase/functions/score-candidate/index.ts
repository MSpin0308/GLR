import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.39.3";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// =========================================
// EXPANDED ANCHOR PROFILE - ALL 100+ FIELDS
// =========================================
interface AnchorProfile {
  // Identity
  name: string;
  first_name?: string;
  middle_name?: string;
  last_name?: string;
  name_suffix?: string;
  dob?: string;
  ssn_last4?: string;
  ssn_full?: string;
  gender?: string;
  driver_license?: string;
  driver_license_state?: string;
  aliases?: string[];
  nicknames?: string;
  maiden_name?: string;
  former_names?: string;
  
  // Contact
  email?: string;
  phone?: string;
  phones?: { number: string; type?: string }[];
  
  // Addresses
  address?: string;
  city?: string;
  state?: string;
  zip?: string;
  county?: string;
  prior_addresses?: { address: string; city?: string; state?: string; dates?: string }[];
  
  // Employment
  employer?: string;
  employer_address?: string;
  employer_phone?: string;
  industry?: string;
  certifications?: string;
  is_gig_worker?: boolean;
  work_locations?: string;
  work_schedule?: string;
  prior_employers?: { name: string; industry?: string; dates?: string }[];
  
  // Relationships
  spouse_name?: string;
  ex_spouse_name?: string;
  parents_names?: string;
  adult_children?: string;
  roommates?: string;
  known_associates?: string;
  coworker_names?: string;
  
  // Vehicles
  vehicles?: { make?: string; model?: string; year?: string; color?: string; plate?: string; vin?: string }[];
  vehicle_make?: string;
  vehicle_model?: string;
  vehicle_year?: string;
  vehicle_color?: string;
  vehicle_plate?: string;
  vehicle_vin?: string;
  commercial_vehicles?: string;
  recreational_vehicles?: string;
  
  // Social/Digital
  social_profiles?: { platform: string; handle?: string; url?: string }[];
  facebook_url?: string;
  linkedin_url?: string;
  instagram_handle?: string;
  other_social?: string;
  payment_app_usernames?: string;
  
  // Lifestyle
  hobbies?: string;
  organizations?: string;
  gyms?: string;
  favorite_locations?: string;
  travel_patterns?: string;
  churches?: string;
  
  // Business
  owns_business?: boolean;
  business_name?: string;
  business_type?: string;
  business_ein?: string;
  business_officers?: any[];
  registered_agent_name?: string;
  registered_agent_address?: string;
  
  // Legal/History
  has_bankruptcy?: boolean;
  bankruptcy_chapter?: string;
  prior_judgments?: boolean;
  prior_garnishments?: string;
  prior_levies?: string;
  known_court_cases?: string;
  known_divorces?: string;
  
  // Financial
  known_bank_name?: string;
  bounced_check_bank?: string;
  direct_deposit_bank?: string;
}

interface CandidateData {
  name: string;
  city?: string;
  state?: string;
  address?: string;
  dob?: string;
  age?: number;
  spouse_name?: string;
  employer?: string;
  industry?: string;
  ssn_last4?: string;
  phone?: string;
  email?: string;
  
  // Extended fields for 9-category scoring
  vehicles?: { make?: string; model?: string; plate?: string }[];
  vehicle_make?: string;
  vehicle_model?: string;
  social_profiles?: { platform: string; handle?: string; url?: string }[];
  facebook_url?: string;
  linkedin_url?: string;
  business_name?: string;
  owns_business?: boolean;
  relatives?: string[];
  associates?: string[];
  hobbies?: string;
  organizations?: string;
  has_bankruptcy?: boolean;
  prior_addresses?: { address: string; city?: string; state?: string }[];
  
  // Recency data
  last_seen?: string;
  data_date?: string;
}

// =========================================
// 9-CATEGORY SUB-SCORES
// =========================================
interface CategoryScores {
  identity_score: number;
  relationship_score: number;
  address_score: number;
  employment_score: number;
  business_score: number;
  vehicle_score: number;
  social_contact_score: number;
  lifestyle_score: number;
  legal_history_score: number;
}

interface CategoryBreakdown {
  category: string;
  score: number;
  maxScore: number;
  factors: string[];
}

interface ScoringResult {
  score: number;
  classification: 'primary' | 'secondary' | 'low' | 'pending';
  matching_factors: string[];
  disqualifying_factors: string[];
  anchor_comparison: Record<string, any>;
  recency_factor: number;
  negative_evidence_penalty: number;
  selection_reason?: string[];
  rejection_reason?: string[];
  category_scores?: CategoryScores;
  category_breakdown?: CategoryBreakdown[];
}

// Category weights for final score calculation
const CATEGORY_WEIGHTS = {
  identity: 0.20,
  relationship: 0.15,
  address: 0.15,
  employment: 0.15,
  business: 0.08,
  vehicle: 0.07,
  social_contact: 0.08,
  lifestyle: 0.07,
  legal_history: 0.05
};

/**
 * Calculate recency factor based on data age
 */
function calculateRecencyFactor(dataDate: string | undefined): { factor: number; label: string } {
  if (!dataDate) return { factor: 0.7, label: 'unknown_age' };
  
  const date = new Date(dataDate);
  const now = new Date();
  const yearsDiff = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24 * 365);
  
  if (yearsDiff <= 2) {
    return { factor: 1.0, label: 'recent (0-2 years)' };
  } else if (yearsDiff <= 7) {
    return { factor: 0.7, label: 'moderate (3-7 years)' };
  } else {
    return { factor: 0.4, label: 'outdated (8+ years)' };
  }
}

// =========================================
// CATEGORY SCORING FUNCTIONS
// =========================================

function scoreIdentityCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Name matching (up to 30 points)
  const normalizedAnchorName = anchor.name?.toLowerCase().trim() || '';
  const normalizedCandidateName = candidate.name?.toLowerCase().trim() || '';
  
  if (normalizedCandidateName === normalizedAnchorName) {
    score += 30;
    factors.push('+30 Exact name match');
  } else {
    const anchorParts = normalizedAnchorName.split(' ').filter(p => p.length > 1);
    const candidateParts = normalizedCandidateName.split(' ').filter(p => p.length > 1);
    const sharedParts = anchorParts.filter(p => candidateParts.includes(p));
    if (sharedParts.length >= 2) {
      score += 20;
      factors.push('+20 First + Last name match');
    }
  }

  // Middle name check
  if (anchor.middle_name && candidate.name) {
    const candidateParts = candidate.name.toLowerCase().split(' ').filter(p => p.length > 0);
    if (candidateParts.length >= 3) {
      const candidateMiddle = candidateParts.slice(1, -1).join(' ').trim();
      if (candidateMiddle && anchor.middle_name.toLowerCase().startsWith(candidateMiddle[0])) {
        score += 10;
        factors.push('+10 Middle initial matches');
      } else if (candidateMiddle && !anchor.middle_name.toLowerCase().startsWith(candidateMiddle[0])) {
        score -= 30;
        factors.push('-30 Middle name CONFLICTS');
      }
    }
  }

  // DOB match (up to 25 points)
  if (anchor.dob && candidate.dob) {
    if (anchor.dob === candidate.dob) {
      score += 25;
      factors.push('+25 Exact DOB match');
    } else {
      score -= 30;
      factors.push('-30 DOB CONFLICTS');
    }
  } else if (candidate.age && anchor.dob) {
    const anchorAge = new Date().getFullYear() - new Date(anchor.dob).getFullYear();
    const ageDiff = Math.abs(anchorAge - candidate.age);
    if (ageDiff <= 2) {
      score += 15;
      factors.push('+15 Age within 2 years');
    } else if (ageDiff > 10) {
      score -= 25;
      factors.push('-25 Age differs >10 years');
    }
  }

  // SSN match (up to 35 points - strongest signal)
  if (anchor.ssn_last4 && candidate.ssn_last4) {
    if (anchor.ssn_last4 === candidate.ssn_last4) {
      score += 35;
      factors.push('+35 SSN last 4 MATCH (strongest)');
    } else {
      score -= 35;
      factors.push('-35 SSN last 4 CONFLICTS');
    }
  }

  // Alias match
  const allAliases = [...(anchor.aliases || []), anchor.nicknames || '', anchor.maiden_name || '', anchor.former_names || '']
    .filter(a => a)
    .map(a => a.toLowerCase().trim());
  
  if (allAliases.some(alias => normalizedCandidateName.includes(alias) || alias.includes(normalizedCandidateName))) {
    score += 15;
    factors.push('+15 Matches known alias');
  }

  return { category: 'identity', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreRelationshipCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Spouse name match (up to 25 points)
  if (anchor.spouse_name && candidate.spouse_name) {
    const anchorSpouse = anchor.spouse_name.toLowerCase().trim();
    const candidateSpouse = candidate.spouse_name.toLowerCase().trim();
    if (anchorSpouse.includes(candidateSpouse) || candidateSpouse.includes(anchorSpouse)) {
      score += 25;
      factors.push(`+25 Spouse name match: ${candidate.spouse_name}`);
    } else {
      score -= 15;
      factors.push(`-15 Spouse name CONFLICTS`);
    }
  }

  // Relatives overlap
  if (candidate.relatives && candidate.relatives.length > 0) {
    const anchorRelatives = [
      anchor.parents_names, 
      anchor.adult_children, 
      anchor.ex_spouse_name,
      anchor.roommates
    ].filter(r => r).map(r => r!.toLowerCase());
    
    const matches = candidate.relatives.filter(rel => 
      anchorRelatives.some(ar => ar.includes(rel.toLowerCase()) || rel.toLowerCase().includes(ar))
    );
    
    if (matches.length > 0) {
      score += 20;
      factors.push(`+20 Relatives overlap: ${matches.join(', ')}`);
    }
  }

  // Associates/coworkers overlap
  if (candidate.associates && anchor.known_associates) {
    const anchorAssociates = anchor.known_associates.toLowerCase();
    const matches = candidate.associates.filter(a => anchorAssociates.includes(a.toLowerCase()));
    if (matches.length > 0) {
      score += 15;
      factors.push(`+15 Associates overlap`);
    }
  }

  // If no relationship data to compare
  if (score === 0 && !anchor.spouse_name && !anchor.parents_names && !anchor.known_associates) {
    score = 50; // Neutral - no data to compare
    factors.push('○ No relationship data to compare');
  }

  return { category: 'relationship', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreAddressCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Same city (25 points)
  if (anchor.city && candidate.city) {
    if (anchor.city.toLowerCase().trim() === candidate.city.toLowerCase().trim()) {
      score += 25;
      factors.push(`+25 Same city: ${candidate.city}`);
    }
  }

  // Same state (15 points)
  if (anchor.state && candidate.state) {
    const anchorState = anchor.state.toUpperCase().trim();
    const candidateState = candidate.state.toUpperCase().trim();
    if (anchorState === candidateState) {
      score += 15;
      factors.push(`+15 Same state: ${candidate.state}`);
    } else {
      // Check if relocation is plausible
      const neighboringStates: Record<string, string[]> = {
        'WI': ['MI', 'IN', 'IL', 'MN', 'IA'],
        'MI': ['WI', 'IN', 'OH', 'IL'],
        'IN': ['MI', 'IL', 'OH', 'KY', 'WI'],
        'IL': ['WI', 'IN', 'MO', 'IA', 'MI'],
        'MN': ['WI', 'IA', 'ND', 'SD'],
      };
      
      const neighbors = neighboringStates[anchorState] || [];
      if (neighbors.includes(candidateState)) {
        score += 5;
        factors.push(`+5 Neighboring state: ${candidate.state}`);
      } else {
        score -= 20;
        factors.push(`-20 Distant state with no overlap: ${candidate.state}`);
      }
    }
  }

  // Address match (20 points)
  if (anchor.address && candidate.address) {
    const anchorAddr = anchor.address.toLowerCase().replace(/[^a-z0-9]/g, '');
    const candidateAddr = candidate.address.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (anchorAddr.includes(candidateAddr) || candidateAddr.includes(anchorAddr)) {
      score += 20;
      factors.push('+20 Address matches');
    }
  }

  // Prior address overlap
  if (candidate.prior_addresses && anchor.prior_addresses) {
    const anchorCities = anchor.prior_addresses.map(a => a.city?.toLowerCase()).filter(c => c);
    const candidateCities = candidate.prior_addresses.map(a => a.city?.toLowerCase()).filter(c => c);
    const overlap = anchorCities.filter(c => candidateCities.includes(c));
    if (overlap.length > 0) {
      score += 15;
      factors.push(`+15 Prior address cities overlap: ${overlap.join(', ')}`);
    }
  }

  return { category: 'address', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreEmploymentCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Employer match (25 points)
  if (anchor.employer && candidate.employer) {
    const anchorEmployer = anchor.employer.toLowerCase().trim();
    const candidateEmployer = candidate.employer.toLowerCase().trim();
    if (anchorEmployer.includes(candidateEmployer) || candidateEmployer.includes(anchorEmployer)) {
      score += 25;
      factors.push(`+25 Employer match: ${candidate.employer}`);
    }
  }

  // Industry match (15 points)
  if (anchor.industry && candidate.industry) {
    const anchorIndustry = anchor.industry.toLowerCase();
    const candidateIndustry = candidate.industry.toLowerCase();
    if (anchorIndustry.includes(candidateIndustry) || candidateIndustry.includes(anchorIndustry)) {
      score += 15;
      factors.push(`+15 Industry match: ${candidate.industry}`);
    }
  }

  // Prior employer overlap
  if (anchor.prior_employers && candidate.employer) {
    const priorMatch = anchor.prior_employers.some(pe => 
      pe.name.toLowerCase().includes(candidate.employer!.toLowerCase()) ||
      candidate.employer!.toLowerCase().includes(pe.name.toLowerCase())
    );
    if (priorMatch) {
      score += 20;
      factors.push('+20 Matches prior employer');
    }
  }

  // If no employment data to compare
  if (score === 0 && !anchor.employer && !anchor.industry) {
    score = 50;
    factors.push('○ No employment data to compare');
  }

  return { category: 'employment', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreBusinessCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Business name match
  if (anchor.business_name && candidate.business_name) {
    if (anchor.business_name.toLowerCase() === candidate.business_name.toLowerCase()) {
      score += 30;
      factors.push(`+30 Business name match: ${candidate.business_name}`);
    }
  }

  // Both own business
  if (anchor.owns_business && candidate.owns_business) {
    score += 15;
    factors.push('+15 Both own business');
  }

  // If no business data to compare
  if (!anchor.business_name && !anchor.owns_business) {
    score = 50;
    factors.push('○ No business data to compare');
  }

  return { category: 'business', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreVehicleCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // VIN or plate match (strongest)
  const anchorVehicles = anchor.vehicles || [];
  const candidateVehicles = candidate.vehicles || [];
  
  // Check individual vehicle fields too
  if (anchor.vehicle_plate && candidate.vehicle_make) {
    anchorVehicles.push({ 
      make: anchor.vehicle_make, 
      model: anchor.vehicle_model, 
      plate: anchor.vehicle_plate 
    });
  }

  for (const av of anchorVehicles) {
    for (const cv of candidateVehicles) {
      if (av.plate && cv.plate && av.plate === cv.plate) {
        score += 40;
        factors.push(`+40 License plate MATCH: ${av.plate}`);
      }
      if (av.make && cv.make && av.make.toLowerCase() === cv.make.toLowerCase()) {
        score += 10;
        factors.push(`+10 Vehicle make match: ${av.make}`);
        if (av.model && cv.model && av.model.toLowerCase() === cv.model.toLowerCase()) {
          score += 10;
          factors.push(`+10 Vehicle model match: ${av.model}`);
        }
      }
    }
  }

  // If no vehicle data to compare
  if (score === 0 && anchorVehicles.length === 0) {
    score = 50;
    factors.push('○ No vehicle data to compare');
  }

  return { category: 'vehicle', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreSocialContactCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Email match
  if (anchor.email && candidate.email) {
    if (anchor.email.toLowerCase() === candidate.email.toLowerCase()) {
      score += 30;
      factors.push('+30 Email MATCH');
    }
  }

  // Phone match
  if (anchor.phone && candidate.phone) {
    const anchorDigits = anchor.phone.replace(/\D/g, '');
    const candidateDigits = candidate.phone.replace(/\D/g, '');
    if (anchorDigits === candidateDigits) {
      score += 25;
      factors.push('+25 Phone number MATCH');
    } else if (anchorDigits.slice(-4) === candidateDigits.slice(-4)) {
      score += 10;
      factors.push('+10 Phone last 4 digits match');
    }
  }

  // Social profile match
  const anchorSocial = anchor.social_profiles || [];
  if (anchor.facebook_url) anchorSocial.push({ platform: 'facebook', url: anchor.facebook_url });
  if (anchor.linkedin_url) anchorSocial.push({ platform: 'linkedin', url: anchor.linkedin_url });
  if (anchor.instagram_handle) anchorSocial.push({ platform: 'instagram', handle: anchor.instagram_handle });

  const candidateSocial = candidate.social_profiles || [];
  if (candidate.facebook_url) candidateSocial.push({ platform: 'facebook', url: candidate.facebook_url });
  if (candidate.linkedin_url) candidateSocial.push({ platform: 'linkedin', url: candidate.linkedin_url });

  for (const as of anchorSocial) {
    for (const cs of candidateSocial) {
      if (as.platform === cs.platform) {
        if ((as.handle && cs.handle && as.handle.toLowerCase() === cs.handle.toLowerCase()) ||
            (as.url && cs.url && as.url === cs.url)) {
          score += 25;
          factors.push(`+25 ${as.platform} profile MATCH`);
        }
      }
    }
  }

  // If no social/contact data
  if (score === 0 && !anchor.email && !anchor.phone && anchorSocial.length === 0) {
    score = 50;
    factors.push('○ No social/contact data to compare');
  }

  return { category: 'social_contact', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreLifestyleCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Hobbies overlap
  if (anchor.hobbies && candidate.hobbies) {
    const anchorHobbies = anchor.hobbies.toLowerCase().split(/[,;]/).map(h => h.trim());
    const candidateHobbies = candidate.hobbies.toLowerCase().split(/[,;]/).map(h => h.trim());
    const overlap = anchorHobbies.filter(h => candidateHobbies.some(ch => ch.includes(h) || h.includes(ch)));
    if (overlap.length > 0) {
      score += 25;
      factors.push(`+25 Hobbies overlap: ${overlap.join(', ')}`);
    }
  }

  // Organizations overlap
  if (anchor.organizations && candidate.organizations) {
    const anchorOrgs = anchor.organizations.toLowerCase();
    const candidateOrgs = candidate.organizations.toLowerCase();
    if (anchorOrgs.includes(candidateOrgs) || candidateOrgs.includes(anchorOrgs)) {
      score += 20;
      factors.push('+20 Organizations overlap');
    }
  }

  // If no lifestyle data
  if (score === 0 && !anchor.hobbies && !anchor.organizations && !anchor.favorite_locations) {
    score = 50;
    factors.push('○ No lifestyle data to compare');
  }

  return { category: 'lifestyle', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

function scoreLegalHistoryCategory(anchor: AnchorProfile, candidate: CandidateData): CategoryBreakdown {
  let score = 0;
  const maxScore = 100;
  const factors: string[] = [];

  // Bankruptcy match
  if (anchor.has_bankruptcy && candidate.has_bankruptcy) {
    score += 25;
    factors.push('+25 Both have bankruptcy history');
  }

  // If no legal history data
  if (!anchor.has_bankruptcy && !anchor.prior_judgments && !anchor.known_court_cases) {
    score = 50;
    factors.push('○ No legal history data to compare');
  }

  return { category: 'legal_history', score: Math.max(0, Math.min(score, maxScore)), maxScore, factors };
}

/**
 * Calculate negative evidence penalty
 */
function calculateNegativeEvidencePenalty(
  anchor: AnchorProfile, 
  candidate: CandidateData,
  matchingFactors: string[],
  disqualifyingFactors: string[]
): { penalty: number; contradictions: string[] } {
  let penalty = 0;
  const contradictions: string[] = [];

  // DOB contradiction (severe - 35 points)
  if (anchor.dob && candidate.dob && anchor.dob !== candidate.dob) {
    const anchorDate = new Date(anchor.dob);
    const candidateDate = new Date(candidate.dob);
    const daysDiff = Math.abs(anchorDate.getTime() - candidateDate.getTime()) / (1000 * 60 * 60 * 24);
    
    if (daysDiff > 365) {
      penalty += 35;
      contradictions.push(`DOB contradiction: ${candidate.dob} vs anchor ${anchor.dob} (-35)`);
    }
  }

  // State/location contradiction (30 points)
  if (anchor.state && candidate.state) {
    const anchorState = anchor.state.toUpperCase();
    const candidateState = candidate.state.toUpperCase();
    const distantStates: Record<string, string[]> = {
      'MI': ['CA', 'TX', 'FL', 'AZ', 'WA', 'OR', 'NV'],
      'WI': ['CA', 'TX', 'FL', 'AZ', 'WA', 'OR', 'NV'],
      'IL': ['CA', 'WA', 'OR', 'FL', 'AZ'],
      'IN': ['CA', 'WA', 'OR', 'AZ', 'NV'],
    };
    
    if (anchorState !== candidateState) {
      const farStates = distantStates[anchorState] || [];
      if (farStates.includes(candidateState)) {
        penalty += 30;
        contradictions.push(`Distant state with no relocation evidence: ${candidateState} (-30)`);
      }
    }
  }

  // Spouse/family contradiction (20 points)
  if (anchor.spouse_name && candidate.spouse_name) {
    const anchorSpouse = anchor.spouse_name.toLowerCase().trim();
    const candidateSpouse = candidate.spouse_name.toLowerCase().trim();
    if (!anchorSpouse.includes(candidateSpouse) && !candidateSpouse.includes(anchorSpouse)) {
      penalty += 20;
      contradictions.push(`Spouse name conflict: ${candidate.spouse_name} vs ${anchor.spouse_name} (-20)`);
    }
  }

  // Non-overlapping address history (20 points)
  if (anchor.prior_addresses && anchor.prior_addresses.length > 0 && 
      candidate.prior_addresses && candidate.prior_addresses.length > 0) {
    const anchorCities = anchor.prior_addresses.map(a => a.city?.toLowerCase()).filter(c => c);
    const candidateCities = candidate.prior_addresses.map(a => a.city?.toLowerCase()).filter(c => c);
    const overlap = anchorCities.filter(c => candidateCities.includes(c));
    if (overlap.length === 0 && anchorCities.length > 0 && candidateCities.length > 0) {
      penalty += 20;
      contradictions.push('No overlapping address history (-20)');
    }
  }

  return { penalty, contradictions };
}

/**
 * Score a candidate against the anchor profile using 9-category system
 */
function scoreCandidate(
  anchor: AnchorProfile, 
  candidate: CandidateData, 
  aliases: string[] = [],
  leadRecencyData?: { last_seen?: string; data_date?: string }
): ScoringResult {
  const matchingFactors: string[] = [];
  const disqualifyingFactors: string[] = [];
  const selectionReasons: string[] = [];
  const rejectionReasons: string[] = [];

  // Calculate all 9 category scores
  const identityBreakdown = scoreIdentityCategory(anchor, candidate);
  const relationshipBreakdown = scoreRelationshipCategory(anchor, candidate);
  const addressBreakdown = scoreAddressCategory(anchor, candidate);
  const employmentBreakdown = scoreEmploymentCategory(anchor, candidate);
  const businessBreakdown = scoreBusinessCategory(anchor, candidate);
  const vehicleBreakdown = scoreVehicleCategory(anchor, candidate);
  const socialContactBreakdown = scoreSocialContactCategory(anchor, candidate);
  const lifestyleBreakdown = scoreLifestyleCategory(anchor, candidate);
  const legalHistoryBreakdown = scoreLegalHistoryCategory(anchor, candidate);

  const categoryBreakdown: CategoryBreakdown[] = [
    identityBreakdown,
    relationshipBreakdown,
    addressBreakdown,
    employmentBreakdown,
    businessBreakdown,
    vehicleBreakdown,
    socialContactBreakdown,
    lifestyleBreakdown,
    legalHistoryBreakdown
  ];

  // Collect all factors
  categoryBreakdown.forEach(cb => {
    cb.factors.forEach(f => {
      if (f.startsWith('+')) {
        matchingFactors.push(f);
        if (f.includes('MATCH') || f.includes('match')) {
          selectionReasons.push(f.replace(/^\+\d+\s*/, ''));
        }
      } else if (f.startsWith('-')) {
        disqualifyingFactors.push(f);
        rejectionReasons.push(f.replace(/^-\d+\s*/, ''));
      }
    });
  });

  // Calculate weighted final score
  const categoryScores: CategoryScores = {
    identity_score: identityBreakdown.score,
    relationship_score: relationshipBreakdown.score,
    address_score: addressBreakdown.score,
    employment_score: employmentBreakdown.score,
    business_score: businessBreakdown.score,
    vehicle_score: vehicleBreakdown.score,
    social_contact_score: socialContactBreakdown.score,
    lifestyle_score: lifestyleBreakdown.score,
    legal_history_score: legalHistoryBreakdown.score
  };

  let weightedScore = 
    (identityBreakdown.score * CATEGORY_WEIGHTS.identity) +
    (relationshipBreakdown.score * CATEGORY_WEIGHTS.relationship) +
    (addressBreakdown.score * CATEGORY_WEIGHTS.address) +
    (employmentBreakdown.score * CATEGORY_WEIGHTS.employment) +
    (businessBreakdown.score * CATEGORY_WEIGHTS.business) +
    (vehicleBreakdown.score * CATEGORY_WEIGHTS.vehicle) +
    (socialContactBreakdown.score * CATEGORY_WEIGHTS.social_contact) +
    (lifestyleBreakdown.score * CATEGORY_WEIGHTS.lifestyle) +
    (legalHistoryBreakdown.score * CATEGORY_WEIGHTS.legal_history);

  // Apply recency factor
  const recencyResult = calculateRecencyFactor(leadRecencyData?.last_seen || leadRecencyData?.data_date || candidate.last_seen);
  const recencyFactor = recencyResult.factor;
  
  if (recencyFactor < 1.0) {
    weightedScore = Math.round(weightedScore * recencyFactor);
    matchingFactors.push(`Recency adjustment: ${recencyResult.label} (×${recencyFactor})`);
  }

  // Apply negative evidence penalty
  const negativeEvidence = calculateNegativeEvidencePenalty(anchor, candidate, matchingFactors, disqualifyingFactors);
  weightedScore -= negativeEvidence.penalty;
  disqualifyingFactors.push(...negativeEvidence.contradictions);
  rejectionReasons.push(...negativeEvidence.contradictions.map(c => c.replace(/\s*\(-\d+\)$/, '')));

  // Ensure score is within bounds
  const finalScore = Math.max(0, Math.min(100, Math.round(weightedScore)));

  // Determine classification
  let classification: 'primary' | 'secondary' | 'low' | 'pending';
  if (finalScore >= 80) {
    classification = 'primary';
  } else if (finalScore >= 60) {
    classification = 'secondary';
  } else if (finalScore >= 30) {
    classification = 'low';
  } else {
    classification = 'pending';
  }

  return {
    score: finalScore,
    classification,
    matching_factors: matchingFactors,
    disqualifying_factors: disqualifyingFactors,
    anchor_comparison: {
      ...candidate,
      category_scores: categoryScores
    },
    recency_factor: recencyFactor,
    negative_evidence_penalty: negativeEvidence.penalty,
    selection_reason: selectionReasons.slice(0, 5),
    rejection_reason: rejectionReasons.slice(0, 3),
    category_scores: categoryScores,
    category_breakdown: categoryBreakdown
  };
}

/**
 * Build expanded anchor profile from case data
 */
function buildAnchorProfile(caseData: any, profileData: any): AnchorProfile {
  const vehicles: any[] = [];
  if (caseData.vehicle_make || caseData.vehicle_model || caseData.vehicle_plate) {
    vehicles.push({
      make: caseData.vehicle_make,
      model: caseData.vehicle_model,
      year: caseData.vehicle_year,
      color: caseData.vehicle_color,
      plate: caseData.vehicle_license_plate,
      vin: caseData.vehicle_vin
    });
  }

  const priorAddresses: any[] = [];
  if (caseData.previous_addresses && Array.isArray(caseData.previous_addresses)) {
    priorAddresses.push(...caseData.previous_addresses);
  }

  const priorEmployers: any[] = [];
  if (caseData.past_employers && Array.isArray(caseData.past_employers)) {
    priorEmployers.push(...caseData.past_employers);
  }

  return {
    // Identity
    name: caseData.debtor_name,
    first_name: caseData.debtor_first_name,
    middle_name: caseData.debtor_middle_name,
    last_name: caseData.debtor_last_name,
    name_suffix: caseData.debtor_name_suffix,
    dob: caseData.debtor_dob,
    ssn_last4: caseData.debtor_ssn_last4,
    ssn_full: caseData.debtor_ssn_full,
    gender: caseData.debtor_gender,
    driver_license: caseData.debtor_dl_number,
    driver_license_state: caseData.debtor_dl_state,
    aliases: caseData.debtor_aliases || profileData?.aliases,
    nicknames: caseData.debtor_nicknames,
    maiden_name: caseData.debtor_maiden_name,
    former_names: caseData.debtor_former_names,
    
    // Contact
    email: caseData.debtor_email,
    phone: caseData.debtor_phone,
    
    // Addresses
    address: caseData.debtor_address_line1,
    city: caseData.debtor_city,
    state: caseData.debtor_state,
    zip: caseData.debtor_zip_code,
    county: caseData.debtor_county,
    prior_addresses: priorAddresses,
    
    // Employment
    employer: caseData.employer_name || profileData?.employer_name,
    employer_address: caseData.employer_address,
    employer_phone: caseData.employer_phone,
    industry: caseData.debtor_industry,
    certifications: caseData.debtor_certifications,
    is_gig_worker: caseData.is_gig_worker,
    work_locations: caseData.debtor_work_locations,
    work_schedule: caseData.debtor_work_schedule,
    prior_employers: priorEmployers,
    
    // Relationships
    spouse_name: caseData.debtor_spouse_name || profileData?.spouse_name,
    ex_spouse_name: caseData.debtor_ex_spouse_name,
    parents_names: caseData.debtor_parents_names,
    adult_children: caseData.debtor_adult_children,
    roommates: caseData.debtor_roommates,
    known_associates: caseData.debtor_known_associates,
    coworker_names: caseData.debtor_coworker_names,
    
    // Vehicles
    vehicles: vehicles.length > 0 ? vehicles : undefined,
    vehicle_make: caseData.vehicle_make,
    vehicle_model: caseData.vehicle_model,
    vehicle_year: caseData.vehicle_year,
    vehicle_color: caseData.vehicle_color,
    vehicle_plate: caseData.vehicle_license_plate,
    vehicle_vin: caseData.vehicle_vin,
    commercial_vehicles: caseData.commercial_vehicles,
    recreational_vehicles: caseData.recreational_vehicles,
    
    // Social/Digital
    facebook_url: caseData.debtor_facebook_url,
    linkedin_url: caseData.debtor_linkedin_url,
    instagram_handle: caseData.debtor_instagram_handle,
    other_social: caseData.debtor_other_social,
    payment_app_usernames: caseData.payment_app_usernames,
    
    // Lifestyle
    hobbies: caseData.known_hobbies,
    organizations: caseData.organizations_churches,
    gyms: caseData.gym_memberships,
    favorite_locations: caseData.favorite_locations,
    travel_patterns: caseData.known_travel_patterns,
    
    // Business
    owns_business: caseData.debtor_owns_business,
    business_name: caseData.debtor_business_name,
    business_type: caseData.debtor_business_type,
    business_ein: caseData.debtor_business_ein,
    business_officers: caseData.debtor_business_officers,
    registered_agent_name: caseData.debtor_registered_agent_name,
    registered_agent_address: caseData.debtor_registered_agent_address,
    
    // Legal/History
    has_bankruptcy: caseData.has_bankruptcy_filing,
    bankruptcy_chapter: caseData.bankruptcy_chapter,
    prior_garnishments: caseData.prior_garnishments,
    prior_levies: caseData.prior_levies,
    known_court_cases: caseData.known_court_cases,
    known_divorces: caseData.known_divorces,
    
    // Financial
    known_bank_name: caseData.known_bank_name,
    bounced_check_bank: caseData.bounced_check_bank,
    direct_deposit_bank: caseData.direct_deposit_bank,
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { case_id, candidate_id, candidate_data } = await req.json();

    if (!case_id) {
      throw new Error('case_id is required');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    console.log(`Scoring candidate for case: ${case_id} using 9-category system`);

    // Get case data for anchor profile
    const { data: caseData, error: caseError } = await supabase
      .from('cases')
      .select('*')
      .eq('id', case_id)
      .single();

    if (caseError || !caseData) {
      throw new Error('Case not found');
    }

    // Get debtor profile for additional anchor data
    const { data: profileData } = await supabase
      .from('debtor_profiles')
      .select('*')
      .eq('case_id', case_id)
      .maybeSingle();

    // Build expanded anchor profile from all 100+ fields
    const anchor = buildAnchorProfile(caseData, profileData);
    const aliases = anchor.aliases || [];

    // If scoring a specific candidate from DB
    if (candidate_id) {
      const { data: candidateRecord, error: candError } = await supabase
        .from('debtor_candidates')
        .select('*')
        .eq('id', candidate_id)
        .single();

      if (candError || !candidateRecord) {
        throw new Error('Candidate not found');
      }

      // Skip if human-confirmed
      if (candidateRecord.is_confirmed_debtor) {
        return new Response(
          JSON.stringify({
            success: true,
            candidate_id,
            score: candidateRecord.match_score,
            classification: 'primary',
            message: 'Candidate is human-confirmed, score locked',
            human_confirmed: true
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const candidateForScoring: CandidateData = {
        name: candidateRecord.candidate_name,
        ...(candidateRecord.anchor_comparison as object || {})
      };

      const result = scoreCandidate(anchor, candidateForScoring, aliases);

      // Update candidate with new score
      await supabase
        .from('debtor_candidates')
        .update({
          match_score: result.score,
          classification: result.classification,
          matching_factors: result.matching_factors,
          disqualifying_factors: result.disqualifying_factors,
          anchor_comparison: {
            ...result.anchor_comparison,
            recency_factor: result.recency_factor,
            negative_evidence_penalty: result.negative_evidence_penalty,
            selection_reason: result.selection_reason,
            rejection_reason: result.rejection_reason,
            category_scores: result.category_scores,
            category_breakdown: result.category_breakdown,
          },
          last_updated: new Date().toISOString()
        })
        .eq('id', candidate_id);

      return new Response(
        JSON.stringify({
          success: true,
          candidate_id,
          ...result
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // If scoring candidate_data directly (for new candidates)
    if (candidate_data) {
      const result = scoreCandidate(anchor, candidate_data, aliases, {
        last_seen: candidate_data.last_seen,
        data_date: candidate_data.data_date
      });

      const normalizedName = candidate_data.name?.toLowerCase().trim().replace(/\s+/g, ' ') || '';

      const { data: existingCandidate } = await supabase
        .from('debtor_candidates')
        .select('id, is_confirmed_debtor')
        .eq('case_id', case_id)
        .eq('normalized_name', normalizedName)
        .maybeSingle();

      if (existingCandidate?.is_confirmed_debtor) {
        return new Response(
          JSON.stringify({
            success: true,
            candidate_id: existingCandidate.id,
            message: 'Candidate is human-confirmed, not updated',
            human_confirmed: true
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      let candidateRecordId = existingCandidate?.id;

      if (!existingCandidate) {
        const { data: newCandidate, error: insertError } = await supabase
          .from('debtor_candidates')
          .insert({
            case_id,
            candidate_name: candidate_data.name,
            normalized_name: normalizedName,
            match_score: result.score,
            classification: result.classification,
            matching_factors: result.matching_factors,
            disqualifying_factors: result.disqualifying_factors,
            anchor_comparison: { 
              ...result.anchor_comparison, 
              ...candidate_data,
              category_scores: result.category_scores,
              category_breakdown: result.category_breakdown,
            }
          })
          .select('id')
          .single();

        if (insertError) {
          console.error('Failed to create candidate:', insertError);
          throw insertError;
        }
        candidateRecordId = newCandidate.id;
      } else {
        await supabase
          .from('debtor_candidates')
          .update({
            match_score: result.score,
            classification: result.classification,
            matching_factors: result.matching_factors,
            disqualifying_factors: result.disqualifying_factors,
            anchor_comparison: { 
              ...result.anchor_comparison, 
              ...candidate_data,
              category_scores: result.category_scores,
              category_breakdown: result.category_breakdown,
            },
            last_updated: new Date().toISOString()
          })
          .eq('id', existingCandidate.id);
      }

      return new Response(
        JSON.stringify({
          success: true,
          candidate_id: candidateRecordId,
          ...result
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Score all existing candidates for this case
    const { data: candidates, error: candidatesError } = await supabase
      .from('debtor_candidates')
      .select('*')
      .eq('case_id', case_id);

    if (candidatesError) {
      throw candidatesError;
    }

    const results = [];
    for (const candidate of (candidates || [])) {
      if (candidate.is_confirmed_debtor) {
        results.push({
          candidate_id: candidate.id,
          candidate_name: candidate.candidate_name,
          score: candidate.match_score,
          classification: 'primary',
          human_confirmed: true,
          message: 'Score locked (human-confirmed)'
        });
        continue;
      }

      const candidateForScoring: CandidateData = {
        name: candidate.candidate_name,
        ...(candidate.anchor_comparison as object || {})
      };

      const result = scoreCandidate(anchor, candidateForScoring, aliases);

      await supabase
        .from('debtor_candidates')
        .update({
          match_score: result.score,
          classification: result.classification,
          matching_factors: result.matching_factors,
          disqualifying_factors: result.disqualifying_factors,
          anchor_comparison: {
            ...result.anchor_comparison,
            category_scores: result.category_scores,
            category_breakdown: result.category_breakdown,
          },
          last_updated: new Date().toISOString()
        })
        .eq('id', candidate.id);

      results.push({
        candidate_id: candidate.id,
        candidate_name: candidate.candidate_name,
        ...result
      });
    }

    // Log activity
    await supabase.from('case_activities').insert({
      case_id,
      activity_type: 'research',
      description: `Scored ${results.length} candidates using 9-category system (Identity, Relationship, Address, Employment, Business, Vehicle, Social, Lifestyle, Legal)`,
      internal_only: true
    });

    return new Response(
      JSON.stringify({
        success: true,
        scored: results.length,
        results
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Error in score-candidate:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
