import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from "recharts";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Loader2 } from "lucide-react";

export default function ClientProfitability() {
  const { data: clientData, isLoading } = useQuery({
    queryKey: ['client-profitability'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_client_profitability')
        .select('*')
        .limit(20);
      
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

  const totalRevenue = clientData?.reduce((sum, c) => sum + Number(c.total_collected), 0) || 0;
  const totalNetToJRS = clientData?.reduce((sum, c) => sum + Number(c.net_to_jrs), 0) || 0;
  const totalCases = clientData?.reduce((sum, c) => sum + Number(c.total_cases), 0) || 0;

  const topClients = clientData?.slice(0, 10) || [];

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Client Profitability</h1>
          <p className="text-muted-foreground">Analyze revenue and performance by client organization</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Collected across all clients
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Net to JRS</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">${totalNetToJRS.toLocaleString()}</div>
              <p className="text-xs text-muted-foreground mt-1">
                After client remittances
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Cases</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{totalCases}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {clientData?.length || 0} clients
              </p>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Top 10 Clients by Revenue</CardTitle>
            <CardDescription>Total collected for each client organization</CardDescription>
          </CardHeader>
          <CardContent>
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={topClients} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis type="number" />
                <YAxis dataKey="client_name" type="category" width={150} />
                <Tooltip />
                <Legend />
                <Bar dataKey="total_collected" fill="hsl(var(--primary))" name="Total Collected ($)" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Client Performance Details</CardTitle>
            <CardDescription>Comprehensive profitability metrics by client</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Client Name</TableHead>
                  <TableHead className="text-right">Cases</TableHead>
                  <TableHead className="text-right">Total Collected</TableHead>
                  <TableHead className="text-right">Net to JRS</TableHead>
                  <TableHead className="text-right">Avg Days to Payment</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {clientData?.map((client) => (
                  <TableRow key={client.organization_id}>
                    <TableCell className="font-medium">{client.client_name}</TableCell>
                    <TableCell className="text-right">{client.total_cases}</TableCell>
                    <TableCell className="text-right">${Number(client.total_collected).toLocaleString()}</TableCell>
                    <TableCell className="text-right">${Number(client.net_to_jrs).toLocaleString()}</TableCell>
                    <TableCell className="text-right">
                      {client.avg_days_to_first_payment ? `${client.avg_days_to_first_payment} days` : 'N/A'}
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
