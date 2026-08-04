import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout } from "@/components/dashboard/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog";
import { 
  Inbox, Users, Mail, Award, Search, RefreshCw, 
  CheckCircle, XCircle, Phone, Calendar, Building2, Send, Eye, Globe,
  CheckCircle2, AlertTriangle, FileText, Copy, Link as LinkIcon, Clock, UserPlus,
  RotateCcw, Archive, Trash2, MapPin, ExternalLink, Lightbulb
} from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { useToast } from "@/hooks/use-toast";
import { LeadScoreBreakdown, BulkScoreBreakdown } from "@/components/admin/LeadScoreBreakdown";
import { RejectLeadSubmissionDialog, getRejectionReasonLabel } from "@/components/admin/RejectLeadSubmissionDialog";
import { SendFollowUpDialog, getTemplateSubject, getTemplateBody } from "@/components/admin/SendFollowUpDialog";
import { ContactOutcomeDropdown, ContactOutcome, getContactOutcomeBadge } from "@/components/admin/ContactOutcomeDropdown";
import { InvitationFollowUpDialog, getInvitationTemplateSubject, getInvitationTemplateBody } from "@/components/admin/InvitationFollowUpDialog";
import { VerificationPanel } from "@/components/admin/VerificationPanel";
import { LeadAutoScorePanel } from "@/components/admin/LeadAutoScorePanel";
import { ManualAddDialog } from "@/components/admin/ManualAddDialog";

// States we service
const SERVICED_STATES = ['Michigan', 'MI', 'Minnesota', 'MN', 'Wisconsin', 'WI', 'Ohio', 'OH', 'Indiana', 'IN', 'Illinois', 'IL'];

interface Lead {
  id: string;
  created_at: string;
  full_name: string;
  email: string;
  phone: string;
  state: string;
  county?: string;
  judgment_amount: string | null;
  judgment_date: string | null;
  debtor_name: string | null;
  case_details: string | null;
  status: string;
  lead_score: number | null;
  notes: string | null;
  client_type: string | null;
  ft_source: string | null;
  ft_medium: string | null;
  page_path: string | null;
  page_type: string | null;
  cta_id: string | null;
  knows_debtor_address?: string | null;
  knows_debtor_employer?: string | null;
  debtor_bankruptcy_status?: string | null;
  previous_collection_attempts?: boolean | null;
  document_url?: string | null;
  preferred_contact_method?: string | null;
  industry_specific_answers?: any;
  contact_attempts?: number;
  last_contact_attempt?: string | null;
  contact_outcome?: string | null;
  rejection_reason?: string | null;
  rejection_notes?: string | null;
}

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
  lead_score: number | null;
  trust_score: number | null;
  created_at: string;
  notes: string | null;
  case_details: string | null;
  organization_id: string | null;
  knows_debtor_address?: string | null;
  knows_debtor_employer?: string | null;
  debtor_bankruptcy_status?: string | null;
  previous_collection_attempts?: boolean | null;
  preferred_contact_method?: string | null;
  industry_specific_answers?: any;
  contact_attempts?: number;
  last_contact_attempt?: string | null;
  contact_outcome?: string | null;
}

// Partner Applications - from dedicated partner_applications table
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
}

// Pending Invitation interface - matches lead_invitations table schema
interface PendingInvitation {
  id: string;
  lead_id: string;
  invitation_token: string;
  status: string;
  invited_at: string;
  expires_at: string;
  metadata?: any;
  lead: Lead | null;
}

