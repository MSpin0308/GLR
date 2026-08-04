import { useState, useEffect, useMemo } from "react";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  FileText,
  CheckCircle2,
  Stamp,
  Rocket,
  Clock,
  DollarSign,
  User,
  Building2,
  ArrowRight,
  AlertCircle,
  RotateCcw,
  Eye,
  Pause,
  Play,
  Users,
  Layers,
  Info,
  Send,
  Upload,
  FileCheck,
  XCircle,
  Search,
  MoreHorizontal,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
} from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { DocumentViewerDialog } from "@/components/DocumentViewerDialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { CaseDetailSheet } from "@/components/admin/CaseDetailSheet";
import { SignatureVerificationPanel } from "@/components/admin/SignatureVerificationPanel";

interface PipelineCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  organization_id: string;
  organization_name: string;
  status: string;
  created_at: string;
  updated_at: string;
  assignment_type: string | null;
  batch_id: string | null;
  batch_case_count: number;
  is_partner: boolean;
  partner_type: string | null;
  contract_signed: boolean;
  contract_file_exists: boolean;
  acknowledgment_signed: boolean;
  acknowledgment_notarized: boolean;
  acknowledgment_file_exists: boolean;
  onboarding_stage: string | null;
  has_active_cases: boolean;
  judgment_state: string | null;
  judgment_date: string | null;
  judgment_county: string | null;
  creditor_id: string | null;
  organization_contract_type: string | null;
  has_existing_contract: boolean;
  // Previously rejected fields
  was_previously_rejected: boolean;
}

type PipelineStage = 
  | "case_review"
  | "contract_sent" 
  | "contract_review" 
  | "acknowledgment_sent" 
  | "notarization_review" 
  | "ready_to_activate" 
  | "on_hold";

const STAGE_CONFIG: Record<PipelineStage, { title: string; description: string; icon: React.ElementType; color: string; badgeClass: string }> = {
  case_review: {
    title: "Case Review",
    description: "Pending review and approval",
    icon: FileText,
    color: "bg-orange-500/10 text-orange-500 border-orange-500/20",
    badgeClass: "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300",
  },
  contract_sent: {
    title: "Contract Sent",
    description: "Waiting for client to sign and return",
    icon: Send,
    color: "bg-blue-500/10 text-blue-500 border-blue-500/20",
    badgeClass: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300",
  },
  contract_review: {
    title: "Contract Review",
    description: "Client signed - Admin must review & approve",
    icon: FileCheck,
    color: "bg-cyan-500/10 text-cyan-500 border-cyan-500/20",
    badgeClass: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/30 dark:text-cyan-300",
  },
  acknowledgment_sent: {
    title: "Ack. Sent",
    description: "Awaiting notarized acknowledgment return",
    icon: CheckCircle2,
    color: "bg-amber-500/10 text-amber-500 border-amber-500/20",
    badgeClass: "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300",
  },
  notarization_review: {
    title: "Notary Review",
    description: "Notarized docs returned - Admin must verify",
    icon: Stamp,
    color: "bg-purple-500/10 text-purple-500 border-purple-500/20",
    badgeClass: "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300",
  },
  ready_to_activate: {
    title: "Ready",
    description: "All verified - Pending final activation",
    icon: Rocket,
    color: "bg-green-500/10 text-green-500 border-green-500/20",
    badgeClass: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300",
  },
  on_hold: {
    title: "On Hold",
    description: "Paused - Waiting for client action",
    icon: Pause,
    color: "bg-gray-500/10 text-gray-500 border-gray-500/20",
    badgeClass: "bg-gray-100 text-gray-700 dark:bg-gray-900/30 dark:text-gray-300",
  },
};

const ITEMS_PER_PAGE = 20;

