import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Mail, Phone, MapPin, DollarSign, Calendar, User, CheckCircle, Clock, AlertCircle, MessageSquare, Building2, Lightbulb } from "lucide-react";
import { format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { LeadScoreBreakdown } from "@/components/admin/LeadScoreBreakdown";

interface Lead {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone: string;
  state: string;
  county?: string | null;
  judgment_amount: string | null;
  judgment_date: string | null;
  debtor_name: string | null;
  case_details: string | null;
  status: string;
  lead_score: number | null;
  assigned_to: string | null;
  notes: string | null;
  page_path: string | null;
  page_type: string | null;
  client_type: string | null;
  ft_source: string | null;
  ft_medium: string | null;
  ft_campaign: string | null;
  knows_debtor_address?: string | null;
  knows_debtor_employer?: string | null;
  debtor_bankruptcy_status?: string | null;
  previous_collection_attempts?: boolean | null;
  industry_specific_answers?: any;
}

export default function LeadsInbox() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [responseNote, setResponseNote] = useState("");
  const [invitationLink, setInvitationLink] = useState<string | null>(null);
  const [showInvitationDialog, setShowInvitationDialog] = useState(false);

  useEffect(() => {
    fetchLeads();
  }, [filterStatus]);

  const fetchLeads = async () => {
    setIsLoading(true);
    try {
      let query = supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });

      if (filterStatus !== "all") {
        query = query.eq("status", filterStatus);
      }

      const { data, error } = await query;

      if (error) throw error;
      setLeads(data || []);
    } catch (error) {
      console.error("Error fetching leads:", error);
      toast({
        title: "Error",
        description: "Failed to load leads",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const updateLeadStatus = async (leadId: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("leads")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", leadId);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Lead marked as ${newStatus}`,
      });

      fetchLeads();
      if (selectedLead?.id === leadId) {
        setSelectedLead({ ...selectedLead, status: newStatus });
      }
    } catch (error) {
      console.error("Error updating lead:", error);
      toast({
        title: "Error",
        description: "Failed to update lead status",
        variant: "destructive",
      });
    }
  };

  const convertLeadToClient = async (leadId: string) => {
    try {
      const lead = leads.find((l) => l.id === leadId);
      if (!lead) return;

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      toast({
        title: "Sending Invitation...",
        description: "Creating account invitation and sending email",
      });

      // Call edge function to send invitation
      const { data, error } = await supabase.functions.invoke("send-lead-invitation", {
        body: {
          lead_id: leadId,
          invited_by: user.id,
        },
      });

      if (error) throw error;

      // Show the invitation link
      if (data?.invitation_link) {
        setInvitationLink(data.invitation_link);
        setShowInvitationDialog(true);
      }

      // Show different message based on email status
      if (data?.email_sent) {
        toast({
          title: "Invitation Email Sent!",
          description: `${lead.full_name} will receive an email at ${lead.email} with a link to create their account.`,
        });
      } else {
        toast({
          title: "Invitation Created",
          description: data?.email_status === 'no_api_key' 
            ? "Email not configured - share the link manually" 
            : `Invitation link created. Share it with ${lead.full_name}`,
          variant: data?.email_status === 'no_api_key' ? "destructive" : "default",
        });
      }

      // Update lead status to converted
      await updateLeadStatus(leadId, "converted");
      
      fetchLeads();
    } catch (error) {
      console.error("Error converting lead:", error);
      toast({
        title: "Error",
        description: "Failed to send invitation",
        variant: "destructive",
      });
    }
  };

  const addNote = async () => {
    if (!selectedLead || !responseNote.trim()) return;

    try {
      const currentNotes = selectedLead.notes || "";
      const newNote = `[${format(new Date(), "PPpp")}] ${responseNote}\n\n${currentNotes}`;

      const { error } = await supabase
        .from("leads")
        .update({ notes: newNote, updated_at: new Date().toISOString() })
        .eq("id", selectedLead.id);

      if (error) throw error;

      toast({
        title: "Note Added",
        description: "Your note has been saved",
      });

      setResponseNote("");
      fetchLeads();
      setSelectedLead({ ...selectedLead, notes: newNote });
    } catch (error) {
      console.error("Error adding note:", error);
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      });
    }
  };

  const filteredLeads = leads.filter((lead) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      lead.full_name?.toLowerCase().includes(query) ||
      lead.email?.toLowerCase().includes(query) ||
      lead.phone?.includes(query) ||
      lead.debtor_name?.toLowerCase().includes(query)
    );
  });

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "new":
        return <Badge variant="default">New</Badge>;
      case "contacted":
        return <Badge className="bg-blue-600">Contacted</Badge>;
      case "qualified":
        return <Badge className="bg-green-600">Qualified</Badge>;
      case "converted":
        return <Badge className="bg-purple-600">Converted</Badge>;
      case "rejected":
        return <Badge variant="destructive">Rejected</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const getLeadScoreBadge = (score: number | null) => {
    if (!score) return <Badge variant="outline">No Score</Badge>;
    if (score >= 70) return <Badge className="bg-green-600">{score} - Excellent</Badge>;
    if (score >= 50) return <Badge className="bg-yellow-600">{score} - Good</Badge>;
    return <Badge variant="secondary">{score} - Fair</Badge>;
  };

  // Helper to display submission source as a user-friendly badge
  const getSubmissionSourceBadge = (lead: Lead) => {
    const pagePath = lead.page_path;
    const pageType = lead.page_type;

    // Exit Intent Popup - check first since it can come from any page
    if (pageType === 'exit_intent' || lead.full_name === 'Exit Intent Lead') {
      return (
        <Badge variant="outline" className="bg-orange-100 text-orange-700 border-orange-300">
          🚪 Exit Intent
        </Badge>
      );
    }

    // Contact Us page
    if (pagePath === '/contact-us' || pageType === 'contact') {
      return (
        <Badge variant="outline" className="bg-gray-100 text-gray-700 border-gray-300">
          📧 Contact Inquiry
        </Badge>
      );
    }

    // Single case submission
    if (pagePath === '/submit-your-case' || pageType === 'single_case') {
      return (
        <Badge variant="outline" className="bg-blue-100 text-blue-700 border-blue-300">
          📄 Single Case
        </Badge>
      );
    }

    // Bulk submission
    if (pagePath === '/bulk-case-submission' || pageType === 'bulk_submission') {
      return (
        <Badge variant="outline" className="bg-purple-100 text-purple-700 border-purple-300">
          📦 Bulk Submission
        </Badge>
      );
    }

    // Industry/State landing pages
    if (pageType === 'lead_landing' || pagePath?.includes('-judgment-recovery') || pagePath?.includes('-judgments')) {
      return (
        <Badge variant="outline" className="bg-teal-100 text-teal-700 border-teal-300">
          🎯 Landing Page
        </Badge>
      );
    }

    // Default fallback with page path
    return (
      <Badge variant="outline" className="text-muted-foreground">
        {pagePath || 'Unknown'}
      </Badge>
    );
  };

  // Helper functions for displaying industry-specific answers
  const getIndustryAnswerLabel = (key: string): string => {
    const labels: Record<string, string> = {
      submitter_type: 'Submitter Type',
      business_type: 'Business Type',
      rental_units: 'Rental Units',
      landlord_clients: 'Landlord Clients',
      who_files_judgments: 'Who Files Judgments',
      practice_areas: 'Practice Areas',
      practice_type: 'Practice Type',
      contracting_type: 'Contracting Type',
      business_nature: 'Business Nature',
      lending_type: 'Lending Type',
      portfolio_size: 'Portfolio Size',
      government_type: 'Government Type',
      other_description: 'Description',
    };
    return labels[key] || key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const formatIndustryAnswerValue = (key: string, value: string): string => {
    const formatters: Record<string, Record<string, string>> = {
      submitter_type: {
        individual: 'Individual',
        business: 'Business / Organization',
      },
      who_files_judgments: {
        pm_files: 'PM files on behalf of owners',
        owner_does: 'Property owner files',
      },
    };
    return formatters[key]?.[value] || value.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  };

  const getExpectedQuestionsForType = (businessType: string | null | undefined): string[] => {
    if (!businessType) return [];
    
    const questionsByType: Record<string, string[]> = {
      landlord: ['rental_units'],
      property_management: ['landlord_clients', 'who_files_judgments'],
      law_firm: ['practice_areas'],
      medical: ['practice_type'],
      contractor: ['contracting_type'],
      small_business: ['business_nature'],
      lender: ['lending_type'],
      judgment_investor: ['portfolio_size'],
      government: ['government_type'],
      other: ['other_description'],
    };
    
    return questionsByType[businessType] || [];
  };

  // Detect if lead should be suggested for partner program
  const shouldSuggestPartner = (lead: Lead): boolean => {
    const answers = lead.industry_specific_answers || {};
    return answers.business_type === 'property_management' && answers.who_files_judgments === 'owner_does';
  };

  const stats = {
    total: leads.length,
    new: leads.filter((l) => l.status === "new").length,
    contacted: leads.filter((l) => l.status === "contacted").length,
    qualified: leads.filter((l) => l.status === "qualified").length,
    converted: leads.filter((l) => l.status === "converted").length,
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Leads Inbox</h1>
        <p className="text-muted-foreground">View and respond to case submission requests</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Total Leads</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.total}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">New</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{stats.new}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Contacted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{stats.contacted}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Qualified</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{stats.qualified}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Converted</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{stats.converted}</div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <Input
              placeholder="Search by name, email, phone, or debtor..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="md:max-w-sm"
            />
            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="md:w-[200px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="converted">Converted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Leads Table */}
      <Card>
        <CardHeader>
          <CardTitle>Submissions ({filteredLeads.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8">Loading leads...</div>
          ) : filteredLeads.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No leads found matching your criteria
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Contact</TableHead>
                  <TableHead>State</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Score</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Source</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow key={lead.id}>
                    <TableCell className="text-sm">
                      {format(new Date(lead.created_at), "MMM d, yyyy")}
                      <br />
                      <span className="text-muted-foreground text-xs">
                        {format(new Date(lead.created_at), "h:mm a")}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="font-medium">{lead.full_name}</div>
                      {lead.debtor_name && (
                        <div className="text-sm text-muted-foreground">vs. {lead.debtor_name}</div>
                      )}
                    </TableCell>
                    <TableCell>
                      <div className="text-sm">
                        <div className="flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          {lead.email}
                        </div>
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Phone className="h-3 w-3" />
                          {lead.phone}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>{lead.state || "N/A"}</TableCell>
                    <TableCell>
                      {lead.judgment_amount ? `$${parseFloat(lead.judgment_amount).toLocaleString()}` : "N/A"}
                    </TableCell>
                    <TableCell>{getLeadScoreBadge(lead.lead_score)}</TableCell>
                    <TableCell>{getStatusBadge(lead.status)}</TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        {getSubmissionSourceBadge(lead)}
                        {lead.ft_source && (
                          <div className="text-xs text-muted-foreground">{lead.ft_source}</div>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Dialog>
                        <DialogTrigger asChild>
                          <Button variant="outline" size="sm" onClick={() => setSelectedLead(lead)}>
                            View
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                          <DialogHeader>
                            <DialogTitle>Lead Details</DialogTitle>
                          </DialogHeader>
                          {selectedLead && (
                            <div className="space-y-6">
                              {/* Status & Score */}
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                  {getStatusBadge(selectedLead.status)}
                                  {getLeadScoreBadge(selectedLead.lead_score)}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  Submitted {format(new Date(selectedLead.created_at), "PPpp")}
                                </div>
                              </div>

                              {/* Lead Score Breakdown */}
                              <LeadScoreBreakdown
                                judgmentAmount={selectedLead.judgment_amount ? parseFloat(selectedLead.judgment_amount) : null}
                                state={selectedLead.state}
                                clientType={selectedLead.client_type}
                                judgmentDate={selectedLead.judgment_date}
                                ftMedium={selectedLead.ft_medium}
                                totalScore={selectedLead.lead_score}
                                knowsDebtorAddress={selectedLead.knows_debtor_address}
                                knowsDebtorEmployer={selectedLead.knows_debtor_employer}
                                debtorBankruptcyStatus={selectedLead.debtor_bankruptcy_status}
                                previousCollectionAttempts={selectedLead.previous_collection_attempts}
                              />

                              <Tabs defaultValue="details">
                                <TabsList className="grid w-full grid-cols-3">
                                  <TabsTrigger value="details">Details</TabsTrigger>
                                  <TabsTrigger value="notes">Notes</TabsTrigger>
                                  <TabsTrigger value="attribution">Attribution</TabsTrigger>
                                </TabsList>

                                <TabsContent value="details" className="space-y-4">
                                  <div className="grid md:grid-cols-2 gap-4">
                                    <div>
                                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                                        <User className="h-4 w-4" />
                                        Contact Information
                                      </h4>
                                      <div className="space-y-2 text-sm">
                                        <div>
                                          <span className="text-muted-foreground">Name:</span>{" "}
                                          <span className="font-medium">{selectedLead.full_name}</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Mail className="h-3 w-3 text-muted-foreground" />
                                          <a href={`mailto:${selectedLead.email}`} className="text-primary hover:underline">
                                            {selectedLead.email}
                                          </a>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <Phone className="h-3 w-3 text-muted-foreground" />
                                          <a href={`tel:${selectedLead.phone}`} className="text-primary hover:underline">
                                            {selectedLead.phone}
                                          </a>
                                        </div>
                                        <div className="flex items-center gap-2">
                                          <MapPin className="h-3 w-3 text-muted-foreground" />
                                          {selectedLead.state}
                                        </div>
                                      </div>
                                    </div>

                                    <div>
                                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                                        <DollarSign className="h-4 w-4" />
                                        Judgment Details
                                      </h4>
                                      <div className="space-y-2 text-sm">
                                        {selectedLead.judgment_amount && (
                                          <div>
                                            <span className="text-muted-foreground">Amount:</span>{" "}
                                            <span className="font-medium text-lg">
                                              ${parseFloat(selectedLead.judgment_amount).toLocaleString()}
                                            </span>
                                          </div>
                                        )}
                                        {selectedLead.judgment_date && (
                                          <div className="flex items-center gap-2">
                                            <Calendar className="h-3 w-3 text-muted-foreground" />
                                            {format(new Date(selectedLead.judgment_date), "MMMM d, yyyy")}
                                          </div>
                                        )}
                                        {selectedLead.debtor_name && (
                                          <div>
                                            <span className="text-muted-foreground">Debtor:</span>{" "}
                                            <span className="font-medium">{selectedLead.debtor_name}</span>
                                          </div>
                                        )}
                                        {selectedLead.client_type && (
                                          <div>
                                            <span className="text-muted-foreground">Type:</span>{" "}
                                            <Badge variant="outline">{selectedLead.client_type}</Badge>
                                          </div>
                                        )}
                                      </div>
                                    </div>
                                  </div>

                                  {/* Client Profile Section */}
                                  {(selectedLead.industry_specific_answers && Object.keys(selectedLead.industry_specific_answers).length > 0) && (
                                    <div className="border-t pt-4">
                                      <h4 className="font-semibold mb-2 flex items-center gap-2">
                                        <Building2 className="h-4 w-4" />
                                        Client Profile
                                        {shouldSuggestPartner(selectedLead) && (
                                          <Badge className="bg-amber-500 text-white ml-2">
                                            <Lightbulb className="h-3 w-3 mr-1" />
                                            Potential Partner
                                          </Badge>
                                        )}
                                      </h4>
                                      <div className="grid md:grid-cols-2 gap-2">
                                        {(() => {
                                          const answers = selectedLead.industry_specific_answers || {};
                                          const businessType = answers.business_type;
                                          const expectedQuestions = getExpectedQuestionsForType(businessType);
                                          const allKeys = new Set(['submitter_type', 'business_type', ...expectedQuestions, ...Object.keys(answers)]);
                                          
                                          return Array.from(allKeys).map((key) => {
                                            const value = answers[key];
                                            const hasValue = value !== undefined && value !== null && value !== '';
                                            
                                            return (
                                              <div key={key} className="text-sm">
                                                <span className="text-muted-foreground">{getIndustryAnswerLabel(key)}:</span>{' '}
                                                {hasValue ? (
                                                  <span className="font-medium">{formatIndustryAnswerValue(key, value as string)}</span>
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

                                  {selectedLead.case_details && (
                                    <div>
                                      <h4 className="font-semibold mb-2">Case Details</h4>
                                      <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap">
                                        {selectedLead.case_details}
                                      </div>
                                    </div>
                                  )}

                                  {/* Quick Actions with Explanations */}
                                  <div className="space-y-3 border-t pt-4">
                                    <h4 className="font-semibold text-sm">Actions</h4>
                                    <div className="grid gap-2">
                                      <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                        <div>
                                          <span className="font-medium text-sm">Mark Contacted</span>
                                          <p className="text-xs text-muted-foreground">Record that you've reached out to this lead</p>
                                        </div>
                                        <Button 
                                          onClick={() => updateLeadStatus(selectedLead.id, "contacted")} 
                                          size="sm"
                                          disabled={selectedLead.status === "contacted"}
                                        >
                                          <Phone className="h-4 w-4 mr-2" />
                                          Contacted
                                        </Button>
                                      </div>
                                      
                                      <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                        <div>
                                          <span className="font-medium text-sm">Mark Qualified</span>
                                          <p className="text-xs text-muted-foreground">Lead passed screening and is a good fit</p>
                                        </div>
                                        <Button
                                          onClick={() => updateLeadStatus(selectedLead.id, "qualified")}
                                          size="sm"
                                          variant="secondary"
                                          disabled={selectedLead.status === "qualified"}
                                        >
                                          <CheckCircle className="h-4 w-4 mr-2" />
                                          Qualified
                                        </Button>
                                      </div>
                                      
                                      <div className="flex items-center justify-between p-2 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-800">
                                        <div>
                                          <span className="font-medium text-sm">Convert to Client</span>
                                          <p className="text-xs text-muted-foreground">
                                            Sends an email invitation to create an account
                                          </p>
                                        </div>
                                        <Button
                                          onClick={() => convertLeadToClient(selectedLead.id)}
                                          size="sm"
                                          className="bg-purple-600 hover:bg-purple-700"
                                          disabled={selectedLead.status === "converted"}
                                        >
                                          <Mail className="h-4 w-4 mr-2" />
                                          {selectedLead.status === "converted" ? "Converted" : "Send Invite"}
                                        </Button>
                                      </div>
                                      
                                      <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                        <div>
                                          <span className="font-medium text-sm">Reject Lead</span>
                                          <p className="text-xs text-muted-foreground">Mark as not suitable for services</p>
                                        </div>
                                        <Button
                                          onClick={() => updateLeadStatus(selectedLead.id, "rejected")}
                                          size="sm"
                                          variant="destructive"
                                          disabled={selectedLead.status === "rejected"}
                                        >
                                          <AlertCircle className="h-4 w-4 mr-2" />
                                          Reject
                                        </Button>
                                      </div>
                                    </div>
                                  </div>
                                </TabsContent>

                                <TabsContent value="notes" className="space-y-4">
                                  <div>
                                    <h4 className="font-semibold mb-2">Add Note</h4>
                                    <Textarea
                                      placeholder="Add your follow-up notes here..."
                                      value={responseNote}
                                      onChange={(e) => setResponseNote(e.target.value)}
                                      rows={4}
                                    />
                                    <Button onClick={addNote} className="mt-2" disabled={!responseNote.trim()}>
                                      <MessageSquare className="h-4 w-4 mr-2" />
                                      Add Note
                                    </Button>
                                  </div>

                                  {selectedLead.notes && (
                                    <div>
                                      <h4 className="font-semibold mb-2">Notes History</h4>
                                      <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap max-h-60 overflow-y-auto">
                                        {selectedLead.notes}
                                      </div>
                                    </div>
                                  )}
                                </TabsContent>

                                <TabsContent value="attribution" className="space-y-4">
                                  <div className="bg-muted/50 p-3 rounded-lg text-xs text-muted-foreground mb-4">
                                    <strong>What is attribution?</strong> Tracks how this lead found your website. 
                                    "Direct" means they typed the URL directly or used a bookmark. 
                                    UTM parameters from marketing campaigns show specific sources.
                                  </div>
                                  <div className="grid md:grid-cols-2 gap-4 text-sm">
                                    <div>
                                      <h4 className="font-semibold mb-2">First Touch</h4>
                                      <div className="space-y-1">
                                        <div>
                                          <span className="text-muted-foreground">Source:</span>{" "}
                                          <span className={!selectedLead.ft_source ? "italic text-muted-foreground" : ""}>
                                            {selectedLead.ft_source || "(direct visit)"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Medium:</span>{" "}
                                          <span className={!selectedLead.ft_medium ? "italic text-muted-foreground" : ""}>
                                            {selectedLead.ft_medium || "(none)"}
                                          </span>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Campaign:</span>{" "}
                                          <span className={!selectedLead.ft_campaign ? "italic text-muted-foreground" : ""}>
                                            {selectedLead.ft_campaign || "(none)"}
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                    <div>
                                      <h4 className="font-semibold mb-2">Conversion Point</h4>
                                      <div className="space-y-1">
                                        <div>
                                          <span className="text-muted-foreground">Page:</span>{" "}
                                          <Badge variant="outline">{selectedLead.page_path || "/contact-us"}</Badge>
                                        </div>
                                        <div>
                                          <span className="text-muted-foreground">Lead Type:</span>{" "}
                                          <Badge variant="secondary">{selectedLead.client_type || "general"}</Badge>
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                </TabsContent>
                              </Tabs>
                            </div>
                          )}
                        </DialogContent>
                      </Dialog>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Invitation Link Dialog */}
      <Dialog open={showInvitationDialog} onOpenChange={setShowInvitationDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Invitation Link Generated</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Share this link with the lead to complete their signup:
            </p>
            <div className="flex items-center space-x-2">
              <Input
                value={invitationLink || ""}
                readOnly
                className="flex-1"
              />
              <Button
                size="sm"
                onClick={() => {
                  if (invitationLink) {
                    navigator.clipboard.writeText(invitationLink);
                    toast({
                      title: "Copied!",
                      description: "Invitation link copied to clipboard",
                    });
                  }
                }}
              >
                Copy
              </Button>
            </div>
            <div className="text-xs text-muted-foreground">
              This link expires in 7 days
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
    </DashboardLayout>
  );
}