export default function IntakeHub() {
  const { toast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(searchParams.get("tab") || "single");
  const [leads, setLeads] = useState<Lead[]>([]);
  const [bulkSubmissions, setBulkSubmissions] = useState<BulkSubmission[]>([]);
  const [partnerApps, setPartnerApps] = useState<PartnerApplication[]>([]);
  const [pendingInvitations, setPendingInvitations] = useState<PendingInvitation[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [partnerTypeFilter, setPartnerTypeFilter] = useState("all");
  const [selectedItem, setSelectedItem] = useState<Lead | BulkSubmission | null>(null);
  const [showDetailDialog, setShowDetailDialog] = useState(false);
  
  // Notes state
  const [editingNotes, setEditingNotes] = useState("");
  
  // Invitation link dialog
  const [showInvitationDialog, setShowInvitationDialog] = useState(false);
  const [invitationLink, setInvitationLink] = useState("");
  
  // Partner approval/rejection dialogs
  const [selectedPartnerApp, setSelectedPartnerApp] = useState<PartnerApplication | null>(null);
  const [showApprovalDialog, setShowApprovalDialog] = useState(false);
  const [showRejectionDialog, setShowRejectionDialog] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [partnerType, setPartnerType] = useState<'client' | 'referral' | 'both'>('client');
  const [adminNotes, setAdminNotes] = useState('');
  const [rejectionCategory, setRejectionCategory] = useState('');
  const [rejectionDetails, setRejectionDetails] = useState('');

  // Lead rejection and follow-up dialogs
  const [showLeadRejectionDialog, setShowLeadRejectionDialog] = useState(false);
  const [showFollowUpDialog, setShowFollowUpDialog] = useState(false);
  const [selectedLeadForAction, setSelectedLeadForAction] = useState<Lead | null>(null);

  type FollowUpTarget = { kind: "lead" | "bulk"; id: string; full_name: string; email: string };
  const [followUpTarget, setFollowUpTarget] = useState<FollowUpTarget | null>(null);

  // Invitation follow-up state
  const [selectedInvitation, setSelectedInvitation] = useState<PendingInvitation | null>(null);
  const [showInvitationFollowUpDialog, setShowInvitationFollowUpDialog] = useState(false);
  const [invitationFollowUpProcessing, setInvitationFollowUpProcessing] = useState(false);

  useEffect(() => {
    fetchAllData();
  }, []);

  useEffect(() => {
    // Sync tab with URL parameter
    const tabParam = searchParams.get("tab");
    if (tabParam && ["single", "bulk", "partners", "pending"].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  const handleTabChange = (tab: string) => {
    setActiveTab(tab);
    setSearchParams({ tab });
  };

  const fetchAllData = async () => {
    setLoading(true);
    try {
      // Single case leads from leads table
      const { data: leadsData } = await supabase
        .from("leads")
        .select("*")
        .order("created_at", { ascending: false });

      // Bulk case leads from bulk_case_submissions table (NOT partner apps)
      const { data: bulkData } = await supabase
        .from("bulk_case_submissions")
        .select("*")
        .order("created_at", { ascending: false });

      // Partner applications from dedicated partner_applications table (exclude approved ones)
      const { data: partnerData } = await supabase
        .from("partner_applications")
        .select("*")
        .not("status", "eq", "approved") // Hide approved - they go to Partner Contract Review
        .order("trust_score", { ascending: false, nullsFirst: false })
        .order("created_at", { ascending: false });

      // Pending invitations - leads who received invitation but haven't created account
      const { data: invitationData, error: invError } = await supabase
        .from("lead_invitations")
        .select("*, lead:leads(*)")
        .eq("status", "pending")
        .order("invited_at", { ascending: false });
      
      if (invError) console.error("Error fetching invitations:", invError);

      setLeads(leadsData || []);
      setBulkSubmissions(bulkData || []);
      setPartnerApps((partnerData || []) as PartnerApplication[]);
      setPendingInvitations((invitationData || []) as PendingInvitation[]);
    } catch (error) {
      console.error("Error fetching data:", error);
      toast({ title: "Error", description: "Failed to load data", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const updateLeadStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("leads")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Status Updated", description: `Lead marked as ${newStatus}` });
      fetchAllData();
      if (selectedItem && selectedItem.id === id) {
        setSelectedItem({ ...selectedItem, status: newStatus });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  const updateLeadNotes = async (id: string, notes: string) => {
    try {
      const { error } = await supabase
        .from("leads")
        .update({ notes, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Notes Saved" });
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save notes", variant: "destructive" });
    }
  };

  const updateBulkStatus = async (id: string, newStatus: string) => {
    try {
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ status: newStatus, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Status Updated", description: `Submission marked as ${newStatus}` });
      fetchAllData();
      if (selectedItem && selectedItem.id === id) {
        setSelectedItem({ ...selectedItem, status: newStatus });
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to update status", variant: "destructive" });
    }
  };

  const updateBulkNotes = async (id: string, notes: string) => {
    try {
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ notes, updated_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Notes Saved" });
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to save notes", variant: "destructive" });
    }
  };

  const archiveLead = async (id: string) => {
    try {
      const lead = leads.find(l => l.id === id);
      const { error } = await supabase
        .from("leads")
        .update({ 
          archived_from_status: lead?.status,
          status: "archived", 
          archived_at: new Date().toISOString(),
          archived_reason: "manual",
          updated_at: new Date().toISOString() 
        })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Lead Archived", description: "Lead has been archived" });
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to archive lead", variant: "destructive" });
    }
  };

  const deleteLead = async (id: string) => {
    try {
      const { error } = await supabase
        .from("leads")
        .delete()
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Lead Deleted", description: "Lead has been permanently deleted" });
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to delete lead", variant: "destructive" });
    }
  };

  // Handle lead rejection with dialog
  const handleRejectLead = async (leadId: string, data: { reason: string; notes: string; autoArchiveAfter24h: boolean }) => {
    try {
      const autoArchiveAt = data.autoArchiveAfter24h 
        ? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
        : null;
      
      const { error } = await supabase
        .from("leads")
        .update({ 
          status: "rejected", 
          rejection_reason: data.reason,
          rejection_notes: data.notes,
          auto_archive_at: autoArchiveAt,
          updated_at: new Date().toISOString() 
        })
        .eq("id", leadId);
      if (error) throw error;
      toast({ title: "Lead Rejected", description: data.autoArchiveAfter24h ? "Will auto-archive in 24 hours" : "Lead marked as rejected" });
      setShowLeadRejectionDialog(false);
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to reject lead", variant: "destructive" });
    }
  };

  // Handle contact outcome
  const handleContactOutcome = async (leadId: string, outcome: string) => {
    try {
      const lead = leads.find(l => l.id === leadId);
      const newAttempts = (lead?.contact_attempts || 0) + 1;
      
      const { error } = await supabase
        .from("leads")
        .update({ 
          status: "contacted",
          contact_outcome: outcome,
          contact_attempts: newAttempts,
          last_contact_attempt: new Date().toISOString(),
          updated_at: new Date().toISOString() 
        })
        .eq("id", leadId);
      if (error) throw error;
      toast({ title: "Contact Logged", description: `Attempt #${newAttempts} recorded` });
      fetchAllData();
      if (selectedItem && selectedItem.id === leadId) {
        setSelectedItem({ ...selectedItem, status: "contacted", contact_outcome: outcome, contact_attempts: newAttempts } as Lead);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to log contact", variant: "destructive" });
    }
  };

  // Handle follow-up email
  const handleSendFollowUp = async (leadId: string, data: { template: string; customMessage?: string }) => {
    try {
      const lead = leads.find(l => l.id === leadId);
      if (!lead) throw new Error("Lead not found");

      const subject = getTemplateSubject(data.template);
      const body = data.customMessage || getTemplateBody(data.template, lead.full_name);

      await supabase.functions.invoke("send-notification", {
        body: {
          event_type: "lead_follow_up",
          subject,
          body,
          recipient_email: lead.email,
          channel: "email",
          metadata: { lead_id: leadId, template: data.template },
        },
      });

      // Log the attempt
      const newAttempts = (lead.contact_attempts || 0) + 1;
      await supabase
        .from("leads")
        .update({ 
          contact_attempts: newAttempts,
          last_contact_attempt: new Date().toISOString(),
          contact_outcome: "email_only",
          updated_at: new Date().toISOString() 
        })
        .eq("id", leadId);

      toast({ title: "Email Sent", description: `Follow-up sent to ${lead.email}` });
      setShowFollowUpDialog(false);
      setFollowUpTarget(null);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to send follow-up", variant: "destructive" });
    }
  };

  // Handle bulk submission contact outcome
  const handleBulkContactOutcome = async (submissionId: string, outcome: string) => {
    try {
      const submission = bulkSubmissions.find(s => s.id === submissionId);
      const newAttempts = (submission?.contact_attempts || 0) + 1;
      
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ 
          contact_outcome: outcome,
          contact_attempts: newAttempts,
          last_contact_attempt: new Date().toISOString(),
          updated_at: new Date().toISOString() 
        })
        .eq("id", submissionId);
      if (error) throw error;
      toast({ title: "Contact Logged", description: `Attempt #${newAttempts} recorded` });
      fetchAllData();
      if (selectedItem && selectedItem.id === submissionId) {
        setSelectedItem({ ...selectedItem, contact_outcome: outcome, contact_attempts: newAttempts, last_contact_attempt: new Date().toISOString() } as BulkSubmission);
      }
    } catch (error) {
      toast({ title: "Error", description: "Failed to log contact", variant: "destructive" });
    }
  };

  // Handle bulk submission follow-up email
  const handleBulkSendFollowUp = async (submissionId: string, data: { template: string; customMessage?: string }) => {
    try {
      const submission = bulkSubmissions.find(s => s.id === submissionId);
      if (!submission) throw new Error("Submission not found");

      const subject = getTemplateSubject(data.template);
      const body = data.customMessage || getTemplateBody(data.template, submission.full_name);

      await supabase.functions.invoke("send-notification", {
        body: {
          event_type: "lead_follow_up",
          subject,
          body,
          recipient_email: submission.email,
          channel: "email",
          metadata: { submission_id: submissionId, template: data.template },
        },
      });

      // Log the attempt
      const newAttempts = (submission.contact_attempts || 0) + 1;
      await supabase
        .from("bulk_case_submissions")
        .update({ 
          contact_attempts: newAttempts,
          last_contact_attempt: new Date().toISOString(),
          contact_outcome: "email_only",
          updated_at: new Date().toISOString() 
        })
        .eq("id", submissionId);

      toast({ title: "Email Sent", description: `Follow-up sent to ${submission.email}` });
      setShowFollowUpDialog(false);
      setFollowUpTarget(null);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to send follow-up", variant: "destructive" });
    }
  };

  // Handle invitation follow-up email
  const handleInvitationFollowUp = async (data: { template: string; customMessage?: string }) => {
    if (!selectedInvitation || !selectedInvitation.lead) return;
    
    setInvitationFollowUpProcessing(true);
    try {
      const lead = selectedInvitation.lead;
      const invLink = `${window.location.origin}/creditor/accept-invitation?token=${selectedInvitation.invitation_token}`;
      
      const subject = getInvitationTemplateSubject(data.template);
      const body = data.customMessage 
        ? `${data.customMessage}\n\nClick here to create your account:\n${invLink}\n\nBest regards,\nGreat Lakes Recovery Solutions`
        : getInvitationTemplateBody(data.template, lead.full_name, invLink);

      await supabase.functions.invoke("send-notification", {
        body: {
          event_type: "invitation_follow_up",
          subject,
          body,
          recipient_email: lead.email,
          channel: "email",
          metadata: { 
            invitation_id: selectedInvitation.id, 
            lead_id: selectedInvitation.lead_id,
            template: data.template 
          },
        },
      });

      // Update metadata with reminder tracking
      const newReminderCount = (selectedInvitation.metadata?.reminder_count || 0) + 1;
      const updatedMetadata = {
        ...(selectedInvitation.metadata || {}),
        reminder_count: newReminderCount,
        last_reminder_sent_at: new Date().toISOString()
      };
      await supabase
        .from("lead_invitations")
        .update({ metadata: updatedMetadata })
        .eq("id", selectedInvitation.id);

      toast({ title: "Email Sent", description: `Follow-up sent to ${lead.email}` });
      setShowInvitationFollowUpDialog(false);
      setSelectedInvitation(null);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to send follow-up", variant: "destructive" });
    } finally {
      setInvitationFollowUpProcessing(false);
    }
  };

  // Helper functions for industry answers display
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
      submitter_type: { individual: 'Individual', business: 'Business / Organization' },
      who_files_judgments: { pm_files: 'PM files on behalf of owners', owner_does: 'Property owner files' },
    };
    return formatters[key]?.[value] || value?.replace(/_/g, ' ')?.replace(/\b\w/g, l => l.toUpperCase()) || 'N/A';
  };

  const shouldSuggestPartner = (lead: Lead): boolean => {
    const answers = lead.industry_specific_answers || {};
    return answers.business_type === 'property_management' && answers.who_files_judgments === 'owner_does';
  };

  const archiveBulkSubmission = async (id: string) => {
    try {
      const submission = bulkSubmissions.find(b => b.id === id);
      const { error } = await supabase
        .from("bulk_case_submissions")
        .update({ 
          archived_from_status: submission?.status,
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: "manual",
          updated_at: new Date().toISOString()
        })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Submission Archived", description: "Bulk submission has been archived" });
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to archive submission", variant: "destructive" });
    }
  };

  const archiveInvitation = async (id: string) => {
    try {
      const { error } = await supabase
        .from("lead_invitations")
        .update({ 
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: "manual"
        })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Invitation Archived", description: "Pending invitation has been archived" });
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to archive invitation", variant: "destructive" });
    }
  };

  const cancelInvitation = async (id: string) => {
    try {
      const { error } = await supabase
        .from("lead_invitations")
        .update({ status: "cancelled" })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Invitation Cancelled" });
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to cancel invitation", variant: "destructive" });
    }
  };

  const archivePartnerApplication = async (id: string) => {
    try {
      const app = partnerApps.find(a => a.id === id);
      const { error } = await supabase
        .from("partner_applications")
        .update({ 
          archived_from_status: app?.status,
          status: "archived",
          archived_at: new Date().toISOString(),
          archived_reason: "manual"
        })
        .eq("id", id);
      if (error) throw error;
      toast({ title: "Partner Application Archived", description: "Application has been archived" });
      setShowDetailDialog(false);
      fetchAllData();
    } catch (error) {
      toast({ title: "Error", description: "Failed to archive application", variant: "destructive" });
    }
  };

  const convertToClient = async (lead: Lead) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      toast({ title: "Sending Invitation...", description: "Creating account invitation" });

      const { data, error } = await supabase.functions.invoke("send-lead-invitation", {
        body: { lead_id: lead.id, invited_by: user.id },
      });

      if (error) throw error;

      if (data?.invitation_link) {
        setInvitationLink(data.invitation_link);
        setShowInvitationDialog(true);
      }

      if (data?.email_sent) {
        toast({ title: "Invitation Sent!", description: `${lead.full_name} will receive an email at ${lead.email}` });
      } else {
        toast({ title: "Invitation Created", description: "Share the link manually", variant: "default" });
      }

      await updateLeadStatus(lead.id, "converted");
    } catch (error) {
      console.error("Error converting lead:", error);
      toast({ title: "Error", description: "Failed to send invitation", variant: "destructive" });
    }
  };

  const convertBulkToClient = async (sub: BulkSubmission) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Not authenticated");

      toast({ title: "Creating Invitation...", description: "Setting up bulk client invitation" });

      // For bulk, we just mark as converted and create a manual process
      // In the future, this could trigger a more sophisticated bulk onboarding flow
      await updateBulkStatus(sub.id, "converted");
      
      toast({ title: "Marked as Converted", description: "Proceed with manual client onboarding for bulk submission" });
    } catch (error) {
      console.error("Error converting bulk:", error);
      toast({ title: "Error", description: "Failed to convert", variant: "destructive" });
    }
  };

  const resendInvitation = async (invitation: PendingInvitation) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user || !invitation.lead_id) throw new Error("Not authenticated or no lead");

      const { data, error } = await supabase.functions.invoke("send-lead-invitation", {
        body: { lead_id: invitation.lead_id, invited_by: user.id },
      });

      if (error) throw error;

      toast({ title: "Invitation Resent!", description: `New invitation sent to ${invitation.lead?.email || 'recipient'}` });
      fetchAllData();
    } catch (error) {
      console.error("Error resending invitation:", error);
      toast({ title: "Error", description: "Failed to resend invitation", variant: "destructive" });
    }
  };

  // Partner approval functions
  const approvePartnerApplication = async (app: PartnerApplication, selectedPartnerType: 'client' | 'referral' | 'both') => {
    // Get the current admin user to set as created_by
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
      }])
      .select()
      .single();

    if (orgError) throw orgError;

    // Update the partner_applications table
    await supabase
      .from('partner_applications')
      .update({ status: 'approved', organization_id: org.id })
      .eq('id', app.id);

    // Send notification email to partner about next steps
    await supabase.functions.invoke("send-notification", {
      body: {
        user_id: user.id, // Admin who approved (for logging)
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
      fetchAllData();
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
      // Use the partner's selected type, defaulting to 'both' for auto-approve
      const partnerType = (app.partner_type_interest as 'client' | 'referral' | 'both') || 'both';
      await approvePartnerApplication(app, partnerType);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      fetchAllData();
    } catch (error: any) {
      toast({ title: "Error", description: error.message || "Failed to approve", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const handleQuickApprove = async (app: PartnerApplication) => {
    if (!app.trust_score || app.trust_score < 70 || app.trust_score >= 85) {
      toast({ title: "Error", description: "Quick approve is for trust scores 70-84", variant: "destructive" });
      return;
    }
    try {
      setProcessing(true);
      // Use the partner's selected type, defaulting to 'both' for quick-approve
      const partnerType = (app.partner_type_interest as 'client' | 'referral' | 'both') || 'both';
      await approvePartnerApplication(app, partnerType);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      fetchAllData();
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
      await approvePartnerApplication(selectedPartnerApp, partnerType);
      toast({ 
        title: "Partner Approved!", 
        description: "Organization created. Go to Partner Contract Review to generate agreements." 
      });
      setShowApprovalDialog(false);
      setAdminNotes('');
      fetchAllData();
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
      fetchAllData();
    } catch (error: any) {
      toast({ title: "Error", description: "Failed to reject application", variant: "destructive" });
    } finally {
      setProcessing(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({ title: "Copied!", description: "Link copied to clipboard" });
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, { className: string; label: string }> = {
      new: { className: "bg-blue-600", label: "New" },
      contacted: { className: "bg-yellow-600", label: "Contacted" },
      qualified: { className: "bg-green-600", label: "Qualified" },
      converted: { className: "bg-purple-600", label: "Converted" },
      rejected: { className: "bg-destructive", label: "Rejected" },
      archived: { className: "bg-gray-600", label: "Archived" },
      pending: { className: "bg-orange-600", label: "Pending Review" },
      approved: { className: "bg-green-600", label: "Approved" },
    };
    const config = variants[status] || { className: "bg-muted", label: status };
    return <Badge className={config.className}>{config.label}</Badge>;
  };

  // Get source badge for lead detail modal
  const getSubmissionSourceBadge = (lead: Lead) => {
    // Exit Intent
    if (lead.page_type === 'exit_intent' || lead.cta_id === 'exit_intent_popup') {
      return <Badge className="bg-orange-600 text-white">🚪 Exit Intent</Badge>;
    }
    // Contact Us page
    if (lead.page_path === '/contact-us' || lead.page_type === 'contact') {
      return <Badge className="bg-gray-600 text-white">📧 Contact Us</Badge>;
    }
    // Single case submission
    if (lead.page_path === '/submit-your-case' || lead.page_type === 'single_case') {
      return <Badge className="bg-blue-600 text-white">📄 Single Case</Badge>;
    }
    // Landing pages
    if (lead.page_type === 'lead_landing' || lead.page_path?.includes('-judgment-recovery') || lead.page_path?.includes('-judgments')) {
      return <Badge className="bg-teal-600 text-white">🎯 Landing Page</Badge>;
    }
    // Default/Unknown
    return <Badge variant="secondary">📥 Other</Badge>;
  };

  const isServicedState = (state: string | null | undefined) => {
    if (!state) return true; // Don't flag if no state provided
    const normalizedState = state.trim();
    return SERVICED_STATES.some(s => s.toLowerCase() === normalizedState.toLowerCase());
  };

  const getPartnerTypeBadge = (partnerType: string) => {
    switch (partnerType) {
      case 'referral':
        return <Badge className="bg-purple-600 text-white">REFERRAL PARTNER</Badge>;
      case 'client':
        return <Badge className="bg-blue-600 text-white">CLIENT PARTNER</Badge>;
      case 'both':
        return <Badge className="bg-green-600 text-white">FULL PARTNER</Badge>;
      default:
        return <Badge variant="secondary">{partnerType}</Badge>;
    }
  };

  const getScoreBadge = (score: number | null) => {
    if (!score) return <Badge variant="outline">N/A</Badge>;
    if (score >= 80) return <Badge className="bg-green-600">{score}</Badge>;
    if (score >= 60) return <Badge className="bg-yellow-600">{score}</Badge>;
    return <Badge variant="secondary">{score}</Badge>;
  };

  const getTrustScoreBadge = (score: number | null | undefined) => {
    if (score == null) return <Badge variant="outline">Pending Verification</Badge>;
    if (score >= 85) return <Badge className="bg-green-600">Auto ({score})</Badge>;
    if (score >= 70) return <Badge className="bg-yellow-600">Quick ({score})</Badge>;
    return <Badge variant="destructive">Manual ({score})</Badge>;
  };

  const filterItems = <T extends { full_name: string; email: string; phone: string; status: string }>(items: T[]) => {
    return items.filter((item) => {
      const matchesSearch = !searchQuery || 
        item.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.phone?.includes(searchQuery);
      const matchesStatus = statusFilter === "all" || item.status === statusFilter;
      return matchesSearch && matchesStatus;
    });
  };

  const filterPartnerApps = (apps: PartnerApplication[]) => {
    return apps.filter((app) => {
      const matchesSearch = !searchQuery || 
        app.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.phone?.includes(searchQuery);
      const matchesStatus = statusFilter === "all" || app.status === statusFilter;
      const matchesType = partnerTypeFilter === "all" || app.partner_type_interest === partnerTypeFilter;
      return matchesSearch && matchesStatus && matchesType;
    });
  };

  // Calculate stats by lead source type
  const getLeadSourceType = (lead: Lead): 'exit_intent' | 'contact' | 'single_case' | 'landing_page' | 'other' => {
    if (lead.page_type === 'exit_intent' || lead.full_name === 'Exit Intent Lead') return 'exit_intent';
    if (lead.page_path === '/contact-us' || lead.page_type === 'contact') return 'contact';
    if (lead.page_path === '/submit-your-case' || lead.page_type === 'single_case') return 'single_case';
    if (lead.page_type === 'lead_landing' || lead.page_path?.includes('-judgment-recovery') || lead.page_path?.includes('-judgments')) return 'landing_page';
    return 'other';
  };

  const stats = {
    bySource: {
      exitIntent: leads.filter(l => getLeadSourceType(l) === 'exit_intent' && l.status === 'new').length,
      contact: leads.filter(l => getLeadSourceType(l) === 'contact' && l.status === 'new').length,
      singleCase: leads.filter(l => getLeadSourceType(l) === 'single_case' && l.status === 'new').length,
      landingPage: leads.filter(l => getLeadSourceType(l) === 'landing_page' && l.status === 'new').length,
    },
    singleLeads: { total: leads.length, new: leads.filter(l => l.status === "new").length },
    bulkLeads: { total: bulkSubmissions.length, new: bulkSubmissions.filter(b => b.status === "new").length },
    partnerApps: { 
      total: partnerApps.length, 
      autoApprove: partnerApps.filter(p => (p.trust_score || 0) >= 85 && p.status === 'pending').length,
      quickApprove: partnerApps.filter(p => (p.trust_score || 0) >= 70 && (p.trust_score || 0) < 85 && p.status === 'pending').length,
      manualReview: partnerApps.filter(p => (p.trust_score || 0) < 70 && p.status === 'pending').length,
      referral: partnerApps.filter(p => p.partner_type_interest === 'referral').length,
      client: partnerApps.filter(p => p.partner_type_interest === 'client').length,
      both: partnerApps.filter(p => p.partner_type_interest === 'both').length,
    },
    pendingInvitations: pendingInvitations.length,
  };

  return (
    <DashboardLayout userRole="admin">
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold">Lead Intake Hub</h1>
            <p className="text-muted-foreground">Unified inbox for leads, bulk submissions, and partner applications</p>
          </div>
          <div className="flex gap-2">
            <ManualAddDialog type="client" onAdded={fetchAllData} />
            <Button variant="outline" onClick={fetchAllData} disabled={loading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </div>

        {/* Summary Banner - Lead Sources */}
        <Card className="bg-gradient-to-r from-primary/10 to-accent/10">
          <CardContent className="py-4">
            <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center">
                  <span className="text-lg">🚪</span>
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bySource.exitIntent}</p>
                  <p className="text-xs text-muted-foreground">Exit Intent</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center">
                  <span className="text-lg">📧</span>
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bySource.contact}</p>
                  <p className="text-xs text-muted-foreground">Contact Us</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                  <span className="text-lg">📄</span>
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bySource.singleCase}</p>
                  <p className="text-xs text-muted-foreground">Single Case</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-teal-100 flex items-center justify-center">
                  <span className="text-lg">🎯</span>
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bySource.landingPage}</p>
                  <p className="text-xs text-muted-foreground">Landing Pages</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-purple-100 flex items-center justify-center">
                  <span className="text-lg">📦</span>
                </div>
                <div>
                  <p className="text-2xl font-bold">{stats.bulkLeads.new}</p>
                  <p className="text-xs text-muted-foreground">Bulk Submissions</p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="h-8 w-8 text-orange-500" />
                <div>
                  <p className="text-2xl font-bold">{stats.pendingInvitations}</p>
                  <p className="text-xs text-muted-foreground">Pending Invites</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filters */}
        <Card>
          <CardContent className="pt-6 flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name, email, phone..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="w-[180px]">
                <SelectValue placeholder="Filter by status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="new">New</SelectItem>
                <SelectItem value="contacted">Contacted</SelectItem>
                <SelectItem value="qualified">Qualified</SelectItem>
                <SelectItem value="converted">Converted</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="archived">Archived</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
              </SelectContent>
            </Select>
            {activeTab === "partners" && (
              <Select value={partnerTypeFilter} onValueChange={setPartnerTypeFilter}>
                <SelectTrigger className="w-[200px]">
                  <SelectValue placeholder="Filter by partner type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Partner Types</SelectItem>
                  <SelectItem value="referral">Referral Partners ({stats.partnerApps.referral})</SelectItem>
                  <SelectItem value="client">Client Partners ({stats.partnerApps.client})</SelectItem>
                  <SelectItem value="both">Full Partners ({stats.partnerApps.both})</SelectItem>
                </SelectContent>
              </Select>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={handleTabChange}>
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="single" className="gap-2">
              <Users className="h-4 w-4" />
              Single Leads ({stats.singleLeads.total})
            </TabsTrigger>
            <TabsTrigger value="bulk" className="gap-2">
              <Mail className="h-4 w-4" />
              Bulk Leads ({stats.bulkLeads.total})
            </TabsTrigger>
            <TabsTrigger value="pending" className="gap-2">
              <Clock className="h-4 w-4" />
              Pending Invitations ({stats.pendingInvitations})
            </TabsTrigger>
          </TabsList>

          {/* Single Leads Tab */}
          <TabsContent value="single">
            <Card>
              <CardHeader>
                <CardTitle>Single Case Submissions ({filterItems(leads).length})</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : filterItems(leads).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Inbox className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No leads found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>State</TableHead>
                          <TableHead>Amount</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filterItems(leads).map((lead) => (
                          <TableRow key={lead.id}>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(lead.created_at), { addSuffix: true })}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{lead.full_name}</div>
                              <div className="text-xs text-muted-foreground">{lead.email}</div>
                            </TableCell>
                            <TableCell>{lead.state || "N/A"}</TableCell>
                            <TableCell>
                              {lead.judgment_amount ? `$${parseFloat(lead.judgment_amount).toLocaleString()}` : "N/A"}
                            </TableCell>
                            <TableCell>{getScoreBadge(lead.lead_score)}</TableCell>
                            <TableCell>{getStatusBadge(lead.status)}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => { setSelectedItem(lead); setEditingNotes(lead.notes || ''); setShowDetailDialog(true); }}
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                {lead.status === "new" && (
                                  <Button size="sm" variant="outline" onClick={() => updateLeadStatus(lead.id, "contacted")}>
                                    Contact
                                  </Button>
                                )}
                                {lead.status === "contacted" && (
                                  <Button size="sm" onClick={() => convertToClient(lead)}>
                                    <Send className="h-3 w-3 mr-1" /> Convert
                                  </Button>
                                )}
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
          </TabsContent>

          {/* Bulk Leads Tab */}
          <TabsContent value="bulk">
            <Card>
              <CardHeader>
                <CardTitle>Bulk Case Submissions ({filterItems(bulkSubmissions).length})</CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : filterItems(bulkSubmissions).length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Inbox className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No bulk submissions found</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Date</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Cases</TableHead>
                          <TableHead>Value</TableHead>
                          <TableHead>Score</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {filterItems(bulkSubmissions).map((sub) => (
                          <TableRow key={sub.id}>
                            <TableCell className="text-xs text-muted-foreground">
                              {formatDistanceToNow(new Date(sub.created_at), { addSuffix: true })}
                            </TableCell>
                            <TableCell>
                              <div className="font-medium">{sub.full_name}</div>
                              <div className="text-xs text-muted-foreground">{sub.email}</div>
                            </TableCell>
                            <TableCell>
                              <Badge variant="outline">{sub.client_type?.replace(/_/g, " ") || "N/A"}</Badge>
                            </TableCell>
                            <TableCell className="font-semibold">{sub.estimated_case_count}</TableCell>
                            <TableCell>{sub.total_judgment_value || "N/A"}</TableCell>
                            <TableCell>{getScoreBadge(sub.lead_score)}</TableCell>
                            <TableCell>{getStatusBadge(sub.status)}</TableCell>
                            <TableCell>
                              <div className="flex gap-2">
                                <Button
                                  size="sm"
                                  variant="outline"
                                  onClick={() => { setSelectedItem(sub); setEditingNotes(sub.notes || ''); setShowDetailDialog(true); }}
                                >
                                  <Eye className="h-3 w-3" />
                                </Button>
                                {sub.status === "new" && (
                                  <Button size="sm" variant="outline" onClick={() => updateBulkStatus(sub.id, "contacted")}>
                                    Contact
                                  </Button>
                                )}
                                {sub.status === "contacted" && (
                                  <>
                                    <Button size="sm" variant="outline" onClick={() => updateBulkStatus(sub.id, "qualified")}>
                                      <CheckCircle className="h-3 w-3 mr-1" /> Qualified
                                    </Button>
                                    <Button size="sm" variant="destructive" onClick={() => updateBulkStatus(sub.id, "rejected")}>
                                      <XCircle className="h-3 w-3" />
                                    </Button>
                                  </>
                                )}
                                {sub.status === "qualified" && (
                                  <Button size="sm" onClick={() => convertBulkToClient(sub)}>
                                    <Send className="h-3 w-3 mr-1" /> Convert
                                  </Button>
                                )}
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
          </TabsContent>

          {/* Partner Applications Tab */}
          <TabsContent value="partners">
            <div className="space-y-4">
              {/* Partner Stats Cards */}
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-green-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.autoApprove}</p>
                        <p className="text-xs text-muted-foreground">Auto-Approve (85+)</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-5 w-5 text-yellow-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.quickApprove}</p>
                        <p className="text-xs text-muted-foreground">Quick Approve (70-84)</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <FileText className="h-5 w-5 text-red-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.manualReview}</p>
                        <p className="text-xs text-muted-foreground">Manual Review (&lt;70)</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-purple-500/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-purple-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.referral}</p>
                        <p className="text-xs text-muted-foreground">Referral Partners</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-blue-500/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-blue-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.client}</p>
                        <p className="text-xs text-muted-foreground">Client Partners</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card className="border-green-500/50">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-2">
                      <div className="h-4 w-4 rounded-full bg-green-600" />
                      <div>
                        <p className="text-2xl font-bold">{stats.partnerApps.both}</p>
                        <p className="text-xs text-muted-foreground">Full Partners</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Partner Applications Table */}
              <Card>
                <CardHeader>
                  <CardTitle>Partner Applications ({filterPartnerApps(partnerApps).length})</CardTitle>
                </CardHeader>
                <CardContent>
                  {loading ? (
                    <div className="text-center py-8 text-muted-foreground">Loading...</div>
                  ) : filterPartnerApps(partnerApps).length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <Award className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>No partner applications found</p>
                    </div>
                  ) : (
                    <div className="space-y-4">
                      {filterPartnerApps(partnerApps).map((app) => (
                        <PartnerApplicationCard
                          key={app.id}
                          app={app}
                          onRunVerification={() => runVerification(app)}
                          onAutoApprove={(app.trust_score || 0) >= 85 && app.status === 'pending' ? () => handleAutoApprove(app) : null}
                          onQuickApprove={(app.trust_score || 0) >= 70 && (app.trust_score || 0) < 85 && app.status === 'pending' ? () => handleQuickApprove(app) : null}
                          onManualReview={() => { setSelectedPartnerApp(app); setPartnerType((app.partner_type_interest as any) || 'client'); setShowApprovalDialog(true); }}
                          onReject={() => { setSelectedPartnerApp(app); setShowRejectionDialog(true); }}
                          processing={processing}
                          getPartnerTypeBadge={getPartnerTypeBadge}
                          getTrustScoreBadge={getTrustScoreBadge}
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          {/* Pending Invitations Tab */}
          <TabsContent value="pending">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <UserPlus className="h-5 w-5" />
                  Pending Account Creations ({pendingInvitations.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                {loading ? (
                  <div className="text-center py-8 text-muted-foreground">Loading...</div>
                ) : pendingInvitations.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Clock className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No pending invitations</p>
                    <p className="text-sm mt-2">Converted leads who haven't created accounts will appear here</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Invited</TableHead>
                          <TableHead>Contact</TableHead>
                          <TableHead>Email</TableHead>
                          <TableHead>Days Pending</TableHead>
                          <TableHead>Reminders</TableHead>
                          <TableHead>Expires</TableHead>
                          <TableHead>Actions</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {pendingInvitations.map((inv) => {
                          const daysPending = Math.floor((Date.now() - new Date(inv.invited_at).getTime()) / (1000 * 60 * 60 * 24));
                          const isExpired = new Date(inv.expires_at) < new Date();
                          return (
                            <TableRow key={inv.id}>
                              <TableCell className="text-xs text-muted-foreground">
                                {formatDistanceToNow(new Date(inv.invited_at), { addSuffix: true })}
                              </TableCell>
                              <TableCell>
                                <div className="font-medium">{inv.lead?.full_name || "Unknown"}</div>
                                <div className="text-xs text-muted-foreground">{inv.lead?.phone || ""}</div>
                              </TableCell>
                              <TableCell>{inv.lead?.email || "N/A"}</TableCell>
                              <TableCell>
                                <Badge variant={daysPending > 7 ? "destructive" : daysPending > 3 ? "secondary" : "outline"}>
                                  {daysPending} days
                                </Badge>
                              </TableCell>
                              <TableCell>
                                {inv.metadata?.reminder_count > 0 ? (
                                  <div className="flex flex-col">
                                    <Badge variant="outline" className="w-fit">
                                      {inv.metadata.reminder_count} sent
                                    </Badge>
                                    {inv.metadata?.last_reminder_sent_at && (
                                      <span className="text-xs text-muted-foreground">
                                        {formatDistanceToNow(new Date(inv.metadata.last_reminder_sent_at), { addSuffix: true })}
                                      </span>
                                    )}
                                  </div>
                                ) : (
                                  <span className="text-xs text-muted-foreground">None</span>
                                )}
                              </TableCell>
                              <TableCell>
                                {isExpired ? (
                                  <Badge variant="destructive">Expired</Badge>
                                ) : (
                                  <span className="text-xs text-muted-foreground">
                                    {format(new Date(inv.expires_at), "MMM d, yyyy")}
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <div className="flex gap-1">
                                  {/* View Lead Details */}
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    title="View Details"
                                    onClick={() => {
                                      if (inv.lead) {
                                        setSelectedItem(inv.lead);
                                        setShowDetailDialog(true);
                                      }
                                    }}
                                    disabled={!inv.lead}
                                  >
                                    <Eye className="h-3 w-3" />
                                  </Button>
                                  {/* Follow-Up Email */}
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    title="Send Follow-Up"
                                    onClick={() => {
                                      setSelectedInvitation(inv);
                                      setShowInvitationFollowUpDialog(true);
                                    }}
                                    disabled={!inv.lead}
                                  >
                                    <Mail className="h-3 w-3" />
                                  </Button>
                                  {/* Resend Standard Invitation */}
                                  <Button size="sm" variant="outline" onClick={() => resendInvitation(inv)}>
                                    <Send className="h-3 w-3 mr-1" /> Resend
                                  </Button>
                                  {/* Copy Link */}
                                  <Button 
                                    size="sm" 
                                    variant="ghost" 
                                    title="Copy Invitation Link"
                                    onClick={() => {
                                      const link = `${window.location.origin}/creditor/accept-invitation?token=${inv.invitation_token}`;
                                      copyToClipboard(link);
                                    }}
                                  >
                                    <Copy className="h-3 w-3" />
                                  </Button>
                                  {/* Archive */}
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="ghost" title="Archive Invitation">
                                        <Archive className="h-3 w-3" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Archive Invitation</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Are you sure you want to archive this invitation? It will be moved to the archive and can be tracked there.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Cancel</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => archiveInvitation(inv.id)}>
                                          Archive
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                  {/* Cancel */}
                                  <AlertDialog>
                                    <AlertDialogTrigger asChild>
                                      <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" title="Cancel Invitation">
                                        <XCircle className="h-3 w-3" />
                                      </Button>
                                    </AlertDialogTrigger>
                                    <AlertDialogContent>
                                      <AlertDialogHeader>
                                        <AlertDialogTitle>Cancel Invitation</AlertDialogTitle>
                                        <AlertDialogDescription>
                                          Are you sure you want to cancel this invitation? The link will no longer work.
                                        </AlertDialogDescription>
                                      </AlertDialogHeader>
                                      <AlertDialogFooter>
                                        <AlertDialogCancel>Keep Invitation</AlertDialogCancel>
                                        <AlertDialogAction onClick={() => cancelInvitation(inv.id)}>
                                          Cancel Invitation
                                        </AlertDialogAction>
                                      </AlertDialogFooter>
                                    </AlertDialogContent>
                                  </AlertDialog>
                                </div>
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>

        {/* Detail Dialog for Leads & Bulk */}
        <Dialog open={showDetailDialog} onOpenChange={setShowDetailDialog}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                Submission Details
                {"judgment_amount" in (selectedItem || {}) && selectedItem && getSubmissionSourceBadge(selectedItem as Lead)}
              </DialogTitle>
            </DialogHeader>
            {selectedItem && (
              <div className="space-y-6">
                {/* Header with status and timestamp */}
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2">
                    {getStatusBadge(selectedItem.status)}
                    {"judgment_amount" in selectedItem && !isServicedState(selectedItem.state) && (
                      <Badge variant="destructive" className="gap-1">
                        <AlertTriangle className="h-3 w-3" /> Non-Serviced State
                      </Badge>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground">
                    Submitted {format(new Date(selectedItem.created_at), "PPpp")}
                  </span>
                </div>

                {/* Source Information for Single Leads */}
                {"judgment_amount" in selectedItem && (
                  <div className="p-3 bg-accent/50 rounded-lg text-sm space-y-1">
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="flex items-center gap-1">
                        <MapPin className="h-3 w-3 text-muted-foreground" />
                        <span className="text-muted-foreground">Page:</span>
                        <span className="font-medium">{(selectedItem as Lead).page_path || 'Unknown'}</span>
                      </div>
                      {(selectedItem as Lead).cta_id && (
                        <div>
                          <span className="text-muted-foreground">CTA:</span>
                          <span className="font-medium ml-1">{(selectedItem as Lead).cta_id}</span>
                        </div>
                      )}
                      {(selectedItem as Lead).ft_source && (
                        <div>
                          <span className="text-muted-foreground">Source:</span>
                          <span className="font-medium ml-1">{(selectedItem as Lead).ft_source}/{(selectedItem as Lead).ft_medium || 'direct'}</span>
                        </div>
                      )}
                    </div>
                    {(selectedItem as Lead).page_type === 'exit_intent' && (
                      <p className="text-xs text-muted-foreground italic mt-2">
                        ⚠️ Exit intent leads provide minimal information (name, email, phone only). Limited scoring data expected.
                      </p>
                    )}
                  </div>
                )}

                {/* AI Verification Status */}
                {"judgment_amount" in selectedItem && (
                  <VerificationPanel lead={selectedItem as Lead} />
                )}

                {/* AI Auto-Score + Recommendation */}
                {"judgment_amount" in selectedItem && (
                  <LeadAutoScorePanel lead={selectedItem as Lead} />
                )}

                {/* Action Buttons for Single Leads */}
                {"judgment_amount" in selectedItem && (
                  <div className="space-y-3">
                    {/* Contact Tracking Row */}
                    <div className="flex flex-wrap items-center gap-2 p-3 bg-accent/50 rounded-lg">
                      <span className="text-sm font-medium">Contact:</span>
                      <ContactOutcomeDropdown
                        currentOutcome={(selectedItem as Lead).contact_outcome as ContactOutcome | null}
                        contactAttempts={(selectedItem as Lead).contact_attempts || 0}
                        onSelectOutcome={(outcome) => handleContactOutcome(selectedItem.id, outcome)}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      />
                      {(selectedItem as Lead).contact_attempts && (selectedItem as Lead).contact_attempts! > 0 && (
                        <Badge variant="outline" className="ml-2">
                          {(selectedItem as Lead).contact_attempts} attempt{(selectedItem as Lead).contact_attempts! > 1 ? 's' : ''}
                        </Badge>
                      )}
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setFollowUpTarget({
                            kind: "lead",
                            id: selectedItem.id,
                            full_name: selectedItem.full_name,
                            email: selectedItem.email,
                          });
                          setShowFollowUpDialog(true);
                        }}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <Mail className="h-3 w-3 mr-1" /> Send Follow-Up
                      </Button>
                    </div>
                    
                    {/* Status & Action Buttons */}
                    <div className="flex flex-wrap gap-2 p-4 bg-muted rounded-lg">
                      {selectedItem.status !== "new" && selectedItem.status !== "converted" && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => updateLeadStatus(selectedItem.id, "new")}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" /> Reset to New
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant={selectedItem.status === "qualified" ? "secondary" : "outline"}
                        onClick={() => updateLeadStatus(selectedItem.id, selectedItem.status === "qualified" ? "new" : "qualified")}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" /> {selectedItem.status === "qualified" ? "✓ Qualified" : "Mark Qualified"}
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => convertToClient(selectedItem as Lead)}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <Send className="h-3 w-3 mr-1" /> Convert to Client
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => {
                          setSelectedLeadForAction(selectedItem as Lead);
                          setShowLeadRejectionDialog(true);
                        }}
                        disabled={selectedItem.status === "rejected" || selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <XCircle className="h-3 w-3 mr-1" /> Reject
                      </Button>
                      
                      {/* Archive and Delete buttons */}
                      <div className="flex-1" />
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => archiveLead(selectedItem.id)}
                        disabled={selectedItem.status === "archived"}
                      >
                        <Archive className="h-3 w-3 mr-1" /> Archive
                      </Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button size="sm" variant="destructive">
                            <Trash2 className="h-3 w-3 mr-1" /> Delete
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Delete Lead</AlertDialogTitle>
                            <AlertDialogDescription>
                              Are you sure you want to permanently delete this lead? This action cannot be undone.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>Cancel</AlertDialogCancel>
                            <AlertDialogAction onClick={() => deleteLead(selectedItem.id)}>
                              Delete Permanently
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                )}

                {/* Action Buttons for Bulk Leads */}
                {"estimated_case_count" in selectedItem && !("judgment_amount" in selectedItem) && (
                  <div className="space-y-3">
                    {/* Contact Tracking Row (Bulk) */}
                    <div className="flex flex-wrap items-center gap-2 p-3 bg-accent/50 rounded-lg">
                      <span className="text-sm font-medium">Contact:</span>
                      <ContactOutcomeDropdown
                        currentOutcome={(selectedItem as BulkSubmission).contact_outcome as ContactOutcome | null}
                        contactAttempts={(selectedItem as BulkSubmission).contact_attempts || 0}
                        onSelectOutcome={(outcome) => handleBulkContactOutcome(selectedItem.id, outcome)}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      />
                      {(selectedItem as BulkSubmission).contact_attempts && (selectedItem as BulkSubmission).contact_attempts! > 0 && (
                        <Badge variant="outline" className="ml-2">
                          {(selectedItem as BulkSubmission).contact_attempts} attempt{(selectedItem as BulkSubmission).contact_attempts! > 1 ? 's' : ''}
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setFollowUpTarget({
                            kind: "bulk",
                            id: selectedItem.id,
                            full_name: selectedItem.full_name,
                            email: selectedItem.email,
                          });
                          setShowFollowUpDialog(true);
                        }}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <Mail className="h-3 w-3 mr-1" /> Send Follow-Up
                      </Button>
                      {(selectedItem as BulkSubmission).last_contact_attempt && (
                        <span className="text-xs text-muted-foreground">
                          Last contacted {formatDistanceToNow(new Date((selectedItem as BulkSubmission).last_contact_attempt!), { addSuffix: true })}
                        </span>
                      )}
                    </div>

                    {/* Status & Action Buttons */}
                    <div className="flex flex-wrap gap-2 p-4 bg-muted rounded-lg">
                      {selectedItem.status !== "new" && selectedItem.status !== "converted" && (
                        <Button 
                          size="sm" 
                          variant="ghost"
                          onClick={() => updateBulkStatus(selectedItem.id, "new")}
                        >
                          <RotateCcw className="h-3 w-3 mr-1" /> Reset to New
                        </Button>
                      )}
                      <Button 
                        size="sm" 
                        variant={selectedItem.status === "qualified" ? "secondary" : "outline"}
                        onClick={() => updateBulkStatus(selectedItem.id, selectedItem.status === "qualified" ? "new" : "qualified")}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <CheckCircle className="h-3 w-3 mr-1" /> {selectedItem.status === "qualified" ? "✓ Qualified" : "Mark Qualified"}
                      </Button>
                      <Button 
                        size="sm" 
                        onClick={() => convertBulkToClient(selectedItem as BulkSubmission)}
                        disabled={selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <Send className="h-3 w-3 mr-1" /> Convert to Client
                      </Button>
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => updateBulkStatus(selectedItem.id, "rejected")}
                        disabled={selectedItem.status === "rejected" || selectedItem.status === "converted" || selectedItem.status === "archived"}
                      >
                        <XCircle className="h-3 w-3 mr-1" /> Reject
                      </Button>
                      
                      {/* Archive button for bulk */}
                      <div className="flex-1" />
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => archiveBulkSubmission(selectedItem.id)}
                        disabled={selectedItem.status === "archived"}
                      >
                        <Archive className="h-3 w-3 mr-1" /> Archive
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid md:grid-cols-2 gap-6">
                  {/* Contact Info */}
                  <div className="space-y-3">
                    <h4 className="font-semibold">Contact Information</h4>
                    <div className="space-y-2 text-sm">
                      <div><span className="text-muted-foreground">Name:</span> {selectedItem.full_name}</div>
                      <div className="flex items-center gap-2">
                        <Mail className="h-3 w-3" />
                        <a href={`mailto:${selectedItem.email}`} className="text-primary hover:underline">{selectedItem.email}</a>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="h-3 w-3" />
                        <a href={`tel:${selectedItem.phone}`} className="text-primary hover:underline">{selectedItem.phone}</a>
                      </div>
                      {"preferred_contact_method" in selectedItem && (selectedItem as Lead).preferred_contact_method && (
                        <div><span className="text-muted-foreground">Preferred Contact:</span> <span className="capitalize">{(selectedItem as Lead).preferred_contact_method}</span></div>
                      )}
                    </div>
                  </div>

                  {/* Score Breakdown */}
                  {"judgment_amount" in selectedItem ? (
                    <LeadScoreBreakdown
                      judgmentAmount={selectedItem.judgment_amount ? parseFloat(selectedItem.judgment_amount) : null}
                      state={selectedItem.state}
                      clientType={selectedItem.client_type}
                      judgmentDate={selectedItem.judgment_date}
                      ftMedium={selectedItem.ft_medium}
                      totalScore={selectedItem.lead_score}
                      knowsDebtorAddress={selectedItem.knows_debtor_address}
                      knowsDebtorEmployer={selectedItem.knows_debtor_employer}
                      debtorBankruptcyStatus={selectedItem.debtor_bankruptcy_status}
                      previousCollectionAttempts={selectedItem.previous_collection_attempts}
                      courtCaseNumber={selectedItem.court_case_number}
                    />
                  ) : (
                    <BulkScoreBreakdown
                      score={(selectedItem as BulkSubmission).lead_score}
                      totalCases={(selectedItem as BulkSubmission).estimated_case_count}
                      states={selectedItem.state}
                      amount={(selectedItem as BulkSubmission).total_judgment_value}
                    />
                  )}
                </div>

                {/* Judgment/Case Information for Single Leads */}
                {"judgment_amount" in selectedItem && (
                  <div>
                    <h4 className="font-semibold mb-2">Judgment Information</h4>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">State</span>
                        <span className="font-medium">{selectedItem.state || 'Not provided'}</span>
                      </div>
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">County</span>
                        <span className="font-medium">{(selectedItem as Lead).county || 'Not provided'}</span>
                      </div>
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">Judgment Amount</span>
                        <span className="font-medium">{selectedItem.judgment_amount ? `$${parseFloat(selectedItem.judgment_amount).toLocaleString()}` : 'Not provided'}</span>
                      </div>
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">Judgment Date</span>
                        <span className="font-medium">{selectedItem.judgment_date ? format(new Date(selectedItem.judgment_date), "MMM d, yyyy") : 'Not provided'}</span>
                      </div>
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">Debtor Name</span>
                        <span className="font-medium">{selectedItem.debtor_name || 'Not provided'}</span>
                      </div>
                      <div className="p-2 bg-muted rounded">
                        <span className="text-muted-foreground block text-xs">Client Type</span>
                        <span className="font-medium capitalize">{selectedItem.client_type?.replace(/_/g, ' ') || 'Not provided'}</span>
                      </div>
                      {(selectedItem as Lead).document_url && (
                        <div className="p-2 bg-muted rounded col-span-2">
                          <span className="text-muted-foreground block text-xs">Document</span>
                          <a href={(selectedItem as Lead).document_url!} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline flex items-center gap-1">
                            <ExternalLink className="h-3 w-3" /> View uploaded document
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Industry-Specific Answers */}
                {"judgment_amount" in selectedItem && (selectedItem as Lead).industry_specific_answers && Object.keys((selectedItem as Lead).industry_specific_answers || {}).length > 0 && (
                  <div>
                    <h4 className="font-semibold mb-2 flex items-center gap-2">
                      <Building2 className="h-4 w-4" /> Client Profile
                      {shouldSuggestPartner(selectedItem as Lead) && (
                        <Badge variant="outline" className="ml-2 border-purple-500 text-purple-600">
                          <Lightbulb className="h-3 w-3 mr-1" /> Potential Partner
                        </Badge>
                      )}
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm">
                      {Object.entries((selectedItem as Lead).industry_specific_answers || {}).map(([key, value]) => (
                        <div key={key} className="p-2 bg-accent/50 rounded">
                          <span className="text-muted-foreground block text-xs">{getIndustryAnswerLabel(key)}</span>
                          <span className="font-medium">{formatIndustryAnswerValue(key, value as string)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Screening Answers - Always show all, even empty */}
                <div>
                  <h4 className="font-semibold mb-2">Screening Answers</h4>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-sm">
                    <div className="p-2 bg-muted rounded">
                      <span className="text-muted-foreground block text-xs">Knows Address</span>
                      <span className={`capitalize font-medium ${selectedItem.knows_debtor_address === 'yes' ? 'text-green-600' : selectedItem.knows_debtor_address === 'no' ? 'text-red-600' : ''}`}>
                        {selectedItem.knows_debtor_address || 'Not answered'}
                      </span>
                    </div>
                    <div className="p-2 bg-muted rounded">
                      <span className="text-muted-foreground block text-xs">Knows Employer</span>
                      <span className={`capitalize font-medium ${selectedItem.knows_debtor_employer === 'yes' ? 'text-green-600' : selectedItem.knows_debtor_employer === 'no' ? 'text-red-600' : ''}`}>
                        {selectedItem.knows_debtor_employer || 'Not answered'}
                      </span>
                    </div>
                    <div className="p-2 bg-muted rounded">
                      <span className="text-muted-foreground block text-xs">Bankruptcy Status</span>
                      <span className={`capitalize font-medium ${selectedItem.debtor_bankruptcy_status === 'no' ? 'text-green-600' : selectedItem.debtor_bankruptcy_status === 'yes' ? 'text-red-600' : ''}`}>
                        {selectedItem.debtor_bankruptcy_status || 'Not answered'}
                      </span>
                    </div>
                    <div className="p-2 bg-muted rounded">
                      <span className="text-muted-foreground block text-xs">Prior Collection</span>
                      <span className="font-medium">
                        {selectedItem.previous_collection_attempts === true ? 'Yes' : selectedItem.previous_collection_attempts === false ? 'No' : 'Not answered'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Rejection Info if rejected */}
                {"judgment_amount" in selectedItem && (selectedItem as Lead).rejection_reason && (
                  <div className="p-3 bg-destructive/10 border border-destructive/30 rounded-lg">
                    <h4 className="font-semibold mb-1 text-destructive">Rejection Details</h4>
                    <p className="text-sm"><span className="text-muted-foreground">Reason:</span> {getRejectionReasonLabel((selectedItem as Lead).rejection_reason!)}</p>
                    {(selectedItem as Lead).rejection_notes && (
                      <p className="text-sm mt-1"><span className="text-muted-foreground">Notes:</span> {(selectedItem as Lead).rejection_notes}</p>
                    )}
                  </div>
                )}

                {/* Case Details */}
                {"case_details" in selectedItem && selectedItem.case_details && (
                  <div>
                    <h4 className="font-semibold mb-2">Case Details / Message</h4>
                    <p className="text-sm whitespace-pre-wrap bg-muted p-3 rounded">{selectedItem.case_details}</p>
                  </div>
                )}

                {/* Notes Section */}
                <div>
                  <h4 className="font-semibold mb-2">Admin Notes</h4>
                  <Textarea
                    value={editingNotes}
                    onChange={(e) => setEditingNotes(e.target.value)}
                    placeholder="Add notes about this submission..."
                    rows={3}
                  />
                  <Button 
                    size="sm" 
                    className="mt-2"
                    onClick={() => {
                      if ("judgment_amount" in selectedItem) {
                        updateLeadNotes(selectedItem.id, editingNotes);
                      } else {
                        updateBulkNotes(selectedItem.id, editingNotes);
                      }
                    }}
                  >
                    Save Notes
                  </Button>
                </div>
              </div>
            )}
          </DialogContent>
        </Dialog>

        {/* Invitation Link Dialog */}
        <Dialog open={showInvitationDialog} onOpenChange={setShowInvitationDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Invitation Link Created</DialogTitle>
              <DialogDescription>
                Share this link with the client to complete their registration.
              </DialogDescription>
            </DialogHeader>
            <div className="flex gap-2">
              <Input value={invitationLink} readOnly className="flex-1" />
              <Button onClick={() => copyToClipboard(invitationLink)}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
            <DialogFooter>
              <Button onClick={() => setShowInvitationDialog(false)}>Close</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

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

        {/* Lead Rejection Dialog */}
        <RejectLeadSubmissionDialog
          open={showLeadRejectionDialog}
          onOpenChange={setShowLeadRejectionDialog}
          onReject={(data) => selectedLeadForAction && handleRejectLead(selectedLeadForAction.id, data)}
          leadName={selectedLeadForAction?.full_name || ""}
          leadType="single"
        />

        {/* Send Follow-Up Dialog */}
        <SendFollowUpDialog
          open={showFollowUpDialog}
          onOpenChange={(open) => {
            setShowFollowUpDialog(open);
            if (!open) setFollowUpTarget(null);
          }}
          onSend={(data) => {
            if (!followUpTarget) return;
            if (followUpTarget.kind === "lead") return handleSendFollowUp(followUpTarget.id, data);
            return handleBulkSendFollowUp(followUpTarget.id, data);
          }}
          leadName={followUpTarget?.full_name || ""}
          leadEmail={followUpTarget?.email || ""}
        />

        {/* Invitation Follow-Up Dialog */}
        <InvitationFollowUpDialog
          open={showInvitationFollowUpDialog}
          onOpenChange={(open) => {
            setShowInvitationFollowUpDialog(open);
            if (!open) setSelectedInvitation(null);
          }}
          onSend={handleInvitationFollowUp}
          leadName={selectedInvitation?.lead?.full_name || ""}
          leadEmail={selectedInvitation?.lead?.email || ""}
          invitationLink={selectedInvitation ? `${window.location.origin}/creditor/accept-invitation?token=${selectedInvitation.invitation_token}` : ""}
          processing={invitationFollowUpProcessing}
        />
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
                <span>{new Date(app.created_at).toLocaleDateString()}</span>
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
                <span className="text-muted-foreground">Estimated Cases:</span>{' '}
                {app.estimated_case_count}
              </div>
              <div>
                <span className="text-muted-foreground">Total Value:</span>{' '}
                {app.total_judgment_value || 'N/A'}
              </div>
              {app.estimated_annual_volume && (
                <div>
                  <span className="text-muted-foreground">Annual Volume:</span>{' '}
                  {app.estimated_annual_volume}
                </div>
              )}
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
        {businessReferences && businessReferences.length > 0 && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2">Business References ({businessReferences.length})</h4>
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
          </div>
        )}

        {/* Additional Notes/Details */}
        {app.notes && (
          <div className="mt-4 pt-4 border-t">
            <h4 className="font-semibold text-sm mb-2">Additional Details</h4>
            <p className="text-sm text-muted-foreground whitespace-pre-wrap">{app.notes}</p>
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
