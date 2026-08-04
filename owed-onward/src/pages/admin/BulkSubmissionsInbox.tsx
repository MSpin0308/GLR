import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { StatCard } from "@/components/ui/stat-card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Inbox, Search, Filter, Mail, CheckCircle, XCircle, Clock, DollarSign, Users, TrendingUp, Phone, MapPin, Building2, Lightbulb, AlertCircle, MessageSquare, User, Calendar } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow, format } from "date-fns";
import { ContactOutcomeDropdown, ContactOutcome } from "@/components/admin/ContactOutcomeDropdown";
import { SendFollowUpDialog, getTemplateSubject, getTemplateBody, FollowUpData } from "@/components/admin/SendFollowUpDialog";

interface BulkSubmission {
  id: string;
  full_name: string;
  email: string;
  phone: string;
  client_type: string;
  state: string;
  estimated_case_count: number;
  total_judgment_value: string;
  status: string;
  lead_score: number;
  created_at: string;
  assigned_to: string | null;
  notes: string | null;
  industry_specific_answers?: any;
  case_details?: string | null;
  knows_debtor_address?: string | null;
  knows_debtor_employer?: string | null;
  debtor_bankruptcy_status?: string | null;
  previous_collection_attempts?: boolean | null;
  contact_attempts?: number;
  last_contact_attempt?: string | null;
  contact_outcome?: string | null;
}

