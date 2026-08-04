import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { format, formatDistanceToNow } from "date-fns";
import {
  XCircle,
  Search,
  RotateCcw,
  Archive,
  Eye,
  History,
  RefreshCcw,
} from "lucide-react";
import { getRejectionLabel } from "@/components/admin/RejectCaseDialog";
import { DebtorHistoryDialog } from "@/components/admin/DebtorHistoryDialog";

interface RejectedCase {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_ssn_last4: string | null;
  original_judgment_amount: number;
  judgment_state: string;
  rejection_category: string | null;
  rejection_notes: string | null;
  rejection_client_message: string | null;
  rejection_internal_notes: string | null;
  rejection_date: string | null;
  created_at: string;
  resubmission_count: number;
  last_resubmitted_at: string | null;
  organization: {
    id: string;
    name: string;
    contact_email: string;
  } | null;
  pending_resubmission: boolean;
}

export default function RejectedCases() {
  const navigate = useNavigate();
  const [cases, setCases] = useState<RejectedCase[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [selectedCase, setSelectedCase] = useState<RejectedCase | null>(null);
  const [showRestoreDialog, setShowRestoreDialog] = useState(false);
  const [showArchiveDialog, setShowArchiveDialog] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  
  // Debtor history
  const [showDebtorHistory, setShowDebtorHistory] = useState(false);
  const [selectedDebtor, setSelectedDebtor] = useState<{ name: string; ssn?: string | null }>({ name: "" });

  useEffect(() => {
    fetchRejectedCases();
  }, []);

  const fetchRejectedCases = async () => {
    setIsLoading(true);
    try {
      // First fetch rejected cases
      const { data: casesData, error: casesError } = await supabase
        .from("cases")
        .select(`
          id,
          case_number,
          debtor_name,
          debtor_ssn_last4,
          original_judgment_amount,
          judgment_state,
          rejection_category,
          rejection_notes,
          rejection_client_message,
          rejection_internal_notes,
          rejection_date,
          created_at,
          resubmission_count,
          last_resubmitted_at,
          organization_id,
          organizations(id, name, contact_email)
        `)
        .eq("status", "rejected")
        .order("rejection_date", { ascending: false, nullsFirst: false });

      if (casesError) throw casesError;

      // Now check for pending resubmissions
      const caseIds = casesData?.map(c => c.id) || [];
      let pendingResubmissions: Record<string, boolean> = {};
      
      if (caseIds.length > 0) {
        const { data: resubData } = await supabase
          .from("case_resubmissions")
          .select("case_id")
          .in("case_id", caseIds)
          .is("reviewed_at", null);
        
        resubData?.forEach(r => {
          pendingResubmissions[r.case_id] = true;
        });
      }

      const formattedCases: RejectedCase[] = (casesData || []).map((c: any) => ({
        id: c.id,
        case_number: c.case_number,
        debtor_name: c.debtor_name,
        debtor_ssn_last4: c.debtor_ssn_last4,
        original_judgment_amount: c.original_judgment_amount,
        judgment_state: c.judgment_state,
        rejection_category: c.rejection_category,
        rejection_notes: c.rejection_notes,
        rejection_client_message: c.rejection_client_message,
        rejection_internal_notes: c.rejection_internal_notes,
        rejection_date: c.rejection_date,
        created_at: c.created_at,
        resubmission_count: c.resubmission_count || 0,
        last_resubmitted_at: c.last_resubmitted_at,
        organization: c.organizations,
        pending_resubmission: pendingResubmissions[c.id] || false,
      }));

      setCases(formattedCases);
    } catch (error) {
      console.error("Error fetching rejected cases:", error);
      toast.error("Failed to load rejected cases");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestore = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      const { error } = await supabase
        .from("cases")
        .update({
          status: "pending_review",
          rejection_category: null,
          rejection_notes: null,
          rejection_date: null,
          rejected_by: null,
        })
        .eq("id", selectedCase.id);

      if (error) throw error;

      toast.success(`Case ${selectedCase.case_number} restored to review queue`);
      setShowRestoreDialog(false);
      setSelectedCase(null);
      fetchRejectedCases();
    } catch (error: any) {
      console.error("Error restoring case:", error);
      toast.error(`Failed to restore: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleArchive = async () => {
    if (!selectedCase) return;
    setIsProcessing(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      
      const { error } = await supabase
        .from("cases")
        .update({
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_by: user?.id,
          archived_from_status: "rejected",
          archived_reason: "rejected_permanent",
        })
        .eq("id", selectedCase.id);

      if (error) throw error;

      toast.success(`Case ${selectedCase.case_number} moved to archive`);
      setShowArchiveDialog(false);
      setSelectedCase(null);
      fetchRejectedCases();
    } catch (error: any) {
      console.error("Error archiving case:", error);
      toast.error(`Failed to archive: ${error.message}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const getCategoryBadge = (category: string | null) => {
    if (!category) return <Badge variant="outline">Unknown</Badge>;
    
    const colorMap: Record<string, string> = {
      incomplete_documentation: "bg-yellow-100 text-yellow-800",
      judgment_too_old: "bg-orange-100 text-orange-800",
      unsupported_state: "bg-gray-100 text-gray-800",
      bankruptcy_filing: "bg-red-100 text-red-800",
      debtor_deceased: "bg-gray-100 text-gray-800",
      debtor_out_of_country: "bg-blue-100 text-blue-800",
      low_judgment_amount: "bg-amber-100 text-amber-800",
      previously_assigned: "bg-purple-100 text-purple-800",
      duplicate_case: "bg-indigo-100 text-indigo-800",
      insufficient_debtor_info: "bg-yellow-100 text-yellow-800",
      other: "bg-gray-100 text-gray-800",
    };

    return (
      <Badge className={colorMap[category] || "bg-gray-100 text-gray-800"}>
        {getRejectionLabel(category)}
      </Badge>
    );
  };

  // Get unique categories for filter
  const uniqueCategories = [...new Set(cases.map(c => c.rejection_category).filter(Boolean))] as string[];

  // Filter cases
  const filteredCases = cases.filter((c) => {
    const matchesSearch =
      c.case_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.debtor_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (c.organization?.name || "").toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === "all" || c.rejection_category === categoryFilter;

    return matchesSearch && matchesCategory;
  });

  // Stats
  const pendingReviewCount = cases.filter(c => c.pending_resubmission).length;
  const resubmittedCount = cases.filter(c => c.resubmission_count > 0).length;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <XCircle className="h-6 w-6 text-destructive" />
              Rejected Cases
            </h1>
            <p className="text-muted-foreground">
              Manage rejected cases, review resubmissions, and archive permanently
            </p>
          </div>
          <Button variant="outline" onClick={() => navigate("/admin/archived-clients")}>
            <Archive className="h-4 w-4 mr-2" />
            View Archive Center
          </Button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 grid-cols-1 md:grid-cols-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Rejected</CardTitle>
              <XCircle className="h-4 w-4 text-destructive" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{cases.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Pending Re-Review</CardTitle>
              <RefreshCcw className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-amber-600">{pendingReviewCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Resubmitted</CardTitle>
              <RotateCcw className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{resubmittedCount}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Value</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${cases.reduce((sum, c) => sum + c.original_judgment_amount, 0).toLocaleString()}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle>All Rejected Cases</CardTitle>
              <div className="flex gap-2">
                <div className="relative w-64">
                  <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Search cases..."
                    className="pl-8"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                  <SelectTrigger className="w-[200px]">
                    <SelectValue placeholder="Filter by reason" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Reasons</SelectItem>
                    {uniqueCategories.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {getRejectionLabel(cat)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredCases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <XCircle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No rejected cases</p>
                <p className="text-sm">Rejected cases will appear here</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Amount</TableHead>
                    <TableHead>Rejection Reason</TableHead>
                    <TableHead>Rejected</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredCases.map((caseItem) => (
                    <TableRow 
                      key={caseItem.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/admin/cases/${caseItem.id}`)}
                    >
                      <TableCell>
                        <div>
                          <div className="font-medium font-mono text-sm">{caseItem.case_number}</div>
                          <div className="text-sm text-muted-foreground">{caseItem.debtor_name}</div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          {caseItem.organization?.name || "Unknown"}
                        </div>
                      </TableCell>
                      <TableCell>
                        ${caseItem.original_judgment_amount.toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <div className="space-y-1">
                          {getCategoryBadge(caseItem.rejection_category)}
                          {(caseItem.rejection_client_message || caseItem.rejection_notes) && (
                            <p className="text-xs text-muted-foreground max-w-[200px] truncate" title={caseItem.rejection_client_message || caseItem.rejection_notes || ""}>
                              Client: {caseItem.rejection_client_message || caseItem.rejection_notes}
                            </p>
                          )}
                          {caseItem.rejection_internal_notes && (
                            <p className="text-xs text-amber-600 dark:text-amber-400 max-w-[200px] truncate" title={caseItem.rejection_internal_notes}>
                              Internal: {caseItem.rejection_internal_notes}
                            </p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm text-muted-foreground">
                          {caseItem.rejection_date
                            ? formatDistanceToNow(new Date(caseItem.rejection_date), { addSuffix: true })
                            : "Unknown"}
                        </div>
                      </TableCell>
                      <TableCell>
                        {caseItem.pending_resubmission ? (
                          <Badge className="bg-amber-100 text-amber-800">
                            <RefreshCcw className="h-3 w-3 mr-1" />
                            Re-Review Requested
                          </Badge>
                        ) : caseItem.resubmission_count > 0 ? (
                          <Badge variant="outline">
                            Resubmitted {caseItem.resubmission_count}x
                          </Badge>
                        ) : (
                          <Badge variant="secondary">Rejected</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2" onClick={(e) => e.stopPropagation()}>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setSelectedDebtor({
                                name: caseItem.debtor_name,
                                ssn: caseItem.debtor_ssn_last4,
                              });
                              setShowDebtorHistory(true);
                            }}
                            title="View debtor history"
                          >
                            <History className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setSelectedCase(caseItem);
                              setShowRestoreDialog(true);
                            }}
                            title="Restore to review"
                          >
                            <RotateCcw className="h-4 w-4 mr-1" />
                            Restore
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground hover:text-foreground"
                            onClick={() => {
                              setSelectedCase(caseItem);
                              setShowArchiveDialog(true);
                            }}
                            title="Move to archive"
                          >
                            <Archive className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>

        {/* Restore Dialog */}
        <Dialog open={showRestoreDialog} onOpenChange={setShowRestoreDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Restore Case to Review</DialogTitle>
              <DialogDescription>
                This will move case <strong>{selectedCase?.case_number}</strong> back to the review queue.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-muted-foreground">
                The case will appear in the onboarding pipeline for re-review. The rejection reason will be cleared.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowRestoreDialog(false)} disabled={isProcessing}>
                Cancel
              </Button>
              <Button onClick={handleRestore} disabled={isProcessing}>
                {isProcessing ? "Restoring..." : "Restore to Review"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Archive Dialog */}
        <Dialog open={showArchiveDialog} onOpenChange={setShowArchiveDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Archive Case Permanently</DialogTitle>
              <DialogDescription>
                This will move case <strong>{selectedCase?.case_number}</strong> to the archive center.
              </DialogDescription>
            </DialogHeader>
            <div className="py-4">
              <p className="text-sm text-muted-foreground">
                The case will be moved to the archive center where it can be restored later if needed.
              </p>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowArchiveDialog(false)} disabled={isProcessing}>
                Cancel
              </Button>
              <Button variant="secondary" onClick={handleArchive} disabled={isProcessing}>
                {isProcessing ? "Archiving..." : "Move to Archive"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Debtor History Dialog */}
        <DebtorHistoryDialog
          open={showDebtorHistory}
          onOpenChange={setShowDebtorHistory}
          debtorName={selectedDebtor.name}
          ssnLast4={selectedDebtor.ssn}
        />
      </div>
    </DashboardLayout>
  );
}