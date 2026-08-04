import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { corsHeaders } from "../_shared/cors.ts";

const GOOGLE_PSE_API_KEY = Deno.env.get("GOOGLE_PSE_API_KEY");
const GOOGLE_PSE_CX = Deno.env.get("GOOGLE_PSE_CX");
const SUPABASE_URL = Deno.env.get("SUPABASE_URL");
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

interface VerificationRequest {
  applicationId: string;
  businessName: string;
  businessWebsite?: string;
  professionalLicenseNumber?: string;
  professionalLicenseState?: string;
  yearsInBusiness?: string;
  estimatedAnnualVolume?: string;
  industryType?: string;
  state?: string;
  city?: string;
  businessReferences?: Array<{
    name: string;
    company: string;
    email: string;
    phone: string;
  }>;
}

interface VerificationResult {
  trust_score: number;
  verification_timestamp: string;
  website_verified: boolean;
  website_quality_score: number;
  license_verified: boolean;
  business_found: boolean;
  online_presence: string;
  red_flags: string[];
  ai_analysis: string;
  breakdown: {
    years_in_business: number;
    website_quality: number;
    license_verification: number;
    business_registration: number;
    online_presence: number;
    references: number;
    industry_match: number;
  };
}

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { applicationId } = await req.json();
    
    if (!applicationId) {
      throw new Error("Application ID is required");
    }

    console.log("[Verify Partner] Fetching application:", applicationId);

    // Fetch application data from partner_applications table (NOT bulk_case_submissions)
    const fetchResponse = await fetch(`${SUPABASE_URL}/rest/v1/partner_applications?id=eq.${applicationId}&select=*`, {
      headers: {
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "apikey": SUPABASE_SERVICE_ROLE_KEY || "",
      },
    });

    if (!fetchResponse.ok) {
      throw new Error("Failed to fetch application");
    }

    const applications = await fetchResponse.json();
    if (!applications || applications.length === 0) {
      throw new Error("Application not found");
    }

    const application = applications[0];
    console.log("[Verify Partner] Starting verification for:", application.full_name);

    // Build verification request from application data
    const data: VerificationRequest = {
      applicationId: application.id,
      businessName: application.full_name,
      businessWebsite: application.business_website,
      professionalLicenseNumber: application.professional_license_number,
      professionalLicenseState: application.professional_license_state,
      yearsInBusiness: application.years_in_business,
      estimatedAnnualVolume: application.estimated_annual_volume,
      industryType: application.client_type,
      state: application.state,
      businessReferences: application.business_references,
    };

    const verificationResult: VerificationResult = {
      trust_score: 0,
      verification_timestamp: new Date().toISOString(),
      website_verified: false,
      website_quality_score: 0,
      license_verified: false,
      business_found: false,
      online_presence: "unknown",
      red_flags: [],
      ai_analysis: "",
      breakdown: {
        years_in_business: 0,
        website_quality: 0,
        license_verification: 0,
        business_registration: 0,
        online_presence: 0,
        references: 0,
        industry_match: 0,
      },
    };

    // 1. YEARS IN BUSINESS SCORE (0-20 points)
    const yearsScore = calculateYearsScore(data.yearsInBusiness);
    verificationResult.breakdown.years_in_business = yearsScore;
    verificationResult.trust_score += yearsScore;

    // 2. WEBSITE VERIFICATION (0-15 points)
    if (data.businessWebsite) {
      const websiteResult = await verifyWebsite(data.businessWebsite, data.businessName, data.industryType);
      verificationResult.website_verified = websiteResult.verified;
      verificationResult.website_quality_score = websiteResult.score;
      verificationResult.breakdown.website_quality = websiteResult.score;
      verificationResult.trust_score += websiteResult.score;
      if (websiteResult.red_flags.length > 0) {
        verificationResult.red_flags.push(...websiteResult.red_flags);
      }
    }

    // 3. PROFESSIONAL LICENSE VERIFICATION (0-20 points)
    if (data.professionalLicenseNumber && data.professionalLicenseState) {
      const licenseResult = await verifyLicense(
        data.professionalLicenseNumber,
        data.professionalLicenseState,
        data.industryType,
        data.businessName
      );
      verificationResult.license_verified = licenseResult.verified;
      verificationResult.breakdown.license_verification = licenseResult.score;
      verificationResult.trust_score += licenseResult.score;
      if (licenseResult.red_flags.length > 0) {
        verificationResult.red_flags.push(...licenseResult.red_flags);
      }
    }

    // 4. BUSINESS REGISTRATION (0-15 points)
    const businessResult = await verifyBusinessRegistration(
      data.businessName,
      data.state
    );
    verificationResult.business_found = businessResult.found;
    verificationResult.breakdown.business_registration = businessResult.score;
    verificationResult.trust_score += businessResult.score;

    // 5. ONLINE PRESENCE (0-15 points)
    const onlineResult = await verifyOnlinePresence(
      data.businessName,
      data.industryType,
      data.state
    );
    verificationResult.online_presence = onlineResult.presence;
    verificationResult.breakdown.online_presence = onlineResult.score;
    verificationResult.trust_score += onlineResult.score;
    if (onlineResult.red_flags.length > 0) {
      verificationResult.red_flags.push(...onlineResult.red_flags);
    }

    // 6. REFERENCES (0-10 points)
    const referencesScore = calculateReferencesScore(data.businessReferences);
    verificationResult.breakdown.references = referencesScore;
    verificationResult.trust_score += referencesScore;

    // 7. INDUSTRY MATCH (0-5 points)
    const industryScore = data.industryType ? 5 : 0;
    verificationResult.breakdown.industry_match = industryScore;
    verificationResult.trust_score += industryScore;

    // AI ANALYSIS SUMMARY
    verificationResult.ai_analysis = generateAnalysisSummary(data, verificationResult);

    // DETERMINE APPLICATION STATUS
    const applicationStatus = determineApplicationStatus(verificationResult);

    // UPDATE APPLICATION IN partner_applications TABLE
    const updateResponse = await fetch(`${SUPABASE_URL}/rest/v1/partner_applications?id=eq.${data.applicationId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        "apikey": SUPABASE_SERVICE_ROLE_KEY!,
        "Authorization": `Bearer ${SUPABASE_SERVICE_ROLE_KEY}`,
        "Prefer": "return=minimal"
      },
      body: JSON.stringify({
        trust_score: verificationResult.trust_score,
        verification_results: verificationResult,
        status: applicationStatus.status,
        notes: applicationStatus.status === 'approved' 
          ? `Auto-approved: Trust Score ${verificationResult.trust_score}/100` 
          : applicationStatus.notes
      })
    });

    if (!updateResponse.ok) {
      console.error("[Verify Partner] Database update error:", await updateResponse.text());
    }

    console.log("[Verify Partner] Verification complete. Score:", verificationResult.trust_score);

    return new Response(
      JSON.stringify({
        success: true,
        verification: verificationResult,
        application_status: applicationStatus,
      }),
      {
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );

  } catch (error) {
    console.error("[Verify Partner] Error:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Verification failed" }),
      {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  }
});

function calculateYearsScore(years?: string): number {
  if (!years) return 0;
  const mapping: Record<string, number> = {
    "<1": 5,
    "1-3": 10,
    "3-5": 15,
    "5-10": 18,
    "10+": 20,
  };
  return mapping[years] || 0;
}

function calculateReferencesScore(references?: Array<any>): number {
  if (!references || references.length === 0) return 0;
  return Math.min(references.length * 5, 10);
}

async function verifyWebsite(
  url: string,
  businessName: string,
  industryType?: string
): Promise<{ verified: boolean; score: number; red_flags: string[] }> {
  const red_flags: string[] = [];
  let score = 0;

  try {
    // Normalize URL
    const normalizedUrl = url.startsWith('http') ? url : `https://${url}`;
    
    // Check if website exists and is accessible
    const response = await fetch(normalizedUrl, { 
      method: "HEAD",
      redirect: "follow",
      signal: AbortSignal.timeout(10000)
    });
    
    if (response.ok) {
      score += 5; // Website exists and loads
      
      // Check for HTTPS
      if (normalizedUrl.startsWith("https://")) {
        score += 3;
      } else {
        red_flags.push("Website does not use HTTPS");
      }

      // Additional points for having a website at all
      score += 7;

    } else {
      red_flags.push("Website is not accessible or does not exist");
    }
  } catch (error) {
    red_flags.push(`Website verification failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }

  return {
    verified: score > 5,
    score: Math.min(score, 15),
    red_flags,
  };
}

async function verifyLicense(
  licenseNumber: string,
  state: string,
  industryType?: string,
  businessName?: string
): Promise<{ verified: boolean; score: number; red_flags: string[] }> {
  if (!GOOGLE_PSE_API_KEY || !GOOGLE_PSE_CX) {
    // Give partial credit if license number was provided
    return { verified: false, score: 5, red_flags: ["License verification API not configured"] };
  }

  const red_flags: string[] = [];
  let verified = false;
  let score = 5; // Base score for providing license info

  try {
    const searchQuery = industryType?.toLowerCase().includes("law") || industryType?.toLowerCase().includes("attorney")
      ? `"${licenseNumber}" ${state} bar association lawyer attorney`
      : `"${licenseNumber}" ${state} professional license`;

    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_PSE_API_KEY}&cx=${GOOGLE_PSE_CX}&q=${encodeURIComponent(searchQuery)}`;
    const response = await fetch(searchUrl);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      verified = true;
      score = 20;
    } else {
      red_flags.push("License number not found in public records");
    }
  } catch (error) {
    console.error("[License Verification] Error:", error);
    red_flags.push(`License verification failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }

  return { verified, score, red_flags };
}

async function verifyBusinessRegistration(
  businessName: string,
  state?: string
): Promise<{ found: boolean; score: number }> {
  if (!GOOGLE_PSE_API_KEY || !GOOGLE_PSE_CX) {
    return { found: false, score: 5 }; // Partial credit
  }

  try {
    const searchQuery = `"${businessName}" ${state || ""} secretary of state business entity`;
    const searchUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_PSE_API_KEY}&cx=${GOOGLE_PSE_CX}&q=${encodeURIComponent(searchQuery)}`;
    const response = await fetch(searchUrl);
    const data = await response.json();

    if (data.items && data.items.length > 0) {
      return { found: true, score: 15 };
    }

    return { found: false, score: 0 };
  } catch (error) {
    console.error("[Business Registration] Error:", error);
    return { found: false, score: 0 };
  }
}

