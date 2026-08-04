import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Download, FileText, Loader2 } from "lucide-react";
import { Canvas as FabricCanvas } from "fabric";
import DocumentViewer from "@/components/DocumentViewer";

interface CaseDetails {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  organization: {
    name: string;
  };
}

interface DocumentToSign {
  id: string;
  file_name: string;
  file_path: string;
  document_type: string;
  signedUrl: string;
}

export default function SignSingleContract() {
  const { caseId } = useParams<{ caseId: string }>();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [document, setDocument] = useState<DocumentToSign | null>(null);
  const [fullName, setFullName] = useState("");
  const [agreed, setAgreed] = useState(false);
  
  const canvasRef = useRef<FabricCanvas | null>(null);
  const canvasElementRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (caseId) {
      fetchCaseAndDocument();
    }
  }, [caseId]);

  useEffect(() => {
    if (canvasElementRef.current && !canvasRef.current) {
      const canvas = new FabricCanvas(canvasElementRef.current, {
        isDrawingMode: true,
        width: 500,
        height: 200,
        backgroundColor: '#ffffff',
      });
      
      if (canvas.freeDrawingBrush) {
        canvas.freeDrawingBrush.color = '#000000';
        canvas.freeDrawingBrush.width = 2;
      }
      
      canvasRef.current = canvas;
    }

    return () => {
      if (canvasRef.current) {
        canvasRef.current.dispose();
        canvasRef.current = null;
      }
    };
  }, []);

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
          original_judgment_amount,
          organizations!cases_organization_id_fkey(name)
        `)
        .eq("id", caseId)
        .single();

      if (caseError) throw caseError;

      setCaseDetails({
        ...caseData,
        organization: caseData.organizations,
      });

      // Get user's full name
      const { data: profile } = await supabase
        .from("profiles")
        .select("full_name")
        .eq("id", user.id)
        .single();

      if (profile?.full_name) {
        setFullName(profile.full_name);
      }

      // Fetch unsigned assignment_of_judgment document
      const { data: docs, error: docsError } = await supabase
        .from("documents")
        .select("*")
        .eq("case_id", caseId)
        .eq("document_type", "assignment_of_judgment")
        .is("signed_at", null)
        .order("created_at", { ascending: false })
        .limit(1);

      if (docsError) throw docsError;

      if (!docs || docs.length === 0) {
        toast.error("No contract available for signing");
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
      console.error("Error fetching case/document:", error);
      toast.error("Failed to load contract");
    } finally {
      setLoading(false);
    }
  };

  const clearSignature = () => {
    if (canvasRef.current) {
      canvasRef.current.clear();
      canvasRef.current.backgroundColor = '#ffffff';
      canvasRef.current.renderAll();
    }
  };

  const handleSign = async () => {
    if (!fullName.trim()) {
      toast.error("Please enter your full name");
      return;
    }

    if (!canvasRef.current || canvasRef.current.isEmpty()) {
      toast.error("Please provide your signature");
      return;
    }

    if (!agreed) {
      toast.error("Please agree to the terms");
      return;
    }

    setSigning(true);
    try {
      // Get signature as data URL
      const signatureDataUrl = canvasRef.current.toDataURL({
        format: 'png',
        quality: 1,
        multiplier: 1,
      });

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const signedAt = new Date().toISOString();

      // Update document with signature - include signer_name for easier admin review
      const { error: updateError } = await supabase
        .from("documents")
        .update({
          signed_at: signedAt,
          signed_by: user.id,
          signer_name: fullName,
          signature_data: {
            signedBy: fullName,
            signature: signatureDataUrl,
            signedAt: signedAt,
            userAgent: navigator.userAgent,
          },
        })
        .eq("id", document!.id);

      if (updateError) throw updateError;

      // Check if this is a batch contract (has related_case_ids)
      const { data: docData } = await supabase
        .from("documents")
        .select("related_case_ids")
        .eq("id", document!.id)
        .single();

      // Parse related_case_ids - it's a uuid[] from the database
      const relatedCaseIds: string[] = Array.isArray(docData?.related_case_ids) 
        ? (docData.related_case_ids as string[])
        : [];
      const allCaseIds = relatedCaseIds.length > 0 ? relatedCaseIds : [caseId!];

      // Update all related cases to contract_signed
      for (const id of allCaseIds) {
        await supabase
          .from("cases")
          .update({ status: "contract_signed" })
          .eq("id", id);

        // Log activity for each case
        await supabase.from("case_activities").insert({
          case_id: id,
          activity_type: "contract_signed",
          description: `Contract signed by ${fullName}${relatedCaseIds.length > 1 ? ' (batch contract)' : ''}`,
          performed_by: user.id,
        });
      }

      toast.success("Contract signed successfully!");
      navigate("/creditor/contracts");
    } catch (error: any) {
      console.error("Error signing contract:", error);
      toast.error("Failed to sign contract");
    } finally {
      setSigning(false);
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
            <p className="text-center text-muted-foreground">No contract available</p>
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
          <CardTitle>Sign Assignment of Judgment</CardTitle>
          <CardDescription>
            Case #{caseDetails.case_number} - {caseDetails.debtor_name}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Case Information */}
          <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
            <div>
              <p className="text-sm font-medium">Organization</p>
              <p className="text-sm text-muted-foreground">{caseDetails.organization?.name || "Unknown"}</p>
            </div>
            <div>
              <p className="text-sm font-medium">Judgment Amount</p>
              <p className="text-sm text-muted-foreground">
                ${caseDetails.original_judgment_amount.toLocaleString()}
              </p>
            </div>
          </div>

          <Separator />

          {/* Document Preview */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Document to Sign</h3>
            <DocumentViewer
              fileName={document.file_name}
              fileUrl={document.signedUrl}
              fileType="docx"
            />
          </div>

          <Separator />

          {/* Signing Section */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Sign Document</h3>
            
            {/* Full Name */}
            <div>
              <Label htmlFor="fullName">Full Legal Name</Label>
              <Input
                id="fullName"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full legal name"
              />
            </div>

            {/* Signature Canvas */}
            <div>
              <Label>Signature</Label>
              <div className="border-2 border-dashed border-muted rounded-lg p-4 bg-white">
                <canvas ref={canvasElementRef} />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={clearSignature}
                  className="mt-2"
                >
                  Clear Signature
                </Button>
              </div>
            </div>

            {/* Agreement Checkbox */}
            <div className="flex items-start space-x-2">
              <Checkbox
                id="agreement"
                checked={agreed}
                onCheckedChange={(checked) => setAgreed(checked === true)}
              />
              <label
                htmlFor="agreement"
                className="text-sm leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
              >
                I certify that I am authorized to sign this document on behalf of the organization,
                and I agree to the terms outlined in the Assignment of Judgment.
              </label>
            </div>

            {/* Sign Button */}
            <Button
              onClick={handleSign}
              disabled={signing || !fullName.trim() || !agreed}
              className="w-full"
              size="lg"
            >
              {signing ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Signing...
                </>
              ) : (
                <>
                  <FileText className="h-4 w-4 mr-2" />
                  Sign Contract
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
