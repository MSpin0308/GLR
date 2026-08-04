import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { toast } from "sonner";
import { formatDistanceToNow, differenceInDays } from "date-fns";
import {
  Users,
  Search,
  MoreHorizontal,
  Mail,
  Eye,
  UserPlus,
  Building2,
  Clock,
  AlertTriangle,
  Send,
  Copy,
  FileText,
  RefreshCw,
  Bell,
  MessageSquare,
  Archive,
} from "lucide-react";

type PartnerStatus = "awaiting_account" | "contract_pending" | "ready_for_cases";

interface NewPartner {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string | null;
  created_at: string;
  account_status: string;
  partner_type: string;
  industry_type: string | null;
  referral_code: string | null;
  source_type: string;
  notes: string | null;
  // Computed fields
  has_members: boolean;
  has_contract: boolean;
  case_count: number;
  partner_status: PartnerStatus;
}

export default function NewPartnersQueue() {
  const navigate = useNavigate();
  const [partners, setPartners] = useState<NewPartner[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState<string>("all");
  const [sending, setSending] = useState<string | null>(null);

  useEffect(() => {
    fetchNewPartners();
  }, []);

  const fetchNewPartners = async () => {
    setIsLoading(true);
    try {
      // Get partner organizations
      const { data: orgs, error } = await supabase
        .from("organizations")
        .select(`
          id,
          name,
          contact_email,
          contact_phone,
          created_at,
          account_status,
          partner_type,
          industry_type,
          referral_code,
          source_type,
          master_agreement_document_id,
          notes
        `)
        .eq("is_partner", true)
        .in("account_status", ["pending_contract", "active"])
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get members and case counts for each org
      const partnersWithDetails = await Promise.all(
        (orgs || []).map(async (org) => {
          const [{ count: memberCount }, { count: caseCount }] = await Promise.all([
            supabase
              .from("organization_members")
              .select("*", { count: "exact", head: true })
              .eq("organization_id", org.id),
            supabase
              .from("cases")
              .select("*", { count: "exact", head: true })
              .eq("organization_id", org.id),
          ]);

          const hasMembersValue = (memberCount || 0) > 0;
          const hasContractValue = !!org.master_agreement_document_id;
          const caseCountValue = caseCount || 0;

          // Determine partner status
          let partnerStatus: PartnerStatus;
          if (!hasMembersValue) {
            partnerStatus = "awaiting_account";
          } else if (!hasContractValue) {
            partnerStatus = "contract_pending";
          } else {
            partnerStatus = "ready_for_cases";
          }

          return {
            id: org.id,
            name: org.name,
            contact_email: org.contact_email,
            contact_phone: org.contact_phone,
            created_at: org.created_at,
            account_status: org.account_status,
            partner_type: org.partner_type || "client",
            industry_type: org.industry_type,
            referral_code: org.referral_code,
            source_type: org.source_type || "direct_signup",
            notes: org.notes,
            has_members: hasMembersValue,
            has_contract: hasContractValue,
            case_count: caseCountValue,
            partner_status: partnerStatus,
          };
        })
      );

      // Filter to only show partners still in onboarding (no cases yet or still setting up)
      // Exclude referral-only partners from the "ready_for_cases" status since they don't submit cases
      const newPartners = partnersWithDetails.filter((p) => {
        if (p.partner_status === "ready_for_cases" && p.partner_type === "referral") {
          return false; // Referral-only partners don't need to submit cases
        }
        if (p.partner_status === "ready_for_cases" && p.case_count > 0) {
          return false; // Already submitted cases
        }
        return true;
      });

      setPartners(newPartners);
    } catch (error) {
      console.error("Error fetching new partners:", error);
      toast.error("Failed to load new partners");
    } finally {
      setIsLoading(false);
    }
  };

  const handleSendInvite = async (partner: NewPartner) => {
    setSending(partner.id);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      const { data, error } = await supabase.functions.invoke("send-partner-invitation", {
        body: {
          organization_id: partner.id,
          partner_name: partner.name,
          partner_email: partner.contact_email,
          referral_code: partner.referral_code,
          invited_by: user.id,
        },
      });

      if (error) throw error;
      
      if (data?.success) {
        toast.success(`Invitation sent to ${partner.contact_email}`);
      } else {
        throw new Error(data?.error || "Failed to send invitation");
      }
    } catch (error: any) {
      console.error("Error sending invitation:", error);
      toast.error("Failed to send invitation");
    } finally {
      setSending(null);
    }
  };

  const handleSendReminder = async (
    partner: NewPartner, 
    reminderType: "account_activation" | "contract_pending" | "case_submission"
  ) => {
    setSending(partner.id);
    try {
      const { data, error } = await supabase.functions.invoke("send-partner-reminder", {
        body: {
          organization_id: partner.id,
          partner_name: partner.name,
          partner_email: partner.contact_email,
          reminder_type: reminderType,
          referral_code: partner.referral_code,
        },
      });

      if (error) throw error;
      
      const reminderLabels = {
        account_activation: "Account activation reminder",
        contract_pending: "Contract reminder",
        case_submission: "Case submission reminder",
      };
      
      toast.success(`${reminderLabels[reminderType]} sent to ${partner.contact_email}`);
    } catch (error: any) {
      console.error("Error sending reminder:", error);
      toast.error("Failed to send reminder");
    } finally {
      setSending(null);
    }
  };

  const archivePartner = async (partner: NewPartner) => {
    setSending(partner.id);
    try {
      const { error } = await supabase
        .from("organizations")
        .update({
          account_status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: "manual",
        })
        .eq("id", partner.id);

      if (error) throw error;
      toast.success(`${partner.name} has been archived`);
      fetchNewPartners();
    } catch (error: any) {
      console.error("Error archiving partner:", error);
      toast.error("Failed to archive partner");
    } finally {
      setSending(null);
    }
  };

  const copyInviteLink = (partner: NewPartner) => {
    const inviteLink = `${window.location.origin}/auth?org=${partner.id}`;
    navigator.clipboard.writeText(inviteLink);
    toast.success("Invite link copied to clipboard");
  };

  const getStatusBadge = (status: PartnerStatus) => {
    switch (status) {
      case "awaiting_account":
        return <Badge className="bg-blue-500/10 text-blue-500">Awaiting Account</Badge>;
      case "contract_pending":
        return <Badge className="bg-amber-500/10 text-amber-500">Contract Pending</Badge>;
      case "ready_for_cases":
        return <Badge className="bg-green-500/10 text-green-500">Ready for Cases</Badge>;
    }
  };

  const getSourceBadge = (sourceType: string) => {
    switch (sourceType) {
      case "lead_conversion":
      case "lead_form":
        return <Badge variant="secondary">From Lead</Badge>;
      case "partner_referral":
        return <Badge className="bg-purple-500/10 text-purple-500">Referral</Badge>;
      case "portal_signup":
        return <Badge variant="outline">Portal</Badge>;
      case "direct_signup":
        return <Badge variant="outline">Direct</Badge>;
      default:
        return <Badge variant="outline">Manual</Badge>;
    }
  };

  const getPartnerTypeBadge = (type: string) => {
    switch (type) {
      case "referral":
        return <Badge className="bg-purple-600 text-white">Referral</Badge>;
      case "client":
        return <Badge className="bg-blue-600 text-white">Client</Badge>;
      case "both":
        return <Badge className="bg-green-600 text-white">Full Partner</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  const isStalePartner = (partner: NewPartner) => {
    const daysSinceSignup = differenceInDays(new Date(), new Date(partner.created_at));
    return daysSinceSignup >= 7;
  };

  const getDaysOverdue = (createdAt: string) => {
    const daysSinceSignup = differenceInDays(new Date(), new Date(createdAt));
    return Math.max(0, daysSinceSignup - 7);
  };

  // Filter partners based on search and tab
  const filteredPartners = partners.filter((partner) => {
    const matchesSearch =
      partner.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      partner.contact_email.toLowerCase().includes(searchTerm.toLowerCase());

    if (activeTab === "all") return matchesSearch;
    if (activeTab === "awaiting_account") return matchesSearch && partner.partner_status === "awaiting_account";
    if (activeTab === "contract_pending") return matchesSearch && partner.partner_status === "contract_pending";
    if (activeTab === "ready_for_cases") return matchesSearch && partner.partner_status === "ready_for_cases";
    if (activeTab === "needs_followup") return matchesSearch && isStalePartner(partner);

    return matchesSearch;
  });

  // Count calculations
  const awaitingAccountCount = partners.filter((p) => p.partner_status === "awaiting_account").length;
  const contractPendingCount = partners.filter((p) => p.partner_status === "contract_pending").length;
  const readyForCasesCount = partners.filter((p) => p.partner_status === "ready_for_cases").length;
  const needsFollowupCount = partners.filter((p) => isStalePartner(p)).length;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">New Partners Queue</h1>
            <p className="text-muted-foreground">
              Partners in the onboarding process - from account creation to first case
            </p>
          </div>
          <Button variant="outline" onClick={fetchNewPartners} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </div>

        {/* Stale Partners Alert */}
        {needsFollowupCount > 0 && (
          <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <strong>{needsFollowupCount} partner{needsFollowupCount > 1 ? "s" : ""}</strong> have been in the queue for over 7 days without progressing. Consider following up.
            </AlertDescription>
          </Alert>
        )}

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-5">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total New Partners</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{partners.length}</div>
              <p className="text-xs text-muted-foreground">In onboarding</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Awaiting Account</CardTitle>
              <UserPlus className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{awaitingAccountCount}</div>
              <p className="text-xs text-muted-foreground">Need to create account</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Contract Pending</CardTitle>
              <FileText className="h-4 w-4 text-amber-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{contractPendingCount}</div>
              <p className="text-xs text-muted-foreground">Awaiting contract</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Ready for Cases</CardTitle>
              <Clock className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{readyForCasesCount}</div>
              <p className="text-xs text-muted-foreground">Awaiting first case</p>
            </CardContent>
          </Card>

          <Card className={needsFollowupCount > 0 ? "border-amber-500" : ""}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Needs Follow-up</CardTitle>
              <AlertTriangle className={`h-4 w-4 ${needsFollowupCount > 0 ? "text-amber-500" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${needsFollowupCount > 0 ? "text-amber-600" : ""}`}>
                {needsFollowupCount}
              </div>
              <p className="text-xs text-muted-foreground">7+ days in queue</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs and Table */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Partner Onboarding Queue
              </CardTitle>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search partners..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="mb-4">
              <TabsList>
                <TabsTrigger value="all">All ({partners.length})</TabsTrigger>
                <TabsTrigger value="awaiting_account">Awaiting Account ({awaitingAccountCount})</TabsTrigger>
                <TabsTrigger value="contract_pending">Contract Pending ({contractPendingCount})</TabsTrigger>
                <TabsTrigger value="ready_for_cases">Ready for Cases ({readyForCasesCount})</TabsTrigger>
                <TabsTrigger value="needs_followup" className={needsFollowupCount > 0 ? "text-amber-600" : ""}>
                  Needs Follow-up ({needsFollowupCount})
                </TabsTrigger>
              </TabsList>
            </Tabs>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
              </div>
            ) : filteredPartners.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No partners in this queue</p>
                <p className="text-sm">Partners will appear here as they progress through onboarding</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Partner</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Source</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Industry</TableHead>
                    <TableHead>Joined</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredPartners.map((partner) => {
                    const isStale = isStalePartner(partner);
                    const daysOverdue = getDaysOverdue(partner.created_at);

                    return (
                      <TableRow key={partner.id} className={isStale ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            {isStale && (
                              <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                            )}
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{partner.name}</span>
                                {partner.notes && (
                                  <TooltipProvider>
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <MessageSquare className="h-4 w-4 text-primary cursor-help" />
                                      </TooltipTrigger>
                                      <TooltipContent className="max-w-xs">
                                        <p className="text-sm font-medium mb-1">Admin Notes:</p>
                                        <p className="text-sm">{partner.notes}</p>
                                      </TooltipContent>
                                    </Tooltip>
                                  </TooltipProvider>
                                )}
                              </div>
                              <div className="text-sm text-muted-foreground">
                                {partner.contact_email}
                              </div>
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex flex-col gap-1">
                            {getStatusBadge(partner.partner_status)}
                            {isStale && (
                              <Badge variant="outline" className="text-amber-600 border-amber-500 text-xs">
                                {daysOverdue}d overdue
                              </Badge>
                            )}
                          </div>
                        </TableCell>
                        <TableCell>{getSourceBadge(partner.source_type)}</TableCell>
                        <TableCell>{getPartnerTypeBadge(partner.partner_type)}</TableCell>
                        <TableCell className="capitalize">
                          {partner.industry_type?.replace(/_/g, " ") || "N/A"}
                        </TableCell>
                        <TableCell>
                          <div className={`text-sm ${isStale ? "text-amber-600 font-medium" : "text-muted-foreground"}`}>
                            {formatDistanceToNow(new Date(partner.created_at), {
                              addSuffix: true,
                            })}
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem
                                onClick={() => navigate(`/admin/client/${partner.id}/cases`)}
                              >
                                <Eye className="h-4 w-4 mr-2" />
                                View Profile
                              </DropdownMenuItem>
                              <DropdownMenuSeparator />
                              
                              {/* Awaiting Account Actions */}
                              {partner.partner_status === "awaiting_account" && (
                                <>
                                  <DropdownMenuItem
                                    onClick={() => handleSendInvite(partner)}
                                    disabled={sending === partner.id}
                                  >
                                    <Send className="h-4 w-4 mr-2" />
                                    {sending === partner.id ? "Sending..." : "Send Invite"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => handleSendReminder(partner, "account_activation")}
                                    disabled={sending === partner.id}
                                  >
                                    <Bell className="h-4 w-4 mr-2" />
                                    {sending === partner.id ? "Sending..." : "Send Reminder"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem onClick={() => copyInviteLink(partner)}>
                                    <Copy className="h-4 w-4 mr-2" />
                                    Copy Invite Link
                                  </DropdownMenuItem>
                                </>
                              )}
                              
                              {/* Contract Pending Actions */}
                              {partner.partner_status === "contract_pending" && (
                                <>
                                  <DropdownMenuItem
                                    onClick={() => handleSendReminder(partner, "contract_pending")}
                                    disabled={sending === partner.id}
                                  >
                                    <Mail className="h-4 w-4 mr-2" />
                                    {sending === partner.id ? "Sending..." : "Send Contract Reminder"}
                                  </DropdownMenuItem>
                                  <DropdownMenuItem
                                    onClick={() => navigate(`/admin/partner-contracts`)}
                                  >
                                    <FileText className="h-4 w-4 mr-2" />
                                    Go to Contracts
                                  </DropdownMenuItem>
                                </>
                              )}
                              
                              {/* Ready for Cases Actions */}
                              {partner.partner_status === "ready_for_cases" && (
                                <DropdownMenuItem
                                  onClick={() => handleSendReminder(partner, "case_submission")}
                                  disabled={sending === partner.id}
                                >
                                  <Mail className="h-4 w-4 mr-2" />
                                  {sending === partner.id ? "Sending..." : "Send Case Reminder"}
                                </DropdownMenuItem>
                              )}
                              
                              <DropdownMenuSeparator />
                              
                              {/* Archive Action - always available */}
                              <DropdownMenuItem
                                onClick={() => archivePartner(partner)}
                                disabled={sending === partner.id}
                                className="text-destructive focus:text-destructive"
                              >
                                <Archive className="h-4 w-4 mr-2" />
                                {sending === partner.id ? "Archiving..." : "Archive Partner"}
                              </DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