async function verifyOnlinePresence(
  businessName: string,
  industryType?: string,
  state?: string
): Promise<{ presence: string; score: number; red_flags: string[] }> {
  if (!GOOGLE_PSE_API_KEY || !GOOGLE_PSE_CX) {
    return { presence: "unknown", score: 5, red_flags: [] }; // Partial credit
  }

  const red_flags: string[] = [];
  let score = 0;
  const checks: string[] = [];

  try {
    // Check Google Business
    const googleQuery = `"${businessName}" ${state || ""} site:google.com/maps`;
    const googleUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_PSE_API_KEY}&cx=${GOOGLE_PSE_CX}&q=${encodeURIComponent(googleQuery)}`;
    const googleResponse = await fetch(googleUrl);
    const googleData = await googleResponse.json();
    if (googleData.items && googleData.items.length > 0) {
      score += 5;
      checks.push("Google Business");
    }

    // Check LinkedIn
    const linkedinQuery = `"${businessName}" site:linkedin.com`;
    const linkedinUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_PSE_API_KEY}&cx=${GOOGLE_PSE_CX}&q=${encodeURIComponent(linkedinQuery)}`;
    const linkedinResponse = await fetch(linkedinUrl);
    const linkedinData = await linkedinResponse.json();
    if (linkedinData.items && linkedinData.items.length > 0) {
      score += 5;
      checks.push("LinkedIn");
    }

    // Check BBB
    const bbbQuery = `"${businessName}" site:bbb.org`;
    const bbbUrl = `https://www.googleapis.com/customsearch/v1?key=${GOOGLE_PSE_API_KEY}&cx=${GOOGLE_PSE_CX}&q=${encodeURIComponent(bbbQuery)}`;
    const bbbResponse = await fetch(bbbUrl);
    const bbbData = await bbbResponse.json();
    if (bbbData.items && bbbData.items.length > 0) {
      score += 5;
      checks.push("BBB");
    }

  } catch (error) {
    console.error("[Online Presence] Error:", error);
  }

  const presence = checks.length > 0 ? checks.join(", ") : "minimal";
  if (checks.length === 0) {
    red_flags.push("No significant online presence found");
  }

  return { presence, score: Math.min(score, 15), red_flags };
}

