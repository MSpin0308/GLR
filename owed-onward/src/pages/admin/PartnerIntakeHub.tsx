import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { 
  Award, Search, RefreshCw, 
  CheckCircle, Phone, Calendar, Building2, Globe,
  CheckCircle2, AlertTriangle, FileText, Mail, HelpCircle
} from "lucide-react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { formatDistanceToNow } from "date-fns";
import { ManualAddDialog } from "@/components/admin/ManualAddDialog";
import { useToast } from "@/hooks/use-toast";

interface PartnerApplication {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  client_type: string | null;
  state: string | null;
  estimated_case_count: number;
  total_judgment_value: string | null;
  status: string;
  trust_score: number | null;
  created_at: string;
  notes: string | null;
  organization_id: string | null;
  partner_type_interest: string;
  business_website?: string | null;
  years_in_business?: string | null;
  business_ein?: string | null;
  professional_license_number?: string | null;
  professional_license_state?: string | null;
  rejection_count?: number | null;
  rejection_reason_category?: string | null;
  rejection_reason_details?: string | null;
  verification_results?: any;
  company_name?: string | null;
  preferred_contact_method?: string | null;
  business_references?: any[] | null;
  estimated_annual_volume?: string | null;
  has_own_judgments?: string | null;
  additional_details?: string | null;
  industry_specific_answers?: Record<string, string> | null;
}

