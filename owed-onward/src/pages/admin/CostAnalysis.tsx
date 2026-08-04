import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from "recharts";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Loader2 } from "lucide-react";

const COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))', 'hsl(var(--chart-1))', 'hsl(var(--chart-2))'];

export default function CostAnalysis() {
  const { data: costsByVendor, isLoading: loadingVendors } = useQuery({
    queryKey: ['cost-by-vendor'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('v_cost_by_vendor')
        .select('*');
      
      if (error) throw error;
      return data;
    },
  });

  const { data: allCosts, isLoading: loadingCosts } = useQuery({
    queryKey: ['all-case-costs'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('case_costs')
        .select('*');
      
      if (error) throw error;
      return data;
    },
  });

  // Calculate cost recovery rate
  const costRecoveryRate = allCosts ? 
    (allCosts.filter(c => c.reimbursable_from_collection).reduce((sum, c) => sum + Number(c.amount), 0) / 
    allCosts.reduce((sum, c) => sum + Number(c.amount), 0) * 100).toFixed(1) : '0';

  // Group costs by type
  const costsByType = allCosts?.reduce((acc, cost) => {
    const type = cost.cost_type || 'Other';
    if (!acc[type]) acc[type] = 0;
    acc[type] += Number(cost.amount);
    return acc;
  }, {} as Record<string, number>);

  const costTypeData = costsByType ? Object.entries(costsByType).map(([name, value]) => ({
    name,
    value: Number(value.toFixed(2))
  })) : [];

  if (loadingVendors || loadingCosts) {
    return (
      <DashboardLayout userRole="admin">
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold">Cost Analysis</h1>
          <p className="text-muted-foreground">Track and analyze case costs by vendor and type</p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Total Costs</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${allCosts?.reduce((sum, c) => sum + Number(c.amount), 0).toLocaleString() || 0}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Across {allCosts?.length || 0} transactions
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Cost Recovery Rate</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{costRecoveryRate}%</div>
              <p className="text-xs text-muted-foreground mt-1">
                Recoverable from collections
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm font-medium">Average Cost</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                ${(allCosts?.reduce((sum, c) => sum + Number(c.amount), 0) / (allCosts?.length || 1)).toFixed(2)}
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Per transaction
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Total Costs by Vendor</CardTitle>
              <CardDescription>Breakdown of spending across service providers</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={costsByVendor || []}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="vendor" />
                  <YAxis />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="total_spent" fill="hsl(var(--primary))" name="Total Spent ($)" />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Cost Distribution by Type</CardTitle>
              <CardDescription>How costs are categorized</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={costTypeData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: $${entry.value}`}
                    outerRadius={80}
                    fill="hsl(var(--primary))"
                    dataKey="value"
                  >
                    {costTypeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Vendor Details</CardTitle>
            <CardDescription>Detailed breakdown of costs by vendor</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Vendor</TableHead>
                  <TableHead className="text-right">Transactions</TableHead>
                  <TableHead className="text-right">Total Spent</TableHead>
                  <TableHead className="text-right">Average Cost</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {costsByVendor?.map((vendor) => (
                  <TableRow key={vendor.vendor}>
                    <TableCell className="font-medium">{vendor.vendor}</TableCell>
                    <TableCell className="text-right">{vendor.transaction_count}</TableCell>
                    <TableCell className="text-right">${Number(vendor.total_spent).toLocaleString()}</TableCell>
                    <TableCell className="text-right">${Number(vendor.avg_cost).toFixed(2)}</TableCell>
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