function generateAnalysisSummary(data: VerificationRequest, result: VerificationResult): string {
  const parts: string[] = [];
  
  if (result.trust_score >= 85) {
    parts.push("HIGH TRUST: This applicant meets auto-approval criteria.");
  } else if (result.trust_score >= 70) {
    parts.push("MODERATE TRUST: This applicant qualifies for quick approval with brief review.");
  } else {
    parts.push("LOW TRUST: This applicant requires manual review before approval.");
  }

  if (result.website_verified) {
    parts.push("Website verified and accessible.");
  }
  if (result.license_verified) {
    parts.push("Professional license verified.");
  }
  if (result.business_found) {
    parts.push("Business registration found.");
  }
  if (result.online_presence !== "unknown" && result.online_presence !== "minimal") {
    parts.push(`Online presence: ${result.online_presence}.`);
  }

  if (result.red_flags.length > 0) {
    parts.push(`Concerns: ${result.red_flags.slice(0, 3).join("; ")}.`);
  }

  return parts.join(" ");
}

function determineApplicationStatus(result: VerificationResult): { status: string; notes?: string } {
  if (result.trust_score >= 85 && result.red_flags.length === 0) {
    return { status: "pending", notes: "Eligible for auto-approval" };
  } else if (result.trust_score >= 70) {
    return { status: "pending", notes: "Eligible for quick approval" };
  } else {
    return { status: "pending", notes: "Requires manual review" };
  }
}
