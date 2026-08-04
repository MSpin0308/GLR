import { useState, useEffect } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { ArrowLeft, FileText, Check, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface DocumentDetails {
  id: string;
  case_id: string;
  file_name: string;
  document_type: string;
  created_at: string;
  merge_data: any;
  signed_at: string | null;
}

interface CaseDetails {
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  assignment_type: string;
  commission_rate_snapshot: number;
}

export default function ContractSigning() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const caseId = searchParams.get('case_id');
  
  const [documents, setDocuments] = useState<DocumentDetails[]>([]);
  const [caseDetails, setCaseDetails] = useState<CaseDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [agreed, setAgreed] = useState(false);

  useEffect(() => {
    if (caseId) {
      fetchDocuments();
    }
  }, [caseId]);

  const fetchDocuments = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Verify user owns this case
      const { data: caseData, error: caseError } = await supabase
        .from('cases')
        .select('creditor_id, case_number, debtor_name, original_judgment_amount, assignment_type, commission_rate_snapshot')
        .eq('id', caseId)
        .single();

      if (caseError) throw caseError;
      
      // Check if user is creditor OR admin/staff
      const { data: roleData } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .in('role', ['admin', 'staff']);
      
      const isStaffOrAdmin = roleData && roleData.length > 0;
      if (caseData?.creditor_id !== user.id && !isStaffOrAdmin) {
        throw new Error("Unauthorized to view these contracts");
      }

      setCaseDetails(caseData);

      // Fetch contract documents for this case
      const { data: docs, error: docsError } = await supabase
        .from("documents")
        .select('id, case_id, file_name, document_type, created_at, merge_data, signed_at')
        .eq('case_id', caseId)
        .in('document_type', ['assignment_of_judgment', 'acknowledgment_of_assignment', 'schedule_a'])
        .order('created_at', { ascending: false });

      if (docsError) throw docsError;
      
      if (!docs || docs.length === 0) {
        throw new Error("No contract documents found for this case");
      }

      setDocuments(docs);
    } catch (error: any) {
      console.error("Error fetching documents:", error);
      toast.error(error.message || "Failed to load documents");
      navigate("/creditor");
    } finally {
      setLoading(false);
    }
  };

  const handleSign = async () => {
    if (!caseId || !agreed || documents.length === 0) return;
    setSigning(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const signatureData = {
        ip_address: 'unknown',
        user_agent: navigator.userAgent,
        timestamp: new Date().toISOString()
      };

      // Sign ALL documents at once
      const { error: docError } = await supabase
        .from('documents')
        .update({
          signed_at: new Date().toISOString(),
          signed_by: user.id,
          signature_data: signatureData
        })
        .in('id', documents.map(d => d.id));

      if (docError) throw docError;

      // Update case status to contract_signed
      const { error: caseError } = await supabase
        .from('cases')
        .update({ status: 'contract_signed' })
        .eq('id', caseId);

      if (caseError) throw caseError;

      toast.success("Both documents signed successfully!");
      navigate("/creditor");
    } catch (error: any) {
      console.error("Error signing documents:", error);
      toast.error(error.message || "Failed to sign documents");
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="text-lg text-muted-foreground">Loading contract...</div>
        </div>
      </div>
    );
  }

  if (!caseDetails || documents.length === 0) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Card className="max-w-md">
          <CardHeader>
            <CardTitle className="text-destructive">Documents Not Found</CardTitle>
          </CardHeader>
          <CardContent>
            <Button onClick={() => navigate("/creditor")}>Return to Dashboard</Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const allSigned = documents.every(d => d.signed_at);
  const mainContract = documents.find(d => d.document_type === 'assignment_of_judgment');
  const acknowledgment = documents.find(d => d.document_type === 'acknowledgment_of_assignment');

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <Button variant="ghost" onClick={() => navigate("/creditor")}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Dashboard
        </Button>

        {allSigned && (
          <Alert>
            <Check className="h-4 w-4" />
            <AlertDescription>
              All documents were signed on {new Date(documents[0].signed_at!).toLocaleDateString()} at {new Date(documents[0].signed_at!).toLocaleTimeString()}
            </AlertDescription>
          </Alert>
        )}

        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle className="text-2xl">Contract Signing Package</CardTitle>
                <CardDescription>Case {caseDetails.case_number} - {documents.length} documents require signature</CardDescription>
              </div>
              <Badge variant={allSigned ? "default" : "secondary"}>
                {allSigned ? "All Signed" : "Pending Signatures"}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Case Summary */}
            <div className="bg-muted p-6 rounded-lg space-y-4">
              <h3 className="font-semibold text-lg">Case Summary</h3>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground">Debtor Name</p>
                  <p className="font-medium">{caseDetails.debtor_name}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Judgment Amount</p>
                  <p className="font-medium">${caseDetails.original_judgment_amount.toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Assignment Type</p>
                  <p className="font-medium capitalize">{caseDetails.assignment_type}</p>
                </div>
                <div>
                  <p className="text-muted-foreground">Commission Rate</p>
                  <p className="font-medium">{caseDetails.commission_rate_snapshot}%</p>
                </div>
              </div>
            </div>

            <Separator />

            {/* Document List */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Documents to Sign</h3>
              <div className="space-y-3">
                {mainContract && (
                  <div className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">Main Assignment Contract</p>
                        <p className="text-sm text-muted-foreground">{mainContract.file_name}</p>
                      </div>
                      <Badge variant={mainContract.signed_at ? "default" : "secondary"}>
                        {mainContract.signed_at ? <><Check className="h-3 w-3 mr-1" />Signed</> : "Pending"}
                      </Badge>
                    </div>
                  </div>
                )}
                {acknowledgment && (
                  <div className="border rounded-lg p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium">Acknowledgment of Assignment</p>
                        <p className="text-sm text-muted-foreground">{acknowledgment.file_name}</p>
                        <p className="text-xs text-muted-foreground mt-1">(Required for court filing)</p>
                      </div>
                      <Badge variant={acknowledgment.signed_at ? "default" : "secondary"}>
                        {acknowledgment.signed_at ? <><Check className="h-3 w-3 mr-1" />Signed</> : "Pending"}
                      </Badge>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <Separator />

            {/* Key Terms */}
            <div className="space-y-4">
              <h3 className="font-semibold text-lg">Key Terms</h3>
              <div className="space-y-3 text-sm">
                <div className="flex gap-3">
                  <div className="mt-1">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Assignment of Rights</p>
                    <p className="text-muted-foreground">
                      You are assigning your rights to collect on this judgment to our company for professional collection services.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-1">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Commission Structure</p>
                    <p className="text-muted-foreground">
                      {caseDetails.assignment_type === 'contingency' 
                        ? `You will receive ${100 - caseDetails.commission_rate_snapshot}% of all successfully collected amounts after recoverable costs are deducted.`
                        : 'This is an outright purchase of the judgment debt.'}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-1">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Court Filing</p>
                    <p className="text-muted-foreground">
                      The Acknowledgment of Assignment will be filed with the court to officially record the transfer of judgment rights.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3">
                  <div className="mt-1">
                    <div className="h-2 w-2 rounded-full bg-primary" />
                  </div>
                  <div>
                    <p className="font-medium">Notarization Required</p>
                    <p className="text-muted-foreground">
                      Both documents will be sent to a notary service for official notarization after you sign them electronically.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <Separator />

            {!allSigned && (
              <>
                <Separator />

                {/* Agreement Checkbox */}
                <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
                  <div className="flex items-start space-x-3">
                    <AlertCircle className="h-5 w-5 text-yellow-600 mt-0.5" />
                    <div className="space-y-3 flex-1">
                      <p className="text-sm text-yellow-900 font-medium">
                        Electronic Signature Agreement
                      </p>
                      <div className="flex items-start space-x-2">
                        <Checkbox
                          id="agree"
                          checked={agreed}
                          onCheckedChange={(checked) => setAgreed(checked as boolean)}
                        />
                        <Label htmlFor="agree" className="text-sm text-yellow-900 leading-relaxed cursor-pointer">
                          I have read and agree to the terms of BOTH documents (Main Contract and Acknowledgment of Assignment). 
                          I understand that by clicking "Sign All Documents" below, I am providing my electronic signature for BOTH documents, 
                          which has the same legal effect as a handwritten signature. I authorize the company to pursue collection on this judgment 
                          and to file the Acknowledgment with the court.
                        </Label>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Sign Button */}
                <div className="flex justify-end">
                  <Button
                    size="lg"
                    onClick={handleSign}
                    disabled={!agreed || signing}
                  >
                    <FileText className="h-5 w-5 mr-2" />
                    {signing ? "Signing All Documents..." : "Sign All Documents"}
                  </Button>
                </div>
              </>
            )}

            {allSigned && (
              <Alert>
                <Check className="h-4 w-4" />
                <AlertDescription>
                  All documents successfully signed. They will now be sent for notarization. You will receive email confirmations 
                  once the notarization process is complete and the case is activated for collection.
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
