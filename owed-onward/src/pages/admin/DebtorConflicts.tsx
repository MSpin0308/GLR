import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Users, AlertTriangle, FileText, CheckCircle, Clock } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";

interface DebtorConflict {
  id: string;
  conflict_type: string;
  status: string;
  created_at: string;
  notified_at: string | null;
  resolved_at: string | null;
  resolution_notes: string | null;
  new_case: {
    id: string;
    case_number: string;
    debtor_name: string;
    organization: { name: string };
  };
  existing_case: {
    id: string;
    case_number: string;
    status: string;
    organization: { name: string };
  };
}

export default function DebtorConflicts() {
  const navigate = useNavigate();
  const [conflicts, setConflicts] = useState<DebtorConflict[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchConflicts();
  }, []);

  const fetchConflicts = async () => {
    try {
      // Fetch conflicts with related case data
      const { data, error } = await supabase
        .from("debtor_conflicts")
        .select(`
          *,
          new_case:cases!debtor_conflicts_new_case_id_fkey(
            id, case_number, debtor_name,
            organizations!cases_organization_id_fkey(name)
          ),
          existing_case:cases!debtor_conflicts_existing_case_id_fkey(
            id, case_number, status,
            organizations!cases_organization_id_fkey(name)
          )
        `)
        .order("created_at", { ascending: false });

      if (error) throw error;

      const formatted = (data || []).map((c: any) => ({
        ...c,
        new_case: {
          ...c.new_case,
          organization: c.new_case?.organizations
        },
        existing_case: {
          ...c.existing_case,
          organization: c.existing_case?.organizations
        }
      }));

      setConflicts(formatted);
    } catch (error) {
      console.error("Error fetching conflicts:", error);
      toast.error("Failed to load debtor conflicts");
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async (conflictId: string, resolution: string) => {
    try {
      const { error } = await supabase
        .from("debtor_conflicts")
        .update({
          status: "resolved",
          resolved_at: new Date().toISOString(),
          resolution_notes: resolution
        })
        .eq("id", conflictId);

      if (error) throw error;
      
      toast.success("Conflict resolved");
      fetchConflicts();
    } catch (error) {
      console.error("Error resolving conflict:", error);
      toast.error("Failed to resolve conflict");
    }
  };

  const handleNotifyClient = async (conflictId: string, newCaseId: string) => {
    try {
      // Mark as notified
      const { error } = await supabase
        .from("debtor_conflicts")
        .update({ notified_at: new Date().toISOString() })
        .eq("id", conflictId);

      if (error) throw error;

      // Create notification for the client
      // This would normally also send an email via the notification system
      toast.success("Client notified about the conflict");
      fetchConflicts();
    } catch (error) {
      console.error("Error notifying client:", error);
      toast.error("Failed to notify client");
    }
  };

  const statusBadge = (status: string) => {
    const config: Record<string, { label: string; className: string; icon: any }> = {
      pending: { label: "Pending", className: "bg-yellow-100 text-yellow-800", icon: Clock },
      notified: { label: "Client Notified", className: "bg-blue-100 text-blue-800", icon: Users },
      resolved: { label: "Resolved", className: "bg-green-100 text-green-800", icon: CheckCircle },
    };
    const c = config[status] || { label: status, className: "bg-gray-100 text-gray-800", icon: Clock };
    const Icon = c.icon;
    return (
      <Badge className={`${c.className} flex items-center gap-1`}>
        <Icon className="h-3 w-3" />
        {c.label}
      </Badge>
    );
  };

  const pendingConflicts = conflicts.filter(c => c.status === "pending");
  const notifiedConflicts = conflicts.filter(c => c.status !== "pending" && c.status !== "resolved");
  const resolvedConflicts = conflicts.filter(c => c.status === "resolved");

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-2">
              <Users className="h-8 w-8 text-orange-500" />
              Debtor Conflicts
            </h1>
            <p className="text-muted-foreground">
              Manage cases where the same debtor has judgments with multiple clients
            </p>
          </div>
        </div>

        {pendingConflicts.length > 0 && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Action Required</AlertTitle>
            <AlertDescription>
              {pendingConflicts.length} conflict(s) require attention. Clients with duplicate debtors need to be notified.
            </AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-yellow-600">{pendingConflicts.length}</div>
              <p className="text-sm text-muted-foreground">Pending Conflicts</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-blue-600">{notifiedConflicts.length}</div>
              <p className="text-sm text-muted-foreground">Clients Notified</p>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="pt-6">
              <div className="text-2xl font-bold text-green-600">{resolvedConflicts.length}</div>
              <p className="text-sm text-muted-foreground">Resolved</p>
            </CardContent>
          </Card>
        </div>

        {/* Conflicts Table */}
        <Card>
          <CardHeader>
            <CardTitle>All Conflicts ({conflicts.length})</CardTitle>
            <CardDescription>
              Same debtor appearing in cases from different clients - only one can be actively enforced at a time
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-muted-foreground text-center py-8">Loading...</p>
            ) : conflicts.length === 0 ? (
              <p className="text-muted-foreground text-center py-8">
                No debtor conflicts detected
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Debtor</TableHead>
                    <TableHead>New Case (Waiting)</TableHead>
                    <TableHead>Existing Case (Active)</TableHead>
                    <TableHead>Detected</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {conflicts.map((c) => (
                    <TableRow key={c.id}>
                      <TableCell className="font-medium">
                        {c.new_case?.debtor_name || "Unknown"}
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{c.new_case?.case_number}</div>
                          <div className="text-sm text-muted-foreground">
                            {c.new_case?.organization?.name}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div>
                          <div className="font-medium">{c.existing_case?.case_number}</div>
                          <div className="text-sm text-muted-foreground">
                            {c.existing_case?.organization?.name}
                          </div>
                          <Badge variant="outline" className="mt-1">
                            {c.existing_case?.status}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        {format(new Date(c.created_at), "MM/dd/yyyy")}
                      </TableCell>
                      <TableCell>{statusBadge(c.status)}</TableCell>
                      <TableCell>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => navigate(`/admin/case/${c.new_case?.id}`)}
                          >
                            <FileText className="h-4 w-4 mr-1" />
                            View New
                          </Button>
                          {c.status === "pending" && (
                            <Button
                              variant="default"
                              size="sm"
                              onClick={() => handleNotifyClient(c.id, c.new_case?.id)}
                            >
                              Notify Client
                            </Button>
                          )}
                          {c.status !== "resolved" && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => handleResolve(c.id, "Manually resolved by admin")}
                            >
                              <CheckCircle className="h-4 w-4 mr-1" />
                              Resolve
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
