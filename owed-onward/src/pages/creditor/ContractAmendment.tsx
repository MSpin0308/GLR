import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, Plus } from "lucide-react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface ExistingContract {
  id: string;
  created_at: string;
  signed_at: string | null;
  related_case_ids: string[];
  case_count: number;
  assignment_type: string;
}

interface PendingCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
}

const ContractAmendment = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [contracts, setContracts] = useState<ExistingContract[]>([]);
  const [pendingCases, setPendingCases] = useState<PendingCase[]>([]);
  const [selectedContract, setSelectedContract] = useState<ExistingContract | null>(null);
  const [selectedCaseIds, setSelectedCaseIds] = useState<string[]>([]);
  const [showDialog, setShowDialog] = useState(false);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch all signed contracts for this creditor
      const { data: userCases } = await supabase
        .from("cases")
        .select("id, organization_id, assignment_type")
        .eq("creditor_id", user.id);

      const caseIds = userCases?.map(c => c.id) || [];
      const orgId = userCases?.[0]?.organization_id;

      // Fetch signed contracts with related case info
      const { data: docs } = await supabase
        .from("documents")
        .select("*")
        .eq("document_type", "assignment_of_judgment")
        .not("signed_at", "is", null)
        .in("case_id", caseIds)
        .order("signed_at", { ascending: false });

      // Group contracts and count cases
      const contractMap = new Map<string, ExistingContract>();
      docs?.forEach(doc => {
        const relatedIds = Array.isArray(doc.related_case_ids) 
          ? (doc.related_case_ids as string[]) 
          : [];
        if (!contractMap.has(doc.id)) {
          const assignmentType = userCases?.find(c => c.id === doc.case_id)?.assignment_type || 'contingency';
          contractMap.set(doc.id, {
            id: doc.id,
            created_at: doc.created_at,
            signed_at: doc.signed_at,
            related_case_ids: relatedIds,
            case_count: relatedIds.length || 1,
            assignment_type: assignmentType
          });
        }
      });

      setContracts(Array.from(contractMap.values()));

      // Fetch pending cases (approved but no signed contract yet)
      const { data: pending } = await supabase
        .from("cases")
        .select("id, case_number, debtor_name, original_judgment_amount, status")
        .eq("creditor_id", user.id)
        .eq("status", "contract_pending")
        .order("created_at", { ascending: false });

      setPendingCases(pending || []);
    } catch (error: any) {
      console.error("Error fetching data:", error);
      toast.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  const handleSelectContract = (contract: ExistingContract) => {
    setSelectedContract(contract);
    setSelectedCaseIds([]);
    setShowDialog(true);
  };

  const toggleCaseSelection = (caseId: string) => {
    setSelectedCaseIds(prev =>
      prev.includes(caseId)
        ? prev.filter(id => id !== caseId)
        : [...prev, caseId]
    );
  };

  const handleGenerateAmendment = async () => {
    if (!selectedContract || selectedCaseIds.length === 0) return;

    setGenerating(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Determine amendment template based on assignment type
      const templateName = selectedContract.assignment_type === 'outright_purchase'
        ? 'TRUEFIX%Amendment%Outright%'
        : 'TRUEFIX%Amendment%Installment%';

      // Find amendment template
      const { data: template } = await supabase
        .from("document_templates")
        .select("id")
        .ilike("name", templateName)
        .eq("is_active", true)
        .maybeSingle();

      if (!template) {
        toast.error("Amendment template not found. Please contact support.");
        return;
      }

      // Get first case for organization_id
      const { data: firstCase } = await supabase
        .from("cases")
        .select("organization_id")
        .eq("id", selectedCaseIds[0])
        .single();

      // Generate amendment document for the first selected case
      const { data: amendmentDoc, error: genError } = await supabase.functions.invoke(
        "generate-document",
        {
          body: {
            template_id: template.id,
            case_id: selectedCaseIds[0],
            override_fields: {
              parent_contract_id: selectedContract.id,
              related_case_ids: [...selectedContract.related_case_ids, ...selectedCaseIds]
            }
          }
        }
      );

      if (genError) throw genError;

      // Update the new amendment document with parent reference and all case IDs
      const { error: updateError } = await supabase
        .from("documents")
        .update({
          parent_contract_id: selectedContract.id,
          related_case_ids: [...selectedContract.related_case_ids, ...selectedCaseIds],
          organization_id: firstCase?.organization_id
        })
        .eq("id", amendmentDoc.document_id);

      if (updateError) throw updateError;

      // Update new cases to contract_pending status
      const { error: statusError } = await supabase
        .from('cases')
        .update({ status: 'contract_pending' })
        .in('id', selectedCaseIds);

      if (statusError) throw statusError;

      // Generate individual acknowledgments for each new case
      const { data: ackTemplate } = await supabase
        .from("document_templates")
        .select("id")
        .ilike("name", "%Acknowledgment%")
        .eq("is_active", true)
        .maybeSingle();

      if (ackTemplate) {
        for (const caseId of selectedCaseIds) {
          await supabase.functions.invoke("generate-document", {
            body: {
              template_id: ackTemplate.id,
              case_id: caseId
            }
          });
        }
      }

      toast.success(`Amendment created with ${selectedCaseIds.length} additional case(s)`);
      setShowDialog(false);
      setSelectedContract(null);
      setSelectedCaseIds([]);
      fetchData();

    } catch (error: any) {
      console.error("Error generating amendment:", error);
      toast.error(error.message || "Failed to generate amendment");
    } finally {
      setGenerating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto"></div>
          <p className="mt-4 text-muted-foreground">Loading contracts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" onClick={() => navigate("/creditor")}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          <div>
            <h1 className="text-3xl font-bold">Contract Amendments</h1>
            <p className="text-muted-foreground mt-1">
              Add additional cases to existing contracts
            </p>
          </div>
        </div>

        {pendingCases.length === 0 ? (
          <Card>
            <CardContent className="pt-6">
              <p className="text-center text-muted-foreground">
                No pending cases available to add to contracts.
              </p>
            </CardContent>
          </Card>
        ) : (
          <>
            <Card>
              <CardHeader>
                <CardTitle>Pending Cases Available</CardTitle>
                <CardDescription>
                  {pendingCases.length} case(s) ready to be added to existing contracts
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  {pendingCases.map(c => (
                    <div key={c.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-medium">{c.case_number}</p>
                        <p className="text-sm text-muted-foreground">{c.debtor_name}</p>
                      </div>
                      <Badge variant="secondary">
                        ${c.original_judgment_amount.toLocaleString()}
                      </Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Existing Signed Contracts</CardTitle>
                <CardDescription>
                  Select a contract to add cases via amendment
                </CardDescription>
              </CardHeader>
              <CardContent>
                {contracts.length === 0 ? (
                  <p className="text-center text-muted-foreground py-4">
                    No signed contracts found. Complete your first contract signing to enable amendments.
                  </p>
                ) : (
                  <div className="space-y-3">
                    {contracts.map((contract) => (
                      <div
                        key={contract.id}
                        className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-center gap-4">
                          <FileText className="h-5 w-5 text-primary" />
                          <div>
                            <p className="font-medium">
                              Contract signed {new Date(contract.signed_at!).toLocaleDateString()}
                            </p>
                            <p className="text-sm text-muted-foreground">
                              {contract.case_count} case(s) • {contract.assignment_type === 'outright_purchase' ? 'Outright Purchase' : 'Installment'}
                            </p>
                          </div>
                        </div>
                        <Button
                          variant="outline"
                          onClick={() => handleSelectContract(contract)}
                        >
                          <Plus className="mr-2 h-4 w-4" />
                          Add Cases
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        )}

        <Dialog open={showDialog} onOpenChange={setShowDialog}>
          <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Cases to Contract</DialogTitle>
              <DialogDescription>
                Select which pending cases to add to this contract via amendment
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="p-4 bg-muted rounded-lg">
                <p className="text-sm font-medium mb-1">Selected Contract</p>
                <p className="text-sm text-muted-foreground">
                  {selectedContract?.case_count} existing case(s) • Signed {selectedContract?.signed_at && new Date(selectedContract.signed_at).toLocaleDateString()}
                </p>
              </div>

              <div className="space-y-2">
                <p className="text-sm font-medium">Select Cases to Add:</p>
                {pendingCases.map((c) => (
                  <div
                    key={c.id}
                    className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-muted/50"
                  >
                    <Checkbox
                      checked={selectedCaseIds.includes(c.id)}
                      onCheckedChange={() => toggleCaseSelection(c.id)}
                    />
                    <div className="flex-1">
                      <p className="font-medium">{c.case_number}</p>
                      <p className="text-sm text-muted-foreground">{c.debtor_name}</p>
                    </div>
                    <Badge variant="secondary">
                      ${c.original_judgment_amount.toLocaleString()}
                    </Badge>
                  </div>
                ))}
              </div>

              {selectedCaseIds.length > 0 && (
                <div className="p-4 bg-primary/10 border border-primary/30 rounded-lg">
                  <p className="text-sm font-medium text-primary">
                    Amendment will add {selectedCaseIds.length} case(s) to this contract
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    This will generate an amendment document requiring your signature and notarization
                  </p>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowDialog(false)}>
                Cancel
              </Button>
              <Button
                onClick={handleGenerateAmendment}
                disabled={selectedCaseIds.length === 0 || generating}
              >
                {generating ? "Generating..." : `Generate Amendment (${selectedCaseIds.length} cases)`}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
};

export default ContractAmendment;
