import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
} from "@/components/ui/sheet";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  User,
  Building2,
  Calendar,
  MapPin,
  DollarSign,
  FileText,
  Phone,
  Mail,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Upload,
  Pause,
  Play,
  Rocket,
  RotateCcw,
  Archive,
  Eye,
  ChevronDown,
  Loader2,
  Briefcase,
  Home,
  Scale,
  TrendingUp,
  Shield,
  Info,
  ThumbsUp,
  ThumbsDown,
  AlertCircle,
  CircleDot,
} from "lucide-react";
import CaseComments from "@/components/CaseComments";
import CaseActivityTimeline from "@/components/CaseActivityTimeline";
import { ArchiveCaseDialog } from "@/components/dialogs/ArchiveCaseDialog";
import { CreditorSubmittedInfoCard } from "@/components/creditor/CreditorSubmittedInfoCard";
import { PreviouslyRejectedBanner } from "@/components/admin/PreviouslyRejectedBanner";
import { DebtorRejectionWarning, type RejectionHistory } from "@/components/admin/DebtorRejectionWarning";
import { MatchedCaseComparisonSheet } from "@/components/admin/MatchedCaseComparisonSheet";
import { BatchCaseReviewPanel } from "@/components/admin/BatchCaseReviewPanel";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CaseDetailSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  caseId: string | null;
  onCaseUpdated: () => void;
  onOpenAction: (action: string) => void;
}

interface VerificationScore {
  composite_score: number | null;
  confidence_level: string | null;
  tier_recommendation: string | null;
  last_calculated_at: string | null;
}

interface InterestCalc {
  principal: number;
  accrued_interest: number;
  total_due: number;
  daily_rate: number;
}

interface CaseDetails {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_first_name: string | null;
  debtor_last_name: string | null;
  debtor_middle_name: string | null;
  debtor_name_suffix: string | null;
  debtor_dob: string | null;
  debtor_ssn_last4: string | null;
  debtor_ssn_full: string | null;
  debtor_dl_number: string | null;
  debtor_dl_state: string | null;
  debtor_phone: string | null;
  debtor_email: string | null;
  debtor_address_line1: string | null;
  debtor_address_line2: string | null;
  debtor_city: string | null;
  debtor_state: string | null;
  debtor_zip_code: string | null;
  debtor_county: string | null;
  employer_name: string | null;
  employer_address: string | null;
  employer_phone: string | null;
  debtor_industry: string | null;
  debtor_business_name: string | null;
  debtor_business_ein: string | null;
  debtor_owns_business: boolean | null;
  vehicle_make: string | null;
  vehicle_model: string | null;
  vehicle_year: string | null;
  vehicle_license_plate: string | null;
  known_bank_name: string | null;
  debtor_facebook_url: string | null;
  debtor_linkedin_url: string | null;
  debtor_instagram_handle: string | null;
  debtor_spouse_name: string | null;
  debtor_marital_status: string | null;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  judgment_county: string | null;
  court_case_number: string | null;
  court_name: string | null;
  status: string;
  created_at: string;
  updated_at: string;
  notes: string | null;
  organization_id: string;
  organization_name: string;
  is_partner: boolean;
  has_bankruptcy_filing: boolean | null;
  previously_assigned: boolean | null;
  debtor_moved_out_of_country: boolean | null;
  debtor_age_or_status: string | null;
  contract_signed: boolean;
  acknowledgment_notarized: boolean;
  onboarding_stage: string | null;
  has_active_cases: boolean;
  // Previous rejection fields
  was_previously_rejected?: boolean;
  previous_rejection_category?: string | null;
  previous_rejection_notes?: string | null;
  previous_rejection_date?: string | null;
  // Batch fields
  batch_id?: string | null;
  // Additional fields for info card
  [key: string]: any;
}

interface Document {
  id: string;
  document_type: string;
  file_name: string;
  file_path: string;
  created_at: string;
  signed_at: string | null;
  notary_status: string | null;
  signer_name: string | null;
  signature_data: any;
}

type PipelineStage = 
  | "case_review"
  | "contract_sent" 
  | "contract_review" 
  | "acknowledgment_sent" 
  | "notarization_review" 
  | "ready_to_activate" 
  | "on_hold";

const STAGE_CONFIG: Record<PipelineStage, { title: string; badgeClass: string }> = {
  case_review: {
    title: "Case Review",
    badgeClass: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  },
  contract_sent: {
    title: "Contract Sent",
    badgeClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  },
  contract_review: {
    title: "Contract Review",
    badgeClass: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  },
  acknowledgment_sent: {
    title: "Ack. Sent",
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  },
  notarization_review: {
    title: "Notary Review",
    badgeClass: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  },
  ready_to_activate: {
    title: "Ready to Activate",
    badgeClass: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  },
  on_hold: {
    title: "On Hold",
    badgeClass: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300",
  },
};

