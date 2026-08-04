import { useState, useEffect } from "react";
import { useNavigate, useParams, useLocation, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, FileText, Download, Eye, AlertCircle, Trash2, ArrowLeft, FolderOpen } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import { groupDocumentsByType, getDocumentTypeInfo } from "@/lib/documentTypeLabels";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Alert, AlertDescription } from "@/components/ui/alert";
import CaseComments from "@/components/CaseComments";
import CaseActivityTimeline from "@/components/CaseActivityTimeline";
import { DeleteCaseDialog } from "@/components/admin/DeleteCaseDialog";
import { DocumentViewerDialog } from "@/components/DocumentViewerDialog";
import { RejectCaseDialog } from "@/components/admin/RejectCaseDialog";
import { CreditorSubmittedInfoCard } from "@/components/creditor/CreditorSubmittedInfoCard";
import { PreviouslyRejectedBanner } from "@/components/admin/PreviouslyRejectedBanner";
import { DebtorRejectionWarning, RejectionHistory } from "@/components/admin/DebtorRejectionWarning";
import { BatchCaseReviewPanel } from "@/components/admin/BatchCaseReviewPanel";
import { MatchedCaseComparisonSheet } from "@/components/admin/MatchedCaseComparisonSheet";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

interface DebtorProfile {
  id: string;
  living_situation?: string;
  employment_status?: string;
  employer_name?: string;
  employer_address?: string;
  income_estimate?: number;
  income_frequency?: string;
  owns_real_estate?: boolean;
  real_estate_details?: string;
  owns_vehicle?: boolean;
  vehicle_details?: string;
  has_bank_accounts?: boolean;
  bank_details?: string;
  marital_status?: string;
  spouse_name?: string;
  spouse_employer?: string;
  prior_enforcement_history?: string;
  additional_notes?: string;
}

interface CaseData {
  id: string;
  case_number: string;
  creditor_id: string;
  debtor_name: string;
  debtor_email?: string;
  debtor_phone?: string;
  debtor_address_line1?: string;
  debtor_address_line2?: string;
  debtor_city?: string;
  debtor_state?: string;
  debtor_zip_code?: string;
  debtor_ssn_last4?: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  judgment_county?: string;
  court_name?: string;
  court_case_number?: string;
  submitted_at: string;
  notes?: string;
  screening_notes?: string;
  has_original_judgment_copy?: boolean;
  previously_assigned?: boolean;
  is_default_judgment?: boolean;
  has_received_payments?: boolean;
  payments_received_amount?: number;
  has_bankruptcy_filing?: boolean;
  debtor_moved_out_of_country?: boolean;
  debtor_age_or_status?: string;
  attorney_represented?: boolean;
  judgment_against_business?: boolean;
  written_interest_clause_text?: string;
  // Previous rejection fields
  was_previously_rejected?: boolean;
  previous_rejection_category?: string | null;
  previous_rejection_notes?: string | null;
  previous_rejection_date?: string | null;
  organization: {
    name: string;
    contact_email: string;
    contract_type?: string;
    commission_override?: number;
  };
  batch_id?: string;
  creditor: {
    full_name: string;
  };
  debtor_profiles?: DebtorProfile[];
}

interface Document {
  id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  document_category?: string | null;
  created_at: string;
  mime_type?: string;
}

interface FinancialData {
  balance_principal: number;
  balance_interest: number;
  balance_total: number;
  description?: string;
}

