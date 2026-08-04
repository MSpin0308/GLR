import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, Upload, Loader2, AlertCircle, FileText } from "lucide-react";
import DocumentViewer from "@/components/DocumentViewer";
import { downloadAsPdf } from "@/lib/pdfGeneration";

interface CaseDetails {
  id: string;
  case_number: string;
  debtor_name: string;
  organization: {
    name: string;
  };
}

interface AcknowledgmentDocument {
  id: string;
  file_name: string;
  file_path: string;
  signedUrl: string;
}

export default function AcknowledgmentNotarization() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [document, setDocument] = useState<AcknowledgmentDocument | null>(null);
  const [notarizationMethod, setNotarizationMethod] = useState<"self" | "proof" | "remote">("self");
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [proofReceipt, setProofReceipt] = useState<File | null>(null);

  // Allowed file types and their MIME types for security validation
  const ALLOWED_FILE_TYPES: Record<string, string[]> = {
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
    if (file.size > MAX_FILE_SIZE) {
      return `File too large. Maximum size is ${MAX_FILE_SIZE / (1024 * 1024)}MB.`;
    }
    const ext = file.name.toLowerCase().split('.').pop();
    if (!ext || !(ext in ALLOWED_FILE_TYPES)) {
      return "Invalid file type. Allowed: PDF, DOC, DOCX, JPG, PNG, WEBP";
    }
    const expectedMimes = ALLOWED_FILE_TYPES[ext];
    if (!expectedMimes.includes(file.type)) {
      return `File extension doesn't match content type. Expected ${ext} file.`;
    }
    return null;
  };

  const handleFileChange = (file: File | null, setter: (f: File | null) => void) => {
    if (!file) {
      setter(null);
      return;
    }
    const error = validateFile(file);
    if (error) {
      toast.error(error);
      return;
    }
    setter(file);
    toast.success(`File "${file.name}" selected`);
  };

  useEffect(() => {
    if (caseId) {
      fetchCaseAndDocument();
    }
  }, [caseId]);

  const fetchCaseAndDocument = async () => {
    try {
      setLoading(true);

      // Get authenticated user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        navigate("/auth");
        return;
      }

      // Fetch case details
      const { data: caseData, error: caseError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          organizations!cases_organization_id_fkey(name)
        `)
        .eq("id", caseId)
        .single();

      if (caseError) throw caseError;

      setCaseDetails({
        ...caseData,
        organization: caseData.organizations,
      });

      // Fetch acknowledgment document
      const { data: docs, error: docsError } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .eq("document_type", "acknowledgment_of_assignment")
        .order("created_at", { ascending: false })
        .limit(1);

      if (docsError) throw docsError;

      if (!docs || docs.length === 0) {
        toast.error("No acknowledgment document found");
        navigate("/creditor/contracts");
        return;
      }

      const doc = docs[0];

      // Get signed URL
      const { data: urlData, error: urlError } = await supabase.storage
        .from("documents")
        .createSignedUrl(doc.file_path, 3600);

      if (urlError) throw urlError;

      setDocument({
        ...doc,
        signedUrl: urlData.signedUrl,
      });
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load acknowledgment");
    } finally {
      setLoading(false);
    }
  };

  const handleDownload = async () => {
    if (!document) return;

    try {
      toast.info("Converting to PDF...");
      await downloadAsPdf(document.signedUrl, document.file_name);
      toast.success("Document downloaded");
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download document");
    }
  };

  const handleUploadNotarized = async () => {
    if (!uploadedFile) {
      toast.error("Please select a file to upload");
      return;
    }

    setUploading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload notarized document - preserve original extension
      const fileExt = uploadedFile.name.split('.').pop() || 'pdf';
      const fileName = `notarized_acknowledgment_${caseId}_${Date.now()}.${fileExt}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("documents")
        .upload(`notarized/${fileName}`, uploadedFile);

      if (uploadError) throw uploadError;

      // Update document record
      const { error: updateError } = await supabase
        .from("documents")
        .update({
          notary_status: "completed",
          notary_meta: {
            notarizedAt: new Date().toISOString(),
            method: notarizationMethod,
            uploadedBy: user.id,
          },
        })
        .eq("id", document!.id);

      if (updateError) throw updateError;

      // If Proof.com was used and receipt provided, track cost
      if (notarizationMethod === "proof" && proofReceipt) {
        const receiptFileName = `proof_receipt_${caseId}_${Date.now()}.pdf`;
        const { data: receiptUpload, error: receiptError } = await supabase.storage
          .from("documents")
          .upload(`receipts/${receiptFileName}`, proofReceipt);

        if (!receiptError && receiptUpload) {
          // Create document entry for receipt
          const { data: receiptDoc, error: receiptDocError } = await supabase
            .from("documents")
            .insert({
              case_id: caseId!,
              document_type: "other",
              file_name: receiptFileName,
              file_path: receiptUpload.path,
              uploaded_by: user.id,
            })
            .select()
            .single();

          if (!receiptDocError && receiptDoc) {
            // Record cost as reimbursable
            await supabase.from("case_costs").insert({
              case_id: caseId!,
              cost_type: "Notarization",
              vendor: "Proof.com",
              description: "Proof.com notarization service",
              amount: 25.00, // First document cost
              billable_to_client: true,
              reimbursable_from_collection: true,
              receipt_document_id: receiptDoc.id,
              created_by: user.id,
            });
          }
        }
      }

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId!,
        activity_type: "acknowledgment_notarized",
        description: `Notarized acknowledgment uploaded (method: ${notarizationMethod})`,
        performed_by: user.id,
      });

      toast.success("Notarized document uploaded successfully!");
      navigate("/creditor/contracts");
    } catch (error: any) {
      console.error("Error uploading:", error);
      toast.error("Failed to upload notarized document");
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!document || !caseDetails) {
    return (
      <div className="container mx-auto py-8">
        <Card>
          <CardContent className="py-8">
            <p className="text-center text-muted-foreground">No document available</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8 space-y-6">
      <Button variant="ghost" onClick={() => navigate("/creditor/contracts")}>
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Contracts
      </Button>

      <Card>
        <CardHeader>
          <CardTitle>Notarize Acknowledgment of Assignment</CardTitle>
          <CardDescription>
            Case #{caseDetails.case_number} - {caseDetails.debtor_name}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Case Information */}
          <div className="p-4 bg-muted/50 rounded-lg">
            <p className="text-sm font-medium">Organization</p>
            <p className="text-sm text-muted-foreground">{caseDetails.organization?.name || "Unknown"}</p>
          </div>

          <Separator />

          {/* Document Preview */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-semibold">Acknowledgment Document</h3>
              <Button variant="outline" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download as PDF
              </Button>
            </div>
            <DocumentViewer
              fileName={document.file_name}
              fileUrl={document.signedUrl}
              fileType="docx"
            />
          </div>

          <Separator />

          {/* Notarization Options */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Choose Notarization Method</h3>
            
            <RadioGroup value={notarizationMethod} onValueChange={(value: "self" | "proof") => setNotarizationMethod(value)}>
              {/* Self Notarization */}
              <Card className={notarizationMethod === "self" ? "border-primary" : ""}>
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="self" id="self" className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor="self" className="text-base font-semibold cursor-pointer">
                        Download & Self-Notarize (Recommended)
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Download the document and have it notarized at your local bank, UPS Store, or mobile notary service.
                        This is typically cheaper than online notarization ($5-$15 vs $25+).
                      </p>
                      <Alert className="mt-3">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          Most banks offer free notarization for customers. UPS Store, FedEx Office, and AAA (for members) also provide notary services.
                        </AlertDescription>
                      </Alert>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Proof.com / Remote Online Notarization */}
              <Card className={notarizationMethod === "proof" ? "border-primary" : ""}>
                <CardContent className="pt-6">
                  <div className="flex items-start space-x-3">
                    <RadioGroupItem value="proof" id="proof" className="mt-1" />
                    <div className="flex-1">
                      <Label htmlFor="proof" className="text-base font-semibold cursor-pointer">
                        Remote Online Notarization ($25)
                      </Label>
                      <p className="text-sm text-muted-foreground mt-1">
                        Complete everything online with a live video notary session. No need to leave your home.
                        Cost: $25 for first document, $10 for each additional seal.
                      </p>
                      <Alert className="mt-3">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>How it works:</strong> You'll be connected to a live, certified notary via video call.
                          They verify your identity, watch you sign, and apply their official notary seal — all online.
                          The $25 cost will be credited against your first recovery proceeds.
                        </AlertDescription>
                      </Alert>
                      {notarizationMethod === "proof" && (
                        <div className="mt-4 space-y-3">
                          <Button
                            variant="outline"
                            onClick={() => window.open("https://www.proof.com", "_blank")}
                            className="w-full"
                          >
                            Start Remote Notarization on Proof.com
                          </Button>
                          <div>
                            <Label htmlFor="proofReceipt">Upload Proof.com Receipt After Completion</Label>
                            <Input
                              id="proofReceipt"
                              type="file"
                              accept=".pdf,.jpg,.jpeg,.png"
                              onChange={(e) => handleFileChange(e.target.files?.[0] || null, setProofReceipt)}
                              className="mt-1"
                            />
                            <p className="text-xs text-muted-foreground mt-1">
                              Upload your receipt and notarized document. The $25 cost will be credited against your first recovery.
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </RadioGroup>
          </div>

          <Separator />

          {/* Upload Notarized Document */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Upload Notarized Document</h3>
            <p className="text-sm text-muted-foreground">
              After getting your acknowledgment notarized, upload the completed document here.
              Accepted formats: PDF, DOCX, JPG, PNG (max 10MB).
            </p>
            
            <div>
              <Label htmlFor="notarizedDoc">Notarized Acknowledgment</Label>
              <Input
                id="notarizedDoc"
                type="file"
                accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.webp"
                onChange={(e) => handleFileChange(e.target.files?.[0] || null, setUploadedFile)}
                className="mt-1"
              />
            </div>

            <Button
              onClick={handleUploadNotarized}
              disabled={uploading || !uploadedFile}
              className="w-full"
              size="lg"
            >
              {uploading ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Uploading...
                </>
              ) : (
                <>
                  <Upload className="h-4 w-4 mr-2" />
                  Upload Notarized Document
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
