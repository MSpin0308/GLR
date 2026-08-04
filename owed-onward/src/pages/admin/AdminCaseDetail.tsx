import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { FileText, Download, Eye, ChevronRight, AlertTriangle, Users, ChevronDown, FolderOpen, Building, MapPin, Camera, Briefcase, Home, Gavel, Clock, ArrowLeft, Archive } from "lucide-react";
import { CollapsibleSection } from "@/components/admin/intelligence/CollapsibleSection";
import { OverviewToolbar } from "@/components/admin/OverviewToolbar";
import { OverviewWorkflowGuide } from "@/components/admin/OverviewWorkflowGuide";
import { ConflictDetailDialog } from "@/components/admin/ConflictDetailDialog";
import { CreditorUpdatesDialog } from "@/components/admin/CreditorUpdatesDialog";
import CaseComments from "@/components/CaseComments";
import CaseActivityTimeline from "@/components/CaseActivityTimeline";
import { DocumentGenerator } from "@/components/DocumentGenerator";
import { RecordCostDialog } from "@/components/admin/RecordCostDialog";
import { ArchiveCaseDialog } from "@/components/dialogs/ArchiveCaseDialog";
import { CaseFinancialsCard } from "@/components/admin/CaseFinancialsCard";
import { NextActionPanel } from "@/components/admin/NextActionPanel";
import { CaseProgressIndicator } from "@/components/admin/CaseProgressIndicator";
import { CaseIntelligenceTab } from "@/components/admin/CaseIntelligenceTab";
// CaseAssetsTab removed - merged into Intelligence tab
import { CaseEnforcementTab } from "@/components/admin/CaseEnforcementTab";
import { JudgmentJurisdictionPanel } from "@/components/admin/JudgmentJurisdictionPanel";
import { CaseCostsCard } from "@/components/admin/CaseCostsCard";
import { EnforcementDocumentsCard } from "@/components/admin/EnforcementDocumentsCard";
import { EnforcementCostsCard } from "@/components/admin/EnforcementCostsCard";
import { DocumentViewerDialog } from "@/components/DocumentViewerDialog";
import { PendingSupplementsCard } from "@/components/admin/PendingSupplementsCard";
import { RecentEnrichmentsCard } from "@/components/admin/RecentEnrichmentsCard";
import { CaseHeaderCard } from "@/components/admin/CaseHeaderCard";
import { DebtorIdentityCard } from "@/components/admin/DebtorIdentityCard";
import { DebtorSubmittedIdentityCard } from "@/components/admin/DebtorSubmittedIdentityCard";
import { DebtorCurrentIntelCard } from "@/components/admin/DebtorCurrentIntelCard";
import { EvidenceGalleryCard } from "@/components/admin/EvidenceGalleryCard";
import { BestCurrentInfoPanel } from "@/components/admin/BestCurrentInfoPanel";
import { useAutoPhotoAnalysis } from "@/hooks/useAutoPhotoAnalysis";
import { AgentToolbar } from "@/components/admin/AgentToolbar";
import { EnforcementWorkflowPanel } from "@/components/admin/EnforcementWorkflowPanel";
import { EnforcementReadinessCard } from "@/components/admin/EnforcementReadinessCard";
import { useAutoPopulateCounty, getEnforcementAmounts } from "@/hooks/useAutoPopulateCounty";

interface CaseData {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_first_name?: string;
  debtor_middle_name?: string;
  debtor_last_name?: string;
  debtor_email?: string;
  debtor_phone?: string;
  debtor_address_line1?: string;
  debtor_address_line2?: string;
  debtor_city?: string;
  debtor_state?: string;
  debtor_zip_code?: string;
  debtor_county?: string;
  debtor_ssn_last4?: string;
  debtor_aliases?: string[];
  debtor_dob?: string;
  debtor_dl_number?: string;
  debtor_dl_state?: string;
  debtor_marital_status?: string;
  debtor_spouse_name?: string;
  debtor_known_associates?: string;
  debtor_age_or_status?: string;
  is_military_service_member?: boolean;
  military_branch?: string;
  military_id_number?: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  judgment_county?: string;
  court_name?: string;
  court_case_number?: string;
  written_interest_clause_text?: string;
  status: string;
  submitted_at: string;
  notes?: string;
  screening_notes?: string;
  commission_rate_snapshot?: number;
  has_bankruptcy_filing?: boolean;
  bankruptcy_detected_at?: string;
  bankruptcy_case_number?: string;
  bankruptcy_chapter?: string;
  debtor_master_id?: string;
  interest_rule_id?: string;
  judgment_expires_at?: string;
  debtor_profile?: any;
}