export default function IntakeCaseReview() {
  const navigate = useNavigate();
  const location = useLocation();
  const { organizationId, caseId } = useParams<{ organizationId: string; caseId: string }>();
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [financials, setFinancials] = useState<FinancialData | null>(null);
  const [loading, setLoading] = useState(true);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectDialog, setShowRejectDialog] = useState(false);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  
  // Document viewer dialog
  const [viewerDialogOpen, setViewerDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  // Matched case comparison sheet
  const [showComparisonSheet, setShowComparisonSheet] = useState(false);
  const [matchedRejections, setMatchedRejections] = useState<RejectionHistory[]>([]);

  // Approval fields
  const [assignmentType, setAssignmentType] = useState<'contingency' | 'outright'>('contingency');
  const [purchaseAmount, setPurchaseAmount] = useState<number>(0);
  const [isDeceasedCreditor, setIsDeceasedCreditor] = useState(false);
  const [creditorRepName, setCreditorRepName] = useState('');
  const [creditorRepTitle, setCreditorRepTitle] = useState('');
  const [notes, setNotes] = useState('');

  // Source context for breadcrumbs
  const sourceContext = location.state as { source?: string; organizationName?: string } | null;

  useEffect(() => {
    if (caseId) {
      fetchCaseData();
      fetchFinancials();
    }
  }, [caseId]);

  const fetchFinancials = async () => {
    try {
      const { data, error } = await supabase
        .from("v_case_financials")
        .select("balance_principal, balance_interest, balance_total")
        .eq("case_id", caseId)
        .single();

      if (!error && data) {
        setFinancials(data as FinancialData);
      }
    } catch (error) {
      console.error("Error fetching financials:", error);
    }
  };

  const fetchCaseData = async () => {
    try {
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .single();

      if (error) throw error;

      // Fetch related data separately (joins not supported in MongoDB client)
      let orgData: any = null;
      let profileData: any = null;
      let debtorProfileData: any = null;

      if (data.organization_id) {
        const { data: org } = await supabase.from("organizations")
          .select("name, contact_email, contract_type, commission_override, partner_type")
          .eq("id", data.organization_id).maybeSingle();
        orgData = org;
      }
      if (data.creditor_id) {
        const { data: prof } = await supabase.from("profiles")
          .select("full_name").eq("id", data.creditor_id).maybeSingle();
        profileData = prof;
      }
      const { data: dpList } = await supabase.from("debtor_profiles")
        .select("*").eq("case_id", caseId).limit(1);
      debtorProfileData = dpList?.[0] || null;

      if (orgData?.partner_type === 'referral') {
        toast.error("Referral-only partners cannot submit cases for collection.");
        navigate("/admin/intake");
        return;
      }
      
      // Normalize debtor_aliases
      const aliases = data.debtor_aliases;
      if (typeof aliases === 'string') {
        data.debtor_aliases = aliases.split(',').map((s: string) => s.trim()).filter(Boolean);
      } else if (!Array.isArray(aliases)) {
        data.debtor_aliases = [];
      }
      
      setCaseData({
        ...data,
        organization: orgData || { name: "Unknown" },
        creditor: profileData || { full_name: "Unknown" },
        debtor_profiles: debtorProfileData ? [debtorProfileData] : []
      } as any);

      const { data: docsData } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId);

      setDocuments(docsData || []);
    } catch (error: any) {
      console.error("Error fetching case:", error);
      toast.error("Failed to load case");
    } finally {
      setLoading(false);
    }
  };

  const calculateScore = (): number => {
    if (!caseData) return 0;
    
    let score = 0;
    const maxScore = 100;
    
    // CORE JUDGMENT INFO (max 30 points)
    if (caseData.judgment_state && ['MI','IL','IN','MN','WI'].includes(caseData.judgment_state)) score += 5;
    if (caseData.judgment_county) score += 5;
    if (caseData.court_case_number) score += 5;
    if (caseData.court_name) score += 5;
    if (caseData.judgment_date) score += 5;
    if (caseData.original_judgment_amount && caseData.original_judgment_amount >= 1000) score += 5;
    
    // DEBTOR IDENTITY (max 25 points)
    if (caseData.debtor_name || (caseData.debtor_first_name && caseData.debtor_last_name)) score += 5;
    if (caseData.debtor_address_line1) score += 5;
    if (caseData.debtor_phone) score += 3;
    if (caseData.debtor_email) score += 3;
    if (caseData.debtor_dob) score += 3;
    if (caseData.debtor_ssn_last4) score += 3;
    if (caseData.debtor_county) score += 3;
    
    // ENFORCEMENT DATA (max 25 points) — critical for actually collecting
    if (caseData.employer_name) score += 8;
    if (caseData.employer_address) score += 4;
    if (caseData.known_bank_name) score += 8;
    if (caseData.vehicle_description) score += 5;
    
    // SCREENING (max 20 points) — negative flags REDUCE score
    score += 10; // Base screening points
    if (caseData.has_bankruptcy_filing === true) score -= 15;
    if (caseData.is_military_service_member === true) score -= 10;
    if (caseData.debtor_moved_out_of_country === true) score -= 10;
    if (caseData.previously_assigned === true) score -= 5;
    // Judgment age bonus
    if (caseData.judgment_date) {
      const yearsOld = (Date.now() - new Date(caseData.judgment_date).getTime()) / (1000*60*60*24*365);
      if (yearsOld <= 2) score += 10;
      else if (yearsOld <= 5) score += 5;
      // Old judgments don't get points
    }

    return Math.max(0, Math.min(maxScore, Math.round(score)));
  };

  const getScoreBadge = (score: number) => {
    if (score >= 75) {
      return <Badge className="bg-green-600 text-white text-lg">{score} - Excellent</Badge>;
    } else if (score >= 55) {
      return <Badge className="bg-yellow-600 text-white text-lg">{score} - Good</Badge>;
    } else {
      return <Badge className="bg-red-600 text-white text-lg">{score} - Review</Badge>;
    }
  };

  const getRedFlags = () => {
    if (!caseData) return [];
    const flags = [];
    if (caseData.previously_assigned) flags.push("Previously assigned");
    if (caseData.has_bankruptcy_filing) flags.push("Bankruptcy filing");
    if (caseData.debtor_moved_out_of_country) flags.push("Debtor out of country");
    if (caseData.debtor_age_or_status?.toLowerCase().includes('deceased')) flags.push("Deceased debtor");
    return flags;
  };

  const handleDownload = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage.from('documents').download(filePath);
      if (error) throw error;
      const url = window.URL.createObjectURL(data);
      const a = window.document.createElement('a');
      a.href = url;
      a.download = fileName;
      window.document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      window.document.body.removeChild(a);
      toast.success('Document downloaded');
    } catch (error: any) {
      console.error('Error downloading:', error);
      toast.error('Failed to download document');
    }
  };

  const handleViewDocument = (doc: Document) => {
    setSelectedDocument(doc);
    setViewerDialogOpen(true);
  };

  const handleApprove = async () => {
    if (!caseData) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const commissionResponse = await supabase.functions.invoke("calculate-commission/" + organizationId);
      
      if (commissionResponse.error) {
        throw new Error(`Failed to calculate commission: ${commissionResponse.error.message || 'Unknown error'}`);
      }

      const commission = commissionResponse.data;
      
      if (!commission || !commission.pricing_plan) {
        throw new Error("No pricing plan found for this organization.");
      }

      const contractType = caseData?.organization?.contract_type || 'standard';
      const isBatch = !!caseData.batch_id;
      
      const { data: existingContracts } = await supabase
        .from('documents')
        .select('id, document_type, file_name, created_at')
        .eq('organization_id', organizationId)
        .eq('document_type', 'assignment_of_judgment')
        .not('signed_at', 'is', null)
        .order('created_at', { ascending: false });
      
      const hasExistingContract = existingContracts && existingContracts.length > 0;
      
      // Determine the exact document_type to use based on contract type, batch, and existing contracts
      let targetDocumentType: string;
      let parentContractId: string | undefined;
      
      if (contractType === 'master_agreement') {
        // Master agreement partners use Schedule A for each case
        const { data: masterAgreement } = await supabase
          .from('documents')
          .select('id, file_name')
          .eq('organization_id', organizationId)
          .in('document_type', ['master_contingency_contract', 'master_outright_contract'])
          .not('signed_at', 'is', null)
          .single();
        
        if (!masterAgreement) {
          throw new Error('Master Agreement must be signed before submitting cases.');
        }
        
        targetDocumentType = 'schedule_a';
        parentContractId = masterAgreement.id;
        
      } else if (isBatch) {
        // Batch submissions
        if (!hasExistingContract) {
          // First batch - use multi contract
          targetDocumentType = assignmentType === 'outright'
            ? 'multi_outright_contract'
            : 'multi_contingency_contract';
        } else {
          // Subsequent batch - use amendment
          targetDocumentType = assignmentType === 'outright'
            ? 'outright_amendment'
            : 'contingency_amendment';
          parentContractId = existingContracts![0].id;
        }
      } else {
        // Single case submissions
        if (!hasExistingContract) {
          // First case - use single contract
          targetDocumentType = assignmentType === 'outright'
            ? 'single_outright_contract'
            : 'single_contingency_contract';
        } else {
          // Additional case - use amendment
          targetDocumentType = assignmentType === 'outright'
            ? 'outright_amendment'
            : 'contingency_amendment';
          parentContractId = existingContracts![0].id;
        }
      }

      // Set to contract_review - admin must approve contracts in ContractReview before client sees them
      const { error: updateError } = await supabase
        .from("cases")
        .update({
          status: "contract_review",
          approved_at: new Date().toISOString(),
          assigned_staff_id: user.id,
          pricing_plan_id: commission?.pricing_plan?.id,
          commission_rate_snapshot: commission?.commission_rate || 50,
          assignment_type: assignmentType,
          purchase_amount: assignmentType === 'outright' ? purchaseAmount : null,
          outright_purchase_price: assignmentType === 'outright' ? purchaseAmount : null,
          is_deceased_creditor: isDeceasedCreditor,
          creditor_representative_name: isDeceasedCreditor ? creditorRepName : null,
          creditor_representative_title: isDeceasedCreditor ? creditorRepTitle : null,
          notes: notes || caseData.notes,
        })
        .eq("id", caseId);

      if (updateError) throw updateError;

      // Query template by document_type ONLY (no name matching)
      const { data: template } = await supabase
        .from('document_templates')
        .select('id, name')
        .eq('document_type', targetDocumentType)
        .eq('is_active', true)
        .maybeSingle();

      if (!template) {
        throw new Error(`No active template found for document type: ${targetDocumentType}`);
      }
      
      console.log(`Selected template: ${template.name} (type: ${targetDocumentType})`);


      const generateBody: any = { 
        template_id: template.id, 
        case_id: caseId,
        // Explicitly set document_type for the generated document record
        // This ensures ContractReview can find it (filters by assignment_of_judgment)
        document_type: 'assignment_of_judgment'
      };
      if (parentContractId) generateBody.override_fields = { parent_contract_id: parentContractId };

      // Generate CONTRACT ONLY (acknowledgment will be generated after contract is signed)
      const mainDocResult = await supabase.functions.invoke('generate-document', { body: generateBody });
      console.log('Contract generation result:', mainDocResult);

      if (mainDocResult.error) {
        console.error('Contract generation failed:', mainDocResult.error);
        throw new Error('Failed to generate contract document');
      }

      // Note: Acknowledgment will be generated AFTER contract is signed (Phase 2)
      // This keeps contract signing separate from acknowledgment notarization
      toast.success(`Case approved! ${hasExistingContract ? 'Amendment' : 'Contract'} generated. Review in Contract Review before sending to client.`);
      // Navigate back to source - if from case-workflow, go back there
      if (sourceContext?.source === 'case-workflow') {
        navigate("/admin/onboarding-pipeline");
      } else {
        navigate("/admin/intake");
      }
    } catch (error: any) {
      console.error("Error approving case:", error);
      toast.error(error.message || "Failed to approve case");
    } finally {
      setProcessing(false);
      setShowApprovalDialog(false);
    }
  };

  const handleReject = async (category: string, rejectionNotes: string) => {
    if (!caseData) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const rejectionMessage = `Rejection Reason: ${category}${rejectionNotes ? `\nDetails: ${rejectionNotes}` : ''}`;

      // If this case was previously rejected (resubmission), preserve the history
      const updateData: any = {
        status: "rejected",
        assigned_staff_id: user.id,
        // Save to proper rejection columns
        rejection_category: category,
        rejection_notes: rejectionNotes || null,
        rejection_date: new Date().toISOString(),
        rejected_by: user.id,
        // Also append to screening_notes for audit trail
        screening_notes: caseData.screening_notes 
          ? `${caseData.screening_notes}\n\n--- REJECTION ---\n${rejectionMessage}` 
          : `--- REJECTION ---\n${rejectionMessage}`,
      };

      // If re-rejecting a previously rejected case, store the previous rejection info
      if (caseData.was_previously_rejected) {
        updateData.was_previously_rejected = true;
        updateData.previous_rejection_category = caseData.previous_rejection_category;
        updateData.previous_rejection_notes = caseData.previous_rejection_notes;
        updateData.previous_rejection_date = caseData.previous_rejection_date;
      }

      const { error } = await supabase
        .from("cases")
        .update(updateData)
        .eq("id", caseId);

      if (error) throw error;

      // Mark any pending resubmissions as rejected (clear the queue for this rejection cycle)
      await supabase
        .from("case_resubmissions")
        .update({
          review_outcome: "rejected",
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id,
          review_notes: `Re-rejected: ${category}`,
        })
        .eq("case_id", caseId)
        .is("reviewed_at", null);

      toast.success("Case rejected");
      // Navigate back to source - if from case-workflow, go back there
      if (sourceContext?.source === 'case-workflow') {
        navigate("/admin/onboarding-pipeline");
      } else {
        navigate("/admin/intake");
      }
    } catch (error: any) {
      console.error("Error rejecting case:", error);
      toast.error(error.message || "Failed to reject case");
    } finally {
      setProcessing(false);
      setShowRejectDialog(false);
    }
  };

  const handleBack = () => {
    if (sourceContext?.source === 'case-workflow') {
      navigate("/admin/onboarding-pipeline");
    } else if (sourceContext?.source === 'new-clients' && organizationId) {
      navigate(`/admin/intake/${organizationId}`, { state: { source: 'new-clients' } });
    } else {
      navigate("/admin/intake");
    }
  };

  if (loading || !caseData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading case...</p>
      </div>
    );
  }

  const score = calculateScore();
  const redFlags = getRedFlags();
  const profile = caseData.debtor_profiles?.[0];

  const renderYesNo = (value: boolean | undefined | null, isWarning = false) => {
    if (value === true) {
      return isWarning 
        ? <Badge className="bg-red-100 text-red-800"><AlertCircle className="h-3 w-3 mr-1" />Yes</Badge>
        : <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Yes</Badge>;
    }
    if (value === false) return <Badge variant="secondary">No</Badge>;
    return <Badge variant="outline">N/A</Badge>;
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Breadcrumbs */}
        <Breadcrumb>
          <BreadcrumbList>
            {sourceContext?.source === 'case-workflow' ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/admin/onboarding-pipeline">Case Workflow</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <span className="text-foreground">{sourceContext?.organizationName || caseData?.organization?.name || "Unknown"}</span>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{caseData.case_number}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : sourceContext?.source === 'new-clients' ? (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/admin/new-clients">New Clients Queue</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to={`/admin/intake/${organizationId}`} state={{ source: 'new-clients' }}>
                      {sourceContext?.organizationName || caseData?.organization?.name || "Unknown"}
                    </Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{caseData.case_number}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            ) : (
              <>
                <BreadcrumbItem>
                  <BreadcrumbLink asChild>
                    <Link to="/admin/intake">Case Submission Review</Link>
                  </BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{caseData.case_number}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" size="icon" onClick={handleBack}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-3xl font-bold">Case Review</h1>
              <p className="text-muted-foreground">Review case details and documentation</p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" className="text-destructive" onClick={() => setShowDeleteDialog(true)}>
              <Trash2 className="h-4 w-4 mr-2" />
              Delete
            </Button>
            <Button variant="destructive" onClick={() => setShowRejectDialog(true)}>
              <XCircle className="h-4 w-4 mr-2" />
              Reject
            </Button>
            <Button onClick={() => setShowApprovalDialog(true)}>
              <CheckCircle className="h-4 w-4 mr-2" />
              Approve
            </Button>
          </div>
        </div>

        {/* Score Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-2xl">{caseData.case_number}</CardTitle>
                <p className="text-muted-foreground">{caseData?.organization?.name || "Unknown"}</p>
              </div>
              {getScoreBadge(score)}
            </div>
          </CardHeader>
        </Card>

        {/* Debtor Rejection History Warning - Cross-check against other rejected cases */}
        <DebtorRejectionWarning
          debtorName={caseData.debtor_name}
          ssnLast4={caseData.debtor_ssn_last4}
          currentCaseId={caseData.id}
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
          currentCaseId={caseData.id}
          onAutoReject={(category, notes) => {
            handleReject(category, notes);
          }}
        />

        {/* Previously Rejected Banner */}
        {(caseData.was_previously_rejected) && (
          <PreviouslyRejectedBanner
            caseId={caseData.id}
            wasPreviouslyRejected={caseData.was_previously_rejected}
            previousRejectionCategory={caseData.previous_rejection_category}
            previousRejectionNotes={caseData.previous_rejection_notes}
            previousRejectionDate={caseData.previous_rejection_date}
          />
        )}

        {/* Batch Context Panel - Show when case is part of a batch */}
        {caseData.batch_id && (
          <BatchCaseReviewPanel
            batchId={caseData.batch_id}
            currentCaseId={caseData.id}
            onCaseApproved={() => fetchCaseData()}
            onCaseRejected={() => fetchCaseData()}
            onBatchContractGenerated={() => {
              // Navigate to batch contract generation
              toast.info("Batch contract generation - will be implemented next");
            }}
          />
        )}

        {/* Red Flags */}
        {redFlags.length > 0 && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Red Flags:</strong> {redFlags.join(", ")}
            </AlertDescription>
          </Alert>
        )}

        {/* Case Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Debtor Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Name</p>
                <p className="font-medium">{caseData.debtor_name}</p>
              </div>
              {caseData.debtor_email && (
                <div>
                  <p className="text-sm text-muted-foreground">Email</p>
                  <p className="font-medium">{caseData.debtor_email}</p>
                </div>
              )}
              {caseData.debtor_phone && (
                <div>
                  <p className="text-sm text-muted-foreground">Phone</p>
                  <p className="font-medium">{caseData.debtor_phone}</p>
                </div>
              )}
              {caseData.debtor_address_line1 && (
                <div>
                  <p className="text-sm text-muted-foreground">Address</p>
                  <p className="font-medium">
                    {caseData.debtor_address_line1}
                    {caseData.debtor_address_line2 && <>, {caseData.debtor_address_line2}</>}
                    <br />
                    {caseData.debtor_city}, {caseData.debtor_state} {caseData.debtor_zip_code}
                  </p>
                </div>
              )}
              {caseData.debtor_ssn_last4 && (
                <div>
                  <p className="text-sm text-muted-foreground">SSN Last 4</p>
                  <p className="font-medium font-mono">****{caseData.debtor_ssn_last4}</p>
                </div>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Judgment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Original Judgment</p>
                <p className="font-medium text-2xl">
                  ${(caseData.original_judgment_amount || 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                </p>
              </div>
              {financials && financials.balance_interest > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Interest Accrued</p>
                  <p className="font-medium text-lg text-orange-600">
                    +${Number(financials.balance_interest).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              )}
              {financials && (
                <div className="pt-2 border-t">
                  <p className="text-sm text-muted-foreground">Total Balance</p>
                  <p className="font-bold text-2xl text-green-600">
                    ${Number(financials.balance_total).toLocaleString('en-US', { minimumFractionDigits: 2 })}
                  </p>
                </div>
              )}
              <Separator />
              <div>
                <p className="text-sm text-muted-foreground">Judgment Date</p>
                <p className="font-medium">{new Date(caseData.judgment_date).toLocaleDateString()}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">State</p>
                <p className="font-medium">{caseData.judgment_state}</p>
              </div>
              {caseData.court_name && (
                <div>
                  <p className="text-sm text-muted-foreground">Court</p>
                  <p className="font-medium">{caseData.court_name}</p>
                </div>
              )}
              {caseData.court_case_number && (
                <div>
                  <p className="text-sm text-muted-foreground">Court Case #</p>
                  <p className="font-medium">{caseData.court_case_number}</p>
                </div>
              )}
              {caseData.judgment_county && (
                <div>
                  <p className="text-sm text-muted-foreground">Judgment County</p>
                  <p className="font-medium">{caseData.judgment_county}</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Phase 4: ALL Pre-Screening Information */}
        <Card>
          <CardHeader>
            <CardTitle>Pre-Screening Information (Complete)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-muted-foreground mb-1">Original Judgment Copy</p>
                {renderYesNo(caseData.has_original_judgment_copy)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Previously Assigned</p>
                {renderYesNo(caseData.previously_assigned, true)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Default Judgment</p>
                {renderYesNo(caseData.is_default_judgment)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Received Payments</p>
                {renderYesNo(caseData.has_received_payments)}
              </div>
              {caseData.has_received_payments && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Payment Amount</p>
                  <p className="font-medium">${(caseData.payments_received_amount || 0).toLocaleString()}</p>
                </div>
              )}
              <div>
                <p className="text-sm text-muted-foreground mb-1">Bankruptcy Filing</p>
                {renderYesNo(caseData.has_bankruptcy_filing, true)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Debtor Out of Country</p>
                {renderYesNo(caseData.debtor_moved_out_of_country, true)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Attorney Represented</p>
                {renderYesNo(caseData.attorney_represented)}
              </div>
              <div>
                <p className="text-sm text-muted-foreground mb-1">Against Business</p>
                {renderYesNo(caseData.judgment_against_business)}
              </div>
              {caseData.debtor_age_or_status && (
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Debtor Age/Status</p>
                  <p className="font-medium">{caseData.debtor_age_or_status}</p>
                </div>
              )}
            </div>
            {caseData.written_interest_clause_text && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-1">Interest Clause Text</p>
                <p className="text-sm bg-muted p-2 rounded">{caseData.written_interest_clause_text}</p>
              </div>
            )}
            {caseData.screening_notes && (
              <div className="mt-4 pt-4 border-t">
                <p className="text-sm text-muted-foreground mb-1">Screening Notes</p>
                <p className="text-sm bg-muted p-2 rounded">{caseData.screening_notes}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Complete 11-Section Questionnaire Data */}
        <CreditorSubmittedInfoCard 
          caseData={caseData} 
          onEnrichClick={() => {}} 
          canEnrich={false}
          title="Client Submitted Debtor Information"
          description="Complete 11-section questionnaire data submitted by the client with this case."
        />

        {/* Phase 5: Debtor Profile Worksheet */}
        {profile && (
          <Card>
            <CardHeader>
              <CardTitle>Debtor Profile Worksheet</CardTitle>
              <p className="text-sm text-muted-foreground">Information provided by creditor</p>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {profile.living_situation && (
                  <div>
                    <p className="text-sm text-muted-foreground">Living Situation</p>
                    <p className="font-medium">{profile.living_situation}</p>
                  </div>
                )}
                {profile.employment_status && (
                  <div>
                    <p className="text-sm text-muted-foreground">Employment Status</p>
                    <p className="font-medium">{profile.employment_status}</p>
                  </div>
                )}
                {profile.employer_name && (
                  <div>
                    <p className="text-sm text-muted-foreground">Employer</p>
                    <p className="font-medium">{profile.employer_name}</p>
                    {profile.employer_address && <p className="text-xs text-muted-foreground">{profile.employer_address}</p>}
                  </div>
                )}
                {profile.income_estimate && (
                  <div>
                    <p className="text-sm text-muted-foreground">Income Estimate</p>
                    <p className="font-medium">${(profile?.income_estimate || 0).toLocaleString()} {profile?.income_frequency && `(${profile.income_frequency})`}</p>
                  </div>
                )}
                <div>
                  <p className="text-sm text-muted-foreground">Owns Real Estate</p>
                  {renderYesNo(profile.owns_real_estate)}
                  {profile.real_estate_details && <p className="text-xs mt-1">{profile.real_estate_details}</p>}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Owns Vehicle</p>
                  {renderYesNo(profile.owns_vehicle)}
                  {profile.vehicle_details && <p className="text-xs mt-1">{profile.vehicle_details}</p>}
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Has Bank Accounts</p>
                  {renderYesNo(profile.has_bank_accounts)}
                  {profile.bank_details && <p className="text-xs mt-1">{profile.bank_details}</p>}
                </div>
                {profile.marital_status && (
                  <div>
                    <p className="text-sm text-muted-foreground">Marital Status</p>
                    <p className="font-medium">{profile.marital_status}</p>
                    {profile.spouse_name && <p className="text-xs">Spouse: {profile.spouse_name}</p>}
                    {profile.spouse_employer && <p className="text-xs">Spouse Employer: {profile.spouse_employer}</p>}
                  </div>
                )}
                {profile.prior_enforcement_history && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-muted-foreground">Prior Enforcement History</p>
                    <p className="text-sm">{profile.prior_enforcement_history}</p>
                  </div>
                )}
                {profile.additional_notes && (
                  <div className="md:col-span-3">
                    <p className="text-sm text-muted-foreground">Additional Notes</p>
                    <p className="text-sm bg-muted p-2 rounded">{profile.additional_notes}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Documents - Grouped by Type */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FolderOpen className="h-5 w-5" />
              Uploaded Documents ({documents.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {documents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No documents uploaded</p>
            ) : (
              <div className="space-y-4">
                {groupDocumentsByType(documents).map((group) => {
                  const IconComponent = group.icon;
                  return (
                    <div key={group.type} className="space-y-2">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded ${group.bgColor}`}>
                          <IconComponent className={`h-4 w-4 ${group.color}`} />
                        </div>
                        <span className="font-medium text-sm">{group.label}</span>
                        <Badge variant="secondary" className="text-xs">
                          {group.documents.length}
                        </Badge>
                      </div>
                      <div className="ml-8 space-y-1">
                        {group.documents.map((doc: Document) => (
                          <div key={doc.id} className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                            <div className="flex items-center gap-2 min-w-0 flex-1">
                              <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                              <div className="min-w-0">
                                <p className="font-medium text-sm truncate">{doc.file_name}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(doc.created_at).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <Button size="sm" variant="ghost" onClick={() => handleViewDocument(doc)}>
                                <Eye className="h-4 w-4" />
                              </Button>
                              <Button size="sm" variant="ghost" onClick={() => handleDownload(doc.file_path, doc.file_name)}>
                                <Download className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Notes */}
        {(caseData.notes || caseData.screening_notes) && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {caseData.notes && (
                <div>
                  <p className="text-sm text-muted-foreground">Case Notes</p>
                  <p className="font-medium">{caseData.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        <CaseActivityTimeline caseId={caseId!} />
        <CaseComments caseId={caseId!} isStaff={true} />

        {/* Approval Dialog */}
        <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
          <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Approve Case {caseData.case_number}</DialogTitle>
              <DialogDescription>Configure approval settings</DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Assignment Type</Label>
                <Select value={assignmentType} onValueChange={(v: any) => setAssignmentType(v)}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contingency">Contingency (Commission-based)</SelectItem>
                    <SelectItem value="outright">Outright Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {assignmentType === 'outright' && (
                <div className="space-y-2">
                  <Label>Purchase Amount</Label>
                  <Input type="number" value={purchaseAmount} onChange={(e) => setPurchaseAmount(Number(e.target.value))} placeholder="0.00" />
                </div>
              )}
              <div className="space-y-2">
                <div className="flex items-center space-x-2">
                  <Checkbox id="deceased" checked={isDeceasedCreditor} onCheckedChange={(checked) => setIsDeceasedCreditor(checked as boolean)} />
                  <Label htmlFor="deceased">Deceased Creditor (Estate Representative)</Label>
                </div>
              </div>
              {isDeceasedCreditor && (
                <>
                  <div className="space-y-2">
                    <Label>Representative Name</Label>
                    <Input value={creditorRepName} onChange={(e) => setCreditorRepName(e.target.value)} placeholder="Full name" />
                  </div>
                  <div className="space-y-2">
                    <Label>Representative Title</Label>
                    <Input value={creditorRepTitle} onChange={(e) => setCreditorRepTitle(e.target.value)} placeholder="e.g., Executor" />
                  </div>
                </>
              )}
              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add any notes..." rows={3} />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowApprovalDialog(false)}>Cancel</Button>
              <Button onClick={handleApprove} disabled={processing}>{processing ? "Approving..." : "Approve Case"}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Dialog - Enhanced with categories */}
        <RejectCaseDialog
          open={showRejectDialog}
          onOpenChange={setShowRejectDialog}
          caseNumber={caseData.case_number}
          onReject={handleReject}
          processing={processing}
        />

        {/* Delete Dialog */}
        <DeleteCaseDialog
          open={showDeleteDialog}
          onOpenChange={setShowDeleteDialog}
          caseId={caseId!}
          caseNumber={caseData.case_number}
          onDeleteSuccess={() => navigate("/admin/intake")}
        />

        {/* Document Viewer Dialog */}
        {selectedDocument && (
          <DocumentViewerDialog
            open={viewerDialogOpen}
            onOpenChange={setViewerDialogOpen}
            filePath={selectedDocument.file_path}
            fileName={selectedDocument.file_name}
            mimeType={selectedDocument.mime_type}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
