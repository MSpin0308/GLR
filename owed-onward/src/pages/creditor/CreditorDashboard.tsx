import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { HeroCard } from "@/components/ui/hero-card";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { ActionButton } from "@/components/dashboard/ActionButton";
import { ActivityList } from "@/components/dashboard/ActivityList";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { CashFlowChart } from "@/components/charts/CashFlowChart";
import { FinancialInsights } from "@/components/creditor/FinancialInsights";
import { PartnershipTier } from "@/components/creditor/PartnershipTier";
import { SubmissionPatterns } from "@/components/creditor/SubmissionPatterns";
import { WhiteLabelBranding } from "@/components/creditor/WhiteLabelBranding";
import { PartnershipBenefits } from "@/components/creditor/PartnershipBenefits";
import { SuccessMetrics } from "@/components/creditor/SuccessMetrics";
import { useNavigate } from "react-router-dom";
import { DollarSign, FileText, TrendingUp, Clock, FileCheck, Shield, Upload, FolderOpen, Receipt, Award } from "lucide-react";
import { useOrganizationRole } from "@/hooks/useOrganizationRole";
import { usePartnershipData } from "@/hooks/usePartnershipData";
import { PermissionGate } from "@/components/PermissionGate";
import { Badge } from "@/components/ui/badge";
import { PartnerGate } from "@/components/PartnerGate";
import { IndustryFeatures } from "@/components/creditor/IndustryFeatures";
import { AcknowledgmentActionCard } from "@/components/creditor/AcknowledgmentActionCard";
import { GettingStartedChecklist } from "@/components/creditor/GettingStartedChecklist";

