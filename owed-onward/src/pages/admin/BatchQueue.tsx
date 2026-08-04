import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Eye, CheckCircle, XCircle } from "lucide-react";
import { calculateBatchScore } from "@/lib/batchScoring";

interface Batch {
  id: string;
  batch_name: string;
  batch_status: string;
  submitted_at: string;
  organization_id: string;
  submitted_by: string;
  organization?: { name: string };
  profile?: { full_name: string; email?: string };
  case_count?: number;
  average_score?: number;
  risk_level?: "low" | "medium" | "high";
}

interface CaseDetail {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
  previously_assigned?: boolean;
  has_bankruptcy_filing?: boolean;
  is_default_judgment?: boolean;
}

export default function BatchQueue() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [batchCases, setBatchCases] = useState<CaseDetail[]>([]);
  const [batchScore, setBatchScore] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);

  useEffect(() => {
    fetchBatches();
  }, []);

  const fetchBatches = async () => {
    try {
      const { data, error } = await supabase
        .from("case_batches")
        .select(`
          *,
          organization:organizations(name),
          profile:profiles!case_batches_submitted_by_fkey(full_name)
        `)
        .order("submitted_at", { ascending: false });

      if (error) throw error;

      // Get case counts and scores for each batch
      const batchesWithDetails = await Promise.all(
        (data || []).map(async (batch) => {
          const { data: cases } = await supabase
            .from("cases")
            .select("*")
            .eq("batch_id", batch.id);

          if (cases && cases.length > 0) {
            const scoreData = calculateBatchScore(cases);
            return {
              ...batch,
              case_count: cases.length,
              average_score: scoreData.averageScore,
              risk_level: scoreData.riskLevel,
            };
          }

          return { ...batch, case_count: 0 };
        })
      );

      setBatches(batchesWithDetails);
    } catch (error: any) {
      toast.error("Failed to fetch batches");
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const viewBatchDetails = async (batch: Batch) => {
    setSelectedBatch(batch);
    setDialogOpen(true);

    try {
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .eq("batch_id", batch.id);

      if (error) throw error;
      setBatchCases(data || []);

      // Calculate batch scores
      if (data && data.length > 0) {
        const batchScoreData = calculateBatchScore(data);
        setBatchScore(batchScoreData);
      }
    } catch (error: any) {
      toast.error("Failed to fetch batch cases");
      console.error(error);
    }
  };

  const updateBatchStatus = async (batchId: string, status: string) => {
    try {
      const { data: batch } = await supabase
        .from("case_batches")
        .select("*, organization:organizations(name), profile:profiles!case_batches_submitted_by_fkey(email)")
        .eq("id", batchId)
        .single();

      const { error } = await supabase
        .from("case_batches")
        .update({ 
          batch_status: status,
          reviewed_at: new Date().toISOString(),
        })
        .eq("id", batchId);

      if (error) throw error;

      // Update all cases in batch
      await supabase
        .from("cases")
        .update({ status: status === "approved" ? "active" : "rejected" })
        .eq("batch_id", batchId);

      // Send notification to creditor
      if (batch && batch.profile?.email) {
        await supabase.from("notifications").insert({
          user_id: batch.submitted_by,
          event_type: status === "approved" ? "batch_approved" : "batch_rejected",
          subject: `Batch ${status === "approved" ? "Approved" : "Rejected"}: ${batch.batch_name}`,
          body: `Your batch submission "${batch.batch_name}" has been ${status}.`,
          recipient_email: batch?.profile?.email || batch?.submitted_by || "unknown",
          channel: "email",
          status: "pending",
        });
      }

      toast.success(`Batch ${status} and creditor notified`);
      fetchBatches();
      setDialogOpen(false);
    } catch (error: any) {
      toast.error("Failed to update batch");
      console.error(error);
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, any> = {
      draft: "secondary",
      submitted: "default",
      under_review: "default",
      approved: "default",
      rejected: "destructive",
      partial: "default",
    };

    return <Badge variant={variants[status] || "secondary"}>{status}</Badge>;
  };

  const getRiskBadge = (riskLevel?: "low" | "medium" | "high") => {
    if (!riskLevel) return null;
    
    const colors = {
      low: "bg-green-500/10 text-green-600 border-green-500/20",
      medium: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
      high: "bg-red-500/10 text-red-600 border-red-500/20",
    };

    return (
      <Badge className={colors[riskLevel]}>
        {riskLevel.toUpperCase()}
      </Badge>
    );
  };

  if (loading) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Batch Submission Queue</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Name</TableHead>
                <TableHead>Organization</TableHead>
                <TableHead>Cases</TableHead>
                <TableHead>Avg Score</TableHead>
                <TableHead>Risk</TableHead>
                <TableHead>Submitted</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.batch_name}</TableCell>
                  <TableCell>{batch.organization?.name}</TableCell>
                  <TableCell>{batch.case_count}</TableCell>
                  <TableCell>
                    {batch.average_score !== undefined && (
                      <Badge
                        variant={
                          batch.average_score >= 70
                            ? "default"
                            : batch.average_score >= 50
                              ? "secondary"
                              : "destructive"
                        }
                      >
                        {batch.average_score}
                      </Badge>
                    )}
                  </TableCell>
                  <TableCell>{getRiskBadge(batch.risk_level)}</TableCell>
                  <TableCell>
                    {new Date(batch.submitted_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>{getStatusBadge(batch.batch_status)}</TableCell>
                  <TableCell>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => viewBatchDetails(batch)}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      View
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedBatch?.batch_name}</DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            {batchScore && (
              <div className="grid grid-cols-4 gap-4">
                <Card className="p-4">
                  <div className="text-sm text-muted-foreground mb-1">Average Score</div>
                  <div className="text-2xl font-bold">{batchScore.averageScore}</div>
                </Card>
                <Card className="p-4">
                  <div className="text-sm text-muted-foreground mb-1">Risk Level</div>
                  <div className="mt-2">{getRiskBadge(batchScore.riskLevel)}</div>
                </Card>
                <Card className="p-4">
                  <div className="text-sm text-muted-foreground mb-1">Total Value</div>
                  <div className="text-2xl font-bold">
                    ${batchScore.totalValue.toLocaleString()}
                  </div>
                </Card>
                <Card className="p-4">
                  <div className="text-sm text-muted-foreground mb-1">Case Range</div>
                  <div className="text-sm">
                    <span className="text-green-600 font-medium">{batchScore.highestScore}</span>
                    {" - "}
                    <span className="text-red-600 font-medium">{batchScore.lowestScore}</span>
                  </div>
                </Card>
              </div>
            )}

            <div className="flex justify-between items-center">
              <div>
                <p className="text-sm text-muted-foreground">
                  {batchCases.length} cases in this batch
                </p>
              </div>
              {selectedBatch?.batch_status === "submitted" && (
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => updateBatchStatus(selectedBatch.id, "approved")}
                  >
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Approve All
                  </Button>
                  <Button
                    size="sm"
                    variant="destructive"
                    onClick={() => updateBatchStatus(selectedBatch.id, "rejected")}
                  >
                    <XCircle className="h-4 w-4 mr-2" />
                    Reject All
                  </Button>
                </div>
              )}
            </div>

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case Number</TableHead>
                  <TableHead>Debtor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Flags</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {batchCases.map((caseDetail) => {
                  const caseScore = batchScore?.caseScores.find(
                    (cs: any) => cs.caseId === caseDetail.id
                  );
                  
                  return (
                    <TableRow key={caseDetail.id}>
                      <TableCell>{caseDetail.case_number}</TableCell>
                      <TableCell>{caseDetail.debtor_name}</TableCell>
                      <TableCell>
                        ${caseDetail.original_judgment_amount.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {caseScore && (
                          <Badge
                            variant={
                              caseScore.score >= 70
                                ? "default"
                                : caseScore.score >= 50
                                  ? "secondary"
                                  : "destructive"
                            }
                          >
                            {caseScore.score}
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {caseDetail.previously_assigned && (
                            <Badge variant="destructive" className="text-xs">
                              Previously Assigned
                            </Badge>
                          )}
                          {caseDetail.has_bankruptcy_filing && (
                            <Badge variant="destructive" className="text-xs">
                              Bankruptcy
                            </Badge>
                          )}
                          {caseDetail.is_default_judgment && (
                            <Badge variant="secondary" className="text-xs">
                              Default
                            </Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{getStatusBadge(caseDetail.status)}</TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
