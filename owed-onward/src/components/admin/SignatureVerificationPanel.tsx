import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
  CheckCircle2,
  Calendar,
  User,
  Globe,
  FileText,
  Download,
  ExternalLink,
  AlertCircle,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { toast } from "sonner";

interface SignatureInfo {
  signedBy?: string;
  signature?: string;
  signedAt?: string;
  userAgent?: string;
  timestamp?: string;
}

interface DocumentWithSignature {
  id: string;
  document_type: string;
  file_name: string;
  file_path: string;
  signed_at: string | null;
  signed_by: string | null;
  signature_data: SignatureInfo | null;
  signer_name: string | null;
  signer_ip: string | null;
  admin_approved_at: string | null;
  admin_approved_by: string | null;
}

interface SignatureVerificationPanelProps {
  caseId: string;
  documentType?: "assignment_of_judgment" | "acknowledgment_of_assignment";
  onVerified?: () => void;
  showChecklist?: boolean;
}

export function SignatureVerificationPanel({
  caseId,
  documentType = "assignment_of_judgment",
  onVerified,
  showChecklist = true,
}: SignatureVerificationPanelProps) {
  const [loading, setLoading] = useState(true);
  const [document, setDocument] = useState<DocumentWithSignature | null>(null);
  const [signerProfile, setSignerProfile] = useState<{ full_name: string; email: string } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [checklist, setChecklist] = useState({
    signaturePresent: false,
    nameMatches: false,
    contentCorrect: false,
    dateValid: false,
  });

  useEffect(() => {
    if (caseId) {
      fetchDocument();
    }
  }, [caseId, documentType]);

  const fetchDocument = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data: doc, error: fetchError } = await supabase
        .from("documents")
        .select("id, document_type, file_name, file_path, signed_at, signed_by, signature_data, signer_name, signer_ip, admin_approved_at, admin_approved_by")
        .eq("case_id", caseId)
        .eq("document_type", documentType)
        .maybeSingle();

      if (fetchError) throw fetchError;

      if (doc) {
        // Parse signature_data - handle both JSONB and string formats
        let parsedSignatureData: SignatureInfo | null = null;
        if (doc.signature_data) {
          if (typeof doc.signature_data === 'string') {
            try {
              parsedSignatureData = JSON.parse(doc.signature_data);
            } catch {
              parsedSignatureData = null;
            }
          } else if (typeof doc.signature_data === 'object') {
            parsedSignatureData = doc.signature_data as unknown as SignatureInfo;
          }
        }
        
        setDocument({
          ...doc,
          signature_data: parsedSignatureData,
        });

        // Fetch signer profile if signed_by exists
        if (doc.signed_by) {
          const { data: profile } = await supabase
            .from("profiles")
            .select("full_name, email")
            .eq("id", doc.signed_by)
            .maybeSingle();

          setSignerProfile(profile);
        }
      }
    } catch (err) {
      console.error("Error fetching document:", err);
      setError("Failed to load document");
    } finally {
      setLoading(false);
    }
  };

  const handleViewDocument = async () => {
    if (!document?.file_path) {
      toast.error("Document file not available");
      return;
    }

    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .createSignedUrl(document.file_path, 3600);

      if (error) throw error;
      window.open(data.signedUrl, "_blank");
    } catch (error) {
      console.error("Error getting document URL:", error);
      toast.error("Failed to open document");
    }
  };

  const handleDownload = async () => {
    if (!document?.file_path) {
      toast.error("Document file not available");
      return;
    }

    try {
      const { data, error } = await supabase.storage
        .from("documents")
        .download(document.file_path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const a = window.document.createElement("a");
      a.href = url;
      a.download = document.file_name || "document";
      window.document.body.appendChild(a);
      a.click();
      window.document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error("Error downloading document:", error);
      toast.error("Failed to download document");
    }
  };

  const allChecked = Object.values(checklist).every(Boolean);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!document) {
    return (
      <div className="p-4 bg-muted/50 rounded-lg text-center">
        <AlertCircle className="h-8 w-8 mx-auto text-muted-foreground mb-2" />
        <p className="text-sm text-muted-foreground">
          {error || "No document found"}
        </p>
      </div>
    );
  }

  const signatureData = document.signature_data;
  const signerName = document.signer_name || signatureData?.signedBy || signerProfile?.full_name || "Unknown";
  const signedAt = document.signed_at ? new Date(document.signed_at) : signatureData?.signedAt ? new Date(signatureData.signedAt) : null;

  return (
    <div className="space-y-4">
      {/* Document Info */}
      <div className="p-4 bg-muted/30 rounded-lg space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium text-sm">{document.file_name}</span>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={handleViewDocument}>
              <ExternalLink className="h-3.5 w-3.5 mr-1" />
              View
            </Button>
            <Button variant="outline" size="sm" onClick={handleDownload}>
              <Download className="h-3.5 w-3.5 mr-1" />
              Download
            </Button>
          </div>
        </div>

        {document.signed_at ? (
          <Badge variant="outline" className="bg-green-500/10 text-green-600 border-green-500/20">
            <CheckCircle2 className="h-3 w-3 mr-1" />
            Signed
          </Badge>
        ) : (
          <Badge variant="outline" className="bg-amber-500/10 text-amber-600 border-amber-500/20">
            <AlertCircle className="h-3 w-3 mr-1" />
            Not Signed
          </Badge>
        )}
      </div>

      {/* Signature Details */}
      {document.signed_at && (
        <>
          <Separator />
          
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Signature Details</h4>
            
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Signed By</p>
                  <p className="font-medium">{signerName}</p>
                </div>
              </div>
              
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs text-muted-foreground">Signed At</p>
                  <p className="font-medium">
                    {signedAt ? format(signedAt, "MMM d, yyyy 'at' h:mm a") : "Unknown"}
                  </p>
                </div>
              </div>

              {signerProfile?.email && (
                <div className="flex items-center gap-2 col-span-2">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <div>
                    <p className="text-xs text-muted-foreground">Signer Email</p>
                    <p className="font-medium">{signerProfile.email}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Signature Image */}
            {signatureData?.signature && (
              <div className="mt-3">
                <p className="text-xs text-muted-foreground mb-2">Signature</p>
                <div className="border rounded-lg p-2 bg-white">
                  <img 
                    src={signatureData.signature} 
                    alt="Signature" 
                    className="max-h-24 mx-auto"
                  />
                </div>
              </div>
            )}
          </div>
        </>
      )}

      {/* Verification Checklist */}
      {showChecklist && document.signed_at && (
        <>
          <Separator />
          
          <div className="space-y-3">
            <h4 className="text-sm font-semibold">Verification Checklist</h4>
            
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="signaturePresent" 
                  checked={checklist.signaturePresent}
                  onCheckedChange={(checked) => setChecklist(prev => ({ ...prev, signaturePresent: !!checked }))}
                />
                <Label htmlFor="signaturePresent" className="text-sm cursor-pointer">
                  Signature is present and legible
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="nameMatches" 
                  checked={checklist.nameMatches}
                  onCheckedChange={(checked) => setChecklist(prev => ({ ...prev, nameMatches: !!checked }))}
                />
                <Label htmlFor="nameMatches" className="text-sm cursor-pointer">
                  Signer name matches expected party
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="contentCorrect" 
                  checked={checklist.contentCorrect}
                  onCheckedChange={(checked) => setChecklist(prev => ({ ...prev, contentCorrect: !!checked }))}
                />
                <Label htmlFor="contentCorrect" className="text-sm cursor-pointer">
                  Document content is correct
                </Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="dateValid" 
                  checked={checklist.dateValid}
                  onCheckedChange={(checked) => setChecklist(prev => ({ ...prev, dateValid: !!checked }))}
                />
                <Label htmlFor="dateValid" className="text-sm cursor-pointer">
                  Signature date is valid
                </Label>
              </div>
            </div>

            {allChecked && (
              <div className="p-2 bg-green-500/10 border border-green-500/20 rounded-lg">
                <p className="text-sm text-green-600 flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4" />
                  All verification checks passed
                </p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Admin Approval Status */}
      {document.admin_approved_at && (
        <>
          <Separator />
          <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
            <p className="text-sm font-medium text-green-600 flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Approved by Admin
            </p>
            <p className="text-xs text-green-600/80 mt-1">
              {format(new Date(document.admin_approved_at), "MMM d, yyyy 'at' h:mm a")}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
