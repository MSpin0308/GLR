import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Search, XCircle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { WithdrawCaseDialog } from "@/components/creditor/WithdrawCaseDialog";

interface CaseData {
  id: string;
  case_number: string;
  debtor_name: string;
  original_judgment_amount: number;
  status: string;
  judgment_date: string;
  submitted_at: string;
  judgment_state: string;
  commission_rate_snapshot: number | null;
  assignment_type: string | null;
  withdrawal_reason: string | null;
  withdrawn_at: string | null;
}

const statusConfig = {
  pending_review: { label: "Pending Review", variant: "secondary" as const, color: "bg-yellow-100 text-yellow-800" },
  contract_pending: { label: "Contract Pending", variant: "outline" as const, color: "bg-blue-100 text-blue-800" },
  contract_signed: { label: "Contract Signed", variant: "outline" as const, color: "bg-indigo-100 text-indigo-800" },
  active: { label: "Active", variant: "default" as const, color: "bg-green-100 text-green-800" },
  settled: { label: "Settled", variant: "default" as const, color: "bg-emerald-100 text-emerald-800" },
  closed: { label: "Closed", variant: "secondary" as const, color: "bg-gray-100 text-gray-800" },
  dormant: { label: "Dormant", variant: "secondary" as const, color: "bg-orange-100 text-orange-800" },
  legal_action: { label: "Legal Action", variant: "destructive" as const, color: "bg-red-100 text-red-800" },
  rejected: { label: "Rejected", variant: "destructive" as const, color: "bg-red-100 text-red-800" },
  withdrawn: { label: "Withdrawn", variant: "secondary" as const, color: "bg-gray-200 text-gray-700" },
};