interface InterestCalculation {
  annual_rate: number | null;
  days_since_judgment: number;
  calculated_interest: number;
  total_with_interest: number;
  days_until_expiration: number | null;
  renewal_warning: boolean;
}

interface DebtorConflict {
  id: string;
  case_number: string;
  organization_name: string;
  judgment_amount: number;
  submitted_at: string;
  status: string;
}

interface ConflictDetailData {
  id: string;
  debtor_name: string;
  debtor_master_id: string;
  current_case: {
    id: string;
    case_number: string;
    organization_name: string;
    judgment_amount: number;
    submitted_at: string;
    status: string;
  };
  conflicting_cases: DebtorConflict[];
  precedence_case_id?: string;
  queue_position?: number;
  active_enforcement_type?: string;
  enforcement_started_at?: string;
  estimated_completion?: string;
  client1_notified_at?: string;
  client2_notified_at?: string;
  conflict_status: string;
}

interface Document {
  id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  created_at: string;
  signed_at: string | null;
  mime_type?: string;
}

const statusConfig = {
  pending_review: { label: "Pending Review", color: "bg-yellow-100 text-yellow-800" },
  contract_pending: { label: "Contract Pending", color: "bg-blue-100 text-blue-800" },
  contract_signed: { label: "Contract Signed", color: "bg-indigo-100 text-indigo-800" },
  active: { label: "Active", color: "bg-green-100 text-green-800" },
  settled: { label: "Settled", color: "bg-emerald-100 text-emerald-800" },
  closed: { label: "Closed", color: "bg-gray-100 text-gray-800" },
  dormant: { label: "Dormant", color: "bg-orange-100 text-orange-800" },
  legal_action: { label: "Legal Action", color: "bg-red-100 text-red-800" },
  rejected: { label: "Rejected", color: "bg-red-100 text-red-800" },
  archived: { label: "Archived", color: "bg-slate-100 text-slate-800" },
};

