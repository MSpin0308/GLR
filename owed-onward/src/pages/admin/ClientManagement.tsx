import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Building2, FileText, DollarSign, TrendingUp, Users, AlertTriangle } from "lucide-react";
import { toast } from "sonner";

interface Client {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string | null;
  created_at: string;
  case_count: number;
  active_cases: number;
  total_amount: number;
  pricing_plan_id: string | null;
  conflict_count: number;
}

export default function ClientManagement() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<Client[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchClients();
  }, []);

  const fetchClients = async () => {
    try {
      setIsLoading(true);
      
      // Fetch all organizations with case counts and totals
      const { data: orgs, error: orgsError } = await supabase
        .from("organizations")
        .select("*")
        .order("created_at", { ascending: false });

      if (orgsError) throw orgsError;

      // For each organization, get case stats and conflict counts
      const clientsWithStats = await Promise.all(
        (orgs || []).map(async (org) => {
          const { data: cases, error: casesError } = await supabase
            .from("cases")
            .select("id, status, original_judgment_amount, debtor_master_id")
            .eq("organization_id", org.id)
            .not("status", "in", '("withdrawn","rejected")');

          if (casesError) {
            console.error("Error fetching cases:", casesError);
            return {
              ...org,
              case_count: 0,
              active_cases: 0,
              total_amount: 0,
              conflict_count: 0,
            };
          }

          const caseCount = cases?.length || 0;
          const activeCases = cases?.filter(c => c.status === 'active').length || 0;
          const totalAmount = cases?.reduce((sum, c) => sum + Number(c.original_judgment_amount || 0), 0) || 0;

          // Check for conflicts - cases where debtor_master_id appears in other org's cases
          let conflictCount = 0;
          const caseIds = cases?.map(c => c.id) || [];
          const debtorMasterIds = cases?.filter(c => c.debtor_master_id).map(c => c.debtor_master_id) || [];
          
          if (debtorMasterIds.length > 0) {
            const { data: conflictingCases } = await supabase
              .from("cases")
              .select("id")
              .in("debtor_master_id", debtorMasterIds)
              .neq("organization_id", org.id)
              .in("status", ["active", "pending_review", "contract_pending", "contract_signed"]);
            
            conflictCount = conflictingCases?.length || 0;
          }

          return {
            ...org,
            case_count: caseCount,
            active_cases: activeCases,
            total_amount: totalAmount,
            conflict_count: conflictCount,
          };
        })
      );

      setClients(clientsWithStats);
    } catch (error: any) {
      console.error("Error fetching clients:", error);
      toast.error("Failed to load clients");
    } finally {
      setIsLoading(false);
    }
  };

  const viewClientCases = (clientId: string, clientName: string) => {
    navigate(`/admin/client/${clientId}/cases`, { state: { clientName } });
  };

  const totalConflicts = clients.reduce((sum, c) => sum + c.conflict_count, 0);

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Client Management</h1>
          <p className="text-muted-foreground">Manage all clients and their cases</p>
        </div>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clients</CardTitle>
            <Building2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{clients.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {clients.reduce((sum, c) => sum + c.case_count, 0)}
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Judgment Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${clients.reduce((sum, c) => sum + c.total_amount, 0).toLocaleString()}
            </div>
          </CardContent>
        </Card>
        <Card className={totalConflicts > 0 ? "border-amber-200 bg-amber-50/50 dark:border-amber-800 dark:bg-amber-950/20" : ""}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cross-Client Conflicts</CardTitle>
            <Users className={`h-4 w-4 ${totalConflicts > 0 ? "text-amber-600" : "text-muted-foreground"}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${totalConflicts > 0 ? "text-amber-600" : ""}`}>
              {totalConflicts}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Clients Table */}
      <Card>
        <CardHeader>
          <CardTitle>All Clients</CardTitle>
        </CardHeader>
        <CardContent>
          <TooltipProvider>
            {isLoading ? (
              <div className="text-center py-8">Loading clients...</div>
            ) : clients.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No clients found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client Name</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead className="text-center">Total Cases</TableHead>
                    <TableHead className="text-center">Active Cases</TableHead>
                    <TableHead className="text-right">Total Judgment Value</TableHead>
                    <TableHead className="text-center">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {clients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell className="font-medium">
                        <div className="flex items-center gap-2">
                          <Building2 className="h-4 w-4 text-muted-foreground" />
                          {client.name}
                          {client.conflict_count > 0 && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <Badge 
                                  variant="outline" 
                                  className="ml-1 gap-1 border-amber-300 bg-amber-50 text-amber-700 dark:border-amber-700 dark:bg-amber-950/30 dark:text-amber-400"
                                >
                                  <AlertTriangle className="h-3 w-3" />
                                  {client.conflict_count}
                                </Badge>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>{client.conflict_count} case{client.conflict_count !== 1 ? 's' : ''} with cross-client conflicts</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-sm">
                          <div>{client.contact_email}</div>
                          {client.contact_phone && (
                            <div className="text-muted-foreground">{client.contact_phone}</div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Badge variant="secondary">{client.case_count}</Badge>
                          {client.case_count > 0 && (
                            <div className="w-full max-w-[60px]">
                              <Progress 
                                value={(client.active_cases / client.case_count) * 100} 
                                className="h-1"
                              />
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <Badge variant={client.active_cases > 0 ? "default" : "outline"}>
                          <TrendingUp className="h-3 w-3 mr-1" />
                          {client.active_cases}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        ${client.total_amount.toLocaleString()}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => viewClientCases(client.id, client.name)}
                        >
                          View Cases
                        </Button>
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
    </DashboardLayout>
  );
}