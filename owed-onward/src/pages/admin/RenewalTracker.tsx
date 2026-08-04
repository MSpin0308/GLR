import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Calendar, CheckCircle2, Clock, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { useNavigate } from "react-router-dom";
import { differenceInDays, format, addDays } from "date-fns";

export default function RenewalTracker() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  // Fetch enforcement actions with renewal dates
  const { data: renewals, isLoading } = useQuery({
    queryKey: ["enforcement-renewals"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("enforcement_actions")
        .select(`
          *,
          cases (
            id,
            case_number,
            debtor_name,
            judgment_state,
            original_judgment_amount
          )
        `)
        .not("renewal_due_date", "is", null)
        .order("renewal_due_date", { ascending: true });

      if (error) throw error;
      return data;
    },
  });

  // Fetch judgments approaching statute expiration
  const { data: judgmentExpirations } = useQuery({
    queryKey: ["judgment-expirations"],
    queryFn: async () => {
      // Michigan: 10 years, can renew for another 10
      // Most states: 5-20 years
      const { data, error } = await supabase
        .from("cases")
        .select("*")
        .in("status", ["active", "legal_action", "dormant"])
        .order("judgment_date", { ascending: true });

      if (error) throw error;
      
      // Calculate expiration based on state
      return data?.map(c => {
        let expirationYears = 10; // Default (Michigan)
        if (c.judgment_state === "IN") expirationYears = 10;
        if (c.judgment_state === "IL") expirationYears = 7;
        if (c.judgment_state === "WI") expirationYears = 20;
        if (c.judgment_state === "MN") expirationYears = 10;

        const judgmentDate = new Date(c.judgment_date);
        const expirationDate = new Date(judgmentDate);
        expirationDate.setFullYear(expirationDate.getFullYear() + expirationYears);
        
        return {
          ...c,
          expiration_date: expirationDate.toISOString(),
          days_until_expiration: differenceInDays(expirationDate, new Date()),
        };
      }).filter(c => c.days_until_expiration <= 365 && c.days_until_expiration > -30);
    },
  });

  const updateRenewalMutation = useMutation({
    mutationFn: async ({ id, newDate }: { id: string; newDate: string }) => {
      const { error } = await supabase
        .from("enforcement_actions")
        .update({ renewal_due_date: newDate })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["enforcement-renewals"] });
      toast.success("Renewal date updated");
    },
  });

  const getUrgencyBadge = (daysUntil: number) => {
    if (daysUntil < 0) {
      return <Badge variant="destructive">Overdue</Badge>;
    } else if (daysUntil <= 14) {
      return <Badge variant="destructive">Urgent ({daysUntil} days)</Badge>;
    } else if (daysUntil <= 30) {
      return <Badge className="bg-orange-500">Soon ({daysUntil} days)</Badge>;
    } else if (daysUntil <= 60) {
      return <Badge variant="secondary">{daysUntil} days</Badge>;
    }
    return <Badge variant="outline">{daysUntil} days</Badge>;
  };

  const overdueRenewals = renewals?.filter(r => 
    differenceInDays(new Date(r.renewal_due_date), new Date()) < 0
  ) || [];

  const urgentRenewals = renewals?.filter(r => {
    const days = differenceInDays(new Date(r.renewal_due_date), new Date());
    return days >= 0 && days <= 30;
  }) || [];

  const upcomingRenewals = renewals?.filter(r => {
    const days = differenceInDays(new Date(r.renewal_due_date), new Date());
    return days > 30 && days <= 90;
  }) || [];

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Renewal Tracker</h1>
          <p className="text-muted-foreground">
            Track enforcement renewals and judgment expirations
          </p>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-destructive/10">
                  <AlertTriangle className="h-5 w-5 text-destructive" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{overdueRenewals.length}</p>
                  <p className="text-sm text-muted-foreground">Overdue</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-orange-100">
                  <Clock className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{urgentRenewals.length}</p>
                  <p className="text-sm text-muted-foreground">Due in 30 Days</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-blue-100">
                  <Calendar className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{upcomingRenewals.length}</p>
                  <p className="text-sm text-muted-foreground">Due 30-90 Days</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-yellow-100">
                  <RefreshCw className="h-5 w-5 text-yellow-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{judgmentExpirations?.length || 0}</p>
                  <p className="text-sm text-muted-foreground">Judgments Expiring</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="enforcement" className="space-y-4">
          <TabsList>
            <TabsTrigger value="enforcement">Enforcement Renewals</TabsTrigger>
            <TabsTrigger value="judgments">Judgment Expirations</TabsTrigger>
          </TabsList>

          {/* Enforcement Renewals Tab */}
          <TabsContent value="enforcement">
            <Card>
              <CardHeader>
                <CardTitle>Enforcement Action Renewals</CardTitle>
                <CardDescription>
                  Wage garnishments, liens, and other enforcement actions requiring renewal
                </CardDescription>
              </CardHeader>
              <CardContent>
                {isLoading ? (
                  <p className="text-center py-8 text-muted-foreground">Loading...</p>
                ) : renewals && renewals.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>Action Type</TableHead>
                        <TableHead>Renewal Due</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {renewals.map((renewal: any) => {
                        const daysUntil = differenceInDays(new Date(renewal.renewal_due_date), new Date());
                        return (
                          <TableRow key={renewal.id}>
                            <TableCell>
                              <Button
                                variant="link"
                                className="p-0 h-auto"
                                onClick={() => navigate(`/admin/case/${renewal.case_id}`)}
                              >
                                {renewal.cases?.case_number}
                              </Button>
                            </TableCell>
                            <TableCell>{renewal.cases?.debtor_name}</TableCell>
                            <TableCell>
                              <Badge variant="outline">
                                {renewal.action_type?.replace(/_/g, ' ')}
                              </Badge>
                            </TableCell>
                            <TableCell>
                              {format(new Date(renewal.renewal_due_date), "MMM d, yyyy")}
                            </TableCell>
                            <TableCell>{getUrgencyBadge(daysUntil)}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => {
                                    // Extend by typical renewal period (180 days for garnishments)
                                    const newDate = addDays(new Date(renewal.renewal_due_date), 180);
                                    updateRenewalMutation.mutate({ 
                                      id: renewal.id, 
                                      newDate: newDate.toISOString().split('T')[0]
                                    });
                                  }}
                                >
                                  <CheckCircle2 className="h-4 w-4 mr-1" />
                                  Mark Renewed
                                </Button>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => navigate(`/admin/case/${renewal.case_id}`)}
                                >
                                  View Case
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No enforcement renewals scheduled
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Judgment Expirations Tab */}
          <TabsContent value="judgments">
            <Card>
              <CardHeader>
                <CardTitle>Judgment Expirations</CardTitle>
                <CardDescription>
                  Judgments approaching their statute of limitations expiration
                </CardDescription>
              </CardHeader>
              <CardContent>
                {judgmentExpirations && judgmentExpirations.length > 0 ? (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Case</TableHead>
                        <TableHead>Debtor</TableHead>
                        <TableHead>State</TableHead>
                        <TableHead>Judgment Date</TableHead>
                        <TableHead>Expires</TableHead>
                        <TableHead>Amount</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {judgmentExpirations.map((judgment: any) => (
                        <TableRow key={judgment.id}>
                          <TableCell>
                            <Button
                              variant="link"
                              className="p-0 h-auto"
                              onClick={() => navigate(`/admin/case/${judgment.id}`)}
                            >
                              {judgment.case_number}
                            </Button>
                          </TableCell>
                          <TableCell>{judgment.debtor_name}</TableCell>
                          <TableCell>
                            <Badge variant="outline">{judgment.judgment_state}</Badge>
                          </TableCell>
                          <TableCell>
                            {format(new Date(judgment.judgment_date), "MMM d, yyyy")}
                          </TableCell>
                          <TableCell>
                            {format(new Date(judgment.expiration_date), "MMM d, yyyy")}
                            <br />
                            {getUrgencyBadge(judgment.days_until_expiration)}
                          </TableCell>
                          <TableCell>
                            ${judgment.original_judgment_amount?.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => navigate(`/admin/case/${judgment.id}`)}
                            >
                              Review Case
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                ) : (
                  <p className="text-center py-8 text-muted-foreground">
                    No judgments expiring within the next year
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}