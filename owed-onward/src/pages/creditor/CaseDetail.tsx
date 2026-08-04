import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, Download, Eye, Upload, XCircle, X, CheckCircle, AlertCircle, ArrowLeft, Pencil, Plus } from "lucide-react";
import { Separator } from "@/components/ui/separator";
import CaseComments from "@/components/CaseComments";
import CaseActivityTimeline from "@/components/CaseActivityTimeline";
import CaseProgress from "@/components/creditor/CaseProgress";
import EnforcementStatusCards from "@/components/creditor/EnforcementStatusCards";
import FinancialSummary from "@/components/creditor/FinancialSummary";
import CostsAdvancedLedger from "@/components/creditor/CostsAdvancedLedger";
import { DebtorIntelligenceSummary } from "@/components/creditor/DebtorIntelligenceSummary";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { WithdrawCaseDialog } from "@/components/creditor/WithdrawCaseDialog";
import { DocumentViewerDialog } from "@/components/DocumentViewerDialog";
import { EditCaseDialog } from "@/components/creditor/EditCaseDialog";
import { SubmitSupplementForm } from "@/components/creditor/SubmitSupplementForm";
import { SupplementHistory } from "@/components/creditor/SupplementHistory";
import { CreditorSubmittedInfoCard } from "@/components/creditor/CreditorSubmittedInfoCard";
import { EnrichCaseDialog } from "@/components/creditor/EnrichCaseDialog";
import { RejectionBanner } from "@/components/creditor/RejectionBanner";
import { RequestReReviewDialog } from "@/components/creditor/RequestReReviewDialog";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { ChevronDown } from "lucide-react";
interface CaseData {
  id: string;
  case_number: string;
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
  court_name?: string;
  court_case_number?: string;
  status: string;
  submitted_at: string;
  notes?: string;
  commission_rate_snapshot?: number;
  // Pre-screening fields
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
  screening_notes?: string;
  written_interest_clause_text?: string;
  // Rejection fields
  rejection_category?: string | null;
  rejection_notes?: string | null;
  rejection_date?: string | null;
  resubmission_count?: number;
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
  withdrawn: { label: "Withdrawn", color: "bg-gray-200 text-gray-700" },
};