export default function OnboardingPipeline() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<PipelineCase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<PipelineCase | null>(null);
  const [actionType, setActionType] = useState<
    "activate" | "return" | "pause" | "resume" | "approve_contract" | "approve_notarization" | "upload_contract" | "upload_acknowledgment" | "approve_case" | "reject_case" | "final_reject_case" | null
  >(null);
  const [rejectionInternalNotes, setRejectionInternalNotes] = useState("");
  const [notes, setNotes] = useState("");
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  
  // Table state
  const [activeTab, setActiveTab] = useState<PipelineStage | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"all" | "clients" | "partners">("all");
  const [currentPage, setCurrentPage] = useState(1);
  
  // Case approval state
  const [assignmentType, setAssignmentType] = useState<'contingency' | 'outright'>('contingency');
  const [purchaseAmount, setPurchaseAmount] = useState<number>(0);
  const [isDeceasedCreditor, setIsDeceasedCreditor] = useState(false);
  const [creditorRepName, setCreditorRepName] = useState('');
  const [creditorRepTitle, setCreditorRepTitle] = useState('');
  const [rejectionCategory, setRejectionCategory] = useState('');
  
  // Document viewer state
  const [documentViewerOpen, setDocumentViewerOpen] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<{
    filePath: string;
    fileName: string;
    mimeType?: string;
  } | null>(null);

  // Pre-qualification state
  const [preQualResult, setPreQualResult] = useState<any>(null);
  const [preQualLoading, setPreQualLoading] = useState(false);
  const BRIDGE_URL = (import.meta as any).env?.VITE_AGENT_BRIDGE_URL || window.location.origin;
  
  // Case detail sheet state
  const [detailSheetOpen, setDetailSheetOpen] = useState(false);
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  useEffect(() => {
    fetchPipelineCases();
  }, []);

  // Reset page when tab or search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [activeTab, searchQuery]);

  const fetchPipelineCases = async () => {
    setIsLoading(true);
    try {
      const { data: casesData, error } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          organization_id,
          status,
          created_at,
          updated_at,
          assignment_type,
          batch_id,
          onboarding_stage,
          judgment_state,
          judgment_date,
          judgment_county,
          creditor_id,
          was_previously_rejected,
          organizations!inner(name, is_partner, partner_type, contract_type)
        `)
        .in("status", [
          "pending_review",
          "batch_approved",
          "contract_pending",
          "contract_signed",
          "acknowledgment_pending",
          "awaiting_notarization",
          "notarization_uploaded",
          "awaiting_mailed_notarization",
          "on_hold",
        ])
        .order("updated_at", { ascending: false });

      if (error) throw error;

      const batchIds = [...new Set((casesData || []).map(c => c.batch_id).filter(Boolean))];
      const batchCounts: Record<string, number> = {};
      
      if (batchIds.length > 0) {
        const { data: batchData } = await supabase
          .from("cases")
          .select("batch_id")
          .in("batch_id", batchIds);
        
        if (batchData) {
          batchData.forEach(b => {
            if (b.batch_id) {
              batchCounts[b.batch_id] = (batchCounts[b.batch_id] || 0) + 1;
            }
          });
        }
      }

      const orgIds = [...new Set((casesData || []).map(c => c.organization_id).filter(Boolean))];
      
      const activeStatuses: ("active" | "settled" | "closed")[] = ['active', 'settled', 'closed'];
      const { data: activeCasesData } = await supabase
        .from("cases")
        .select("organization_id")
        .in("organization_id", orgIds)
        .in("status", activeStatuses);
      
      const orgsWithActiveCases = new Set(activeCasesData?.map(c => c.organization_id) || []);

      const { data: existingContractsData } = await supabase
        .from("documents")
        .select("organization_id")
        .in("organization_id", orgIds)
        .eq("document_type", "assignment_of_judgment")
        .not("signed_at", "is", null);
      
      const orgsWithExistingContracts = new Set(existingContractsData?.map(d => d.organization_id) || []);

      // Fetch organization names separately (joins not supported in MongoDB client)
      const orgNameMap: Record<string, any> = {};
      for (const orgId of orgIds) {
        const { data: orgData } = await supabase.from("organizations").select("name, is_partner, partner_type, contract_type").eq("id", orgId).maybeSingle();
        if (orgData) orgNameMap[orgId] = orgData;
      }

      const casesWithDocStatus = await Promise.all(
        (casesData || []).map(async (c) => {
          const { data: contractDoc } = await supabase
            .from("documents")
            .select("signed_at, file_path")
            .eq("case_id", c.id)
            .eq("document_type", "assignment_of_judgment")
            .maybeSingle();

          const { data: ackDoc } = await supabase
            .from("documents")
            .select("signed_at, notary_status, file_path")
            .eq("case_id", c.id)
            .eq("document_type", "acknowledgment_of_assignment")
            .maybeSingle();

          return {
            ...c,
            organization_name: orgNameMap[c.organization_id]?.name || "Unknown",
            is_partner: orgNameMap[c.organization_id]?.is_partner || false,
            partner_type: orgNameMap[c.organization_id]?.partner_type || null,
            organization_contract_type: orgNameMap[c.organization_id]?.contract_type || 'standard',
            batch_case_count: c.batch_id ? (batchCounts[c.batch_id] || 1) : 0,
            contract_signed: !!contractDoc?.signed_at,
            contract_file_exists: !!contractDoc?.file_path,
            acknowledgment_signed: !!ackDoc?.signed_at,
            acknowledgment_notarized: ackDoc?.notary_status === "completed",
            acknowledgment_file_exists: !!ackDoc?.file_path,
            has_active_cases: orgsWithActiveCases.has(c.organization_id),
            has_existing_contract: orgsWithExistingContracts.has(c.organization_id),
            was_previously_rejected: c.was_previously_rejected || false,
          };
        })
      );

      setCases(casesWithDocStatus);
    } catch (error) {
      console.error("Error fetching pipeline cases:", error);
      toast.error("Failed to load pipeline cases");
    } finally {
      setIsLoading(false);
    }
  };

  const getCaseStage = (caseItem: PipelineCase | null): PipelineStage => {
    if (!caseItem) return "case_review";
    
    if (caseItem.status === "on_hold") {
      return "on_hold";
    }
    
    if (caseItem.status === "pending_review" || caseItem.status === "batch_approved") {
      return "case_review";
    }
    
    if (caseItem.status === "contract_pending" && !caseItem.contract_signed) {
      return "contract_sent";
    }
    
    if (caseItem.status === "contract_signed" && caseItem.contract_signed) {
      return "contract_review";
    }
    
    if (caseItem.status === "acknowledgment_pending" || 
        (caseItem.status === "awaiting_notarization" && !caseItem.acknowledgment_notarized)) {
      return "acknowledgment_sent";
    }
    
    if ((caseItem.status === "notarization_uploaded" || caseItem.status === "awaiting_mailed_notarization") ||
        (caseItem.status === "awaiting_notarization" && caseItem.acknowledgment_notarized)) {
      return "notarization_review";
    }
    
    if (caseItem.contract_signed && caseItem.acknowledgment_notarized) {
      return "ready_to_activate";
    }
    
    return "contract_sent";
  };

  const getCasesByStage = (stage: PipelineStage): PipelineCase[] => {
    return cases.filter((c) => getCaseStage(c) === stage);
  };

  // Filtered and paginated cases
  const filteredCases = useMemo(() => {
    let result = cases;
    
    // Filter by stage
    if (activeTab !== "all") {
      result = result.filter(c => getCaseStage(c) === activeTab);
    }

    // Filter by source (clients vs partners)
    if (sourceFilter === "clients") {
      result = result.filter(c => !c.is_partner);
    } else if (sourceFilter === "partners") {
      result = result.filter(c => c.is_partner);
    }
    
    // Filter by search
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      result = result.filter(c => 
        c.case_number.toLowerCase().includes(query) ||
        c.debtor_name.toLowerCase().includes(query) ||
        c.organization_name.toLowerCase().includes(query)
      );
    }
    
    return result;
  }, [cases, activeTab, sourceFilter, searchQuery]);

  const paginatedCases = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredCases.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredCases, currentPage]);

  const totalPages = Math.ceil(filteredCases.length / ITEMS_PER_PAGE);

  const stageCounts = useMemo(() => {
    const counts: Record<PipelineStage | "all", number> = {
      all: cases.length,
      case_review: 0,
      contract_sent: 0,
      contract_review: 0,
      acknowledgment_sent: 0,
      notarization_review: 0,
      ready_to_activate: 0,
      on_hold: 0,
    };
    
    cases.forEach(c => {
      const stage = getCaseStage(c);
      counts[stage]++;
    });
    
    return counts;
  }, [cases]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getDaysInStage = (updatedAt: string) => {
    return Math.floor(
      (new Date().getTime() - new Date(updatedAt).getTime()) / (1000 * 60 * 60 * 24)
    );
  };

  const handleViewDocument = async (caseId: string, documentType: "assignment_of_judgment" | "acknowledgment_of_assignment") => {
    try {
      // Try to find the document - also check for contract-related types
      let doc = null;
      let error = null;

      // First try exact match
      const result1 = await supabase
        .from("documents")
        .select("file_path, file_name, mime_type")
        .eq("case_id", caseId)
        .eq("document_type", documentType)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();

      doc = result1.data;
      error = result1.error;

      // If not found and looking for assignment_of_judgment, try other contract types
      if (!doc && documentType === "assignment_of_judgment") {
        const contractTypes = [
          'single_contingency_contract', 
          'single_outright_contract', 
          'multi_contingency_contract',
          'multi_outright_contract',
          'contingency_amendment',
          'outright_amendment',
          'schedule_a'
        ] as const;
        
        const result2 = await supabase
          .from("documents")
          .select("file_path, file_name, mime_type")
          .eq("case_id", caseId)
          .in("document_type", contractTypes)
          .order("created_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        doc = result2.data;
        error = result2.error;
      }

      if (error) throw error;

      if (doc?.file_path) {
        setViewingDocument({
          filePath: doc.file_path,
          fileName: doc.file_name || "Document",
          mimeType: doc.mime_type,
        });
        setDocumentViewerOpen(true);
      } else {
        // Provide more helpful message
        const { count } = await supabase
          .from("documents")
          .select("*", { count: "exact", head: true })
          .eq("case_id", caseId);
        
        if (count === 0) {
          toast.error("No documents found for this case. The document may not have been generated yet.");
        } else {
          toast.info("Document file not available. Use 'Upload' to add the signed document.");
        }
      }
    } catch (error) {
      console.error("Error fetching document:", error);
      toast.error("Failed to load document");
    }
  };

  // Action handlers (keeping existing logic)
  const handleApproveContract = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Mark the contract document as admin-approved
      await supabase
        .from("documents")
        .update({ 
          admin_approved_at: new Date().toISOString(),
          admin_approved_by: user.id,
        })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "assignment_of_judgment");

      const { error: updateError } = await supabase
        .from("cases")
        .update({ status: "acknowledgment_pending" })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "ContractApproved",
        description: `Contract reviewed and approved by admin. Acknowledgment of Assignment sent to client. ${notes ? `Notes: ${notes}` : ""}`,
      });

      const { data: memberData } = await supabase
        .from("organization_members")
        .select("user_id, profiles(email)")
        .eq("organization_id", selectedCase.organization_id)
        .eq("role", "owner")
        .single();

      const clientEmail = (memberData?.profiles as any)?.email;
      const clientUserId = memberData?.user_id;

      if (clientUserId && clientEmail) {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: clientUserId,
            event_type: "acknowledgment_sent",
            subject: "Acknowledgment of Assignment Ready for Signature",
            body: `<p>Your contract for case ${selectedCase.case_number} has been approved.</p><p>Please sign and notarize the Acknowledgment of Assignment and return it to us.</p>`,
            recipient_email: clientEmail,
            channel: "email",
            metadata: { case_id: selectedCase.id, case_number: selectedCase.case_number },
          },
        });
      }

      toast.success("Contract approved - Acknowledgment sent to client");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error approving contract:", error);
      toast.error("Failed to approve contract");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApproveNotarization = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      await supabase
        .from("documents")
        .update({ notary_status: "completed" })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "acknowledgment_of_assignment");

      const { error: updateError } = await supabase
        .from("cases")
        .update({ status: "awaiting_notarization" })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "NotarizationApproved",
        description: `Notarized acknowledgment verified by admin. Case ready for activation. ${notes ? `Notes: ${notes}` : ""}`,
      });

      toast.success("Notarization approved - Case ready to activate");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error approving notarization:", error);
      toast.error("Failed to approve notarization");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleApproveCase = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const commissionResponse = await supabase.functions.invoke("calculate-commission/" + selectedCase.organization_id);
      
      if (commissionResponse.error) {
        throw new Error(`Failed to calculate commission: ${commissionResponse.error.message || 'Unknown error'}`);
      }

      const commission = commissionResponse.data;
      
      if (!commission || !commission.pricing_plan) {
        throw new Error("No pricing plan found for this organization.");
      }

      const contractType = selectedCase.organization_contract_type || 'standard';
      const isBatch = !!selectedCase.batch_id;
      const hasExistingContract = selectedCase.has_existing_contract;
      
      let targetDocumentType: string;
      let parentContractId: string | undefined;
      
      if (contractType === 'master_agreement') {
        const { data: masterAgreement } = await supabase
          .from('documents')
          .select('id, file_name')
          .eq('organization_id', selectedCase.organization_id)
          .in('document_type', ['master_contingency_contract', 'master_outright_contract'])
          .not('signed_at', 'is', null)
          .single();
        
        if (!masterAgreement) {
          throw new Error('Master Agreement must be signed before submitting cases.');
        }
        
        targetDocumentType = 'schedule_a';
        parentContractId = masterAgreement.id;
        
      } else if (isBatch) {
        if (!hasExistingContract) {
          targetDocumentType = assignmentType === 'outright'
            ? 'multi_outright_contract'
            : 'multi_contingency_contract';
        } else {
          targetDocumentType = assignmentType === 'outright'
            ? 'outright_amendment'
            : 'contingency_amendment';
          
          const { data: existingContract } = await supabase
            .from('documents')
            .select('id')
            .eq('organization_id', selectedCase.organization_id)
            .eq('document_type', 'assignment_of_judgment')
            .not('signed_at', 'is', null)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
          
          parentContractId = existingContract?.id;
        }
      } else {
        if (!hasExistingContract) {
          targetDocumentType = assignmentType === 'outright'
            ? 'single_outright_contract'
            : 'single_contingency_contract';
        } else {
          targetDocumentType = assignmentType === 'outright'
            ? 'outright_amendment'
            : 'contingency_amendment';
          
          const { data: existingContract } = await supabase
            .from('documents')
            .select('id')
            .eq('organization_id', selectedCase.organization_id)
            .eq('document_type', 'assignment_of_judgment')
            .not('signed_at', 'is', null)
            .order('created_at', { ascending: false })
            .limit(1)
            .single();
          
          parentContractId = existingContract?.id;
        }
      }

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
          notes: notes || undefined,
        })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      if (!selectedCase.has_active_cases) {
        await supabase
          .from("organizations")
          .update({ account_status: "onboarding" })
          .eq("id", selectedCase.organization_id);
      }

      const { data: template } = await supabase
        .from('document_templates')
        .select('id, name')
        .eq('document_type', targetDocumentType)
        .eq('is_active', true)
        .maybeSingle();

      if (!template) {
        throw new Error(`No active template found for document type: ${targetDocumentType}`);
      }

      const generateBody: any = { 
        template_id: template.id, 
        case_id: selectedCase.id,
        document_type: 'assignment_of_judgment'
      };
      if (parentContractId) generateBody.override_fields = { parent_contract_id: parentContractId };

      const mainDocResult = await supabase.functions.invoke('generate-document', { body: generateBody });

      if (mainDocResult.error) {
        throw new Error('Failed to generate contract document');
      }

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseApproved",
        description: `Case approved by admin. ${hasExistingContract ? 'Amendment' : 'Contract'} generated. ${notes ? `Notes: ${notes}` : ""}`,
      });

      toast.success(`Case approved! ${hasExistingContract ? 'Amendment' : 'Contract'} generated.`);
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      setAssignmentType('contingency');
      setPurchaseAmount(0);
      setIsDeceasedCreditor(false);
      setCreditorRepName('');
      setCreditorRepTitle('');
      fetchPipelineCases();
    } catch (error: any) {
      console.error("Error approving case:", error);
      toast.error(error.message || "Failed to approve case");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRejectCase = async () => {
    if (!selectedCase || !rejectionCategory) return;
    if (rejectionCategory === "other" && !notes.trim()) {
      toast.error("Please provide notes for 'Other' rejection reason");
      return;
    }
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Close any pending resubmissions for this case
      await supabase
        .from("case_resubmissions")
        .update({ 
          review_outcome: "rejected",
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id,
          review_notes: "Case rejected during review"
        })
        .eq("case_id", selectedCase.id)
        .is("review_outcome", null);

      const { error } = await supabase
        .from("cases")
        .update({
          status: "rejected",
          rejection_category: rejectionCategory,
          rejection_client_message: notes.trim() || null,
          rejection_internal_notes: rejectionInternalNotes.trim() || null,
          rejection_notes: notes.trim() || getRejectionLabel(rejectionCategory),
          rejection_date: new Date().toISOString(),
          rejected_by: user.id,
          screening_notes: `[${new Date().toISOString()}] Rejected: ${getRejectionLabel(rejectionCategory)}${rejectionInternalNotes ? ` | Internal: ${rejectionInternalNotes}` : ''}`,
        })
        .eq("id", selectedCase.id);

      if (error) throw error;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseRejected",
        description: `Case rejected. Reason: ${getRejectionLabel(rejectionCategory)}${notes ? `. Client message: ${notes}` : ''}`,
        internal_only: false,
      });

      toast.success("Case rejected and moved to Archive Center");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      setRejectionCategory("");
      setRejectionInternalNotes("");
      fetchPipelineCases();
    } catch (error: any) {
      console.error("Error rejecting case:", error);
      toast.error(error.message || "Failed to reject case");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFinalRejectCase = async () => {
    if (!selectedCase || !rejectionCategory) return;
    if (rejectionCategory === "other" && !notes.trim()) {
      toast.error("Please provide notes for 'Other' rejection reason");
      return;
    }
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Close any pending resubmissions for this case
      await supabase
        .from("case_resubmissions")
        .update({ 
          review_outcome: "final_rejected",
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id,
          review_notes: "Case final rejected - no resubmission allowed"
        })
        .eq("case_id", selectedCase.id)
        .is("review_outcome", null);

      const { error } = await supabase
        .from("cases")
        .update({
          status: "archived",
          is_final_rejection: true,
          final_rejection_reason: rejectionCategory,
          final_rejection_date: new Date().toISOString(),
          final_rejection_by: user.id,
          final_rejection_internal_notes: rejectionInternalNotes.trim() || null,
          // Also populate regular rejection fields for consistency
          rejection_category: rejectionCategory,
          rejection_client_message: notes.trim() || null,
          rejection_notes: notes.trim() || getRejectionLabel(rejectionCategory),
          rejection_date: new Date().toISOString(),
          rejected_by: user.id,
          archived_at: new Date().toISOString(),
          archived_by: user.id,
          archived_reason: `Final Rejection: ${getRejectionLabel(rejectionCategory)}`,
          archived_from_status: selectedCase.status,
          screening_notes: `[${new Date().toISOString()}] FINAL REJECTION: ${getRejectionLabel(rejectionCategory)}${rejectionInternalNotes ? ` | Internal: ${rejectionInternalNotes}` : ''}`,
        })
        .eq("id", selectedCase.id);

      if (error) throw error;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseFinalRejected",
        description: `Case FINAL REJECTED. Reason: ${getRejectionLabel(rejectionCategory)}. This debtor cannot resubmit.${notes ? ` Client message: ${notes}` : ''}`,
        internal_only: false,
      });

      toast.success("Case final rejected - moved to Final Rejections in Archive Center");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      setRejectionCategory("");
      setRejectionInternalNotes("");
      fetchPipelineCases();
    } catch (error: any) {
      console.error("Error final rejecting case:", error);
      toast.error(error.message || "Failed to final reject case");
    } finally {
      setIsProcessing(false);
    }
  };

  const getRejectionLabel = (category: string): string => {
    const categories: Record<string, string> = {
      incomplete_documentation: "Incomplete Documentation",
      judgment_too_old: "Judgment Too Old (Near Expiration)",
      unsupported_state: "Unsupported State",
      bankruptcy_filing: "Active Bankruptcy Filing",
      debtor_deceased: "Debtor Deceased",
      debtor_out_of_country: "Debtor Out of Country",
      low_judgment_amount: "Judgment Amount Too Low",
      previously_assigned: "Previously Assigned to Another Agency",
      duplicate_case: "Duplicate Case Submission",
      insufficient_debtor_info: "Insufficient Debtor Information",
      other: "Other",
    };
    return categories[category] || category;
  };

  const handleUploadDocument = async (docType: "contract" | "acknowledgment") => {
    if (!selectedCase || !uploadFile) {
      toast.error("Please select a file to upload");
      return;
    }
    setIsProcessing(true);

    try {
      const documentType = docType === "contract" ? "assignment_of_judgment" : "acknowledgment_of_assignment";
      const filePath = `${selectedCase.organization_id}/${selectedCase.id}/${documentType}_${Date.now()}.pdf`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, uploadFile);

      if (uploadError) throw uploadError;

      const { data: existingDoc } = await supabase
        .from("documents")
        .select("id")
        .eq("case_id", selectedCase.id)
        .eq("document_type", documentType)
        .maybeSingle();

      if (existingDoc) {
        await supabase
          .from("documents")
          .update({
            file_path: filePath,
            file_name: uploadFile.name,
            mime_type: uploadFile.type,
            signed_at: new Date().toISOString(),
            ...(docType === "acknowledgment" ? { notary_status: "completed" } : {}),
          })
          .eq("id", existingDoc.id);
      } else {
        const { data: { user } } = await supabase.auth.getUser();
        
        await supabase.from("documents").insert({
          case_id: selectedCase.id,
          organization_id: selectedCase.organization_id,
          document_type: documentType,
          file_path: filePath,
          file_name: uploadFile.name,
          mime_type: uploadFile.type,
          signed_at: new Date().toISOString(),
          uploaded_by: user?.id || "",
          ...(docType === "acknowledgment" ? { notary_status: "completed" } : {}),
        });
      }

      if (docType === "contract") {
        await supabase
          .from("cases")
          .update({ status: "contract_signed" })
          .eq("id", selectedCase.id);
      } else {
        await supabase
          .from("cases")
          .update({ status: "notarization_uploaded" })
          .eq("id", selectedCase.id);
      }

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: docType === "contract" ? "ContractUploaded" : "NotarizedAcknowledgmentUploaded",
        description: `${docType === "contract" ? "Signed contract" : "Notarized acknowledgment"} uploaded by admin. ${notes ? `Notes: ${notes}` : ""}`,
      });

      toast.success(`${docType === "contract" ? "Contract" : "Acknowledgment"} uploaded successfully`);
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      setUploadFile(null);
      fetchPipelineCases();
    } catch (error) {
      console.error("Error uploading document:", error);
      toast.error("Failed to upload document");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleActivate = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      const { error: updateError } = await supabase
        .from("cases")
        .update({ status: "active", approved_at: new Date().toISOString() })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      await supabase
        .from("organizations")
        .update({ 
          account_status: "active", 
          activated_at: new Date().toISOString() 
        })
        .eq("id", selectedCase.organization_id);

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseActivated",
        description: `Case activated and ready for enforcement. ${notes ? `Notes: ${notes}` : ""}`,
      });

      const { data: memberData } = await supabase
        .from("organization_members")
        .select("user_id, profiles(email)")
        .eq("organization_id", selectedCase.organization_id)
        .eq("role", "owner")
        .single();

      const clientEmail = (memberData?.profiles as any)?.email;
      const clientUserId = memberData?.user_id;

      if (clientUserId && clientEmail) {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: clientUserId,
            event_type: "case_activated",
            subject: "Your Case Has Been Activated",
            body: `<p>Great news! Your case ${selectedCase.case_number} has been activated.</p><p>We're now beginning the recovery process on your behalf.</p>`,
            recipient_email: clientEmail,
            channel: "email",
            metadata: { case_id: selectedCase.id, case_number: selectedCase.case_number },
          },
        });
      }

      toast.success("Case activated successfully");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error activating case:", error);
      toast.error("Failed to activate case");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleReturn = async () => {
    if (!selectedCase || !notes.trim()) {
      toast.error("Please provide a reason for returning this case");
      return;
    }
    setIsProcessing(true);

    try {
      await supabase
        .from("documents")
        .update({ notary_status: "required" })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "acknowledgment_of_assignment");

      await supabase
        .from("cases")
        .update({ status: "awaiting_notarization" })
        .eq("id", selectedCase.id);

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseReturned",
        description: `Case returned for re-notarization. Reason: ${notes}`,
      });

      toast.success("Case returned for re-notarization");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error returning case:", error);
      toast.error("Failed to return case");
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePause = async () => {
    if (!selectedCase || !notes.trim()) {
      toast.error("Please provide a reason for pausing this case");
      return;
    }
    setIsProcessing(true);

    try {
      const currentStage = getCaseStage(selectedCase);
      
      const { error: updateError } = await supabase
        .from("cases")
        .update({ 
          status: "on_hold",
          onboarding_stage: currentStage,
        })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CasePaused",
        description: `Case paused from ${STAGE_CONFIG[currentStage].title}. Reason: ${notes}`,
      });

      const { data: memberData } = await supabase
        .from("organization_members")
        .select("user_id, profiles(email)")
        .eq("organization_id", selectedCase.organization_id)
        .eq("role", "owner")
        .single();

      const clientEmail = (memberData?.profiles as any)?.email;
      
      if (memberData?.user_id && clientEmail) {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: memberData.user_id,
            event_type: "case_paused",
            subject: `Case ${selectedCase.case_number} Has Been Put on Hold`,
            body: `<p>Your case ${selectedCase.case_number} has been put on hold.</p><p><strong>Reason:</strong> ${notes}</p><p>Please contact us if you have any questions.</p>`,
            recipient_email: clientEmail,
            channel: "email",
            metadata: { case_id: selectedCase.id, case_number: selectedCase.case_number, reason: notes },
          },
        });
      }

      toast.success("Case paused - client notified");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error pausing case:", error);
      toast.error("Failed to pause case");
    } finally {
      setIsProcessing(false);
    }
  };

  const handleResume = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      type CaseStatus = "contract_pending" | "contract_signed" | "acknowledgment_pending" | "awaiting_notarization" | "notarization_uploaded";
      let resumeStatus: CaseStatus = "contract_pending";
      
      if (selectedCase.onboarding_stage) {
        switch (selectedCase.onboarding_stage) {
          case "contract_sent":
            resumeStatus = "contract_pending";
            break;
          case "contract_review":
            resumeStatus = "contract_signed";
            break;
          case "acknowledgment_sent":
            resumeStatus = "acknowledgment_pending";
            break;
          case "notarization_review":
            resumeStatus = "notarization_uploaded";
            break;
          case "ready_to_activate":
            resumeStatus = "notarization_uploaded";
            break;
          default:
            resumeStatus = "contract_pending";
        }
      } else if (selectedCase.contract_signed && selectedCase.acknowledgment_notarized) {
        resumeStatus = "notarization_uploaded";
      } else if (selectedCase.contract_signed) {
        resumeStatus = "acknowledgment_pending";
      }

      const { error: updateError } = await supabase
        .from("cases")
        .update({ 
          status: resumeStatus,
          onboarding_stage: null,
        })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "CaseResumed",
        description: `Case resumed from hold. ${notes ? `Notes: ${notes}` : ""}`,
      });

      toast.success("Case resumed");
      setSelectedCase(null);
      setActionType(null);
      setNotes("");
      fetchPipelineCases();
    } catch (error) {
      console.error("Error resuming case:", error);
      toast.error("Failed to resume case");
    } finally {
      setIsProcessing(false);
    }
  };

  // Open action for a case
  const openAction = (caseItem: PipelineCase, action: typeof actionType) => {
    setSelectedCase(caseItem);
    setActionType(action);
    // Auto-run pre-qualification when opening case review or approval
    if (action === "approve_case" || action === "reject_case") {
      runPreQualification(caseItem);
    }
  };

  const runPreQualification = async (caseItem: PipelineCase) => {
    setPreQualLoading(true);
    setPreQualResult(null);
    try {
      const res = await fetch(`${BRIDGE_URL}/api/glrs/case-workflow/pre-qualify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          case_id: caseItem.id,
          debtor_name: caseItem.debtor_name || `${caseItem.debtor_first_name || ""} ${caseItem.debtor_last_name || ""}`.trim(),
          debtor_first_name: caseItem.debtor_first_name,
          debtor_last_name: caseItem.debtor_last_name,
          judgment_state: caseItem.judgment_state,
          judgment_county: caseItem.judgment_county,
          judgment_amount: caseItem.original_judgment_amount,
          judgment_date: caseItem.judgment_date,
          court_case_number: caseItem.court_case_number,
          has_bankruptcy_filing: caseItem.has_bankruptcy_filing,
          debtor_bankruptcy_status: caseItem.debtor_bankruptcy_status,
        }),
      });
      if (res.ok) {
        setPreQualResult(await res.json());
      }
    } catch (e) { console.error("Pre-qualification failed:", e); }
    finally { setPreQualLoading(false); }
  };

  // Open case detail sheet
  const openCaseSheet = (caseItem: PipelineCase) => {
    setSelectedCaseId(caseItem.id);
    setDetailSheetOpen(true);
  };

  // Handle action from sheet - find the case and open the action dialog
  const handleSheetAction = (action: string) => {
    if (selectedCaseId) {
      const caseItem = cases.find(c => c.id === selectedCaseId);
      if (caseItem) {
        setSelectedCase(caseItem);
        setActionType(action as typeof actionType);
      }
    }
  };

  // Render row actions dropdown
  const renderRowActions = (caseItem: PipelineCase) => {
    const stage = getCaseStage(caseItem);
    
    return (
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-8 w-8">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {/* Quick View - opens sheet */}
          <DropdownMenuItem onClick={() => openCaseSheet(caseItem)}>
            <Eye className="h-4 w-4 mr-2" />
            Quick View
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          
          {/* Stage-specific primary actions */}
          {stage === "case_review" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "approve_case")}>
                <CheckCircle2 className="h-4 w-4 mr-2 text-orange-600" />
                Approve & Generate Contract
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openAction(caseItem, "reject_case")} className="text-destructive">
                <XCircle className="h-4 w-4 mr-2" />
                Reject Case
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link 
                  to={`/admin/intake/${caseItem.organization_id}/case/${caseItem.id}`}
                  state={{ source: 'case-workflow', organizationName: caseItem.organization_name }}
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Full Case Page
                </Link>
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "contract_sent" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "upload_contract")}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Signed Contract
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => openAction(caseItem, "pause")} className="text-amber-600">
                <Pause className="h-4 w-4 mr-2" />
                Pause Case
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "contract_review" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "approve_contract")}>
                <CheckCircle2 className="h-4 w-4 mr-2 text-cyan-600" />
                Approve & Send Acknowledgment
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleViewDocument(caseItem.id, "assignment_of_judgment")}>
                <Eye className="h-4 w-4 mr-2" />
                View Contract
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openAction(caseItem, "pause")} className="text-amber-600">
                <Pause className="h-4 w-4 mr-2" />
                Pause Case
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "acknowledgment_sent" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "upload_acknowledgment")}>
                <Upload className="h-4 w-4 mr-2" />
                Upload Notarized Acknowledgment
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => openAction(caseItem, "pause")} className="text-amber-600">
                <Pause className="h-4 w-4 mr-2" />
                Pause Case
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "notarization_review" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "approve_notarization")}>
                <CheckCircle2 className="h-4 w-4 mr-2 text-purple-600" />
                Approve Notarization
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openAction(caseItem, "return")} className="text-amber-600">
                <RotateCcw className="h-4 w-4 mr-2" />
                Return for Correction
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={() => handleViewDocument(caseItem.id, "acknowledgment_of_assignment")}>
                <Eye className="h-4 w-4 mr-2" />
                View Acknowledgment
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openAction(caseItem, "pause")} className="text-amber-600">
                <Pause className="h-4 w-4 mr-2" />
                Pause Case
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "ready_to_activate" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "activate")}>
                <Rocket className="h-4 w-4 mr-2 text-green-600" />
                Activate Case
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => openAction(caseItem, "return")} className="text-amber-600">
                <RotateCcw className="h-4 w-4 mr-2" />
                Return for Correction
              </DropdownMenuItem>
            </>
          )}
          
          {stage === "on_hold" && (
            <>
              <DropdownMenuItem onClick={() => openAction(caseItem, "resume")}>
                <Play className="h-4 w-4 mr-2 text-green-600" />
                Resume Case
              </DropdownMenuItem>
            </>
          )}
          
          {/* Full Case Page link for non-case-review stages */}
          {stage !== "case_review" && (
            <>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link 
                  to={`/admin/cases/${caseItem.id}`}
                  state={{ source: 'case-workflow', organizationId: caseItem.organization_id, organizationName: caseItem.organization_name }}
                >
                  <ArrowRight className="h-4 w-4 mr-2" />
                  Full Case Page
                </Link>
              </DropdownMenuItem>
            </>
          )}
        </DropdownMenuContent>
      </DropdownMenu>
    );
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Case Workflow</h1>
            <p className="text-muted-foreground">
              Track cases from review through contract, acknowledgment, and activation
            </p>
          </div>
          <Badge variant="outline" className="gap-1 self-start">
            <Clock className="h-3 w-3" />
            {cases.length} cases in pipeline
          </Badge>
        </div>

        {/* Partner Workflow Note */}
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Note:</strong> This pipeline manages <strong>case contracts</strong> (Assignment of Judgment). 
            Partner Master Agreements are managed separately in{" "}
            <Link to="/admin/intake-hub?tab=partners" className="text-primary hover:underline">
              Partner Applications
            </Link>.
          </AlertDescription>
        </Alert>

        {/* Stage Summary Cards */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
          {(Object.keys(STAGE_CONFIG) as PipelineStage[]).map((stage) => {
            const config = STAGE_CONFIG[stage];
            const Icon = config.icon;
            const count = stageCounts[stage];
            const isActive = activeTab === stage;
            
            return (
              <Card 
                key={stage}
                className={`cursor-pointer transition-all hover:shadow-md ${isActive ? 'ring-2 ring-primary' : ''}`}
                onClick={() => setActiveTab(stage)}
              >
                <CardContent className="p-3">
                  <div className="flex items-center gap-2">
                    <div className={`p-1.5 rounded ${config.color}`}>
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-medium truncate">{config.title}</div>
                      <div className="text-lg font-bold">{count}</div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>

        {/* Tabs + Search + Table */}
        <Card>
          <CardHeader className="pb-3">
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as PipelineStage | "all")} className="w-full md:w-auto">
                <TabsList className="h-auto flex-wrap">
                  <TabsTrigger value="all" className="text-xs">
                    All ({stageCounts.all})
                  </TabsTrigger>
                  {(Object.keys(STAGE_CONFIG) as PipelineStage[]).map((stage) => (
                    <TabsTrigger key={stage} value={stage} className="text-xs">
                      {STAGE_CONFIG[stage].title} ({stageCounts[stage]})
                    </TabsTrigger>
                  ))}
                </TabsList>
              </Tabs>
              
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search cases..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8"
                />
              </div>
              <div className="flex gap-1">
                {(["all", "clients", "partners"] as const).map(f => (
                  <Button key={f} size="sm" variant={sourceFilter === f ? "default" : "outline"}
                    onClick={() => setSourceFilter(f)} className="text-xs capitalize">
                    {f === "all" ? "All Cases" : f === "clients" ? "Clients" : "Partners"}
                    {f === "partners" && cases.filter(c => c.is_partner).length > 0 && (
                      <Badge variant="secondary" className="ml-1 text-[10px]">{cases.filter(c => c.is_partner).length}</Badge>
                    )}
                  </Button>
                ))}
              </div>
            </div>
          </CardHeader>
          
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                {searchQuery ? "No cases match your search" : "No cases in this stage"}
              </div>
            ) : (
              <>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Case #</TableHead>
                      <TableHead>Debtor</TableHead>
                      <TableHead>Client</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Stage</TableHead>
                      <TableHead className="text-center">Days</TableHead>
                      <TableHead className="w-[50px]"></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {paginatedCases.map((caseItem) => {
                      const stage = getCaseStage(caseItem);
                      const config = STAGE_CONFIG[stage];
                      const daysInStage = getDaysInStage(caseItem.updated_at);
                      const isOverdue = daysInStage > 7 && stage !== "on_hold";
                      
                      return (
                        <TableRow 
                          key={caseItem.id} 
                          className="group cursor-pointer hover:bg-muted/50"
                          onClick={() => openCaseSheet(caseItem)}
                        >
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <span className="font-medium">{caseItem.case_number}</span>
                              {caseItem.was_previously_rejected && (
                                <Badge variant="outline" className="text-xs gap-1 px-1 py-0 h-5 bg-amber-500/10 text-amber-600 border-amber-500/20">
                                  <RefreshCw className="h-3 w-3" />
                                  Resubmitted
                                </Badge>
                              )}
                              {caseItem.batch_case_count > 1 && (
                                <Badge variant="secondary" className="text-xs gap-1 px-1 py-0 h-5 bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                                  <Layers className="h-3 w-3" />
                                  {caseItem.batch_case_count}
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <User className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                              <span className="truncate max-w-[150px]">{caseItem.debtor_name}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex flex-col gap-1">
                              <div className="flex items-center gap-1.5">
                                <Building2 className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                                <span className="truncate max-w-[150px]">{caseItem.organization_name}</span>
                                {caseItem.is_partner && (
                                  <Badge variant="outline" className="text-[9px] px-1 py-0 h-4 bg-purple-500/10 text-purple-600 border-purple-500/20">
                                    Partner{caseItem.partner_type ? ` · ${caseItem.partner_type}` : ""}
                                  </Badge>
                                )}
                              </div>
                              <Badge 
                                variant="outline" 
                                className={`text-xs w-fit px-1.5 py-0 h-5 ${
                                  caseItem.has_active_cases 
                                    ? 'bg-green-500/10 text-green-600 border-green-500/20' 
                                    : 'bg-blue-500/10 text-blue-600 border-blue-500/20'
                                }`}
                              >
                                {caseItem.has_active_cases ? 'Active Client' : 'New Client'}
                              </Badge>
                            </div>
                          </TableCell>
                          <TableCell className="text-right font-medium">
                            {formatCurrency(caseItem.original_judgment_amount)}
                          </TableCell>
                          <TableCell>
                            <Badge className={`text-xs ${config.badgeClass}`}>
                              {config.title}
                            </Badge>
                          </TableCell>
                          <TableCell className="text-center">
                            <span className={`text-sm ${isOverdue ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                              {daysInStage}d
                            </span>
                            {isOverdue && <AlertCircle className="h-3.5 w-3.5 text-destructive inline ml-1" />}
                          </TableCell>
                          <TableCell onClick={(e) => e.stopPropagation()}>
                            {renderRowActions(caseItem)}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
                
                {/* Pagination */}
                {totalPages > 1 && (
                  <div className="flex items-center justify-between mt-4 pt-4 border-t">
                    <div className="text-sm text-muted-foreground">
                      Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}-{Math.min(currentPage * ITEMS_PER_PAGE, filteredCases.length)} of {filteredCases.length} cases
                    </div>
                    <div className="flex items-center gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                        disabled={currentPage === 1}
                      >
                        <ChevronLeft className="h-4 w-4" />
                        Previous
                      </Button>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                          let pageNum: number;
                          if (totalPages <= 5) {
                            pageNum = i + 1;
                          } else if (currentPage <= 3) {
                            pageNum = i + 1;
                          } else if (currentPage >= totalPages - 2) {
                            pageNum = totalPages - 4 + i;
                          } else {
                            pageNum = currentPage - 2 + i;
                          }
                          
                          return (
                            <Button
                              key={pageNum}
                              variant={currentPage === pageNum ? "default" : "outline"}
                              size="sm"
                              className="w-8 h-8 p-0"
                              onClick={() => setCurrentPage(pageNum)}
                            >
                              {pageNum}
                            </Button>
                          );
                        })}
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                        disabled={currentPage === totalPages}
                      >
                        Next
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>

        {/* All Action Dialogs */}
        
        {/* Approve Contract Dialog */}
        <Dialog open={actionType === "approve_contract"} onOpenChange={() => setActionType(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-cyan-600">
                <CheckCircle2 className="h-5 w-5" />
                Approve Contract & Send Acknowledgment
              </DialogTitle>
              <DialogDescription>
                Review the signed contract, then approve to send the Acknowledgment of Assignment.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {/* Signature Verification Panel */}
              {selectedCase && (
                <div className="border rounded-lg p-4">
                  <h4 className="text-sm font-semibold mb-3">Contract Signature Verification</h4>
                  <SignatureVerificationPanel 
                    caseId={selectedCase.id} 
                    documentType="assignment_of_judgment"
                    showChecklist={true}
                  />
                </div>
              )}

              <div className="p-3 bg-cyan-50 dark:bg-cyan-950/20 border border-cyan-200 dark:border-cyan-800 rounded-lg text-sm">
                <p className="font-medium text-cyan-800 dark:text-cyan-200">What happens next:</p>
                <ul className="list-disc list-inside mt-2 text-cyan-700 dark:text-cyan-300 space-y-1">
                  <li>Client receives Acknowledgment of Assignment</li>
                  <li>Client must sign and notarize the document</li>
                  <li>Client returns notarized document to you</li>
                  <li>Case moves to "Acknowledgment Sent" stage</li>
                </ul>
              </div>
              <Textarea
                placeholder="Optional approval notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button 
                onClick={handleApproveContract} 
                disabled={isProcessing}
                className="bg-cyan-600 hover:bg-cyan-700"
              >
                {isProcessing ? "Processing..." : "Approve & Send Acknowledgment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approve Case Dialog */}
        <Dialog open={actionType === "approve_case"} onOpenChange={() => setActionType(null)}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-orange-600">
                <CheckCircle2 className="h-5 w-5" />
                Approve Case & Generate Contract
              </DialogTitle>
              <DialogDescription>
                Configure the contract details and approve this case.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {selectedCase && (
                <div className="p-3 bg-muted rounded-lg text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Case:</span>
                    <span className="font-medium">{selectedCase.case_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Debtor:</span>
                    <span className="font-medium">{selectedCase.debtor_name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Judgment:</span>
                    <span className="font-medium">{formatCurrency(selectedCase.original_judgment_amount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">State:</span>
                    <span className="font-medium">{selectedCase.judgment_state || 'N/A'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Contract Type:</span>
                    <span className="font-medium">
                      {selectedCase.has_existing_contract ? 'Amendment' : 'New Contract'}
                    </span>
                  </div>
                </div>
              )}

              {/* Pre-Qualification Results */}
              <div className={`p-3 rounded-lg border space-y-2 ${
                preQualLoading ? 'bg-muted' :
                preQualResult?.recommendation === 'auto_approve' ? 'bg-green-50 border-green-200' :
                preQualResult?.recommendation === 'approve_with_notes' ? 'bg-amber-50 border-amber-200' :
                preQualResult?.recommendation === 'reject' ? 'bg-red-50 border-red-200' :
                preQualResult?.recommendation === 'review' ? 'bg-blue-50 border-blue-200' :
                'bg-muted'
              }`}>
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-sm">Pre-Qualification Checks</span>
                  {preQualLoading && <span className="text-xs text-muted-foreground animate-pulse">Running checks...</span>}
                  {preQualResult && (
                    <Badge className={`text-xs ${
                      preQualResult.recommendation === 'auto_approve' ? 'bg-green-600' :
                      preQualResult.recommendation === 'approve_with_notes' ? 'bg-amber-500' :
                      preQualResult.recommendation === 'reject' ? 'bg-red-600' :
                      'bg-blue-600'
                    }`}>
                      {preQualResult.recommendation?.replace(/_/g, ' ').toUpperCase()}
                    </Badge>
                  )}
                </div>
                {preQualResult?.checks?.map((check: any, idx: number) => (
                  <div key={idx} className="flex items-center gap-2 text-xs">
                    <span className={`w-4 h-4 rounded-full flex items-center justify-center text-white text-[9px] shrink-0 ${
                      check.status === 'pass' ? 'bg-green-500' :
                      check.status === 'fail' ? 'bg-red-500' :
                      check.status === 'warning' ? 'bg-amber-500' :
                      'bg-gray-400'
                    }`}>
                      {check.status === 'pass' ? '✓' : check.status === 'fail' ? '✗' : '!'}
                    </span>
                    <span className="flex-1">{check.message}</span>
                  </div>
                ))}
                {preQualResult?.reason && (
                  <div className="text-xs font-medium pt-1 border-t">
                    {preQualResult.reason}
                  </div>
                )}
                {!preQualLoading && !preQualResult && (
                  <div className="text-xs text-muted-foreground">
                    <Button variant="ghost" size="sm" className="h-6 text-xs"
                      onClick={() => selectedCase && runPreQualification(selectedCase)}>
                      Run Pre-Qualification Checks
                    </Button>
                  </div>
                )}
              </div>

              <div className="space-y-2">
                <Label>Assignment Type *</Label>
                <Select value={assignmentType} onValueChange={(v) => setAssignmentType(v as 'contingency' | 'outright')}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select assignment type..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="contingency">Contingency (Commission-based)</SelectItem>
                    <SelectItem value="outright">Outright Purchase</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {assignmentType === 'outright' && (
                <div className="space-y-2">
                  <Label>Purchase Amount *</Label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={purchaseAmount}
                    onChange={(e) => setPurchaseAmount(parseFloat(e.target.value) || 0)}
                    placeholder="Enter purchase amount..."
                  />
                </div>
              )}

              <div className="flex items-center gap-2">
                <Checkbox
                  id="deceased-creditor"
                  checked={isDeceasedCreditor}
                  onCheckedChange={(checked) => setIsDeceasedCreditor(checked === true)}
                />
                <Label htmlFor="deceased-creditor" className="text-sm font-normal">
                  Deceased Creditor (Representative signing)
                </Label>
              </div>

              {isDeceasedCreditor && (
                <div className="space-y-3 pl-6 border-l-2 border-muted">
                  <div className="space-y-2">
                    <Label>Representative Name *</Label>
                    <Input
                      value={creditorRepName}
                      onChange={(e) => setCreditorRepName(e.target.value)}
                      placeholder="Enter representative name..."
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Representative Title *</Label>
                    <Input
                      value={creditorRepTitle}
                      onChange={(e) => setCreditorRepTitle(e.target.value)}
                      placeholder="e.g., Personal Representative, Executor..."
                    />
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Notes (Optional)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button 
                onClick={handleApproveCase} 
                disabled={isProcessing || (assignmentType === 'outright' && purchaseAmount <= 0) || (isDeceasedCreditor && (!creditorRepName || !creditorRepTitle))}
                className="bg-orange-600 hover:bg-orange-700"
              >
                {isProcessing ? "Processing..." : "Approve & Generate Contract"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Reject Case Dialog */}
        <Dialog open={actionType === "reject_case"} onOpenChange={() => { setActionType(null); setRejectionInternalNotes(""); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <XCircle className="h-5 w-5" />
                Reject Case
              </DialogTitle>
              <DialogDescription>
                Provide a reason for rejecting this case. The client will be notified and can resubmit with new information.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {selectedCase && (
                <div className="p-3 bg-muted rounded-lg text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Case:</span>
                    <span className="font-medium">{selectedCase.case_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Debtor:</span>
                    <span className="font-medium">{selectedCase.debtor_name}</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Rejection Reason *</Label>
                <Select value={rejectionCategory} onValueChange={setRejectionCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="incomplete_documentation">Incomplete Documentation</SelectItem>
                    <SelectItem value="judgment_too_old">Judgment Too Old (Near Expiration)</SelectItem>
                    <SelectItem value="unsupported_state">Unsupported State</SelectItem>
                    <SelectItem value="bankruptcy_filing">Active Bankruptcy Filing</SelectItem>
                    <SelectItem value="debtor_deceased">Debtor Deceased</SelectItem>
                    <SelectItem value="debtor_out_of_country">Debtor Out of Country</SelectItem>
                    <SelectItem value="low_judgment_amount">Judgment Amount Too Low</SelectItem>
                    <SelectItem value="previously_assigned">Previously Assigned to Another Agency</SelectItem>
                    <SelectItem value="duplicate_case">Duplicate Case Submission</SelectItem>
                    <SelectItem value="insufficient_debtor_info">Insufficient Debtor Information</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  Message to Client {rejectionCategory === "other" ? "*" : "(Optional)"}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="This message will be shown to the client..."
                  rows={2}
                />
                {rejectionCategory === "other" && !notes.trim() && (
                  <p className="text-xs text-destructive">
                    Client message is required when selecting "Other"
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Internal Notes (Staff Only)</Label>
                <Textarea
                  value={rejectionInternalNotes}
                  onChange={(e) => setRejectionInternalNotes(e.target.value)}
                  placeholder="Internal notes - not visible to client..."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setRejectionInternalNotes(""); }}>
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleRejectCase} 
                disabled={isProcessing || !rejectionCategory || (rejectionCategory === "other" && !notes.trim())}
              >
                {isProcessing ? "Rejecting..." : "Reject Case"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Final Reject Case Dialog */}
        <Dialog open={actionType === "final_reject_case"} onOpenChange={() => { setActionType(null); setRejectionInternalNotes(""); }}>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertCircle className="h-5 w-5" />
                Final Reject Case
              </DialogTitle>
              <DialogDescription>
                <strong>WARNING:</strong> This permanently rejects the case. The client cannot resubmit this debtor for any future cases.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Final rejection is permanent. Use this for deceased debtors, fraud, or other cases that should never be accepted.
                </AlertDescription>
              </Alert>

              {selectedCase && (
                <div className="p-3 bg-muted rounded-lg text-sm space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Case:</span>
                    <span className="font-medium">{selectedCase.case_number}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Debtor:</span>
                    <span className="font-medium">{selectedCase.debtor_name}</span>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Final Rejection Reason *</Label>
                <Select value={rejectionCategory} onValueChange={setRejectionCategory}>
                  <SelectTrigger>
                    <SelectValue placeholder="Select a reason..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="debtor_deceased">Debtor Deceased</SelectItem>
                    <SelectItem value="debtor_out_of_country">Debtor Permanently Out of Country</SelectItem>
                    <SelectItem value="bankruptcy_filing">Active Bankruptcy - No Recovery Possible</SelectItem>
                    <SelectItem value="fraud">Fraud Detected</SelectItem>
                    <SelectItem value="duplicate_case">Duplicate of Existing Case</SelectItem>
                    <SelectItem value="previously_assigned">Previously Assigned - Cannot Accept</SelectItem>
                    <SelectItem value="judgment_too_old">Judgment Expired</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>
                  Message to Client {rejectionCategory === "other" ? "*" : "(Optional)"}
                </Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="This message will be shown to the client..."
                  rows={2}
                />
                {rejectionCategory === "other" && !notes.trim() && (
                  <p className="text-xs text-destructive">
                    Client message is required when selecting "Other"
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label>Internal Notes (Staff Only)</Label>
                <Textarea
                  value={rejectionInternalNotes}
                  onChange={(e) => setRejectionInternalNotes(e.target.value)}
                  placeholder="Internal notes - not visible to client..."
                  rows={2}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setRejectionInternalNotes(""); }}>
                Cancel
              </Button>
              <Button 
                variant="destructive"
                onClick={handleFinalRejectCase} 
                disabled={isProcessing || !rejectionCategory || (rejectionCategory === "other" && !notes.trim())}
              >
                {isProcessing ? "Processing..." : "Final Reject - No Resubmission"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Approve Notarization Dialog */}
        <Dialog open={actionType === "approve_notarization"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-purple-600">
                <Stamp className="h-5 w-5" />
                Approve Notarization
              </DialogTitle>
              <DialogDescription>
                Confirm the notarized acknowledgment is valid and complete.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="p-3 bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-800 rounded-lg text-sm">
                <p className="font-medium text-purple-800 dark:text-purple-200">Checklist before approving:</p>
                <ul className="list-disc list-inside mt-2 text-purple-700 dark:text-purple-300 space-y-1">
                  <li>Notary stamp/seal is present and legible</li>
                  <li>Notary signature is present</li>
                  <li>Document is properly dated</li>
                  <li>Client signature matches contract</li>
                </ul>
              </div>
              <Textarea
                placeholder="Optional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button 
                onClick={handleApproveNotarization} 
                disabled={isProcessing}
                className="bg-purple-600 hover:bg-purple-700"
              >
                {isProcessing ? "Processing..." : "Approve & Move to Ready"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Upload Contract Dialog */}
        <Dialog open={actionType === "upload_contract"} onOpenChange={() => { setActionType(null); setUploadFile(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Signed Contract
              </DialogTitle>
              <DialogDescription>
                Upload a signed contract received via mail, fax, or other means.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="contract-file">Contract Document (PDF)</Label>
                <Input
                  id="contract-file"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1"
                />
              </div>
              <Textarea
                placeholder="Optional notes about this upload..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setUploadFile(null); }}>
                Cancel
              </Button>
              <Button 
                onClick={() => handleUploadDocument("contract")} 
                disabled={isProcessing || !uploadFile}
              >
                {isProcessing ? "Uploading..." : "Upload Contract"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Upload Acknowledgment Dialog */}
        <Dialog open={actionType === "upload_acknowledgment"} onOpenChange={() => { setActionType(null); setUploadFile(null); }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Upload className="h-5 w-5" />
                Upload Notarized Acknowledgment
              </DialogTitle>
              <DialogDescription>
                Upload a notarized acknowledgment received via mail, fax, or other means.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div>
                <Label htmlFor="ack-file">Notarized Acknowledgment (PDF)</Label>
                <Input
                  id="ack-file"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
                  className="mt-1"
                />
              </div>
              <Textarea
                placeholder="Optional notes about this upload..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => { setActionType(null); setUploadFile(null); }}>
                Cancel
              </Button>
              <Button 
                onClick={() => handleUploadDocument("acknowledgment")} 
                disabled={isProcessing || !uploadFile}
              >
                {isProcessing ? "Uploading..." : "Upload Acknowledgment"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Activate Confirmation Dialog */}
        <Dialog open={actionType === "activate"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Activate Case</DialogTitle>
              <DialogDescription>
                This will activate {selectedCase?.case_number} and begin the enforcement process.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Textarea
                placeholder="Optional activation notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button onClick={handleActivate} disabled={isProcessing}>
                {isProcessing ? "Activating..." : "Confirm Activation"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Return Confirmation Dialog */}
        <Dialog open={actionType === "return"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Return for Correction</DialogTitle>
              <DialogDescription>
                This will return {selectedCase?.case_number} for the client to correct issues.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <Textarea
                placeholder="Reason for return (required)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleReturn}
                disabled={isProcessing || !notes.trim()}
              >
                {isProcessing ? "Returning..." : "Confirm Return"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Pause Confirmation Dialog */}
        <Dialog open={actionType === "pause"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-amber-600">
                <Pause className="h-5 w-5" />
                Pause Case Onboarding
              </DialogTitle>
              <DialogDescription>
                This will pause {selectedCase?.case_number} and notify the client that action is needed.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="p-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg text-sm">
                <p className="font-medium text-amber-800 dark:text-amber-200">What happens when you pause a case:</p>
                <ul className="list-disc list-inside mt-2 text-amber-700 dark:text-amber-300 space-y-1">
                  <li>Case is moved to "On Hold" stage</li>
                  <li>Client receives an email notification</li>
                  <li>Original stage is saved for resuming later</li>
                  <li>Use "Resume" to move back to original stage</li>
                </ul>
              </div>
              <Textarea
                placeholder="Reason for pausing (required)..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button
                onClick={handlePause}
                disabled={isProcessing || !notes.trim()}
                className="bg-amber-600 hover:bg-amber-700"
              >
                {isProcessing ? "Pausing..." : "Pause Case"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Resume Confirmation Dialog */}
        <Dialog open={actionType === "resume"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-green-600">
                <Play className="h-5 w-5" />
                Resume Case
              </DialogTitle>
              <DialogDescription>
                This will resume {selectedCase?.case_number} and return it to its previous stage.
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {selectedCase?.onboarding_stage && (
                <div className="p-3 bg-green-50 dark:bg-green-950/20 border border-green-200 dark:border-green-800 rounded-lg text-sm">
                  <p className="text-green-800 dark:text-green-200">
                    Case will return to: <strong>{STAGE_CONFIG[selectedCase.onboarding_stage as PipelineStage]?.title || selectedCase.onboarding_stage}</strong>
                  </p>
                </div>
              )}
              <Textarea
                placeholder="Optional notes..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)}>
                Cancel
              </Button>
              <Button
                onClick={handleResume}
                disabled={isProcessing}
                className="bg-green-600 hover:bg-green-700"
              >
                {isProcessing ? "Resuming..." : "Resume Case"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Document Viewer Dialog */}
        <DocumentViewerDialog
          open={documentViewerOpen}
          onOpenChange={(open) => {
            setDocumentViewerOpen(open);
            if (!open) setViewingDocument(null);
          }}
          filePath={viewingDocument?.filePath || ""}
          fileName={viewingDocument?.fileName || "Document"}
          mimeType={viewingDocument?.mimeType}
        />

        {/* Case Detail Sheet */}
        <CaseDetailSheet
          open={detailSheetOpen}
          onOpenChange={setDetailSheetOpen}
          caseId={selectedCaseId}
          onCaseUpdated={fetchPipelineCases}
          onOpenAction={handleSheetAction}
        />
      </div>
    </DashboardLayout>
  );
}