export default function AdminCaseDetail() {
  const navigate = useNavigate();
  const location = useLocation();
  const { caseId } = useParams<{ caseId: string }>();
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [organizationName, setOrganizationName] = useState<string>("");
  
  // Document viewer dialog
  const [viewerDialogOpen, setViewerDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  const [organizationId, setOrganizationId] = useState<string>("");
  const [debtorConflicts, setDebtorConflicts] = useState<DebtorConflict[]>([]);
  const [conflictDetail, setConflictDetail] = useState<ConflictDetailData | null>(null);
  const [activeTab, setActiveTab] = useState("overview");
  const [conflictsOpen, setConflictsOpen] = useState(false);
  const [conflictDialogOpen, setConflictDialogOpen] = useState(false);
  const [updatesDialogOpen, setUpdatesDialogOpen] = useState(false);
  const [interestCalc, setInterestCalc] = useState<InterestCalculation | null>(null);
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);

  // Auto-trigger photo analysis when case becomes active (must be before any early returns)
  useAutoPhotoAnalysis(caseId, caseData?.status);

  // Auto-populate county knowledge (court, sheriff, clerk contacts)
  const { countyInfo } = useAutoPopulateCounty(
    caseData?.judgment_state, caseData?.judgment_county, caseId
  );

  // Live enforcement amounts (judgment + interest + costs)
  const enforcementAmounts = caseData ? getEnforcementAmounts(caseData, interestCalc) : null;

  // Fetch intelligence leads for status pills
  const { data: intelligenceLeads, refetch: refetchLeads } = useQuery({
    queryKey: ["case-intelligence-leads", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("debtor_intelligence_leads")
        .select("*")
        .eq("case_id", caseId);
      if (error) throw error;
      return data;
    },
    enabled: !!caseId,
  });

  // Fetch pending supplements count for toolbar
  const { data: pendingSupplements } = useQuery({
    queryKey: ["pending-supplements-count", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("case_supplements")
        .select("id")
        .eq("case_id", caseId)
        .eq("status", "pending");
      if (error) throw error;
      return data || [];
    },
    enabled: !!caseId,
  });

  // Fetch photo count for toolbar
  const { data: photoDocuments } = useQuery({
    queryKey: ["case-photos-count", caseId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("documents")
        .select("id")
        .eq("case_id", caseId)
        .in("document_category", ["debtor_photo", "vehicle_photo", "property_photo", "business_materials", "communications", "contracts", "other_evidence"]);
      if (error) throw error;
      return data || [];
    },
    enabled: !!caseId,
  });

  // Calculate submitted completeness percentage (aligned with expanded data model)
  const calculateSubmittedPercent = () => {
    if (!caseData) return 0;
    const dp = caseData.debtor_profile || {};
    const fields = [
      // Layer 1 — Minimum to open case
      caseData.debtor_first_name, caseData.debtor_last_name,
      caseData.debtor_address_line1, caseData.debtor_state, caseData.debtor_county,
      caseData.court_case_number, caseData.judgment_date, caseData.original_judgment_amount,
      caseData.judgment_state, caseData.judgment_county,
      // Layer 2 — Enforcement unlock fields
      caseData.debtor_email, caseData.debtor_phone,
      caseData.debtor_ssn_last4, caseData.debtor_dob, caseData.debtor_dl_number,
      caseData.debtor_marital_status,
      dp.employer_name, dp.employer_address,
      dp.known_bank_name || dp.direct_deposit_bank,
      dp.debtor_business_name,
      dp.vehicle_description,
      dp.known_property_address,
      // Layer 3 — Discovery prep
      caseData.debtor_aliases, caseData.debtor_spouse_name,
      dp.debtor_facebook_url || dp.debtor_linkedin_url,
      dp.known_email_addresses, dp.known_phone_numbers,
      // Layer 4 — Strategic intel
      dp.has_paid_before, dp.prior_enforcement_attempts,
    ];
    const filled = fields.filter(f => f && String(f).trim() !== '' && f !== false).length;
    return (filled / fields.length) * 100;
  };

  // Calculate current intel percentage (based on verified leads — aligned with enforcement paths)
  const calculateCurrentIntelPercent = () => {
    if (!intelligenceLeads || intelligenceLeads.length === 0) return 0;
    const verifiedLeads = intelligenceLeads.filter(l => l.status === 'verified' || l.status === 'confirmed');
    const categories = ['address', 'employment', 'phone', 'email', 'bank', 'bank_account', 'property', 'real_property', 'vehicle', 'business'];
    const uniqueCats = new Set<string>();
    verifiedLeads.forEach(l => {
      const cat = l.lead_type || l.category || '';
      if (categories.includes(cat)) uniqueCats.add(cat === 'bank_account' ? 'bank' : cat === 'real_property' ? 'property' : cat);
    });
    // Normalize: address, employment, bank, property, vehicle, business, phone/email = 7 categories
    return (uniqueCats.size / 7) * 100;
  };

  // Check if rolodex lookups have been done (based on intelligence leads with source containing 'rolodex')
  const hasCourtLookup = intelligenceLeads?.some(l => l.source?.toLowerCase().includes('court') || l.source?.toLowerCase().includes('rolodex_court')) || false;
  const hasSheriffLookup = intelligenceLeads?.some(l => l.source?.toLowerCase().includes('sheriff') || l.source?.toLowerCase().includes('rolodex_sheriff')) || false;
  const hasClerkLookup = intelligenceLeads?.some(l => l.source?.toLowerCase().includes('clerk') || l.source?.toLowerCase().includes('rolodex_clerk')) || false;

  // Calculate intelligence stats for header
  const intelligenceStats = intelligenceLeads ? {
    employerCount: intelligenceLeads.filter(l => l.lead_type === 'employment').length,
    hasVerifiedEmployer: intelligenceLeads.some(l => l.lead_type === 'employment' && l.status === 'verified' && (l.confidence_score || 0) >= 0.85),
    addressCount: intelligenceLeads.filter(l => l.lead_type === 'address').length,
    hasVerifiedAddress: intelligenceLeads.some(l => l.lead_type === 'address' && l.status === 'verified' && (l.confidence_score || 0) >= 0.85),
    bankCount: intelligenceLeads.filter(l => l.lead_type === 'bank').length,
    hasSSN: !!caseData?.debtor_ssn_last4,
  } : undefined;

  // Ref for judgment panel to scroll to county field
  const judgmentPanelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (caseId) {
      fetchCaseData();
    }
  }, [caseId]);

  const fetchCaseData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("id", caseId)
        .single();

      if (error) throw error;

      // Fetch organization and debtor profile separately (joins not supported in MongoDB)
      let orgData: any = null;
      let debtorProfile: any = null;
      if (data?.organization_id) {
        const { data: org } = await supabase.from("organizations").select("id, name").eq("id", data.organization_id).maybeSingle();
        orgData = org;
      }
      const { data: dpList } = await supabase.from("debtor_profiles").select("*").eq("case_id", caseId).limit(1);
      debtorProfile = dpList?.[0] || null;

      // Normalize debtor_aliases to always be an array
      const aliases = data.debtor_aliases;
      if (typeof aliases === 'string') {
        data.debtor_aliases = aliases.split(',').map((s: string) => s.trim()).filter(Boolean);
      } else if (!Array.isArray(aliases)) {
        data.debtor_aliases = [];
      }
      
      setCaseData({ ...data, debtor_profile: debtorProfile });
      
      if (orgData) {
        setOrganizationName(orgData.name);
        setOrganizationId(orgData.id);
      }

      // Fetch interest calculation
      const { data: interestData } = await supabase
        .from("v_case_interest_calculation")
        .select("*")
        .eq("case_id", caseId)
        .single();
      
      if (interestData) {
        setInterestCalc({
          annual_rate: interestData.annual_rate,
          days_since_judgment: interestData.days_since_judgment || 0,
          calculated_interest: interestData.calculated_interest || 0,
          total_with_interest: interestData.total_with_interest || 0,
          days_until_expiration: interestData.days_until_expiration,
          renewal_warning: interestData.renewal_warning || false,
        });
      }

      const { data: docsData } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });

      setDocuments(docsData || []);

      if (data.debtor_master_id) {
        const { data: conflictCases } = await supabase
          .from("cases")
          .select("id, case_number, status, submitted_at, original_judgment_amount, organizations!cases_organization_id_fkey(name)")
          .eq("debtor_master_id", data.debtor_master_id)
          .neq("id", caseId)
          .in("status", ["active", "pending_review", "contract_pending", "contract_signed"]);
        
        if (conflictCases && conflictCases.length > 0) {
          const conflicts = conflictCases.map((c: any) => ({
            id: c.id,
            case_number: c.case_number,
            organization_name: c.organizations?.name || "Unknown",
            judgment_amount: c.original_judgment_amount || 0,
            submitted_at: c.submitted_at,
            status: c.status
          }));
          setDebtorConflicts(conflicts);

          // Build conflict detail data for dialog
          const allCases = [
            {
              id: caseId!,
              case_number: data.case_number,
              organization_name: (data.organizations as any)?.name || "Unknown",
              judgment_amount: data.original_judgment_amount || 0,
              submitted_at: data.submitted_at,
              status: data.status
            },
            ...conflicts
          ];
          const sortedCases = [...allCases].sort((a, b) => 
            new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime()
          );
          const precedenceCase = sortedCases[0];

          // Check if there's an existing debtor_conflicts record
          const { data: conflictRecord } = await supabase
            .from("debtor_conflicts")
            .select("*")
            .or(`new_case_id.eq.${caseId},existing_case_id.eq.${caseId}`)
            .single();

          setConflictDetail({
            id: conflictRecord?.id || "",
            debtor_name: data.debtor_name,
            debtor_master_id: data.debtor_master_id,
            current_case: {
              id: caseId!,
              case_number: data.case_number,
              organization_name: (data.organizations as any)?.name || "Unknown",
              judgment_amount: data.original_judgment_amount || 0,
              submitted_at: data.submitted_at,
              status: data.status
            },
            conflicting_cases: conflicts,
            precedence_case_id: precedenceCase.id,
            queue_position: caseId === precedenceCase.id ? undefined : sortedCases.findIndex(c => c.id === caseId),
            active_enforcement_type: conflictRecord?.active_enforcement_type,
            enforcement_started_at: conflictRecord?.enforcement_started_at,
            estimated_completion: conflictRecord?.estimated_completion,
            client1_notified_at: conflictRecord?.client1_notified_at,
            client2_notified_at: conflictRecord?.client2_notified_at,
            conflict_status: conflictRecord?.status || "pending"
          });
        }
      }
    } catch (error: any) {
      console.error("Error fetching case:", error);
      toast.error("Failed to load case details");
      navigate("/admin/client-directory");
    } finally {
      setLoading(false);
    }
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
      toast.error('Failed to download document');
    }
  };

  const handleViewDocument = (doc: Document) => {
    setSelectedDocument(doc);
    setViewerDialogOpen(true);
  };

  if (loading || !caseData) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">Loading case details...</p>
        </div>
      </DashboardLayout>
    );
  }

  const statusInfo = statusConfig[caseData.status as keyof typeof statusConfig] || {
    label: caseData.status,
    color: "bg-gray-100 text-gray-800"
  };

  // Determine if case is in pre-activation state (hide enforcement tab)
  const isPreActivation = ["pending_review", "contract_pending", "contract_review", "contract_signed", "acknowledgment_pending", "awaiting_notarization", "notarization_uploaded", "awaiting_mailed_notarization"].includes(caseData.status);
  const showEnforcementTab = !isPreActivation;

  const clientUploadedDocs = documents.filter(d => d.document_type === "client_upload" || d.document_type === "judgment_copy");

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Back Button + Context-Aware Breadcrumbs */}
        <div className="flex items-center gap-4">
            <Button 
            variant="ghost" 
            size="sm" 
            onClick={() => {
              const navState = location.state as { source?: string; organizationId?: string } | null;
              if (navState?.source === 'case-workflow') {
                navigate('/admin/onboarding-pipeline');
              } else if (navState?.organizationId) {
                navigate(`/admin/intake/${navState.organizationId}`, { state: { source: navState.source } });
              } else if (organizationId) {
                navigate(`/admin/intake/${organizationId}`);
              } else {
                navigate(-1);
              }
            }}
            className="gap-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Back
          </Button>
          <Breadcrumb>
            <BreadcrumbList>
              {(() => {
                const navState = location.state as { source?: string; organizationId?: string; organizationName?: string } | null;
                const source = navState?.source;
                
                // Determine breadcrumb based on navigation source
                switch (source) {
                  case 'new-clients':
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/new-clients">New Clients Queue</BreadcrumbLink>
                        </BreadcrumbItem>
                        {organizationName && organizationId && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <BreadcrumbLink href={`/admin/intake/${organizationId}`}>{organizationName}</BreadcrumbLink>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                  case 'intake-review':
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/intake">Case Submission Review</BreadcrumbLink>
                        </BreadcrumbItem>
                        {organizationName && organizationId && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <BreadcrumbLink href={`/admin/intake/${organizationId}`}>{organizationName}</BreadcrumbLink>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                  case 'case-workflow':
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/onboarding-pipeline">Case Workflow</BreadcrumbLink>
                        </BreadcrumbItem>
                        {(navState?.organizationName || organizationName) && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <span className="text-foreground">{navState?.organizationName || organizationName}</span>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                  case 'onboarding':
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/onboarding-pipeline">Case Workflow</BreadcrumbLink>
                        </BreadcrumbItem>
                        {(navState?.organizationName || organizationName) && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <BreadcrumbLink href={`/admin/intake/${navState?.organizationId || organizationId}`}>
                                {navState?.organizationName || organizationName}
                              </BreadcrumbLink>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                  case 'client-directory':
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/client-directory">Client Directory</BreadcrumbLink>
                        </BreadcrumbItem>
                        {organizationName && organizationId && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <BreadcrumbLink href={`/admin/intake/${organizationId}`}>{organizationName}</BreadcrumbLink>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                  default:
                    // Default fallback - show Client Directory as root
                    return (
                      <>
                        <BreadcrumbItem>
                          <BreadcrumbLink href="/admin/client-directory">Client Directory</BreadcrumbLink>
                        </BreadcrumbItem>
                        {organizationName && organizationId && (
                          <>
                            <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
                            <BreadcrumbItem>
                              <BreadcrumbLink href={`/admin/intake/${organizationId}`}>{organizationName}</BreadcrumbLink>
                            </BreadcrumbItem>
                          </>
                        )}
                      </>
                    );
                }
              })()}
              <BreadcrumbSeparator><ChevronRight className="h-4 w-4" /></BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>{caseData.case_number}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </div>

        {/* Pre-Activation Status Banner */}
        {isPreActivation && (
          <Alert className="border-blue-500 bg-blue-50">
            <Clock className="h-5 w-5 text-blue-600" />
            <AlertTitle className="text-blue-800 font-bold">Case Pending Activation</AlertTitle>
            <AlertDescription className="text-blue-700">
              This case is in the onboarding process ({statusInfo.label}). Enforcement actions are not available until the case is fully activated.
              {caseData.status === "pending_review" && " Review the submitted information and approve the case to proceed."}
              {caseData.status === "contract_pending" && " Waiting for contract to be sent to client."}
              {caseData.status === "contract_signed" && " Contract signed, awaiting acknowledgment and notarization."}
              {["awaiting_notarization", "notarization_uploaded"].includes(caseData.status) && " Waiting for notarized acknowledgment to be verified."}
            </AlertDescription>
          </Alert>
        )}

        {/* Bankruptcy Alert - CRITICAL, stays at top */}
        {caseData.has_bankruptcy_filing && (
          <Alert variant="destructive" className="border-red-500 bg-red-50">
            <AlertTriangle className="h-5 w-5" />
            <AlertTitle className="text-red-800 font-bold">Bankruptcy Filing Detected</AlertTitle>
            <AlertDescription className="text-red-700">
              This debtor has filed for bankruptcy. All enforcement actions must be stopped immediately.
              {caseData.bankruptcy_chapter && <span className="block mt-1">Chapter: {caseData.bankruptcy_chapter}</span>}
              {caseData.bankruptcy_case_number && <span className="block">Case #: {caseData.bankruptcy_case_number}</span>}
              <Button variant="outline" size="sm" className="mt-2" onClick={() => window.open("https://www.pacer.uscourts.gov/", "_blank")}>
                Search PACER
              </Button>
            </AlertDescription>
          </Alert>
        )}
        
        {/* Case Header with Status Pills */}
        <div className="flex items-center justify-between gap-4">
          <CaseHeaderCard
            caseData={caseData}
            interestCalc={interestCalc}
            organizationName={organizationName}
            intelligenceStats={intelligenceStats}
          />
          <div className="flex items-center gap-3 shrink-0">
            <RecordCostDialog caseId={caseId!} onCostRecorded={fetchCaseData} />
            {caseData.status !== "archived" && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => setArchiveDialogOpen(true)}
                className="gap-1"
              >
                <Archive className="h-4 w-4" />
                Archive
              </Button>
            )}
            <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
          </div>
        </div>

        {/* Progress Indicator */}
        <Card>
          <CardContent className="pt-6">
            <CaseProgressIndicator caseId={caseId!} caseStatus={caseData.status} />
          </CardContent>
        </Card>


        {/* AI Agent Tools */}
        <AgentToolbar
          caseId={caseData?.case_number || id || ""}
          debtorName={caseData?.debtor_name || `${caseData?.debtor_first_name || ""} ${caseData?.debtor_last_name || ""}`.trim()}
          judgmentState={caseData?.judgment_state || ""}
          judgmentCounty={caseData?.judgment_county || ""}
          judgmentAmount={caseData?.original_judgment_amount || 0}
          courtCaseNumber={caseData?.court_case_number || ""}
          knownAssets={{}}
        />

        {/* Main Tabbed Content */}
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className={`grid w-full ${showEnforcementTab ? 'grid-cols-5' : 'grid-cols-4'}`}>
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="intelligence">
              Intelligence
              {isPreActivation && <span className="ml-1 text-xs text-muted-foreground">(Free)</span>}
            </TabsTrigger>
            {showEnforcementTab && (
              <TabsTrigger value="enforcement">Enforcement</TabsTrigger>
            )}
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="costs">Costs</TabsTrigger>
          </TabsList>

          {/* Overview Tab */}
          <TabsContent value="overview" className="space-y-4">
            {/* Overview Toolbar with Status Indicators */}
            <OverviewToolbar
              submittedPercent={calculateSubmittedPercent()}
              currentIntelPercent={calculateCurrentIntelPercent()}
              photoCount={photoDocuments?.length || 0}
              hasCounty={!!caseData.judgment_county}
              hasCourtLookup={hasCourtLookup}
              hasSheriffLookup={hasSheriffLookup}
              hasClerkLookup={hasClerkLookup}
              conflictCount={debtorConflicts.length}
              pendingSupplementCount={pendingSupplements?.length || 0}
              queuePosition={conflictDetail?.queue_position}
              hasPrecedence={conflictDetail?.precedence_case_id === caseId}
              onConflictClick={() => setConflictDialogOpen(true)}
              onSupplementClick={() => setUpdatesDialogOpen(true)}
            />

            {/* Workflow Guidance for Case Setup */}
            <OverviewWorkflowGuide
              hasCounty={!!caseData.judgment_county}
              hasCourtLookup={hasCourtLookup}
              hasSheriffLookup={hasSheriffLookup}
              hasClerkLookup={hasClerkLookup}
              hasRolodexSaved={hasCourtLookup || hasSheriffLookup || hasClerkLookup}
              onSetCountyClick={() => {
                judgmentPanelRef.current?.scrollIntoView({ behavior: 'smooth' });
                toast.info("Scroll to Judgment & Jurisdiction panel to set county");
              }}
            />

            {/* Debtor Identity Cards - Collapsible Side by Side */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <CollapsibleSection
                title="Submitted Information"
                icon={FileText}
                tooltip="Original data provided by the creditor during case submission. Read-only reference of what the client told us. Use this to verify against discovered intelligence."
                customBadge={
                  <Badge variant="secondary" className={`text-[10px] h-5 px-1.5 ${calculateSubmittedPercent() >= 70 ? 'bg-green-100 text-green-700' : calculateSubmittedPercent() >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-red-100 text-red-700'}`}>
                    {calculateSubmittedPercent().toFixed(0)}% Complete
                  </Badge>
                }
                defaultOpen={false}
              >
                <DebtorSubmittedIdentityCard 
                  caseData={caseData} 
                  isAdmin={true}
                  onUpdate={fetchCaseData}
                />
              </CollapsibleSection>

              <CollapsibleSection
                title="Current Intelligence"
                icon={Briefcase}
                tooltip="Verified debtor information from investigation. This is what we currently know to be accurate and current. Data here flows to enforcement actions."
                customBadge={
                  <Badge variant="secondary" className={`text-[10px] h-5 px-1.5 ${calculateCurrentIntelPercent() >= 70 ? 'bg-green-100 text-green-700' : calculateCurrentIntelPercent() >= 40 ? 'bg-amber-100 text-amber-700' : 'bg-muted text-muted-foreground'}`}>
                    {calculateCurrentIntelPercent().toFixed(0)}% Verified
                  </Badge>
                }
                defaultOpen={false}
              >
                <DebtorCurrentIntelCard 
                  caseId={caseData.id} 
                  caseData={caseData} 
                  onUpdate={fetchCaseData}
                  onEditBasicInfo={() => {
                    toast.info("Use the edit button in the collapsible sections to modify basic info");
                  }}
                />
              </CollapsibleSection>
            </div>

            {/* Best Current Info Panel - Collapsible */}
            <CollapsibleSection
              title="Enforcement-Ready Data"
              icon={Home}
              tooltip="Consolidated best-known data ready for enforcement actions. Uses only verified current information. This is what will be used for garnishments, levies, and liens."
              defaultOpen={false}
            >
              <BestCurrentInfoPanel caseId={caseData.id} />
            </CollapsibleSection>

            {/* Evidence Gallery - Collapsible */}
            <CollapsibleSection
              title="Evidence Photos"
              icon={Camera}
              tooltip="Photos and documents uploaded by creditor. AI can analyze these for location, employment, and identification clues. Includes debtor photos, vehicles, property, and business materials."
              itemCount={photoDocuments?.length || 0}
              defaultOpen={(photoDocuments?.length || 0) > 0}
            >
              <EvidenceGalleryCard 
                caseId={caseData.id} 
                onAnalyzePhoto={() => refetchLeads()} 
              />
            </CollapsibleSection>

            {/* Judgment & Jurisdiction Panel - ALWAYS EXPANDED (user loves it) */}
            <div ref={judgmentPanelRef}>
              <CollapsibleSection
                title="Judgment & Jurisdiction"
                icon={Gavel}
                tooltip="Core judgment details and jurisdiction contacts. Set county first to enable Court, Sheriff, and Clerk lookups. Contains interest calculations, notes, and uploaded documents."
                hasWarning={!caseData.judgment_county}
                warningText={!caseData.judgment_county ? "Set County" : undefined}
                defaultOpen={true}
              >
                <JudgmentJurisdictionPanel
                  caseData={caseData}
                  interestCalc={interestCalc ? { annual_rate: interestCalc.annual_rate, calculated_interest: interestCalc.calculated_interest } : undefined}
                  intelligenceLeads={intelligenceLeads}
                  onRolodexSaved={() => refetchLeads()}
                  onLookupComplete={() => refetchLeads()}
                  onCaseUpdated={() => fetchCaseData()}
                  clientNotes={caseData.notes}
                  screeningNotes={caseData.screening_notes}
                  clientDocuments={clientUploadedDocs}
                  onViewDocument={handleViewDocument}
                  onDownloadDocument={handleDownload}
                />
              </CollapsibleSection>
            </div>

            {/* Recent Updates Log - Collapsible */}
            <CollapsibleSection
              title="Recent Updates"
              icon={Clock}
              tooltip="Audit log of recent changes to this case. Shows who updated what and when. Includes creditor enrichments, admin edits, and system updates."
              defaultOpen={false}
            >
              <RecentEnrichmentsCard caseId={caseData.id} />
            </CollapsibleSection>
          </TabsContent>

          {/* Intelligence Tab */}
          <TabsContent value="intelligence" className="space-y-4">
            {/* Enforcement Readiness Score — shows what enforcement actions are available based on current intel */}
            <EnforcementReadinessCard
              caseId={caseId!}
              caseData={caseData}
              intelligenceLeads={intelligenceLeads || []}
            />
            <CaseIntelligenceTab caseId={caseId!} caseData={caseData} />
          </TabsContent>


          {/* Enforcement Tab - Only shown for active cases */}
          {showEnforcementTab && (
            <TabsContent value="enforcement" className="space-y-6">
              <EnforcementReadinessCard
                caseId={caseId!}
                caseData={caseData}
                intelligenceLeads={intelligenceLeads || []}
              />
              <CaseEnforcementTab caseId={caseId!} judgmentState={caseData.judgment_state} caseStatus={caseData.status}
                enforcementAmounts={enforcementAmounts} countyInfo={countyInfo}
                caseData={{
                  employer_name: caseData.debtor_profile?.employer_name || undefined,
                  known_bank_name: caseData.debtor_profile?.known_bank_name || caseData.debtor_profile?.direct_deposit_bank || undefined,
                  debtor_business_name: caseData.debtor_profile?.debtor_business_name || undefined,
                  vehicle_make: caseData.debtor_profile?.vehicle_description || undefined,
                  judgment_date: caseData.judgment_date,
                  case_number: caseData.case_number,
                  court_case_number: caseData.court_case_number,
                  court_name: caseData.court_name,
                  debtor_name: caseData.debtor_name || `${caseData.debtor_first_name || ""} ${caseData.debtor_last_name || ""}`.trim(),
                  debtor_first_name: caseData.debtor_first_name,
                  debtor_last_name: caseData.debtor_last_name,
                  debtor_address_line1: caseData.debtor_address_line1,
                  employer_address: caseData.debtor_profile?.employer_address || undefined,
                  judgment_county: caseData.judgment_county,
                }} />
            </TabsContent>
          )}

          {/* Documents Tab */}
          <TabsContent value="documents" className="space-y-6">
            {/* Enforcement-Generated Documents from MongoDB */}
            <EnforcementDocumentsCard caseId={caseId!} />

            {/* Business Document Generator (contracts, acknowledgments only) */}
            <DocumentGenerator caseId={caseId!} />

            {/* All Supabase Documents */}
            <Card>
              <CardHeader>
                <CardTitle>Uploaded & Filed Documents</CardTitle>
              </CardHeader>
              <CardContent>
                {documents.length > 0 ? (
                  <div className="space-y-3">
                    {documents.map((doc) => (
                      <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <FileText className="h-5 w-5 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{doc.file_name}</p>
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                              <span>{doc.document_type.replace(/_/g, " ")}</span>
                              <span>•</span>
                              <span>{new Date(doc.created_at).toLocaleDateString()}</span>
                              {doc.signed_at && (
                                <>
                                  <span>•</span>
                                  <Badge variant="secondary" className="text-xs">Signed</Badge>
                                </>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button variant="outline" size="sm" onClick={() => handleViewDocument(doc)}>
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => handleDownload(doc.file_path, doc.file_name)}>
                            <Download className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                    <FolderOpen className="h-12 w-12 mb-3 opacity-50" />
                    <p className="font-medium">No uploaded documents yet</p>
                    <p className="text-sm">Documents uploaded by creditors and filed with courts appear here.</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Costs Tab */}
          <TabsContent value="costs" className="space-y-6">
            <EnforcementCostsCard caseId={caseId!} />
            <CaseCostsCard caseId={caseId!} stateCode={caseData.judgment_state} />
            <CaseFinancialsCard caseId={caseId!} />
          </TabsContent>
        </Tabs>

        {/* Activity Timeline & Comments - Persistent at Bottom */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
            </CardHeader>
            <CardContent>
              <CaseActivityTimeline caseId={caseId!} />
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Case Discussion</CardTitle>
            </CardHeader>
            <CardContent>
              <CaseComments caseId={caseId!} />
            </CardContent>
          </Card>
        </div>
      </div>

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

      {/* Conflict Detail Dialog */}
      <ConflictDetailDialog
        open={conflictDialogOpen}
        onOpenChange={setConflictDialogOpen}
        conflict={conflictDetail}
        onConflictUpdated={() => {
          fetchCaseData();
          setConflictDialogOpen(false);
        }}
      />

      {/* Creditor Updates Dialog */}
      <CreditorUpdatesDialog
        open={updatesDialogOpen}
        onOpenChange={setUpdatesDialogOpen}
        caseId={caseId!}
        onUpdatesReviewed={fetchCaseData}
      />

      {/* Archive Case Dialog */}
      {caseData && (
        <ArchiveCaseDialog
          open={archiveDialogOpen}
          onOpenChange={setArchiveDialogOpen}
          caseId={caseId!}
          caseNumber={caseData.case_number}
          debtorName={caseData.debtor_name}
          currentStatus={caseData.status}
          onSuccess={() => {
            fetchCaseData();
            navigate("/admin/archived-clients");
          }}
        />
      )}
    </DashboardLayout>
  );
}