export default function BulkSubmissionsInbox() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [submissions, setSubmissions] = useState<BulkSubmission[]>([]);
  const [filteredSubmissions, setFilteredSubmissions] = useState<BulkSubmission[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedSubmission, setSelectedSubmission] = useState<BulkSubmission | null>(null);
  const [responseNote, setResponseNote] = useState("");
  
  // Follow-up dialog state
  const [showFollowUpDialog, setShowFollowUpDialog] = useState(false);
  const [followUpLead, setFollowUpLead] = useState<BulkSubmission | null>(null);
  const [followUpProcessing, setFollowUpProcessing] = useState(false);
  
  // Filters
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [minLeadScore, setMinLeadScore] = useState<number>(0);
  
  // Stats
  const [stats, setStats] = useState({
    total: 0,
    new: 0,
    contacted: 0,
    converted: 0,
    avgLeadScore: 0,
  });

  useEffect(() => {
    fetchSubmissions();
  }, []);

  useEffect(() => {
    applyFilters();
  }, [submissions, statusFilter, searchTerm, minLeadScore]);

  const fetchSubmissions = async () => {
    try {
      const { data, error } = await supabase
        .from("bulk_case_submissions")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;

      if (data) {
        setSubmissions(data);
        calculateStats(data);
      }
    } catch (error) {
      console.error("Error fetching submissions:", error);
      toast({
        title: "Error",
        description: "Failed to load submissions",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (data: BulkSubmission[]) => {
    setStats({
      total: data.length,
      new: data.filter(s => s.status === "new").length,
      contacted: data.filter(s => s.status === "contacted").length,
      converted: data.filter(s => s.status === "converted").length,
      avgLeadScore: data.reduce((sum, s) => sum + (s.lead_score || 0), 0) / (data.length || 1),
    });
  };

  const applyFilters = () => {
    let filtered = [...submissions];

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter(s => s.status === statusFilter);
    }

    // Search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      filtered = filtered.filter(s => 
        s.full_name.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term) ||
        s.phone.includes(term) ||
        s.client_type?.toLowerCase().includes(term)
      );
    }

    // Lead score filter
    if (minLeadScore > 0) {
      filtered = filtered.filter(s => (s.lead_score || 0) >= minLeadScore);
    }

    setFilteredSubmissions(filtered);
  };

  const updateStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ status: newStatus })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Status Updated",
        description: `Submission marked as ${newStatus}`,
      });

      fetchSubmissions();
    } catch (error) {
      console.error("Error updating status:", error);
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      });
    }
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { variant: "default" | "secondary" | "destructive" | "outline", label: string }> = {
      new: { variant: "default", label: "New" },
      contacted: { variant: "secondary", label: "Contacted" },
      qualified: { variant: "outline", label: "Qualified" },
      converted: { variant: "outline", label: "Converted" },
      rejected: { variant: "destructive", label: "Rejected" },
    };

    const config = variants[status] || { variant: "outline" as const, label: status };
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getLeadScoreBadge = (score: number | null) => {
    if (!score) return <Badge variant="outline">N/A</Badge>;
    
    if (score >= 80) return <Badge className="bg-accent text-accent-foreground">Excellent ({score})</Badge>;
    if (score >= 70) return <Badge className="bg-primary text-primary-foreground">High ({score})</Badge>;
    if (score >= 60) return <Badge variant="secondary">Good ({score})</Badge>;
    return <Badge variant="outline">Fair ({score})</Badge>;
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

  // Detect if submission should be suggested for partner program
  const shouldSuggestPartner = (submission: BulkSubmission): boolean => {
    const answers = submission.industry_specific_answers || {};
    return answers.business_type === 'property_management' && answers.who_files_judgments === 'owner_does';
  };

  const handleContactOutcome = async (id: string, outcome: ContactOutcome) => {
    try {
      // Get current submission to increment contact attempts
      const submission = submissions.find(s => s.id === id);
      const currentAttempts = submission?.contact_attempts || 0;

      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({
          contact_outcome: outcome,
          contact_attempts: currentAttempts + 1,
          last_contact_attempt: new Date().toISOString(),
          status: "contacted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Contact Logged",
        description: `Contact attempt recorded as "${outcome}"`,
      });

      fetchSubmissions();
      
      // Update selected submission if it's the one we just updated
      if (selectedSubmission?.id === id) {
        setSelectedSubmission({
          ...selectedSubmission,
          contact_outcome: outcome,
          contact_attempts: currentAttempts + 1,
          last_contact_attempt: new Date().toISOString(),
          status: "contacted",
        });
      }
    } catch (error) {
      console.error("Error logging contact:", error);
      toast({
        title: "Error",
        description: "Failed to log contact attempt",
        variant: "destructive",
      });
    }
  };

  const handleSendFollowUp = async (id: string, data: FollowUpData) => {
    const submission = submissions.find(s => s.id === id);
    if (!submission) return;

    setFollowUpProcessing(true);
    try {
      const subject = getTemplateSubject(data.template);
      let body = getTemplateBody(data.template, submission.full_name);
      
      if (data.customMessage) {
        body += `\n\n${data.customMessage}`;
      }

      // Send email via edge function
      const { error: emailError } = await supabase.functions.invoke("send-notification", {
        body: {
          type: "follow_up_email",
          email: submission.email,
          subject,
          body,
          leadName: submission.full_name,
        },
      });

      if (emailError) throw emailError;

      // Update contact tracking
      const currentAttempts = submission.contact_attempts || 0;
      const { error: updateError } = await supabase
        .from("bulk_case_submissions")
        .update({
          contact_outcome: "email_only",
          contact_attempts: currentAttempts + 1,
          last_contact_attempt: new Date().toISOString(),
          status: "contacted",
          updated_at: new Date().toISOString(),
        })
        .eq("id", id);

      if (updateError) throw updateError;

      toast({
        title: "Follow-Up Sent",
        description: `Email sent to ${submission.email}`,
      });

      setShowFollowUpDialog(false);
      setFollowUpLead(null);
      fetchSubmissions();
      
      // Update selected submission
      if (selectedSubmission?.id === id) {
        setSelectedSubmission({
          ...selectedSubmission,
          contact_outcome: "email_only",
          contact_attempts: currentAttempts + 1,
          last_contact_attempt: new Date().toISOString(),
          status: "contacted",
        });
      }
    } catch (error) {
      console.error("Error sending follow-up:", error);
      toast({
        title: "Error",
        description: "Failed to send follow-up email",
        variant: "destructive",
      });
    } finally {
      setFollowUpProcessing(false);
    }
  };

  const addNote = async () => {
    if (!selectedSubmission || !responseNote.trim()) return;

    try {
      const currentNotes = selectedSubmission.notes || "";
      const newNote = `[${format(new Date(), "PPpp")}] ${responseNote}\n\n${currentNotes}`;

      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ notes: newNote, updated_at: new Date().toISOString() })
        .eq("id", selectedSubmission.id);

      if (error) throw error;

      toast({
        title: "Note Added",
        description: "Your note has been saved",
      });

      setResponseNote("");
      fetchSubmissions();
      setSelectedSubmission({ ...selectedSubmission, notes: newNote });
    } catch (error) {
      console.error("Error adding note:", error);
      toast({
        title: "Error",
        description: "Failed to add note",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-4xl font-bold tracking-tight">Bulk Submissions Inbox</h1>
            <p className="text-muted-foreground mt-1">Manage and convert bulk case submissions</p>
          </div>
          <Button variant="outline" onClick={fetchSubmissions}>
            <Mail className="h-4 w-4 mr-2" />
            Refresh
          </Button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <StatCard
            title="Total Submissions"
            value={stats.total}
            icon={<Inbox className="h-5 w-5" />}
            subtitle="All time"
          />
          <StatCard
            title="New"
            value={stats.new}
            icon={<Mail className="h-5 w-5" />}
            subtitle="Awaiting contact"
          />
          <StatCard
            title="Contacted"
            value={stats.contacted}
            icon={<Clock className="h-5 w-5" />}
            subtitle="In progress"
          />
          <StatCard
            title="Converted"
            value={stats.converted}
            icon={<CheckCircle className="h-5 w-5" />}
            subtitle="Success rate"
            trend={{ value: stats.total > 0 ? (stats.converted / stats.total) * 100 : 0, isPositive: true }}
          />
          <StatCard
            title="Avg Lead Score"
            value={stats.avgLeadScore.toFixed(0)}
            icon={<TrendingUp className="h-5 w-5" />}
            subtitle="Quality indicator"
          />
        </div>

        {/* Filters */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Filter className="h-5 w-5" />
              Filters
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Search</label>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Name, email, phone..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>

            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Status</label>
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue />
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

            <div className="flex-1 min-w-[200px]">
              <label className="text-sm font-medium mb-2 block">Min Lead Score</label>
              <Select value={minLeadScore.toString()} onValueChange={(v) => setMinLeadScore(Number(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="0">All Scores</SelectItem>
                  <SelectItem value="60">≥ 60 (Good+)</SelectItem>
                  <SelectItem value="70">≥ 70 (High+)</SelectItem>
                  <SelectItem value="80">≥ 80 (Excellent)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                variant="outline" 
                onClick={() => {
                  setStatusFilter("all");
                  setSearchTerm("");
                  setMinLeadScore(0);
                }}
              >
                Clear Filters
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Submissions Table */}
        <Card>
          <CardHeader>
            <CardTitle>
              Submissions ({filteredSubmissions.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8 text-muted-foreground">Loading submissions...</div>
            ) : filteredSubmissions.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <Inbox className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>No submissions found</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Submitted</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Client Type</TableHead>
                      <TableHead>State</TableHead>
                      <TableHead>Cases</TableHead>
                      <TableHead>Value</TableHead>
                      <TableHead>Score</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filteredSubmissions.map((submission) => (
                      <TableRow key={submission.id}>
                        <TableCell className="text-xs text-muted-foreground">
                          {formatDistanceToNow(new Date(submission.created_at), { addSuffix: true })}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium">{submission.full_name}</div>
                          <div className="text-xs text-muted-foreground">{submission.email}</div>
                          <div className="text-xs text-muted-foreground">{submission.phone}</div>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline">{submission.client_type || "N/A"}</Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{submission.state || "N/A"}</Badge>
                        </TableCell>
                        <TableCell className="font-semibold">
                          {submission.estimated_case_count}
                        </TableCell>
                        <TableCell className="font-semibold">
                          {submission.total_judgment_value || "N/A"}
                        </TableCell>
                        <TableCell>
                          {getLeadScoreBadge(submission.lead_score)}
                        </TableCell>
                        <TableCell>
                          {getStatusBadge(submission.status)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-2">
                            <Dialog>
                              <DialogTrigger asChild>
                                <Button variant="outline" size="sm" onClick={() => setSelectedSubmission(submission)}>
                                  View
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Bulk Submission Details</DialogTitle>
                                </DialogHeader>
                                {selectedSubmission && selectedSubmission.id === submission.id && (
                                  <div className="space-y-6">
                                    {/* Status & Score */}
                                    <div className="flex items-center justify-between">
                                      <div className="flex items-center gap-4">
                                        {getStatusBadge(selectedSubmission.status)}
                                        {getLeadScoreBadge(selectedSubmission.lead_score)}
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        Submitted {format(new Date(selectedSubmission.created_at), "PPpp")}
                                      </div>
                                    </div>

                                    <Tabs defaultValue="details">
                                      <TabsList className="grid w-full grid-cols-2">
                                        <TabsTrigger value="details">Details</TabsTrigger>
                                        <TabsTrigger value="notes">Notes</TabsTrigger>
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
                                                <span className="font-medium">{selectedSubmission.full_name}</span>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <Mail className="h-3 w-3 text-muted-foreground" />
                                                <a href={`mailto:${selectedSubmission.email}`} className="text-primary hover:underline">
                                                  {selectedSubmission.email}
                                                </a>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <Phone className="h-3 w-3 text-muted-foreground" />
                                                <a href={`tel:${selectedSubmission.phone}`} className="text-primary hover:underline">
                                                  {selectedSubmission.phone}
                                                </a>
                                              </div>
                                              <div className="flex items-center gap-2">
                                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                                {selectedSubmission.state || "N/A"}
                                              </div>
                                            </div>
                                          </div>

                                          <div>
                                            <h4 className="font-semibold mb-2 flex items-center gap-2">
                                              <DollarSign className="h-4 w-4" />
                                              Submission Details
                                            </h4>
                                            <div className="space-y-2 text-sm">
                                              <div>
                                                <span className="text-muted-foreground">Estimated Cases:</span>{" "}
                                                <span className="font-medium text-lg">{selectedSubmission.estimated_case_count}</span>
                                              </div>
                                              {selectedSubmission.total_judgment_value && (
                                                <div>
                                                  <span className="text-muted-foreground">Total Value:</span>{" "}
                                                  <span className="font-medium">{selectedSubmission.total_judgment_value}</span>
                                                </div>
                                              )}
                                              {selectedSubmission.client_type && (
                                                <div>
                                                  <span className="text-muted-foreground">Client Type:</span>{" "}
                                                  <Badge variant="outline">{selectedSubmission.client_type}</Badge>
                                                </div>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Client Profile Section */}
                                        {(selectedSubmission.industry_specific_answers && Object.keys(selectedSubmission.industry_specific_answers).length > 0) && (
                                          <div className="border-t pt-4">
                                            <h4 className="font-semibold mb-2 flex items-center gap-2">
                                              <Building2 className="h-4 w-4" />
                                              Client Profile
                                              {shouldSuggestPartner(selectedSubmission) && (
                                                <Badge className="bg-amber-500 text-white ml-2">
                                                  <Lightbulb className="h-3 w-3 mr-1" />
                                                  Potential Partner
                                                </Badge>
                                              )}
                                            </h4>
                                            <div className="grid md:grid-cols-2 gap-2">
                                              {(() => {
                                                const answers = selectedSubmission.industry_specific_answers || {};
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

                                        {selectedSubmission.case_details && (
                                          <div>
                                            <h4 className="font-semibold mb-2">Case Details</h4>
                                            <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap">
                                              {selectedSubmission.case_details}
                                            </div>
                                          </div>
                                        )}

                                        {/* Contact Section */}
                                        <div className="space-y-3 border-t pt-4">
                                          <h4 className="font-semibold text-sm flex items-center gap-2">
                                            <Phone className="h-4 w-4" />
                                            Contact
                                          </h4>
                                          <div className="flex flex-wrap items-center gap-3 p-3 bg-muted/50 rounded-lg">
                                            <ContactOutcomeDropdown
                                              currentOutcome={selectedSubmission.contact_outcome as ContactOutcome | null}
                                              contactAttempts={selectedSubmission.contact_attempts || 0}
                                              onSelectOutcome={(outcome) => handleContactOutcome(selectedSubmission.id, outcome)}
                                            />
                                            <Button
                                              size="sm"
                                              variant="outline"
                                              onClick={() => {
                                                setFollowUpLead(selectedSubmission);
                                                setShowFollowUpDialog(true);
                                              }}
                                            >
                                              <Mail className="h-4 w-4 mr-2" />
                                              Send Follow-Up
                                            </Button>
                                            {selectedSubmission.last_contact_attempt && (
                                              <span className="text-xs text-muted-foreground">
                                                Last contacted: {formatDistanceToNow(new Date(selectedSubmission.last_contact_attempt), { addSuffix: true })}
                                              </span>
                                            )}
                                          </div>
                                        </div>

                                        {/* Quick Actions */}
                                        <div className="space-y-3 border-t pt-4">
                                          <h4 className="font-semibold text-sm">Status Actions</h4>
                                          <div className="grid gap-2">
                                            <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                              <div>
                                                <span className="font-medium text-sm">Mark Qualified</span>
                                                <p className="text-xs text-muted-foreground">Submission passed screening</p>
                                              </div>
                                              <Button
                                                onClick={() => updateStatus(selectedSubmission.id, "qualified")}
                                                size="sm"
                                                variant="secondary"
                                                disabled={selectedSubmission.status === "qualified"}
                                              >
                                                <CheckCircle className="h-4 w-4 mr-2" />
                                                Qualified
                                              </Button>
                                            </div>
                                            
                                            <div className="flex items-center justify-between p-2 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-800">
                                              <div>
                                                <span className="font-medium text-sm">Convert to Client</span>
                                                <p className="text-xs text-muted-foreground">Mark as converted</p>
                                              </div>
                                              <Button
                                                onClick={() => updateStatus(selectedSubmission.id, "converted")}
                                                size="sm"
                                                className="bg-purple-600 hover:bg-purple-700"
                                                disabled={selectedSubmission.status === "converted"}
                                              >
                                                <CheckCircle className="h-4 w-4 mr-2" />
                                                Convert
                                              </Button>
                                            </div>
                                            
                                            <div className="flex items-center justify-between p-2 bg-muted/50 rounded-lg">
                                              <div>
                                                <span className="font-medium text-sm">Reject Submission</span>
                                                <p className="text-xs text-muted-foreground">Mark as not suitable</p>
                                              </div>
                                              <Button
                                                onClick={() => updateStatus(selectedSubmission.id, "rejected")}
                                                size="sm"
                                                variant="destructive"
                                                disabled={selectedSubmission.status === "rejected"}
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

                                        {selectedSubmission.notes && (
                                          <div>
                                            <h4 className="font-semibold mb-2">Notes History</h4>
                                            <div className="bg-muted p-4 rounded-lg text-sm whitespace-pre-wrap max-h-60 overflow-y-auto">
                                              {selectedSubmission.notes}
                                            </div>
                                          </div>
                                        )}
                                      </TabsContent>
                                    </Tabs>
                                  </div>
                                )}
                              </DialogContent>
                            </Dialog>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Follow-Up Dialog */}
      <SendFollowUpDialog
        open={showFollowUpDialog}
        onOpenChange={setShowFollowUpDialog}
        leadName={followUpLead?.full_name || ""}
        leadEmail={followUpLead?.email || ""}
        onSend={(data) => followUpLead && handleSendFollowUp(followUpLead.id, data)}
        processing={followUpProcessing}
      />
    </DashboardLayout>
  );
}
