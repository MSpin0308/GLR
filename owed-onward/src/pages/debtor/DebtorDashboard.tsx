import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HeroCard } from "@/components/ui/hero-card";
import { StatCard } from "@/components/ui/stat-card";
import { ActionButton } from "@/components/dashboard/ActionButton";
import { Button } from "@/components/ui/button";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { useNavigate } from "react-router-dom";
import { DollarSign, FileText, CreditCard, History, Check } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";
import CaseActivityTimeline from "@/components/CaseActivityTimeline";
import EnforcementStatusCards from "@/components/creditor/EnforcementStatusCards";

const DebtorDashboard = () => {
  const navigate = useNavigate();
  const [balance, setBalance] = useState({
    principal: 0,
    interest: 0,
    costs: 0,
    total: 0,
  });
  const [caseId, setCaseId] = useState<string | null>(null);
  const [totalPaid, setTotalPaid] = useState(0);

  useEffect(() => {
    const fetchBalance = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: caseData } = await supabase
        .from("cases")
        .select("id")
        .eq("debtor_id", user.id)
        .single();

      if (caseData) {
        setCaseId(caseData.id);

        const { data: balanceData } = await supabase
          .from("balance_ledger")
          .select("*")
          .eq("case_id", caseData.id)
          .order("transaction_date", { ascending: false })
          .limit(1)
          .single();

        if (balanceData) {
          setBalance({
            principal: Number(balanceData.balance_principal),
            interest: Number(balanceData.balance_interest),
            costs: Number(balanceData.balance_costs),
            total: Number(balanceData.balance_total),
          });
        }

        // Fetch total paid from collections
        const { data: collections } = await supabase
          .from("collections")
          .select("amount_collected")
          .eq("case_id", caseData.id);

        if (collections) {
          const total = collections.reduce((sum, c) => sum + Number(c.amount_collected), 0);
          setTotalPaid(total);
        }
      }
    };

    fetchBalance();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  const pieData = [
    { name: "Principal", value: balance.principal, color: "hsl(var(--primary))" },
    { name: "Interest", value: balance.interest, color: "hsl(var(--accent))" },
    { name: "Costs", value: balance.costs, color: "hsl(var(--muted-foreground))" },
  ];

  const percentPaid = balance.total > 0 ? ((totalPaid / balance.total) * 100).toFixed(1) : 0;

  return (
    <DashboardLayout userRole="debtor">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold tracking-tight">Your Case Status</h1>
          <p className="text-muted-foreground mt-1">Manage your payments and view balance</p>
        </div>

        {/* Hero Balance Card */}
        <HeroCard
          title="Total Balance Due"
          value={`$${(balance?.total || 0).toLocaleString()}`}
          subtitle={`${percentPaid}% of total debt paid`}
          actions={
            <>
              <ActionButton
                gradient
                icon={<CreditCard className="h-4 w-4" />}
                onClick={() => navigate("/debtor/pay")}
              >
                Make Payment
              </ActionButton>
              <ActionButton
                variant="secondary"
                icon={<History className="h-4 w-4" />}
                onClick={() => navigate("/debtor/history")}
              >
                Payment History
              </ActionButton>
            </>
          }
        />

        {/* Balance Breakdown Chart & Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Pie Chart */}
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Balance Breakdown</CardTitle>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={(entry) => `${entry.name}: $${(entry?.value || 0).toLocaleString()}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => `$${value.toLocaleString()}`} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Stats Column */}
          <div className="space-y-4">
            <StatCard
              title="Principal Balance"
              value={`$${(balance?.principal || 0).toLocaleString()}`}
              icon={<DollarSign className="h-5 w-5" />}
              subtitle="Original judgment amount"
            />
            <StatCard
              title="Interest Accrued"
              value={`$${(balance?.interest || 0).toLocaleString()}`}
              icon={<DollarSign className="h-5 w-5" />}
              subtitle="Accumulated interest"
            />
            <StatCard
              title="Additional Costs"
              value={`$${balance.costs.toLocaleString()}`}
              icon={<FileText className="h-5 w-5" />}
              subtitle="Legal and collection fees"
            />
          </div>
        </div>

        {/* Payment Information */}
        <Card className="shadow-card bg-gradient-to-br from-accent/5 to-background border-accent/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Check className="h-5 w-5 text-accent" />
              Payment Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-background rounded-lg border">
                <div>
                  <p className="font-semibold">Total Paid</p>
                  <p className="text-sm text-muted-foreground">{percentPaid}% of total balance</p>
                </div>
                <p className="text-xl font-bold text-accent">${totalPaid.toLocaleString()}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Phase 5.2: Debtor Transparency */}
        {caseId && (
          <>
            {/* Activity Timeline */}
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle>Case Activity</CardTitle>
                <p className="text-sm text-muted-foreground">Track your case progress</p>
              </CardHeader>
              <CardContent>
                <CaseActivityTimeline caseId={caseId} />
              </CardContent>
            </Card>

            {/* Enforcement Actions */}
            <div className="mt-6">
              <EnforcementStatusCards caseId={caseId} />
            </div>
          </>
        )}

        {/* Action Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ActionButton 
                className="w-full" 
                onClick={() => navigate("/debtor/pay")}
                icon={<CreditCard className="h-4 w-4" />}
              >
                Make a Payment
              </ActionButton>
              <ActionButton 
                className="w-full" 
                variant="outline" 
                onClick={() => navigate("/debtor/history")}
                icon={<History className="h-4 w-4" />}
              >
                View Payment History
              </ActionButton>
              <ActionButton 
                className="w-full" 
                variant="outline" 
                onClick={() => navigate("/debtor/verify")}
                icon={<Check className="h-4 w-4" />}
              >
                Verify Another Case
              </ActionButton>
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle>Payment Plan</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8">
                <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <p className="text-sm text-muted-foreground mb-4">No active payment plan</p>
                <p className="text-xs text-muted-foreground mb-4">
                  If you'd like to set up a monthly payment arrangement, you can request one below. 
                  We'll review your request and get back to you within 1-2 business days.
                </p>
                <Button variant="outline" size="sm" onClick={() => navigate("/debtor/pay")}>
                  Make a One-Time Payment
                </Button>
                <p className="text-xs text-muted-foreground mt-2">Contact us to set up a payment arrangement</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DebtorDashboard;