const CreditorDashboard = () => {
  const navigate = useNavigate();
  const { role, canSubmitCases } = useOrganizationRole();
  const { tierInfo, submissionHistory, hasWhiteLabel, loading: partnershipLoading } = usePartnershipData();
  const [stats, setStats] = useState({
    totalCases: 0,
    activeCases: 0,
    totalOwed: 0,
    totalCollected: 0,
  });
  const [pendingContracts, setPendingContracts] = useState<any[]>([]);
  const [clientName, setClientName] = useState<string>("");
  const [pricingInfo, setPricingInfo] = useState<{
    tier_name: string;
    commission_rate: number;
    accepted_cases: number;
    next_tier?: {
      name: string;
      cases_needed: number;
      commission_rate: number;
    };
  } | null>(null);

  // Mock chart data - replace with real data
  const chartData = [
    { name: "Week 1", income: 4000, expense: 2400 },
    { name: "Week 2", income: 3000, expense: 1398 },
    { name: "Week 3", income: 2000, expense: 9800 },
    { name: "Week 4", income: 2780, expense: 3908 },
  ];

  useEffect(() => {
    const fetchStats = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      // Fetch organization name for personalized dashboard
      const { data: memberData } = await supabase
        .from('organization_members')
        .select('organization_id, organizations(name)')
        .eq('user_id', user.id)
        .maybeSingle();
      
      if (memberData?.organizations) {
        setClientName((memberData.organizations as any).name || "");
      } else {
        // Fallback to profile name
        const { data: profileData } = await supabase
          .from('profiles')
          .select('full_name')
          .eq('id', user.id)
          .maybeSingle();
        if (profileData?.full_name) setClientName(profileData.full_name);
      }

      // Check if user's organization is archived and auto-reactivate
      const { data: archivedOrgCheck } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .single();

      if (archivedOrgCheck) {
        const { data: org } = await supabase
          .from('organizations')
          .select('account_status, name')
          .eq('id', archivedOrgCheck.organization_id)
          .single();

        if (org?.account_status === 'archived') {
          // Auto-reactivate the organization
          await supabase
            .from('organizations')
            .update({ 
              account_status: 'pending_submission',
              activated_at: null
            })
            .eq('id', archivedOrgCheck.organization_id);

          // Get user email for notification
          const { data: profile } = await supabase
            .from('profiles')
            .select('email')
            .eq('id', user.id)
            .single();

          if (profile?.email) {
            await supabase.functions.invoke("send-archive-notification", {
              body: {
                type: "reactivated",
                organization_id: archivedOrgCheck.organization_id,
                organization_name: org.name,
                client_email: profile.email,
              },
            });
          }
          console.log("Account reactivated for user:", user.id);
        }
      }

      // Get cases count - exclude withdrawn/rejected
      const { count: totalCases } = await supabase
        .from("cases")
        .select("*", { count: "exact", head: true })
        .eq("creditor_id", user.id)
        .not("status", "in", '("withdrawn","rejected")');

      const { count: activeCases } = await supabase
        .from("cases")
        .select("*", { count: "exact", head: true })
        .eq("creditor_id", user.id)
        .eq("status", "active");

      // Get case IDs first - exclude withdrawn/rejected
      const { data: caseIds } = await supabase
        .from("cases")
        .select("id")
        .eq("creditor_id", user.id)
        .not("status", "in", '("withdrawn","rejected")');

      const caseIdArray = caseIds?.map(c => c.id) || [];

      // Get financial stats from balance_ledger
      const { data: balanceData } = await supabase
        .from("balance_ledger")
        .select("balance_total, case_id")
        .in("case_id", caseIdArray);

      const totalOwed = balanceData?.reduce((sum, b) => sum + Number(b.balance_total), 0) || 0;

      // Get total collected from payments
      const { data: paymentData } = await supabase
        .from("payments")
        .select("amount, case_id")
        .eq("payment_status", "completed")
        .in("case_id", caseIdArray);

      const totalCollected = paymentData?.reduce((sum, p) => sum + Number(p.amount), 0) || 0;

      setStats({
        totalCases: totalCases || 0,
        activeCases: activeCases || 0,
        totalOwed,
        totalCollected,
      });

      // Fetch pending contracts
      const { data: approvedCases } = await supabase
        .from("cases")
        .select("id")
        .eq("creditor_id", user.id)
        .in("status", ["contract_pending", "contract_signed", "active"]);

      const approvedCaseIds = approvedCases?.map(c => c.id) || [];

      if (approvedCaseIds.length > 0) {
        const { data: contracts } = await supabase
          .from("documents")
          .select(`
            id,
            created_at,
            requires_signature,
            case:cases!documents_case_id_fkey(
              case_number,
              debtor_name,
              status
            )
          `)
          .eq('document_type', 'assignment_of_judgment')
          .eq('requires_signature', true)
          .is('signed_at', null)
          .in('case_id', approvedCaseIds)
          .order('created_at', { ascending: false });

        setPendingContracts(contracts || []);
      } else {
        setPendingContracts([]);
      }

      // Fetch pricing information
      const { data: orgMember } = await supabase
        .from('organization_members')
        .select('organization_id')
        .eq('user_id', user.id)
        .single();

      if (orgMember) {
        const { data: commissionData, error: commissionError } = await supabase.functions.invoke(
          'calculate-commission',
          {
            body: { organization_id: orgMember.organization_id }
          }
        );

        if (!commissionError && commissionData) {
          const { data: allPlans } = await supabase
            .from('pricing_plans')
            .select('*')
            .eq('is_active', true)
            .order('tier_min', { ascending: true });

          let nextTierInfo = undefined;
          if (allPlans && allPlans.length > 0) {
            const currentCases = commissionData.accepted_cases || 0;
            const nextTier = allPlans.find(plan => plan.tier_min > currentCases);
            
            if (nextTier) {
              nextTierInfo = {
                name: nextTier.name,
                cases_needed: nextTier.tier_min - currentCases,
                commission_rate: nextTier.share_percent,
              };
            }
          }

          setPricingInfo({
            tier_name: commissionData.pricing_plan?.name || 'N/A',
            commission_rate: commissionData.commission_rate || 0,
            accepted_cases: commissionData.accepted_cases || 0,
            next_tier: nextTierInfo,
          });
        }
      }
    };

    fetchStats();
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    navigate("/auth");
  };

  return (
    <DashboardLayout userRole="creditor">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-3">
            <h1 className="text-4xl font-bold tracking-tight">{clientName ? `${clientName} Dashboard` : "Portfolio Dashboard"}</h1>
            {role && (
              <Badge variant="secondary" className="capitalize">
                <Shield className="h-3 w-3 mr-1" />
                {role}
              </Badge>
            )}
          </div>
        </div>

        {/* Getting Started Checklist */}
        <GettingStartedChecklist />

        {/* Hero Card */}
        <HeroCard
          title="Total Portfolio Value"
          value={`$${stats.totalOwed.toLocaleString()}`}
          subtitle={`${stats.activeCases} active cases`}
          trend={{ value: 8.2, isPositive: true }}
          actions={
            <>
              <ActionButton
                gradient
                icon={<Upload className="h-4 w-4" />}
                onClick={() => navigate("/creditor/cases/new")}
              >
                Submit Case
              </ActionButton>
              <ActionButton
                variant="secondary"
                icon={<FolderOpen className="h-4 w-4" />}
                onClick={() => navigate("/creditor/cases")}
              >
                View Cases
              </ActionButton>
            </>
          }
        />

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard
            title="Total Cases"
            value={stats.totalCases}
            icon={<FileText className="h-5 w-5" />}
            trend={{ value: 12, isPositive: true }}
            subtitle="vs. last month"
          />
          <StatCard
            title="Total Collected"
            value={`$${stats.totalCollected.toLocaleString()}`}
            icon={<DollarSign className="h-5 w-5" />}
            trend={{ value: 5.7, isPositive: true }}
            subtitle="vs. last month"
          />
          <StatCard
            title="Active Cases"
            value={stats.activeCases}
            icon={<Clock className="h-5 w-5" />}
            subtitle="Currently in collection"
          />
        </div>

        {/* Financial Insights & Partnership Components - Balanced Layout */}
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 items-start">
          {/* Left Column */}
          <div className="flex flex-col gap-6">
            <FinancialInsights />
            <PartnerGate>
              {!partnershipLoading && (
                <>
                  <PartnershipTier tierInfo={tierInfo} />
                  <SubmissionPatterns submissionHistory={submissionHistory} />
                </>
              )}
            </PartnerGate>
          </div>
          
          {/* Right Column */}
          <div className="flex flex-col gap-6">
            <CashFlowChart data={chartData} title="Collections Overview" />
            <PartnerGate>
              {!partnershipLoading && (
                <>
                  <WhiteLabelBranding hasWhiteLabel={hasWhiteLabel} />
                  <PartnershipBenefits />
                </>
              )}
            </PartnerGate>
          </div>
        </div>

        {/* Industry-Specific Features */}
        <PartnerGate>
          <IndustryFeatures />
        </PartnerGate>

        {/* Success Metrics - Full Width */}
        <SuccessMetrics />

        {/* Action Required - Pending Contracts */}
        {pendingContracts.length > 0 && (
          <Card className="shadow-card-lg border-primary/50 bg-primary/5">
            <CardHeader>
              <div className="flex items-center gap-2">
                <FileCheck className="h-5 w-5 text-primary" />
                <CardTitle className="text-primary">Action Required: Sign Contracts</CardTitle>
              </div>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground mb-4">
                <strong>Step 1:</strong> You have <span className="font-bold text-primary">{pendingContracts.length}</span> contract{pendingContracts.length > 1 ? 's' : ''} waiting for your signature.
              </p>
              <div className="space-y-3">
                {pendingContracts.slice(0, 3).map((contract) => (
                  <div key={contract.id} className="flex items-center justify-between p-4 bg-background rounded-lg border shadow-sm">
                    <div>
                      <p className="font-semibold">{contract.case.case_number}</p>
                      <p className="text-sm text-muted-foreground">{contract.case.debtor_name}</p>
                    </div>
                    <Button 
                      size="sm"
                      onClick={() => navigate(`/creditor/contracts/sign?case_id=${contract.case_id}`)}
                    >
                      Sign Now
                    </Button>
                  </div>
                ))}
              </div>
              {pendingContracts.length > 1 ? (
                <Button 
                  variant="outline" 
                  className="w-full mt-4"
                  onClick={() => navigate("/creditor/bulk-contract-signing")}
                >
                  Sign All {pendingContracts.length} Contracts
                </Button>
              ) : pendingContracts.length === 1 && (
                <Button 
                  className="w-full mt-4"
                  onClick={() => navigate("/creditor/bulk-contract-signing")}
                >
                  <FileCheck className="h-4 w-4 mr-2" />
                  Sign Contract
                </Button>
              )}
              <p className="text-xs text-muted-foreground mt-3 text-center">
                After signing, you'll complete your Acknowledgment documents (Step 2)
              </p>
            </CardContent>
          </Card>
        )}

        {/* Action Required - Pending Acknowledgments */}
        <AcknowledgmentActionCard />

        {/* Action Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <PermissionGate permission="submitCases" showAlert>
            <Card className="shadow-card">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Upload className="h-5 w-5 text-primary" />
                  Submit Judgments
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <ActionButton 
                  className="w-full" 
                  onClick={() => navigate("/creditor/cases/new")}
                  icon={<FileText className="h-4 w-4" />}
                >
                  Submit Single Judgment
                </ActionButton>
                <ActionButton 
                  className="w-full" 
                  variant="outline" 
                  onClick={() => navigate("/creditor/batch-submit")}
                  icon={<Upload className="h-4 w-4" />}
                >
                  Submit Batch (Multiple)
                </ActionButton>
                <ActionButton 
                  className="w-full" 
                  variant="outline" 
                  onClick={() => navigate("/creditor/batch-history")}
                >
                  View Batch History
                </ActionButton>
              </CardContent>
            </Card>
          </PermissionGate>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FolderOpen className="h-5 w-5 text-primary" />
                Manage Cases
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <ActionButton 
                className="w-full" 
                onClick={() => navigate("/creditor/cases")}
                icon={<FileText className="h-4 w-4" />}
              >
                View All Cases
              </ActionButton>
              <ActionButton 
                className="w-full" 
                variant="outline" 
                onClick={() => navigate("/creditor/contracts")}
                icon={<FileCheck className="h-4 w-4" />}
              >
                View Contracts
              </ActionButton>
              <ActionButton 
                className="w-full" 
                variant="outline" 
                onClick={() => navigate("/creditor/payouts")}
                icon={<Receipt className="h-4 w-4" />}
              >
                View Payouts
              </ActionButton>
            </CardContent>
          </Card>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default CreditorDashboard;
