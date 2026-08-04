import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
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
import { Eye, Edit, Plus, Search } from "lucide-react";
import { calculateBatchScore } from "@/lib/batchScoring";

interface Batch {
  id: string;
  batch_name: string;
  batch_status: string;
  submitted_at: string;
  created_at: string;
  case_count?: number;
}

interface CaseDetail {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
}

export default function BatchHistory() {
  const navigate = useNavigate();
  const [batches, setBatches] = useState<Batch[]>([]);
  const [filteredBatches, setFilteredBatches] = useState<Batch[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedBatch, setSelectedBatch] = useState<Batch | null>(null);
  const [batchCases, setBatchCases] = useState<CaseDetail[]>([]);
  const [batchScore, setBatchScore] = useState<any>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchBatches();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      setFilteredBatches(
        batches.filter(
          (b) =>
            b.batch_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            b.batch_status.toLowerCase().includes(searchTerm.toLowerCase())
        )
      );
    } else {
      setFilteredBatches(batches);
    }
  }, [searchTerm, batches]);

  const fetchBatches = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data: orgMember } = await supabase
        .from("organization_members")
        .select("organization_id")
        .eq("user_id", user.id)
        .single();

      if (!orgMember) throw new Error("No organization found");

      const { data, error } = await supabase
        .from("case_batches")
        .select("*")
        .eq("organization_id", orgMember.organization_id)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get case counts
      const batchesWithCounts = await Promise.all(
        (data || []).map(async (batch) => {
          const { count } = await supabase
            .from("cases")
            .select("*", { count: "exact", head: true })
            .eq("batch_id", batch.id);

          return { ...batch, case_count: count || 0 };
        })
      );

      setBatches(batchesWithCounts);
      setFilteredBatches(batchesWithCounts);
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
      
      // Calculate batch score
      if (data && data.length > 0) {
        const score = calculateBatchScore(data);
        setBatchScore(score);
      }
    } catch (error: any) {
      toast.error("Failed to fetch batch details");
      console.error(error);
    }
  };

  const editBatch = (batchId: string) => {
    navigate(`/creditor/batch-submit?edit=${batchId}`);
  };

  const addMoreCases = (batchId: string) => {
    navigate(`/creditor/batch-submit?batchId=${batchId}`);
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

  const getRiskBadge = (riskLevel: "low" | "medium" | "high") => {
    const colors = {
      low: "bg-green-500/10 text-green-600 border-green-500/20",
      medium: "bg-yellow-500/10 text-yellow-600 border-yellow-500/20",
      high: "bg-red-500/10 text-red-600 border-red-500/20",
    };

    return (
      <Badge className={colors[riskLevel]}>
        {riskLevel.toUpperCase()} RISK
      </Badge>
    );
  };

  if (loading) {
    return <div className="container mx-auto py-8">Loading...</div>;
  }

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-7xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold">Batch History</h1>
          <Button onClick={() => navigate("/creditor/batch-submit")}>
            <Plus className="h-4 w-4 mr-2" />
            New Batch
          </Button>
        </div>

        <Card>
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle>Batch Submission History</CardTitle>
            <Button onClick={() => navigate("/creditor/batch-submit")}>
              <Plus className="h-4 w-4 mr-2" />
              New Batch
            </Button>
          </div>
          <div className="flex gap-2 mt-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search batches..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Batch Name</TableHead>
                <TableHead>Cases</TableHead>
                <TableHead>Created</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredBatches.map((batch) => (
                <TableRow key={batch.id}>
                  <TableCell className="font-medium">{batch.batch_name}</TableCell>
                  <TableCell>{batch.case_count}</TableCell>
                  <TableCell>
                    {new Date(batch.created_at).toLocaleDateString()}
                  </TableCell>
                  <TableCell>{getStatusBadge(batch.batch_status)}</TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => viewBatchDetails(batch)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                      {batch.batch_status === "draft" && (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => editBatch(batch.id)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => addMoreCases(batch.id)}
                          >
                            <Plus className="h-4 w-4" />
                          </Button>
                        </>
                      )}
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-5xl max-h-[80vh] overflow-y-auto">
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
                  <div className="text-sm text-muted-foreground mb-1">Cases</div>
                  <div className="text-2xl font-bold">{batchCases.length}</div>
                </Card>
              </div>
            )}

            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Case Number</TableHead>
                  <TableHead>Debtor</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Score</TableHead>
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