export default function MyCases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<CaseData[]>([]);
  const [filteredCases, setFilteredCases] = useState<CaseData[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Withdraw dialog state
  const [withdrawDialogOpen, setWithdrawDialogOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<CaseData | null>(null);

  useEffect(() => {
    fetchCases();
  }, []);

  useEffect(() => {
    filterCases();
  }, [cases, statusFilter, searchQuery]);

  const fetchCases = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      // If admin viewing as client, show all cases; otherwise filter by creditor_id
      const { data: roleData } = await supabase.from("user_roles").select("role").eq("user_id", user.id).maybeSingle();
      
      let caseQuery = supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          original_judgment_amount,
          status,
          judgment_date,
          submitted_at,
          judgment_state,
          commission_rate_snapshot,
          assignment_type,
          withdrawal_reason,
          withdrawn_at
        `);
      
      if (roleData?.role !== "admin") {
        caseQuery = caseQuery.eq("creditor_id", user.id);
      }
      
      const { data, error } = await caseQuery.order("submitted_at", { ascending: false });

      if (error) throw error;
      setCases(data || []);
    } catch (error: any) {
      console.error("Error fetching cases:", error);
      toast.error("Failed to load cases");
    } finally {
      setLoading(false);
    }
  };

  const filterCases = () => {
    let filtered = cases;

    // Filter by status
    if (statusFilter !== "all") {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    // Filter by search query
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(c =>
        c.case_number.toLowerCase().includes(query) ||
        c.debtor_name.toLowerCase().includes(query)
      );
    }

    setFilteredCases(filtered);
  };

  const getStatusBadge = (status: string) => {
    const config = statusConfig[status as keyof typeof statusConfig] || {
      label: status,
      variant: "secondary" as const,
      color: "bg-gray-100 text-gray-800"
    };

    return (
      <Badge variant={config.variant} className={config.color}>
        {config.label}
      </Badge>
    );
  };

  const getStatusSteps = (status: string) => {
    const steps = [
      "pending_review",
      "contract_pending",
      "contract_signed",
      "active",
    ];
    
    const currentIndex = steps.indexOf(status);
    if (currentIndex === -1) return null;

    return (
      <div className="flex items-center gap-2 text-xs">
        {steps.map((step, index) => (
          <div key={step} className="flex items-center">
            <div
              className={`w-2 h-2 rounded-full ${
                index <= currentIndex ? "bg-primary" : "bg-muted"
              }`}
            />
            {index < steps.length - 1 && (
              <div
                className={`w-4 h-0.5 ${
                  index < currentIndex ? "bg-primary" : "bg-muted"
                }`}
              />
            )}
          </div>
        ))}
      </div>
    );
  };

  const handleWithdrawClick = (e: React.MouseEvent, caseItem: CaseData) => {
    e.stopPropagation();
    setSelectedCase(caseItem);
    setWithdrawDialogOpen(true);
  };

  const canWithdraw = (status: string) => {
    return status === "pending_review";
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-7xl mx-auto space-y-6">
        <h1 className="text-3xl font-bold">My Cases</h1>

        <Card>
          <CardHeader>
            <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
              <CardTitle>All Submitted Cases</CardTitle>
              <div className="flex gap-2 w-full md:w-auto">
                <div className="relative flex-1 md:w-64">
                  <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search cases..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8"
                  />
                </div>
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-[180px]">
                    <SelectValue placeholder="Filter by status" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Statuses</SelectItem>
                    <SelectItem value="pending_review">Pending Review</SelectItem>
                    <SelectItem value="contract_pending">Contract Pending</SelectItem>
                    <SelectItem value="contract_signed">Contract Signed</SelectItem>
                    <SelectItem value="active">Active</SelectItem>
                    <SelectItem value="settled">Settled</SelectItem>
                    <SelectItem value="closed">Closed</SelectItem>
                    <SelectItem value="dormant">Dormant</SelectItem>
                    <SelectItem value="legal_action">Legal Action</SelectItem>
                    <SelectItem value="rejected">Rejected</SelectItem>
                    <SelectItem value="withdrawn">Withdrawn</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">
                Loading cases...
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <FileText className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No cases found</p>
                {statusFilter !== "all" || searchQuery ? (
                  <p className="text-sm mt-2">Try adjusting your filters</p>
                ) : (
                  <p className="text-sm mt-2">Submit your first case to get started</p>
                )}
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case Number</TableHead>
                    <TableHead>Debtor</TableHead>
                    <TableHead>Judgment Amount</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Judgment Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progress</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCases.map((caseItem) => (
                    <TableRow 
                      key={caseItem.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/creditor/cases/${caseItem.id}`)}
                    >
                      <TableCell className="font-mono text-sm font-medium">
                        {caseItem.case_number}
                      </TableCell>
                      <TableCell>{caseItem.debtor_name}</TableCell>
                      <TableCell>
                        ${caseItem.original_judgment_amount.toLocaleString('en-US', {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2
                        })}
                      </TableCell>
                      <TableCell>{caseItem.judgment_state}</TableCell>
                      <TableCell>
                        {new Date(caseItem.judgment_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {getStatusBadge(caseItem.status)}
                          {caseItem.status === 'withdrawn' && caseItem.withdrawal_reason && (
                            <p className="text-xs text-muted-foreground italic max-w-[200px] truncate" title={caseItem.withdrawal_reason}>
                              Reason: {caseItem.withdrawal_reason}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        {getStatusSteps(caseItem.status)}
                      </TableCell>
                      <TableCell>
                        {new Date(caseItem.submitted_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {canWithdraw(caseItem.status) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive"
                            onClick={(e) => handleWithdrawClick(e, caseItem)}
                          >
                            <XCircle className="h-4 w-4 mr-1" />
                            Withdraw
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Status Legend */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Status Guide</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Badge className="bg-yellow-100 text-yellow-800">Pending Review</Badge>
                <p className="text-sm text-muted-foreground">Case submitted and awaiting staff review</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-blue-100 text-blue-800">Contract Pending</Badge>
                <p className="text-sm text-muted-foreground">Approved - contracts generated, awaiting your signature</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-indigo-100 text-indigo-800">Contract Signed</Badge>
                <p className="text-sm text-muted-foreground">Signed - awaiting notarization and final activation</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-green-100 text-green-800">Active</Badge>
                <p className="text-sm text-muted-foreground">Activated for collection activities</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-emerald-100 text-emerald-800">Settled</Badge>
                <p className="text-sm text-muted-foreground">Debt fully paid</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-orange-100 text-orange-800">Dormant</Badge>
                <p className="text-sm text-muted-foreground">Temporarily paused, no activity</p>
              </div>
              <div className="space-y-2">
                <Badge className="bg-gray-200 text-gray-700">Withdrawn</Badge>
                <p className="text-sm text-muted-foreground">Case withdrawn by you before approval</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Withdraw Dialog */}
      {selectedCase && (
        <WithdrawCaseDialog
          open={withdrawDialogOpen}
          onOpenChange={setWithdrawDialogOpen}
          caseId={selectedCase.id}
          caseNumber={selectedCase.case_number}
          onWithdrawSuccess={fetchCases}
        />
      )}
    </DashboardLayout>
  );
}
