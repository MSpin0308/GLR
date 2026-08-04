import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { CheckCircle, XCircle, FileCheck, AlertCircle, Loader2 } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";

interface ActivationCase {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  assignment_type: string;
  organization: {
    name: string;
  };
  contract_signed: boolean;
  acknowledgment_notarized: boolean;
}

export default function CaseActivation() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<ActivationCase[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCase, setSelectedCase] = useState<ActivationCase | null>(null);
  const [actionType, setActionType] = useState<"activate" | "return" | null>(null);
  const [notes, setNotes] = useState("");
  const [processing, setProcessing] = useState(false);

  useEffect(() => {
    fetchReadyCases();
  }, []);

  const fetchReadyCases = async () => {
    try {
      // Fetch cases where notarization has been uploaded or mailed and verified
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          assignment_type,
          organizations!cases_organization_id_fkey(name)
        `)
        .in("status", ["notarization_uploaded", "awaiting_mailed_notarization"])
        .order("updated_at", { ascending: true });

      if (casesError) throw casesError;

      // Check document status for each case
      const casesWithStatus = await Promise.all(
        (casesData || []).map(async (c) => {
          // Check contract is signed
          const { data: contractDoc } = await supabase
            .from("documents")
            .select("id, signed_at")
            .eq("case_id", c.id)
            .eq("document_type", "assignment_of_judgment")
            .not("signed_at", "is", null)
            .maybeSingle();

          // Check acknowledgment is notarized
          const { data: ackDoc } = await supabase
            .from("documents")
            .select("id, notary_status")
            .eq("case_id", c.id)
            .eq("document_type", "acknowledgment_of_assignment")
            .eq("notary_status", "completed")
            .maybeSingle();

          return {
            ...c,
            organization: c.organizations,
            contract_signed: !!contractDoc,
            acknowledgment_notarized: !!ackDoc,
          };
        })
      );

      // Only show cases where BOTH contract is signed AND acknowledgment is notarized
      const readyCases = casesWithStatus.filter(
        c => c.contract_signed && c.acknowledgment_notarized
      );

      setCases(readyCases);
    } catch (error: any) {
      console.error("Error fetching cases:", error);
      toast.error("Failed to load cases");
    } finally {
      setLoading(false);
    }
  };

  const handleActivate = async () => {
    if (!selectedCase) return;
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Get creditor info for notification
      const { data: caseData } = await supabase
        .from("cases")
        .select(`
          creditor_id,
          profiles!cases_creditor_id_fkey(email)
        `)
        .eq("id", selectedCase.id)
        .single();

      // Update case status to active
      const { error: updateError } = await supabase
        .from("cases")
        .update({
          status: "active",
          notes: notes || "Case activated for collection",
        })
        .eq("id", selectedCase.id);

      if (updateError) throw updateError;

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "case_activated",
        description: "Case activated for active collection",
        performed_by: user.id,
      });

      // Notify creditor with correct parameters
      if (caseData?.creditor_id) {
        await supabase.functions.invoke("send-notification", {
          body: {
            user_id: caseData.creditor_id,
            event_type: "case_activated",
            subject: "Your Case is Now Active",
            body: `<p>Great news! Case #${selectedCase.case_number} for <strong>${selectedCase.debtor_name}</strong> has been activated.</p>
                   <p>Amount: $${selectedCase.original_judgment_amount.toLocaleString()}</p>
                   <p>We will begin active pursuit of this judgment immediately. You can track progress in your dashboard.</p>`,
            recipient_email: caseData.profiles?.email,
            metadata: { case_id: selectedCase.id },
          },
        });
      }

      toast.success(`Case ${selectedCase.case_number} activated for collection!`);
      setSelectedCase(null);
      setNotes("");
      setActionType(null);
      fetchReadyCases();
    } catch (error: any) {
      console.error("Error activating case:", error);
      toast.error(error.message || "Failed to activate case");
    } finally {
      setProcessing(false);
    }
  };

  const handleReturn = async () => {
    if (!selectedCase || !notes.trim()) {
      toast.error("Please provide a reason for returning");
      return;
    }
    setProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // Reset acknowledgment notary status
      await supabase
        .from("documents")
        .update({ notary_status: "required" })
        .eq("case_id", selectedCase.id)
        .eq("document_type", "acknowledgment_of_assignment");

      // Update case status back to awaiting notarization
      await supabase
        .from("cases")
        .update({
          status: "awaiting_notarization",
          notes: notes,
        })
        .eq("id", selectedCase.id);

      // Log activity
      await supabase.from("case_activities").insert({
        case_id: selectedCase.id,
        activity_type: "returned_for_renotarization",
        description: `Case returned for re-notarization: ${notes}`,
        performed_by: user.id,
      });

      toast.success(`Case ${selectedCase.case_number} returned for re-notarization`);
      setSelectedCase(null);
      setNotes("");
      setActionType(null);
      fetchReadyCases();
    } catch (error: any) {
      console.error("Error returning case:", error);
      toast.error(error.message || "Failed to return case");
    } finally {
      setProcessing(false);
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Case Activation</h1>
          <p className="text-muted-foreground">
            Activate cases that have completed contract signing and notarization
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Cases Ready for Activation</CardTitle>
            <CardDescription>
              These cases have signed contracts and notarized acknowledgments
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : cases.length === 0 ? (
              <div className="text-center py-8">
                <FileCheck className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-muted-foreground">No cases ready for activation</p>
                <p className="text-sm text-muted-foreground mt-2">
                  Cases will appear here once contracts are signed and acknowledgments are notarized
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case #</TableHead>
                    <TableHead>Organization</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Type</TableHead>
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
                        <Badge variant="outline" className="capitalize">
                          {caseItem.assignment_type}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge className="bg-green-600">
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Ready
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right space-x-2">
                        <Button
                          size="sm"
                          onClick={() => {
                            setSelectedCase(caseItem);
                            setActionType("activate");
                          }}
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Activate
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => {
                            setSelectedCase(caseItem);
                            setActionType("return");
                          }}
                        >
                          <XCircle className="h-4 w-4 mr-1" />
                          Return
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Activation Dialog */}
        <Dialog open={actionType === "activate"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Activate Case</DialogTitle>
              <DialogDescription>
                Activate case {selectedCase?.case_number} for active collection
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Alert>
                <FileCheck className="h-4 w-4" />
                <AlertDescription>
                  This case has a signed contract and notarized acknowledgment. 
                  Activating will begin the collection process.
                </AlertDescription>
              </Alert>
              <div className="p-4 bg-muted rounded-lg space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Debtor:</span>
                  <span className="font-medium">{selectedCase?.debtor_name}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Amount:</span>
                  <span className="font-medium">${selectedCase?.original_judgment_amount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span>Type:</span>
                  <span className="font-medium capitalize">{selectedCase?.assignment_type}</span>
                </div>
              </div>
              <div>
                <Label>Notes (optional)</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="Add any activation notes..."
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)} disabled={processing}>
                Cancel
              </Button>
              <Button onClick={handleActivate} disabled={processing}>
                {processing ? "Activating..." : "Activate Case"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Return Dialog */}
        <Dialog open={actionType === "return"} onOpenChange={() => setActionType(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Return for Re-Notarization</DialogTitle>
              <DialogDescription>
                Return case {selectedCase?.case_number} for re-notarization
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  This will reset the notarization status and the client will need to submit new notarized documents.
                </AlertDescription>
              </Alert>
              <div>
                <Label>Reason for Return *</Label>
                <Textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={3}
                  placeholder="Explain why the documents need to be re-notarized..."
                  required
                />
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setActionType(null)} disabled={processing}>
                Cancel
              </Button>
              <Button 
                variant="destructive" 
                onClick={handleReturn} 
                disabled={processing || !notes.trim()}
              >
                {processing ? "Processing..." : "Return for Re-Notarization"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}