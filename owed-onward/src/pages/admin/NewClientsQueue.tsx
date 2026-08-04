import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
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
import { supabase } from "@/integrations/supabase/client";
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
  Archive,
  FileText,
  CheckCircle,
  ExternalLink,
  Layers,
} from "lucide-react";
import { ArchiveClientDialog } from "@/components/dialogs/ArchiveClientDialog";
import { ClientProfileDialog } from "@/components/admin/ClientProfileDialog";
import { SendClientReminderDialog } from "@/components/admin/SendClientReminderDialog";

interface ClientWithCases {
  id: string;
  name: string;
  contact_email: string;
  contact_phone: string | null;
  created_at: string;
  account_status: string;
  source_type: string;
  industry_type: string | null;
  total_cases: number;
  pending_review_count: number;
  submission_type: "individual" | "batch" | "mixed" | "none";
}

export default function NewClientsQueue() {
  const navigate = useNavigate();
  const [clients, setClients] = useState<ClientWithCases[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [archiveClient, setArchiveClient] = useState<ClientWithCases | null>(null);
  const [viewClient, setViewClient] = useState<ClientWithCases | null>(null);
  const [reminderClient, setReminderClient] = useState<ClientWithCases | null>(null);

  useEffect(() => {
    fetchClientsWithCases();
  }, []);

  const fetchClientsWithCases = async () => {
    setIsLoading(true);
    try {
      // Get organizations with new_signup or pending_submission status ONLY
      // (onboarding clients have already been approved and move downstream)
      const { data: orgs, error } = await supabase
        .from("organizations")
        .select(`
          id,
          name,
          contact_email,
          contact_phone,
          created_at,
          account_status,
          source_type,
          industry_type
        `)
        .in("account_status", ["new_signup", "pending_submission"])
        .is("archived_at", null)
        .order("created_at", { ascending: false });

      if (error) throw error;

      // Get case counts for each org
      const orgIds = (orgs || []).map((o) => o.id);
      
      if (orgIds.length === 0) {
        setClients([]);
        return;
      }

      const { data: cases } = await supabase
        .from("cases")
        .select("organization_id, status, batch_id")
        .in("organization_id", orgIds);

      // Calculate counts and submission type per org
      const caseStats = (cases || []).reduce((acc, c) => {
        if (!acc[c.organization_id]) {
          acc[c.organization_id] = { total: 0, pending_review: 0, hasBatch: false, hasIndividual: false };
        }
        acc[c.organization_id].total++;
        if (c.status === "pending_review") {
          acc[c.organization_id].pending_review++;
          // Track submission type for pending cases
          if (c.batch_id) {
            acc[c.organization_id].hasBatch = true;
          } else {
            acc[c.organization_id].hasIndividual = true;
          }
        }
        return acc;
      }, {} as Record<string, { total: number; pending_review: number; hasBatch: boolean; hasIndividual: boolean }>);

      const clientsWithCases: ClientWithCases[] = (orgs || []).map((org) => {
        const stats = caseStats[org.id];
        let submissionType: "individual" | "batch" | "mixed" | "none" = "none";
        if (stats) {
          if (stats.hasBatch && stats.hasIndividual) {
            submissionType = "mixed";
          } else if (stats.hasBatch) {
            submissionType = "batch";
          } else if (stats.hasIndividual) {
            submissionType = "individual";
          }
        }
        
        return {
          ...org,
          total_cases: stats?.total || 0,
          pending_review_count: stats?.pending_review || 0,
          submission_type: submissionType,
        };
      });

      setClients(clientsWithCases);
    } catch (error) {
      console.error("Error fetching clients:", error);
      toast.error("Failed to load clients");
    } finally {
      setIsLoading(false);
    }
  };

  const getSourceBadge = (sourceType: string) => {
    switch (sourceType) {
      case "lead_conversion":
        return <Badge variant="secondary">From Lead</Badge>;
      case "partner_referral":
        return <Badge className="bg-purple-500/10 text-purple-500">Referral</Badge>;
      case "direct_signup":
        return <Badge variant="outline">Direct</Badge>;
      default:
        return <Badge variant="outline">Manual</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new_signup":
        return <Badge className="bg-blue-500/10 text-blue-500">New Signup</Badge>;
      case "pending_submission":
        return <Badge className="bg-amber-500/10 text-amber-500">Awaiting Cases</Badge>;
      case "onboarding":
        return <Badge className="bg-purple-500/10 text-purple-500">Onboarding</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const isStaleClient = (client: ClientWithCases) => {
    const daysSinceSignup = differenceInDays(new Date(), new Date(client.created_at));
    return daysSinceSignup >= 7 && client.total_cases === 0;
  };

  const getDaysSinceSignup = (createdAt: string) => {
    return differenceInDays(new Date(), new Date(createdAt));
  };

  // Get submission type badge
  const getSubmissionTypeBadge = (type: string) => {
    switch (type) {
      case "batch":
        return <Badge className="bg-blue-500/10 text-blue-500"><Layers className="h-3 w-3 mr-1" />Batch</Badge>;
      case "individual":
        return <Badge variant="outline">Individual</Badge>;
      case "mixed":
        return <Badge className="bg-purple-500/10 text-purple-500">Mixed</Badge>;
      default:
        return null;
    }
  };

  // Filter clients based on active tab
  const getFilteredClientsByTab = () => {
    let filtered = clients;

    switch (activeTab) {
      case "direct_signup":
        // Direct signups (not from leads) with no cases yet
        filtered = clients.filter((c) => c.source_type !== "lead_conversion" && c.total_cases === 0);
        break;
      case "from_leads":
        // Clients that came from lead conversion with no cases yet
        filtered = clients.filter((c) => c.source_type === "lead_conversion" && c.total_cases === 0);
        break;
      case "needs_followup":
        // Stale clients (7+ days with no cases)
        filtered = clients.filter(isStaleClient);
        break;
      default:
        // "all" - show all
        break;
    }

    // Apply search filter
    return filtered.filter(
      (client) =>
        client.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        client.contact_email.toLowerCase().includes(searchTerm.toLowerCase())
    );
  };

  const filteredClients = getFilteredClientsByTab();

  // Calculate counts for tabs and cards
  const directSignupCount = clients.filter((c) => c.source_type !== "lead_conversion" && c.total_cases === 0).length;
  const fromLeadsCount = clients.filter((c) => c.source_type === "lead_conversion" && c.total_cases === 0).length;
  const needsFollowupCount = clients.filter(isStaleClient).length;

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">New Client Intake</h1>
            <p className="text-muted-foreground">
              Manage new clients from direct sign-ups and lead conversions
            </p>
          </div>
          <Button 
            variant="outline" 
            onClick={() => navigate("/admin/onboarding-pipeline")}
            className="gap-2"
          >
            <ExternalLink className="h-4 w-4" />
            Open Case Workflow
          </Button>
        </div>

        {/* Stale Clients Alert */}
        {needsFollowupCount > 0 && (
          <Alert className="border-amber-500 bg-amber-50 dark:bg-amber-950/20">
            <AlertTriangle className="h-4 w-4 text-amber-500" />
            <AlertDescription className="text-amber-800 dark:text-amber-200">
              <strong>{needsFollowupCount} client{needsFollowupCount > 1 ? "s" : ""}</strong> signed up over 7 days ago without submitting any cases.
              <Button
                variant="link"
                className="text-amber-800 dark:text-amber-200 underline px-1 h-auto"
                onClick={() => setActiveTab("needs_followup")}
              >
                View clients needing follow-up
              </Button>
            </AlertDescription>
          </Alert>
        )}

        {/* Summary Cards */}
        <div className="grid gap-4 md:grid-cols-4">
          <Card className={activeTab === "all" ? "ring-2 ring-primary" : ""} onClick={() => setActiveTab("all")}>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total in Queue</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{clients.length}</div>
              <p className="text-xs text-muted-foreground">Clients in intake</p>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${activeTab === "direct_signup" ? "ring-2 ring-primary" : ""}`}
            onClick={() => setActiveTab("direct_signup")}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Direct Sign-ups</CardTitle>
              <Clock className="h-4 w-4 text-blue-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{directSignupCount}</div>
              <p className="text-xs text-muted-foreground">No cases submitted yet</p>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${activeTab === "from_leads" ? "ring-2 ring-primary" : ""}`}
            onClick={() => setActiveTab("from_leads")}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">From Leads</CardTitle>
              <UserPlus className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{fromLeadsCount}</div>
              <p className="text-xs text-muted-foreground">Converted from leads</p>
            </CardContent>
          </Card>

          <Card 
            className={`cursor-pointer transition-all hover:shadow-md ${needsFollowupCount > 0 ? "border-amber-500" : ""} ${activeTab === "needs_followup" ? "ring-2 ring-primary" : ""}`}
            onClick={() => setActiveTab("needs_followup")}
          >
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Needs Follow-up</CardTitle>
              <AlertTriangle className={`h-4 w-4 ${needsFollowupCount > 0 ? "text-amber-500" : "text-muted-foreground"}`} />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${needsFollowupCount > 0 ? "text-amber-600" : ""}`}>
                {needsFollowupCount}
              </div>
              <p className="text-xs text-muted-foreground">7+ days inactive</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Table Card with Tabs */}
        <Card>
          <CardHeader>
            <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Clients Pending Review or Submission
              </CardTitle>
              <div className="relative w-full md:w-64">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search clients..."
                  className="pl-8"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
              <TabsList>
                <TabsTrigger value="all">
                  All
                  <Badge variant="secondary" className="ml-2">{clients.length}</Badge>
                </TabsTrigger>
                <TabsTrigger value="direct_signup">
                  Direct Sign-ups
                  {directSignupCount > 0 && <Badge variant="secondary" className="ml-2">{directSignupCount}</Badge>}
                </TabsTrigger>
                <TabsTrigger value="from_leads">
                  From Leads
                  {fromLeadsCount > 0 && <Badge variant="secondary" className="ml-2">{fromLeadsCount}</Badge>}
                </TabsTrigger>
                <TabsTrigger value="needs_followup">
                  Needs Follow-up
                  {needsFollowupCount > 0 && <Badge className="ml-2 bg-amber-500">{needsFollowupCount}</Badge>}
                </TabsTrigger>
              </TabsList>

              <TabsContent value={activeTab} className="mt-4">
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
                  </div>
                ) : filteredClients.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No clients found</p>
                    <p className="text-sm">
                      {activeTab === "all" 
                        ? "All clients have active cases or none have signed up yet"
                        : "No clients match this filter"}
                    </p>
                  </div>
                ) : (
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Client</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Source</TableHead>
                        <TableHead>Cases</TableHead>
                        <TableHead>Pending</TableHead>
                        <TableHead>Age</TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredClients.map((client) => {
                        const isStale = isStaleClient(client);
                        const daysSince = getDaysSinceSignup(client.created_at);

                        return (
                          <TableRow key={client.id} className={isStale ? "bg-amber-50/50 dark:bg-amber-950/20" : ""}>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                {isStale && (
                                  <AlertTriangle className="h-4 w-4 text-amber-500 flex-shrink-0" />
                                )}
                                <div>
                                  <div className="font-medium">{client.name}</div>
                                  <div className="text-sm text-muted-foreground">
                                    {client.contact_email}
                                  </div>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>{getStatusBadge(client.account_status)}</TableCell>
                            <TableCell>{getSourceBadge(client.source_type)}</TableCell>
                            <TableCell>
                              <Badge variant="outline">{client.total_cases}</Badge>
                            </TableCell>
                            <TableCell>
                              {client.pending_review_count > 0 ? (
                                <Badge className="bg-purple-500/10 text-purple-500">
                                  {client.pending_review_count}
                                </Badge>
                              ) : (
                                <span className="text-muted-foreground">-</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className={`text-sm ${isStale ? "text-amber-600 font-medium" : "text-muted-foreground"}`}>
                                {daysSince === 0 ? "Today" : `${daysSince}d`}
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
                                  <DropdownMenuItem onClick={() => setViewClient(client)}>
                                    <Eye className="h-4 w-4 mr-2" />
                                    View Profile & Cases
                                    {client.pending_review_count > 0 && (
                                      <Badge className="ml-2 bg-purple-500/10 text-purple-500 text-xs">
                                        {client.pending_review_count} pending
                                      </Badge>
                                    )}
                                  </DropdownMenuItem>
                                  {client.pending_review_count > 0 && (
                                    <DropdownMenuItem 
                                      onClick={() => navigate("/admin/onboarding-pipeline")}
                                    >
                                      <ExternalLink className="h-4 w-4 mr-2" />
                                      Open in Case Workflow
                                    </DropdownMenuItem>
                                  )}
                                  <DropdownMenuItem onClick={() => setReminderClient(client)}>
                                    <Mail className="h-4 w-4 mr-2" />
                                    Send Reminder
                                  </DropdownMenuItem>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() => setArchiveClient(client)}
                                    className="text-destructive focus:text-destructive"
                                  >
                                    <Archive className="h-4 w-4 mr-2" />
                                    Archive Client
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
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>

        {/* Client Profile Dialog */}
        {viewClient && (
          <ClientProfileDialog
            open={!!viewClient}
            onOpenChange={(open) => !open && setViewClient(null)}
            organizationId={viewClient.id}
            onDataChange={fetchClientsWithCases}
          />
        )}

        {/* Send Reminder Dialog */}
        {reminderClient && (
          <SendClientReminderDialog
            open={!!reminderClient}
            onOpenChange={(open) => !open && setReminderClient(null)}
            organizationId={reminderClient.id}
            organizationName={reminderClient.name}
            organizationEmail={reminderClient.contact_email}
            accountStatus={reminderClient.account_status}
            caseCount={reminderClient.total_cases}
            pendingCaseCount={reminderClient.pending_review_count}
          />
        )}

        {/* Archive Dialog */}
        {archiveClient && (
          <ArchiveClientDialog
            open={!!archiveClient}
            onOpenChange={(open) => !open && setArchiveClient(null)}
            organizationId={archiveClient.id}
            organizationName={archiveClient.name}
            organizationEmail={archiveClient.contact_email}
            onSuccess={fetchClientsWithCases}
          />
        )}
      </div>
    </DashboardLayout>
  );
}
