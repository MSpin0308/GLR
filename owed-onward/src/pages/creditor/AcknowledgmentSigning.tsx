import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { 
  Download, 
  Upload, 
  Mail, 
  FileText, 
  CheckCircle, 
  Clock, 
  Loader2,
  AlertTriangle,
  Building
} from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface AcknowledgmentDocument {
  id: string;
  case_id: string;
  file_name: string;
  file_path: string;
  notarization_method: string | null;
  notary_status: string;
  case: {
    case_number: string;
    debtor_name: string;
    original_judgment_amount: number;
  };
}

// Placeholder mailing address - can be updated in system settings later
const MAILING_ADDRESS = {
  name: "Judgment Recovery Solutions",
  line1: "123 Main Street, Suite 400",
  line2: "Detroit, MI 48226",
};

export default function AcknowledgmentSigning() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [acknowledgments, setAcknowledgments] = useState<AcknowledgmentDocument[]>([]);
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [selectedFiles, setSelectedFiles] = useState<Record<string, File>>({});
  const [showMailDialog, setShowMailDialog] = useState(false);
  const [selectedAck, setSelectedAck] = useState<AcknowledgmentDocument | null>(null);
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchAcknowledgments();
  }, []);

  const fetchAcknowledgments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get cases in awaiting_notarization status for this creditor
      const { data: cases, error: casesError } = await supabase
        .from("cases")
        .select("id, case_number, debtor_name, original_judgment_amount")
        .eq("creditor_id", user.id)
        .eq("status", "awaiting_notarization");

      if (casesError) throw casesError;

      if (!cases || cases.length === 0) {
        setAcknowledgments([]);
        setLoading(false);
        return;
      }

      const caseIds = cases.map(c => c.id);

      // Get acknowledgment documents for these cases
      const { data: docs, error: docsError } = await supabase
        .from("documents")
        .select("id, case_id, file_name, file_path, notarization_method, notary_status")
        .in("case_id", caseIds)
        .eq("document_type", "acknowledgment_of_assignment");

      if (docsError) throw docsError;

      // Combine the data
      const combined = (docs || []).map(doc => ({
        ...doc,
        case: cases.find(c => c.id === doc.case_id)!,
      }));

      setAcknowledgments(combined);
    } catch (error: any) {
      console.error("Error fetching acknowledgments:", error);
      toast.error("Failed to load acknowledgments");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async (ack: AcknowledgmentDocument) => {
    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .download(ack.file_path);

      if (error) throw error;

      const url = window.URL.createObjectURL(data);
      const a = document.createElement("a");
      a.href = url;
      a.download = ack.file_name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("Document downloaded");
    } catch (error: any) {
      console.error("Download error:", error);
      toast.error("Failed to download document");
    }
  };

  const handleDownloadAll = async () => {
    toast.info("Downloading all acknowledgments...");
    for (const ack of acknowledgments) {
      await handleDownload(ack);
      await new Promise(r => setTimeout(r, 500));
    }
    toast.success("All documents downloaded");
  };

  // Allowed file types and their MIME types for security validation
  const ALLOWED_FILE_TYPES = {
    'pdf': ['application/pdf'],
    'doc': ['application/msword'],
    'docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
    'jpg': ['image/jpeg'],
    'jpeg': ['image/jpeg'],
    'png': ['image/png'],
    'webp': ['image/webp'],
  };
  const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

  const validateFile = (file: File): string | null => {
    // Check file size
    if (file.size > MAX_FILE_SIZE) {
      return `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB.`;
    }

    // Get file extension
    const ext = file.name.toLowerCase().split('.').pop();
    if (!ext || !(ext in ALLOWED_FILE_TYPES)) {
      return "Invalid file type. Allowed: PDF, DOC, DOCX, JPG, PNG, WEBP";
    }

    // Validate MIME type matches extension (basic malware protection)
    const expectedMimes = ALLOWED_FILE_TYPES[ext as keyof typeof ALLOWED_FILE_TYPES];
    if (!expectedMimes.includes(file.type)) {
      return `File extension doesn't match content type. Expected ${ext} file.`;
    }

    return null;
  };

  const handleFileSelect = (ackId: string, file: File) => {
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    setSelectedFiles(prev => ({ ...prev, [ackId]: file }));
    toast.success(`File "${file.name}" selected`);
  };

  const handleUploadNotarized = async (ack: AcknowledgmentDocument) => {
    const file = selectedFiles[ack.id];
    if (!file) {
      toast.error("Please select a file to upload");
      return;
    }

    setUploadingId(ack.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload the notarized file
      const fileExt = file.name.split('.').pop();
      const fileName = `notarized_${ack.case_id}_${Date.now()}.${fileExt}`;
      const filePath = `notarized/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      // Create a new document record for the notarized version
      await supabase.from("documents").insert({
        case_id: ack.case_id,
        file_name: `Notarized_${file.name}`,
        file_path: filePath,
        document_type: "client_upload",
        uploaded_by: user.id,
        requires_notary: false,
        notary_status: "required", // Admin will verify
      });

      // Update the original acknowledgment - pending admin verification
      await supabase
        .from("documents")
        .update({
          notarization_method: "upload",
          notary_status: "required", // Still required until admin verifies
        })
        .eq("id", ack.id);

      // Update case status
      await supabase
        .from("cases")
        .update({ status: "notarization_uploaded" })
        .eq("id", ack.case_id);

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: ack.case_id,
        activity_type: "notarization_uploaded",
        description: "Notarized acknowledgment uploaded by client",
        performed_by: user.id,
      });

      toast.success("Notarized document uploaded successfully!");
      setSelectedFiles(prev => {
        const updated = { ...prev };
        delete updated[ack.id];
        return updated;
      });
      fetchAcknowledgments();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error("Failed to upload document");
    } finally {
      setUploadingId(null);
    }
  };

  const handleChooseMail = (ack: AcknowledgmentDocument) => {
    setSelectedAck(ack);
    setShowMailDialog(true);
  };

  const handleConfirmMail = async () => {
    if (!selectedAck) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Update document with mail method
      await supabase
        .from("documents")
        .update({
          notarization_method: "mail",
          notary_status: "required",
        })
        .eq("id", selectedAck.id);

      // Update case status
      await supabase
        .from("cases")
        .update({ status: "awaiting_mailed_notarization" })
        .eq("id", selectedAck.case_id);

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: selectedAck.case_id,
        activity_type: "mailing_notarization",
        description: "Client chose to mail notarized documents",
        performed_by: user.id,
      });

      toast.success("We'll be waiting for your mailed documents!");
      setShowMailDialog(false);
      setSelectedAck(null);
      fetchAcknowledgments();
    } catch (error: any) {
      console.error("Error:", error);
      toast.error("Something went wrong");
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (ack: AcknowledgmentDocument) => {
    if (ack.notary_status === "completed") {
      return <Badge className="bg-green-600"><CheckCircle className="h-3 w-3 mr-1" />Completed</Badge>;
    }
    if (ack.notarization_method === "mail") {
      return <Badge variant="secondary"><Mail className="h-3 w-3 mr-1" />Mailing</Badge>;
    }
    return <Badge variant="outline"><Clock className="h-3 w-3 mr-1" />Pending</Badge>;
  };

  if (loading) {
    return (
      <DashboardLayout userRole="creditor">
        <div className="flex items-center justify-center min-h-[400px]">
          <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="creditor">
      <div className="space-y-6 max-w-4xl mx-auto">
        <div>
          <h1 className="text-3xl font-bold">Acknowledgment Signing & Notarization</h1>
          <p className="text-muted-foreground">
            Complete your acknowledgment documents to proceed with case activation
          </p>
        </div>

        {acknowledgments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <CheckCircle className="h-12 w-12 mx-auto text-green-500 mb-4" />
              <h3 className="text-xl font-semibold mb-2">All Caught Up!</h3>
              <p className="text-muted-foreground">
                You have no acknowledgment documents pending notarization.
              </p>
              <Button className="mt-4" onClick={() => navigate("/creditor/cases")}>
                View My Cases
              </Button>
            </CardContent>
          </Card>
        ) : (
          <>
            {/* Instructions */}
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Notarization Required</AlertTitle>
              <AlertDescription>
                Each acknowledgment document must be notarized before we can begin collection.
                You can either get them notarized locally and upload, or mail them to us.
              </AlertDescription>
            </Alert>

            {/* Download All Button */}
            {acknowledgments.length > 1 && (
              <div className="flex justify-end">
                <Button variant="outline" onClick={handleDownloadAll}>
                  <Download className="h-4 w-4 mr-2" />
                  Download All ({acknowledgments.length})
                </Button>
              </div>
            )}

            {/* Acknowledgment Cards */}
            <div className="space-y-4">
              {acknowledgments.map((ack) => (
                <Card key={ack.id}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="text-lg flex items-center gap-2">
                          <FileText className="h-5 w-5" />
                          Case #{ack.case.case_number}
                        </CardTitle>
                        <CardDescription>
                          {ack.case.debtor_name} • ${ack.case.original_judgment_amount.toLocaleString()}
                        </CardDescription>
                      </div>
                      {getStatusBadge(ack)}
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <FileText className="h-4 w-4" />
                      {ack.file_name}
                    </div>

                    <Separator />

                    {ack.notarization_method === "mail" ? (
                      <div className="bg-muted/50 p-4 rounded-lg">
                        <p className="text-sm font-medium mb-2">📬 Awaiting Mailed Documents</p>
                        <p className="text-sm text-muted-foreground">
                          Please mail your notarized document to the address below. 
                          We'll update the status once received.
                        </p>
                        <div className="mt-3 p-3 bg-background rounded border text-sm">
                          <p className="font-medium">{MAILING_ADDRESS.name}</p>
                          <p>{MAILING_ADDRESS.line1}</p>
                          <p>{MAILING_ADDRESS.line2}</p>
                        </div>
                      </div>
                    ) : ack.notary_status !== "completed" ? (
                      <div className="space-y-4">
                        <p className="text-sm font-medium">Choose how to complete notarization:</p>
                        
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {/* Option 1: Download, Notarize, Upload */}
                          <div className="border rounded-lg p-4 space-y-3">
                            <div className="flex items-center gap-2 font-medium">
                              <Upload className="h-4 w-4 text-primary" />
                              Upload Notarized Copy
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Download, get it notarized locally, then upload here.
                            </p>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => handleDownload(ack)}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Download Document
                            </Button>
                            <div className="space-y-2">
                              <Label htmlFor={`upload-${ack.id}`} className="text-xs">
                                Upload notarized version:
                              </Label>
                              <Input
                                id={`upload-${ack.id}`}
                                type="file"
                                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) handleFileSelect(ack.id, file);
                                }}
                              />
                              {selectedFiles[ack.id] && (
                                <Button 
                                  size="sm" 
                                  className="w-full"
                                  onClick={() => handleUploadNotarized(ack)}
                                  disabled={uploadingId === ack.id}
                                >
                                  {uploadingId === ack.id ? (
                                    <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Uploading...</>
                                  ) : (
                                    <><Upload className="h-4 w-4 mr-2" />Upload Now</>
                                  )}
                                </Button>
                              )}
                            </div>
                          </div>

                          {/* Option 2: Mail to Us */}
                          <div className="border rounded-lg p-4 space-y-3">
                            <div className="flex items-center gap-2 font-medium">
                              <Mail className="h-4 w-4 text-primary" />
                              Mail to Us
                            </div>
                            <p className="text-sm text-muted-foreground">
                              Get it notarized and mail the original to our office.
                            </p>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="w-full"
                              onClick={() => handleDownload(ack)}
                            >
                              <Download className="h-4 w-4 mr-2" />
                              Download Document
                            </Button>
                            <Button 
                              variant="secondary"
                              size="sm" 
                              className="w-full"
                              onClick={() => handleChooseMail(ack)}
                            >
                              <Building className="h-4 w-4 mr-2" />
                              I'll Mail It
                            </Button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="bg-green-50 dark:bg-green-900/20 p-4 rounded-lg text-center">
                        <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
                        <p className="font-medium text-green-700 dark:text-green-400">
                          Notarization Complete
                        </p>
                        <p className="text-sm text-green-600 dark:text-green-500">
                          This acknowledgment has been notarized and submitted.
                        </p>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        {/* Mail Confirmation Dialog */}
        <Dialog open={showMailDialog} onOpenChange={setShowMailDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Mail Your Notarized Document</DialogTitle>
              <DialogDescription>
                Please mail your notarized acknowledgment to the following address:
              </DialogDescription>
            </DialogHeader>
            <div className="p-4 bg-muted rounded-lg">
              <p className="font-semibold">{MAILING_ADDRESS.name}</p>
              <p>{MAILING_ADDRESS.line1}</p>
              <p>{MAILING_ADDRESS.line2}</p>
            </div>
            <Alert>
              <Mail className="h-4 w-4" />
              <AlertDescription>
                Include case number <strong>{selectedAck?.case.case_number}</strong> on the envelope.
                We'll update the status once we receive your documents.
              </AlertDescription>
            </Alert>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowMailDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleConfirmMail} disabled={processing}>
                {processing ? "Processing..." : "Confirm - I'll Mail It"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}