export default function CaseDetail() {
  const navigate = useNavigate();
  const { caseId } = useParams<{ caseId: string }>();
  const [caseData, setCaseData] = useState<CaseData | null>(null);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [financials, setFinancials] = useState<any>(null);
  const [lastActivity, setLastActivity] = useState<any>(null);
  
  // Withdraw dialog
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  
  // Edit dialog
  const [editDialogOpen, setEditDialogOpen] = useState(false);
  
  // Document viewer dialog
  const [viewerDialogOpen, setViewerDialogOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);
  
  // Document upload
  const [uploadedFiles, setUploadedFiles] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  // Collapsible states
  const [showSubmissionDetails, setShowSubmissionDetails] = useState(false);
  
  // Supplement refresh
  const [supplementRefresh, setSupplementRefresh] = useState(0);
  
  // Enrich case dialog
  const [enrichDialogOpen, setEnrichDialogOpen] = useState(false);
  const [enrichInitialSection, setEnrichInitialSection] = useState("identity");
  
  // Re-review dialog for rejected cases
  const [reReviewDialogOpen, setReReviewDialogOpen] = useState(false);
  const [hasPendingResubmission, setHasPendingResubmission] = useState(false);

  useEffect(() => {
    if (caseId) {
      fetchCaseData();
    }
  }, [caseId]);

  const fetchCaseData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Fetch case - if admin viewing as client, don't filter by creditor_id
      let caseQuery = supabase
        .from("cases")
        .select("*")
        .eq("id", caseId);
      
      // Only filter by creditor_id if user has the creditor role
      const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
      if (roleData?.role === "creditor") {
        caseQuery = caseQuery.eq("creditor_id", user.id);
      }
      
      const { data, error } = await caseQuery.single();

      if (error) throw error;
      
      // Fetch debtor profile separately (join not supported)
      const { data: dpList } = await supabase.from("debtor_profiles").select("*").eq("case_id", caseId).limit(1);
      // Normalize debtor_aliases to always be an array
      const aliases = data.debtor_aliases;
      if (typeof aliases === 'string') {
        data.debtor_aliases = aliases.split(',').map((s: string) => s.trim()).filter(Boolean);
      } else if (!Array.isArray(aliases)) {
        data.debtor_aliases = [];
      }
      
      setCaseData({ ...data, debtor_profiles: dpList || [] });

      // Fetch documents
      const { data: docsData } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .order("created_at", { ascending: false });

      setDocuments(docsData || []);

      // Fetch financials from view
      const { data: financialData } = await supabase
        .from("v_case_financials")
        .select("*")
        .eq("case_id", caseId)
        .single();

      setFinancials(financialData);

      // Fetch last activity
      const { data: activityData } = await supabase
        .from("case_activities")
        .select("*")
        .eq("case_id", caseId)
        .eq("internal_only", false)
        .order("performed_at", { ascending: false })
        .limit(1)
        .single();

      setLastActivity(activityData);

      // Check for pending resubmission if case is rejected
      if (data?.status === 'rejected') {
        const { data: resubData } = await supabase
          .from("case_resubmissions")
          .select("id")
          .eq("case_id", caseId)
          .is("reviewed_at", null)
          .limit(1);
        setHasPendingResubmission((resubData?.length || 0) > 0);
      }

    } catch (error: any) {
      console.error("Error fetching case:", error);
      toast.error("Failed to load case details");
      navigate("/creditor/cases");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (filePath: string, fileName: string) => {
    try {
      const { data, error } = await supabase.storage
        .from('documents')
        .download(filePath);
      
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

  // File upload handlers (Phase 7)
  const sanitizeFilename = (filename: string): string => {
    return filename
      .replace(/[^a-zA-Z0-9._-]/g, '_')
      .replace(/_+/g, '_')
      .substring(0, 100);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const validFiles = files.filter(file => {
      const validTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'];
      const maxSize = 10 * 1024 * 1024; // 10MB
      if (!validTypes.includes(file.type)) {
        toast.error(`${file.name}: Invalid file type. Use PDF, JPG, PNG, or WEBP.`);
        return false;
      }
      if (file.size > maxSize) {
        toast.error(`${file.name}: File too large. Max 10MB.`);
        return false;
      }
      return true;
    });
    setUploadedFiles(prev => [...prev, ...validFiles]);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeFile = (index: number) => {
    setUploadedFiles(prev => prev.filter((_, i) => i !== index));
  };

  const handleUploadDocuments = async () => {
    if (uploadedFiles.length === 0) return;
    
    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      for (const file of uploadedFiles) {
        const sanitizedName = sanitizeFilename(file.name);
        const filePath = `cases/${caseId}/${Date.now()}_${sanitizedName}`;
        
        const { error: uploadError } = await supabase.storage
          .from('documents')
          .upload(filePath, file, { contentType: file.type });

        if (uploadError) throw uploadError;

        await supabase.from('documents').insert([{
          case_id: caseId!,
          document_type: 'client_upload' as const,
          file_name: file.name,
          file_path: filePath,
          file_size: file.size,
          mime_type: file.type,
          uploaded_by: user.id,
        }]);
      }

      toast.success(`${uploadedFiles.length} document(s) uploaded successfully`);
      setUploadedFiles([]);
      fetchCaseData(); // Refresh documents list
    } catch (error: any) {
      console.error('Error uploading documents:', error);
      toast.error('Failed to upload documents');
    } finally {
      setUploading(false);
    }
  };

  const canWithdraw = caseData?.status === 'pending_review';
  const canEdit = caseData?.status === 'pending_review';
  const canSubmitSupplement = caseData?.status && !['pending_review', 'rejected', 'withdrawn', 'closed', 'settled'].includes(caseData.status);
  // Creditors can enrich (add info to) cases that are not closed/withdrawn/rejected/settled
  const canEnrichCase = caseData?.status && !['rejected', 'withdrawn', 'closed', 'settled'].includes(caseData.status);

  const handleEnrichClick = (section?: string) => {
    setEnrichInitialSection(section || "identity");
    setEnrichDialogOpen(true);
  };

  if (loading || !caseData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading case details...</p>
      </div>
    );
  }

  const statusInfo = statusConfig[caseData.status as keyof typeof statusConfig] || {
    label: caseData.status,
    color: "bg-gray-100 text-gray-800"
  };

  const renderYesNo = (value: boolean | undefined | null) => {
    if (value === true) return <Badge className="bg-green-100 text-green-800"><CheckCircle className="h-3 w-3 mr-1" />Yes</Badge>;
    if (value === false) return <Badge variant="secondary">No</Badge>;
    return <Badge variant="outline">N/A</Badge>;
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-6xl mx-auto space-y-6">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/creditor/cases')}
          className="mb-2 -ml-2 text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to My Cases
        </Button>
        
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">
              Case #{caseData.case_number}
            </h1>
            <p className="text-muted-foreground mt-1">
              Submitted {new Date(caseData.submitted_at).toLocaleDateString()}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {canEdit && (
              <Button 
                variant="outline"
                onClick={() => setEditDialogOpen(true)}
              >
                <Pencil className="h-4 w-4 mr-2" />
                Edit Case
              </Button>
            )}
            {canWithdraw && (
              <Button 
                variant="outline" 
                className="text-destructive border-destructive hover:bg-destructive/10"
                onClick={() => setWithdrawDialogOpen(true)}
              >
                <XCircle className="h-4 w-4 mr-2" />
                Withdraw Case
              </Button>
            )}
            <Badge className={statusInfo.color}>{statusInfo.label}</Badge>
          </div>
        </div>

        {/* Rejection Banner for rejected cases */}
        {caseData.status === 'rejected' && (
          <RejectionBanner
            rejectionCategory={caseData.rejection_category || null}
            rejectionNotes={caseData.rejection_notes || null}
            rejectionDate={caseData.rejection_date || null}
            resubmissionCount={caseData.resubmission_count || 0}
            hasPendingResubmission={hasPendingResubmission}
            onRequestReReview={() => setReReviewDialogOpen(true)}
            onContactSupport={() => window.location.href = 'mailto:support@example.com'}
          />
        )}

        {/* Case Progress */}
        {financials && lastActivity && (
          <CaseProgress
            status={caseData.status}
            collectedAmount={Number(financials.total_collected || 0)}
            totalOwed={Number(financials.balance_total || 0)}
            activatedDate={caseData.submitted_at}
            lastActivityDate={lastActivity.performed_at}
            lastActivityDescription={lastActivity.description}
          />
        )}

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
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Judgment Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-sm text-muted-foreground">Amount</p>
                <p className="font-medium text-2xl">
                  ${(caseData.original_judgment_amount || 0).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2
                  })}
                </p>
              </div>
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
              {caseData.commission_rate_snapshot && (
                <div>
                  <p className="text-sm text-muted-foreground">Commission Rate</p>
                  <p className="font-medium">{caseData.commission_rate_snapshot}%</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Full Submitted Information with Enrichment */}
        <CreditorSubmittedInfoCard 
          caseData={caseData} 
          onEnrichClick={handleEnrichClick}
          canEnrich={canEnrichCase}
        />

        {/* Documents Section with Upload (Phase 7) */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Documents ({documents.length})</CardTitle>
              <Button
                size="sm"
                variant="outline"
                onClick={() => fileInputRef.current?.click()}
              >
                <Upload className="h-4 w-4 mr-2" />
                Upload Documents
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                accept=".pdf,.jpg,.jpeg,.png,.webp"
                className="hidden"
                onChange={handleFileSelect}
              />
            </div>
          </CardHeader>
          <CardContent>
            {/* Pending uploads */}
            {uploadedFiles.length > 0 && (
              <div className="mb-4 p-3 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-2">Files to upload:</p>
                <div className="space-y-2">
                  {uploadedFiles.map((file, index) => (
                    <div key={index} className="flex items-center justify-between text-sm">
                      <span>{file.name} ({(file.size / 1024).toFixed(1)} KB)</span>
                      <Button size="sm" variant="ghost" onClick={() => removeFile(index)}>
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ))}
                </div>
                <Button
                  size="sm"
                  className="mt-2"
                  onClick={handleUploadDocuments}
                  disabled={uploading}
                >
                  {uploading ? "Uploading..." : `Upload ${uploadedFiles.length} file(s)`}
                </Button>
              </div>
            )}

            {/* Existing documents */}
            {documents.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No documents uploaded yet</p>
            ) : (
              <div className="space-y-2">
                {documents.map((doc) => (
                  <div key={doc.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <FileText className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <p className="font-medium">{doc.file_name}</p>
                        <div className="flex items-center gap-2">
                          <p className="text-sm text-muted-foreground">
                            {new Date(doc.created_at).toLocaleDateString()}
                          </p>
                          {doc.signed_at && (
                            <Badge variant="default" className="text-xs">Signed</Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleViewDocument(doc)}
                      >
                        <Eye className="h-4 w-4 mr-2" />
                        View
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDownload(doc.file_path, doc.file_name)}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {caseData.notes && (
          <Card>
            <CardHeader>
              <CardTitle>Notes</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm">{caseData.notes}</p>
            </CardContent>
          </Card>
        )}

        <Separator className="my-8" />

        {/* Phase 5.1 Sections */}
        <div className="grid gap-6 lg:grid-cols-2 mb-8">
          <FinancialSummary caseId={caseId!} />
          <Card>
            <CardHeader>
              <CardTitle>Activity Timeline</CardTitle>
              <p className="text-sm text-muted-foreground">Recent case updates</p>
            </CardHeader>
            <CardContent>
              <CaseActivityTimeline caseId={caseId!} />
            </CardContent>
          </Card>
        </div>

        <EnforcementStatusCards caseId={caseId!} />

        <Separator className="my-8" />

        {caseData && (
          <DebtorIntelligenceSummary 
            caseInfo={caseData}
            profileData={(caseData as any).debtor_profiles?.[0]}
          />
        )}

        <Separator className="my-8" />

        <CostsAdvancedLedger caseId={caseId!} />

        <Separator className="my-8" />

        {/* Submit Additional Information (for active cases) */}
        {canSubmitSupplement && (
          <SubmitSupplementForm 
            caseId={caseId!} 
            onSubmit={() => setSupplementRefresh(prev => prev + 1)} 
          />
        )}

        {/* Supplement History */}
        <SupplementHistory caseId={caseId!} refreshTrigger={supplementRefresh} />

        <CaseComments caseId={caseId!} isStaff={false} />
      </div>

      {/* Edit Case Dialog */}
      {canEdit && (
        <EditCaseDialog
          open={editDialogOpen}
          onOpenChange={setEditDialogOpen}
          caseData={caseData}
          onSave={fetchCaseData}
        />
      )}

      {/* Withdraw Dialog */}
      <WithdrawCaseDialog
        open={withdrawDialogOpen}
        onOpenChange={setWithdrawDialogOpen}
        caseId={caseId!}
        caseNumber={caseData.case_number}
        onWithdrawSuccess={() => navigate('/creditor/cases')}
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

      {/* Enrich Case Dialog */}
      {canEnrichCase && (
        <EnrichCaseDialog
          open={enrichDialogOpen}
          onOpenChange={setEnrichDialogOpen}
          caseData={caseData}
          onSave={fetchCaseData}
          initialSection={enrichInitialSection}
        />
      )}

      {/* Request Re-Review Dialog for rejected cases */}
      {caseData.status === 'rejected' && (
        <RequestReReviewDialog
          open={reReviewDialogOpen}
          onOpenChange={setReReviewDialogOpen}
          caseId={caseData.id}
          caseNumber={caseData.case_number}
          rejectionCategory={caseData.rejection_category || null}
          rejectionNotes={caseData.rejection_notes || null}
          resubmissionCount={caseData.resubmission_count || 0}
          onSuccess={fetchCaseData}
        />
      )}
    </DashboardLayout>
  );
}