export default function PartnerIntakeHub() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState("all");
  const [partnerApps, setPartnerApps] = useState<PartnerApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [partnerTypeFilter, setPartnerTypeFilter] = useState("all");
  
  // Partner approval/rejection dialogs
  const [selectedPartnerApp, setSelectedPartnerApp] = useState<PartnerApplication | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [partnerType, setPartnerType] = useState<'client' | 'referral' | 'both'>('client');
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionCategory, setRejectionCategory] = useState('');
  const [rejectionDetails, setRejectionDetails] = useState('');

  useEffect(() => {
    fetchPartnerApplications();
  }, []);

  const fetchPartnerApplications = async () => {
    setLoading(true);
    try {
      const { data: partnerData } = await supabase
        .from("partner_applications")
        .select("*")
        .not("status", "eq", "approved")
        .order("trust_score", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      setPartnerApps((partnerData || []) as PartnerApplication[]);
    } catch (error) {
      console.error("Error fetching partner applications:", error);
      toast({ title: "Error", description: "Failed to load partner applications", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const approvePartnerApplication = async (
    app: PartnerApplication, 
    selectedPartnerType: 'client' | 'referral' | 'both',
    notes?: string
  ) => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error("Not authenticated");

    const industryTypeMap: Record<string, string> = {
      'law_firms': 'law_firm', 'law_firm': 'law_firm',
      'landlords': 'landlord', 'landlord': 'landlord',
      'medical': 'medical',
      'contractors': 'contractor', 'contractor': 'contractor',
      'lenders': 'lender', 'lender': 'lender',
      'small_business': 'small_business',
      'government': 'government',
      'investors': 'judgment_investor', 'judgment_investor': 'judgment_investor',
    };
    
    const industryType = industryTypeMap[app.client_type || ''] || 'other';
    const referralCode = Math.random().toString(36).substring(2, 10).toUpperCase();
    
    const { data: industryTier } = await supabase
      .from('industry_pricing_tiers')
      .select('referral_commission_rate')
      .eq('industry_type', industryType)
      .eq('is_active', true)
      .order('tier_min', { ascending: true })
      .limit(1)
      .single();
    
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .insert([{
        name: app.company_name || app.full_name,
        contact_email: app.email,
        contact_phone: app.phone,
        contract_type: selectedPartnerType === 'referral' ? 'standard' : 'master_agreement',
        is_partner: true,
        partner_type: selectedPartnerType,
        industry_type: industryType,
        referral_code: referralCode,
        referral_commission_rate: industryTier?.referral_commission_rate || 0.05,
        account_status: 'pending_contract',
        created_by: user.id,
        notes: notes || null,
      }])
      .select()
      .single();

    if (orgError) throw orgError;

    // Update partner application with approval and notes
    await supabase
      .from('partner_applications')
      .update({ 
        status: 'approved', 
        organization_id: org.id,
        notes: notes || app.notes || null
      })
      .eq('id', app.id);

    await supabase.functions.invoke("send-notification", {
      body: {
        user_id: user.id,
        event_type: "partner_approved",
        subject: `Partner Application Approved - ${app.company_name || app.full_name}`,
        body: `
          <h2>Congratulations! Your partner application has been approved.</h2>
          <p>Dear ${app.full_name},</p>
          <p>We're excited to welcome you to our partner program as a <strong>${selectedPartnerType === 'both' ? 'Full Partner (Client + Referral)' : selectedPartnerType === 'client' ? 'Client Partner' : 'Referral Partner'}</strong>.</p>
          <p><strong>Next Steps:</strong></p>
          <ol>
            <li>We will generate your partner agreement(s) and send them to you for review and signature.</li>
            <li>Once you sign the agreement(s), you can create your account and start ${selectedPartnerType === 'referral' ? 'earning referral commissions' : 'submitting cases'}.</li>
          </ol>
          <p>Your unique referral code is: <strong>${referralCode}</strong></p>
          <p>We'll be in touch shortly with your agreement documents.</p>
          <p>Best regards,<br>Great Lakes Recovery Solutions</p>
        `,
        recipient_email: app.email,
        channel: "email",
        metadata: { 
          organization_id: org.id, 
          partner_type: selectedPartnerType,
          referral_code: referralCode 
        },
      },
    });
  };

  const runVerification = async (app: PartnerApplication) => {
    try {
      setProcessing(true);
      toast({ title: "Running Verification...", description: "Analyzing partner application" });
      
      const { data, error } = await supabase.functions.invoke("verify-partner-application", {
        body: { applicationId: app.id },
      });

      if (error) throw error;

      toast({ 
        title: "Verification Complete", 
        description: `Trust Score: ${data.verification?.trust_score || 'N/A'}` 
      });
      fetchPartnerApplications();
    } catch (error) {
      console.error("Error running verification:", error);
      toast({ title: "Error", description: "Failed to run verification", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleAutoApprove = async (app: PartnerApplication) => {
    if (!app.trust_score || app.trust_score < 85) {
      toast({ title: "Error", description: "Application does not meet auto-approval criteria", variant: "destructive" });
      return;
    }
    try {
      setProcessing(true);
      const pType = (app.partner_type_interest as 'client' | 'referral' | 'both') || 'both';
      const autoNote = `Auto-approved with trust score ${app.trust_score}. Partner type: ${pType}`;
      await approvePartnerApplication(app, pType, autoNote);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      fetchPartnerApplications();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to approve", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleQuickApprove = async (app: PartnerApplication) => {
    try {
      setProcessing(true);
      const pType = (app.partner_type_interest as 'client' | 'referral' | 'both') || 'client';
      const quickNote = `Quick-approved with trust score ${app.trust_score}. Partner type: ${pType}`;
      await approvePartnerApplication(app, pType, quickNote);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      fetchPartnerApplications();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to approve", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleManualApprove = async () => {
    if (!selectedPartnerApp) return;
    try {
      setProcessing(true);
      const manualNote = adminNotes || `Manually approved with trust score ${selectedPartnerApp.trust_score || 'N/A'}. Partner type: ${partnerType}`;
      await approvePartnerApplication(selectedPartnerApp, partnerType, manualNote);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      setShowApprovalDialog(false);
      setAdminNotes('');
      fetchPartnerApplications();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to approve", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleRejectPartner = async () => {
    if (!selectedPartnerApp || !rejectionCategory || !rejectionDetails) {
      toast({ title: "Error", description: "Please provide rejection category and details", variant: "destructive" });
      return;
    }
    try {
      setProcessing(true);
      const currentRejectionCount = (selectedPartnerApp.rejection_count || 0) + 1;
      const requiresManualReview = currentRejectionCount >= 3;

      await supabase
        .from('partner_applications')
        .update({ 
          status: requiresManualReview ? 'requires_manual_review' : 'rejected',
          rejection_count: currentRejectionCount,
          rejection_reason_category: rejectionCategory,
          rejection_reason_details: rejectionDetails,
          can_reapply: !requiresManualReview,
        })
        .eq('id', selectedPartnerApp.id);

      toast({ 
        title: "Application Rejected", 
        description: requiresManualReview 
          ? "3rd strike - requires manual review before reapplication" 
          : "Applicant can reapply"
      });
      
      setShowRejectionDialog(false);
      setRejectionCategory('');
      setRejectionDetails('');
      fetchPartnerApplications();
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to reject application", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const archivePartnerApplication = async (app: PartnerApplication) => {
    try {
      setProcessing(true);
      const { error } = await supabase
        .from("partner_applications")
        .update({ 
          archived_from_status: app.status,
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: "manual"
        })
        .eq("id", app.id);
      if (error) throw error;
      toast({ title: "Partner Application Archived", description: "Application has been archived" });
      fetchPartnerApplications();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to archive", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const getPartnerTypeBadge = (pType: string) => {
    switch (pType) {
      case 'referral':
        return <Badge className="bg-purple-600 text-white">REFERRAL PARTNER</Badge>;
      case 'client':
        return <Badge className="bg-blue-600 text-white">CLIENT PARTNER</Badge>;
      case 'both':
        return <Badge className="bg-green-600 text-white">FULL PARTNER</Badge>;
      default:
        return <Badge variant="secondary">{pType}</Badge>;
    }
  };

  const getTrustScoreBadge = (score: number | null | undefined) => {
    if (score == null) return <Badge variant="outline">Pending Verification</Badge>;
    if (score >= 85) return <Badge className="bg-green-600">Auto ({score})</Badge>;
    if (score >= 70) return <Badge className="bg-yellow-600">Quick ({score})</Badge>;
    return <Badge variant="destructive">Manual ({score})</Badge>;
  };

  const filterApps = (apps: PartnerApplication[]) => {
    return apps.filter((app) => {
      const matchesSearch = !searchQuery || 
        app.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.phone?.includes(searchQuery) ||
        app.company_name?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType = partnerTypeFilter === "all" || app.partner_type_interest === partnerTypeFilter;
      
      // Tab filtering
      if (activeTab === "auto-approve") {
        return matchesSearch && matchesType && (app.trust_score || 0) >= 85 && app.status === 'pending';
      } else if (activeTab === "quick-approve") {
        return matchesSearch && matchesType && (app.trust_score || 0) >= 70 && (app.trust_score || 0) < 85 && app.status === 'pending';
      } else if (activeTab === "manual-review") {
        return matchesSearch && matchesType && ((app.trust_score || 0) < 70 || !app.trust_score) && app.status === 'pending';
      }
      return matchesSearch && matchesType;
    });
  };

  const stats = {
    total: partnerApps.filter(p => p.status === 'pending').length,
    autoApprove: partnerApps.filter(p => (p.trust_score || 0) >= 85 && p.status === 'pending').length,
    quickApprove: partnerApps.filter(p => (p.trust_score || 0) >= 70 && (p.trust_score || 0) < 85 && p.status === 'pending').length,
    manualReview: partnerApps.filter(p => ((p.trust_score || 0) < 70 || !p.trust_score) && p.status === 'pending').length,
    referral: partnerApps.filter(p => p.partner_type_interest === 'referral' && p.status === 'pending').length,
    client: partnerApps.filter(p => p.partner_type_interest === 'client' && p.status === 'pending').length,
    both: partnerApps.filter(p => p.partner_type_interest === 'both' && p.status === 'pending').length,
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Partner Intake Hub</h1>
            <p className="text-muted-foreground">Review and approve partner applications</p>
          </div>
          <div className="flex gap-2">
            <ManualAddDialog type="partner" onAdded={fetchPartnerApplications} />
            <Button variant="outline" onClick={fetchPartnerApplications} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary Banner */}
        <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="py-4">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="flex items-center gap-3">
                <Award className="h-8 w-8 text-primary" />
                <div>
                  <p className="text-2xl font-bold">{stats.total}</p>
                  <p className="text-sm text-muted-foreground">Total Pending</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <CheckCircle2 className="h-8 w-8 text-green-600" />
                <div>
                  <p className="text-2xl font-bold">{stats.autoApprove}</p>
                  <p className="text-sm text-muted-foreground">Auto-Approve (85+)</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <AlertTriangle className="h-8 w-8 text-yellow-600" />
                <div>
                  <p className="text-2xl font-bold">{stats.quickApprove}</p>
                  <p className="text-sm text-muted-foreground">Quick Approve (70-84)</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <FileText className="h-8 w-8 text-red-600" />
                <div>
                  <p className="text-2xl font-bold">{stats.manualReview}</p>
                  <p className="text-sm text-muted-foreground">Manual Review (&lt;70)</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Approval Tier Guide */}
        <Card className="border-l-4 border-l-primary">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-lg">
              <HelpCircle className="h-5 w-5" />
              Approval Tier Guide
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle2 className="h-5 w-5 text-green-600" />
                  <h4 className="font-semibold text-green-700 dark:text-green-400">Auto-Approve (85+)</h4>
                </div>
                <p className="text-sm text-muted-foreground">
                  <strong>High-trust applicants.</strong> Verification passed all checks. Clicking "Auto-Approve" 
                  uses the partner type they requested (client, referral, or both). No additional review needed.
                </p>
              </div>
              
              <div className="p-4 bg-yellow-500/10 rounded-lg border border-yellow-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <AlertTriangle className="h-5 w-5 text-yellow-600" />
                  <h4 className="font-semibold text-yellow-700 dark:text-yellow-400">Quick Approve (70-84)</h4>
                </div>
                <p className="text-sm text-muted-foreground">
                  <strong>Looks good but minor flags.</strong> Clicking "Quick Approve" approves using their 
                  requested partner type. Consider a brief review of verification results if unsure.
                </p>
              </div>
              
              <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
                <div className="flex items-center gap-2 mb-2">
                  <FileText className="h-5 w-5 text-red-600" />
                  <h4 className="font-semibold text-red-700 dark:text-red-400">Manual Review (&lt;70)</h4>
                </div>
                <p className="text-sm text-muted-foreground">
                  <strong>Requires careful review.</strong> Clicking "Manual Review" opens a dialog where you 
                  choose the partner type and add notes. Review verification results before approving.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6 flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, phone, company..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={partnerTypeFilter} onValueChange={setPartnerTypeFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder="Filter by partner type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Partner Types</SelectItem>
                <SelectItem value="referral">Referral Partners ({stats.referral})</SelectItem>
                <SelectItem value="client">Client Partners ({stats.client})</SelectItem>
                <SelectItem value="both">Full Partners ({stats.both})</SelectItem>
              </SelectContent>
            </Select>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="all" className="gap-2">
              <Award className="h-4 w-4" />
              All ({stats.total})
            </TabsTrigger>
            <TabsTrigger value="auto-approve" className="gap-2">
              <CheckCircle2 className="h-4 w-4" />
              Auto-Approve ({stats.autoApprove})
            </TabsTrigger>
            <TabsTrigger value="quick-approve" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Quick Approve ({stats.quickApprove})
            </TabsTrigger>
            <TabsTrigger value="manual-review" className="gap-2">
              <FileText className="h-4 w-4" />
              Manual Review ({stats.manualReview})
            </TabsTrigger>
          </TabsList>

          {/* All tabs share the same content structure */}
          {["all", "auto-approve", "quick-approve", "manual-review"].map((tab) => (
            <TabsContent key={tab} value={tab}>
              <Card>
                <CardHeader>
                  <CardTitle>Partner Applications ({filterApps(partnerApps).length})</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading...</div>
                  ) : filterApps(partnerApps).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No partner applications found</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filterApps(partnerApps).map((app) => (
                        <PartnerApplicationCard
                          key={app.id}
                          app={app}
                          onRunVerification={() => runVerification(app)}
                          onAutoApprove={(app.trust_score || 0) >= 85 && app.status === 'pending' ? () => handleAutoApprove(app) : null}
                          onQuickApprove={(app.trust_score || 0) >= 70 && (app.trust_score || 0) < 85 && app.status === 'pending' ? () => handleQuickApprove(app) : null}
                          onManualReview={() => { setSelectedPartnerApp(app); setPartnerType((app.partner_type_interest as any) || 'client'); setShowApprovalDialog(true); }}
                          onReject={() => { setSelectedPartnerApp(app); setShowRejectionDialog(true); }}
                          onArchive={() => archivePartnerApplication(app)}
                          processing={processing}
                          getPartnerTypeBadge={getPartnerTypeBadge}
                          getTrustScoreBadge={getTrustScoreBadge}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          ))}
        </Tabs>

        {/* Partner Approval Dialog */}
        <Dialog open={showApprovalDialog} onOpenChange={setShowApprovalDialog}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Approve Partner Application</DialogTitle>
              <DialogDescription>Review and approve this partner application</DialogDescription>
            </DialogHeader>
            {selectedPartnerApp && (
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted rounded-lg">
                  <div>
                    <p className="text-sm font-medium">Trust Score</p>
                    <p className={`text-2xl font-bold ${
                      (selectedPartnerApp.trust_score || 0) >= 85 ? 'text-green-600' :
                      (selectedPartnerApp.trust_score || 0) >= 70 ? 'text-yellow-600' : 'text-red-600'
                    }`}>
                      {selectedPartnerApp.trust_score || 'N/A'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm font-medium">Requested Type</p>
                    <div className="mt-1">{getPartnerTypeBadge(selectedPartnerApp.partner_type_interest)}</div>
                  </div>
                </div>

                <div>
                  <Label>Partner Type *</Label>
                  <Select value={partnerType} onValueChange={(v: 'client' | 'referral' | 'both') => setPartnerType(v)}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="client">Client Partner (has own judgments)</SelectItem>
                      <SelectItem value="referral">Referral Partner (refers others only)</SelectItem>
                      <SelectItem value="both">Both (own judgments + referrals)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground mt-1">
                    {partnerType === 'client' && 'Will sign Master Agreement for their own cases'}
                    {partnerType === 'referral' && 'Will sign Referral Agreement to earn referral commissions'}
                    {partnerType === 'both' && 'Will sign both Master Agreement and Referral Agreement'}
                  </p>
                </div>

                <div>
                  <Label>Admin Notes (Optional)</Label>
                  <Textarea
                    value={adminNotes}
                    onChange={(e) => setAdminNotes(e.target.value)}
                    placeholder="Add any notes about this approval..."
                    rows={3}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowApprovalDialog(false)} disabled={processing}>
                Cancel
              </Button>
              <Button onClick={handleManualApprove} disabled={processing}>
                {processing ? 'Approving...' : 'Approve & Create Organization'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Partner Rejection Dialog */}
        <Dialog open={showRejectionDialog} onOpenChange={setShowRejectionDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Reject Application</DialogTitle>
              <DialogDescription>
                Provide a reason for rejection. Applicant can reapply unless this is their 3rd rejection.
              </DialogDescription>
            </DialogHeader>
            {selectedPartnerApp && (
              <div className="space-y-4">
                {(selectedPartnerApp.rejection_count || 0) >= 2 && (
                  <div className="p-4 bg-destructive/10 border border-destructive rounded-lg">
                    <p className="text-sm font-medium text-destructive">
                      Warning: This is rejection #{(selectedPartnerApp.rejection_count || 0) + 1}. 
                      After this rejection, the applicant will need manual approval to reapply.
                    </p>
                  </div>
                )}

                <div>
                  <Label>Rejection Category *</Label>
                  <Select value={rejectionCategory} onValueChange={setRejectionCategory}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select category" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="incomplete_info">Incomplete Information</SelectItem>
                      <SelectItem value="low_trust_score">Low Trust Score</SelectItem>
                      <SelectItem value="unverifiable">Cannot Verify Business</SelectItem>
                      <SelectItem value="out_of_service_area">Out of Service Area</SelectItem>
                      <SelectItem value="insufficient_volume">Insufficient Volume</SelectItem>
                      <SelectItem value="other">Other</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Detailed Reason *</Label>
                  <Textarea
                    value={rejectionDetails}
                    onChange={(e) => setRejectionDetails(e.target.value)}
                    placeholder="Explain why this application is being rejected..."
                    rows={4}
                  />
                </div>
              </div>
            )}
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => { setShowRejectionDialog(false); setRejectionCategory(''); setRejectionDetails(''); }}
                disabled={processing}
              >
                Cancel
              </Button>
              <Button
                variant="destructive"
                onClick={handleRejectPartner}
                disabled={processing || !rejectionCategory || !rejectionDetails}
              >
                {processing ? 'Rejecting...' : 'Reject Application'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    </DashboardLayout>
  );
}

// Partner Application Card Component
interface PartnerCardProps {
  app: PartnerApplication;
  onRunVerification: () => void;
  onAutoApprove: (() => void) | null;
  onQuickApprove: (() => void) | null;
  onManualReview: () => void;
  onReject: () => void;
  onArchive: () => void;
  processing: boolean;
  getPartnerTypeBadge: (type: string) => JSX.Element;
  getTrustScoreBadge: (score: number | null | undefined) => JSX.Element;
}

function PartnerApplicationCard({ 
  app, 
  onRunVerification, 
  onAutoApprove, 
  onQuickApprove, 
  onManualReview, 
  onReject, 
  onArchive,
  processing,
  getPartnerTypeBadge,
  getTrustScoreBadge
}: PartnerCardProps) {
  const verificationResults = app.verification_results as any;
  const businessReferences = app.business_references as any[] | null;
  
  const getContactMethodLabel = (method: string | null | undefined) => {
    switch (method) {
      case 'email': return 'Email';
      case 'phone': return 'Phone';
      case 'either': return 'Either';
      default: return 'N/A';
    }
  };

  const getHasOwnJudgmentsLabel = (value: string | null | undefined) => {
    switch (value) {
      case 'yes': return 'Yes - Has own judgments to submit';
      case 'no': return 'No - Refers others only';
      case 'both': return 'Both - Has judgments AND will refer others';
      default: return 'Not specified';
    }
  };

  const getEstimatedVolumeLabel = (category: string | null | undefined, count: number | null | undefined) => {
    const categoryLabels: Record<string, string> = {
      'recurring_monthly': 'Recurring - Multiple Cases Per Month',
      'recurring_quarterly': 'Recurring - Multiple Cases Per Quarter',
      'high_volume_annual': 'High Volume - 50+ Cases Per Year',
      'ongoing_relationship': 'Ongoing Relationship - Continuous Flow',
      'single_case': 'Single Case - One-time submission',
    };
    
    const catLabel = category ? (categoryLabels[category] || category) : null;
    
    if (!catLabel && !count) return 'Not specified';
    if (!catLabel) return `${count} cases`;
    if (!count) return catLabel;
    
    // Combine category and count
    switch (category) {
      case 'recurring_monthly':
        return `${catLabel} (~${count}/month)`;
      case 'recurring_quarterly':
        return `${catLabel} (~${count}/quarter)`;
      case 'high_volume_annual':
        return `${catLabel} (~${count}/year)`;
      case 'ongoing_relationship':
        return `${catLabel} (~${count}/month avg)`;
      default:
        return `${catLabel} (${count} cases)`;
    }
  };
  
  const getIndustryAnswerLabel = (key: string): string => {
    const labels: Record<string, string> = {
      // Landlord fields
      rental_units: 'Rental Units',
      landlord_role: 'Landlord Role',
      pm_company_name: 'Property Management Company',
      who_files_judgments: 'Who Files Judgments',
      files_own_judgments: 'Files Own Judgments',
      // Property Management fields
      landlord_clients: 'Landlord Clients',
      units_managed: 'Units Managed',
      pm_partnership_type: 'PM Partnership Type',
      can_provide_owner_info: 'Can Provide Owner Info',
      owners_will_sign: 'Owners Will Sign Documents',
      wants_referral_commission: 'Wants Referral Commission',
      // Judgment Investor fields
      portfolio_size: 'Portfolio Size',
      avg_judgment_value: 'Average Judgment Value',
      judgment_types: 'Judgment Types',
      acquisition_method: 'Acquisition Method',
      is_legal_holder: 'Is Legal Holder',
      // Law Firm fields
      practice_areas: 'Practice Areas',
      attorney_count: 'Attorney Count',
      collection_handling: 'Collection Handling',
      // Medical fields
      practice_type: 'Practice Type',
      practice_type_other: 'Practice Type (Other)',
      uses_billing_service: 'Uses Billing Service',
      billing_company_name: 'Billing Company Name',
      billing_stopped: 'Billing Stopped',
      // Contractor fields
      contracting_type: 'Contracting Type',
      avg_project_value: 'Average Project Value',
      // Lender fields
      lending_type: 'Lending Type',
      avg_loan_size: 'Average Loan Size',
      // Small Business fields
      small_business_type: 'Business Type',
      small_business_type_other: 'Business Type (Other)',
      debt_nature: 'Nature of Debts',
      avg_debt_amount: 'Average Debt Amount',
      // Government fields
      government_type: 'Government Entity Type',
      government_type_other: 'Entity Type (Other)',
      government_debt_type: 'Government Debt Type',
      annual_uncollected_volume: 'Annual Uncollected Volume',
      // Other fields
      other_business_description: 'Business Description',
      other_debt_nature: 'Nature of Debts',
      // Legacy
      uses_property_management: 'Uses Property Management',
    };
    return labels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  // Get expected questions based on business type
  const getExpectedQuestionsForType = (businessType: string | null | undefined): string[] => {
    if (!businessType) return [];
    
    const questionsByType: Record<string, string[]> = {
      landlord: ['landlord_role', 'rental_units', 'who_files_judgments', 'files_own_judgments', 'pm_company_name'],
      property_management: ['landlord_clients', 'units_managed', 'who_files_judgments', 'pm_partnership_type', 'can_provide_owner_info', 'owners_will_sign', 'wants_referral_commission'],
      judgment_investor: ['portfolio_size', 'avg_judgment_value', 'judgment_types', 'acquisition_method', 'is_legal_holder'],
      law_firm: ['practice_areas', 'attorney_count', 'collection_handling'],
      medical: ['practice_type', 'uses_billing_service', 'billing_stopped', 'billing_company_name'],
      contractor: ['contracting_type', 'avg_project_value'],
      lender: ['lending_type', 'avg_loan_size'],
      small_business: ['small_business_type', 'debt_nature', 'avg_debt_amount'],
      government: ['government_type', 'government_debt_type', 'annual_uncollected_volume'],
      other: ['other_business_description', 'other_debt_nature'],
    };
    
    return questionsByType[businessType] || [];
  };
  
  const formatIndustryAnswerValue = (key: string, value: string): string => {
    // Format boolean-like values
    if (value === 'yes') return 'Yes';
    if (value === 'no') return 'No';
    if (value === 'both') return 'Both';
    
    // Format specific values
    const valueLabels: Record<string, string> = {
      // Landlord role options
      'self_manage': 'Self-manages properties',
      'uses_pm': 'Uses property management company',
      'i_do': 'Property owner files',
      'pm_does': 'Property management files',
      // PM judgment filing options
      'we_do': 'PM company files judgments',
      'owner_does': 'Property owner files',
      'varies': 'Varies by client',
      // PM partnership types
      'referral': 'Referral Partner',
      'facilitated': 'Facilitated Submission',
      // Owner info options
      'yes_all': 'Yes, all owner details',
      'yes_most': 'Yes, for most owners',
      'may_need_gather': 'May need to gather info',
      // Owners will sign options
      'discuss_first': 'Will discuss with owners first',
      'not_sure': 'Not sure',
      // Judgment investor options
      'purchased_creditors': 'Purchased from original creditors',
      'purchased_investors': 'Purchased from other investors',
      'assigned_business': 'Assigned from related business',
      'mixed': 'Mixed sources',
      'pending': 'Assignments pending on some',
      // Collection handling
      'in_house': 'In-house',
      'refer_out': 'Refer out',
      // Consumer/commercial
      'consumer': 'Consumer only',
      'commercial': 'Commercial only',
      'residential': 'Residential only',
      'subcontractor': 'Subcontractor',
      // Attorney count
      'solo': 'Solo practitioner',
      // Medical practice types
      'hospital': 'Hospital',
      'clinic': 'Clinic / Urgent Care',
      'dental': 'Dental Practice',
      'specialist': 'Specialist Office',
      'mental_health': 'Mental Health / Behavioral',
      // Lending types
      'mortgage': 'Mortgage lending',
      'auto': 'Auto financing',
      // Small business types
      'retail': 'Retail',
      'services': 'Services',
      'manufacturing': 'Manufacturing',
      'wholesale': 'Wholesale/Distribution',
      'food_service': 'Food Service/Restaurant',
      'professional': 'Professional Services',
      // Debt nature
      'goods_sold': 'Goods sold',
      'services_rendered': 'Services rendered',
      'lease_rental': 'Lease/rental agreements',
      'loans_financing': 'Loans/financing',
      // Government types
      'city': 'City/Municipality',
      'county': 'County',
      'state_agency': 'State Agency',
      'school_district': 'School District',
      'special_district': 'Special District/Authority',
      'federal': 'Federal Agency',
      // Government debt types
      'fines_penalties': 'Fines/penalties',
      'fees_assessments': 'Fees/assessments',
      'taxes': 'Taxes',
      'utility_charges': 'Utility charges',
      // Generic
      'other': 'Other',
    };
    
    return valueLabels[value] || value;
  };
  
  return (
    <Card className={`border-l-4 ${
      app.partner_type_interest === 'referral' ? 'border-l-purple-500' :
      app.partner_type_interest === 'client' ? 'border-l-blue-500' :
      'border-l-green-500'
    }`}>
      <CardHeader>
        <div className="flex justify-between items-start gap-4">
          <div className="flex-1">
            <CardTitle className="flex items-center gap-2">
              <Building2 className="h-5 w-5" />
              {app.full_name}
              {app.company_name && (
                <span className="text-muted-foreground font-normal text-base">— {app.company_name}</span>
              )}
            </CardTitle>
            <div className="flex items-center gap-2 mt-2 flex-wrap">
              {getPartnerTypeBadge(app.partner_type_interest)}
              {getTrustScoreBadge(app.trust_score)}
              {app.status === 'approved' && <Badge className="bg-green-600">Approved</Badge>}
              {app.status === 'rejected' && <Badge variant="destructive">Rejected</Badge>}
              {(app.rejection_count || 0) > 0 && (
                <Badge variant="outline" className="border-destructive text-destructive">
                  {app.rejection_count} rejection{(app.rejection_count || 0) > 1 ? 's' : ''}
                </Badge>
              )}
            </div>
          </div>
          <div className="flex flex-col gap-2 shrink-0">
            {app.status === 'pending' && !app.trust_score && (
              <Button onClick={onRunVerification} size="sm" variant="outline" disabled={processing}>
                <Search className="h-3 w-3 mr-1" /> Run Verification
              </Button>
            )}
            {onAutoApprove && (
              <Button onClick={onAutoApprove} size="sm" disabled={processing} className="bg-green-600 hover:bg-green-700">
                Auto-Approve
              </Button>
            )}
            {onQuickApprove && (
              <Button onClick={onQuickApprove} size="sm" disabled={processing} className="bg-yellow-600 hover:bg-yellow-700">
                Quick Approve
              </Button>
            )}
            {app.status === 'pending' && !onAutoApprove && !onQuickApprove && app.trust_score && (
              <Button onClick={onManualReview} size="sm" disabled={processing}>
                Manual Review
              </Button>
            )}
            {app.status === 'pending' && (
              <Button variant="destructive" size="sm" onClick={onReject} disabled={processing}>
                Reject
              </Button>
            )}
            {app.status === 'pending' && (
              <Button variant="ghost" size="sm" onClick={onArchive} disabled={processing}>
                Archive
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid md:grid-cols-2 gap-6">
          {/* Contact Information */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm">Contact Information</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <Mail className="h-4 w-4 text-muted-foreground" />
                <span>{app.email}</span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground" />
                <span>{app.phone}</span>
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">Preferred Contact:</span>{' '}
                {getContactMethodLabel(app.preferred_contact_method)}
              </div>
              <div className="text-sm">
                <span className="text-muted-foreground">State:</span>{' '}
                {app.state || 'N/A'}
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span>{formatDistanceToNow(new Date(app.created_at), { addSuffix: true })}</span>
              </div>
              {app.business_website && (
                <div className="flex items-center gap-2 text-sm">
                  <Globe className="h-4 w-4 text-muted-foreground" />
                  <a href={app.business_website.startsWith('http') ? app.business_website : `https://${app.business_website}`} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">
                    {app.business_website}
                  </a>
                </div>
              )}
            </div>
          </div>

          {/* Business Details */}
          <div className="space-y-3">
            <h4 className="font-semibold text-sm">Business Details</h4>
            <div className="space-y-2 text-sm">
              {app.company_name && (
                <div>
                  <span className="text-muted-foreground">Company:</span>{' '}
                  {app.company_name}
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Industry:</span>{' '}
                <span className="capitalize">{app.client_type?.replace(/_/g, ' ') || 'N/A'}</span>
        </div>

        {/* Industry-Specific Answers - Show all expected questions for the business type */}
        {app.client_type && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2">Industry-Specific Details</h4>
            <div className="grid md:grid-cols-2 gap-2">
              {(() => {
                const expectedQuestions = getExpectedQuestionsForType(app.client_type);
                const answers = app.industry_specific_answers || {};
                
                // Combine expected questions with any additional answered questions
                const allKeys = new Set([...expectedQuestions, ...Object.keys(answers)]);
                
                return Array.from(allKeys).map((key) => {
                  const value = answers[key];
                  const hasValue = value !== undefined && value !== null && value !== '';
                  
                  return (
                    <div key={key} className="text-sm">
                      <span className="text-muted-foreground">{getIndustryAnswerLabel(key)}:</span>{' '}
                      {hasValue ? (
                        formatIndustryAnswerValue(key, value as string)
                      ) : (
                        <span className="italic text-muted-foreground/60">Not answered</span>
                      )}
                    </div>
                  );
                });
              })()}
            </div>
          </div>
        )}
              <div>
                <span className="text-muted-foreground">Has Own Judgments:</span>{' '}
                <span className={app.has_own_judgments ? '' : 'italic text-muted-foreground/70'}>
                  {getHasOwnJudgmentsLabel(app.has_own_judgments)}
                </span>
              </div>
              <div>
                <span className="text-muted-foreground">Years in Business:</span>{' '}
                {app.years_in_business || 'N/A'}
              </div>
              {app.business_ein && (
                <div>
                  <span className="text-muted-foreground">EIN:</span>{' '}
                  {app.business_ein}
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Estimated Volume:</span>{' '}
                {getEstimatedVolumeLabel(app.estimated_annual_volume, app.estimated_case_count || null)}
              </div>
              {app.estimated_case_count > 0 && (
                <div>
                  <span className="text-muted-foreground">Case Count:</span>{' '}
                  {app.estimated_case_count}
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Total Value:</span>{' '}
                {app.total_judgment_value || 'N/A'}
              </div>
              {app.professional_license_number && (
                <div>
                  <span className="text-muted-foreground">License:</span>{' '}
                  {app.professional_license_number} {app.professional_license_state && `(${app.professional_license_state})`}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Business References */}
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-semibold text-sm mb-2">
            Business References {businessReferences && businessReferences.length > 0 ? `(${businessReferences.length})` : ''}
          </h4>
          {businessReferences && businessReferences.length > 0 ? (
            <div className="grid md:grid-cols-3 gap-3">
              {businessReferences.map((ref: any, i: number) => (
                <div key={i} className="p-3 bg-muted rounded-lg text-sm space-y-1">
                  <p className="font-medium">{ref.name}</p>
                  <p className="text-muted-foreground">{ref.company}</p>
                  <p className="text-muted-foreground">{ref.relationship}</p>
                  <p className="text-xs">{ref.email}</p>
                  <p className="text-xs">{ref.phone}</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground italic">No business references provided</p>
          )}
        </div>

        {/* Applicant Additional Details */}
        <div className="mt-4 pt-4 border-t">
          <h4 className="font-semibold text-sm mb-2">Applicant Additional Details</h4>
          {app.additional_details ? (
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{app.additional_details}</p>
          ) : (
            <p className="text-sm text-muted-foreground italic">No additional details provided</p>
          )}
        </div>

        {/* Admin Notes (separate from applicant details) */}
        {app.notes && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2 flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Admin Notes
            </h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap bg-muted/50 p-3 rounded-lg">{app.notes}</p>
          </div>
        )}

        {/* Verification Results */}
        {verificationResults && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2">Verification Results</h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
              <div className="p-2 bg-muted rounded text-center">
                <p className="text-xs text-muted-foreground">Years Score</p>
                <p className="font-semibold">{verificationResults.breakdown?.years_in_business || 0}/20</p>
              </div>
              <div className="p-2 bg-muted rounded text-center">
                <p className="text-xs text-muted-foreground">Website</p>
                <p className="font-semibold">{verificationResults.breakdown?.website_quality || 0}/15</p>
              </div>
              <div className="p-2 bg-muted rounded text-center">
                <p className="text-xs text-muted-foreground">License</p>
                <p className="font-semibold">{verificationResults.breakdown?.license_verification || 0}/20</p>
              </div>
              <div className="p-2 bg-muted rounded text-center">
                <p className="text-xs text-muted-foreground">Online Presence</p>
                <p className="font-semibold">{verificationResults.breakdown?.online_presence || 0}/15</p>
              </div>
            </div>
            {verificationResults.ai_analysis && (
              <p className="text-xs text-muted-foreground mt-2 italic">{verificationResults.ai_analysis}</p>
            )}
            {verificationResults.red_flags?.length > 0 && (
              <div className="mt-2">
                <p className="text-xs font-medium text-destructive">Red Flags:</p>
                <ul className="text-xs text-destructive list-disc list-inside">
                  {verificationResults.red_flags.slice(0, 3).map((flag: string, i: number) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