export function CaseDetailSheet({
  open,
  onOpenChange,
  caseId,
  onCaseUpdated,
  onOpenAction,
}: CaseDetailSheetProps) {
  const [loading, setLoading] = useState(true);
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [activeTab, setActiveTab] = useState("overview");
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [verificationScore, setVerificationScore] = useState<VerificationScore | null>(null);
  const [calculatingScore, setCalculatingScore] = useState(false);
  const [interestCalc, setInterestCalc] = useState<InterestCalc | null>(null);

  // Matched rejected-case comparison (left-side sheet)
  const [showComparisonSheet, setShowComparisonSheet] = useState(false);
  const [matchedRejections, setMatchedRejections] = useState<RejectionHistory[]>([]);

  // Track the currently viewed case (may differ from original caseId for batch navigation)
  const [currentViewedCaseId, setCurrentViewedCaseId] = useState<string | null>(null);
  const [originalCaseId, setOriginalCaseId] = useState<string | null>(null);

  // The effective case ID to use for fetching/displaying
  const effectiveCaseId = currentViewedCaseId || caseId;

  useEffect(() => {
    if (open && caseId) {
      // Reset to original case when sheet opens
      setCurrentViewedCaseId(null);
      setOriginalCaseId(caseId);
      setActiveTab("overview");
      setShowComparisonSheet(false);
      setMatchedRejections([]);
    }
  }, [open, caseId]);

  // Fetch case details when effective case ID changes
  useEffect(() => {
    if (open && effectiveCaseId) {
      fetchCaseDetails();
    }
  }, [effectiveCaseId]);

  const fetchCaseDetails = async () => {
    const idToFetch = currentViewedCaseId || caseId;
    if (!idToFetch) return;
    
    setLoading(true);
    try {
      // Fetch case - get ALL fields for debtor info
      const { data: caseData, error: caseError } = await supabase
        .from("cases")
        .select("*")
        .eq("id", idToFetch)
        .single();

      if (caseError) throw caseError;

      // Fetch organization separately (join not supported in MongoDB client)
      let orgData: any = null;
      if (caseData?.organization_id) {
        const { data: org } = await supabase
          .from("organizations")
          .select("name, is_partner")
          .eq("id", caseData.organization_id)
          .maybeSingle();
        orgData = org;
      }

      // Fetch verification score
      const { data: scoreData } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score, confidence_level, tier_recommendation, last_calculated_at")
        .eq("case_id", idToFetch)
        .maybeSingle();

      setVerificationScore(scoreData);

      // Fetch interest calculation from v_case_financials view (same as full case page)
      const { data: financialsData } = await supabase
        .from("v_case_financials")
        .select("balance_principal, balance_interest, balance_total")
        .eq("case_id", idToFetch)
        .maybeSingle();
      
      if (financialsData) {
        setInterestCalc({
          principal: Number(financialsData.balance_principal) || caseData.original_judgment_amount,
          accrued_interest: Number(financialsData.balance_interest) || 0,
          total_due: Number(financialsData.balance_total) || caseData.original_judgment_amount,
          daily_rate: 0, // Not used in display
        });
      } else {
        // Fallback for cases without ledger entries - just show judgment amount
        setInterestCalc({
          principal: caseData.original_judgment_amount,
          accrued_interest: 0,
          total_due: caseData.original_judgment_amount,
          daily_rate: 0,
        });
      }

      // Check if org has active cases
      const { data: activeCasesData } = await supabase
        .from("cases")
        .select("id")
        .eq("organization_id", caseData.organization_id)
        .in("status", ["active", "settled", "closed"])
        .limit(1);

      // Fetch contract and acknowledgment docs
      const { data: contractDoc } = await supabase
        .from("documents")
        .select("signed_at")
        .eq("case_id", idToFetch)
        .eq("document_type", "assignment_of_judgment")
        .maybeSingle();

      const { data: ackDoc } = await supabase
        .from("documents")
        .select("signed_at, notary_status")
        .eq("case_id", idToFetch)
        .eq("document_type", "acknowledgment_of_assignment")
        .maybeSingle();

      // Fetch all documents for this case
      const { data: docsData } = await supabase
        .from("documents")
        .select("id, document_type, file_name, file_path, created_at, signed_at, notary_status, signer_name, signature_data")
        .eq("case_id", idToFetch)
        .order("created_at", { ascending: false });

      setCaseDetails({
        ...caseData,
        organization_name: orgData?.name || "Unknown",
        is_partner: orgData?.is_partner || false,
        contract_signed: !!contractDoc?.signed_at,
        acknowledgment_notarized: ackDoc?.notary_status === "completed",
        has_active_cases: (activeCasesData?.length || 0) > 0,
      });

      setDocuments(docsData || []);
    } catch (error) {
      console.error("Error fetching case details:", error);
      toast.error("Failed to load case details");
    } finally {
      setLoading(false);
    }
  };

  const handleCalculateScore = async () => {
    if (!caseId) return;
    setCalculatingScore(true);
    try {
      const { data, error } = await supabase.functions.invoke('calculate-verification-score', {
        body: { case_id: caseId }
      });
      
      if (error) throw error;
      if (data?.error) throw new Error(data.error);
      
      // Refetch score
      const { data: scoreData } = await supabase
        .from("debtor_verification_scores")
        .select("composite_score, confidence_level, tier_recommendation, last_calculated_at")
        .eq("case_id", caseId)
        .maybeSingle();
      
      setVerificationScore(scoreData);
      toast.success("Score calculated successfully");
    } catch (error) {
      console.error("Error calculating score:", error);
      toast.error("Failed to calculate score");
    } finally {
      setCalculatingScore(false);
    }
  };

  // Calculate screening score (same logic as IntakeCaseReview)
  const calculateScreeningScore = (): number => {
    if (!caseDetails) return 0;
    
    let score = 0;
    const amount = caseDetails.original_judgment_amount;
    if (amount >= 10000) score += 25;
    else if (amount >= 5000) score += 20;
    else if (amount >= 2500) score += 15;
    else if (amount >= 1000) score += 10;
    else score += 5;

    const supportedStates = ['MI', 'IL', 'IN', 'MN', 'WI'];
    if (caseDetails.judgment_state === 'MI') score += 20;
    else if (supportedStates.includes(caseDetails.judgment_state)) score += 15;
    else score += 8;

    const judgmentDate = new Date(caseDetails.judgment_date);
    const yearsOld = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
    if (yearsOld <= 1) score += 20;
    else if (yearsOld <= 2) score += 16;
    else if (yearsOld <= 3) score += 12;
    else if (yearsOld <= 5) score += 8;
    else score += 4;

    let completeness = 0;
    if (caseDetails.debtor_email) completeness += 3;
    if (caseDetails.debtor_phone) completeness += 3;
    if (caseDetails.debtor_address_line1) completeness += 3;
    if (caseDetails.court_name) completeness += 3;
    if (caseDetails.court_case_number) completeness += 3;
    score += completeness;

    let screeningScore = 20;
    if (caseDetails.previously_assigned === true) screeningScore -= 15;
    if (caseDetails.has_bankruptcy_filing === true) screeningScore -= 12;
    if (caseDetails.debtor_moved_out_of_country === true) screeningScore -= 10;
    score += Math.max(0, screeningScore);

    return Math.max(0, Math.min(100, Math.round(score)));
  };

  // Get case assessment details
  const getCaseAssessment = () => {
    if (!caseDetails) return { strengths: [], redFlags: [], missingInfo: [], recommendation: '', score: 0 };
    
    const strengths: string[] = [];
    const redFlags: string[] = [];
    const missingInfo: string[] = [];
    
    // Strengths
    if (caseDetails.judgment_state === 'MI') strengths.push("Michigan judgment (+20 points)");
    else if (['IL', 'IN', 'MN', 'WI'].includes(caseDetails.judgment_state)) strengths.push(`${caseDetails.judgment_state} judgment (+15 points)`);
    
    const amount = caseDetails.original_judgment_amount;
    if (amount >= 10000) strengths.push(`High value: ${formatCurrency(amount)} (+25 points)`);
    else if (amount >= 5000) strengths.push(`Good value: ${formatCurrency(amount)} (+20 points)`);
    
    const judgmentDate = new Date(caseDetails.judgment_date);
    const yearsOld = (Date.now() - judgmentDate.getTime()) / (1000 * 60 * 60 * 24 * 365);
    if (yearsOld <= 1) strengths.push("Recent judgment: <1 year (+20 points)");
    else if (yearsOld <= 2) strengths.push("Judgment age: 1-2 years (+16 points)");
    
    if (caseDetails.debtor_ssn_last4 || caseDetails.debtor_ssn_full) strengths.push("SSN available");
    if (caseDetails.employer_name) strengths.push("Employer known");
    if (caseDetails.debtor_address_line1) strengths.push("Address provided");
    if (caseDetails.debtor_phone && caseDetails.debtor_email) strengths.push("Full contact info");
    
    // Red Flags
    if (caseDetails.previously_assigned) redFlags.push("Previously assigned to another company (-15 points)");
    if (caseDetails.has_bankruptcy_filing) redFlags.push("Bankruptcy filing reported (-12 points)");
    if (caseDetails.debtor_moved_out_of_country) redFlags.push("Debtor out of country (-10 points)");
    if (caseDetails.debtor_age_or_status?.toLowerCase().includes('deceased')) redFlags.push("Deceased debtor - REJECT");
    if (yearsOld > 5) redFlags.push("Judgment over 5 years old");
    
    // Missing Info
    if (!caseDetails.debtor_ssn_last4 && !caseDetails.debtor_ssn_full) missingInfo.push("No SSN provided");
    if (!caseDetails.employer_name) missingInfo.push("No employer information");
    if (!caseDetails.debtor_address_line1) missingInfo.push("No address provided");
    if (!caseDetails.debtor_phone) missingInfo.push("No phone number");
    if (!caseDetails.debtor_email) missingInfo.push("No email address");
    if (!caseDetails.court_case_number) missingInfo.push("No court case number");
    if (!caseDetails.known_bank_name) missingInfo.push("No bank information");
    
    // Recommendation
    const score = calculateScreeningScore();
    let recommendation = '';
    
    // Auto-reject conditions
    if (caseDetails.debtor_age_or_status?.toLowerCase().includes('deceased')) {
      recommendation = "REJECT - Deceased debtor";
    } else if (caseDetails.debtor_moved_out_of_country) {
      recommendation = "REJECT - Debtor outside country";
    } else if (caseDetails.has_bankruptcy_filing) {
      recommendation = "REVIEW - Verify bankruptcy status before proceeding";
    } else if (score >= 75) {
      recommendation = "APPROVE - Strong case profile";
    } else if (score >= 55) {
      recommendation = "APPROVE WITH CAUTION - Review red flags";
    } else {
      recommendation = "CONSIDER REJECTION - Multiple concerns";
    }
    
    return { strengths, redFlags, missingInfo, recommendation, score };
  };

  // Helper functions for score display
  const getScoreColor = (score: number) => {
    if (score >= 85) return "text-green-600 dark:text-green-400";
    if (score >= 70) return "text-blue-600 dark:text-blue-400";
    if (score >= 50) return "text-yellow-600 dark:text-yellow-400";
    return "text-red-600 dark:text-red-400";
  };

  const getScoreBgColor = (score: number) => {
    if (score >= 85) return "bg-green-500/10 border-green-500/30";
    if (score >= 70) return "bg-blue-500/10 border-blue-500/30";
    if (score >= 50) return "bg-yellow-500/10 border-yellow-500/30";
    return "bg-red-500/10 border-red-500/30";
  };

  const getConfidenceLabel = (confidence: string | null) => {
    if (!confidence) return "Pending";
    return confidence.charAt(0).toUpperCase() + confidence.slice(1);
  };

  const getScoreLabel = (score: number) => {
    if (score >= 75) return "Excellent";
    if (score >= 55) return "Good";
    return "Review";
  };

  // Calculate info completeness for overview
  const getInfoCompleteness = () => {
    if (!caseDetails) return { filled: 0, total: 11, sections: [] as string[] };
    
    const sections = [
      { name: "Identity", filled: !!(caseDetails.debtor_first_name || caseDetails.debtor_last_name || caseDetails.debtor_ssn_last4 || caseDetails.debtor_dob) },
      { name: "Contact", filled: !!(caseDetails.debtor_phone || caseDetails.debtor_email) },
      { name: "Address", filled: !!(caseDetails.debtor_address_line1 || caseDetails.debtor_city) },
      { name: "Employment", filled: !!(caseDetails.employer_name || caseDetails.employer_address) },
      { name: "Business", filled: !!(caseDetails.debtor_business_name || caseDetails.debtor_owns_business) },
      { name: "Vehicles", filled: !!(caseDetails.vehicle_make || caseDetails.vehicle_model || caseDetails.vehicle_license_plate) },
      { name: "Financial", filled: !!(caseDetails.known_bank_name) },
      { name: "Social", filled: !!(caseDetails.debtor_facebook_url || caseDetails.debtor_linkedin_url || caseDetails.debtor_instagram_handle) },
      { name: "Relationships", filled: !!(caseDetails.debtor_spouse_name || caseDetails.debtor_marital_status) },
    ];
    
    const filledSections = sections.filter(s => s.filled);
    const missingSections = sections.filter(s => !s.filled).map(s => s.name);
    
    return { 
      filled: filledSections.length, 
      total: sections.length, 
      sections: missingSections 
    };
  };

  const getCaseStage = (caseItem: CaseDetails | null): PipelineStage => {
    if (!caseItem) return "case_review";
    
    if (caseItem.status === "on_hold") return "on_hold";
    if (caseItem.status === "pending_review") return "case_review";
    if (caseItem.status === "contract_pending" && !caseItem.contract_signed) return "contract_sent";
    if (caseItem.status === "contract_signed" && caseItem.contract_signed) return "contract_review";
    if (caseItem.status === "acknowledgment_pending" || 
        (caseItem.status === "awaiting_notarization" && !caseItem.acknowledgment_notarized)) return "acknowledgment_sent";
    if ((caseItem.status === "notarization_uploaded" || caseItem.status === "awaiting_mailed_notarization") ||
        (caseItem.status === "awaiting_notarization" && caseItem.acknowledgment_notarized)) return "notarization_review";
    if (caseItem.contract_signed && caseItem.acknowledgment_notarized) return "ready_to_activate";
    
    return "contract_sent";
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDocumentType = (type: string) => {
    const types: Record<string, string> = {
      assignment_of_judgment: "Assignment of Judgment",
      acknowledgment_of_assignment: "Acknowledgment of Assignment",
      judgment_copy: "Judgment Copy",
      supporting_document: "Supporting Document",
    };
    return types[type] || type.replace(/_/g, " ").replace(/\b\w/g, l => l.toUpperCase());
  };

  const handleActionClick = (action: string) => {
    onOpenChange(false);
    setTimeout(() => onOpenAction(action), 100);
  };

  const handleArchiveSuccess = () => {
    setArchiveDialogOpen(false);
    onOpenChange(false);
    onCaseUpdated();
  };

  const stage = getCaseStage(caseDetails);
  const stageConfig = STAGE_CONFIG[stage];
  const isReviewStage = stage === "case_review";
  const displayScore = isReviewStage ? calculateScreeningScore() : (verificationScore?.composite_score ?? null);

  const renderStageActions = () => {
    if (!caseDetails) return null;

    return (
      <div className="flex flex-wrap items-center gap-2">
        {/* Primary action based on stage */}
        {stage === "case_review" && (
          <>
            <Button 
              size="sm" 
              className="bg-orange-600 hover:bg-orange-700"
              onClick={() => handleActionClick("approve_case")}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Approve & Generate Contract
            </Button>
            <Button 
              size="sm" 
              variant="destructive"
              onClick={() => handleActionClick("reject_case")}
            >
              <XCircle className="h-4 w-4 mr-1" />
              Reject
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-destructive border-destructive hover:bg-destructive/10"
              onClick={() => handleActionClick("final_reject_case")}
            >
              <AlertCircle className="h-4 w-4 mr-1" />
              Final Reject
            </Button>
          </>
        )}

        {stage === "contract_sent" && (
          <>
            <Button 
              size="sm"
              onClick={() => handleActionClick("upload_contract")}
            >
              <Upload className="h-4 w-4 mr-1" />
              Upload Signed Contract
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 border-amber-600 hover:bg-amber-50"
              onClick={() => handleActionClick("pause")}
            >
              <Pause className="h-4 w-4 mr-1" />
              Pause
            </Button>
          </>
        )}

        {stage === "contract_review" && (
          <>
            <Button 
              size="sm" 
              className="bg-cyan-600 hover:bg-cyan-700"
              onClick={() => handleActionClick("approve_contract")}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Approve & Send Ack
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 border-amber-600 hover:bg-amber-50"
              onClick={() => handleActionClick("pause")}
            >
              <Pause className="h-4 w-4 mr-1" />
              Pause
            </Button>
          </>
        )}

        {stage === "acknowledgment_sent" && (
          <>
            <Button 
              size="sm"
              onClick={() => handleActionClick("upload_acknowledgment")}
            >
              <Upload className="h-4 w-4 mr-1" />
              Upload Notarized Ack
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 border-amber-600 hover:bg-amber-50"
              onClick={() => handleActionClick("pause")}
            >
              <Pause className="h-4 w-4 mr-1" />
              Pause
            </Button>
          </>
        )}

        {stage === "notarization_review" && (
          <>
            <Button 
              size="sm" 
              className="bg-purple-600 hover:bg-purple-700"
              onClick={() => handleActionClick("approve_notarization")}
            >
              <CheckCircle2 className="h-4 w-4 mr-1" />
              Approve Notarization
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 border-amber-600 hover:bg-amber-50"
              onClick={() => handleActionClick("return")}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Return
            </Button>
          </>
        )}

        {stage === "ready_to_activate" && (
          <>
            <Button 
              size="sm" 
              className="bg-green-600 hover:bg-green-700"
              onClick={() => handleActionClick("activate")}
            >
              <Rocket className="h-4 w-4 mr-1" />
              Activate Case
            </Button>
            <Button 
              size="sm" 
              variant="outline"
              className="text-amber-600 border-amber-600 hover:bg-amber-50"
              onClick={() => handleActionClick("return")}
            >
              <RotateCcw className="h-4 w-4 mr-1" />
              Return
            </Button>
          </>
        )}

        {stage === "on_hold" && (
          <Button 
            size="sm" 
            className="bg-green-600 hover:bg-green-700"
            onClick={() => handleActionClick("resume")}
          >
            <Play className="h-4 w-4 mr-1" />
            Resume Case
          </Button>
        )}

        {/* Archive dropdown - always available */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button size="sm" variant="outline">
              <Archive className="h-4 w-4 mr-1" />
              Archive
              <ChevronDown className="h-3 w-3 ml-1" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent>
            <DropdownMenuItem onClick={() => setArchiveDialogOpen(true)}>
              <Archive className="h-4 w-4 mr-2" />
              Archive Case
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    );
  };

  return (
    <>
      <Sheet open={open} onOpenChange={onOpenChange}>
        <SheetContent className="w-full sm:max-w-2xl lg:max-w-4xl xl:max-w-5xl overflow-hidden flex flex-col">
          {loading ? (
            <div className="flex items-center justify-center h-full">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
            </div>
          ) : caseDetails ? (
            <>
              {/* Header */}
              <SheetHeader className="space-y-3 flex-shrink-0">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <SheetTitle className="text-xl">
                      {caseDetails.case_number}
                    </SheetTitle>
                    <SheetDescription className="flex items-center gap-2">
                      <User className="h-4 w-4" />
                      {caseDetails.debtor_name}
                    </SheetDescription>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <Badge className={stageConfig.badgeClass}>
                      {stageConfig.title}
                    </Badge>
                    {/* Score Badge - Screening for review, Verification for active */}
                    {displayScore !== null ? (
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg border cursor-help ${getScoreBgColor(displayScore)}`}>
                              {isReviewStage ? (
                                <TrendingUp className="h-4 w-4" />
                              ) : (
                                <Shield className="h-4 w-4" />
                              )}
                              <span className={`font-bold ${getScoreColor(displayScore)}`}>
                                {displayScore}
                              </span>
                              <Badge variant="outline" className="text-xs">
                                {isReviewStage ? getScoreLabel(displayScore) : getConfidenceLabel(verificationScore?.confidence_level)}
                              </Badge>
                              <Info className="h-3 w-3 text-muted-foreground" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="max-w-xs text-xs">
                            {isReviewStage ? (
                              <div className="space-y-1">
                                <p className="font-semibold">Screening Score Breakdown:</p>
                                <ul className="space-y-0.5">
                                  <li>• <strong>State:</strong> MI +20, IL/IN/MN/WI +15, Others +8</li>
                                  <li>• <strong>Amount:</strong> $10k+ = +25, $5k+ = +20, $2.5k+ = +15</li>
                                  <li>• <strong>Age:</strong> &lt;1yr +20, 1-2yr +16, 2-3yr +12</li>
                                  <li>• <strong>Completeness:</strong> Up to +15 for contact info</li>
                                  <li>• <strong>Red Flags:</strong> Bankruptcy -12, Previously assigned -15</li>
                                </ul>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <p className="font-semibold">Verification Score:</p>
                                <p>Based on intelligence gathered after case acceptance. Higher scores indicate better enforcement opportunities.</p>
                              </div>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    ) : !isReviewStage ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={handleCalculateScore}
                        disabled={calculatingScore}
                        className="text-xs"
                      >
                        {calculatingScore ? (
                          <Loader2 className="h-3 w-3 mr-1 animate-spin" />
                        ) : (
                          <TrendingUp className="h-3 w-3 mr-1" />
                        )}
                        Calculate Score
                      </Button>
                    ) : null}
                  </div>
                </div>
                
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Building2 className="h-4 w-4" />
                  <span>{caseDetails.organization_name}</span>
                  <span>•</span>
                  <Badge 
                    variant="outline" 
                    className={`text-xs ${
                      caseDetails.has_active_cases 
                        ? 'bg-green-500/10 text-green-600 border-green-500/20' 
                        : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                    }`}
                  >
                    {caseDetails.has_active_cases ? 'Active Client' : 'New Client'}
                  </Badge>
                </div>
              </SheetHeader>

              {/* Tabs */}
              <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0 mt-4">
                <TabsList className="flex-shrink-0">
                  <TabsTrigger value="overview">Overview</TabsTrigger>
                  <TabsTrigger value="debtor-info">Debtor Info</TabsTrigger>
                  <TabsTrigger value="comments">Comments</TabsTrigger>
                  <TabsTrigger value="activity">Activity</TabsTrigger>
                </TabsList>

                <ScrollArea className="flex-1 -mx-6 px-6">
                  <TabsContent value="overview" className="mt-4 space-y-6 data-[state=inactive]:hidden">
                    {/* Previously Rejected Banner */}
                    {caseDetails.was_previously_rejected && (
                      <PreviouslyRejectedBanner
                        caseId={caseDetails.id}
                        wasPreviouslyRejected={caseDetails.was_previously_rejected}
                        previousRejectionCategory={caseDetails.previous_rejection_category}
                        previousRejectionNotes={caseDetails.previous_rejection_notes}
                        previousRejectionDate={caseDetails.previous_rejection_date}
                      />
                    )}

                    {/* Debtor Rejection History Warning - Cross-check against other rejected/archived cases */}
                    <DebtorRejectionWarning
                      debtorName={caseDetails.debtor_name}
                      ssnLast4={caseDetails.debtor_ssn_last4}
                      currentCaseId={caseDetails.id}
                      onViewMatchedCase={(matches) => {
                        setMatchedRejections(matches);
                        setShowComparisonSheet(true);
                      }}
                    />

                    {/* Side-by-side comparison sheet for matched rejected cases */}
                    <MatchedCaseComparisonSheet
                      open={showComparisonSheet}
                      onOpenChange={setShowComparisonSheet}
                      matchedCases={matchedRejections}
                      currentCaseId={caseDetails.id}
                    />

                    {/* Batch Review Panel - Show when case is part of a batch */}
                    {caseDetails.batch_id && (
                      <BatchCaseReviewPanel
                        batchId={caseDetails.batch_id}
                        currentCaseId={caseDetails.id}
                        onCaseApproved={() => {
                          fetchCaseDetails();
                          onCaseUpdated();
                        }}
                        onCaseRejected={() => {
                          fetchCaseDetails();
                          onCaseUpdated();
                        }}
                        onBatchContractGenerated={() => {
                          fetchCaseDetails();
                          onCaseUpdated();
                        }}
                        onSwitchCase={(newCaseId) => {
                          setCurrentViewedCaseId(newCaseId);
                        }}
                      />
                    )}
                    
                    {/* Case Assessment - Only show for case_review stage */}
                    {isReviewStage && (() => {
                      const assessment = getCaseAssessment();
                      return (
                        <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
                          <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold flex items-center gap-2">
                              <Scale className="h-4 w-4" />
                              Case Assessment
                            </h3>
                            <Badge className={`${getScoreBgColor(assessment.score)} ${getScoreColor(assessment.score)}`}>
                              Score: {assessment.score}
                            </Badge>
                          </div>
                          
                          {/* Strengths */}
                          {assessment.strengths.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-green-600 dark:text-green-400">
                                <CheckCircle2 className="h-4 w-4" />
                                <span className="text-xs font-semibold uppercase">Strengths</span>
                              </div>
                              <ul className="text-sm space-y-0.5 pl-6">
                                {assessment.strengths.map((s, i) => (
                                  <li key={i} className="text-muted-foreground">• {s}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {/* Red Flags */}
                          {assessment.redFlags.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-destructive">
                                <AlertTriangle className="h-4 w-4" />
                                <span className="text-xs font-semibold uppercase">Red Flags</span>
                              </div>
                              <ul className="text-sm space-y-0.5 pl-6">
                                {assessment.redFlags.map((f, i) => (
                                  <li key={i} className="text-destructive">{f}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                          
                          {/* Missing Info */}
                          {assessment.missingInfo.length > 0 && (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 text-amber-600 dark:text-amber-400">
                                <CircleDot className="h-4 w-4" />
                                <span className="text-xs font-semibold uppercase">Missing Info</span>
                              </div>
                              <ul className="text-sm space-y-0.5 pl-6">
                                {assessment.missingInfo.slice(0, 4).map((m, i) => (
                                  <li key={i} className="text-muted-foreground">• {m}</li>
                                ))}
                                {assessment.missingInfo.length > 4 && (
                                  <li className="text-muted-foreground italic">+{assessment.missingInfo.length - 4} more</li>
                                )}
                              </ul>
                            </div>
                          )}
                          
                          {/* Recommendation */}
                          <div className={`p-2 rounded-md text-sm font-medium ${
                            assessment.recommendation.startsWith('APPROVE -') 
                              ? 'bg-green-500/10 text-green-700 dark:text-green-300'
                              : assessment.recommendation.startsWith('REJECT') 
                              ? 'bg-red-500/10 text-red-700 dark:text-red-300'
                              : 'bg-amber-500/10 text-amber-700 dark:text-amber-300'
                          }`}>
                            {assessment.recommendation.startsWith('APPROVE') && <ThumbsUp className="h-4 w-4 inline mr-2" />}
                            {assessment.recommendation.startsWith('REJECT') && <ThumbsDown className="h-4 w-4 inline mr-2" />}
                            {assessment.recommendation.startsWith('REVIEW') && <AlertCircle className="h-4 w-4 inline mr-2" />}
                            {assessment.recommendation.startsWith('CONSIDER') && <AlertCircle className="h-4 w-4 inline mr-2" />}
                            {assessment.recommendation}
                          </div>
                        </div>
                      );
                    })()}

                    {/* Financial Summary */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <DollarSign className="h-4 w-4" />
                        Financial Summary
                      </h3>
                      <div className="grid grid-cols-3 gap-3 text-sm">
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <span className="text-muted-foreground text-xs">Original Judgment</span>
                          <p className="font-semibold text-lg">{formatCurrency(caseDetails.original_judgment_amount)}</p>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <span className="text-muted-foreground text-xs">Interest Accrued</span>
                          <p className="font-semibold text-lg text-blue-600 dark:text-blue-400">
                            {interestCalc ? formatCurrency(interestCalc.accrued_interest) : '--'}
                          </p>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <span className="text-muted-foreground text-xs">Total Owed</span>
                          <p className="font-semibold text-lg text-green-600 dark:text-green-400">
                            {interestCalc ? formatCurrency(interestCalc.total_due) : formatCurrency(caseDetails.original_judgment_amount)}
                          </p>
                        </div>
                      </div>
                    </div>

                    <Separator />

                    {/* Judgment Details */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <Scale className="h-4 w-4" />
                        Judgment Details
                      </h3>
                      <div className="grid grid-cols-2 gap-3 text-sm">
                        <div>
                          <span className="text-muted-foreground">Date</span>
                          <p className="font-medium">
                            {caseDetails.judgment_date ? format(new Date(caseDetails.judgment_date), "MMM d, yyyy") : "N/A"}
                          </p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">State</span>
                          <p className="font-medium">{caseDetails.judgment_state}</p>
                        </div>
                        <div>
                          <span className="text-muted-foreground">County</span>
                          <p className="font-medium">{caseDetails.judgment_county || "N/A"}</p>
                        </div>
                        {caseDetails.court_case_number && (
                          <div>
                            <span className="text-muted-foreground">Court Case #</span>
                            <p className="font-medium">{caseDetails.court_case_number}</p>
                          </div>
                        )}
                      </div>
                    </div>

                    <Separator />

                    {/* Info Completeness Summary */}
                    {(() => {
                      const completeness = getInfoCompleteness();
                      const percentage = Math.round((completeness.filled / completeness.total) * 100);
                      return (
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold flex items-center gap-2">
                            <Info className="h-4 w-4" />
                            Information Completeness
                          </h3>
                          <div className="space-y-2">
                            <div className="flex items-center justify-between text-sm">
                              <span className="text-muted-foreground">
                                {completeness.filled} of {completeness.total} sections have data
                              </span>
                              <span className="font-medium">{percentage}%</span>
                            </div>
                            <Progress value={percentage} className="h-2" />
                            {completeness.sections.length > 0 && completeness.sections.length <= 4 && (
                              <p className="text-xs text-muted-foreground">
                                Missing: {completeness.sections.join(", ")}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })()}

                    <Separator />

                    {/* Debtor Information */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <User className="h-4 w-4" />
                        Debtor Information
                      </h3>
                      <div className="space-y-2 text-sm">
                        <div className="flex items-start gap-2">
                          <Home className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div>
                            <span className="text-muted-foreground">Address</span>
                            <p className="font-medium">
                              {caseDetails.debtor_address_line1 ? (
                                <>
                                  {caseDetails.debtor_address_line1}
                                  {caseDetails.debtor_city && `, ${caseDetails.debtor_city}`}
                                  {caseDetails.debtor_state && `, ${caseDetails.debtor_state}`}
                                  {caseDetails.debtor_zip_code && ` ${caseDetails.debtor_zip_code}`}
                                </>
                              ) : (
                                <span className="text-muted-foreground italic">Not provided</span>
                              )}
                            </p>
                          </div>
                        </div>
                        {caseDetails.debtor_phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4 text-muted-foreground" />
                            <p className="font-medium">{caseDetails.debtor_phone}</p>
                          </div>
                        )}
                        {caseDetails.debtor_email && (
                          <div className="flex items-center gap-2">
                            <Mail className="h-4 w-4 text-muted-foreground" />
                            <p className="font-medium">{caseDetails.debtor_email}</p>
                          </div>
                        )}
                        {caseDetails.employer_name && (
                          <div className="flex items-start gap-2">
                            <Briefcase className="h-4 w-4 text-muted-foreground mt-0.5" />
                            <div>
                              <span className="text-muted-foreground">Employer</span>
                              <p className="font-medium">{caseDetails.employer_name}</p>
                              {caseDetails.employer_address && (
                                <p className="text-muted-foreground text-xs">{caseDetails.employer_address}</p>
                              )}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>

                    <Separator />

                    {/* Red Flags */}
                    {caseDetails.has_bankruptcy_filing && (
                      <>
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold flex items-center gap-2 text-destructive">
                            <AlertTriangle className="h-4 w-4" />
                            Red Flags
                          </h3>
                          <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-lg text-sm text-destructive">
                            Bankruptcy filing reported for this debtor
                          </div>
                        </div>
                        <Separator />
                      </>
                    )}

                    {/* Documents */}
                    <div className="space-y-3">
                      <h3 className="text-sm font-semibold flex items-center gap-2">
                        <FileText className="h-4 w-4" />
                        Documents ({documents.length})
                      </h3>
                      {documents.length === 0 ? (
                        <p className="text-sm text-muted-foreground italic">No documents uploaded</p>
                      ) : (
                        <div className="space-y-2">
                          {documents.map((doc) => (
                            <div 
                              key={doc.id} 
                              className="p-3 bg-muted/50 rounded-lg text-sm space-y-2"
                            >
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2 min-w-0">
                                  <FileText className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                                  <div className="min-w-0">
                                    <p className="font-medium truncate">{formatDocumentType(doc.document_type)}</p>
                                    <p className="text-xs text-muted-foreground truncate">{doc.file_name}</p>
                                  </div>
                                </div>
                                <div className="flex items-center gap-1 flex-shrink-0">
                                  {doc.file_path && (
                                    <Button
                                      variant="ghost"
                                      size="sm"
                                      className="h-7 px-2"
                                      onClick={async () => {
                                        try {
                                          const { data, error } = await supabase.storage
                                            .from("documents")
                                            .createSignedUrl(doc.file_path, 3600);
                                          if (error) throw error;
                                          window.open(data.signedUrl, "_blank");
                                        } catch (error) {
                                          console.error("Error opening document:", error);
                                          toast.error("Failed to open document");
                                        }
                                      }}
                                    >
                                      <Eye className="h-3.5 w-3.5" />
                                    </Button>
                                  )}
                                  {doc.signed_at && (
                                    <Badge variant="outline" className="text-xs bg-green-500/10 text-green-600 border-green-500/20">
                                      Signed
                                    </Badge>
                                  )}
                                  {doc.notary_status === "completed" && (
                                    <Badge variant="outline" className="text-xs bg-purple-500/10 text-purple-600 border-purple-500/20">
                                      Notarized
                                    </Badge>
                                  )}
                                </div>
                              </div>
                              
                              {/* Signature details */}
                              {doc.signed_at && (
                                <div className="pt-2 border-t border-border/50 space-y-1">
                                  <div className="flex items-center gap-4 text-xs text-muted-foreground">
                                    <span className="flex items-center gap-1">
                                      <User className="h-3 w-3" />
                                      {doc.signer_name || (doc.signature_data as any)?.signedBy || "Unknown"}
                                    </span>
                                    <span className="flex items-center gap-1">
                                      <Calendar className="h-3 w-3" />
                                      {format(new Date(doc.signed_at), "MMM d, yyyy 'at' h:mm a")}
                                    </span>
                                  </div>
                                  {/* Show signature preview if available */}
                                  {(doc.signature_data as any)?.signature && (
                                    <div className="mt-2 p-2 bg-white rounded border">
                                      <img 
                                        src={(doc.signature_data as any).signature} 
                                        alt="Signature" 
                                        className="max-h-12 mx-auto"
                                      />
                                    </div>
                                  )}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Case Notes */}
                    {caseDetails.notes && (
                      <>
                        <Separator />
                        <div className="space-y-3">
                          <h3 className="text-sm font-semibold">Notes</h3>
                          <p className="text-sm bg-muted p-3 rounded-lg whitespace-pre-wrap">
                            {caseDetails.notes}
                          </p>
                        </div>
                      </>
                    )}
                  </TabsContent>

                  {/* Debtor Info Tab - Full creditor submitted info */}
                  <TabsContent value="debtor-info" className="mt-4 data-[state=inactive]:hidden">
                    {caseDetails ? (
                      <CreditorSubmittedInfoCard
                        caseData={caseDetails}
                        onEnrichClick={() => {}}
                        canEnrich={false}
                        title="Creditor Submitted Information"
                        description="All debtor information submitted by the creditor for this case."
                      />
                    ) : (
                      <div className="text-center py-8 text-muted-foreground">Loading debtor information...</div>
                    )}
                  </TabsContent>

                  <TabsContent value="comments" className="mt-4 data-[state=inactive]:hidden">
                    <CaseComments caseId={caseDetails.id} isStaff={true} />
                  </TabsContent>

                  <TabsContent value="activity" className="mt-4 data-[state=inactive]:hidden">
                    <CaseActivityTimeline caseId={caseDetails.id} isStaff={true} />
                  </TabsContent>
                </ScrollArea>
              </Tabs>

              {/* Footer Actions */}
              <div className="flex-shrink-0 pt-4 border-t mt-4 space-y-3">
                {renderStageActions()}
                
                <div className="flex items-center justify-between">
                  <Button variant="link" size="sm" className="text-muted-foreground p-0" asChild>
                    <Link 
                      to={stage === "case_review" 
                        ? `/admin/intake/${caseDetails.organization_id}/case/${caseDetails.id}`
                        : `/admin/cases/${caseDetails.id}`
                      }
                      state={{ source: 'case-workflow', organizationId: caseDetails.organization_id, organizationName: caseDetails.organization_name }}
                    >
                      <ExternalLink className="h-3 w-3 mr-1" />
                      View Full Case Page
                    </Link>
                  </Button>
                  <span className="text-xs text-muted-foreground">
                    Updated {format(new Date(caseDetails.updated_at), "MMM d, h:mm a")}
                  </span>
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-full text-muted-foreground">
              Case not found
            </div>
          )}
        </SheetContent>
      </Sheet>

      {caseDetails && (
        <ArchiveCaseDialog
          open={archiveDialogOpen}
          onOpenChange={setArchiveDialogOpen}
          caseId={caseDetails.id}
          caseNumber={caseDetails.case_number}
          debtorName={caseDetails.debtor_name}
          currentStatus={caseDetails.status}
          onSuccess={handleArchiveSuccess}
        />
      )}
    </>
  );
}
