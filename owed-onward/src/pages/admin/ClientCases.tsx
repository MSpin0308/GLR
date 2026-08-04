import { useEffect, useState } from "react";
import { useNavigate, useParams, useLocation } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { WorkflowBadge } from "@/components/ui/workflow-badge";
import { ChevronRight, Trash2, Users, AlertTriangle, Trophy, Clock } from "lucide-react";
import { toast } from "sonner";
import { DeleteCaseDialog } from "@/components/admin/DeleteCaseDialog";

interface Case {
  id: string;
  case_number: string;
  debtor_name: string;
  debtor_master_id: string | null;
  status: string;
  original_judgment_amount: number;
  judgment_date: string;
  judgment_state: string;
  created_at: string;
  submitted_at: string;
  has_conflict: boolean;
  conflict_status: 'precedence' | 'queued' | null;
  queue_position: number | null;
}

export default function ClientCases() {
  const navigate = useNavigate();
  const { clientId } = useParams();
  const location = useLocation();
  const clientName = location.state?.clientName || "Client";
  
  const [cases, setCases] = useState<Case[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);

  useEffect(() => {
    if (clientId) {
      fetchClientCases();
    }
  }, [clientId]);

  const fetchClientCases = async () => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase
        .from("cases")
        .select("*, submitted_at")
        .eq("organization_id", clientId)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Check for conflicts on each case
      const casesWithConflicts = await Promise.all(
        (data || []).map(async (caseItem) => {
          let hasConflict = false;
          let conflictStatus: 'precedence' | 'queued' | null = null;
          let queuePosition: number | null = null;

          if (caseItem.debtor_master_id) {
            // Find all cases with same debtor_master_id from other orgs
            const { data: conflictingCases } = await supabase
              .from("cases")
              .select("id, submitted_at, organization_id")
              .eq("debtor_master_id", caseItem.debtor_master_id)
              .neq("organization_id", clientId)
              .in("status", ["active", "pending_review", "contract_pending", "contract_signed"]);

            if (conflictingCases && conflictingCases.length > 0) {
              hasConflict = true;
              
              // Determine precedence - earliest submitted_at wins
              const allSubmitDates = [
                { id: caseItem.id, submitted_at: caseItem.submitted_at },
                ...conflictingCases.map(c => ({ id: c.id, submitted_at: c.submitted_at }))
              ].sort((a, b) => new Date(a.submitted_at).getTime() - new Date(b.submitted_at).getTime());

              if (allSubmitDates[0].id === caseItem.id) {
                conflictStatus = 'precedence';
              } else {
                conflictStatus = 'queued';
                queuePosition = allSubmitDates.findIndex(c => c.id === caseItem.id);
              }
            }
          }

          return {
            ...caseItem,
            has_conflict: hasConflict,
            conflict_status: conflictStatus,
            queue_position: queuePosition,
          };
        })
      );

      setCases(casesWithConflicts);
    } catch (error: any) {
      console.error("Error fetching cases:", error);
      toast.error("Failed to load cases");
    } finally {
      setIsLoading(false);
    }
  };

  // Filter out withdrawn/rejected for stats
  const activeCasesList = cases.filter(c => !["withdrawn", "rejected"].includes(c.status));
  const conflictCases = cases.filter(c => c.has_conflict);

  const handleDeleteClick = (e: React.MouseEvent, caseItem: Case) => {
    e.stopPropagation();
    setSelectedCase(caseItem);
    setDeleteDialogOpen(true);
  };

  const canDelete = (status: string) => {
    return ["withdrawn", "rejected"].includes(status);
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      {/* Breadcrumbs */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/admin/client-directory">Clients</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator>
            <ChevronRight className="h-4 w-4" />
          </BreadcrumbSeparator>
          <BreadcrumbItem>
            <BreadcrumbPage>{clientName}</BreadcrumbPage>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>

      <div>
        <h1 className="text-3xl font-bold">{clientName}</h1>
        <p className="text-muted-foreground">All Cases</p>
      </div>

      {/* Summary Stats - exclude withdrawn/rejected */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeCasesList.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Active</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {activeCasesList.filter((c) => c.status === "active").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Pending Review</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {activeCasesList.filter((c) => c.status === "pending_review").length}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Value</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${activeCasesList.reduce((sum, c) => sum + Number(c.original_judgment_amount || 0), 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className={conflictCases.length > 0 ? "border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20" : ""}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-1">
              <Users className={`h-4 w-4 ${conflictCases.length > 0 ? "text-amber-600" : "text-muted-foreground"}`} />
              Conflicts
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${conflictCases.length > 0 ? "text-amber-600" : ""}`}>
              {conflictCases.length}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Cases Table */}
      <Card>
        <CardHeader>
          <CardTitle>Case List</CardTitle>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            {isLoading ? (
              <div className="text-center py-8">Loading cases...</div>
            ) : cases.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No cases found for this client
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Case Number</TableHead>
                    <TableHead>Debtor Name</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Judgment Amount</TableHead>
                    <TableHead>Judgment Date</TableHead>
                    <TableHead>Submitted</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {cases.map((case_) => (
                    <TableRow 
                      key={case_.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => navigate(`/admin/cases/${case_.id}`, { 
                        state: { fromClientCases: true, clientName } 
                      })}
                    >
                      <TableCell className="font-medium">{case_.case_number}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {case_.debtor_name}
                          {case_.has_conflict && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge 
                                  variant="outline" 
                                  className={`gap-1 text-[10px] ${
                                    case_.conflict_status === 'precedence' 
                                      ? 'border-green-300 bg-green-50 text-green-700 dark:border-green-700 dark:bg-green-950/30 dark:text-green-400'
                                      : 'border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400'
                                  }`}
                                >
                                  {case_.conflict_status === 'precedence' ? (
                                    <>
                                      <Trophy className="h-3 w-3" />
                                      1st
                                    </>
                                  ) : (
                                    <>
                                      <Clock className="h-3 w-3" />
                                      #{case_.queue_position}
                                    </>
                                  )}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>
                                  {case_.conflict_status === 'precedence' 
                                    ? 'This case has priority - filed first among conflicting cases'
                                    : `Queued at position #${case_.queue_position} - waiting for prior enforcement to complete`
                                  }
                                </p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>{case_.judgment_state}</TableCell>
                      <TableCell>
                        <WorkflowBadge status={case_.status} />
                      </TableCell>
                      <TableCell className="text-right">
                        ${Number(case_.original_judgment_amount).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {new Date(case_.judgment_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {new Date(case_.created_at).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {canDelete(case_.status) && (
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-destructive hover:text-destructive hover:bg-destructive/10"
                            onClick={(e) => handleDeleteClick(e, case_)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </TooltipProvider>
        </CardContent>
      </Card>
    </div>

    {/* Delete Dialog */}
    {selectedCase && (
      <DeleteCaseDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        caseId={selectedCase.id}
        caseNumber={selectedCase.case_number}
        onDeleteSuccess={fetchClientCases}
      />
    )}
    </DashboardLayout>
  );
}