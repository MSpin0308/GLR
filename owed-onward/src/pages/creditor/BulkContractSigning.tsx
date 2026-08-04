import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FileText, CheckCircle, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

interface PendingContract {
  id: string;
  case_id: string;
  file_name: string;
  created_at: string;
  case: {
    case_number: string;
    debtor_name: string;
    original_judgment_amount: number;
    judgment_state: string;
  };
}

export default function BulkContractSigning() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const batchId = searchParams.get("batchId");
  
  const [contracts, setContracts] = useState<PendingContract[]>([]);
  const [selectedContracts, setSelectedContracts] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [signing, setSigning] = useState(false);
  const [signature, setSignature] = useState("");
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  useEffect(() => {
    fetchPendingContracts();
  }, [batchId]);

  const fetchPendingContracts = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get user's pending contracts
      const { data: cases } = await supabase
        .from("cases")
        .select("id, batch_id")
        .eq("creditor_id", user.id)
        .in("status", ["contract_pending"]);

      if (!cases || cases.length === 0) {
        setContracts([]);
        setLoading(false);
        return;
      }

      let caseIds = cases.map(c => c.id);

      // If batchId is provided, filter to that batch
      if (batchId) {
        caseIds = cases.filter(c => c.batch_id === batchId).map(c => c.id);
      }

      // Fetch contract documents for these cases
      const { data: docs, error } = await supabase
        .from("documents")
        .select(`
          id,
          case_id,
          file_name,
          created_at,
          case:cases!documents_case_id_fkey(
            case_number,
            debtor_name,
            original_judgment_amount,
            judgment_state
          )
        `)
        .in("case_id", caseIds)
        .eq("document_type", "assignment_of_judgment")
        .is("signed_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;

      setContracts(docs as any || []);
    } catch (error: any) {
      console.error("Error fetching contracts:", error);
      toast.error("Failed to load contracts");
    } finally {
      setLoading(false);
    }
  };

  const toggleContract = (contractId: string) => {
    setSelectedContracts(prev =>
      prev.includes(contractId)
        ? prev.filter(id => id !== contractId)
        : [...prev, contractId]
    );
  };

  const selectAll = () => {
    if (selectedContracts.length === contracts.length) {
      setSelectedContracts([]);
    } else {
      setSelectedContracts(contracts.map(c => c.id));
    }
  };

  const handleBulkSign = async () => {
    if (selectedContracts.length === 0) {
      toast.error("Please select at least one contract to sign");
      return;
    }

    if (!signature.trim()) {
      toast.error("Please enter your signature");
      return;
    }

    if (!agreedToTerms) {
      toast.error("Please agree to the terms and conditions");
      return;
    }

    setSigning(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Sign all selected contracts
      for (const contractId of selectedContracts) {
        const { error } = await supabase
          .from("documents")
          .update({
            signed_at: new Date().toISOString(),
            signed_by: user.id,
            signature_data: {
              signature: signature,
              signed_at: new Date().toISOString(),
              ip_address: "browser",
              user_agent: navigator.userAgent
            }
          })
          .eq("id", contractId);

        if (error) {
          console.error("Error signing contract:", error);
          throw error;
        }

        // Update case status to contract_signed
        const contract = contracts.find(c => c.id === contractId);
        if (contract) {
          await supabase
            .from("cases")
            .update({ status: "contract_signed" })
            .eq("id", contract.case_id);
        }
      }

      toast.success(`Successfully signed ${selectedContracts.length} contract(s)`);
      navigate("/creditor/contracts");
    } catch (error: any) {
      console.error("Signing error:", error);
      toast.error(error.message || "Failed to sign contracts");
    } finally {
      setSigning(false);
    }
  };

  if (loading) {
    return (
      <DashboardLayout userRole="creditor">
        <div className="flex items-center justify-center min-h-[400px]">
          <p className="text-muted-foreground">Loading contracts...</p>
        </div>
      </DashboardLayout>
    );
  }

  if (contracts.length === 0) {
    return (
      <DashboardLayout userRole="creditor">
        <Card>
          <CardHeader>
            <CardTitle>Bulk Contract Signing</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col items-center justify-center py-12">
              <CheckCircle className="h-16 w-16 text-green-500 mb-4" />
              <h3 className="text-xl font-semibold mb-2">All Caught Up!</h3>
              <p className="text-muted-foreground text-center">
                You have no pending contracts to sign at this time.
              </p>
              <Button
                className="mt-6"
                onClick={() => navigate("/creditor/contracts")}
              >
                View All Contracts
              </Button>
            </div>
          </CardContent>
        </Card>
      </DashboardLayout>
    );
  }

  const totalValue = contracts
    .filter(c => selectedContracts.includes(c.id))
    .reduce((sum, c) => sum + Number(c.case.original_judgment_amount), 0);

  return (
    <DashboardLayout userRole="creditor">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Bulk Contract Signing</h1>
          <p className="text-muted-foreground mt-2">
            Review and sign multiple contracts at once
          </p>
        </div>

        {/* Summary Card */}
        <Card className="border-primary/20 bg-primary/5">
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Total Contracts</p>
                <p className="text-2xl font-bold">{contracts.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Selected</p>
                <p className="text-2xl font-bold text-primary">{selectedContracts.length}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Total Value (Selected)</p>
                <p className="text-2xl font-bold">${totalValue.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Contracts Table */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <CardTitle>Select Contracts to Sign</CardTitle>
              <Button variant="outline" size="sm" onClick={selectAll}>
                {selectedContracts.length === contracts.length ? "Deselect All" : "Select All"}
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-12"></TableHead>
                  <TableHead>Case Number</TableHead>
                  <TableHead>Debtor</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {contracts.map((contract) => (
                  <TableRow key={contract.id}>
                    <TableCell>
                      <Checkbox
                        checked={selectedContracts.includes(contract.id)}
                        onCheckedChange={() => toggleContract(contract.id)}
                      />
                    </TableCell>
                    <TableCell className="font-medium">
                      {contract.case.case_number}
                    </TableCell>
                    <TableCell>{contract.case.debtor_name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{contract.case.judgment_state}</Badge>
                    </TableCell>
                    <TableCell>
                      ${Number(contract.case.original_judgment_amount).toLocaleString()}
                    </TableCell>
                    <TableCell>
                      {new Date(contract.created_at).toLocaleDateString()}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Signature Section */}
        {selectedContracts.length > 0 && (
          <Card>
            <CardHeader>
              <CardTitle>Signature & Agreement</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="signature">Full Legal Name (Signature) *</Label>
                <Textarea
                  id="signature"
                  placeholder="Type your full legal name"
                  value={signature}
                  onChange={(e) => setSignature(e.target.value)}
                  className="mt-2"
                  rows={3}
                />
              </div>

              <div className="flex items-start space-x-2">
                <Checkbox
                  id="terms"
                  checked={agreedToTerms}
                  onCheckedChange={(checked) => setAgreedToTerms(checked as boolean)}
                />
                <div className="grid gap-1.5 leading-none">
                  <label
                    htmlFor="terms"
                    className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                  >
                    I agree to the terms and conditions
                  </label>
                  <p className="text-sm text-muted-foreground">
                    By signing, you agree to the Assignment of Judgment Agreement and authorize
                    JRS to pursue enforcement actions on the selected cases.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <Button
                  onClick={handleBulkSign}
                  disabled={signing || !signature.trim() || !agreedToTerms}
                  className="flex-1"
                >
                  {signing ? "Signing..." : `Sign ${selectedContracts.length} Contract(s)`}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => navigate("/creditor/contracts")}
                  disabled={signing}
                >
                  Cancel
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
