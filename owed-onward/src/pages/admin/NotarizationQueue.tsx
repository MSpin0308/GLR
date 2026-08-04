import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { FileText, CheckCircle, Clock, AlertCircle, Upload, Mail, Eye, Loader2 } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import DocumentViewer from "@/components/DocumentViewer";

// Helper to determine file type from file name
const getFileTypeFromName = (fileName: string): 'pdf' | 'docx' | 'image' | 'unknown' => {
  const ext = fileName.toLowerCase().split('.').pop();
  if (ext === 'pdf') return 'pdf';
  if (ext === 'docx' || ext === 'doc') return 'docx';
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext || '')) return 'image';
  return 'unknown';
};

interface NotarizationCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
  organization: {
    name: string;
  };
  acknowledgment_document: {
    id: string;
    file_name: string;
    file_path: string;
    notarization_method: string | null;
    notary_status: string;
  } | null;
  uploaded_notarized_doc: {
    id: string;
    file_name: string;
    file_path: string;
  } | null;
}

export default function NotarizationQueue() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [uploadedCases, setUploadedCases] = useState<NotarizationCase[]>([]);
  const [mailedCases, setMailedCases] = useState<NotarizationCase[]>([]);
  const [selectedCase, setSelectedCase] = useState<NotarizationCase | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const [showMailReceivedDialog, setShowMailReceivedDialog] = useState(false);
  const [notaryName, setNotaryName] = useState("");
  const [notaryCommission, setNotaryCommission] = useState("");
  const [notaryExpiration, setNotaryExpiration] = useState("");
  const [notaryCounty, setNotaryCounty] = useState("");
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchNotarizationCases();
  }, []);

  const fetchNotarizationCases = async () => {
    try {
      // Fetch cases with notarization_uploaded status
      const { data: uploadedData, error: uploadedError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          status,
          organizations!cases_organization_id_fkey(name)
        `)
        .eq("status", "notarization_uploaded")
        .order("updated_at", { ascending: false });

      if (uploadedError) throw uploadedError;

      // Fetch cases awaiting mailed notarization
      const { data: mailedData, error: mailedError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          status,
          organizations!cases_organization_id_fkey(name)
        `)
        .eq("status", "awaiting_mailed_notarization")
        .order("updated_at", { ascending: false });

      if (mailedError) throw mailedError;

      // Enrich with document info
      const enrichCases = async (cases: any[]): Promise<NotarizationCase[]> => {
        const enrichedPromises = cases.map(async (c) => {
          // Get acknowledgment document
          const { data: ackDoc } = await supabase
            .from("documents")
            .select("id, file_name, file_path, notarization_method, notary_status")
            .eq("case_id", c.id)
            .eq("document_type", "acknowledgment_of_assignment")
            .maybeSingle();

          // Skip if acknowledgment is already verified (completed)
          if (ackDoc?.notary_status === 'completed') {
            return null;
          }

          // Get uploaded notarized document (if any)
          const { data: uploadedDoc } = await supabase
            .from("documents")
            .select("id, file_name, file_path")
            .eq("case_id", c.id)
            .eq("document_type", "client_upload")
            .order("created_at", { ascending: false })
            .limit(1)
            .maybeSingle();

          return {
            ...c,
            organization: c.organizations,
            acknowledgment_document: ackDoc,
            uploaded_notarized_doc: uploadedDoc,
          };
        });

        const results = await Promise.all(enrichedPromises);
        return results.filter((c): c is NotarizationCase => c !== null);
      };

      const enrichedUploaded = await enrichCases(uploadedData || []);
      const enrichedMailed = await enrichCases(mailedData || []);

      setUploadedCases(enrichedUploaded);
      setMailedCases(enrichedMailed);
    } catch (error: any) {
      console.error("Error fetching cases:", error);
      toast.error("Failed to load notarization queue");
    } finally {
      setLoading(false);
    }
  };

  const handlePreviewUploaded = async (caseItem: NotarizationCase) => {
    if (!caseItem.uploaded_notarized_doc) return;

    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .createSignedUrl(caseItem.uploaded_notarized_doc.file_path, 3600);

      if (error) throw error;

      setSelectedCase(caseItem);
      setPreviewUrl(data.signedUrl);
    } catch (error: any) {
      console.error("Error loading preview:", error);
      toast.error("Failed to load document");
    }
  };

  const handleVerifyNotarization = async () => {
    if (!selectedCase || !notaryName.trim()) {
      toast.error("Please enter notary information");
      return;
    }

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update acknowledgment document with notary info - use case_id to be reliable
      const { error: updateError } = await supabase
        .from("documents")
        .update({
          notary_status: "completed",
          notary_meta: {
            notary_name: notaryName,
            notary_commission: notaryCommission,
            notary_expiration: notaryExpiration,
            notary_county: notaryCounty,
            verified_at: new Date().toISOString(),
            verified_by: user.id,
            notes: notes,
          },
        })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "acknowledgment_of_assignment");

      if (updateError) {
        console.error("Error updating document:", updateError);
        throw new Error("Failed to update notarization status");
      }

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "notarization_verified",
        description: `Notarization verified by admin. Notary: ${notaryName}`,
        performed_by: user.id,
      });

      toast.success("Notarization verified! Case ready for activation.");
      resetForm();
      fetchNotarizationCases();
    } catch (error: any) {
      console.error("Error verifying notarization:", error);
      toast.error("Failed to verify notarization");
    } finally {
      setProcessing(false);
    }
  };

  const handleMarkMailReceived = async () => {
    if (!selectedCase || !notaryName.trim()) {
      toast.error("Please enter notary information");
      return;
    }

    setProcessing(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update acknowledgment document - use case_id to be reliable
      const { error: updateError } = await supabase
        .from("documents")
        .update({
          notary_status: "completed",
          notary_meta: {
            notary_name: notaryName,
            notary_commission: notaryCommission,
            notary_expiration: notaryExpiration,
            notary_county: notaryCounty,
            received_via: "mail",
            received_at: new Date().toISOString(),
            received_by: user.id,
            notes: notes,
          },
        })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "acknowledgment_of_assignment");

      if (updateError) {
        console.error("Error updating document:", updateError);
        throw new Error("Failed to update notarization status");
      }

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "mailed_notarization_received",
        description: `Mailed notarized documents received. Notary: ${notaryName}`,
        performed_by: user.id,
      });

      toast.success("Mailed documents marked as received! Case ready for activation.");
      resetForm();
      fetchNotarizationCases();
    } catch (error: any) {
      console.error("Error marking received:", error);
      toast.error("Failed to mark as received");
    } finally {
      setProcessing(false);
    }
  };

  const resetForm = () => {
    setSelectedCase(null);
    setPreviewUrl(null);
    setShowVerifyDialog(false);
    setShowMailReceivedDialog(false);
    setNotaryName("");
    setNotaryCommission("");
    setNotaryExpiration("");
    setNotaryCounty("");
    setNotes("");
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Notarization Queue</h1>
          <p className="text-muted-foreground">
            Review and verify uploaded or mailed notarized documents
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Upload className="h-4 w-4" />
                Uploaded Documents
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{uploadedCases.length}</div>
              <p className="text-xs text-muted-foreground">Ready for verification</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Awaiting Mail
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{mailedCases.length}</div>
              <p className="text-xs text-muted-foreground">Documents being mailed</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Total Pending
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{uploadedCases.length + mailedCases.length}</div>
              <p className="text-xs text-muted-foreground">All notarization items</p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="uploaded" className="space-y-4">
          <TabsList>
            <TabsTrigger value="uploaded">
              <Upload className="h-4 w-4 mr-2" />
              Uploaded ({uploadedCases.length})
            </TabsTrigger>
            <TabsTrigger value="mailed">
              <Mail className="h-4 w-4 mr-2" />
              Awaiting Mail ({mailedCases.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="uploaded">
            <Card>
              <CardHeader>
                <CardTitle>Uploaded Notarized Documents</CardTitle>
                <CardDescription>
                  Review and verify documents uploaded by clients
                </CardDescription>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                  </div>
                ) : uploadedCases.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                    <p className="text-muted-foreground">No uploaded documents to review</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case #</TableHead>
                        <TableHead>Organization</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Uploaded File</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {uploadedCases.map((caseItem) => (
                        <TableRow key={caseItem.id}>
                          <TableCell className="font-mono">{caseItem.case_number}</TableCell>
                          <TableCell>{caseItem.organization?.name || "Unknown"}</TableCell>
                          <TableCell>{caseItem.debtor_name}</TableCell>
                          <TableCell>${caseItem.original_judgment_amount.toLocaleString()}</TableCell>
                          <TableCell>
                            {caseItem.uploaded_notarized_doc ? (
                              <Badge variant="outline">
                                <FileText className="h-3 w-3 mr-1" />
                                {caseItem.uploaded_notarized_doc.file_name.substring(0, 20)}...
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground">-</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right space-x-2">
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePreviewUploaded(caseItem)}
                              disabled={!caseItem.uploaded_notarized_doc}
                            >
                              <Eye className="h-3 w-3 mr-1" />
                              View
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedCase(caseItem);
                                setShowVerifyDialog(true);
                              }}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Verify
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="mailed">
            <Card>
              <CardHeader>
                <CardTitle>Awaiting Mailed Documents</CardTitle>
                <CardDescription>
                  Cases where clients are mailing notarized documents
                </CardDescription>
              </CardHeader>
              <CardContent>
                {mailedCases.length === 0 ? (
                  <div className="text-center py-8">
                    <Mail className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                    <p className="text-muted-foreground">No documents awaiting mail delivery</p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case #</TableHead>
                        <TableHead>Organization</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {mailedCases.map((caseItem) => (
                        <TableRow key={caseItem.id}>
                          <TableCell className="font-mono">{caseItem.case_number}</TableCell>
                          <TableCell>{caseItem.organization?.name || "Unknown"}</TableCell>
                          <TableCell>{caseItem.debtor_name}</TableCell>
                          <TableCell>${caseItem.original_judgment_amount.toLocaleString()}</TableCell>
                          <TableCell>
                            <Badge variant="secondary">
                              <Clock className="h-3 w-3 mr-1" />
                              Awaiting Mail
                            </Badge>
                          </TableCell>
                          <TableCell className="text-right">
                            <Button
                              size="sm"
                              onClick={() => {
                                setSelectedCase(caseItem);
                                setShowMailReceivedDialog(true);
                              }}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Mark Received
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Preview Dialog */}
        <Dialog open={!!previewUrl} onOpenChange={() => { setPreviewUrl(null); setSelectedCase(null); }}>
          <DialogContent className="max-w-4xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Review Uploaded Document</DialogTitle>
              <DialogDescription>
                Case #{selectedCase?.case_number} - {selectedCase?.debtor_name}
              </DialogDescription>
            </DialogHeader>
            {previewUrl && selectedCase?.uploaded_notarized_doc && (
              <div className="overflow-auto max-h-[60vh]">
                <DocumentViewer
                  fileName={selectedCase.uploaded_notarized_doc.file_name}
                  fileUrl={previewUrl}
                  fileType={getFileTypeFromName(selectedCase.uploaded_notarized_doc.file_name)}
                />
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => { setPreviewUrl(null); setSelectedCase(null); }}>
                Close
              </Button>
              <Button onClick={() => {
                setPreviewUrl(null);
                setShowVerifyDialog(true);
              }}>
                <CheckCircle className="h-4 w-4 mr-2" />
                Verify Notarization
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Verify Dialog */}
        <Dialog open={showVerifyDialog} onOpenChange={(open) => !open && resetForm()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Verify Notarization</DialogTitle>
              <DialogDescription>
                Enter notary information for case #{selectedCase?.case_number}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Notary Name *</Label>
                  <Input
                    value={notaryName}
                    onChange={(e) => setNotaryName(e.target.value)}
                    placeholder="Full name"
                  />
                </div>
                <div>
                  <Label>Commission #</Label>
                  <Input
                    value={notaryCommission}
                    onChange={(e) => setNotaryCommission(e.target.value)}
                    placeholder="Commission number"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Commission Expiration</Label>
                  <Input
                    type="date"
                    value={notaryExpiration}
                    onChange={(e) => setNotaryExpiration(e.target.value)}
                  />
                </div>
                <div>
                  <Label>County</Label>
                  <Input
                    value={notaryCounty}
                    onChange={(e) => setNotaryCounty(e.target.value)}
                    placeholder="County"
                  />
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={resetForm} disabled={processing}>
                Cancel
              </Button>
              <Button onClick={handleVerifyNotarization} disabled={processing || !notaryName.trim()}>
                {processing ? "Verifying..." : "Verify & Approve"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Mail Received Dialog */}
        <Dialog open={showMailReceivedDialog} onOpenChange={(open) => !open && resetForm()}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mark Documents Received</DialogTitle>
              <DialogDescription>
                Enter notary information from the mailed documents for case #{selectedCase?.case_number}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Notary Name *</Label>
                  <Input
                    value={notaryName}
                    onChange={(e) => setNotaryName(e.target.value)}
                    placeholder="Full name"
                  />
                </div>
                <div>
                  <Label>Commission #</Label>
                  <Input
                    value={notaryCommission}
                    onChange={(e) => setNotaryCommission(e.target.value)}
                    placeholder="Commission number"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Commission Expiration</Label>
                  <Input
                    type="date"
                    value={notaryExpiration}
                    onChange={(e) => setNotaryExpiration(e.target.value)}
                  />
                </div>
                <div>
                  <Label>County</Label>
                  <Input
                    value={notaryCounty}
                    onChange={(e) => setNotaryCounty(e.target.value)}
                    placeholder="County"
                  />
                </div>
              </div>
              <div>
                <Label>Notes</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any additional notes about received documents..."
                  rows={2}
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={resetForm} disabled={processing}>
                Cancel
              </Button>
              <Button onClick={handleMarkMailReceived} disabled={processing || !notaryName.trim()}>
                {processing ? "Processing..." : "Mark Received & Approve"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}