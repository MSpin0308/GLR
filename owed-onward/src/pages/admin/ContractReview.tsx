import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { FileText, Send, CheckCircle, Eye, Shield } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import DocumentViewer from "@/components/DocumentViewer";

interface Contract {
  id: string;
  case_id: string;
  file_name: string;
  file_path: string;
  created_at: string;
  merge_data: any;
  template_id: string;
  requires_notary: boolean;
  document_type: string;
  mime_type: string | null;
  case: {
    case_number: string;
    debtor_name: string;
    original_judgment_amount: number;
    assignment_type: string;
    status: string;
    batch_id: string | null;
    creditor: {
      full_name: string;
      email: string;
    };
  };
}

interface BatchGroup {
  batch_id: string | null;
  contracts: Contract[];
}

export default function ContractReview() {
  const navigate = useNavigate();
  const [contracts, setContracts] = useState<Contract[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContract, setSelectedContract] = useState<Contract | null>(null);
  const [previewContract, setPreviewContract] = useState<Contract | null>(null);
  const [sendingContract, setSendingContract] = useState(false);
  const [documentUrl, setDocumentUrl] = useState<string>('');
  const [loadingPreview, setLoadingPreview] = useState(false);

  useEffect(() => {
    fetchContracts();
  }, []);

  useEffect(() => {
    if (previewContract) {
      loadDocumentUrl(previewContract.file_path);
    }
  }, [previewContract]);

  const loadDocumentUrl = async (filePath: string) => {
    setLoadingPreview(true);
    try {
      console.log('Loading document from storage:', filePath);
      
      // Check if file exists first
      const { data: fileData, error: existsError } = await supabase.storage
        .from('documents')
        .list(filePath.substring(0, filePath.lastIndexOf('/')), {
          search: filePath.substring(filePath.lastIndexOf('/') + 1)
        });
      
      if (existsError || !fileData || fileData.length === 0) {
        console.error('File does not exist in storage:', filePath);
        toast.error('Document file not found in storage. Please regenerate the contract.');
        setLoadingPreview(false);
        return;
      }
      
      const { data, error } = await supabase.storage
        .from('documents')
        .createSignedUrl(filePath, 3600);
      
      if (error) {
        console.error('Storage error:', error);
        toast.error('Failed to create document preview link');
        return;
      }
      
      if (data?.signedUrl) {
        console.log('Document URL loaded successfully');
        setDocumentUrl(data.signedUrl);
      } else {
        console.error('No signed URL returned');
        toast.error('Unable to generate preview link');
      }
    } catch (error) {
      console.error('Error loading document URL:', error);
      toast.error('Failed to load document preview');
    } finally {
      setLoadingPreview(false);
    }
  };

  const fetchContracts = async () => {
    try {
      const { data, error } = await supabase
        .from("documents")
        .select(`
          id,
          case_id,
          file_name,
          file_path,
          created_at,
          merge_data,
          template_id,
          requires_notary,
          document_type,
          mime_type,
          case:cases!documents_case_id_fkey(
            case_number,
            debtor_name,
            original_judgment_amount,
            assignment_type,
            status,
            batch_id,
            creditor:profiles!cases_creditor_id_fkey(
              full_name,
              email
            )
          )
        `)
        .in('document_type', ['assignment_of_judgment', 'acknowledgment_of_assignment'])
        .is('signed_at', null)
        .order('created_at', { ascending: false });

      // Filter to only show contracts where case is in contract_review status (awaiting admin approval)
      const pendingReviewContracts = (data || []).filter(
        (doc: any) => doc.case?.status === 'contract_review'
      );

      if (error) throw error;
      
      // Filter out test documents that don't have real files in storage
      const validContracts = pendingReviewContracts.filter(
        (doc: any) => !doc.file_path?.startsWith('generated/test/')
      );
      
      setContracts(validContracts);
    } catch (error: any) {
      console.error("Error fetching contracts:", error);
      toast.error("Failed to load contracts");
    } finally {
      setLoading(false);
    }
  };

  const handleApproveAndSend = async (contract: Contract) => {
    setSendingContract(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get all documents for this case (both assignment and acknowledgment)
      const { data: allDocs } = await supabase
        .from('documents')
        .select('id, file_name, document_type, requires_notary')
        .eq('case_id', contract.case_id)
        .in('document_type', ['assignment_of_judgment', 'acknowledgment_of_assignment']);

      // Get creditor info
      const { data: caseData } = await supabase
        .from('cases')
        .select('creditor_id, status')
        .eq('id', contract.case_id)
        .single();

      if (!caseData) throw new Error("Case not found");

      // Update case status to contract_pending
      const { error: updateError } = await supabase
        .from('cases')
        .update({ status: 'contract_pending' })
        .eq('id', contract.case_id);

      if (updateError) throw updateError;

      // Create notification for creditor
      const docList = allDocs?.map(d => `• ${d.document_type.replace(/_/g, ' ')}`).join('\n') || '';
      const notaryRequired = allDocs?.some(d => d.requires_notary);

      const { error: notifError } = await supabase
        .from('notifications')
        .insert({
          user_id: caseData.creditor_id,
          event_type: 'contract_ready',
          subject: `Contract Documents Ready for Signature - Case ${contract.case.case_number}`,
          body: `Your contract documents for case ${contract.case.case_number} (${contract.case.debtor_name}) are ready for review and signature.\n\nDocuments to sign:\n${docList}\n\n${notaryRequired ? 'NOTE: These documents require notarization. Please have valid identification ready.\n\n' : ''}Please log in to review and sign all documents.\n\nSign now: ${window.location.origin}/creditor/contracts/sign?case_id=${contract.case_id}`,
          channel: 'email',
          recipient_email: contract.case.creditor?.email || "",
          status: 'pending',
          metadata: {
            case_id: contract.case_id,
            case_number: contract.case.case_number,
            document_count: allDocs?.length || 0,
            requires_notary: notaryRequired,
            sign_url: `${window.location.origin}/creditor/contracts/sign?case_id=${contract.case_id}`
          }
        });

      if (notifError) throw notifError;

      toast.success(`Contract approved and sent to ${contract.case.creditor?.full_name || "Unknown"}`);
      setSelectedContract(null);
      fetchContracts(); // Refresh list
    } catch (error: any) {
      console.error("Error approving contract:", error);
      toast.error(error.message || "Failed to approve and send contract");
    } finally {
      setSendingContract(false);
    }
  };

  // Group contracts by batch
  const groupedContracts: BatchGroup[] = contracts.reduce((acc, contract) => {
    const batchId = contract.case.batch_id;
    const existingGroup = acc.find(g => g.batch_id === batchId);
    
    if (existingGroup) {
      existingGroup.contracts.push(contract);
    } else {
      acc.push({ batch_id: batchId, contracts: [contract] });
    }
    
    return acc;
  }, [] as BatchGroup[]);

  const getFileType = (contract: Contract): 'pdf' | 'docx' | 'unknown' => {
    if (contract.mime_type?.includes('pdf')) return 'pdf';
    if (contract.file_path?.endsWith('.docx')) return 'docx';
    return 'unknown';
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Contract Review & Approval</CardTitle>
          <CardDescription>
            Review generated contracts and send to creditors for signature
          </CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">Loading contracts...</div>
          ) : contracts.length === 0 ? (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">No pending contracts for review</p>
            </div>
          ) : (
            <div className="space-y-6">
              {groupedContracts.map((group, idx) => (
                <div key={idx} className={group.batch_id ? 'border-2 border-primary/20 rounded-lg p-4' : ''}>
                  {group.batch_id && (
                    <div className="mb-4">
                      <Badge variant="outline" className="text-sm">
                        Batch Submission ({group.contracts.length} cases)
                      </Badge>
                    </div>
                  )}
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case #</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Creditor</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Notary</TableHead>
                        <TableHead>Generated</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {group.contracts.map((contract) => (
                        <TableRow key={contract.id}>
                          <TableCell className="font-mono text-sm">
                            {contract.case.case_number}
                          </TableCell>
                          <TableCell>{contract.case.debtor_name}</TableCell>
                          <TableCell>{contract.case.creditor?.full_name || "Unknown"}</TableCell>
                          <TableCell>
                            ${contract.case.original_judgment_amount.toFixed(2)}
                          </TableCell>
                          <TableCell>
                            <Badge variant={contract.case.assignment_type === 'contingency' ? 'default' : 'secondary'}>
                              {contract.case.assignment_type}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {contract.requires_notary && (
                              <Shield className="h-4 w-4 text-amber-600" />
                            )}
                          </TableCell>
                          <TableCell>
                            {new Date(contract.created_at).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={() => setPreviewContract(contract)}
                              >
                                <Eye className="h-4 w-4 mr-1" />
                                Preview
                              </Button>
                              <Button
                                size="sm"
                                onClick={() => setSelectedContract(contract)}
                              >
                                <Send className="h-4 w-4 mr-1" />
                                Approve & Send
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Preview Contract Dialog */}
      <Dialog open={!!previewContract} onOpenChange={() => {
        setPreviewContract(null);
        setDocumentUrl('');
      }}>
        <DialogContent className="max-w-5xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Contract Preview</DialogTitle>
            <DialogDescription>
              Case {previewContract?.case.case_number} - {previewContract?.file_name}
            </DialogDescription>
          </DialogHeader>
          {loadingPreview ? (
            <div className="flex items-center justify-center py-12">
              <div className="text-center space-y-4">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
                <p className="text-muted-foreground">Loading document preview...</p>
              </div>
            </div>
          ) : documentUrl && previewContract ? (
            <DocumentViewer
              fileUrl={documentUrl}
              fileName={previewContract.file_name}
              fileType={getFileType(previewContract)}
            />
          ) : (
            <div className="py-12 text-center text-muted-foreground">
              <p>Unable to load document preview</p>
              <p className="text-sm mt-2">File: {previewContract?.file_name}</p>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setPreviewContract(null);
              setDocumentUrl('');
            }}>
              Close
            </Button>
            <Button onClick={() => {
              setPreviewContract(null);
              setSelectedContract(previewContract);
              setDocumentUrl('');
            }}>
              <Send className="h-4 w-4 mr-2" />
              Approve & Send
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Approve & Send Dialog */}
      <Dialog open={!!selectedContract && !previewContract} onOpenChange={() => setSelectedContract(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Approve & Send Contract</DialogTitle>
            <DialogDescription>
              Send contract documents to creditor for signature
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="bg-muted p-4 rounded">
              <div className="text-sm space-y-2">
                <p><strong>Case:</strong> {selectedContract?.case.case_number}</p>
                <p><strong>Creditor:</strong> {selectedContract?.case.creditor?.full_name || "Unknown"}</p>
                <p><strong>Email:</strong> {selectedContract?.case.creditor?.email || ""}</p>
                <p><strong>Debtor:</strong> {selectedContract?.case.debtor_name}</p>
                <p><strong>Amount:</strong> ${selectedContract?.case.original_judgment_amount.toFixed(2)}</p>
                <p><strong>Type:</strong> {selectedContract?.case.assignment_type}</p>
                {selectedContract?.requires_notary && (
                  <div className="flex items-center gap-2 text-amber-700 mt-2">
                    <Shield className="h-4 w-4" />
                    <span className="font-medium">Requires Notarization</span>
                  </div>
                )}
              </div>
            </div>
            <div className="bg-blue-50 border border-blue-200 p-3 rounded text-sm">
              <p className="text-blue-900">
                This will update the case status to "Contract Pending" and send an email notification to the creditor with a secure link to review and sign all contract documents.
              </p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedContract(null)} disabled={sendingContract}>
              Cancel
            </Button>
            <Button onClick={() => handleApproveAndSend(selectedContract!)} disabled={sendingContract}>
              <CheckCircle className="h-4 w-4 mr-2" />
              {sendingContract ? "Processing..." : "Approve & Send"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
