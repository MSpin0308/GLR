import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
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
import { FileText, Loader2, CheckCircle, Eye, Send, AlertCircle } from "lucide-react";
import DocumentViewer from "@/components/DocumentViewer";

interface CaseWithContract {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
  organization: {
    name: string;
    contact_email: string;
  };
  creditor_id: string;
  has_acknowledgment: boolean;
  acknowledgment_id: string | null;
}

export default function AcknowledgmentReview() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [cases, setCases] = useState<CaseWithContract[]>([]);
  const [generating, setGenerating] = useState<string | null>(null);
  const [sending, setSending] = useState<string | null>(null);
  const [previewCase, setPreviewCase] = useState<CaseWithContract | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    fetchSignedContracts();
  }, []);

  const fetchSignedContracts = async () => {
    try {
      setLoading(true);

      // Get all cases with status contract_signed (contract done, need acknowledgment)
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          status,
          creditor_id,
          organizations!cases_organization_id_fkey(name, contact_email)
        `)
        .eq("status", "contract_signed")
        .order("submitted_at", { ascending: false });

      if (casesError) throw casesError;

      // For each case, check if acknowledgment exists
      const casesWithDocs = await Promise.all(
        (casesData || []).map(async (c) => {
          const { data: ackDoc } = await supabase
            .from("documents")
            .select("id")
            .eq("case_id", c.id)
            .eq("document_type", "acknowledgment_of_assignment")
            .maybeSingle();

          return {
            ...c,
            organization: c.organizations,
            has_acknowledgment: !!ackDoc,
            acknowledgment_id: ackDoc?.id || null,
          };
        })
      );

      setCases(casesWithDocs);
    } catch (error: any) {
      console.error("Error fetching cases:", error);
      toast.error("Failed to load cases");
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateAcknowledgment = async (caseItem: CaseWithContract) => {
    setGenerating(caseItem.id);
    try {
      // Get acknowledgment template
      const { data: template, error: templateError } = await supabase
        .from("document_templates")
        .select("id")
        .eq("document_type", "acknowledgment_of_assignment")
        .eq("is_active", true)
        .single();

      if (templateError || !template) {
        throw new Error("No acknowledgment template found");
      }

      // Generate the acknowledgment document
      const { data, error } = await supabase.functions.invoke("generate-document", {
        body: {
          template_id: template.id,
          case_id: caseItem.id,
          document_type: "acknowledgment_of_assignment",
        },
      });

      if (error) throw error;

      toast.success("Acknowledgment generated successfully");
      await fetchSignedContracts();
    } catch (error: any) {
      console.error("Error generating acknowledgment:", error);
      toast.error(error.message || "Failed to generate acknowledgment");
    } finally {
      setGenerating(null);
    }
  };

  const handlePreview = async (caseItem: CaseWithContract) => {
    if (!caseItem.acknowledgment_id) return;

    try {
      const { data: docData, error: docError } = await supabase
        .from("documents")
        .select("file_path")
        .eq("id", caseItem.acknowledgment_id)
        .single();

      if (docError) throw docError;

      const { data: urlData, error: urlError } = await supabase.storage
        .from("documents")
        .createSignedUrl(docData.file_path, 3600);

      if (urlError) throw urlError;

      setPreviewCase(caseItem);
      setPreviewUrl(urlData.signedUrl);
    } catch (error: any) {
      console.error("Error loading preview:", error);
      toast.error("Failed to load document preview");
    }
  };

  const handleSendToClient = async (caseItem: CaseWithContract) => {
    setSending(caseItem.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update case status to awaiting_notarization
      const { error: updateError } = await supabase
        .from("cases")
        .update({ status: "awaiting_notarization" })
        .eq("id", caseItem.id);

      if (updateError) throw updateError;

      // Send notification to client
      await supabase.functions.invoke("send-notification", {
        body: {
          user_id: caseItem.creditor_id,
          event_type: "acknowledgment_ready",
          subject: "Acknowledgment Ready for Notarization",
          body: `<p>Your Acknowledgment of Assignment for case #${caseItem.case_number} is ready.</p><p>Please download, get it notarized, and upload or mail it back to us.</p>`,
          recipient_email: caseItem.organization?.contact_email || "",
          metadata: { case_id: caseItem.id },
        },
      });

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseItem.id,
        activity_type: "acknowledgment_sent",
        description: "Acknowledgment of Assignment sent to client for notarization",
        performed_by: user.id,
      });

      toast.success("Acknowledgment sent to client for notarization");
      await fetchSignedContracts();
    } catch (error: any) {
      console.error("Error sending acknowledgment:", error);
      toast.error(error.message || "Failed to send acknowledgment");
    } finally {
      setSending(null);
    }
  };

  const handleGenerateAndSendAll = async (caseItem: CaseWithContract) => {
    // First generate if not exists
    if (!caseItem.has_acknowledgment) {
      await handleGenerateAcknowledgment(caseItem);
      // Refetch to get the new acknowledgment_id
      await fetchSignedContracts();
    }
    // Then send
    await handleSendToClient(caseItem);
  };

  if (loading) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Acknowledgment Review</h1>
          <p className="text-muted-foreground">
            Generate and send acknowledgments for cases with signed contracts
          </p>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Awaiting Acknowledgment</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cases.filter(c => !c.has_acknowledgment).length}</div>
              <p className="text-xs text-muted-foreground">Need to generate</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Ready to Send</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cases.filter(c => c.has_acknowledgment).length}</div>
              <p className="text-xs text-muted-foreground">Generated, pending send</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium">Total Pending</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cases.length}</div>
              <p className="text-xs text-muted-foreground">Cases with signed contracts</p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Cases with Signed Contracts</CardTitle>
            <CardDescription>
              These cases have signed contracts and need acknowledgments generated and sent for notarization
            </CardDescription>
          </CardHeader>
          <CardContent>
            {cases.length === 0 ? (
              <div className="text-center py-8">
                <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                <p className="text-muted-foreground">No cases awaiting acknowledgment processing</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case Number</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cases.map((caseItem) => (
                    <TableRow key={caseItem.id}>
                      <TableCell className="font-mono">{caseItem.case_number}</TableCell>
                      <TableCell>{caseItem.organization?.name || "Unknown"}</TableCell>
                      <TableCell>{caseItem.debtor_name}</TableCell>
                      <TableCell>${caseItem.original_judgment_amount.toLocaleString()}</TableCell>
                      <TableCell>
                        {caseItem.has_acknowledgment ? (
                          <Badge variant="default">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Generated
                          </Badge>
                        ) : (
                          <Badge variant="secondary">
                            <AlertCircle className="h-3 w-3 mr-1" />
                            Needs Generation
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        {!caseItem.has_acknowledgment ? (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleGenerateAcknowledgment(caseItem)}
                              disabled={generating === caseItem.id}
                            >
                              {generating === caseItem.id ? (
                                <><Loader2 className="h-3 w-3 mr-2 animate-spin" />Generating...</>
                              ) : (
                                <><FileText className="h-3 w-3 mr-2" />Generate</>
                              )}
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleGenerateAndSendAll(caseItem)}
                              disabled={generating === caseItem.id || sending === caseItem.id}
                            >
                              {(generating === caseItem.id || sending === caseItem.id) ? (
                                <><Loader2 className="h-3 w-3 mr-2 animate-spin" />Processing...</>
                              ) : (
                                <><Send className="h-3 w-3 mr-2" />Generate & Send</>
                              )}
                            </Button>
                          </>
                        ) : (
                          <>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handlePreview(caseItem)}
                            >
                              <Eye className="h-3 w-3 mr-2" />
                              Preview
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => handleSendToClient(caseItem)}
                              disabled={sending === caseItem.id}
                            >
                              {sending === caseItem.id ? (
                                <><Loader2 className="h-3 w-3 mr-2 animate-spin" />Sending...</>
                              ) : (
                                <><Send className="h-3 w-3 mr-2" />Send to Client</>
                              )}
                            </Button>
                          </>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Preview Dialog */}
        <Dialog open={!!previewCase} onOpenChange={() => {
          setPreviewCase(null);
          setPreviewUrl(null);
        }}>
          <DialogContent className="max-w-4xl max-h-[80vh]">
            <DialogHeader>
              <DialogTitle>Preview Acknowledgment</DialogTitle>
              <DialogDescription>
                Case #{previewCase?.case_number} - {previewCase?.debtor_name}
              </DialogDescription>
            </DialogHeader>
            {previewUrl && (
              <div className="overflow-auto max-h-[60vh]">
                <DocumentViewer
                  fileName="Acknowledgment of Assignment"
                  fileUrl={previewUrl}
                  fileType="docx"
                />
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setPreviewCase(null);
                setPreviewUrl(null);
              }}>
                Close
              </Button>
              {previewCase && (
                <Button onClick={() => {
                  handleSendToClient(previewCase);
                  setPreviewCase(null);
                  setPreviewUrl(null);
                }}>
                  <Send className="h-4 w-4 mr-2" />
                  Send to Client
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}