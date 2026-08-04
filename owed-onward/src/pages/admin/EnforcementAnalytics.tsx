import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Loader2 } from "lucide-react";

export default function EnforcementAnalytics() {
  const { data: enforcementSuccess, isLoading } = useQuery({
    queryKey: ['enforcement-success'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_enforcement_success')
        .select('*');
      
      if (error) throw error;
      return data;
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  const totalActions = enforcementSuccess?.reduce((sum, e) => sum + Number(e.total_actions), 0) || 0;
  const totalSuccessful = enforcementSuccess?.reduce((sum, e) => sum + Number(e.actions_with_collection), 0) || 0;
  const overallSuccessRate = totalActions > 0 ? ((totalSuccessful / totalActions) * 100).toFixed(1) : '0';

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Enforcement Analytics</h1>
          <p className="text-muted-foreground">Track success rates and effectiveness of enforcement actions</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Enforcement Actions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalActions}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Filed with courts
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Overall Success Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{overallSuccessRate}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                {totalSuccessful} resulted in collection
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Avg Days to Collection</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {enforcementSuccess?.filter(e => e.avg_days_to_collection).length > 0
                  ? (enforcementSuccess
                      .filter(e => e.avg_days_to_collection)
                      .reduce((sum, e) => sum + Number(e.avg_days_to_collection), 0) / 
                      enforcementSuccess.filter(e => e.avg_days_to_collection).length
                    ).toFixed(0)
                  : '0'}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                From filing to first payment
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Success Rate by Action Type</CardTitle>
            <CardDescription>Percentage of enforcement actions resulting in collection</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={enforcementSuccess || []}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="action_type" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="success_rate" fill="hsl(var(--primary))" name="Success Rate (%)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Enforcement Performance Details</CardTitle>
            <CardDescription>Detailed metrics for each enforcement type</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Action Type</TableHead>
                  <TableHead className="text-right">Total Filed</TableHead>
                  <TableHead className="text-right">With Collection</TableHead>
                  <TableHead className="text-right">Success Rate</TableHead>
                  <TableHead className="text-right">Avg Collected</TableHead>
                  <TableHead className="text-right">Avg Days</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {enforcementSuccess?.map((enforcement) => (
                  <TableRow key={enforcement.action_type}>
                    <TableCell className="font-medium">
                      {enforcement.action_type.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                    </TableCell>
                    <TableCell className="text-right">{enforcement.total_actions}</TableCell>
                    <TableCell className="text-right">{enforcement.actions_with_collection}</TableCell>
                    <TableCell className="text-right">{enforcement.success_rate}%</TableCell>
                    <TableCell className="text-right">${Number(enforcement.avg_collected || 0).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      {enforcement.avg_days_to_collection ? `${enforcement.avg_days_to_collection} days` : 'N/A'}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
