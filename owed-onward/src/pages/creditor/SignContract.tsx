import { useState, useEffect, useCallback } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { ArrowLeft, FileText, Check, Shield, Loader2, Download, Upload, AlertTriangle } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Canvas as FabricCanvas } from "fabric";
import DocumentViewer from "@/components/DocumentViewer";
import { getStateConfig } from "@/lib/stateConfig";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SignatureCanvas } from "@/components/SignatureCanvas";

interface DocumentToSign {
  id: string;
  case_id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  requires_notary: boolean;
  signed_url: string;
}

interface CaseDetails {
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  assignment_type: string;
  judgment_state: string;
  organization: {
    name: string;
  };
}

export default function SignContract() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const caseId = searchParams.get('case_id');
  
  const [fabricCanvas, setFabricCanvas] = useState<FabricCanvas | null>(null);
  const [hasSignature, setHasSignature] = useState(false);
  
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [documents, setDocuments] = useState<DocumentToSign[]>([]);
  const [currentDocIndex, setCurrentDocIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [agreed, setAgreed] = useState(false);
  const [identityFile, setIdentityFile] = useState<File | null>(null);
  const [uploadingIdentity, setUploadingIdentity] = useState(false);
  const [fullName, setFullName] = useState("");
  const [signatureDate, setSignatureDate] = useState(new Date().toLocaleDateString());
  const [signingMethod, setSigningMethod] = useState<"online" | "offline">("online");
  const [uploadedSignedDocs, setUploadedSignedDocs] = useState<File[]>([]);
  const [uploadingDocs, setUploadingDocs] = useState(false);

  // Handle signature canvas changes
  const handleSignatureChange = useCallback((hasSig: boolean, canvas: FabricCanvas | null) => {
    setHasSignature(hasSig);
    setFabricCanvas(canvas);
  }, []);

  useEffect(() => {
    if (caseId) {
      fetchCaseAndDocuments();
    }
  }, [caseId]);

  const fetchCaseAndDocuments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Fetch case details
      const { data: caseData, error: caseError } = await supabase
        .from("cases")
        .select(`
          case_number,
          debtor_name,
          original_judgment_amount,
          assignment_type,
          judgment_state,
          creditor_id,
          organization:organizations(name)
        `)
        .eq("id", caseId)
        .single();

      if (caseError) throw caseError;
      
      // Check if user is creditor OR admin/staff
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['admin', 'staff']);
      
      const isStaffOrAdmin = roleData && roleData.length > 0;
      if (caseData.creditor_id !== user.id && !isStaffOrAdmin) {
        throw new Error("Unauthorized");
      }

      setCaseDetails(caseData);

      // Fetch profile for full name
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();
      
      if (profile?.full_name) setFullName(profile.full_name);

      // Fetch unsigned CONTRACT documents only (acknowledgments come after contract is signed)
      const { data: docs, error: docsError } = await supabase
        .from("documents")
        .select("id, case_id, file_name, file_path, document_type, requires_notary")
        .eq("case_id", caseId)
        .eq("document_type", "assignment_of_judgment")
        .is("signed_at", null);

      if (docsError) throw docsError;

      if (!docs || docs.length === 0) {
        throw new Error("No unsigned contract documents found for this case");
      }

      // Get signed URLs for all documents
      const docsWithUrls: DocumentToSign[] = [];
      for (const doc of docs) {
        const { data: urlData, error: urlError } = await supabase.storage
          .from("documents")
          .createSignedUrl(doc.file_path, 3600);
        
        if (urlError) {
          console.error("Failed to get signed URL for", doc.file_name, urlError);
        }
        
        docsWithUrls.push({
          ...doc,
          signed_url: urlData?.signedUrl || "",
        });
      }

      if (docsWithUrls.length === 0) {
        throw new Error("Could not load any contract documents");
      }

      setDocuments(docsWithUrls);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error(error.message || "Failed to load documents");
      navigate("/creditor/contracts");
    } finally {
      setLoading(false);
    }
  };

  const handleIdentityUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      toast.error("File size must be less than 10MB");
      return;
    }

    setIdentityFile(file);
  };

  const handleSignedDocUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files) return;

    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(f => f.size <= 25 * 1024 * 1024);
    
    if (validFiles.length !== fileArray.length) {
      toast.error("Some files exceed 25MB limit and were not added");
    }

    setUploadedSignedDocs(prev => [...prev, ...validFiles]);
    toast.success(`Added ${validFiles.length} file(s)`);
  };

  const removeUploadedDoc = (index: number) => {
    setUploadedSignedDocs(prev => prev.filter((_, i) => i !== index));
  };

  const uploadIdentityDocument = async (): Promise<string | null> => {
    if (!identityFile || !caseId) return null;

    setUploadingIdentity(true);
    try {
      const fileExt = identityFile.name.split('.').pop();
      const fileName = `identity_${caseId}_${Date.now()}.${fileExt}`;
      const filePath = `identity/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from("documents")
        .upload(filePath, identityFile);

      if (uploadError) throw uploadError;

      return filePath;
    } catch (error: any) {
      console.error("Error uploading identity:", error);
      toast.error("Failed to upload identity document");
      return null;
    } finally {
      setUploadingIdentity(false);
    }
  };

  const handleDownloadDocument = async (doc: DocumentToSign) => {
    if (!doc.signed_url) {
      toast.error("Document URL not available");
      return;
    }

    try {
      toast.info(`Downloading ${doc.file_name}...`);
      const response = await fetch(doc.signed_url);
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = doc.file_name;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success(`Downloaded ${doc.file_name}`);
    } catch (error) {
      console.error("Download error:", error);
      toast.error("Failed to download document");
    }
  };

  const handleDownloadAll = async () => {
    toast.info("Downloading all documents...");
    for (const doc of documents) {
      await handleDownloadDocument(doc);
      // Small delay between downloads
      await new Promise(r => setTimeout(r, 500));
    }
    toast.success("All documents downloaded!");
  };

  const handleUploadSignedDocuments = async () => {
    if (uploadedSignedDocs.length === 0) {
      toast.error("Please upload at least one signed document");
      return;
    }

    if (!agreed) {
      toast.error("Please agree to the terms");
      return;
    }

    setUploadingDocs(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload each signed document
      for (let i = 0; i < uploadedSignedDocs.length; i++) {
        const file = uploadedSignedDocs[i];
        const fileExt = file.name.split('.').pop();
        const fileName = `signed_${caseId}_${Date.now()}_${i}.${fileExt}`;
        const filePath = `signed/${fileName}`;

        const { error: uploadError } = await supabase.storage
          .from("documents")
          .upload(filePath, file);

        if (uploadError) throw uploadError;

        // Create document record for the uploaded signed version
        await supabase.from("documents").insert({
          case_id: caseId,
          file_name: `Signed_${file.name}`,
          file_path: filePath,
          document_type: "client_upload" as const,
          uploaded_by: user.id,
          requires_notary: false,
          signed_at: new Date().toISOString(),
          signed_by: user.id,
          signature_data: {
            method: "offline_upload",
            uploaded_at: new Date().toISOString(),
            original_filename: file.name,
          },
        });
      }

      // Mark original documents as signed via upload
      for (const doc of documents) {
        await supabase
          .from("documents")
          .update({
            signed_at: new Date().toISOString(),
            signed_by: user.id,
            signature_data: {
              method: "offline_upload",
              signed_via: "uploaded_document",
              uploaded_at: new Date().toISOString(),
            },
            notary_status: doc.requires_notary ? 'required' : 'n/a',
          })
          .eq("id", doc.id);
      }

      // Update case status
      await supabase
        .from("cases")
        .update({ status: "contract_signed" })
        .eq("id", caseId);

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "contract_signed",
        description: `Contract documents uploaded as signed (offline signing) - ${uploadedSignedDocs.length} file(s)`,
        internal_only: false,
      });

      toast.success("Signed documents uploaded successfully!");
      setTimeout(() => navigate("/creditor/contracts"), 1500);
    } catch (error: any) {
      console.error("Error uploading signed documents:", error);
      toast.error(error.message || "Failed to upload signed documents");
    } finally {
      setUploadingDocs(false);
    }
  };

  const handleSignAll = async () => {
    if (!hasSignature || !fabricCanvas || !agreed || !fullName) {
      toast.error("Please complete all required fields");
      return;
    }

    const requiresNotary = documents.some(d => d.requires_notary);
    if (requiresNotary && !identityFile) {
      toast.error("Identity document required for notarized documents");
      return;
    }

    setSigning(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Upload identity if required
      let identityPath = null;
      if (requiresNotary && identityFile) {
        identityPath = await uploadIdentityDocument();
        if (!identityPath) throw new Error("Failed to upload identity");
      }

      // Get signature as data URL
      const signatureDataUrl = fabricCanvas.toDataURL({
        format: 'png',
        quality: 1.0,
        multiplier: 2,
      });

      const signatureData = {
        signature: signatureDataUrl,
        signed_by_name: fullName,
        signed_at: new Date().toISOString(),
        signature_date: signatureDate,
        identity_document_path: identityPath,
        ip_address: null,
        method: "electronic",
      };

      // Sign all documents
      const updatePromises = documents.map(doc =>
        supabase
          .from("documents")
          .update({
            signed_at: new Date().toISOString(),
            signed_by: user.id,
            signature_data: signatureData,
            notary_status: doc.requires_notary ? 'required' : 'n/a',
          })
          .eq("id", doc.id)
      );

      const results = await Promise.all(updatePromises);
      const errors = results.filter(r => r.error);
      if (errors.length > 0) {
        throw new Error("Failed to sign some documents");
      }

      // Update case status to contract_signed
      const { error: caseError } = await supabase
        .from("cases")
        .update({ status: "contract_signed" })
        .eq("id", caseId);

      if (caseError) throw caseError;

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: caseId,
        activity_type: "contract_signed",
        description: `All contract documents signed electronically by ${fullName}${requiresNotary ? ' (pending notarization)' : ''}`,
        internal_only: false,
      });

      toast.success("Contract signed successfully! Next step: Complete your Acknowledgment documents.");
      
      setTimeout(() => {
        // Navigate to acknowledgment signing page if acknowledgments are ready
        navigate("/creditor/acknowledgments");
      }, 1500);

    } catch (error: any) {
      console.error("Error signing documents:", error);
      toast.error(error.message || "Failed to sign documents");
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (documents.length === 0) {
    return (
      <div className="container mx-auto py-8 px-4">
        <Button variant="ghost" onClick={() => navigate("/creditor/contracts")} className="mb-4">
          <ArrowLeft className="mr-2 h-4 w-4" />
          Back to Contracts
        </Button>
        <Card>
          <CardContent className="pt-6">
            <p className="text-center text-muted-foreground">No documents available for signing</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const currentDoc = documents[currentDocIndex];
  const requiresNotary = documents.some(d => d.requires_notary);
  const acknowledgmentDoc = documents.find(d => d.document_type === 'acknowledgment_of_assignment');
  const stateConfig = caseDetails ? getStateConfig(caseDetails.judgment_state) : null;

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      <Button variant="ghost" onClick={() => navigate("/creditor/contracts")} className="mb-4">
        <ArrowLeft className="mr-2 h-4 w-4" />
        Back to Contracts
      </Button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column - Case Info & Documents */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Case Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 text-sm">
              <div><span className="font-medium">Case:</span> {caseDetails?.case_number}</div>
              <div><span className="font-medium">Debtor:</span> {caseDetails?.debtor_name}</div>
              <div><span className="font-medium">Amount:</span> ${caseDetails?.original_judgment_amount.toLocaleString()}</div>
              <div>
                <span className="font-medium">Type:</span>{" "}
                <Badge variant="outline">{caseDetails?.assignment_type}</Badge>
              </div>
              <div><span className="font-medium">State:</span> {stateConfig?.name || caseDetails?.judgment_state}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Documents ({documents.length})</CardTitle>
              <CardDescription>Click to preview, use download buttons to save</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2">
              {documents.map((doc, idx) => (
                <div
                  key={doc.id}
                  className={`flex items-center justify-between p-3 rounded border cursor-pointer transition-colors ${
                    idx === currentDocIndex ? 'border-primary bg-primary/5' : 'border-border hover:bg-muted/50'
                  }`}
                  onClick={() => setCurrentDocIndex(idx)}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    <FileText className="h-4 w-4 flex-shrink-0" />
                    <div className="min-w-0">
                      <div className="text-sm font-medium truncate">
                        {doc.document_type === 'assignment_of_judgment' ? 'Assignment of Judgment' : 'Acknowledgment of Assignment'}
                      </div>
                      {doc.requires_notary && (
                        <div className="flex items-center gap-1 text-xs text-amber-600">
                          <Shield className="h-3 w-3" />
                          Requires Notarization
                        </div>
                      )}
                    </div>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 flex-shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownloadDocument(doc);
                    }}
                    title="Download this document"
                  >
                    <Download className="h-4 w-4" />
                  </Button>
                </div>
              ))}
              
              <Separator className="my-3" />
              
              <Button variant="default" className="w-full" onClick={handleDownloadAll}>
                <Download className="h-4 w-4 mr-2" />
                Download All Documents
              </Button>
              
              <p className="text-xs text-muted-foreground text-center">
                Download to print, sign, and get notarized if needed
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Right Column - Document Preview & Signing */}
        <div className="lg:col-span-2 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Document Preview</CardTitle>
              <CardDescription>{currentDoc.file_name}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="border rounded min-h-[400px]">
                <DocumentViewer
                  fileUrl={currentDoc.signed_url}
                  fileName={currentDoc.file_name}
                  fileType={currentDoc.file_path.endsWith('.pdf') ? 'pdf' : 'docx'}
                />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Sign Your Documents</CardTitle>
              <CardDescription>Choose your preferred signing method below</CardDescription>
            </CardHeader>
            <CardContent>
              {/* Important Notice */}
              {requiresNotary && (
                <Alert className="mb-4 border-amber-500 bg-amber-50">
                  <AlertTriangle className="h-4 w-4 text-amber-600" />
                  <AlertTitle className="text-amber-800">Notarization Required</AlertTitle>
                  <AlertDescription className="text-amber-700">
                    The <strong>Acknowledgment of Assignment</strong> document requires notarization. 
                    You can either sign online and we'll help with notarization, or download, 
                    get it notarized yourself, and upload the signed/notarized copy.
                  </AlertDescription>
                </Alert>
              )}

              <Tabs value={signingMethod} onValueChange={(v) => setSigningMethod(v as "online" | "offline")} className="w-full">
                <TabsList className="grid w-full grid-cols-2 mb-4">
                  <TabsTrigger value="online" className="text-sm">
                    ✍️ Sign Electronically Online
                  </TabsTrigger>
                  <TabsTrigger value="offline" className="text-sm">
                    📄 Upload Signed Documents
                  </TabsTrigger>
                </TabsList>

                {/* ONLINE SIGNING TAB */}
                <TabsContent value="online" className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="full-name">Full Legal Name *</Label>
                    <Input
                      id="full-name"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full legal name"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Draw Your Signature Below *</Label>
                    <SignatureCanvas onSignatureChange={handleSignatureChange} />
                  </div>

                  {requiresNotary && (
                    <div className="space-y-2">
                      <Label htmlFor="identity-upload">Upload Photo ID (for Notarization) *</Label>
                      <Input
                        id="identity-upload"
                        type="file"
                        accept="image/*,.pdf"
                        onChange={handleIdentityUpload}
                      />
                      {identityFile && (
                        <p className="text-sm text-green-600 flex items-center gap-2">
                          <Check className="h-4 w-4" />
                          {identityFile.name} uploaded
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">
                        Upload driver's license, passport, or state ID
                      </p>
                    </div>
                  )}

                  <div className="flex items-start space-x-2 pt-2">
                    <Checkbox
                      id="agree-online"
                      checked={agreed}
                      onCheckedChange={(checked) => setAgreed(checked as boolean)}
                    />
                    <Label htmlFor="agree-online" className="text-sm leading-relaxed cursor-pointer">
                      I have reviewed all {documents.length} documents and agree to the terms. 
                      This constitutes a legally binding electronic signature.
                    </Label>
                  </div>

                  <Separator />

                  <Button
                    onClick={handleSignAll}
                    disabled={!hasSignature || !agreed || !fullName || signing || (requiresNotary && !identityFile)}
                    className="w-full"
                    size="lg"
                  >
                    {signing ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Signing Documents...
                      </>
                    ) : (
                      <>
                        <Check className="mr-2 h-4 w-4" />
                        Sign All {documents.length} Documents Electronically
                      </>
                    )}
                  </Button>
                </TabsContent>

                {/* OFFLINE SIGNING TAB */}
                <TabsContent value="offline" className="space-y-4">
                  <Alert className="bg-blue-50 border-blue-200">
                    <Download className="h-4 w-4 text-blue-600" />
                    <AlertTitle className="text-blue-800">Offline Signing Instructions</AlertTitle>
                    <AlertDescription className="text-blue-700">
                      <ol className="list-decimal ml-4 mt-2 space-y-2 text-sm">
                        <li><strong>Download</strong> all documents using the "Download All Documents" button on the left</li>
                        <li><strong>Print</strong> each document</li>
                        <li><strong>Sign</strong> each document where indicated</li>
                        <li><strong>Get Notarized:</strong> The Acknowledgment of Assignment must be signed in front of a notary public (the notary section is included in the document)</li>
                        <li><strong>Scan</strong> or photograph all signed documents</li>
                        <li><strong>Upload</strong> the signed documents below</li>
                      </ol>
                    </AlertDescription>
                  </Alert>

                  <div className="space-y-2">
                    <Label htmlFor="signed-docs-upload" className="text-base font-medium">
                      Upload Your Signed Documents *
                    </Label>
                    <div className="border-2 border-dashed rounded-lg p-6 text-center hover:bg-muted/50 transition-colors">
                      <Upload className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                      <Input
                        id="signed-docs-upload"
                        type="file"
                        accept=".pdf,.jpg,.jpeg,.png"
                        multiple
                        onChange={handleSignedDocUpload}
                        className="cursor-pointer"
                      />
                      <p className="text-xs text-muted-foreground mt-2">
                        Upload PDF or image files of your signed and notarized documents
                      </p>
                    </div>
                  </div>

                  {uploadedSignedDocs.length > 0 && (
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-green-700">
                        ✓ {uploadedSignedDocs.length} File(s) Ready to Submit:
                      </Label>
                      <div className="space-y-2">
                        {uploadedSignedDocs.map((file, idx) => (
                          <div key={idx} className="flex items-center justify-between p-3 bg-green-50 border border-green-200 rounded">
                            <span className="text-sm flex items-center gap-2">
                              <FileText className="h-4 w-4 text-green-600" />
                              {file.name}
                              <span className="text-xs text-muted-foreground">
                                ({(file.size / 1024 / 1024).toFixed(2)} MB)
                              </span>
                            </span>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => removeUploadedDoc(idx)}
                              className="text-red-600 hover:text-red-700 hover:bg-red-50"
                            >
                              Remove
                            </Button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="flex items-start space-x-2 pt-2">
                    <Checkbox
                      id="agree-offline"
                      checked={agreed}
                      onCheckedChange={(checked) => setAgreed(checked as boolean)}
                    />
                    <Label htmlFor="agree-offline" className="text-sm leading-relaxed cursor-pointer">
                      I confirm the uploaded documents are properly signed and notarized where required. 
                      This constitutes a legally binding submission.
                    </Label>
                  </div>

                  <Separator />

                  <Button
                    onClick={handleUploadSignedDocuments}
                    disabled={uploadedSignedDocs.length === 0 || !agreed || uploadingDocs}
                    className="w-full"
                    size="lg"
                  >
                    {uploadingDocs ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading Documents...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Submit {uploadedSignedDocs.length > 0 ? uploadedSignedDocs.length : ''} Signed Document{uploadedSignedDocs.length !== 1 ? 's' : ''}
                      </>
                    )}
                  </Button>
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
