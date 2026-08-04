import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HeroCard } from "@/components/ui/hero-card";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/dashboard/ActionButton";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { useNavigate } from "react-router-dom";
import { 
  FileText, Users, DollarSign, AlertCircle, FileType, Search, Target, Mail, 
  Stamp, Settings, FileCheck, Inbox, Building, TrendingUp, BookOpen, Activity, 
  MessageSquare, Award, Clock, BarChart3, PieChart, Receipt, Building2
} from "lucide-react";

const AdminDashboard = () => {
  const navigate = useNavigate();
  const [stats, setStats] = useState({
    pendingReview: 0,
    totalCases: 0,
    totalUsers: 0,
    totalCollected: 0,
  });

  // Mock operations chart data
  const operationsData = [
    { name: "Week 1", income: 12, expense: 8 },
    { name: "Week 2", income: 18, expense: 15 },
    { name: "Week 3", income: 14, expense: 10 },
    { name: "Week 4", income: 22, expense: 17 },
  ];

  useEffect(() => {
    const fetchStats = async () => {
      const { count: pendingReview } = await supabase
        .from("cases")
        .select("*", { count: "exact", head: true })
        .eq("status", "pending_review");

      const { count: totalCases } = await supabase
        .from("cases")
        .select("*", { count: "exact", head: true });

      const { count: totalUsers } = await supabase
        .from("profiles")
        .select("*", { count: "exact", head: true });

      const { data: paymentData } = await supabase
        .from("payments")
        .select("amount")
        .eq("payment_status", "completed");

      const totalCollected = paymentData?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

      setStats({
        pendingReview: pendingReview || 0,
        totalCases: totalCases || 0,
        totalUsers: totalUsers || 0,
        totalCollected,
      });
    };

    fetchStats();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="mb-6">
          <h1 className="text-4xl font-bold tracking-tight">Operations Dashboard</h1>
          <p className="text-muted-foreground mt-1">Manage cases, users, and system operations</p>
        </div>

        {/* Hero Stats Row */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <StatCard
            title="Pending Review"
            value={stats.pendingReview}
            icon={<AlertCircle className="h-5 w-5" />}
            trend={stats.pendingReview > 0 ? { value: stats.pendingReview, isPositive: false } : undefined}
            subtitle="Requires attention"
            className={stats.pendingReview > 0 ? "border-destructive/50" : ""}
          />
          <StatCard
            title="Total Cases"
            value={stats.totalCases}
            icon={<FileText className="h-5 w-5" />}
            trend={{ value: 8, isPositive: true }}
            subtitle="vs. last month"
          />
          <StatCard
            title="Total Users"
            value={stats.totalUsers}
            icon={<Users className="h-5 w-5" />}
            trend={{ value: 12, isPositive: true }}
            subtitle="vs. last month"
          />
          <StatCard
            title="Total Collected"
            value={`$${stats.totalCollected.toLocaleString()}`}
            icon={<DollarSign className="h-5 w-5" />}
            trend={{ value: 15.3, isPositive: true }}
            subtitle="vs. last month"
          />
        </div>

        {/* Operations Chart */}
        <CashFlowChart data={operationsData} title="Case Activity Overview" />

        {/* Quick Access Grid - Case Management */}
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <FileText className="h-6 w-6 text-primary" />
            Case Management
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/client-directory")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Building className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Client Management</h3>
                </div>
                <p className="text-sm text-muted-foreground">Manage organizations and members</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/partner-management")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Award className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Partner Management</h3>
                </div>
                <p className="text-sm text-muted-foreground">Manage partner organizations and referrals</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/intake")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-destructive/10 rounded-lg">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                  </div>
                  <h3 className="font-semibold">Intake Queue</h3>
                </div>
                <p className="text-sm text-muted-foreground">Review pending case submissions</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/batch-queue")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <Inbox className="h-5 w-5 text-accent" />
                  </div>
                  <h3 className="font-semibold">Batch Queue</h3>
                </div>
                <p className="text-sm text-muted-foreground">Process bulk case submissions</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/case-activation")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <FileCheck className="h-5 w-5 text-accent" />
                  </div>
                  <h3 className="font-semibold">Case Activation</h3>
                </div>
                <p className="text-sm text-muted-foreground">Activate approved cases</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/contract-review")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <FileCheck className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Contract Review</h3>
                </div>
                <p className="text-sm text-muted-foreground">Review and manage contracts</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/manual-payment")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <DollarSign className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Manual Payment</h3>
                </div>
                <p className="text-sm text-muted-foreground">Record offline payments</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* System Settings & Reports */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* System Settings */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <Settings className="h-6 w-6 text-primary" />
              System Settings
            </h2>
            <Card className="shadow-card">
              <CardContent className="pt-6 space-y-2">
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/business-settings")} icon={<Building2 className="h-4 w-4" />}>
                  Business Settings
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/pricing-management")} icon={<Award className="h-4 w-4" />}>
                  Pricing & Commission
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/interest-rules")} icon={<Clock className="h-4 w-4" />}>
                  Interest Rules
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/cost-catalog")} icon={<DollarSign className="h-4 w-4" />}>
                  Cost Catalog
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/templates")} icon={<FileType className="h-4 w-4" />}>
                  Document Templates
                </ActionButton>
              </CardContent>
            </Card>
          </div>

          {/* Reports & Analytics */}
          <div>
            <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
              <TrendingUp className="h-6 w-6 text-primary" />
              Reports & Analytics
            </h2>
            <Card className="shadow-card">
              <CardContent className="pt-6 space-y-2">
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/leads-inbox")} icon={<MessageSquare className="h-4 w-4" />}>
                  Leads Inbox
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/leads-analytics")} icon={<Target className="h-4 w-4" />}>
                  Leads Analytics
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/payouts")} icon={<DollarSign className="h-4 w-4" />}>
                  Payouts
                </ActionButton>
                <ActionButton className="w-full" variant="outline" onClick={() => navigate("/admin/audit-log")} icon={<Activity className="h-4 w-4" />}>
                  Audit Log
                </ActionButton>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Operations Tools */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/assets")}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-2">
                <Search className="h-5 w-5 text-accent" />
                <h3 className="font-semibold">Asset Discovery</h3>
              </div>
              <p className="text-sm text-muted-foreground">Locate debtor assets</p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/enforcement")}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-2">
                <Target className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Enforcement</h3>
              </div>
              <p className="text-sm text-muted-foreground">Manage enforcement actions</p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/letter-campaigns")}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-2">
                <Mail className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Letter Campaigns</h3>
              </div>
              <p className="text-sm text-muted-foreground">Manage debtor communications</p>
            </CardContent>
          </Card>

          <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/notarization-queue")}>
            <CardContent className="pt-6">
              <div className="flex items-center gap-3 mb-2">
                <Stamp className="h-5 w-5 text-primary" />
                <h3 className="font-semibold">Notarization</h3>
              </div>
              <p className="text-sm text-muted-foreground">Manage notarization queue</p>
            </CardContent>
          </Card>
        </div>

        {/* Reports & Analytics */}
        <div>
          <h2 className="text-2xl font-bold mb-4 flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-primary" />
            Reports & Analytics
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/reports/costs")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Receipt className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Cost Analysis</h3>
                </div>
                <p className="text-sm text-muted-foreground">Track costs by vendor and type</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/reports/enforcement")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-accent/10 rounded-lg">
                    <BarChart3 className="h-5 w-5 text-accent" />
                  </div>
                  <h3 className="font-semibold">Enforcement Analytics</h3>
                </div>
                <p className="text-sm text-muted-foreground">Success rates and performance metrics</p>
              </CardContent>
            </Card>

            <Card className="shadow-card hover:shadow-card-lg transition-shadow cursor-pointer" onClick={() => navigate("/admin/reports/profitability")}>
              <CardContent className="pt-6">
                <div className="flex items-center gap-3 mb-2">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <PieChart className="h-5 w-5 text-primary" />
                  </div>
                  <h3 className="font-semibold">Client Profitability</h3>
                </div>
                <p className="text-sm text-muted-foreground">Revenue and ROI by client</p>
              </CardContent>
            </Card>
          </div>
        </div>

        {/* Marketing & SEO */}
        <Card className="shadow-card bg-gradient-to-br from-accent/5 to-background border-accent/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="h-6 w-6 text-accent" />
              Marketing & SEO
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <ActionButton onClick={() => navigate("/admin/blog")} icon={<BookOpen className="h-4 w-4" />}>
              Blog Manager
            </ActionButton>
            <ActionButton variant="outline" onClick={() => navigate("/admin/seo-metrics")} icon={<Activity className="h-4 w-4" />}>
              SEO & Performance Metrics
            </ActionButton>
          </CardContent>
        </Card>

        {/* View All User Pages */}
        <Card className="shadow-card border-primary/50 bg-primary/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-6 w-6 text-primary" />
              View All User Pages (Admin Access)
            </CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 md:grid-cols-3 gap-3">
            <Button variant="outline" size="sm" onClick={() => navigate("/creditor")}>
              Creditor Dashboard
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/creditor/cases/new")}>
              Submit Case
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/creditor/contracts")}>
              Creditor Contracts
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/debtor")}>
              Debtor Dashboard
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/debtor/verify")}>
              Verify Case
            </Button>
            <Button variant="outline" size="sm" onClick={() => navigate("/debtor/pay")}>
              Make Payment
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default AdminDashboard;
